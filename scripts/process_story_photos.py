#!/usr/bin/env python3
"""
Script chuyển đổi toàn bộ ảnh Hành trình Yêu trong `public/raw_images/story/`
sang định dạng `.webp` tối ưu cho 4G/Zalo (giữ nguyên màu gốc và tỷ lệ gốc)
và tự động sinh dữ liệu gom nhóm theo 4 Chương + Cột mốc vào `src/data/storyGallery.json`.

Thư viện sử dụng: pillow, pillow-heif (KHÔNG áp LUT / KHÔNG chỉnh màu).
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Tuple

from PIL import Image, ImageOps

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
    HEIF_ENABLED = True
except ImportError:
    HEIF_ENABLED = False

# =============================================================================
# ĐƯỜNG DẪN & THÔNG SỐ XUẤT WEBP
# =============================================================================
ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_STORY_DIR = ROOT_DIR / "public" / "raw_images" / "story"
OUT_FULL_DIR = ROOT_DIR / "public" / "images" / "story" / "full"
OUT_THUMBS_DIR = ROOT_DIR / "public" / "images" / "story" / "thumbs"
OUT_JSON_PATH = ROOT_DIR / "src" / "data" / "storyGallery.json"

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic"}

FULL_MAX_EDGE = 1400
FULL_QUALITY = 82
THUMB_MAX_EDGE = 560
THUMB_QUALITY = 76


@dataclass(frozen=True)
class ChapterMeta:
    id: str
    year: str
    tabLabel: str
    title: str
    subtitle: str


@dataclass(frozen=True)
class MilestoneMeta:
    id: str
    chapterId: str
    title: str
    subtitle: str
    year: str
    location: str


CHAPTERS: List[ChapterMeta] = [
    ChapterMeta(
        id="chapter-2023",
        year="2023",
        tabLabel="2023 • Khởi đầu",
        title="Khởi đầu & Những mùa Tết đầu tiên",
        subtitle="Từ khoảnh khắc tình cờ gặp nhau đến cái Tết ấm áp đầu tiên bên cạnh người thương.",
    ),
    ChapterMeta(
        id="chapter-2024",
        year="2024",
        tabLabel="2024 • Đà Nẵng",
        title="Chạm mốc 2 năm & Ký ức Đà Nẵng",
        subtitle="Những đêm pháo hoa rực rỡ, cắm trại Sơn Trà và mùa Giáng sinh ngọt ngào.",
    ),
    ChapterMeta(
        id="chapter-2025",
        year="2025",
        tabLabel="2025 • Những chuyến đi",
        title="Năm của những chuyến đi",
        subtitle="Cùng nhau đi qua Đà Lạt, Lý Sơn, Hội An, Huế và Quy Nhơn — gom đầy ký ức thanh xuân.",
    ),
    ChapterMeta(
        id="chapter-2026",
        year="2026",
        tabLabel="2026 • Trưởng thành",
        title="Trưởng thành & Về chung một nhà",
        subtitle="Măng Đen bình yên, ngày lễ tốt nghiệp tự hào và lời hẹn ước trăm năm.",
    ),
]

MILESTONE_CATALOG: Dict[str, MilestoneMeta] = {
    # Chương 1 — 2023
    "2023-khoi-dau": MilestoneMeta(
        id="2023-khoi-dau",
        chapterId="chapter-2023",
        title="Khởi Đầu",
        subtitle="Trước khi gặp nhau & lần đầu chạm mặt",
        year="2023",
        location="Quảng Ngãi",
    ),
    "2023-tet-le": MilestoneMeta(
        id="2023-tet-le",
        chapterId="chapter-2023",
        title="Tết & Lễ 2023",
        subtitle="Những mùa xuân lễ hội đầu tiên bên nhau",
        year="2023",
        location="Quảng Ngãi",
    ),
    # Chương 2 — 2024
    "2024-tet": MilestoneMeta(
        id="2024-tet",
        chapterId="chapter-2024",
        title="Tết 2024",
        subtitle="Du xuân rộn ràng đầu năm mới",
        year="2024",
        location="Quảng Ngãi",
    ),
    "2024-da-nang": MilestoneMeta(
        id="2024-da-nang",
        chapterId="chapter-2024",
        title="Kỷ niệm & Đà Nẵng 2024",
        subtitle="Mốc 2 năm, Pháo hoa, Sơn Trà & Sông Hàn",
        year="2024",
        location="Đà Nẵng",
    ),
    "2024-giang-sinh-yep": MilestoneMeta(
        id="2024-giang-sinh-yep",
        chapterId="chapter-2024",
        title="Giáng sinh & YEP 2024",
        subtitle="Đêm Noel ấm áp và tiệc cuối năm",
        year="2024",
        location="Đà Nẵng",
    ),
    # Chương 3 — 2025
    "2025-tet": MilestoneMeta(
        id="2025-tet",
        chapterId="chapter-2025",
        title="Tết 2025",
        subtitle="Sắc xuân tươi thắm bên gia đình",
        year="2025",
        location="Quảng Ngãi",
    ),
    "2025-da-lat": MilestoneMeta(
        id="2025-da-lat",
        chapterId="chapter-2025",
        title="Đà Lạt 2025",
        subtitle="Thành phố sương mù & những cung đường thông reo",
        year="2025",
        location="Đà Lạt",
    ),
    "2025-ly-son": MilestoneMeta(
        id="2025-ly-son",
        chapterId="chapter-2025",
        title="Lý Sơn 2025",
        subtitle="Biển xanh nắng gió giữa đảo ngọc",
        year="2025",
        location="Đảo Lý Sơn",
    ),
    "2025-hoi-an": MilestoneMeta(
        id="2025-hoi-an",
        chapterId="chapter-2025",
        title="Hội An 2025",
        subtitle="Chiều phố cổ & ánh đèn lồng dịu êm",
        year="2025",
        location="Hội An",
    ),
    "2025-hue": MilestoneMeta(
        id="2025-hue",
        chapterId="chapter-2025",
        title="Huế 2025",
        subtitle="Ghé thăm nét mộng mơ đất Cố đô",
        year="2025",
        location="Huế",
    ),
    "2025-quy-nhon": MilestoneMeta(
        id="2025-quy-nhon",
        chapterId="chapter-2025",
        title="Quy Nhơn 2025",
        subtitle="Biển chiều trong trẻo & hoàng hôn miền Trung",
        year="2025",
        location="Quy Nhơn",
    ),
    "2025-giang-sinh": MilestoneMeta(
        id="2025-giang-sinh",
        chapterId="chapter-2025",
        title="Giáng sinh 2025",
        subtitle="Mùa Noel an lành cuối năm",
        year="2025",
        location="Giáng sinh",
    ),
    # Chương 4 — 2026
    "2026-sinh-nhat": MilestoneMeta(
        id="2026-sinh-nhat",
        chapterId="chapter-2026",
        title="Sinh nhật 2026",
        subtitle="Thêm tuổi mới với thật nhiều tiếng cười",
        year="2026",
        location="Sinh nhật",
    ),
    "2026-mang-den": MilestoneMeta(
        id="2026-mang-den",
        chapterId="chapter-2026",
        title="Măng Đen 2026",
        subtitle="Bình yên giữa rừng thông đại ngàn",
        year="2026",
        location="Măng Đen",
    ),
    "2026-tet": MilestoneMeta(
        id="2026-tet",
        chapterId="chapter-2026",
        title="Tết 2026",
        subtitle="Mùa xuân trước thềm về chung một nhà",
        year="2026",
        location="Quảng Ngãi",
    ),
    "2026-tot-nghiep": MilestoneMeta(
        id="2026-tot-nghiep",
        chapterId="chapter-2026",
        title="Tốt nghiệp 2026",
        subtitle="Cột mốc trưởng thành đầy tự hào",
        year="2026",
        location="Lễ Tốt nghiệp",
    ),
}

MILESTONE_ORDER = list(MILESTONE_CATALOG.keys())


def strip_accents(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def slugify_ascii(text: str) -> str:
    ascii_text = strip_accents(text).lower()
    ascii_text = re.sub(r"[^a-z0-9]+", "-", ascii_text)
    return ascii_text.strip("-") or "photo"


def parse_sort_key(path: Path) -> Tuple[float, str]:
    """Parse số thực ở đầu tên file (VD: 0.1, 1, 14, 53.1, 76) để xếp đúng trình tự thời gian."""
    match = re.match(r"^\s*(\d+(?:\.\d+)?)", path.stem)
    num = float(match.group(1)) if match else float("inf")
    return (num, strip_accents(path.name).lower())


def clean_caption(stem: str) -> str:
    """Làm sạch caption tiếng Việt: bỏ số đầu, thay dấu gạch dưới, sửa lỗi chính tả & viết hoa chuẩn."""
    body = re.sub(r"^\s*\d+(?:\.\d+)?\s*[-_\s]*", "", stem).strip()
    body = body.replace("_", " ")
    body = re.sub(r"\s+", " ", body).strip()

    # Sửa lỗi chính tả & chuẩn hóa tên địa danh / sự kiện tiếng Việt
    replacements = [
        (r"(?i)\bmerry\s+chrismast\b", "Merry Christmas"),
        (r"(?i)\bchrismast\b", "Christmas"),
        (r"(?i)\bđà\s+nẵng\b", "Đà Nẵng"),
        (r"(?i)\bđà\s+lạt\b", "Đà Lạt"),
        (r"(?i)\blý\s+sơn\b", "Lý Sơn"),
        (r"(?i)\bhội\s+an\b", "Hội An"),
        (r"(?i)\bmăng\s+đen\b", "Măng Đen"),
        (r"(?i)\bquy\s+nhơn\b", "Quy Nhơn"),
        (r"(?i)\bsơn\s+trà\b", "Sơn Trà"),
        (r"(?i)\bsông\s+hàn\b", "Sông Hàn"),
        (r"(?i)\bpháo\s+hoa\b", "Pháo hoa"),
        (r"(?i)\bcamping\b", "Camping"),
        (r"(?i)\banniversary\s+2\s+years\b", "Kỷ niệm 2 năm yêu nhau"),
        (r"(?i)\bbirthday\s+2026\b", "Sinh nhật 2026"),
        (r"(?i)\byep\s+2024\b", "Year End Party 2024"),
        (r"(?i)^trước khi gặp nhau$", "Trước khi gặp nhau"),
        (r"(?i)^gặp nhau$", "Lần đầu gặp nhau"),
    ]
    for pattern, repl in replacements:
        body = re.sub(pattern, repl, body)

    if body:
        body = body[0].upper() + body[1:]
    return body or "Khoảnh khắc kỷ niệm"


def classify_milestone_id(stem: str) -> str:
    """Phân loại file vào đúng Milestone dựa trên từ khóa trong tên file gốc."""
    normalized = strip_accents(stem).lower().replace("_", " ")

    # Chương 1 — 2023
    if "truoc khi gap nhau" in normalized or "gap nhau" in normalized:
        return "2023-khoi-dau"
    if ("tet 2023" in normalized) or ("le 2023" in normalized):
        return "2023-tet-le"

    # Chương 2 — 2024
    if "tet 2024" in normalized:
        return "2024-tet"
    if (
        "da nang" in normalized
        or "anniversary" in normalized
        or "phao hoa" in normalized
        or "son tra" in normalized
        or "song han" in normalized
    ):
        return "2024-da-nang"
    if ("chrismast 2024" in normalized) or ("christmas 2024" in normalized) or ("yep 2024" in normalized):
        return "2024-giang-sinh-yep"

    # Chương 3 — 2025
    if "tet 2025" in normalized:
        return "2025-tet"
    if "da lat" in normalized:
        return "2025-da-lat"
    if "ly son" in normalized:
        return "2025-ly-son"
    if "hoi an" in normalized:
        return "2025-hoi-an"
    if "hue" in normalized:
        return "2025-hue"
    if "quy nhon" in normalized:
        return "2025-quy-nhon"
    if ("chrismast 2025" in normalized) or ("christmas 2025" in normalized):
        return "2025-giang-sinh"

    # Chương 4 — 2026
    if "birthday" in normalized or "sinh nhat" in normalized:
        return "2026-sinh-nhat"
    if "mang den" in normalized:
        return "2026-mang-den"
    if "tet 2026" in normalized:
        return "2026-tet"
    if "tot nghiep" in normalized:
        return "2026-tot-nghiep"

    # Fallback theo năm nếu xuất hiện ảnh mới về sau
    if "2023" in normalized:
        return "2023-tet-le"
    if "2024" in normalized:
        return "2024-da-nang"
    if "2025" in normalized:
        return "2025-da-lat"
    return "2026-tot-nghiep"


def resize_preserve_aspect(img: Image.Image, max_edge: int) -> Image.Image:
    """Thu nhỏ giữ nguyên 100% tỷ lệ gốc (không phóng to nếu ảnh gốc đã nhỏ hơn max_edge)."""
    w, h = img.size
    longest = max(w, h)
    if longest <= max_edge:
        return img.copy()

    scale = max_edge / float(longest)
    new_size = (max(1, round(w * scale)), max(1, round(h * scale)))
    return img.resize(new_size, Image.Resampling.LANCZOS)


def pick_cover_thumbs(photos: List[dict]) -> List[str]:
    """Chọn tối đa 3 ảnh đại diện trải đều trong chuyến đi cho chồng Polaroid."""
    count = len(photos)
    if count == 0:
        return []
    if count <= 3:
        return [p["thumb"] for p in photos]

    indices = [0, count // 2, count - 1]
    return [photos[i]["thumb"] for i in indices]


def clean_output_dir(directory: Path) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    for existing in directory.glob("*.webp"):
        existing.unlink()


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    print("=" * 78)
    print("  CHUYỂN ĐỔI ẢNH HÀNH TRÌNH YÊU -> WEBP & SINH src/data/storyGallery.json")
    print("=" * 78)

    if not HEIF_ENABLED:
        print("[LƯU Ý] Chưa cài 'pillow-heif' — nếu có file .heic nguyên bản hãy chạy:")
        print("        py -m pip install -r scripts/requirements.txt")

    if not RAW_STORY_DIR.exists():
        print(f"[LỖI] Không tìm thấy thư mục: {RAW_STORY_DIR}")
        return 1

    raw_files = [
        p
        for p in RAW_STORY_DIR.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    ]
    raw_files.sort(key=parse_sort_key)

    if not raw_files:
        print(f"[LỖI] Không có file ảnh nào trong {RAW_STORY_DIR}")
        return 1

    clean_output_dir(OUT_FULL_DIR)
    clean_output_dir(OUT_THUMBS_DIR)

    milestone_photos: Dict[str, List[dict]] = {mid: [] for mid in MILESTONE_ORDER}

    total_full_kb = 0.0
    total_thumb_kb = 0.0
    processed = 0
    failed: List[str] = []

    for seq_idx, src_path in enumerate(raw_files, start=1):
        caption = clean_caption(src_path.stem)
        slug_body = slugify_ascii(caption)
        out_filename = f"{seq_idx:03d}-{slug_body}.webp"
        full_path = OUT_FULL_DIR / out_filename
        thumb_path = OUT_THUMBS_DIR / out_filename

        try:
            with Image.open(src_path) as raw_img:
                # 1. Chuẩn hóa hướng EXIF & giữ nguyên màu gốc (convert RGB)
                img = ImageOps.exif_transpose(raw_img).convert("RGB")

                # 2. Bản Full (cạnh dài <= 1400px, quality 82)
                full_img = resize_preserve_aspect(img, FULL_MAX_EDGE)
                full_w, full_h = full_img.size
                full_img.save(
                    full_path,
                    format="WEBP",
                    quality=FULL_QUALITY,
                    method=4,
                )

                # 3. Bản Thumb (cạnh dài <= 560px, quality 76)
                thumb_img = resize_preserve_aspect(img, THUMB_MAX_EDGE)
                thumb_img.save(
                    thumb_path,
                    format="WEBP",
                    quality=THUMB_QUALITY,
                    method=4,
                )

            full_kb = full_path.stat().st_size / 1024.0
            thumb_kb = thumb_path.stat().st_size / 1024.0
            total_full_kb += full_kb
            total_thumb_kb += thumb_kb

            milestone_id = classify_milestone_id(src_path.stem)
            milestone_photos[milestone_id].append(
                {
                    "id": f"story-{seq_idx:03d}",
                    "src": f"images/story/full/{out_filename}",
                    "thumb": f"images/story/thumbs/{out_filename}",
                    "width": full_w,
                    "height": full_h,
                    "caption": caption,
                }
            )
            processed += 1
        except Exception as exc:  # noqa: BLE001
            failed.append(f"{src_path.name}: {exc}")
            print(f"[LỖI] Không xử lý được '{src_path.name}': {exc}")

    # Tạo cấu trúc JSON gọn sạch cho Frontend
    milestones_payload = []
    for mid in MILESTONE_ORDER:
        photos = milestone_photos[mid]
        if not photos:
            continue
        meta = MILESTONE_CATALOG[mid]
        milestones_payload.append(
            {
                "id": meta.id,
                "chapterId": meta.chapterId,
                "title": meta.title,
                "subtitle": meta.subtitle,
                "year": meta.year,
                "location": meta.location,
                "photoCount": len(photos),
                "coverThumbs": pick_cover_thumbs(photos),
                "photos": photos,
            }
        )

    chapters_payload = []
    for ch in CHAPTERS:
        ch_milestones = [m for m in milestones_payload if m["chapterId"] == ch.id]
        ch_photo_count = sum(m["photoCount"] for m in ch_milestones)
        chapters_payload.append(
            {
                "id": ch.id,
                "year": ch.year,
                "tabLabel": ch.tabLabel,
                "title": ch.title,
                "subtitle": ch.subtitle,
                "photoCount": ch_photo_count,
                "milestoneCount": len(ch_milestones),
            }
        )

    gallery_data = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "totalPhotos": processed,
        "chapters": chapters_payload,
        "milestones": milestones_payload,
    }

    OUT_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON_PATH.write_text(
        json.dumps(gallery_data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print("-" * 78)
    print(f"[OK] Đã chuyển đổi: {processed}/{len(raw_files)} ảnh sang WebP.")
    print(f"     - Tổng dung lượng Full   : {total_full_kb / 1024:.2f} MB ({OUT_FULL_DIR})")
    print(f"     - Tổng dung lượng Thumbs : {total_thumb_kb / 1024:.2f} MB ({OUT_THUMBS_DIR})")
    print(f"     - File JSON              : {OUT_JSON_PATH}")
    print("-" * 78)
    for m in milestones_payload:
        print(f"  • [{m['year']}] {m['title']:28s} : {m['photoCount']:2d} ảnh")

    if failed:
        print(f"\n[CẢNH BÁO] {len(failed)} file gặp lỗi:")
        for item in failed:
            print("  -", item)
        return 1

    return 0


if __name__ == "__main__":
    sys.exit(main())
