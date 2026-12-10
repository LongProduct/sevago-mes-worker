# SEVAGO Worker Login V7 · Industrial Kiosk

Ngày triển khai: 10/12/2026 · Portable v1.2. Chỉ thay đổi màn hình đăng nhập và màn hình khóa. Danh sách Bag, Scan-first và các nghiệp vụ khác giữ nguyên.

## Bố cục (1024 × 600, không cuộn)

| Vùng | Nội dung |
|---|---|
| Trái 35% · nền `#07554B` | Logo SEVAGO, icon nhà máy, "Thực thi sản xuất", "Worker Execution System", đường kẻ, `Phân xưởng · Dây chuyền · Workcenter`, `Seat · Mã máy` (mã máy chỉ hiện khi mô hình Người + Máy). Lấy từ cấu hình thiết bị (`Mock.device` ghi đè bởi `settings.device` / `settings.deviceWc` / `settings.deviceSeat`), không viết cứng. Không hiển thị thông tin công nhân. |
| Phải 65% · nền trắng | "Đăng nhập" → mô tả → ô **Mã nhân viên** (cao 72px, chữ 30px / 600) → **bàn phím số tích hợp** 3 × 4 (phím 58px, chữ 26px, bo góc 8px, cách nhau 8px) → nút **Đăng nhập** (cao 56px, rộng hết hàng, `#07554B`) → gợi ý mã demo (chỉ ở Demo Mode) |

Không có mật khẩu, đăng ký, quên mật khẩu, ghi nhớ đăng nhập, đăng nhập mạng xã hội hay popup bàn phím. Ô nhập có `inputmode="none"` (không bật bàn phím ảo của hệ điều hành) và `data-keyboard="off"` (không bật popup bàn phím của ứng dụng).

## Bàn phím số tích hợp (`src/numeric-keypad.js`)

Component dùng lại được ở nhiều nơi:
- `Sevago.Keypad.render(targetId)` vẽ bàn phím.
- `apply(value, key, maxLength)` áp một phím vào giá trị.
- `sanitize(value, pattern, maxLength)` lọc ký tự từ bàn phím vật lý.

Màn hình khóa dùng lại cùng bố cục và bàn phím này.

- Số: thêm vào cuối. **Xóa**: xóa toàn bộ. **⌫**: xóa ký tự cuối. Khi chạm, nền phím đổi trong 100ms; không phụ thuộc hover; không gây xô lệch bố cục.
- Mã được giữ dưới dạng **chuỗi**, nên số 0 đầu không mất (`06312`). Không tự chèn dấu phân cách.
- Quy tắc định dạng và độ dài tối đa lấy từ cấu hình `device.employeeCode` (demo: `^[0-9]+$`, tối đa 20). Không đặt độ dài cố định vì chưa có Business Rule.
- Bàn phím vật lý: chỉ nhận ký tự hợp lệ; Enter để đăng nhập. Không tự đăng nhập khi nhập đủ số ký tự.

## Luồng và trạng thái

Nhập mã → **Đăng nhập** → kiểm tra nhân viên → kiểm tra quyền tại trạm → tạo phiên → **thẳng vào danh sách Bag trong ngày** (không có màn chào, không chọn module), áp dụng Scan-first.

| Trạng thái nút | Khi nào |
|---|---|
| Disabled | Chưa nhập mã, mã sai định dạng, hoặc thiết bị chưa được cấp quyền Kiosk |
| Default | Mã đúng định dạng |
| Pressed | Đang chạm (`:active`) |
| Loading | Spinner + "Đang kiểm tra…", `aria-busy`, bị khóa, chặn chạm đúp và gửi trùng |
| Error | Viền đỏ ở ô nhập và lỗi ngay bên dưới; mã đã nhập được giữ |
| Success | "✓ Đăng nhập thành công" trong 150ms rồi chuyển sang danh sách |

## Thông báo lỗi (ngay dưới ô nhập, không popup, không lộ lỗi kỹ thuật)

| Mã lỗi | Thông báo |
|---|---|
| `empty` | Nhập mã nhân viên. |
| `not-found` | Mã nhân viên không tồn tại. Kiểm tra lại mã. |
| `inactive` | Nhân viên đã ngừng hoạt động. Liên hệ quản lý ca. |
| `station-permission` | Bạn chưa có quyền làm việc tại trạm này. Liên hệ quản lý ca. |
| `station` | Trạm làm việc chưa được cấu hình. Liên hệ bộ phận IT. |
| `offline` | Mất kết nối MES. Kiểm tra mạng rồi thử lại. |
| `kiosk` | Thiết bị chưa được cấp quyền Kiosk. Liên hệ bộ phận IT. |
| `session` / `mismatch` | Phiên không hợp lệ / mã không đúng công nhân của phiên đang khóa |
| khác | Lỗi hệ thống. Thử lại hoặc báo quản lý ca. |

## Bảo mật và phiên

- Chỉ áp dụng trên Kiosk được cấp quyền (`settings.kioskAuthorized`). Thiết bị khác **không** có ô mật khẩu; đăng nhập bị khóa kèm thông báo.
- Kiểm tra Workcenter / Seat theo quyền của nhân viên. Mỗi lần đăng nhập thành công hoặc thất bại (kèm mã lỗi) đều ghi Audit Log.
- Mã đang nhập chỉ nằm trong bộ nhớ, **không ghi vào Local Storage**. Đăng xuất / đổi ca xóa mã và các xác thực quét, không tự đăng nhập lại người trước.
- Sẵn sàng mở rộng sang thẻ nhân viên / RFID: `Services.auth.card()` vẫn còn. Ô mã nhân viên được Scanner Adapter bỏ qua, nên một đầu đọc thẻ dạng HID có thể gõ thẳng vào ô.

## Demo

Nhân viên mẫu: **06312** Thiên Bụt · **05679** Mai Phương · **00887** Trần Thị Trang. Để thử lỗi: **04410** (đã ngừng hoạt động), **09999** (không có quyền tại B4). Gợi ý mã chỉ hiện khi `device.demo` bật và `settings.demoMode !== false`. Dữ liệu demo không dùng cho xác thực Production.

## Cần BA xác nhận

1. Quy tắc định dạng và độ dài chính thức của mã nhân viên.
2. Danh sách và quy trình cấp quyền Kiosk theo thiết bị; xử lý khi Kiosk mất quyền giữa ca.
3. Có cần PIN / thẻ / RFID bổ sung cho các thao tác nhạy cảm không.
4. Giới hạn số lần nhập sai, khóa tạm, cảnh báo cho quản lý ca.
5. Nguồn dữ liệu trạng thái nhân viên (đang làm / ngừng hoạt động) và phân công Seat.
