# Thiệp Cưới Online (Interactive Wedding Invitation)

Dự án web **Thiệp Cưới Online** tối ưu hiệu năng **60fps** cho màn hình di động (đặc biệt trình duyệt tích hợp Zalo / Messenger), xây dựng bằng **React + TypeScript + Vite + Tailwind CSS + Framer Motion + HTML5 Canvas**, tích hợp backend **Google Sheets + Google Apps Script (GAS)** và đóng gói sẵn bằng **Docker + Nginx**.

---

## 1. Cấu hình Backend Google Sheets + Google Apps Script

### Bước 1: Tạo Google Sheet & tab `KhachMoi`
1. Tạo 1 file Google Sheets mới và đổi tên tab thành chính xác **`KhachMoi`**.
2. Tạo dòng tiêu đề (Hàng 1) gồm đúng **9 cột** từ `A1` đến `I1`:
   | Cột | Tên cột | Ví dụ giá trị |
   | :-: | :--- | :--- |
   | A | `MaKhach` | *(tự sinh 8 ký tự khi nhập cột B)* |
   | B | `XungHo_Ten` | `Anh Minh & Gia đình` |
   | C | `Nha` | Dropdown: `NhaTrai` hoặc `NhaGai` |
   | D | `LinkThiep` | *(tự điền `${BASE_URL}/?c=${MaKhach}`)* |
   | E | `TrangThaiRSVP` | *(để trống, tự cập nhật khi khách gửi)* |
   | F | `SoNguoi` | *(để trống, tự cập nhật khi khách gửi)* |
   | G | `LoiChuc` | *(để trống, tự cập nhật khi khách gửi)* |
   | H | `ThoiGianCapNhat` | *(để trống, tự ghi theo GMT+7)* |
   | I | `HienThiLoiChuc` | *(tickbox `TRUE`/`FALSE`, mặc định tự đặt `TRUE`)* |

### Bước 2: Dán mã nguồn `scripts/Code.gs`
1. Từ Google Sheets, mở **Extensions (Tiện ích mở rộng) → Apps Script**.
2. Xóa toàn bộ nội dung mặc định trong `Code.gs`, sau đó copy toàn bộ nội dung file [`scripts/Code.gs`](scripts/Code.gs) dán vào và bấm **Save (Ctrl + S)**.

### Bước 3: Thêm `API_SECRET` & `BASE_URL` trong Script Properties và cài giao diện Sheet
1. Trong Google Apps Script, vào **Project Settings (Cài đặt dự án — biểu tượng bánh răng bên trái)** → kéo xuống mục **Script Properties (Thuộc tính tập lệnh)** → thêm 2 thuộc tính rồi bấm **Save script properties**:
   - `API_SECRET`: chuỗi bí mật mạnh tùy chọn (VD: `HienNguyen2027_Secret_9xK2p`).
   - `BASE_URL`: đường dẫn web thiệp cưới của bạn (VD: `https://hientrong.github.io/hien-nguyen-wedding`, không cần `/` ở cuối).
2. Quay lại Google Sheets, tải lại trang (`F5`) sẽ thấy menu mới **"Thiệp Cưới"** trên thanh công cụ → bấm **"Thiệp Cưới" → "Cài đặt Dropdown & Checkbox"** để tạo sẵn Dropdown cho cột `C` (`NhaTrai`/`NhaGai`) và Checkbox cho cột `I` *(từ đó mỗi khi gõ hoặc dán danh sách tên vào cột `B`, mã 8 ký tự và link thiệp sẽ tự sinh)*.

### Bước 4: Deploy Web App
1. Bấm **Deploy (Triển khai) → New deployment (Tạo bản triển khai mới)**.
2. Chọn loại **Web app (Ứng dụng web)**:
   - **Execute as (Thực thi dưới dạng):** `Me` (Chính bạn)
   - **Who has access (Ai có quyền truy cập):** `Anyone` (Bất kỳ ai)
3. Bấm **Deploy**, cấp quyền cho Google Sheet và copy **Web app URL** (dạng `https://script.google.com/macros/s/.../exec`).

### Bước 5: Cấu hình `.env` & chạy Docker
1. Copy file mẫu `.env.example` thành `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Mở file `.env` và điền **Web app URL** cùng **`API_SECRET`** vừa tạo:
   ```env
   VITE_GAS_API_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
   VITE_GAS_API_SECRET=HienNguyen2027_Secret_9xK2p
   ```
3. Build và chạy bằng Docker:
   ```bash
   docker compose up --build
   ```

> **Lưu ý khi deploy lên GitHub Pages:** Vào GitHub Repo → **Settings → Secrets and variables → Actions → New repository secret**, thêm 2 secret `VITE_GAS_API_URL` và `VITE_GAS_API_SECRET` trước khi `git push`.

---

## 2. Chạy chế độ phát triển & Test link mời riêng tư

- **Bản Production Docker (cổng `8080`):**
  ```bash
  docker compose up --build
  ```
- **Chế độ Dev có Hot Reload khi bấm `Ctrl + S` (cổng `5173`):**
  ```bash
  npm install
  npm run dev
  ```
  *(Hoặc dùng Docker Hot Reload: `docker compose -f docker-compose.dev.yml up`)*

### Cách test đường link cá nhân hóa (`?c=<MaKhach>`)
- **Link hợp lệ (đã có trong cột `MaKhach` của tab `KhachMoi`):**  
  `http://localhost:8080/?c=NT001`  
  → Tự xác thực tên khách (read-only, không cho chỉnh sửa), mở thiệp, điền sẵn RSVP cũ nếu có, đồng bộ Sổ lưu bút trực tiếp với Google Sheets và tự động highlight mã QR của **Nhà Trai / Nhà Gái** tương ứng.
- **Link thiếu mã hoặc mã không tồn tại:**  
  `http://localhost:8080/` hoặc `http://localhost:8080/?c=SAI_MA`  
  → Hiển thị màn hình thông báo trang trọng và khóa không cho vào nội dung thiệp chính.

---

## 3. Tùy biến nội dung, ảnh cưới & nhạc nền

- **Sửa thông tin cặp đôi, sự kiện, tài khoản ngân hàng:** [`src/config/weddingConfig.ts`](src/config/weddingConfig.ts).
- **Ảnh cưới & QR:** Đặt trong `public/images/` (hỗ trợ xử lý ảnh hàng loạt bằng `scripts/process_wedding_photos.py`).
- **Nhạc nền:** Đặt file MP3 (`< 5MB`) tại `public/audio/bgm.mp3`.

---

## Cấu trúc thư mục chính

```text
├── scripts/
│   ├── Code.gs               # Backend Google Apps Script (doGet/doPost + Lock + Cache + Sanitize)
│   └── process_wedding_photos.py
├── public/
│   ├── audio/                # Nhạc nền bgm.mp3
│   └── images/               # Ảnh cưới & mã QR
├── src/
│   ├── components/
│   │   ├── intro/            # Xác thực ?c= + 5 giai đoạn mở thiệp + HTML5 Canvas Ripple
│   │   ├── invitation/       # Các phân khu thiệp cưới + Photobook 3D + RSVP/Guestbook + Gift Modal
│   │   └── ui/               # SectionHeader, SectionStage, WeddingImage, ToastContainer
│   ├── config/
│   │   └── weddingConfig.ts  # File cấu hình nội dung trung tâm
│   ├── services/             # weddingApi (GAS), audioService, calendarService, preload
│   └── types/                # TypeScript interfaces
├── .env.example              # Biến môi trường mẫu cho Google Apps Script
├── Dockerfile                # Multi-stage build hỗ trợ ARG VITE_GAS_API_URL / VITE_GAS_API_SECRET
├── nginx.conf                # SPA fallback, gzip, cache static assets
└── docker-compose.yml        # Map port 8080:80 + truyền build args từ .env
```
