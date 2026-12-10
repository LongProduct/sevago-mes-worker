# SEVAGO Worker Execution App

**V7:** đăng nhập Kiosk bằng mã nhân viên trên bàn phím số tích hợp — **06312** / 05679 / 00887 ([LOGIN_V7](docs/LOGIN_V7.md)) → Chế độ thử → *Ca 20 Bag · MC bàn giao 3 đợt*. Chạm Bag chưa nhận / chưa làm → quét mã Bag vật lý → tự mở Bag. [Chi tiết](docs/SCAN_FIRST_V7.md).

Receiving / PAUSE: 06312 → Chế độ thử → Nạp ca QC (6 chờ nhận, 2 chờ làm, 1 ON, 1 OUT). IN rút gọn: quét mã Bag → xác nhận IN, không cân / nhập liệu ([SIMPLIFIED_IN](docs/SIMPLIFIED_IN.md)). Khi ON, chọn Tạm dừng → lý do / tác vụ → Xác nhận PAUSE; form chỉ mở sau khi lưu thành công. Đóng hoặc gửi form không tự RESUME.

[Nghiệp vụ, cấu hình, file và giới hạn](docs/RECEIVING_AND_PAUSE.md). Bộ kiểm thử cho quy trình mới: `node tests/receiving-pause-core.mjs`, `node tests/receiving-pause.mjs`, `node tests/list-compact.mjs`. Các giả định cũ về IN không cần kiểm tra / cân hoặc mở tác vụ trực tiếp khi ON đã được thay bằng acceptance suite mới.

**[Mở prototype trên GitHub Pages](https://longproduct.github.io/sevago-mes-worker/)** · [HTML tự chứa](exports/SEVAGO-Worker-Execution-v4.html)

Ứng dụng tác nghiệp cảm ứng cho công nhân: danh sách Bag là màn đầu tiên, thực thi từng Bag trên trang riêng. Không sidebar, dashboard riêng hoặc master-detail. Tái sử dụng HTML/CSS/JavaScript và Design Tokens SEVAGO của dự án gốc.

## Bản Portable (USB, offline)

```sh
python3 scripts/build_portable.py
```

Tạo `exports/SEVAGO-Worker-Portable/`, `exports/SEVAGO-Worker-Portable-v1.0.zip` và `exports/SEVAGO-Worker-SingleFile-v1.0.html`. Ứng dụng chạy trực tiếp qua `file://` (không cần server, Python hay Node trên máy xưởng). Hướng dẫn cho người dùng nằm trong `HUONG-DAN.txt` bên trong gói. Kiểm thử bản export: `APP_URL=file:///…/app/index.html node tests/portable.mjs`.

## Chạy dự án

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Mở http://127.0.0.1:4173. Hoặc tải và mở `exports/SEVAGO-Worker-Execution-v4.html` bằng Chrome/Edge; file này có CSS, script và font nhúng, không cần mạng. Browser Fullscreen còn tùy quyền trình duyệt; không phải Kiosk khóa hệ điều hành.

## Đăng nhập và thử một vòng

- Tài khoản mẫu **NV001** hoặc **06312**, mật khẩu **123456**. Chạm ô nhập để mở bàn phím ảo. Quét thẻ mẫu `CARD-NV001` cũng được hỗ trợ.
- Xác nhận vị trí cố định **XSX · Line 01 · B4 · Seat 08 · M-1233**. Vào thẳng danh sách 30 Bag của NV001 (36 Bag trong registry).
- Chạm bất kỳ vùng phù hợp trên dòng **381746438** → nhận IN (3 chiếc, 12.500 g) → ON → thử PAUSE/RESUME → OFF (đạt + lỗi = số lượng nhận) → Cân Bag: TARE → Đọc cân → Lưu cân đầu ra → OUT → trở về danh sách.
- Cân không tự OUT; quét mã không tự IN / ON. Bag OUT mở chỉ xem.
- Đổi trả / cấp nguyên liệu / Solder: chọn catalog, lượng, lý do → gửi yêu cầu. Trong chi tiết yêu cầu có khu vực **mô phỏng phản hồi**: tiếp nhận → hoàn tất xử lý → công nhân xác nhận đã nhận nếu có quyền.
- Phát sinh có checkbox cần dừng Bag → PENDING. Hoàn tất phản hồi đưa về PAUSE nếu trước đó ON; công nhân bấm tiếp tục riêng.
- Account Menu có yêu cầu, lịch sử, năng suất, quản lý thiết bị, chuyển công nhân, khóa và đăng xuất.
- **Chế độ thử** có tình huống IN/ready/SETUP/ON/PAUSE/PENDING/OFF, lỗi giao dịch, lỗi tải, mất / khôi phục MES, cấu hình WC và Reset Demo Data.
- Device Center cho ngắt / nối lại cân, scanner, mạng, MES và xem adapter mẫu.

Các tài khoản NV002–NV006 chứa từng fixture ON / PAUSE / PENDING / OFF / SETUP tương ứng. Mật khẩu cùng là 123456. NV003–NV006 không có quyền nhập cân tay; `BLOCKED` không có quyền công đoạn. NV001 có nhập cân tay, bắt buộc lý do.

## Execution V4

Màn chi tiết bám ảnh V4: surface hai vùng, Chevron 4/5 bước, timer HH:MM:SS, bốn nút nhanh, Drawer thông tin / Thêm / Nhận Bag và Action Bar cố định. NV001 có Multi-IN **demo** với giới hạn 10 Bag đã nhận chưa OUT; không mở Multi-ON.

- [Chi tiết refactor, component và quy tắc cần BA xác nhận](docs/EXECUTION_V4.md)
- Kiểm thử V4: `node tests/execution-v4.mjs`; Firefox: `BROWSER=firefox node tests/execution-v4.mjs`.
- Header / footer compact chỉ áp dụng màn thực thi; màn danh sách và login giữ bố cục cũ.

## Dữ liệu và quy tắc

Toàn bộ dữ liệu là **Demo Data**. Chưa kết nối MES, authentication, approval, scale hay machine thật. HID keyboard-wedge scanner adapter có sẵn nhưng chưa xác nhận hoạt động với phần cứng tại xưởng. Trạng thái sẵn sàng mẫu không chứng minh thiết bị thật đã kết nối.

State dùng key LocalStorage `sevago-mes-worker-demo-v3`, có migration từ demo v1. Khi không có LocalStorage, chỉ giữ trong bộ nhớ phiên. Không lưu mật khẩu nhập vào state. Reset chỉ xóa key của prototype.

Demo giữ timestamp và thời gian tích lũy qua điều hướng / reload. Production phải lấy thời gian và quyền từ MES. Mock transaction bất đồng bộ có loading, chống gửi trùng trong phiên, rollback khi API / persistence lỗi và chặn ghi khi offline. Chưa có chính sách ghi offline / hàng đợi đồng bộ.

Quy tắc SETUP, tuần tự, cân đầu ra, IN đối chiếu, OFF sản lượng và OUT B5 là **cấu hình / quy tắc mẫu**, cần BA xác nhận. Không áp dụng định mức hao hụt tự đặt. Ảnh và bản vẽ kỹ thuật chưa được cung cấp; UI hiển thị rõ ký hiệu sản phẩm thay thế.

## Tài liệu bàn giao

- [Kiến trúc component, state và adapter](docs/ARCHITECTURE.md)
- [Business Rules, mâu thuẫn và câu hỏi BA](docs/BUSINESS_RULES_AND_BA.md)
- [Chức năng và phạm vi chưa kết nối Production](docs/FEATURES.md)
- [Kịch bản và kết quả kiểm thử](docs/TESTING.md)

Brand token nằm đầu `styles.css`: Primary **#07554B**, font **Be Vietnam Pro**. Touch token / responsive nằm `touch.css`. Giao diện light, flat; không có dark mode. Ảnh mới nhất được dùng làm design ref cho cấu trúc bảng, bố cục không sidebar và luồng mở trang thực thi riêng.

## Kiểm thử

Không có dependency runtime. Test cần Node.js và Playwright + Chromium; đường dẫn package được chỉ định qua `PW_PACKAGE`.

```sh
PW_PACKAGE=/absolute/path/to/package.json node tests/flows.mjs
node tests/core.mjs
PW_PACKAGE=/absolute/path/to/package.json node tests/edge-cases.mjs
```

Có thể đặt `APP_URL` để thử bản HTTP, GitHub Pages hoặc URL `file:///.../exports/SEVAGO-Worker-Execution-v4.html`. Bộ test xóa LocalStorage của origin đang kiểm thử. Chỉ chạy trên môi trường demo.

## Xuất HTML

```sh
python3 scripts/export_html.py
```

Script ghép source hiện tại thành `exports/SEVAGO-Worker-Execution-v4.html`, nhúng font local và license từ thư mục `assets`. Không cần npm build.
