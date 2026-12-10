# Phạm vi bàn giao

## Chức năng đã có trong prototype

| Nhóm | Đã triển khai |
|---|---|
| App shell | Viewport đầy màn hình, header / footer cố định, nội dung cuộn riêng, không sidebar |
| Authentication | Mã nhân viên / mật khẩu, hiện ẩn, bàn phím ảo, thẻ mẫu, kiểm quyền WC, xác nhận Seat cố định, switch / lock / logout |
| Bag table | 5 tab có đếm scoped theo Worker, search code / Item, clear / keyboard / refresh, sticky header, toàn dòng touch / Enter / Space, chỉ báo Bag hiện tại / ưu tiên, summary |
| Navigation | Full page execution, back giữ tab / query / scroll; mở Bag OUT chỉ xem; giữ context tác vụ phụ |
| Execution | IN / ready / SETUP / ON / PAUSE / RESUME / PENDING / OFF / OUT, action theo state, validation, xử lý tuần tự, timer timestamp bền qua reload |
| Product | Mã Item / MO / số lượng / hàm lượng / màu / khối lượng / hướng dẫn / ghi chú / history; placeholder ảnh được ghi rõ và phóng to |
| Touch keyboard | Integer / decimal / code / password / text, QWERTY, Shift, số, ký tự định danh, trang dấu tiếng Việt, xuống dòng, backspace / clear / cancel / confirm / hide; unit, min/max, precision; không dùng keyboard OS |
| Scanner | HID keyboard-wedge adapter, duplicate guard, scan / nhập thủ công với keyboard, mẫu valid / invalid / wrong WC / outside scope, beep tùy chọn; không tự chuyển trạng thái |
| Cân | TARE / ZERO, bất đồng bộ chờ stable, disconnect error, đầu vào / đầu ra / dư / thu hồi, nhập tay theo quyền + lý do, nguồn dữ liệu, đối chiếu và lịch sử. Loại MC chỉ hiện khi cấp permission `mcWeigh` (fixture công nhân mặc định không có quyền này) |
| Đổi trả | Catalog đá / nguyên liệu / finding, số lượng hoặc trọng lượng theo unit, purity / color, lý do, gửi request và nhận thay thế theo quyền |
| Cấp NVL / Solder | Form riêng theo loại, context tự điền, catalog, quantity keypad, reason, lifecycle request và xác nhận tiếp nhận |
| Phát sinh | Từ chối IN, thiếu vật tư, sai lượng / cân, NG, kỹ thuật / máy, QC, chờ vật tư, hàng hồi, yêu cầu tách / điều chuyển / hỗ trợ; lựa chọn nhanh và ghi chú khi khác |
| Yêu cầu | Danh sách / chi tiết scoped, waiting / processing / accept / done / rejected, khu mô phỏng phản hồi tách rõ, quay lại Bag liên quan, chặn thực thi khi pending |
| Supporting | History thao tác / cân / phát sinh; năng suất Bag / sản lượng / thời gian thực thi / dừng; notifications; account menu |
| Devices | MES / mạng / HID / cân / máy / printer, trạng thái mẫu, reconnect loading, chi tiết; model HUMAN_ONLY / HUMAN_MACHINE |
| Kiosk demo | Browser Fullscreen, fixed Seat, auto-lock cấu hình phút, recovery state, switch worker. Hiển thị rõ không khóa OS |
| Reliability | Central state, migration v1→v3, LocalStorage / memory fallback, mock async failure / loading, transaction lock, idempotency trong phiên, snapshot rollback, offline write blocking |
| Demo toolkit | 36 fixture, 30 scoped cho NV001, mọi trạng thái và error fixture; nạp scenario, reject API, disconnect / recovery, reset |

## Chưa kết nối / chưa thể chứng nhận Production

- MES API, authentication / RBAC server, request approval thật, database / audit log bất biến.
- Hardware scanner tại xưởng, driver / protocol cân, calibration, machine telemetry, máy in tem.
- Camera barcode / WebUSB / Serial hardware auto-discovery: không được yêu cầu xác định protocol và chưa triển khai.
- Kiosk khóa hệ điều hành, MDM, cấu hình Admin thật; không mô phỏng rồi coi là đã hoàn thành.
- State Machine, PLUG IN, field từng xưởng, quyền thao tác và multi-resource allocation chính thức.
- Hao hụt / định mức / Cycle Time standard / cost / Cycle efficiency / lịch ca và ngày server.
- Drawing, proto card, catalog hình ảnh, hướng dẫn sản phẩm phê duyệt; không có ảnh giả được trình bày như ảnh thật.
- Offline queue / sync / conflict resolution; chưa có chính sách BA nên giao dịch offline bị chặn.
- Security hardening, penetration / accessibility audit đầy đủ và thử nghiệm găng tay / thiết bị / mạng thật tại xưởng.

Chỉ khu vực mô phỏng phản hồi mới có nút thay trạng thái request mẫu. Không có nút công nhân trực tiếp phê duyệt, tách Bag, xử lý hàng hồi hoặc điều chuyển vật tư thật.

## Execution V4

Xem [phạm vi V4](EXECUTION_V4.md): bốn quick action, Right Drawer chung, Chevron 4/5 bước read-only, HH:MM:SS, Multi-IN demo không đổi Active Bag, cấu hình theo WC. Adapter và Virtual Keyboard giữ nguyên source.
