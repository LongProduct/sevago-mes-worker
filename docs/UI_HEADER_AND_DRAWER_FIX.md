# Worker Switch và Drawer Gallery · 15/12/2026

## Worker Switch

- `app.js`: tái sử dụng `workerSwitch()` và handler `switchWorker()`; một nút hai dòng **tên** / **mã · Đổi người**, icon chuyển 20px bên phải. Bỏ vai trò, divider bên trong và khu vực hành động riêng. Một variant Compact dùng chung cho mọi Header.
- `touch.css`: rộng auto 150–180px, cao 44px, bo 8px, padding 6px 12px, gap 8px; nền `#E5F0EC`, viền `#B6D0C8`, chữ/icon `#07554B`. Tên 14px semibold và ellipsis khi dài, dòng phụ 12px không bị ẩn/cắt. Có hover, pressed và focus-visible. Các nhóm cố định không bị flex co làm tràn; ô tìm kiếm nhận phần còn lại.
- `list.css`: breakpoint cũ ẩn thông tin profile không áp dụng cho Worker Switch; nhãn thao tác vẫn hiện.
- Không sửa Authentication Logic, Worker Login, Keypad hoặc State Machine. Tài khoản hệ thống vẫn là icon tròn độc lập. Nhấn nút gọi luồng hiện có: chặn nếu đang lưu, kết thúc Worker Session, về Worker Login trống; giữ Authentication Session và dữ liệu sản xuất.

## Gallery trong Drawer Thông tin Bag

- Nguyên nhân: `.product-image svg` đặt SVG 68px; rule Expand 20px cũ chỉ áp dụng ở Bag Detail. Label overlay bị giới hạn còn 44px trong thumbnail.
- `src/product-images.js`: `panel()` nhận variant `detail` hoặc `drawer`; `info()` dùng variant Drawer và đặt nhãn Demo/nguồn/giấy phép cạnh thumbnail. Không đổi nguồn ảnh, dữ liệu Bag hoặc preview.
- `execution.css`: selector chỉ áp dụng variant Drawer. Thumbnail relative 112 × 112px, bo 8px, overflow hidden; ảnh contain; Expand 44 × 44px tại góc dưới phải, SVG 20 × 20px. Thumbnail là một button mở preview, không lồng button.
- Hỗ trợ ảnh đơn/nhiều ảnh và placeholder thiếu/lỗi ảnh. Placeholder không có nút mở preview trống. Các section và shell Drawer giữ nguyên. CSS Detail và Fullscreen Preview không thay đổi.

## Kiểm thử

- `tests/header-worker.mjs`: style/kích thước Compact, hai dòng, một button, không divider bên trong, tên dài truncate nhưng mã/hành động vẫn hiện; List / Detail / Yêu cầu, 4 viewport; nhấn vùng tên về Worker Login trống, Authentication Session/Bag ON/Timer giữ nguyên, tài khoản hệ thống độc lập.
- `tests/worker-switch.mjs`: hai lớp xác thực, đổi qua lại 06312 → 05679 → 06312, quyền sở hữu, phiên mới, chặn khi lưu, expiry và machine conflict.
- `tests/drawer-gallery.mjs`: 20 trường hợp mỗi engine (4 viewport × nhiều ảnh / vuông / dọc / thiếu / lỗi); clipping, SVG, nhãn/nguồn ảnh, Preview chuyển ảnh, Detail và dữ liệu Bag bất biến.
- `tests/adaptive-image.mjs`: hồi quy ảnh Detail, Preview, zoom/pinch, Timer, Action Bar và portrait.
- Chromium và Firefox local macOS, Zoom 100%; viewport 1024 × 600, 1280 × 720, 1366 × 768, 1920 × 1080. Chưa xác nhận trực tiếp trên Firefox Linux hoặc thiết bị cảm ứng công nghiệp.

Bản Portable v1.8 được dựng lại từ source hiện tại, gồm các tài nguyên local và hai chỉnh sửa trên. Không thay đổi API hoặc Business Rules.
