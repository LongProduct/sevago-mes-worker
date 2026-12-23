# Kiến trúc prototype

Receiving / PAUSE bổ sung `src/receiving.js` và `src/pause-actions.js`, dùng transaction / form / Drawer / keyboard hiện có. QC events được giữ ngoài snapshot trong lúc commit để rollback không làm mất assignment; receiving context không ghi đè execution context. Xem [chi tiết](RECEIVING_AND_PAUSE.md).

Giữ stack HTML / CSS / JavaScript thuần của dự án. Không thêm framework, thư viện runtime hoặc bước build. Mở bằng HTTP server hoặc HTML tự chứa được xuất kèm.

## Thành phần

| File | Trách nhiệm |
|---|---|
| `index.html` | App shell mount, dialog, feedback, thứ tự nạp module |
| `styles.css` | Token và component SEVAGO hiện có: button, table, badge, dialog, form, stepper |
| `touch.css` | Touch token, layout theo viewport, bàn phím dock, login, màn hỗ trợ |
| `src/mock-data.js` | Worker, material, reason catalog, 36 Bag và dữ liệu biên |
| `src/core.js` | Nạp / migrate / lưu state, phạm vi Worker, kiểm tra trạng thái và dữ liệu số |
| `src/services.js` | Mock MES API bất đồng bộ, mock authentication / scale, HID adapter |
| `src/keyboard.js` | Một bàn phím dùng chung, numeric / decimal / code / password / text / ký tự Việt |
| `app.js` | Component render, navigation, transaction orchestration, form nghiệp vụ và hỗ trợ |
| `src/execution-view.js` | V4 controlled Chevron, surface 50/50, timer, contextual actions, Bag Information |
| `execution.css` | Scoped execution / Drawer layout, không đổi list / login |
| `list.css` | Compact Density cho danh sách Bag (`.is-list`): header 56 · toolbar 44 · thead 36 · row 56 · footer 36. Không áp dụng cho IN/ON/PAUSE/OFF/OUT, keypad, bàn phím ảo |
| `src/business-actions.js` | V6 · Quyết định nghiệp vụ theo ngữ cảnh: công đoạn, trạng thái Bag, quyền, quy tắc `contextualActions` |
| `src/exchange-data.js` | US-12 · Cấu hình và dữ liệu demo đổi trả Đá / Finding |
| `src/exchange.js` | US-12 · Quyền, nháp, kiểm tra, tổng hợp, bộ lọc |
| `src/exchange-service.js` | US-12 · Mock Kho / KHSX / MC, thay khi có API |
| `src/exchange-view.js`, `exchange.css` | US-12 · Form, chi tiết, trang quản lý |
| `src/motion.js`, `motion.css` | Chuyển động khi màn / trạng thái Bag thay đổi; chỉ hiển thị |
| `src/mc-confirmation.js` | V6 · Kiểm tra dữ liệu cân MC, Bag chờ xác nhận, màn xác thực cân MC |
| `responsive.css` | Khung popup chung, bàn phím dock, màn thấp / hẹp |
| `semantic.css` | Nạp cuối: chỉ màu, gán token trạng thái cho từng thành phần |
| `business.css` | V6 · Form fullscreen 1024×600 cho phiếu đá và xác thực MC |
| `tests/flows.mjs` | Kiểm thử tương tác và responsive bằng Playwright |

## Component tái sử dụng

Kế thừa AppShell, header/footer, button, badge, table, dialog, field, reason choice, execution stepper và token gốc. Mở rộng thành các hàm component `authView`, `listView`, `executionView`, `supportingView`, `pageHeader`, `choices`, `field`, `showDialog`. Không tạo song song bộ button / dialog khác.

State tập trung là `state` tại app, có các nhánh `authSession` (Layer 01 · phiên hệ thống), `auth` (Layer 02 · phiên nhân viên), `shiftId`, `bags`, `requests`, `devices`, `settings`, `ui`, `notifications`. `Core` là cổng persistence / validation, `commit` là cổng ghi giao dịch. UI không gọi trực tiếp thiết bị thật.

## Giao dịch

1. Kiểm tra phiên, phạm vi, quyền và Bag hiện tại.
2. Khóa thao tác trùng và hiển thị đang lưu.
3. Gọi adapter MES với khóa transaction gồm revision + Bag + loại thao tác.
4. Chỉ cập nhật state và LocalStorage sau khi Mock API chấp nhận.
5. Khi lỗi, phục hồi snapshot trước giao dịch và giữ lỗi đến khi người dùng xử lý / đóng.

Idempotency trong demo chỉ tồn tại trong phiên JavaScript. Production cần transaction ID ổn định, optimistic concurrency / version trên server và idempotency bền vững ở MES.

## Timer

Lưu mốc bắt đầu và thời gian tích lũy thay vì tăng mỗi giây. Khoảng ON / PAUSE / SETUP được cộng khi chuyển trạng thái. Điều hướng, mở form và reload không reset mốc. Demo dùng đồng hồ trình duyệt; Production cần timestamp MES và cơ chế đồng bộ đồng hồ.

## Adapter Production cần thay

- `src/execution-config.js` (`Sevago.Config` = ExecutionConfigurationResolver, `Sevago.Format`) → khi có API, thay `Mock.workCenters` / `Mock.operations` / `Mock.rejectInReasons` bằng dữ liệu cấu hình Work Center từ MES; UI không đổi. Trạm thiết bị: `Core.station`. Xem [WORK_CENTER_CONFIG](WORK_CENTER_CONFIG.md).
- MockAuthAdapter → identity service, session / refresh / CSRF / phân quyền từ server. Bản mock đã tách hai lớp phiên và kiểm tra cả hai trên mọi giao dịch qua sổ phiên giả lập (`verify`); xem [LOGIN_V7](LOGIN_V7.md).
- MockMesApi → endpoint giao dịch, state machine, revision và idempotency server.
- MockScaleAdapter → protocol thật, stable flag, đơn vị và hiệu chuẩn.
- HidScannerAdapter → HID keyboard wedge hiện có; test lại scanner, terminator, timing tại xưởng. Thiết bị đang báo sẵn sàng mẫu không đồng nghĩa đã phát hiện scanner vật lý.
- Smart Scan (`smartScan()` trong `app.js`): mọi lần quét (HID, chuỗi phím nhanh trong ô tìm kiếm, Modal quét) → `Sevago.Scan.validate` → Bag `in` thì vào Receiving Interface (`Sevago.BatchIn`), Bag đã IN thì vào Execution Detail. Không có lựa chọn chế độ quét. Xem [SMART_SCAN](SMART_SCAN.md).
- Kiosk / Auto Lock → chính sách thật, MDM / OS lockdown, hardening browser và session.

Không có secret hoặc mật khẩu người dùng được lưu vào state. Mật khẩu demo `123456` nằm trong adapter công khai để thử nghiệm; không phải cơ chế bảo mật Production.

## V4

Chi tiết layout, thành phần tái sử dụng, Multi-IN demo và giới hạn dữ liệu thời gian: [EXECUTION_V4.md](EXECUTION_V4.md). UI Drawer dùng `drawerState`, tách khỏi business state; Quick Receive dùng `Core.assertReceive` và cùng transaction / adapter hiện có, không cập nhật Active Bag.


### MES reference Bag dataset

`Mock.waxBagCodes` giữ 11 mã chính xác; `Mock.scenarioBags` và Work Center master cung cấp dữ liệu chung cho mọi flow. `Mock.alignBagData` là migration idempotent theo `bagDataVersion`, bảo toàn danh tính / clocks / context đã lưu. `originalMesStatus` tách khỏi execution `state`. `dataOrigin` / `dataLabel` phân biệt reference và synthetic; formatter dùng `null` / “—”, tổng số liệu thiếu không trở thành 0. Chi tiết: [MES_BAG_DATA.md](MES_BAG_DATA.md).


### Adaptive product media

`src/product-images.js` chỉ quản lý UI media, dùng renderer panel + preview chung, load/error cache không ghi Business State. Container Query theo panel height phân bổ flexible image track. Viewer tái sử dụng shared dialog và cleanup lifecycle. Không đổi State Machine, Timer hoặc Device Adapter. Xem [ADAPTIVE_PRODUCT_IMAGE.md](ADAPTIVE_PRODUCT_IMAGE.md).


### Local demo product photography

Catalog `Mock.demoProductPhotos/demoMedia` trả ảnh mẫu khi Demo Mode + demo station bật; không sửa `bag.image/images`. `ProductImages.media` ưu tiên nguồn MES rồi mới fallback Demo và được dùng chung bởi Detail, Info, Preview. Build Portable copy assets/products; single-file nhúng data URL + credits. Xem [DEMO_PRODUCT_PHOTOS.md](DEMO_PRODUCT_PHOTOS.md).
