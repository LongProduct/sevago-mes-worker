# Worker Execution V7 · Scan-first Workflow

Ngày triển khai: 10/12/2026 · Portable v1.1. Các màn hình V6 giữ nguyên; V7 chỉ đổi đăng nhập, cách mở Bag, Batch IN và Quick Receive.

## 1. Bối cảnh

Hệ thống phân công Bag theo kế hoạch ngày (ví dụ 20 Bag/công nhân). MC bàn giao Bag **vật lý** theo đợt (5 / 7 / 8). Bag được **phân công** chưa có nghĩa là đã được **tiếp nhận vật lý**. V7 ngăn công nhân chọn Bag trên danh sách rồi tác nghiệp khi trong tay chưa có Bag thật.

## 2. Đăng nhập (Kiosk)

> Giao diện đăng nhập đã được redesign theo Industrial Kiosk: xem [LOGIN_V7.md](LOGIN_V7.md). Từ bản này, thiết bị không được cấp quyền Kiosk **không** còn ô mật khẩu; đăng nhập bị khóa kèm thông báo.

| Thiết bị | Cách đăng nhập |
|---|---|
| Kiosk được cấp quyền (`settings.kioskAuthorized`, demo: bật) | Chỉ **mã nhân viên** |
| Thiết bị khác | Mã nhân viên + mật khẩu (như cũ) |

- Bàn phím ảo chế độ `digits`: bàn phím số, giá trị giữ nguyên dạng chuỗi nên **số 0 đầu mã được giữ** (`06312`). Bàn phím vật lý cũng dùng được (gõ mã + Enter).
- Kiểm tra: mã tồn tại; có quyền `execute` tại Workcenter của thiết bị (`settings.deviceWc`, demo B4); thuộc Seat được phân công (`worker.seats`, demo 08). Chấp nhận cả mã số (`06312`) và mã NV (`NV001`).
- Đăng nhập thành công vào **thẳng danh sách Bag**, không còn màn xác nhận vị trí (vị trí vẫn hiển thị trên header và màn đăng nhập).
- Mở khóa màn hình trên Kiosk: nhập lại mã nhân viên của đúng phiên.
- ~~Đổi ca / đăng xuất giữ quy tắc cũ~~ → thay bằng hai lớp phiên và Đổi nhân viên tối giản ([LOGIN_V7](LOGIN_V7.md), 11/12/2026). Đổi người vẫn xóa các xác thực quét của phiên.
- **Audit Log** (`state.auditLog`, tối đa 500 bản ghi): `worker-login`, `login-failed`, `worker-switch`, `worker-session-end`, `auth-login`, `auth-logout`, `auth-expired`, `shift-change`, `screen-lock` / `screen-unlock` (xem [LOGIN_V7 §7](LOGIN_V7.md)), `scan-verified`, `scan-rejected`, `manual-code`, `demo-scenario`. Mỗi bản ghi có thời điểm, công nhân, thiết bị (WC / Seat) và chi tiết.

## 3. Danh sách Bag trong ngày

- Các tab và counter hiện có: Tất cả · Chờ nhận (chưa tiếp nhận) · Chờ làm · Đang xử lý · Chờ bàn giao · Đã bàn giao.
- Footer có một dòng tóm tắt (không dùng card): `Hôm nay 20 · Đã nhận 5 · Chưa nhận 15 · Đã OUT 1 Bag · 3 chiếc đạt`.
- Dòng Bag chưa nhận hiển thị đợt bàn giao: `Chưa nhận · Đợt 2 MC đã giao` hoặc `Đợt 3 dự kiến 15:30`.
- Bag cần quét mới được mở có icon barcode thay cho mũi tên.
- Vẫn thấy được 7 Bag ở 1024 × 600.

## 4. User Flow

> **Cập nhật 11/12/2026 · Smart Scan:** một Scanner, không chọn chế độ. Quét Bag chưa IN mở Receiving Interface (quét tiếp để thêm, "Xác nhận IN (n Bag)"). Quét Bag đã IN mở Execution Detail. Mục 4, 6, 7, 8 bên dưới được thay bằng [SMART_SCAN](SMART_SCAN.md).


```
Đăng nhập (mã NV) ─▶ Danh sách Bag trong ngày
                        │
     ┌──────────────────┼──────────────────────────┬─────────────────────────┐
     ▼                  ▼                          ▼                         ▼
 Chạm Bag chưa nhận /   Quét trực tiếp (HID)    Icon Scanner trên header   Chạm Bag đã nhận / đang
 chưa bắt đầu           ở bất kỳ đâu            → Modal "Quét mã Bag"      làm (ON/PAUSE/PENDING/
     │                  │                          │  ├ Quét 1 Bag           OFF/OUT) → mở Detail
     ▼                  ▼                          │  └ Quét nhiều Bag · IN
 Modal "Quét mã Bag"    Validate ─▶ mở Detail      ▼
 (Bag dự kiến)                                  Batch Scan: thêm Bag hợp lệ, loại trùng,
     │ quét                                      bỏ Bag → "Nhận IN · n Bag" → Batch IN
     ▼                                           (dùng chung, kiểm vật lý lấy từ lần quét)
 Validate ─ sai ─▶ báo lỗi, quét lại
     │ đúng
     ▼
 Tự mở Bag Detail theo trạng thái thật (không IN / ON tự động)

Bag Detail (đang ON) ─▶ Quick Receive ─▶ Modal quét (Quick Receive) ─▶ Form tiếp nhận / Batch IN
                                         └ "Danh sách chờ nhận" (danh sách cũ)
   ─▶ IN xong quay lại Bag đang ON; timer và Active Bag giữ nguyên
```

- Quét đúng mã thì **tự mở**, không cần bấm xác nhận thêm.
- **Gõ hoặc tìm mã bằng tay không được tính là đã có Bag vật lý.** Gõ mã của Bag chưa quét rồi Enter (hoặc OK trên bàn phím ảo) sẽ mở Modal quét để yêu cầu quét Bag đó.
- Một chuỗi phím rất nhanh trong ô tìm kiếm (Scanner HID, khoảng cách < 50ms, ≥ 6 ký tự) được coi là quét.

## 5. Kiểm tra mã quét (`src/scan-first.js`)

Thứ tự kiểm tra: phiên hợp lệ → định dạng Barcode → Bag tồn tại → khớp Bag dự kiến (nếu mở từ một dòng) → thuộc công nhân → đúng công đoạn → Bag hợp lệ → không bị công nhân khác thực thi → (khi nhận) đang chờ nhận và đạt `Core.assertReceive` (gồm quyền và giới hạn Multi-IN).

- Mã sai: Modal vẫn mở và hiện lỗi cụ thể để quét lại. Mã bị từ chối được ghi `scan-rejected` kèm loại lỗi.
- **Chống trùng:** Scanner Adapter bỏ qua mã lặp trong 1,2 giây; trong Batch Scan, mã trùng báo "đã có trong danh sách"; giao dịch IN mỗi Bag dùng idempotency key và khóa thao tác như trước.
- Xác thực quét (`state.scanVerifications[bagId]`: thời điểm, cách xác thực, công nhân) chỉ giữ trong phiên đăng nhập.
- **Nhập mã dự phòng:** chỉ người có quyền `manualScan` (demo: NV001). Bắt buộc nhập lý do, ghi `manual-code` vào Audit, cách xác thực là `manual`.
- **Không để barcode lọt vào form khác:** khi đang ở một ô nhập của form nghiệp vụ, chuỗi phím rất nhanh (< 35ms / ký tự) kết thúc bằng Enter sẽ bị xóa khỏi ô đó và chuyển sang luồng quét. Nếu đang mở form, mã bị bỏ qua kèm thông báo. Scanner vẫn hoạt động khi không có ô nào được focus.

## 6. State Mapping sau khi quét (không chuyển trạng thái, không reset timer)

| Trạng thái | Cần quét để mở? | Sau khi quét / mở |
|---|---|---|
| Đã điều phối (`in`) | Có | Detail · Chờ IN (Nhận Bag · IN) |
| Đã nhận (`ready`) | Có | Detail · Chờ SETUP hoặc Bắt đầu ON |
| PENDING trước IN | Có | Detail · thông tin chờ |
| Đang SETUP (`setup`) | Không (đã nhận) | Tiếp tục SETUP |
| ON | Không | Tiếp tục công việc, timer chạy tiếp |
| PAUSE | Không | Lý do và điều kiện RESUME |
| PENDING (đã IN) | Không | Thông tin chờ / yêu cầu |
| OFF (Chờ OUT) | Không | Luồng bàn giao |
| OUT | Không | Chỉ xem lịch sử |
| Chờ QC | Theo PENDING | Theo State Machine hiện tại (PENDING có lý do QC) |

Khi đang làm Bag A mà quét Bag B: nếu B chưa IN, Receiving Interface mở đè lên A ([SMART_SCAN](SMART_SCAN.md)). Nếu B đã IN, B mở ở chế độ **chỉ xem** (quy tắc tuần tự cũ không đổi). Muốn IN B thì dùng Quick Receive. Active Bag và timer của A không đổi.

## 7. Batch Scan → Batch IN

> **11/12/2026:** không còn chế độ "Quét nhiều Bag · IN". Quét liên tục trong Receiving Interface ([SMART_SCAN](SMART_SCAN.md)).

> **Cập nhật 10/12/2026:** form Batch IN / tiếp nhận nay là modal xác nhận chỉ đọc, không cân, không Bag chính / IN kèm. Xem [SIMPLIFIED_IN](SIMPLIFIED_IN.md).

- Modal "Quét nhiều Bag · IN": quét lần lượt; Bag hợp lệ được thêm vào danh sách; Bag trùng, sai công nhân, sai công đoạn hoặc không ở trạng thái chờ nhận đều bị báo lỗi và không được thêm.
- Có thể bỏ từng Bag khỏi danh sách. Tổng số Bag, số lượng và trọng lượng trước IN được cộng theo đơn vị.
- "Nhận IN · n Bag" mở **form Batch IN dùng chung**. Bước "Vật lý" đã được đánh dấu sẵn từ lần quét (`verification: barcode` / `manual-code`); quy tắc Bag chính / Bag IN kèm, cân, kiểm nguyên liệu và giao dịch từng Bag giữ nguyên.
- Chọn nhiều Bag bằng checkbox chỉ áp dụng cho Bag **đã quét** trong phiên; Bag chưa quét bị khóa kèm lý do "Quét mã Bag vật lý trước khi chọn IN".

## 8. Quick Receive

> **11/12/2026:** quét Bag mới ngay tại Execution Detail (HID hoặc icon Quét mã Bag) → Receiving Interface đè lên Bag A → IN → quay lại Bag A ([SMART_SCAN](SMART_SCAN.md)).

- Từ 15/12/2026 header Bag Detail không còn nút Nhận Bag; nhận thêm Bag bằng máy quét HID hoặc icon Quét mã Bag ([EXECUTION_V6](EXECUTION_V6.md)).
- Quét 1 Bag sẽ mở form tiếp nhận có sẵn với mã đã đối chiếu. Quét nhiều Bag sẽ mở Batch IN. Vẫn có nút "Danh sách chờ nhận" (danh sách cũ).
- Không mở Bag mới thay cho Bag đang ON, không tự ON, không reset timer.
- Khoảng thời gian nhận Bag được ghi theo `operation.receiving.interruption`:
  - `record-only` (demo): chỉ ghi nhận.
  - `pause-first`: bắt buộc PAUSE Bag đang ON trước khi nhận.

## 9. Dữ liệu demo · "Ca 20 Bag · MC bàn giao 3 đợt"

Chế độ thử → **Ca 20 Bag · MC bàn giao 3 đợt (5/7/8)** (chỉ là dữ liệu demo, không phải Production):

| Mã | Nội dung |
|---|---|
| 381750001–005 | Đợt 1 đã nhận: 001 OUT, 002 Chờ OUT, **003 ON** (Active Bag), 004–005 Chờ làm |
| 381750006–012 | Đợt 2, MC vừa bàn giao, chưa IN (cần quét) |
| 381750013–020 | Đợt 3, dự kiến buổi chiều, chưa IN |
| 381759901 | Bag của công nhân khác (NV002) đang **PAUSE** → lỗi "công nhân khác" |
| 381759902 | Bag đúng công nhân nhưng thuộc **công đoạn B5** → lỗi "sai công đoạn" |
| 381799999 | **Mã không tồn tại** |
| Quét lại một mã đã có trong Batch Scan | **Quét trùng** |

Modal quét có các nút "Mô phỏng Scanner (Demo)", đi qua đúng luồng như Scanner HID thật.

## 10. Cần BA xác nhận

1. **Quy định Kiosk:** thiết bị nào được cấp quyền đăng nhập chỉ bằng mã; ai cấp và thu hồi; có cần thêm thẻ hoặc PIN không? Nguồn quyền Seat / Workcenter thật.
2. **Hiệu lực xác thực quét:** demo giữ trong phiên đăng nhập. Có phải quét lại khi đổi ca, sau một khoảng thời gian, hoặc trước mỗi giao dịch IN / ON không?
3. **Bag đã nhận (`ready`) có bắt buộc quét lại trước ON không?** Demo: có, vì brief yêu cầu Bag "chưa bắt đầu làm" cũng phải quét.
4. **Quét Bag khác khi đang làm một Bag:** demo mở Bag đó ở chế độ chỉ xem. Trước V7, quét trong trường hợp này bị chặn hẳn. Cần chọn quy tắc chính thức.
5. **Nhập mã dự phòng:** ai có quyền; danh sách lý do chuẩn; có cần MC duyệt không?
6. ~~Đối chiếu "bằng mắt"~~: đã bỏ cùng form tiếp nhận cũ ([SIMPLIFIED_IN](SIMPLIFIED_IN.md)).
7. **Dừng để nhận Bag:** chỉ ghi nhận (`record-only`) hay bắt buộc PAUSE (`pause-first`)?
8. **Đợt bàn giao của MC:** dữ liệu đợt / thời điểm đến từ đâu? Có chặn quét Bag thuộc đợt chưa bàn giao không (demo: không chặn)?
9. **"Chờ QC":** vẫn là PENDING (lý do QC) như V6, chờ quyết định về State Machine.
10. **Audit Log:** thời gian lưu, nơi đồng bộ lên MES, các trường bắt buộc.
11. **Một công nhân vừa có Bag ON vừa có Bag PAUSE:** không thể xảy ra theo quy tắc tuần tự hiện tại. Kịch bản demo đặt Bag PAUSE cho công nhân khác.
