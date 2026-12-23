**Demo online:** [SEVAGO Worker App](https://longproduct.github.io/sevago-mes-worker/?demo=full) · `stone.demo / 123456` → nhân viên `02468`. [Portable offline](https://longproduct.github.io/sevago-mes-worker/exports/SEVAGO-Worker-SingleFile-v1.11.html?demo=full).

> **Demo đầy đủ:** mở `?demo=full`, đăng nhập `stone.demo` / `123456` → `02468` → Bag SO-261100037. Có sáu ảnh local, Timer và năm tình huống; phiên cũ giữ nguyên. [Dữ liệu, cách dùng và QA](docs/FULL_LAYOUT_DEMO.md).

> **Bag Detail 3 cột · 21/12:** ảnh sản phẩm34%, thông tin Bag36%, thực thi30%; Timer compact, định danh dài wrap, gallery theo metadata3D/4D. [Thiết kế, kiểm thử và giới hạn](docs/BAG_DETAIL_THREE_COLUMNS.md).

> **Cập nhật Đá 17/12:** Stone Check có nút đổi trả trực tiếp dưới Timer; form theo sản phẩm, số đếm touch và tổng hợp tự động. Sau gửi về Bag, theo dõi SER. [Phạm vi, kiểm thử và điểm BA/CTO cần xác nhận](docs/STONE_DECLARATION_UPDATE.md).

> **Portable v1.8 — ảnh sản phẩm Demo local:** Wax mặc định có ảnh sáp; B4 có nhẫn, mặt dây, bông tai và vòng tay. Ảnh vuông/ngang/dọc, nhiều ảnh, ca thiếu/lỗi; dùng offline và không ghi đè ảnh MES. [Ca kiểm thử và nguồn ảnh](docs/DEMO_PRODUCT_PHOTOS.md).

> Layout ảnh kế thừa **v1.7**: ảnh sản phẩm tự giãn theo phần trống của Bag Detail; thiếu ảnh giữ placeholder gọn. Có fullscreen gallery và zoom/pinch; dữ liệu MES / Timer giữ nguyên. [Chi tiết và kiểm thử](docs/ADAPTIVE_PRODUCT_IMAGE.md).

> Dữ liệu mới: phiên Demo mới mặc định **Wax setting · WC-0006 · Xưởng Wax - Resin · Sáp 1**, gồm đúng 11 mã Bag MES. Phiên đã lưu giữ nguyên trạm / trạng thái / Timer. B4 và các WC khác vẫn chọn được trong cấu hình Demo. Xem [nguồn dữ liệu và giới hạn](docs/MES_BAG_DATA.md).

# SEVAGO Worker Execution App

**Demo theo trạm:** chạm trạm rồi chạm tên nhân viên ngay ở màn đăng nhập. Tài khoản `giacong.demo`, `wax.demo`, `stone.demo`, `ducmay.demo`, mật khẩu `123456` ([danh sách MSNV](docs/LOGIN_V7.md#tài-khoản-demo-theo-trạm-16122026)).

**Đăng nhập 2 lớp:** tài khoản hệ thống **worker.demo / 123456** → mã nhân viên trên bàn phím số — **06312** / 05679 / 00887. Đổi người không cần nhập lại mật khẩu ([LOGIN_V7](docs/LOGIN_V7.md)) → Chế độ thử → *Ca 20 Bag · MC bàn giao 3 đợt*. Chạm Bag chưa nhận / chưa làm → quét mã Bag vật lý → tự mở Bag. [Chi tiết](docs/SCAN_FIRST_V7.md).

**Work Center theo cấu hình (v1.5):** Chế độ thử → *Cấu hình Kiosk / WC mẫu* → chọn trạm (B4 · Gia công, WC-0006 · Wax setting, WC-0137 · Stone check, WC-M01 · Đúc máy) → đăng nhập lại 06312. IN / Từ chối IN / OUT / máy / SETUP đổi theo cấu hình Work Center; Bag Wax setting thật K6F-F1821736-01935. Mã MC giám sát demo: MC-021, MC-034 ([WORK_CENTER_CONFIG](docs/WORK_CENTER_CONFIG.md)).

**Smart Scan (v1.7):** một Scanner, không chọn chế độ. Quét Bag chưa IN mở giao diện tiếp nhận; quét tiếp để thêm Bag, bỏ Bag, rồi "Xác nhận IN (n Bag)". Quét Bag đã IN mở thẳng Execution Detail. Khi đang làm Bag A, quét Bag mới thì IN xong quay lại Bag A, timer không đổi ([SMART_SCAN](docs/SMART_SCAN.md)). Không có máy quét: popup Quét mã Bag có lưới **Mô phỏng Scanner (Demo)** gồm các Bag chờ nhận thật trong Mock Data, kèm nút "Quét tất cả Bag mẫu" (chỉ có trong Demo Mode).

**UI đồng bộ (11/12/2026):** Bag Detail có "Thông tin Bag" ở header sản phẩm, còn Hướng dẫn kỹ thuật là icon ở header Gia công ([EXECUTION_V6](docs/EXECUTION_V6.md)). Trang Yêu cầu của tôi dùng Global Header và System Footer của Home ([MY_REQUESTS_UI](docs/MY_REQUESTS_UI.md)).

**Đơn vị trọng lượng (11/12/2026):** mọi trọng lượng Bag / nguyên liệu hiển thị bằng **Lượng**, 4 số lẻ, `1,250.0000 Lượng`, 0 → `0.0000`, thiếu → `—`, qua Shared Weight Formatter `Sevago.Format` ([WEIGHT_UNIT](docs/WEIGHT_UNIT.md)).

**Bàn phím số nổi (14/12/2026):** mọi trường số nghiệp vụ dùng Floating Numeric Keypad 7-8-9 / 4-5-6 / 1-2-3 / 0-00-. đặt cạnh ô nhập, không đẩy modal; chế độ số nguyên / thập phân (trọng lượng 4 số lẻ, Lượng); bàn phím đăng nhập và QWERTY giữ nguyên ([NUMERIC_KEYPAD](docs/NUMERIC_KEYPAD.md)).

**ON một chạm (14/12/2026):** "Bắt đầu · ON" gửi giao dịch ngay, không còn popup xác nhận; vẫn kiểm tra đủ quy tắc, có loading trong nút, chống gửi trùng ([DIRECT_ON](docs/DIRECT_ON.md)).

**OFF Checklist rút gọn (14/12/2026):** OFF còn 2 bước, dùng chung cho Bag Detail và Quick OFF: Lý do OFF → Tự kiểm, cả hai bước trong một Fullscreen Modal chung (header / stepper / footer cố định) (danh sách tiêu chí liên tục, kết luận tự động, Quay lại · Hoàn thành OFF). Không nhập SL đạt/lỗi, không màn xác nhận trung gian ([OFF_CHECKLIST](docs/OFF_CHECKLIST.md)).

**Đổi trả Đá / Finding (16/12/2026, US-12):** Tác vụ khác → Khai báo đổi trả; form theo từng sản phẩm của MO, phân bổ mô phỏng, trang quản lý cho Tổ trưởng. Mã demo: `02468` (Stone check), `01001` (Tổ trưởng, B4) ([hướng dẫn demo](docs/EXCHANGE_US12.md)). Xem [Changelog](CHANGELOG.md).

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

- Bước 1: tài khoản hệ thống **worker.demo**, mật khẩu **123456** (bàn phím ảo QWERTY). Bước 2: mã nhân viên **06312** trên bàn phím số.
- Vào thẳng danh sách 30 Bag của 06312 tại **XSX · Line 01 · B4 · Seat 08 · M-1233** (64 Bag trong registry; 05679 và 00887 có danh sách riêng 16 / 12 Bag).
- Chạm bất kỳ vùng phù hợp trên dòng **381746438** → nhận IN (3 chiếc, 12.5000 Lượng) → ON → thử PAUSE/RESUME → OFF (đạt + lỗi = số lượng nhận) → Cân Bag: TARE → Đọc cân → Lưu cân đầu ra → OUT → trở về danh sách.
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

## Worker-first UX (Portable 1.9)

Xem [UX audit, token, touch guidelines, ảnh trước/sau và accessibility checklist](docs/WORKER_UX.md). Chọn **Cỡ chữ** trong menu tài khoản để đổi giữa **Worker Standard** và **Large Text**; trước đăng nhập có nút **Aa · Cỡ chữ**. Tùy chọn lưu riêng theo mã công nhân trên thiết bị, tách khỏi dữ liệu sản xuất.

## Compact Task List (Portable 1.10)

Danh sách Bag đã chuyển sang Task Row với Quét/Mở/Xem theo trạng thái, giữ nguyên các guard nghiệp vụ. Xem [mô tả, Before/After và kết quả kiểm thử](docs/COMPACT_TASK_LIST.md).

Daily Bag List hiện không có Selection Mode hoặc checkbox. Nhận nhiều Bag bằng quét liên tiếp; kết thúc OFF qua Bag Detail.
