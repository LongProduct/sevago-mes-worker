# Kiểm thử prototype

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

`tests/edge-cases.mjs` kiểm tra giữ vị trí cuộn, empty state, HID khi focus row khác, draft thập phân, hình học keypad, double tap, model chỉ người, reduced motion và không có LocalStorage.

## Responsive

Kiểm tra bảng và action bar thực thi tại **1024×600, 1280×720, 1366×768, 1440×900, 1920×1080**. Không tràn document ngang / dọc ở 5 viewport này. Header / footer và sticky action bar luôn trong viewport; bảng và phần Bag dài cuộn riêng. Keypad input và nút xác nhận nằm phía trên dock, numeric key tối thiểu 48×48 trong các viewport kiểm thử.

Probe UI/UX đã chạy ở 375, 1024, 1280, 1440 và 1920 px, kèm sweep 1440→375. Không có mục probe xếp Hỏng. Probe báo mép input login (2 cột) khác nút login (toàn chiều rộng); đây là cấu trúc form chủ ý, đã xem ảnh. Tại màn nhỏ dưới 560 px, bảng giữ cấu trúc và cho phép cuộn ngang nội bộ; không giả lập thu nhỏ bằng scale. Ưu tiên landscape ≥1024 theo brief.

## Giới hạn kết quả

- Là kiểm thử browser / dữ liệu demo, không chứng nhận phần cứng cảm ứng / găng tay / HID / cân thật.
- Chưa kiểm thử chính sách offline, API thật, phân quyền server, kiosk OS, dữ liệu đa ca và độ lệch đồng hồ MES.
- Chưa có bản State Machine chính thức để xác nhận mọi transition Production.
- Các kịch bản test xóa LocalStorage của demo tại origin đang chạy. Không chạy vào môi trường thật.
