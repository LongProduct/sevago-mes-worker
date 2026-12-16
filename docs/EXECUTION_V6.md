# Execution V6 · Contextual Header & Focus Workspace

Ngày triển khai: 10/12/2026. Màn hình danh sách Bag không đổi.

## Header theo ngữ cảnh

`header()` trong `app.js` vẫn là **một component**, có hai variant:

| Variant | Khi nào | Nội dung |
|---|---|---|
| `list` | Danh sách, màn hỗ trợ | Giữ nguyên: logo, module, Xưởng / Line / WC, Seat / Máy, Quét mã Bag, Fullscreen, Thông báo, Công nhân (56px) |
| `execution` (`data-variant="execution"`) | Bag Detail | Một tầng 64px: ← Back · **Bag ID (h1)** · Status · icon Quét mã · Fullscreen · Thông báo · Công nhân thu gọn |

- Bag Page Header riêng phía dưới đã bỏ.
- Các thông tin đưa ra khỏi header không bị mất: Xưởng / Line, WC, Seat và Máy chuyển sang dòng mô tả công đoạn ở cột phải.
- Mọi nút trên header có vùng chạm 48 × 48px.

## Nhận thêm Bag (không còn nút riêng, 15/12/2026)

- Đã bỏ nút Quick Receive (icon Package Plus + badge số Bag chờ nhận) khỏi header Bag Detail ở mọi trạng thái. Các nút còn lại tự dồn lại, khoảng cách đều nhau.
- Nhận thêm Bag bằng cách **quét mã**: máy quét HID ngay tại Bag Detail, hoặc icon Quét mã Bag. Bag chưa IN → Receiving Interface (một hoặc nhiều Bag); Bag đã IN → mở Execution Detail ([SMART_SCAN](SMART_SCAN.md)).
- Logic dùng chung được giữ: action `incoming`, danh sách chờ nhận, `Sevago.Receiving.incoming`. Danh sách chờ nhận dạng drawer hiện không có lối vào từ giao diện; Bag chờ nhận xem ở tab "Chờ nhận" của Danh sách Bag.
- Không ghi đè Active Bag, không tự ON Bag mới, không reset Timer.
- **Thời gian dừng khi nhận Bag khác:** quy định MES chưa được xác nhận. Cấu hình `operation.receiving.interruption = "record-only"` (demo-config): khoảng từ lần quét Bag mới đầu tiên đến lúc IN thành công, nếu Bag đang thực thi ở ON, được ghi vào `bag.receivingInterruptions[]` kèm một sự kiện lịch sử. Thời gian gia công **không bị trừ**. Đóng mà không IN thì bỏ phiên này. (Trước đây tính từ lúc bấm nút Quick Receive.)

## Workspace (1024 × 600)

Header 64 · padding 12 · Chevron 40 · vùng làm việc 368 · action bar 68 · footer 32. Không cuộn toàn trang.

**Cột trái · Sản phẩm:** ảnh 168px (`object-fit: contain`, chạm để phóng to), Tên sản phẩm, Mã Item, MO, Hàm lượng, Màu NL, Loại Bag, Số lượng, Trọng lượng + đơn vị, Thông tin Bag (header sản phẩm). Cột phải: Hướng dẫn kỹ thuật (icon ở header Gia công).

**Cột phải · Thực thi:** Công đoạn kèm dòng mô tả (Xưởng · Line · WC · Seat · Máy · trường đặc thù của công đoạn), vùng trạng thái và dải thời gian.

| Trạng thái | Timer lớn (68px) | Dải thời gian |
|---|---|---|
| IN | — (checklist kiểm đếm, cân) | — |
| READY | — (Sẵn sàng sản xuất) | — |
| SETUP | Chuẩn bị | Tạm dừng · Pending · Tiêu chuẩn |
| ON | Gia công | Bắt đầu · Tạm dừng · Pending · Tiêu chuẩn |
| PAUSE | Tạm dừng + lý do | Gia công · Pending · Tiêu chuẩn |
| PENDING | Pending + điều kiện tiếp tục | Gia công · Tạm dừng · Tiêu chuẩn |
| OFF | Đạt / Lỗi + nghiệp vụ theo ngữ cảnh | Gia công · Tạm dừng · Pending · Tiêu chuẩn |
| OUT | Đạt / Lỗi, giờ OUT | Gia công · Tạm dừng · Pending · Tiêu chuẩn |

Pending bằng 0 và Tiêu chuẩn chưa có dữ liệu thì không hiển thị. Không lặp nhãn "Thời gian gia công" dưới tên trạng thái.

OFF, Work Center bắt buộc cân và Bag chưa cân: **Cân / Đối soát** là nút chính; cân xong thì **Bàn giao · OUT** là nút chính. Vị trí hai nút không đổi; điều kiện chặn OUT không đổi.

Một loại thời gian không bao giờ hiển thị hai lần. Cảnh báo "Vượt thời gian tiêu chuẩn" chỉ xuất hiện khi công đoạn có `standardMs` hợp lệ; cảnh báo cân đầu ra ở OFF giữ như trước.

**Action bar:**
- ON chỉ có Tạm dừng / Kết thúc OFF. Không có hàng Quick Actions.
- READY chỉ có một nút Bắt đầu.
- Nút `•••` (Tác vụ khác) luôn hiển thị cạnh icon Hướng dẫn trong section Gia công, cùng vị trí ở mọi trạng thái (16/12/2026).

**Drawer "Tác vụ khác" theo trạng thái** (danh sách theo cấu hình Work Center và quyền):

| Trạng thái | Nội dung |
|---|---|
| READY / SETUP / OFF | Tác vụ mở form hiện có |
| ON | Chọn tác vụ là mở thẳng form, không cần PAUSE (16/12/2026). Mở, đóng hay gửi form không đổi trạng thái, Timer vẫn chạy. Ngoại lệ: tác vụ bắt buộc PAUSE và yêu cầu có chọn "Cần dừng Bag" (xem dưới) |
| PAUSE | Chọn tác vụ: ghi vào phiên PAUSE (`Sevago.Pause.choose`, như Pause Action Center) rồi mở form. Tác vụ dở khác không bị ảnh hưởng |
| IN / PENDING / OUT / đang làm Bag khác / Bag không hợp lệ | Không có tác vụ, chỉ hiện lý do |

Tác vụ bắt buộc PAUSE khi đang ON (`Sevago.Pause.needsPause`): lý do có `requiresPause`, `requiredNote` hoặc `requiredEvidence`, hoặc quy tắc `contextualActions` không có `on`. Chạm tác vụ sẽ mở xác nhận PAUSE đã chọn sẵn lý do, xác nhận xong form mở ngay. Demo chưa đặt tác vụ nào bắt buộc PAUSE.

"Khai báo đổi trả" đi luồng riêng: chọn Đá / Finding xong hệ thống tự PAUSE rồi mở form ([EXCHANGE_US12](EXCHANGE_US12.md)).

Yêu cầu có chọn "Cần dừng Bag và chờ bộ phận phụ trách xử lý" chuyển Bag từ ON sang PENDING và dừng Timer khi gửi. Xử lý xong, Bag về PAUSE.

Mở hoặc đóng Drawer không ghi dữ liệu, không đổi trạng thái Bag. Kiểm thử: `tests/other-actions.mjs`.

## Cần BA xác nhận

1. Quy định MES về thời gian dừng khi nhận Bag khác: chỉ ghi nhận, trừ vào thời gian gia công, hay tự PAUSE?
2. Nguồn chính thức của **Loại Bag**. Demo đang dùng `bagType` mẫu ("Bag sản xuất" / "Bag sửa (rework)").
3. Thời gian tiêu chuẩn theo Item / công đoạn. Demo chưa có `standardMs` nên hiển thị "—".
4. Có cho phép "Báo phát sinh" ở IN hoặc PENDING từ Drawer "Tác vụ khác" không? Hiện không cho, giữ như trước.
5. Tác vụ nào trong 7 tác vụ bắt buộc PAUSE khi đang ON? Hiện không có tác vụ nào; đặt `requiresPause: true` để bật.

## Unified Search & Scan (header danh sách)

- Header `list` có ba vùng. Trái: logo, module, Xưởng / Line / WC, Seat / Máy. Giữa: ô **Tìm hoặc quét mã Bag** (44px, rộng 300–340px). Phải: Làm mới, Fullscreen, Thông báo, Công nhân.
- Ô Tìm/Quét gồm: icon tìm kiếm, input `#bag-search`, nút Xóa (chỉ hiện khi có dữ liệu), nút Bàn phím ảo, nút Scanner.
- Gõ tay, bàn phím ảo và Scanner dùng chung một state (`query` / `state.ui.query`).
- **Enter**, nút **OK của bàn phím ảo**, hoặc **mã HID** (khi focus ở input, hoặc qua Scanner Adapter toàn cục) sẽ tra cứu như sau:
  - Mã trùng đúng một Bag: mã được điền vào ô tìm kiếm, Bag mở qua `scan()` / `openBag()` với các kiểm tra quét sẵn có. Không bao giờ tự IN / ON.
  - Văn bản chưa trùng mã nào: chỉ lọc danh sách.
  - Mã đủ dài mà không có Bag nào khớp: báo không tìm thấy.
  - Sự kiện `change` gốc của trình duyệt khi rời ô nhập không mở Bag.
- Nút Scanner kiểm tra kết nối Scanner, rồi đưa focus vào ô và chuyển sang trạng thái "Sẵn sàng quét". Hộp thoại mô phỏng quét vẫn mở được từ Chế độ thử → Mô phỏng quét mã Bag. Header của Bag Detail vẫn giữ icon Quét như cũ.
- **Làm mới** (44 × 44px):
  - Trong lúc đồng bộ: icon xoay, `aria-busy`, nút bị khóa.
  - Chống thao tác liên tục: bỏ qua khi đang đồng bộ và trong 800ms sau lần trước.
  - Giữ Tab, từ khóa và vị trí cuộn. Bảng vẫn hiển thị trong lúc đồng bộ. Không tải lại toàn bộ ứng dụng.
- Toolbar chỉ còn: Tất cả · Chờ nhận · Chờ làm · Đang xử lý · Chờ bàn giao · Đã bàn giao (có số đếm) · Yêu cầu. Từ ~900px trở lên hiện nhãn đầy đủ.

## Product Information V6.2

- **Phần đầu:** tên sản phẩm (21px) và Mã Item ở dưới; góc phải là nút **Thông tin Bag** (viền Secondary Outline, icon Chevron Right, cao 44px), mở Drawer Thông tin Bag. Đã bỏ card Hướng dẫn kỹ thuật lớn.
- **Thông tin sản phẩm:** ảnh sản phẩm (`object-fit: contain`, có icon phóng to, chạm để phóng to) và lưới 2 cột: Mã MO · Loại Bag · Hàm lượng · Màu nguyên liệu · Mã Item cũ · Nhóm Bag.
- **Số liệu sản xuất:** một hàng gồm Số lượng nhận và Trọng lượng IN, chia đều hai cột (28px, 4 số lẻ, đơn vị Lượng nhỏ hơn, ví dụ `12.5000 Lượng` với B4, [WEIGHT_UNIT](WEIGHT_UNIT.md)). Không còn nút ở hàng này.
- **Hướng dẫn kỹ thuật (11/12/2026):** nút chỉ có icon Book Open, đặt ở góc phải header Section Gia công, cùng hàng với tiêu đề (đứng trước nút ••• khi nút này có).
  - 44×44px, icon 22px, bo góc 8px, nền trắng, viền nhẹ `--border`, màu icon `#07554B`. Không dùng Primary Filled.
  - Tooltip (`title`) và `aria-label` là "Hướng dẫn kỹ thuật". Chạm vào mở Shared Right Drawer, nội dung theo công đoạn lấy từ `operation.guide` (demo-config).
  - Có mặt ở mọi trạng thái Bag như trước. Chiều cao header hai panel, Adaptive Gallery và Execution Timer không đổi.
- **Thông số kỹ thuật:** cấu hình trong `operation.technicalSpecs`. Mỗi trường lấy giá trị từ Bag (MES), `operation.values` hoặc BOM đá. Trường không có dữ liệu thì ẩn; không còn trường nào thì ẩn cả Section. Lưới tối đa 3 cột, không tạo card riêng.
- **Bố cục:** các nhóm cao vừa nội dung (không `flex: 1`), phân tách bằng divider nhẹ, gap 12px. Vừa khít 1024 × 600 ở cả 8 trạng thái. Cột Timer bên phải không đổi.

### Cần BA xác nhận
1. Nguồn **Nhóm Bag** và **Mã Item cũ**: chưa có trong dữ liệu nên hiển thị "—".
2. Danh sách thông số kỹ thuật theo công đoạn / loại Bag. Kích thước, đường kính Flask và độ dày hiện chưa có dữ liệu MES nên đang ẩn.
3. Ảnh sản phẩm thật: hiện vẫn dùng icon nhận diện.

## Animated Execution Stepper

- Chế độ hiển thị của mỗi bước Chevron được tính **chỉ từ state Bag đã lưu** (`stepper()` trong `src/execution-view.js`): `completed · ready · running · paused · pending · upcoming`. Vì vậy hiệu ứng chỉ chạy sau khi MES xác nhận thành công; API lỗi thì state được phục hồi nên Stepper cũng phục hồi theo; tải lại trang khôi phục đúng trạng thái.
- **Flowing Stripes:** pseudo-element `::before` nằm trong `.chevron-inner` (đã được cắt theo hình Chevron), `pointer-events: none`. Hiệu ứng là `transform: translateX` của các sọc 45°, ô 40px, độ mờ 8%, 2s linear infinite. Chỉ bước `running` chạy (ON, hoặc SETUP đang thực hiện). Chữ, icon, số thứ tự và hình Chevron không di chuyển. Không dùng JavaScript interval, không thêm thư viện.
- **Màu theo trạng thái:**
  - Completed: #DCECE6 / #07554B, icon ✓.
  - Ready: nền xanh rất nhạt, viền #07554B, nhãn "Chờ bắt đầu".
  - ON: #07554B, chữ trắng, nhãn "Đang gia công".
  - PAUSE: #F7D892 / #80500A, icon ⏸, nhãn "Tạm dừng".
  - PENDING: xanh xám, nhãn "Đang chờ xử lý".
  - OFF: bước ON chuyển Completed, bước OUT hiện "Chờ bàn giao".
  - OUT: tất cả Completed.
- **Chuyển trạng thái:** 220ms, chuyển từ màu của chế độ trước sang màu mới (`data-from`).
- **Tắt hiệu ứng:** Tài khoản → Cài đặt giao diện → "Hiệu ứng chuyển động", lưu ở `settings.motion` cục bộ, hoặc theo `prefers-reduced-motion` của hệ điều hành. Màu trạng thái, Timer và state không bị ảnh hưởng.

## Semantic Execution Action Colors

- Token dùng chung khai báo trong `styles.css`: `--exec-in #2563EB`, `--exec-setup #475569`, `--exec-on #07834F`, `--exec-pause #F5C451` (chữ `#583800`), `--exec-resume #07834F`, `--exec-off #B93636`, `--exec-out #07554B`.
- Độ tương phản đều ≥ 4.5:1. Thấp nhất là ON 4.81:1. Vẫn cần kiểm tra trên màn hình thật tại xưởng.
- Action Bar gán `data-intent` cho từng nút:
  - Nhận IN → in · Bắt đầu → on (hoặc setup nếu công đoạn cần SETUP) · Hoàn tất SETUP → on.
  - Tạm dừng → pause · Tiếp tục → resume · Kết thúc OFF → off · Bàn giao OUT → out.
  - Nút phụ (Thông tin Bag, Cân / Đối soát, Thao tác khác…) giữ kiểu viền như cũ.
- Mỗi nút luôn có icon 24px và nhãn. Cao 56px, chữ 20px, bo góc 8px, gap 12px.
- Khi ON: hai nút 50/50. Khi chỉ có một nút: rộng hết hàng.
- Các trạng thái tương tác: Pressed (tối nhẹ), Disabled (mờ, giảm bão hòa), Loading (spinner thay icon trong lúc giao dịch, chặn bấm lặp), Focus visible (viền ngoài 3px, giữ màu nền).
- Không gradient, không glow, không animation liên tục trên nút.
- Timer: ON dùng `--exec-on`, PAUSE dùng #80500A.
- Nghiệp vụ của từng nút không đổi: IN mở luồng tiếp nhận / cân, PAUSE mở Pause Action Center, OFF mở form OFF + Checklist, OUT kiểm tra điều kiện bàn giao.

## Drawer Thông tin Bag (liền mạch)

- Vẫn là Right Drawer. Header cố định gồm "Thông tin Bag · <mã>" và nút đóng; footer bị ẩn; chỉ vùng nội dung cuộn (padding 16px).
- Đã bỏ 6 nút điều hướng. Không dùng tab, accordion hay mở rộng / thu gọn. Chỉ để xem, không có ô nhập hay nút nào trong nội dung.
- 7 section luôn hiển thị, theo thứ tự:
  1. **Thông tin sản phẩm:** tên, Mã Item, Mã Item cũ, MO, hàm lượng, màu nguyên liệu, Loại Bag, Nhóm Bag. Các trường này chuyển từ "Thông tin chung" sang, không bị lặp.
  2. **Thông tin chung:** mã Bag, trạng thái, công đoạn, số lượng nhận, trọng lượng IN, lý do chờ.
  3. **Nguyên vật liệu.**
  4. **Thông tin kỹ thuật:** hướng dẫn, ghi chú sản xuất, trường theo công đoạn, thông số kỹ thuật cấu hình.
  5. **Lịch sử sản xuất:** mốc IN / ON / OFF / OUT, thời gian, dòng sự kiện.
  6. **Lịch sử cân:** nguồn: cân, nhập tay, IN kèm, MC.
  7. **Phát sinh:** lý do, trạng thái, kèm ghi chú.
- Mỗi section có tiêu đề 15px semibold, ngăn cách bằng divider, lưới nhãn – giá trị 2 cột, cao vừa nội dung. Khi không có dữ liệu chỉ hiện một dòng ngắn.

## Chuyển động (`src/motion.js`, `motion.css`)

`render()` vẽ lại cả màn sau mỗi giao dịch, nên `Sevago.Motion.sync()` so màn trước với màn mới và chỉ chạy khi có thay đổi thật:

| Khi nào | Chuyển động |
| --- | --- |
| Vào danh sách / đổi tab | Các dòng hiện lần lượt |
| Quay lại danh sách | Dòng Bag vừa đổi trạng thái sáng lên khoảng 1 giây |
| Mở Bag / trang khác | Nội dung hiện lên nhẹ |
| Bag đổi trạng thái | Khung trạng thái, dấu ✓ của bước vừa xong, các nút mới |
| Đang SETUP / ON | Chấm xanh nhấp nháy; PAUSE đứng yên |
| Chạm nút, mở popup, thông báo | Nút lún nhẹ, popup / thông báo hiện dần |

Làm mới, gõ tìm kiếm và đồng hồ chạy không gây chuyển động. Không có thao tác nào phải chờ hiệu ứng. Tắt ở Cài đặt giao diện hoặc `prefers-reduced-motion`. Kiểm thử: `tests/motion-ui.mjs`.
