# Kiểm thử prototype

Suite hiện hành cho Receiving / Contextual PAUSE: `receiving-pause-core.mjs` và `receiving-pause.mjs`. Bao gồm A–F, cấu hình dung sai / unit / source, bất biến execution, QC events qua rollback, một pause session nhiều tác vụ, draft decimal, không tự RESUME và OFF / OUT. `list-compact.mjs` vẫn kiểm tra 30/60/100 Bag, sáu tab và layout danh sách. Các assertions cũ dựa vào IN ngay hoặc mở tác vụ trực tiếp khi ON được thay bằng suite mới theo nghiệp vụ cập nhật. [Chi tiết](RECEIVING_AND_PAUSE.md).

Môi trường: Chromium headless + Playwright, dữ liệu demo trên HTTP local và HTML tự chứa mở bằng `file://`. Ngày kiểm thử: 03/12/2026.

## Kịch bản tự động

| Scenario | Kết quả |
|---|---|
| 01 Happy Path | Đăng nhập → xác nhận Seat → bảng → IN → ON → OFF → TARE / đọc stable / lưu cân → OUT → bảng; count 5→6 Bag, 42→45 chiếc |
| 02 Pause / Resume | Lý do bắt buộc, timer tích lũy, tiếp tục ghi nhận ON |
| 03 Đổi trả | Material catalog + keypad → gửi → processing → accept → xác nhận nhận theo quyền |
| 04 Cấp nguyên liệu | Chọn vàng 18K, 0.250 g bằng keypad, lý do; giữ context Bag |
| 05 Scan First | HID và nhập mã, đúng Bag, không tự chuyển state, mã không tồn tại / ngoài scope / sai WC |
| 06 Virtual Keyboard | Login / code / qty / decimal / ghi chú tiếng Việt / manual weight reason; confirm / cancel; nút và field không bị che tại 5 viewport |
| 07 Recovery | Reload đang ON giữ timestamp / timer và session demo; mở lại từ bảng |
| 08 Error | API reject không mutate, retry; offline block, scale disconnected / chưa stable, manual permission + reason |
| 09 Navigation | Giữ filter / search / scroll; mở lại Bag không reset timer; tác vụ phụ giữ Bag |
| 10 Completed | OUT chỉ xem, không có IN / ON / OFF; counts cập nhật một lần |
| Bổ sung | SETUP, PENDING, request rejected / retry / resolved về PAUSE, duplicate submit, HUMAN_ONLY, reduced motion, LocalStorage blocked fallback |

`tests/core.mjs` kiểm tra validation số, precision, state machine, quyền, phạm vi, tuần tự, idempotency mock, auth, lỗi đọc cân giữa phiên và persistence.

`tests/flows.mjs` kiểm tra 10 kịch bản tác nghiệp, sử dụng chạm phím ảo cho input cần thiết. Không có lỗi JavaScript / Console trong chuỗi thao tác đã chạy.

`tests/list-compact.mjs` (Chromium + Firefox) kiểm tra danh sách Bag Compact tại 1024×600 với 30 / 60 / 100 Bag: header 56 · toolbar 44 · thead 36 · row 56 · footer 36, hiển thị đủ 7 Bag, tab và ô tìm kiếm cùng một hàng, không cuộn ngang, chỉ table body cuộn, sticky header; 6 tab đếm đúng (Chờ nhận = chưa IN, Chờ làm = đã IN chưa ON); tìm / xóa / bàn phím ảo / làm mới / yêu cầu / Device Center / chế độ thử đều có đích; thêm 1280×720, 1366×768, 1920×1080, 960×600, 800×1280. Ảnh chụp `sevago-list-1024x600-{30,60,100}.png`.

`tests/edge-cases.mjs` kiểm tra giữ vị trí cuộn, empty state, HID khi focus row khác, draft thập phân, hình học keypad, double tap, model chỉ người, reduced motion và không có LocalStorage.

## Responsive

Kiểm tra bảng và action bar thực thi tại **1024×600, 1280×720, 1366×768, 1440×900, 1920×1080**. Không tràn document ngang / dọc ở 5 viewport này. Header / footer và sticky action bar luôn trong viewport; bảng và phần Bag dài cuộn riêng. Keypad input và nút xác nhận nằm phía trên dock, numeric key tối thiểu 48×48 trong các viewport kiểm thử.

Probe UI/UX đã chạy ở 375, 1024, 1280, 1440 và 1920 px, kèm sweep 1440→375. Không có mục probe xếp Hỏng. Probe báo mép input login (2 cột) khác nút login (toàn chiều rộng); đây là cấu trúc form chủ ý, đã xem ảnh. Tại màn nhỏ dưới 560 px, bảng giữ cấu trúc và cho phép cuộn ngang nội bộ; không giả lập thu nhỏ bằng scale. Ưu tiên landscape ≥1024 theo brief.

## Giới hạn kết quả

- Là kiểm thử browser / dữ liệu demo, không chứng nhận phần cứng cảm ứng / găng tay / HID / cân thật.
- Chưa kiểm thử chính sách offline, API thật, phân quyền server, kiosk OS, dữ liệu đa ca và độ lệch đồng hồ MES.
- Chưa có bản State Machine chính thức để xác nhận mọi transition Production.
- Các kịch bản test xóa LocalStorage của demo tại origin đang chạy. Không chạy vào môi trường thật.

## V4 — 10/12/2026

Bổ sung `tests/execution-v4.mjs` (6 nhóm scenario theo brief) và Core assertions về Multi-IN, giới hạn, quyền, không nới Multi-ON, phân loại thời gian và format 31:01:02. Đã chạy Chromium và Firefox local; Chrome / Firefox / Edge Linux được cấu hình trong workflow `execution-v4.yml`.

Kiểm tra hình học thêm các điều kiện không chồng lấn giữa Product / Metrics và Heading / Timer / Metrics, không chỉ kiểm tra overflow của document. Tại 1024×600, mọi trạng thái IN / ready / SETUP / ON / PAUSE / PENDING / OFF / OUT đều hiển thị đầy đủ thông tin chính và Action Bar.

Ảnh màn danh sách 1024×600 trước/sau refactor có cùng SHA-256 `c1db9e0f32d0af3fe1656818363b8d86c5ce5e184ff032ce7cd74472db1dcafd` khi chụp cùng engine / dữ liệu / thao tác. Bộ kiểm thử hồi quy giữ nguyên các assertions nghiệp vụ; đổi đường truy cập các tác vụ sang Account / Thêm theo UI V4.
