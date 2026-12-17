# Thiệp Cưới Online (Interactive Wedding Invitation)

Dự án web **Thiệp Cưới Online** tối ưu hiệu năng **60fps** cho màn hình di động (đặc biệt trình duyệt tích hợp Zalo / Messenger), xây dựng bằng **React + TypeScript + Vite + Tailwind CSS + Framer Motion + HTML5 Canvas**, đóng gói sẵn bằng **Docker + Nginx**.

---

## 1. Chạy nhanh bằng Docker

Đảm bảo máy đã bật Docker Desktop, sau đó chạy lệnh tại thư mục gốc dự án:

```bash
docker compose up --build
```

Sau khi build hoàn tất, mở trình duyệt tại:

- **URL mặc định:** `http://localhost:8080`
- Dừng container: `docker compose down`

> **Chế độ phát triển có Hot Reload (tự động cập nhật ngay khi bấm `Ctrl + S`):**
> - **Chạy trực tiếp trên máy (nhanh nhất):**
>   ```bash
>   npm install
>   npm run dev
>   ```
>   Mở trình duyệt tại `http://localhost:5173/?name=Anh+Minh` — sửa code/config và bấm `Ctrl + S` sẽ tự reload tức thì.
> - **Chạy Hot Reload bằng Docker:**
>   ```bash
>   docker compose -f docker-compose.dev.yml up
>   ```
>   Mở trình duyệt tại `http://localhost:5173/?name=Anh+Minh`.
> - **Lưu ý:** Bản `docker compose up --build` (cổng `8080`) là bản **Production Nginx** phục vụ file build tĩnh, nên chỉ cập nhật khi chạy lại `docker compose up --build`.

---

## 2. Test link cá nhân hóa khách mời

Thiệp tự động đọc query parameter `?name=...` trên URL để điền sẵn tên khách mời ở màn hình mở đầu, màn hình chào *"Trân trọng kính mời"*, phần Hero và form xác nhận tham dự (RSVP):

- **Khách mời có tên sẵn:**  
  `http://localhost:8080/?name=Anh+Minh`  
  `http://localhost:8080/?name=Ch%E1%BB%8B+Lan+%26+Gia+%C4%90%C3%ACnh`
- **Không truyền `?name`:**  
  `http://localhost:8080/` — Ô nhập tên để trống cho khách tự nhập (nếu bấm **Mở thiệp** luôn sẽ tự hiển thị **"Quý khách"**).
- Để test lại luồng mở thiệp 5 giai đoạn bất kỳ lúc nào, kéo xuống cuối trang và bấm **"Xem lại hiệu ứng mở thiệp"**.

---

## 3. Hướng dẫn tùy biến nội dung, ảnh thật & nhạc nền

### a. Sửa toàn bộ nội dung thiệp
Mở file cấu hình trung tâm duy nhất:

- [`src/config/weddingConfig.ts`](src/config/weddingConfig.ts)

Tại đây bạn có thể chỉnh sửa:
- Tên cô dâu / chú rể, tên phụ huynh hai bên, monogram, hashtag.
- Ngày giờ cưới (`weddingDateIso` cho đồng hồ đếm ngược, ngày Dương lịch & Âm lịch).
- Cột mốc câu chuyện tình yêu (`loveStory.milestones`).
- Danh sách sự kiện (`eventsSection.events`) — kèm link Google Maps và tự động xuất file lịch `.ics`.
- Thông tin ngân hàng & mã QR (`gift.accounts`).
- Danh sách lời chúc mẫu (`rsvp.initialGuestbookEntries`).

### b. Thay ảnh cưới thật
1. Chép ảnh của bạn vào thư mục `public/images/` (định dạng `.jpg`, `.webp`, hoặc `.png`).
   - Ảnh bìa Hero (`16:9`, khuyến nghị `1920×1080`): `public/images/hero.jpg`
   - Ảnh chân dung Chú rể / Cô dâu (`3:4`, khuyến nghị `900×1200`): `public/images/groom.jpg`, `public/images/bride.jpg`
   - Ảnh câu chuyện tình yêu (`4:3`, `1200×900`): `public/images/story-1.jpg` ... `story-4.jpg`
   - Ảnh album cưới (`gallery-1.jpg` ... `gallery-8.jpg`, theo tỷ lệ gợi ý hiển thị ngay trên từng khung mẫu)
   - Ảnh mã QR ngân hàng (`1:1`, `600×600`): `public/images/qr-groom.png`, `public/images/qr-bride.png`
2. Cập nhật lại đường dẫn tương ứng trong `src/config/weddingConfig.ts` (ví dụ đổi `/images/hero.svg` thành `/images/hero.jpg`).

### c. Thêm nhạc nền
1. Đặt file nhạc MP3 (khuyến nghị `< 5MB`, `128kbps` để tải mượt trên 4G/Zalo) vào:
   ```text
   public/audio/bgm.mp3
   ```
2. Khi khách chạm nút **"Mở thiệp"**, nhạc sẽ tự động phát hợp lệ theo chính sách autoplay của trình duyệt di động, và có thể Bật/Tắt bất kỳ lúc nào qua nút đĩa nhạc xoay ở góc dưới màn hình.

### d. Kết nối API lưu RSVP thật (tùy chọn)
Dữ liệu RSVP & Sổ lưu bút hiện đang lưu tạm tại `localStorage` thông qua file [`src/services/guestbookService.ts`](src/services/guestbookService.ts). Sau này khi muốn đồng bộ về backend (Supabase, Google Sheets, REST API...), bạn chỉ cần cập nhật 2 hàm `getGuestbookEntries()` và `submitRsvpEntry()` trong file này.

---

## Cấu trúc thư mục chính

```text
├── public/
│   ├── audio/                # Đặt file nhạc nền bgm.mp3 tại đây
│   └── images/               # Ảnh cưới & mã QR (hiện có sẵn SVG placeholder chuẩn tỷ lệ)
├── src/
│   ├── components/
│   │   ├── intro/            # Luồng mở thiệp 5 giai đoạn + HTML5 Canvas Dot-Matrix Ripple
│   │   ├── invitation/       # 8 phân khu chính của thiệp cưới + Lightbox + Gift Modal
│   │   └── ui/               # SectionHeader, WeddingImage, ToastContainer
│   ├── config/
│   │   └── weddingConfig.ts  # File cấu hình nội dung trung tâm
│   ├── services/             # audioService, calendarService (.ics), guestbookService, preload
│   └── types/                # TypeScript interfaces
├── Dockerfile                # Multi-stage build: node:20-alpine -> nginx:alpine
├── nginx.conf                # SPA fallback, gzip, cache static assets
└── docker-compose.yml        # Map port 8080:80
```
