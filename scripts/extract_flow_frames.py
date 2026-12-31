#!/usr/bin/env python3
"""
Video Pipeline: Trích xuất frame pixel-accurate cho chuỗi clip 3D Google Flow.

Chức năng:
1. Tự động kiểm tra backend theo thứ tự ưu tiên:
   system ffmpeg (+ ffprobe) -> imageio-ffmpeg -> opencv-python (cv2).
2. Đọc tuần tự `public/video/story/clip-01.mp4` -> `clip-10.mp4`.
3. Trích xuất chính xác từng pixel (PNG không nén mất dữ liệu):
   - `first.png`: frame đầu tiên (index 0)
   - `mid.png`: frame giữa clip (đối chiếu màu sắc)
   - `last.png`: frame cuối thực tế (tự động phát hiện đen / fade-out và lùi 2-3 frame)
4. Xuất ảnh tại `public/raw_images/flow_frames/clip-XX/{first,mid,last}.png`.
5. Ghép 9 cặp chuyển cảnh ngang side-by-side (`[last clip N] | [first clip N+1]`)
   tại `public/raw_images/flow_frames/_pairs/pair-01-02.png` .. `pair-09-10.png`
   kèm nhãn góc trên để nhận diện nhanh khi upload lên Google Flow.
6. Ghi metadata đầy đủ ra `public/raw_images/flow_frames/manifest.json`.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import shutil
import subprocess
import sys
from collections import deque
from dataclasses import dataclass
from datetime import datetime, timezone
from fractions import Fraction
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

try:
    from PIL import Image, ImageDraw, ImageFont, ImageStat

    HAS_PIL = True
except ImportError:
    HAS_PIL = False

try:
    import cv2  # type: ignore[import-not-found]

    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False

# =============================================================================
# CẤU HÌNH ĐƯỜNG DẪN & THÔNG SỐ PIPELINE
# =============================================================================
ROOT_DIR = Path(__file__).resolve().parent.parent
STORY_VIDEO_DIR = ROOT_DIR / "public" / "video" / "story"
OUTPUT_ROOT_DIR = ROOT_DIR / "public" / "raw_images" / "flow_frames"
PAIRS_DIR = OUTPUT_ROOT_DIR / "_pairs"
MANIFEST_PATH = OUTPUT_ROOT_DIR / "manifest.json"

EXPECTED_CLIP_COUNT = 10
TAIL_INSPECT_FRAMES = 8  # Số frame cuối cùng được phân tích để phát hiện fade-out/đen
FADE_BACKOFF_FRAMES = 3  # Số frame lùi lại an toàn khi phát hiện fade-out ở cuối clip
BLACK_MEAN_THRESHOLD = 12.0
BLACK_STD_THRESHOLD = 12.0
BLACK_P95_THRESHOLD = 20.0
FADE_DARK_MEAN_THRESHOLD = 18.0
FADE_DROP_RATIO = 0.45  # Giảm hơn 55% độ sáng so với vài frame trước đó
PNG_COMPRESS_LEVEL = 6


# =============================================================================
# DATA MODELS
# =============================================================================
@dataclass(frozen=True)
class BackendInfo:
    name: str  # "system-ffmpeg" | "imageio-ffmpeg" | "opencv-python"
    ffmpeg_exe: Optional[str] = None
    ffprobe_exe: Optional[str] = None
    use_fps_mode: bool = True


@dataclass(frozen=True)
class VideoMetadata:
    width: int
    height: int
    fps: float
    duration_sec: float
    container_duration_sec: Optional[float]
    frame_count: int
    codec: Optional[str] = None
    pix_fmt: Optional[str] = None


@dataclass(frozen=True)
class FrameMetrics:
    index: int
    mean_luma: float
    std_luma: float
    p95_luma: float


@dataclass(frozen=True)
class LastFrameDecision:
    frame_index: int
    backoff_frames: int
    fade_out_detected: bool
    mean_luma: float
    std_luma: float
    reason: str


# =============================================================================
# BACKEND DETECTION
# =============================================================================
def _ffmpeg_supports_fps_mode(ffmpeg_exe: str) -> bool:
    """Kiểm tra bản ffmpeg có hỗ trợ `-fps_mode` (ffmpeg >= 5.1) hay dùng `-vsync 0`."""
    try:
        proc = subprocess.run(
            [ffmpeg_exe, "-hide_banner", "-h", "long"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        return "-fps_mode" in (proc.stdout + proc.stderr)
    except Exception:
        return True


def detect_backend(preferred: Optional[str] = None) -> BackendInfo:
    """
    Kiểm tra sẵn công cụ decode video theo thứ tự ưu tiên:
    1. system `ffmpeg` (kèm `ffprobe` nếu có)
    2. `imageio-ffmpeg` (ffmpeg binary đi kèm package Python)
    3. `opencv-python` (`cv2`)
    """
    order = (
        [preferred]
        if preferred
        else ["system-ffmpeg", "imageio-ffmpeg", "opencv-python"]
    )

    for candidate in order:
        if candidate == "system-ffmpeg":
            ffmpeg_exe = shutil.which("ffmpeg")
            if ffmpeg_exe:
                ffprobe_exe = shutil.which("ffprobe")
                return BackendInfo(
                    name="system-ffmpeg",
                    ffmpeg_exe=ffmpeg_exe,
                    ffprobe_exe=ffprobe_exe,
                    use_fps_mode=_ffmpeg_supports_fps_mode(ffmpeg_exe),
                )

        elif candidate == "imageio-ffmpeg":
            try:
                import imageio_ffmpeg  # type: ignore[import-not-found]

                ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
                if ffmpeg_exe and Path(ffmpeg_exe).is_file():
                    return BackendInfo(
                        name="imageio-ffmpeg",
                        ffmpeg_exe=ffmpeg_exe,
                        ffprobe_exe=shutil.which("ffprobe"),
                        use_fps_mode=_ffmpeg_supports_fps_mode(ffmpeg_exe),
                    )
            except Exception:
                pass

        elif candidate == "opencv-python":
            if HAS_CV2:
                return BackendInfo(name="opencv-python")

    raise RuntimeError(
        "Không tìm thấy backend giải mã video nào khả dụng.\n"
        "Hãy cài ít nhất một trong các công cụ sau:\n"
        "  1) Cài FFmpeg trên hệ thống (PATH), hoặc\n"
        "  2) python -m pip install imageio-ffmpeg pillow\n"
        "  3) python -m pip install opencv-python pillow"
    )


# =============================================================================
# PHÁT HIỆN & LÙI FRAME ĐEN / FADE-OUT
# =============================================================================
def compute_frame_metrics(image: "Image.Image", frame_index: int) -> FrameMetrics:
    gray = image.convert("L")
    stat = ImageStat.Stat(gray)
    mean_luma = float(stat.mean[0])
    std_luma = float(stat.stddev[0])

    hist = gray.histogram()
    total_pixels = sum(hist)
    target = int(total_pixels * 0.95)
    acc = 0
    p95_luma = 0.0
    for level, count in enumerate(hist):
        acc += count
        if acc >= target:
            p95_luma = float(level)
            break

    return FrameMetrics(
        index=frame_index,
        mean_luma=round(mean_luma, 2),
        std_luma=round(std_luma, 2),
        p95_luma=round(p95_luma, 2),
    )


def _is_black_frame(m: FrameMetrics) -> bool:
    return (
        m.mean_luma <= BLACK_MEAN_THRESHOLD and m.std_luma <= BLACK_STD_THRESHOLD
    ) or m.p95_luma <= BLACK_P95_THRESHOLD


def choose_clean_last_frame(tail_metrics: Sequence[FrameMetrics]) -> LastFrameDecision:
    """
    Chọn frame cuối sạch nhất từ cửa sổ các frame cuối clip:
    - Nếu frame cuối cùng rõ nét (không đen / không fade-out): lấy chính xác frame cuối.
    - Nếu cuối clip là frame đen hoặc đang fade-out đen: bỏ qua các frame đen/fade
      và lùi thêm 2-3 frame để đảm bảo khung hình đủ sáng, chuẩn màu.
    """
    if not tail_metrics:
        raise ValueError("Danh sách tail_metrics rỗng.")

    last_m = tail_metrics[-1]
    actual_last_idx = last_m.index

    if len(tail_metrics) == 1:
        return LastFrameDecision(
            frame_index=last_m.index,
            backoff_frames=0,
            fade_out_detected=_is_black_frame(last_m),
            mean_luma=last_m.mean_luma,
            std_luma=last_m.std_luma,
            reason="single_frame_clip",
        )

    # Tham chiếu độ sáng từ nửa đầu cửa sổ tail (trước khi fade bắt đầu)
    ref_slice = tail_metrics[: max(1, len(tail_metrics) - 3)]
    ref_luma = max(m.mean_luma for m in ref_slice)

    # Kiểm tra xu hướng tối dần liên tục ở 3 frame cuối
    monotonic_drop = (
        len(tail_metrics) >= 3
        and tail_metrics[-1].mean_luma < tail_metrics[-2].mean_luma < tail_metrics[-3].mean_luma
    )

    is_black_end = _is_black_frame(last_m)
    is_fading_end = (
        last_m.mean_luma <= FADE_DARK_MEAN_THRESHOLD
        and ref_luma >= 25.0
        and last_m.mean_luma <= ref_luma * 0.65
    ) or (
        ref_luma >= 25.0
        and last_m.mean_luma <= ref_luma * FADE_DROP_RATIO
        and monotonic_drop
    )

    if not is_black_end and not is_fading_end:
        return LastFrameDecision(
            frame_index=actual_last_idx,
            backoff_frames=0,
            fade_out_detected=False,
            mean_luma=last_m.mean_luma,
            std_luma=last_m.std_luma,
            reason="clean_last_frame",
        )

    # Tìm vị trí cuối cùng chưa bị đen / chưa rơi quá sâu vào vùng fade-out
    pos = len(tail_metrics) - 1
    while pos > 0:
        cur = tail_metrics[pos]
        faded = _is_black_frame(cur) or (
            ref_luma >= 25.0 and cur.mean_luma < ref_luma * 0.70
        )
        if faded:
            pos -= 1
        else:
            break

    # Lùi an toàn thêm tối đa FADE_BACKOFF_FRAMES (2-3 frame) trong phạm vi tail
    # nhưng tránh nhảy ngược vào frame tối hơn
    if pos == len(tail_metrics) - 1:
        pos = max(0, pos - FADE_BACKOFF_FRAMES)
    else:
        safe_pos = max(0, pos - min(2, FADE_BACKOFF_FRAMES))
        if tail_metrics[safe_pos].mean_luma >= tail_metrics[pos].mean_luma * 0.90:
            pos = safe_pos

    chosen = tail_metrics[pos]
    backoff = actual_last_idx - chosen.index
    reason = "black_tail_backoff" if is_black_end else "fade_out_backoff"
    return LastFrameDecision(
        frame_index=chosen.index,
        backoff_frames=backoff,
        fade_out_detected=True,
        mean_luma=chosen.mean_luma,
        std_luma=chosen.std_luma,
        reason=reason,
    )


# =============================================================================
# PROBE & DECODE: FFMPEG (SYSTEM HOẶC IMAGEIO-FFMPEG)
# =============================================================================
def _parse_hms_to_seconds(hms: str) -> Optional[float]:
    m = re.match(r"^(\d+):(\d+):(\d+(?:\.\d+)?)$", hms.strip())
    if not m:
        return None
    h, mi, s = int(m.group(1)), int(m.group(2)), float(m.group(3))
    return h * 3600.0 + mi * 60.0 + s


def _parse_rate(rate_str: str) -> float:
    try:
        val = float(Fraction(rate_str))
        return val if math.isfinite(val) and val > 0 else 0.0
    except Exception:
        return 0.0


def probe_video_ffmpeg(video_path: Path, backend: BackendInfo) -> VideoMetadata:
    """Đọc chính xác độ phân giải, FPS, thời lượng và tổng số frame thực tế."""
    assert backend.ffmpeg_exe is not None

    # Ưu tiên ffprobe nếu có (kèm -count_frames để lấy chính xác nb_read_frames)
    if backend.ffprobe_exe:
        proc = subprocess.run(
            [
                backend.ffprobe_exe,
                "-v",
                "error",
                "-select_streams",
                "v:0",
                "-count_frames",
                "-show_entries",
                "stream=width,height,r_frame_rate,avg_frame_rate,nb_read_frames,nb_frames,duration,codec_name,pix_fmt",
                "-show_entries",
                "format=duration",
                "-of",
                "json",
                str(video_path),
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        data = json.loads(proc.stdout)
        stream = data["streams"][0]
        width = int(stream["width"])
        height = int(stream["height"])
        fps = _parse_rate(stream.get("avg_frame_rate", "0/1")) or _parse_rate(
            stream.get("r_frame_rate", "0/1")
        )
        frame_count = int(stream.get("nb_read_frames") or stream.get("nb_frames") or 0)
        fmt_dur_raw = data.get("format", {}).get("duration")
        stream_dur_raw = stream.get("duration")
        container_dur = float(fmt_dur_raw) if fmt_dur_raw else None
        if stream_dur_raw:
            duration_sec = float(stream_dur_raw)
        elif frame_count > 0 and fps > 0:
            duration_sec = frame_count / fps
        elif container_dur is not None:
            duration_sec = container_dur
        else:
            duration_sec = 0.0

        return VideoMetadata(
            width=width,
            height=height,
            fps=round(fps, 4),
            duration_sec=round(duration_sec, 4),
            container_duration_sec=round(container_dur, 4) if container_dur is not None else None,
            frame_count=frame_count,
            codec=stream.get("codec_name"),
            pix_fmt=stream.get("pix_fmt"),
        )

    # Fallback: dùng chính ffmpeg null muxer để đếm chính xác 100% số frame giải mã
    proc = subprocess.run(
        [
            backend.ffmpeg_exe,
            "-hide_banner",
            "-i",
            str(video_path),
            "-map",
            "0:v:0",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    stderr = proc.stderr

    stream_match = re.search(r"Stream #0:\d+[^\n]*Video:\s*([^\n]+)", stderr)
    if not stream_match:
        raise RuntimeError(f"Không đọc được thông tin video stream của {video_path.name}")
    stream_line = stream_match.group(1)

    res_match = re.search(r",\s*(\d{2,5})x(\d{2,5})(?:\s|\[|,|$)", stream_line)
    if not res_match:
        raise RuntimeError(f"Không đọc được độ phân giải của {video_path.name}: {stream_line}")
    width, height = int(res_match.group(1)), int(res_match.group(2))

    fps_match = re.search(r",\s*(\d+(?:\.\d+)?)\s*fps", stream_line)
    tbr_match = re.search(r",\s*(\d+(?:\.\d+)?)\s*tbr", stream_line)
    fps = float(fps_match.group(1)) if fps_match else (float(tbr_match.group(1)) if tbr_match else 0.0)

    codec_match = re.match(r"([a-zA-Z0-9_]+)", stream_line.strip())
    codec = codec_match.group(1) if codec_match else None
    pix_match = re.search(r",\s*([a-z0-9_]+)(?:\([^)]*\))?,\s*\d{2,5}x\d{2,5}", stream_line)
    pix_fmt = pix_match.group(1) if pix_match else None

    dur_match = re.search(r"Duration:\s*([0-9:.]+)", stderr)
    container_dur = _parse_hms_to_seconds(dur_match.group(1)) if dur_match else None

    frame_matches = re.findall(r"frame=\s*(\d+)", stderr)
    if not frame_matches:
        raise RuntimeError(f"Không đếm được số frame của {video_path.name}")
    frame_count = int(frame_matches[-1])

    duration_sec = (
        (frame_count / fps)
        if (frame_count > 0 and fps > 0)
        else (container_dur or 0.0)
    )

    return VideoMetadata(
        width=width,
        height=height,
        fps=round(fps, 4),
        duration_sec=round(duration_sec, 4),
        container_duration_sec=round(container_dur, 4) if container_dur is not None else None,
        frame_count=frame_count,
        codec=codec,
        pix_fmt=pix_fmt,
    )


def extract_frames_ffmpeg(
    video_path: Path,
    meta: VideoMetadata,
    wanted_indices: Sequence[int],
    backend: BackendInfo,
) -> Dict[int, "Image.Image"]:
    """
    Trích xuất chính xác từng frame theo chỉ số `n` trong 1 lượt chạy ffmpeg duy nhất,
    xuất raw RGB24 không nén để đảm bảo chuẩn từng pixel.
    """
    assert backend.ffmpeg_exe is not None
    unique_sorted = sorted(set(wanted_indices))
    select_expr = "+".join(f"eq(n\\,{idx})" for idx in unique_sorted)
    sync_flags = ["-fps_mode", "passthrough"] if backend.use_fps_mode else ["-vsync", "0"]

    cmd = [
        backend.ffmpeg_exe,
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(video_path),
        "-map",
        "0:v:0",
        "-vf",
        f"select={select_expr}",
        *sync_flags,
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True)
    if proc.returncode != 0:
        err = proc.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"FFmpeg trích xuất lỗi trên {video_path.name}: {err}")

    frame_size = meta.width * meta.height * 3
    actual_decoded = len(proc.stdout) // frame_size
    if actual_decoded != len(unique_sorted):
        raise RuntimeError(
            f"Số frame giải mã không khớp trên {video_path.name}: "
            f"mong đợi {len(unique_sorted)} ({unique_sorted}), nhận được {actual_decoded}."
        )

    frames: Dict[int, Image.Image] = {}
    for offset, frame_idx in enumerate(unique_sorted):
        raw = proc.stdout[offset * frame_size : (offset + 1) * frame_size]
        frames[frame_idx] = Image.frombytes("RGB", (meta.width, meta.height), raw)
    return frames


# =============================================================================
# PROBE & DECODE: OPENCV FALLBACK
# =============================================================================
def extract_video_opencv(
    video_path: Path,
) -> Tuple[VideoMetadata, Dict[int, "Image.Image"], int, int, List[int]]:
    """
    Fallback dùng OpenCV (`cv2.VideoCapture`) đọc tuần tự toàn bộ stream để đếm
    chính xác số frame thực tế và giữ lại frame đầu, frame giữa và cửa sổ frame cuối.
    """
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"OpenCV không mở được file {video_path}")

    fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
    est_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)

    first_frame: Optional[Image.Image] = None
    tail_ring: deque[Tuple[int, Image.Image]] = deque(maxlen=TAIL_INSPECT_FRAMES)
    est_mid_idx = max(0, est_frames // 2) if est_frames > 0 else -1
    cached_mid: Optional[Tuple[int, Image.Image]] = None

    idx = 0
    while True:
        ok, bgr = cap.read()
        if not ok:
            break
        if width == 0 or height == 0:
            height, width = bgr.shape[:2]

        if idx == 0 or idx == est_mid_idx or (est_frames > 0 and idx >= est_frames - TAIL_INSPECT_FRAMES - 4):
            rgb = bgr[:, :, ::-1]
            pil_img = Image.fromarray(rgb, mode="RGB")
            if idx == 0:
                first_frame = pil_img
            if idx == est_mid_idx:
                cached_mid = (idx, pil_img)
            tail_ring.append((idx, pil_img))
        else:
            # Nếu est_frames không có, vẫn duy trì tail ring
            if est_frames <= 0:
                rgb = bgr[:, :, ::-1]
                tail_ring.append((idx, Image.fromarray(rgb, mode="RGB")))
        idx += 1

    cap.release()
    total_frames = idx
    if total_frames == 0 or first_frame is None:
        raise RuntimeError(f"OpenCV không đọc được frame nào từ {video_path.name}")

    mid_idx = total_frames // 2
    frames: Dict[int, Image.Image] = {0: first_frame}
    for t_idx, t_img in tail_ring:
        frames[t_idx] = t_img

    # Đảm bảo mid_idx chính xác nếu số frame thực tế khác est_frames
    if cached_mid is not None and cached_mid[0] == mid_idx:
        frames[mid_idx] = cached_mid[1]
    elif mid_idx not in frames:
        cap2 = cv2.VideoCapture(str(video_path))
        cur = 0
        while cur <= mid_idx:
            ok, bgr = cap2.read()
            if not ok:
                break
            if cur == mid_idx:
                frames[mid_idx] = Image.fromarray(bgr[:, :, ::-1], mode="RGB")
                break
            cur += 1
        cap2.release()

    duration_sec = (total_frames / fps) if fps > 0 else 0.0
    meta = VideoMetadata(
        width=width,
        height=height,
        fps=round(fps, 4),
        duration_sec=round(duration_sec, 4),
        container_duration_sec=round(duration_sec, 4),
        frame_count=total_frames,
    )
    tail_indices = sorted(i for i in frames if i >= max(0, total_frames - TAIL_INSPECT_FRAMES))
    return meta, frames, 0, mid_idx, tail_indices


# =============================================================================
# GHÉP ẢNH ĐÔI SIDE-BY-SIDE CHO GOOGLE FLOW
# =============================================================================
def _load_badge_font(size: int) -> Tuple["ImageFont.FreeTypeFont | ImageFont.ImageFont", bool]:
    """Tải font TrueType sắc nét trên Windows/Linux/macOS; fallback về default font."""
    font_candidates = [
        Path("C:/Windows/Fonts/segoeuib.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf"),
        Path("C:/Windows/Fonts/seguisb.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
    ]
    for fp in font_candidates:
        if fp.is_file():
            try:
                return ImageFont.truetype(str(fp), size=size), True
            except Exception:
                continue
    return ImageFont.load_default(), False


def _draw_pill_badge(
    overlay: "Image.Image",
    x: int,
    y: int,
    text: str,
    font: "ImageFont.FreeTypeFont | ImageFont.ImageFont",
    bg_rgba: Tuple[int, int, int, int],
    border_rgba: Tuple[int, int, int, int],
    text_rgba: Tuple[int, int, int, int],
    accent_rgba: Optional[Tuple[int, int, int, int]] = None,
    anchor: str = "left",
) -> None:
    draw = ImageDraw.Draw(overlay, "RGBA")
    bbox = draw.textbbox((0, 0), text, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]

    pad_x = 12
    pad_y = 6
    dot_space = 14 if accent_rgba else 0
    box_w = text_w + pad_x * 2 + dot_space
    box_h = text_h + pad_y * 2

    if anchor == "center":
        left = x - box_w // 2
    elif anchor == "right":
        left = x - box_w
    else:
        left = x
    top = y
    right = left + box_w
    bottom = top + box_h

    draw.rounded_rectangle(
        (left, top, right, bottom),
        radius=8,
        fill=bg_rgba,
        outline=border_rgba,
        width=1,
    )

    text_x = left + pad_x
    if accent_rgba:
        dot_r = 4
        dot_cx = left + pad_x + dot_r
        dot_cy = top + box_h // 2
        draw.ellipse(
            (dot_cx - dot_r, dot_cy - dot_r, dot_cx + dot_r, dot_cy + dot_r),
            fill=accent_rgba,
        )
        text_x += dot_space

    text_y = top + pad_y - bbox[1]
    draw.text((text_x, text_y), text, font=font, fill=text_rgba)


def create_side_by_side_pair(
    left_img_path: Path,
    right_img_path: Path,
    out_path: Path,
    from_clip_id: str,
    to_clip_id: str,
    from_frame_idx: int,
    to_frame_idx: int,
) -> Tuple[int, int]:
    """
    Ghép đôi ngang 2 khung hình 16:9 gốc (`[last clip N] | [first clip N+1]`)
    giữ nguyên 100% độ phân giải gốc (ví dụ 1280x720 + 1280x720 -> 2560x720),
    kèm đường phân cách mảnh và nhãn góc trên dễ nhận diện khi upload Google Flow.
    """
    with Image.open(left_img_path) as im_l, Image.open(right_img_path) as im_r:
        left_rgb = im_l.convert("RGB")
        right_rgb = im_r.convert("RGB")

    # Chuẩn hóa chiều cao nếu 2 clip khác độ phân giải
    target_h = max(left_rgb.height, right_rgb.height)
    if left_rgb.height != target_h:
        new_w = round(left_rgb.width * (target_h / left_rgb.height))
        left_rgb = left_rgb.resize((new_w, target_h), Image.Resampling.LANCZOS)
    if right_rgb.height != target_h:
        new_w = round(right_rgb.width * (target_h / right_rgb.height))
        right_rgb = right_rgb.resize((new_w, target_h), Image.Resampling.LANCZOS)

    total_w = left_rgb.width + right_rgb.width
    canvas = Image.new("RGBA", (total_w, target_h), (0, 0, 0, 255))
    canvas.paste(left_rgb, (0, 0))
    canvas.paste(right_rgb, (left_rgb.width, 0))

    overlay = Image.new("RGBA", (total_w, target_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay, "RGBA")

    # Đường phân cách dọc mỏng 2px ngay ranh giới 2 khung hình
    seam_x = left_rgb.width
    draw.rectangle((seam_x - 1, 0, seam_x, target_h), fill=(255, 255, 255, 185))

    font_size = max(14, round(target_h * 0.025))
    font, supports_unicode = _load_badge_font(font_size)
    arrow = "→" if supports_unicode else "->"
    dot_sep = "•" if supports_unicode else "|"

    from_num = from_clip_id.split("-")[-1]
    to_num = to_clip_id.split("-")[-1]
    margin = max(14, round(target_h * 0.022))

    # Nhãn góc trên-trái cho khung bên trái (LAST của clip N)
    _draw_pill_badge(
        overlay=overlay,
        x=margin,
        y=margin,
        text=f"{from_clip_id.upper()} {dot_sep} LAST (f{from_frame_idx})",
        font=font,
        bg_rgba=(15, 18, 26, 200),
        border_rgba=(255, 255, 255, 85),
        text_rgba=(248, 250, 252, 255),
        accent_rgba=(251, 191, 36, 255),  # Amber = End/Last
        anchor="left",
    )

    # Nhãn góc trên-phải cho khung bên phải (FIRST của clip N+1)
    _draw_pill_badge(
        overlay=overlay,
        x=total_w - margin,
        y=margin,
        text=f"{to_clip_id.upper()} {dot_sep} FIRST (f{to_frame_idx})",
        font=font,
        bg_rgba=(15, 18, 26, 200),
        border_rgba=(255, 255, 255, 85),
        text_rgba=(248, 250, 252, 255),
        accent_rgba=(52, 211, 153, 255),  # Emerald = Start/First
        anchor="right",
    )

    # Nhãn nhỏ ở giữa phía trên chỉ cặp chuyển cảnh (PAIR XX -> YY)
    _draw_pill_badge(
        overlay=overlay,
        x=seam_x,
        y=margin,
        text=f"PAIR {from_num} {arrow} {to_num}",
        font=font,
        bg_rgba=(24, 24, 34, 220),
        border_rgba=(251, 191, 36, 170),
        text_rgba=(254, 243, 199, 255),
        anchor="center",
    )

    composed = Image.alpha_composite(canvas, overlay).convert("RGB")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    composed.save(out_path, format="PNG", compress_level=PNG_COMPRESS_LEVEL)
    return composed.width, composed.height


# =============================================================================
# TIỆN ÍCH ĐƯỜNG DẪN & CHẠY PIPELINE
# =============================================================================
def _rel_posix(path: Path) -> str:
    try:
        return path.resolve().relative_to(ROOT_DIR.resolve()).as_posix()
    except ValueError:
        return path.as_posix()


def _aspect_ratio_str(width: int, height: int) -> str:
    if width <= 0 or height <= 0:
        return "unknown"
    g = math.gcd(width, height)
    return f"{width // g}:{height // g}"


def discover_clips(video_dir: Path) -> List[Path]:
    """Lấy đúng danh sách clip-01.mp4 -> clip-10.mp4 theo thứ tự số."""
    pattern = re.compile(r"^clip-(\d+)\.mp4$", re.IGNORECASE)
    matched: List[Tuple[int, Path]] = []
    for p in video_dir.iterdir():
        if p.is_file():
            m = pattern.match(p.name)
            if m:
                matched.append((int(m.group(1)), p))
    matched.sort(key=lambda item: item[0])
    return [p for _, p in matched]


def save_lossless_png(image: "Image.Image", path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG", compress_level=PNG_COMPRESS_LEVEL)


def run_pipeline(
    video_dir: Path,
    output_dir: Path,
    preferred_backend: Optional[str] = None,
) -> Dict[str, object]:
    if not HAS_PIL:
        raise RuntimeError(
            "Thiếu thư viện Pillow (`PIL`). Cài nhanh bằng: python -m pip install pillow"
        )

    if not video_dir.is_dir():
        raise FileNotFoundError(f"Không tìm thấy thư mục video nguồn: {video_dir}")

    backend = detect_backend(preferred=preferred_backend)
    clips = discover_clips(video_dir)
    if not clips:
        raise FileNotFoundError(f"Không tìm thấy file clip-XX.mp4 nào trong {video_dir}")

    print(f"[INFO] Backend     : {backend.name}" + (f" ({backend.ffmpeg_exe})" if backend.ffmpeg_exe else ""))
    print(f"[INFO] Input dir   : {_rel_posix(video_dir)} ({len(clips)} clips)")
    print(f"[INFO] Output dir  : {_rel_posix(output_dir)}")
    if len(clips) != EXPECTED_CLIP_COUNT:
        print(
            f"[WARN] Phát hiện {len(clips)} clip (dự kiến {EXPECTED_CLIP_COUNT} clip-01..clip-10)."
        )
    print("-" * 78)

    output_dir.mkdir(parents=True, exist_ok=True)
    pairs_dir = output_dir / "_pairs"
    pairs_dir.mkdir(parents=True, exist_ok=True)

    clip_records: List[Dict[str, object]] = []
    clip_first_paths: Dict[str, Path] = {}
    clip_last_paths: Dict[str, Path] = {}

    for clip_path in clips:
        clip_id = clip_path.stem.lower()  # e.g. "clip-01"
        clip_out_dir = output_dir / clip_id

        if backend.name in ("system-ffmpeg", "imageio-ffmpeg"):
            meta = probe_video_ffmpeg(clip_path, backend)
            first_idx = 0
            mid_idx = meta.frame_count // 2
            tail_start = max(0, meta.frame_count - TAIL_INSPECT_FRAMES)
            tail_indices = list(range(tail_start, meta.frame_count))
            wanted = sorted({first_idx, mid_idx, *tail_indices})
            frames = extract_frames_ffmpeg(clip_path, meta, wanted, backend)
        else:
            meta, frames, first_idx, mid_idx, tail_indices = extract_video_opencv(clip_path)

        tail_metrics = [compute_frame_metrics(frames[idx], idx) for idx in tail_indices]
        last_decision = choose_clean_last_frame(tail_metrics)

        first_path = clip_out_dir / "first.png"
        mid_path = clip_out_dir / "mid.png"
        last_path = clip_out_dir / "last.png"

        save_lossless_png(frames[first_idx], first_path)
        save_lossless_png(frames[mid_idx], mid_path)
        save_lossless_png(frames[last_decision.frame_index], last_path)

        clip_first_paths[clip_id] = first_path
        clip_last_paths[clip_id] = last_path

        backoff_note = (
            f" [BACKOFF -{last_decision.backoff_frames}f: {last_decision.reason}]"
            if last_decision.backoff_frames > 0
            else ""
        )
        print(
            f"  [OK] {clip_path.name:<11} | {meta.width}x{meta.height} | "
            f"{meta.fps:5.2f} fps | {meta.duration_sec:6.2f}s | {meta.frame_count:4d}f | "
            f"first={first_idx}, mid={mid_idx}, last={last_decision.frame_index}"
            f" (luma={last_decision.mean_luma:.1f}){backoff_note}"
        )

        clip_records.append(
            {
                "id": clip_id,
                "filename": clip_path.name,
                "source_path": _rel_posix(clip_path),
                "width": meta.width,
                "height": meta.height,
                "resolution": f"{meta.width}x{meta.height}",
                "aspect_ratio": _aspect_ratio_str(meta.width, meta.height),
                "fps": meta.fps,
                "duration_sec": round(meta.duration_sec, 3),
                "container_duration_sec": (
                    round(meta.container_duration_sec, 3)
                    if meta.container_duration_sec is not None
                    else None
                ),
                "frame_count": meta.frame_count,
                "codec": meta.codec,
                "pix_fmt": meta.pix_fmt,
                "frames": {
                    "first": {
                        "path": _rel_posix(first_path),
                        "frame_index": first_idx,
                    },
                    "mid": {
                        "path": _rel_posix(mid_path),
                        "frame_index": mid_idx,
                    },
                    "last": {
                        "path": _rel_posix(last_path),
                        "frame_index": last_decision.frame_index,
                        "backoff_frames": last_decision.backoff_frames,
                        "fade_out_detected": last_decision.fade_out_detected,
                        "mean_luma": last_decision.mean_luma,
                        "reason": last_decision.reason,
                    },
                },
            }
        )

    print("-" * 78)
    print("[INFO] Đang tạo ảnh ghép đôi chuyển cảnh (_pairs)...")

    pair_records: List[Dict[str, object]] = []
    for i in range(len(clip_records) - 1):
        curr_rec = clip_records[i]
        next_rec = clip_records[i + 1]

        from_id = str(curr_rec["id"])
        to_id = str(next_rec["id"])
        from_num = from_id.split("-")[-1]
        to_num = to_id.split("-")[-1]

        pair_id = f"pair-{from_num}-{to_num}"
        pair_out_path = pairs_dir / f"{pair_id}.png"

        curr_frames = curr_rec["frames"]
        next_frames = next_rec["frames"]
        assert isinstance(curr_frames, dict) and isinstance(next_frames, dict)

        left_path = clip_last_paths[from_id]
        right_path = clip_first_paths[to_id]
        left_idx = int(curr_frames["last"]["frame_index"])
        right_idx = int(next_frames["first"]["frame_index"])

        pw, ph = create_side_by_side_pair(
            left_img_path=left_path,
            right_img_path=right_path,
            out_path=pair_out_path,
            from_clip_id=from_id,
            to_clip_id=to_id,
            from_frame_idx=left_idx,
            to_frame_idx=right_idx,
        )
        print(
            f"  [OK] {pair_out_path.name:<15} | {pw}x{ph} | "
            f"{from_id}/last (f{left_idx})  ->  {to_id}/first (f{right_idx})"
        )

        pair_records.append(
            {
                "id": pair_id,
                "from_clip": from_id,
                "to_clip": to_id,
                "from_frame_path": str(curr_frames["last"]["path"]),
                "to_frame_path": str(next_frames["first"]["path"]),
                "pair_image_path": _rel_posix(pair_out_path),
                "width": pw,
                "height": ph,
                "resolution": f"{pw}x{ph}",
            }
        )

    manifest: Dict[str, object] = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "backend": backend.name,
        "source_dir": _rel_posix(video_dir),
        "output_dir": _rel_posix(output_dir),
        "clip_count": len(clip_records),
        "pair_count": len(pair_records),
        "clips": clip_records,
        "pairs": pair_records,
    }

    manifest_path = output_dir / "manifest.json"
    manifest_path.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print("-" * 78)
    print(
        f"[DONE] Đã xuất {len(clip_records) * 3} frame đơn, "
        f"{len(pair_records)} ảnh ghép đôi, và manifest tại: {_rel_posix(manifest_path)}"
    )
    return manifest


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Trích xuất first/mid/last frame pixel-accurate và ghép cặp chuyển cảnh cho Google Flow."
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=STORY_VIDEO_DIR,
        help="Thư mục chứa clip-01.mp4 .. clip-10.mp4 (mặc định: public/video/story)",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=OUTPUT_ROOT_DIR,
        help="Thư mục xuất kết quả (mặc định: public/raw_images/flow_frames)",
    )
    parser.add_argument(
        "--backend",
        choices=["system-ffmpeg", "imageio-ffmpeg", "opencv-python"],
        default=None,
        help="Ép dùng backend cụ thể (mặc định: tự động chọn ffmpeg -> imageio-ffmpeg -> opencv-python)",
    )
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> int:
    # Bảo đảm stdout hỗ trợ UTF-8 trên Windows PowerShell
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    args = parse_args(argv)
    try:
        run_pipeline(
            video_dir=args.input,
            output_dir=args.output,
            preferred_backend=args.backend,
        )
        return 0
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
