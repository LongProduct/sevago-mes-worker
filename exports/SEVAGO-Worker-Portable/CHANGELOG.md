# Changelog

Ghi từ v1.11. Thay đổi của các bản trước nằm trong `docs/`.

## v1.11 · cập nhật 17/12/2026 — Stone worker declaration

- Stone Check: Quick Action đổi trả đá theo cấu hình/quyền, dưới Timer; lưu PAUSE rồi mở form.
- Form Đá fullscreen: sản phẩm thu gọn, bộ đếm +/- và Numeric Keypad, tổng hợp realtime. Bỏ entry phân bổ nhanh/sao chép hàng loạt.
- Gửi xong về Bag, theo dõi SER/phân bổ/thiếu; tách phân bổ kho khỏi MC giao thực tế.
- Nháp Worker/Bag/MO; giữ trạng thái và Timer khi hủy hoặc đổi người. Case Ruby5 + Sapphire1, MO5.
- Hồi quy Đá/Finding, quyền/Stamp/BOM, idempotency/retry và offline Portable. Chi tiết: `docs/STONE_DECLARATION_UPDATE.md`.

## v1.11 · 16/12/2026

**Thêm (US-12.1 / 12.2 / 12.3)**
- Khai báo đổi trả Đá và Finding từ "Tác vụ khác", tự PAUSE khi Bag đang ON.
- Phân bổ, phiếu báo thiếu, Rework và cấp vật tư (mô phỏng).
- Sao chép một dòng đá gắn tay sang nhiều sản phẩm, có "Chọn tất cả" và "Hoàn tác" (thay "Phân bổ nhanh" cũ).
- Trang Quản lý đổi trả cho Tổ trưởng; phiếu SER / CER trong "Yêu cầu của tôi".
- 8 Bag demo `US12-DEMO-01`…`08`, mã nhân viên `02468` và `01001`, bảng mô phỏng mở nhanh Bag ở ON.
- Mỗi trạm có tài khoản và MSNV demo riêng, chọn nhanh ngay ở màn đăng nhập (chỉ trong Chế độ thử).

**Thay đổi**
- "Khai báo đổi trả" thay form "Khai báo đổi bể" cũ. Công nhân ở B4 không còn khai báo Đá (BR-01).
- "Tác vụ khác" mở được khi Bag đang ON; tác vụ không tự đổi trạng thái Bag, trừ khi quy tắc yêu cầu PAUSE.

- Số phiên bản ở "Chế độ thử" thống nhất trên mọi màn hình (trước đây là v3 và v6).
- Ô đăng nhập và ô tìm Bag chỉ còn một viền khi được chọn.
- Danh sách Bag bỏ nền trắng phía sau các card.
- Bỏ nút "Aa · Cỡ chữ" ở màn đăng nhập; chỉnh cỡ chữ trong menu tài khoản (icon góc phải).
- Sửa bàn phím chữ bị lệch và thừa khoảng trắng sau khi dùng bàn phím số; không còn che ô nhập ở popup quét Bag.
- Nhân viên demo ở mọi trạm đi được đến OUT: có quyền xác nhận OUT, MC mô phỏng tự gửi dữ liệu cân, có thẻ MC mẫu (chỉ trong Chế độ thử).
- Câu báo thiếu quyền OUT chỉ rõ việc cần làm.
- Thêm chuyển động khi đổi màn, đổi trạng thái Bag, đổi tab, chạm nút và mở popup; tắt được trong Cài đặt giao diện.
- Màn Bag gọn hơn: bỏ nhãn lặp, ẩn Pending bằng 0 và Tiêu chuẩn chưa có dữ liệu, khung ảnh rộng hơn.
- Khi bắt buộc cân trước OUT, "Cân / Đối soát" là nút chính cho tới khi cân xong.

**Giới hạn**
- Chưa nối API thật. Các quy tắc chờ BA nằm trong [docs/EXCHANGE_US12.md](docs/EXCHANGE_US12.md).
