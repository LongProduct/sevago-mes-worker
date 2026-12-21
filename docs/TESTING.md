# Kiểm thử prototype

**Mô phỏng quét nhiều Bag (11/12/2026):** `tests/demo-scanner.mjs` (Chromium + Firefox, 1024×600):
- Lưới 6–10 Bag lấy từ Mock Data (đúng công nhân, Chưa IN).
- Bấm = quét: popup vẫn mở, hiện "Đã quét", không tự IN / mở Detail.
- Quét trùng / quét lại Bag đã IN / công nhân khác / sai công đoạn / không tồn tại đều báo lỗi trong popup.
- Bỏ Bag thì nút trở lại "Chờ nhận".
- "Quét tất cả" vẫn qua Validation: Bag bị thu hồi bị từ chối, mỗi lần quét có một dòng Audit.
- Xác nhận IN: Bag chuyển Chờ làm, bộ đếm cập nhật; lưới tự thay Bag mới.
- Quét lại Bag đã IN thì mở Detail. Nhận thêm Bag khi đang ON vẫn giữ Bag A và Timer.
- Không hiển thị ngoài Demo Mode. Vừa 1024×600.

**Smart Scan (11/12/2026):** `tests/smart-scan.mjs` (Chromium + Firefox, 1024×600):
- Không có lựa chọn chế độ quét, không có nút Nhận Bag riêng.
- Bag chưa IN → Receiving Interface: quét liên tục, bộ đếm, lỗi trùng / công nhân khác / ngoài phạm vi / không tồn tại hiện trong modal, bỏ Bag, "Xác nhận IN (n Bag)", không tự IN / ON, không có trạng thái "Đã nhận – Chưa IN".
- Bag đã IN → Execution Detail không qua modal IN; danh sách đang chờ thì chặn mở Bag đã IN.
- Định tuyến ON / PAUSE / PENDING / OFF / OUT (OUT chỉ xem).
- Quick Receive từ Bag A đang ON: giữ Active Bag và timer, quay lại Bag A.
- Thu hồi điều phối; trạng thái đổi và bị thu hồi trong lúc xác nhận (lỗi một phần, không IN trùng); MES offline; gõ mã tìm kiếm không thay cho việc quét.

Đã cập nhật theo Smart Scan: `list-compact`, `list-batch-off`, `login-scan`, `receiving-pause`, `work-center` (chạm dòng + quét vẫn mở Detail); `execution-v6` và `motion-actions` theo header mới. [Nghiệp vụ](SMART_SCAN.md).

**Work Center configuration (11/12/2026):** `tests/work-center.mjs` (Chromium + Firefox, 1024×600): ExecutionConfigurationResolver, tri-state, định dạng 4 số lẻ / đơn vị theo dữ liệu, chặn Bag sai trạm, Kịch bản A Wax setting (IN → ON → OFF → OUT không cân + MC giám sát), B Stone check (TL do MC, Từ chối IN 14 lý do), C máy + SETUP, E thiếu dữ liệu / mã dài, drawer không có dữ liệu admin, 630 Bag (làm mới < 2,5 s, tìm < 0,8 s). 13 suite × 2 trình duyệt và Portable v1.5 (zip + single) đều pass. [Nghiệp vụ](WORK_CENTER_CONFIG.md).

**Đăng nhập 2 lớp & Đổi nhân viên (11/12/2026):** `tests/worker-switch.mjs` (Chromium + Firefox, 1024×600). Phạm vi:
- Layer 01: URL trực tiếp và Local Storage giả mạo đều bị chặn; bố cục 35/65 và kích thước; bàn phím QWERTY (chữ thường / hoa, `.`, Space, ⌫, Enter chuyển ô, preview che mật khẩu, hiện / ẩn, không che ô); lỗi credentials / module / locked / device; chạm đúp chỉ gửi một request; không lưu mật khẩu.
- Layer 02: Bước 2/2; lỗi inline; bàn phím vật lý; giữ số 0 đầu mã.
- Kịch bản chính 1–20: 06312 → 05679 → 06312, Bag ON và Timer giữ nguyên, IN thuộc 05679, Layer 01 giữ nguyên, phiên cũ kết thúc ở backend.
- Xung đột máy; cô lập tìm kiếm / chọn / danh sách; sai mã sau khi đổi người; đổi qua lại nhiều lần; chặn đổi người khi đang gửi giao dịch; PAUSE giữ nguyên.
- Khóa / UNLOCK; Đổi ca; tải lại trang; hết hạn phiên (trong app và khi đang đổi người); Đăng xuất hệ thống.

Các suite cũ đăng nhập qua `systemLogin()` trong `tests/helpers.mjs`. `core.mjs` kiểm tra phiên backend (không có phiên, sai mật khẩu, không có Module, tài khoản khóa, sai thiết bị, hết hạn, giả mạo `workerId`). Chi tiết nghiệp vụ: [LOGIN_V7](LOGIN_V7.md).

**IN rút gọn (10/12/2026):** `receiving-pause-core` (cần quét, giữ SL/TL bàn giao, không tạo bản ghi cân, chặn IN trùng / revision cũ / công nhân khác / offline), `receiving-pause` (Quick Receive → modal → IN, Active Bag + timer giữ nguyên, Từ chối IN), `list-batch-off` (Batch IN không có UI cân, lỗi một phần + thử lại, bỏ Bag → layout 1 Bag, Hủy không IN), `execution-v6`, `login-scan` (Single IN từ Bag Detail, Batch Scan "Tiếp nhận 2 Bag"). 11 suite × Chromium + Firefox đều pass. [Nghiệp vụ](SIMPLIFIED_IN.md).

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

`tests/responsive-audit.mjs` mở mọi màn, popup và bàn phím ở 8 kích thước × 2 cỡ chữ rồi đo nút bị cắt/che, cuộn ngang, chữ tràn, vùng chạm. Kết quả và lỗi đã sửa: `docs/RESPONSIVE_AUDIT.md`. Bộ này cũng kiểm tra OFF bị chặn khi checklist đang tải, lỗi hoặc thiếu.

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

## US-12 · Đổi trả Đá / Finding

`tests/exchange.mjs` (Chromium + Firefox, 1024×600): quyền công nhân / Tổ trưởng, PAUSE trong luồng (thành công, thất bại, hủy form), form Đá và Finding, gọi lại không tạo trùng, phân bổ đủ / thiếu, vòng đời phiếu, hủy có lý do, trang quản lý.

`tests/exchange-ux.mjs`: 11 kịch bản demo qua bảng mô phỏng, 35 màn × 2 cỡ chữ: cuộn ngang, chữ < 14px, vùng chạm < 44px, tương phản, header / footer cố định, bàn phím không đẩy layout. `SHOT_DIR` để chụp ảnh.

## V6 · Xác thực cân MC

`tests/business-v6.mjs` (Chromium + Firefox, 1024×600): nghiệp vụ theo ngữ cảnh; MC: tổng hợp / bảng / quyền NV001 (từng Bag + tất cả) và NV002 (chỉ từng Bag), xác nhận một phần thất bại + thử lại, chạm đúp không OUT trùng, giữ nguyên Bag đang thực thi, sai công nhân nhận, sai độ chính xác.

`tests/execution-v6.mjs` (Chromium + Firefox, 1024×600): header `list` không đổi (56px, logo, vị trí); header `execution` 64px ở cả 8 trạng thái (Bag + status trên header, không có Bag page header, vùng chạm ≥ 44px, counter Quick Receive = số Bag chưa IN); Chevron 40, action bar 68, footer 32 không có Seat; không cuộn trang; ảnh 168px; timer 64–72px; "Thông tin Bag" ở header sản phẩm (viền, chevron, 44px), không còn nút cạnh SL / TL (2 cột); Hướng dẫn kỹ thuật là icon 44×44 ở header Gia công ở mọi trạng thái (chỉ icon sách 20–24px, bo 8px, nền trắng, `#07554B`, `aria-label` / tooltip "Hướng dẫn kỹ thuật"); không lặp thời gian; READY không có timer 0; ON chỉ Tạm dừng / OFF; đủ trường sản phẩm / công đoạn; Quick Receive khi ON: drawer, IN, Bag đang thực thi và timer giữ nguyên, khoảng dừng chỉ được ghi nhận.

## V7 · Login & Scan-first

`tests/login-scan.mjs` (Chromium + Firefox, 1024×600): Kiosk login bằng mã nhân viên (bàn phím số giữ số 0, bàn phím vật lý, mã không tồn tại / không có quyền WC bị từ chối, Audit, đăng xuất xóa xác thực quét, thiết bị không cấp quyền cần mật khẩu); ca 20 Bag / 3 đợt (tóm tắt, tab, ≥ 6 dòng); chạm dòng → Modal quét, mã sai / không khớp / không tồn tại → quét lại, quét đúng tự mở Detail không IN; HID trên header, chuỗi phím nhanh vs gõ tay trong ô tìm kiếm; barcode không lọt vào form; Quick Receive giữ Active Bag + timer; nhập mã dự phòng cần lý do + Audit; Batch Scan (trùng / sai công nhân / sai trạng thái / bỏ Bag) → Batch IN điền sẵn kiểm vật lý; Bag chưa quét không chọn được; điều hướng OFF / OUT / ready. Các test cũ dùng `tests/helpers.mjs` (`openRow` quét qua nút Scanner mô phỏng).


## MES Bag data / Wax default

Chạy `node tests/mes-data-core.mjs`, `node tests/mes-data.mjs` và `BROWSER=firefox node tests/mes-data.mjs`. Nguồn / phân biệt synthetic / migration: [MES_BAG_DATA.md](MES_BAG_DATA.md). Các suite B4 dùng `systemLogin` để provision B4 rõ ràng; suite dữ liệu MES giữ nguyên trạm mặc định Wax. Không dùng dữ liệu phát sinh để giả điền cho các trường MES chưa biết.


## Adaptive product image / Portable v1.7

`node tests/adaptive-image.mjs`, `BROWSER=firefox node tests/adaptive-image.mjs`: bốn viewport landscape, height-only resize, ảnh hợp lệ / thiếu / lỗi, gallery, zoom/pinch, invariant Bag+Timer, OFF và portrait. Chạy lại với APP_URL trỏ file HTML v1.7 để kiểm tra artifact offline. Không dùng ảnh ngẫu nhiên trong dữ liệu demo. Chi tiết / giới hạn kiểm thử Linux hardware: [ADAPTIVE_PRODUCT_IMAGE.md](ADAPTIVE_PRODUCT_IMAGE.md).


## Local demo photography / v1.8

`node tests/demo-product-photos.mjs` và `BROWSER=firefox node tests/demo-product-photos.mjs`. Chạy với APP_URL=file:// trên folder và HTML standalone để kiểm tra ảnh offline. Bao phủ 20 viewport×state, các loại sản phẩm/tỉ lệ, source Detail/Info/Preview, missing/broken, Demo-only và ưu tiên ảnh MES. Nguồn: [DEMO_PRODUCT_PHOTOS.md](DEMO_PRODUCT_PHOTOS.md).

## UI đồng bộ · 11/12/2026

- **Bag Detail actions** (`tests/execution-v6.mjs`): "Thông tin Bag" nằm ở header sản phẩm, Hướng dẫn kỹ thuật là icon 44×44 ở header Gia công trong cả 8 trạng thái, SL / TL chia 2 cột, header hai panel 44–64px.
- **Yêu cầu của tôi** (`tests/my-requests.mjs`, 1024×600, Chromium + Firefox):
  - Header giống hệt Home: cùng hộp 56px, padding, vị trí và kích thước của Logo, trạm, Search & Scan, Refresh, Fullscreen, Thông báo, Worker, Account. Không dùng header của Bag Detail.
  - Hàng tiêu đề: nút Back dùng chung 44×44 bo 8px (Arrow Left), căn giữa theo chiều dọc với "Yêu cầu của tôi", không có nút "Yêu cầu · n".
  - Footer giống Home: 36px, MES / Scanner / Cân có chấm trạng thái, "Chế độ thử · <version>" lấy cùng nguồn với Home. Không còn footer v3 cũ.
  - Request Card, Status Badge, chi tiết yêu cầu, Device Center và nút Back không đổi. Không cuộn trang, không lỗi console.

## Đơn vị trọng lượng · Lượng (11/12/2026)

`tests/weight-unit.mjs` (Chromium + Firefox, 1024×600):
- **Formatter:** 1 / 4.213 / 12.5 / 1250 → `1.0000` / `4.2130` / `12.5000` / `1,250.0000 Lượng`; 0 → `0.0000 Lượng`; null / "" / chữ → `—`; làm tròn 4 số lẻ; 37.5 g = 1 Lượng; tổng có giá trị thiếu thì thành `—`, không thành 0; `viên` / `chiếc` giữ nguyên.
- **Migration:** Bag MES gửi bằng g được quy đổi một lần, kể cả lịch sử cân, và giữ `weightSource`; nạp lại không quy đổi lần nữa. Bag synthetic và yêu cầu cũ chuyển sang Lượng.
- **UI:** Bag Detail (đơn vị nhỏ hơn giá trị, tabular-nums, không bị cắt), Thông tin Bag, Cân Bag (ô nhập 0.0001, dấu ".", chênh lệch), Cấp Solder, Xác thực cân MC. Không còn g / gr / gram / kg, không NaN, không lỗi console.
- **Đã cập nhật:** `work-center`, `bag-info`, `execution-v6`, `list-batch-off`, `receiving-pause`, `core`.

## OFF Checklist rút gọn (14/12/2026)

- `tests/off-checklist.mjs` (Node): 2 bước, lý do / "Khác" cần ghi chú, tiêu chí theo cấu hình (thứ tự, nhóm, nhiều ảnh), không mặc định Đạt, kết luận pending / ok / ng / none, đổi kết quả, số chiếc lỗi chỉ hỏi khi có Không đạt và `defectQty: "on-fail"` (không suy luận), policy `block`, lọc theo sản phẩm, phạm vi Bag con, migrate bản nháp 4 bước.
- `tests/list-batch-off.mjs` (Chromium + Firefox, 1024×600): modal bước 1 (không có ô SL đạt, chặn khi chưa chọn lý do), bước 2 full-screen (2 ô stepper, không tab sản phẩm, hàng 64–80px, ảnh nhiều tấm + phóng to, header / footer sticky, Hoàn thành OFF disabled khi chưa chấm đủ, kết luận 3 trạng thái, Quay lại giữ kết quả), OFF từng phần / toàn phần, không gửi trùng.
- Đã cập nhật `receiving-pause.mjs`, `mes-data.mjs`. `flows.mjs` / `execution-v4.mjs` (không chạy trong CI) vẫn dùng form OFF đời cũ.

## ON một chạm (14/12/2026)

- `tests/motion-actions.mjs`: không popup; loading trong nút; MES từ chối → giữ `ready`, Timer / Chevron không đổi, nút khôi phục; chạm đúp → 1 ON; thành công → PAUSE + OFF, không popup thành công.
- `tests/worker-switch.mjs`: xung đột máy hiện trên trang. `work-center`, `mes-data`, `portable` dùng ON một chạm. `flows.mjs` / `execution-v4.mjs` (ngoài CI) vẫn dùng popup cũ.

## Floating Numeric Keypad (14/12/2026)

- `tests/numeric-keypad.mjs` (Chromium + Firefox, 1024×600): layout / kích thước, vị trí cạnh ô nhập (không che, modal và drawer không xê dịch, không reserve chiều cao), decimal 4 số lẻ (Lượng), integer, giá trị 0, vượt giới hạn, nhiều dấu thập phân, ⌫, Xóa, Xác nhận (không submit), Hủy, phím vật lý, chuyển trường, API cấu hình, QWERTY / keypad đăng nhập giữ nguyên. Chi tiết: [NUMERIC_KEYPAD](NUMERIC_KEYPAD.md).
- `tests/keyboard-docked.mjs` (Chromium + Firefox, 1024×600 và 1280×720): bàn phím chữ sát đáy, đủ chiều rộng sau khi dùng bàn phím số; popup quét nằm trên bàn phím, ô nhập không bị che.
- `tests/demo-stations.mjs` (Chromium + Firefox): đăng nhập demo theo trạm, tài khoản trạm chỉ nhận nhân viên của trạm đó.
- `tests/motion-ui.mjs` (Chromium + Firefox): chuyển động chỉ chạy khi có thay đổi, tắt được, màn Bag không có thông tin rỗng, nút chính khi bắt buộc cân.

## Bỏ nút Quick Receive trên header Bag Detail (15/12/2026)

- `tests/execution-v6.mjs`: ở 8 trạng thái (IN, ready, SETUP, ON, PAUSE, PENDING, OFF, OUT) header chỉ có Quét · Fullscreen · Thông báo · Đổi nhân viên · Tài khoản; không còn nút / badge; khoảng cách giữa các icon bằng nhau.
- `smart-scan`, `demo-scanner`, `login-scan`, `mes-data`, `receiving-pause`: nhận một / nhiều Bag qua icon Quét mã Bag khi Bag khác đang ON; Active Bag và Timer giữ nguyên.
