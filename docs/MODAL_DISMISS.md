# Đóng Modal / Drawer bằng backdrop

Áp dụng tại Shared `showDialog` / `showDrawer`, không sửa renderer hoặc nghiệp vụ Bag Detail.

## Chính sách

- `closeOnOutsideClick` mặc định `true`. Truyền ở đối số `options` cuối cùng của `showDialog` / `showDrawer` để ghi đè.
- Thông tin Bag, Hướng dẫn, Thông báo, Tác vụ khác, preview và form chưa sửa: đóng bằng backdrop, X/Hủy hoặc ESC.
- Xác nhận IN/Batch IN, OFF, OUT, PAUSE, hủy phiếu, bàn giao ca, xác thực cân MC và reset demo: `false` cho backdrop. X/Hủy và ESC vẫn được kiểm tra dữ liệu chưa gửi. Đây là chặn đóng ngoài ý muốn, không thay đổi điều kiện xác nhận nghiệp vụ.
- Khi `busy`, `batchBusy`, `mcBusy` hoặc `authBusy`: không cho người dùng đóng bằng backdrop, X/Hủy hoặc ESC. Thành công giao dịch vẫn dùng luồng đóng nội bộ hiện có.
- Khi nội dung khác lúc mở: hiện xác nhận với “Tiếp tục nhập” / “Đóng form”. ESC trên xác nhận quay lại nhập. Không thay form đang mở nên không mất nội dung khi từ chối đóng.
- So sánh giá trị input/select/textarea; Đổi trả so sánh pieces/supply; IN so sánh phiên nhận; OFF so sánh dữ liệu khai báo (bỏ thuộc tính bước UI). Mở accordion/chuyển bước không tạo dữ liệu khai báo giả.
- Đóng không gửi giao dịch, không IN/ON/PAUSE/RESUME/OFF/OUT hoặc đổi worker. Cơ chế lưu nháp và audit khi tạm gác form PAUSE vốn có được giữ nguyên; không tự xóa nháp.
- ESC khi đang nhập bàn phím ảo đóng bàn phím trước. ESC lần tiếp theo xử lý form.

## Pointer và Scanner Demo

Chỉ đóng khi pointer bắt đầu trên backdrop và kết thúc bằng click trên backdrop. Kéo từ nội dung ra ngoài không đóng. Click được consume trước khi gỡ overlay; native modal giữ ứng dụng phía sau inert, ngăn click xuyên nền. Hỗ trợ Pointer Events cho chuột và cảm ứng.

Scanner Demo dùng native dialog bao ngoài; panel Demo và popup nghiệp vụ cùng nằm trong một overlay. Backdrop/khoảng trống giữa hai panel dùng cùng controller; chạm nội dung hai panel không đóng.

Không thay animation, kích thước, trạng thái Bag hoặc Timer anchors. Không thêm listener global override cho icon hay business action.

## Kiểm thử 1024 × 600

- `node tests/modal-dismiss.mjs`: Chromium, đạt.
- `BROWSER=firefox node tests/modal-dismiss.mjs`: Firefox, đạt.
- Bao gồm backdrop chuột/cảm ứng, content/drag, X, ESC, form sạch/đã sửa/khôi phục giá trị, giữ nội dung khi hủy đóng, opt-out xác nhận quan trọng, busy lock, Scanner workspace, chống click xuyên, giữ Bag/Timer anchors/session, không page error.
- `node tests/scanner-panel.mjs`: đạt; Batch Scan/IN, validation, Production Mode, nhập dự phòng, HID và session.
- `node tests/stone-declaration.mjs`: đạt; BOM, tổng hợp, submit, idempotency, allocation/timeout, PAUSE/Timer.
- `tests/column12-touch.mjs` phát hiện `.bag-reference-body` có scroll ở trạng thái khởi tạo hiện tại. Không sửa layout cột 2 trong phạm vi dismissal; các kiểm thử tương tác của bản cập nhật này đạt. Không coi suite này là đã đạt toàn bộ.

Máy kiểm thử macOS, Chromium và Firefox headless. Chưa xác nhận trên Firefox Linux hoặc thiết bị cảm ứng vật lý. Ảnh xác nhận đóng lưu tại `docs/screenshots/modal-dismiss/`.

## Portable và file thay đổi

- Single-file v1.11: `tests/modal-dismiss.mjs` qua `file://` đạt.
- `tests/portable.mjs`: đạt 23 module, font offline, login hai lớp, đổi người, ON → PAUSE, persistence/restart; không request mạng hoặc console error.
- Runtime: `src/modal-dismiss.js` (controller mới), `app.js` (Shared Modal/Drawer + cấu hình), `src/scanner-demo-layout.js` (backdrop của workspace), `business.css` (xác nhận đóng), `index.html` (module/cache keys).
- Kiểm thử: `tests/modal-dismiss.mjs`, `tests/portable.mjs`.
- Tài liệu: `docs/MODAL_DISMISS.md`, `CHANGELOG.md`; ảnh tại `docs/screenshots/modal-dismiss/`.
- Build: thư mục Portable, ZIP v1.11 và single-file v1.11 được cập nhật từ source hiện tại.
