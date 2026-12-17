#!/usr/bin/env python3
"""
Script xử lý ảnh cưới siêu nhẹ (thuần Pillow + pillow-lut) cho Thiệp Cưới Online:
1. Chuẩn hóa hướng EXIF (ImageOps.exif_transpose)
2. Cắt bỏ watermark viền đáy (nếu có) & crop đúng tỷ lệ không cắt mất đầu (ImageOps.fit)
3. Áp bộ lọc màu đồng bộ từ scripts/lut.cube (pha trộn LUT_INTENSITY = 0.65)
4. Hiệu ứng Dreamy Soft-Glow (GaussianBlur radius=5, blend 0.12) + tăng sáng nhẹ (1.03)
5. Nén Progressive JPEG tối ưu cho Zalo / 4G (hero <= 420KB, ảnh khác <= 320KB)
"""

from __future__ import annotations

import io
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Tuple

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

try:
    from pillow_lut import load_cube_file
except ImportError:
    load_cube_file = None  # type: ignore[assignment]

# =============================================================================
# CẤU HÌNH ĐƯỜNG DẪN & THÔNG SỐ CHỈNH MÀU
# =============================================================================
ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT_DIR / "public" / "raw_images"
OUT_DIR = ROOT_DIR / "public" / "images"
LUT_PATH = ROOT_DIR / "scripts" / "lut.cube"

# Cường độ pha trộn bộ lọc màu LUT (0.0 = ảnh gốc, 1.0 = 100% LUT)
LUT_INTENSITY = 0.65

# Hiệu ứng làm mịn & sáng dịu (Dreamy Soft-Glow)
SOFT_GLOW_RADIUS = 5
SOFT_GLOW = 0.12
BRIGHTNESS_FACTOR = 1.03

# Ngưỡng nén tối ưu cho Mobile / Zalo / 4G
QUALITY_MAX = 88
QUALITY_MIN = 72
HERO_MAX_KB = 420
OTHER_MAX_KB = 320

# Tọa độ centering mặc định (x, y) cho ImageOps.fit
CENTERING_PORTRAIT = (0.5, 0.22)          # Chân dung dọc (groom, bride — chừa khoảng trống cho khung vòm)
CENTERING_GALLERY_VERTICAL = (0.5, 0.30)  # Ảnh đôi / ảnh đứng dọc trong gallery
CENTERING_HORIZONTAL = (0.5, 0.45)        # Ảnh ngang (hero, story)


@dataclass(frozen=True)
class PhotoSpec:
    source: str
    target: str
    size: Tuple[int, int]
    centering: Tuple[float, float]
    max_kb: int = OTHER_MAX_KB
    trim_bottom: float = 0.0  # Tỷ lệ cắt bỏ viền đáy trước khi crop (VD: 0.08 cho watermark điện thoại)
    note: str = ""


# =============================================================================
# BẢNG ÁNH XẠ 15 ẢNH GỐC -> 15 ẢNH ĐÍCH (Dễ dàng thay đổi thứ tự / centering)
# =============================================================================
# Lưu ý: Một số ảnh gốc chụp dọc 9:16 có chủ thể đứng ở nửa dưới khung hình
# (dưới tán hoa phượng / hoa giấy), nên đã tinh chỉnh nhẹ tọa độ y để giữ trọn
# khuôn mặt & tay nắm nhau thay vì cắt ngang đầu.
IMAGE_MAPPING: list[PhotoSpec] = [
    # 1. Ảnh bìa Hero (16:9) — Ảnh đôi lãng mạn nhất dưới tán hoa phượng đỏ
    PhotoSpec(
        source="MEITU_20260607_190636829.jpg",
        target="hero.jpg",
        size=(1920, 1080),
        centering=(0.5, 0.72),  # Mặc định ngang là 0.45; tinh chỉnh 0.72 vì 2 bạn đứng ở nửa dưới tán cây
        max_kb=HERO_MAX_KB,
        note="Hero 16:9 — Cặp đôi nhìn nhau nắm tay dưới tán hoa phượng",
    ),

    # 2–3. Chân dung đơn Chú rể & Cô dâu (3:4 dọc — chừa vòm trên đầu)
    PhotoSpec(
        source="hQ83iDkIeP.jpg",
        target="groom.jpg",
        size=(900, 1200),
        centering=CENTERING_PORTRAIT,
        note="Chú rể — Chân dung đơn cười rõ mặt bên vách đá biển",
    ),
    PhotoSpec(
        source="IMG_20260607_102115.jpg",
        target="bride.jpg",
        size=(900, 1200),
        centering=CENTERING_PORTRAIT,
        note="Cô dâu — Chân dung đơn rạng rỡ dưới tán hoa phượng",
    ),

    # 4–7. Câu chuyện tình yêu (4:3 ngang — ưu tiên ảnh đôi)
    PhotoSpec(
        source="IMG_20260214_095453.jpg",
        target="story-1.jpg",
        size=(1200, 900),
        centering=CENTERING_HORIZONTAL,
        trim_bottom=0.075,  # Cắt sạch dải watermark Vivo ở cạnh dưới
        note="Story 1 — Cặp đôi giữa vườn hoa hướng dương",
    ),
    PhotoSpec(
        source="IMG_20260214_102737.jpg",
        target="story-2.jpg",
        size=(1200, 900),
        centering=CENTERING_HORIZONTAL,
        trim_bottom=0.075,  # Cắt sạch dải watermark Vivo ở cạnh dưới
        note="Story 2 — Cặp đôi chụp gương giữa đồi hoa cúc trắng",
    ),
    PhotoSpec(
        source="MEITU_20260607_190754134.jpg",
        target="story-3.jpg",
        size=(1200, 900),
        centering=(0.5, 0.60),  # Tinh chỉnh từ 0.45 để lấy trọn mặt & bàn tay nắm nhau
        note="Story 3 — Cặp đôi cận cảnh nắm tay dưới hoa phượng",
    ),
    PhotoSpec(
        source="MEITU_20260607_190535881.jpg",
        target="story-4.jpg",
        size=(1200, 900),
        centering=(0.5, 0.74),  # Tinh chỉnh từ 0.45 để lấy trọn hai bạn đứng nắm tay
        note="Story 4 — Cặp đôi đứng nắm tay hướng về phía trước",
    ),

    # 8–15. Album ảnh cưới (8 ảnh còn lại, không trùng lặp)
    PhotoSpec(
        source="MEITU_20260607_191304212.jpg",
        target="gallery-1.jpg",
        size=(1200, 1600),
        centering=CENTERING_GALLERY_VERTICAL,
        note="Gallery 1 (3:4) — Cặp đôi cười rạng rỡ dưới tán hoa phượng",
    ),
    PhotoSpec(
        source="2hIetbINy56.jpg",
        target="gallery-2.jpg",
        size=(1600, 1200),
        centering=(0.5, 0.82),
        note="Gallery 2 (4:3) — Chú rể bên bãi biển trong xanh",
    ),
    PhotoSpec(
        source="IMG_20260607_104415.jpg",
        target="gallery-3.jpg",
        size=(1200, 1500),
        centering=CENTERING_GALLERY_VERTICAL,
        note="Gallery 3 (4:5) — Cô dâu cầm máy ảnh dưới hoa phượng",
    ),
    PhotoSpec(
        source="IMG_20260607_104345.jpg",
        target="gallery-4.jpg",
        size=(1200, 1200),
        centering=CENTERING_HORIZONTAL,
        note="Gallery 4 (1:1) — Cận cảnh nghệ thuật Cô dâu với hoa phượng",
    ),
    PhotoSpec(
        source="IMG_20261128_102131_1.jpg",
        target="gallery-5.jpg",
        size=(1200, 1600),
        centering=(0.5, 0.65),
        note="Gallery 5 (3:4) — Chú rể dưới giàn hoa giấy tím bên hồ",
    ),
    PhotoSpec(
        source="D577t9bTEv.jpg",
        target="gallery-6.jpg",
        size=(1600, 1200),
        centering=(0.5, 0.65),
        note="Gallery 6 (4:3) — Góc nghiêng Chú rể nhìn ra biển xanh",
    ),
    PhotoSpec(
        source="IMG_20260607_104406.jpg",
        target="gallery-7.jpg",
        size=(1200, 1500),
        centering=CENTERING_GALLERY_VERTICAL,
        note="Gallery 7 (4:5) — Góc nghiêng Cô dâu cài hoa phượng",
    ),
    PhotoSpec(
        source="IMG_20261128_102126.jpg",
        target="gallery-8.jpg",
        size=(1200, 1200),
        centering=(0.5, 0.65),
        note="Gallery 8 (1:1) — Toàn cảnh vòm hoa giấy tím bên hồ",
    ),
]


def load_lut_filter(lut_path: Path):
    """Nạp file 3D LUT (.cube) an toàn, bỏ qua nhẹ nhàng nếu thiếu file hoặc lỗi."""
    if load_cube_file is None:
        print("[CẢNH BÁO] Chưa cài đặt 'pillow-lut'. Tạm bỏ qua bước áp bộ lọc màu LUT.")
        return None

    if not lut_path.exists():
        print(f"[CẢNH BÁO] Không tìm thấy file LUT tại '{lut_path}'. Tạm bỏ qua bước LUT.")
        return None

    try:
        with lut_path.open("r", encoding="utf-8", errors="ignore") as f:
            lut = load_cube_file(f)
        print(f"[OK] Đã nạp bộ lọc màu LUT: {lut_path.name} (intensity={LUT_INTENSITY})")
        return lut
    except Exception as exc:  # noqa: BLE001
        print(f"[CẢNH BÁO] Không thể đọc file LUT '{lut_path.name}' ({exc}). Tạm bỏ qua bước LUT.")
        return None


def apply_wedding_grade(img: Image.Image, lut) -> Image.Image:
    """Áp dụng LUT blend + Dreamy Soft-Glow + tăng sáng nhẹ."""
    rgb = img.convert("RGB")

    # 1. Áp bộ lọc màu đồng bộ từ scripts/lut.cube và trộn theo LUT_INTENSITY
    if lut is not None and LUT_INTENSITY > 0:
        lut_img = rgb.filter(lut)
        rgb = Image.blend(rgb, lut_img, LUT_INTENSITY)

    # 2. Hiệu ứng Dreamy Soft-Glow (làm mịn sáng da nhẹ nhàng)
    if SOFT_GLOW > 0:
        blurred = rgb.filter(ImageFilter.GaussianBlur(radius=SOFT_GLOW_RADIUS))
        rgb = Image.blend(rgb, blurred, SOFT_GLOW)

    # 3. Tăng sáng nhẹ tạo cảm giác trong trẻo, sang trọng
    if BRIGHTNESS_FACTOR != 1.0:
        rgb = ImageEnhance.Brightness(rgb).enhance(BRIGHTNESS_FACTOR)

    return rgb


def save_optimized_jpeg(img: Image.Image, out_path: Path, max_kb: int) -> Tuple[int, float]:
    """
    Xuất Progressive JPEG, tự động dò quality từ QUALITY_MAX xuống QUALITY_MIN
    sao cho dung lượng <= max_kb (tối ưu tải mượt trên Zalo / 4G).
    """
    target_bytes = max_kb * 1024
    chosen_quality = QUALITY_MIN
    best_data = b""

    for quality in range(QUALITY_MAX, QUALITY_MIN - 1, -2):
        buf = io.BytesIO()
        img.save(
            buf,
            format="JPEG",
            quality=quality,
            optimize=True,
            progressive=True,
            subsampling="4:2:0",
        )
        data = buf.getvalue()
        best_data = data
        chosen_quality = quality
        if len(data) <= target_bytes:
            break

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(best_data)
    return chosen_quality, len(best_data) / 1024.0


def process_single_photo(spec: PhotoSpec, lut) -> bool:
    src_path = RAW_DIR / spec.source
    dst_path = OUT_DIR / spec.target

    if not src_path.exists():
        print(f"[BỎ QUA] Không tìm thấy ảnh gốc: {src_path}")
        return False

    with Image.open(src_path) as raw_img:
        # 1. Chuẩn hóa hướng theo EXIF
        img = ImageOps.exif_transpose(raw_img).convert("RGB")

        # (Tùy chọn) Cắt bỏ viền watermark ở cạnh dưới trước khi crop tỷ lệ
        if spec.trim_bottom > 0:
            w, h = img.size
            trimmed_h = int(h * (1.0 - spec.trim_bottom))
            img = img.crop((0, 0, w, trimmed_h))

        # 2. Crop đúng tỷ lệ đích bằng LANCZOS & centering tùy biến
        img = ImageOps.fit(
            img,
            spec.size,
            method=Image.Resampling.LANCZOS,
            centering=spec.centering,
        )

        # 3 & 4. Áp LUT màu đồng bộ + Dreamy Soft-Glow + Brightness
        img = apply_wedding_grade(img, lut)

        # 5. Xuất Progressive JPEG nén tối ưu cho Mobile/Zalo
        quality, size_kb = save_optimized_jpeg(img, dst_path, spec.max_kb)

    status = "OK" if size_kb <= spec.max_kb else f"HƠI NẶNG (>{spec.max_kb}KB)"
    print(
        f"[{status:2s}] {spec.source:30s} -> {spec.target:14s} "
        f"| {spec.size[0]}x{spec.size[1]} | q={quality} | {size_kb:6.1f} KB"
    )
    return True


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    print("=" * 78)
    print("  XỬ LÝ ẢNH CƯỚI TỰ ĐỘNG (Pillow + 3D LUT + Dreamy Soft-Glow)")
    print("=" * 78)

    if not RAW_DIR.exists():
        print(f"[LỖI] Không tìm thấy thư mục ảnh gốc: {RAW_DIR}")
        return 1

    # Kiểm tra trùng lặp nguồn/đích trong bảng IMAGE_MAPPING
    sources = [item.source for item in IMAGE_MAPPING]
    targets = [item.target for item in IMAGE_MAPPING]
    if len(set(sources)) != len(sources):
        print("[CẢNH BÁO] Có ảnh nguồn bị trùng trong IMAGE_MAPPING!")
    if len(set(targets)) != len(targets):
        print("[LỖI] Có tên file đích bị trùng trong IMAGE_MAPPING!")
        return 1

    lut = load_lut_filter(LUT_PATH)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    processed = 0
    for spec in IMAGE_MAPPING:
        if process_single_photo(spec, lut):
            processed += 1

    print("-" * 78)
    print(f"Hoàn tất: {processed}/{len(IMAGE_MAPPING)} ảnh đã được xuất ra '{OUT_DIR}'.")
    return 0 if processed == len(IMAGE_MAPPING) else 1


if __name__ == "__main__":
    sys.exit(main())
