# Smart Barcode Recognition & Bag Receiving (11/12/2026)

Chỉ có một Scanner. Hệ thống tự nhận diện trạng thái Bag, công nhân không chọn chế độ quét.

- **Bag mới (chưa IN) → tiếp nhận IN.**
- **Bag đã IN → mở màn hình thực thi.**
- Quét bao nhiêu Bag thì tiếp nhận bấy nhiêu Bag.

Mã nguồn: `smartScan()` trong `app.js`, dùng `Sevago.Scan.validate` trong `src/scan-first.js`. Giao diện tiếp nhận là `Sevago.BatchIn.render` trong `src/batch-in.js`. Test: `tests/smart-scan.mjs`.

## 1. Định tuyến theo trạng thái

| Trạng thái Bag khi quét | Kết quả |
|---|---|
| Đã điều phối, chưa IN (`in`) | Mở **Receiving Interface**. Nếu giao diện đang mở thì Bag được thêm vào danh sách. |
| Chờ làm (`ready`) | Execution Detail (Bắt đầu SETUP / ON theo cấu hình Work Center) |
| SETUP / ON / PAUSE | Execution Detail, thao tác theo trạng thái thật. Timer chạy tiếp. |
| PENDING (kể cả Từ chối IN) | Execution Detail · thông tin chờ / yêu cầu |
| OFF (Chờ OUT) | Execution Detail · luồng OUT theo cấu hình (none / station / mc) |
| OUT | Execution Detail chỉ xem (Lịch sử Bag / Về danh sách) |

Mọi lần quét đều đi qua cùng một hàm, dù quét từ HID ở bất kỳ đâu, chuỗi phím nhanh trong ô tìm kiếm, Modal "Quét mã Bag" trên header, nút "Nhận thêm Bag" ở Execution Detail hay khi đang mở danh sách chờ nhận.

- **Không có bước chọn chế độ.** Đã bỏ hai tab "Quét 1 Bag / Quét nhiều Bag · IN" trong Modal quét.
- **Không tự IN khi quét.** IN chỉ xảy ra khi bấm "Xác nhận IN".
- **Không tự ON, không chạy timer** sau khi IN. Bag chuyển sang Chờ làm (`ready`).
- **Không tạo trạng thái "Đã nhận – Chưa IN".** Bag chỉ có `in` hoặc `ready`.
- **Chạm một dòng trong danh sách rồi quét là thao tác "mở Bag này".** Lần quét chỉ để xác thực đúng Bag (giữ kiểm tra "Mã không khớp"), nên Bag chưa IN mở Detail với nút "Tiếp nhận · IN" như trước. Quét tự do thì luôn định tuyến theo trạng thái.

## 2. Receiving Interface

Đây là modal IN có sẵn (`dataset.drawer = "batch-in"`), không thêm màn hình mới.

- **Thanh quét:** "Quét tiếp để thêm Bag · **n** Bag đã quét". Quét liên tục để thêm Bag.
- **Lỗi khi quét** hiện ngay trong modal, Bag không được thêm. Các trường hợp: quét trùng, Bag của công nhân khác, sai công đoạn, không tìm thấy, đã thu hồi điều phối, vượt giới hạn Multi-IN.
- **1 Bag:** layout gọn theo ảnh (mã, xác thực Barcode, SL / TL bàn giao). Footer gồm "Từ chối IN" và "Xác nhận IN".
- **Nhiều Bag:** bảng gọn có nút bỏ (×) cho từng Bag. Footer sticky gồm "Hủy" và **"Xác nhận IN (n Bag)"**. Không có thẻ thống kê lớn.
- **Bỏ Bag** khỏi danh sách: Bag đó không bị IN. Bỏ Bag cuối cùng thì đóng modal.
- **Hủy:** không IN Bag nào. Các lần quét vẫn được tính là đã xác thực trong phiên, nên có thể chọn bằng checkbox.
- **Quét một Bag đã IN khi danh sách còn Bag chờ IN:** bị chặn với thông báo "Hoàn tất hoặc hủy danh sách tiếp nhận (n Bag) trước khi mở Bag này."
- **Xác nhận:** mỗi Bag là một giao dịch riêng (`in:<id>:<revision>`, idempotent).
  - Nếu lỗi một phần, modal vẫn mở. Bag đã IN được đánh dấu "Đã IN" và không IN lại; Bag lỗi hiển thị lý do và có thể thử lại.
  - Thành công thì đóng modal, làm mới danh sách và hiện toast "Đã IN n Bag · Chờ làm. Không tự ON."

## 3. Quick Receive (đang làm Bag A)

1. Ở Execution Detail của Bag A (ví dụ đang ON), quét một hoặc nhiều Bag mới bằng HID, hoặc bấm nút "Nhận thêm Bag" rồi quét.
2. Receiving Interface mở đè lên Bag A, và Bag A vẫn hiển thị phía sau.
3. Bấm "Xác nhận IN (n Bag)" để quay lại Bag A.

Trong suốt quá trình:

- `activeExecutionBagId` không đổi.
- Không reset timer, không tự PAUSE / OFF / OUT.
- Khoảng thời gian nhận Bag được ghi theo `operation.receiving.interruption`:
  - `record-only`: chỉ ghi nhận.
  - `pause-first`: chặn với thông báo yêu cầu PAUSE Bag đang làm trước.

## 4. Kiểm tra (Validation)

| Trường hợp | Cách xử lý |
|---|---|
| Bag không tồn tại | `not-found` · lỗi trong modal / trang |
| Bag của công nhân khác | `other-worker` |
| Ngoài phạm vi (sai Work Center / trạm) | `wrong-wc` |
| Bag đã IN | Định tuyến sang Execution Detail (không mở IN lại) |
| Quét trùng | Trong danh sách: "quét trùng". Ở header: Scanner bỏ qua mã lặp trong 1,2 giây. |
| Thu hồi điều phối | `b.assignmentRevoked` → `revoked` ("Bag … đã bị thu hồi điều phối. Liên hệ quản lý ca."). Kiểm tra ở cả `Scan.validate` và `Core.assertBag`, nên các giao dịch cũng bị chặn. |
| Trạng thái thay đổi khi đang xác nhận | `Receiving.confirm` so sánh `receivingRevision` ("Dữ liệu bàn giao đã thay đổi…"). Bị thu hồi trong lúc xác nhận thì `assertReceive` chặn. |
| Lỗi một phần | Theo từng Bag như mục 2 |
| MES offline | Nút Xác nhận IN bị khóa, có thông báo mất kết nối, trạng thái không đổi |
| Tìm kiếm thông thường | Gõ mã rồi Enter / OK mở Modal yêu cầu quét. Không được tính là xác thực và không mở giao diện tiếp nhận. |

Mọi lần quét đều được ghi Audit (`scan-verified` với `mode: "smart"` và `route: receive | open`, hoặc `scan-rejected` kèm `kind`).

**Demo hook:** `Sevago.Services.api.changeDuring(match, fn)` mô phỏng MES thay đổi dữ liệu trong lúc một giao dịch đang chạy. Chỉ dùng cho test, giống `failOnce`.

## 5. Header / Danh sách

- Giữ ô Search & Scan hợp nhất trên header. Không thêm nút quét riêng.
- Danh sách Bag không có nút "Nhận Bag" riêng (đã kiểm tra; chỉ có "Chọn" / "Yêu cầu").
- Execution Detail giữ hai icon đã có: Quét mã Bag và "Nhận thêm Bag" (có số Bag chờ nhận). Cả hai mở cùng một Smart Scan.

## 6. Cần BA xác nhận

1. **Chạm dòng Bag chưa IN rồi quét:** demo mở Bag Detail (nút "Tiếp nhận · IN"), giống như trước. Có muốn chuyển thẳng sang Receiving Interface không?
2. **Hai icon trên header của Execution Detail** (Quét / Nhận thêm Bag) nay có cùng hành vi. Có gộp thành một icon không?
3. **Thu hồi điều phối:** demo dùng cờ `assignmentRevoked`. Cần trường / sự kiện MES thật và cách báo cho công nhân đang mở Bag đó.
4. **Giới hạn Multi-IN** (`maxReceivedBags`, demo 10) tính cả Bag đang chờ trong danh sách hay chỉ Bag đã IN? Demo kiểm tra khi quét và kiểm tra lại khi xác nhận.

## 7. Mô phỏng quét nhiều Bag (Demo Mode)

Chỉ hiện khi bật Demo Mode: `settings.demoMode !== false` và trạm có `demo !== false`. Production không có nút nào.

**Nơi hiển thị:**
- Popup "Quét mã Bag".
- Receiving Interface ngay sau lần quét đầu tiên, nên không phải đóng popup để quét tiếp.

**Lưới Bag (tối đa 10, Grid tự co giãn):**
- Lấy trực tiếp từ Mock Data hiện tại: Bag của công nhân đang đăng nhập, trạng thái `in` (Đã điều phối – Chưa IN), thuộc trạm hiện tại, theo thứ tự danh sách.
- Không có mã cố định. Tiêu đề ghi số Bag, ví dụ "10/18 Bag chờ nhận".
- Mỗi nút hiện mã Bag kèm "Chờ nhận". Bag đang có trong danh sách IN chuyển sang ✓ "Đã quét".
- Bag đã IN xong rời khỏi lưới; Bag chờ nhận kế tiếp được đưa lên.

**Một lần bấm = một lần quét vật lý:**
- Gọi `scan(code)`, cùng Scanner Handler với máy quét HID, rồi qua Smart Scan.
- Bag chưa IN được thêm vào danh sách; popup vẫn mở; không tự IN, không mở Bag Detail.
- Bấm lại một Bag "Đã quét" sẽ báo quét trùng.

**"Quét tất cả Bag mẫu (n)":**
- Quét lần lượt (khoảng 160 ms/mã) các Bag trong lưới chưa có trong danh sách, qua đúng Scanner Handler. Không gọi thẳng API IN, không bỏ qua Validation.
- Bag bị thu hồi điều phối, vượt giới hạn… bị từ chối như khi quét thật.
- Trong Receiving Interface, nút này nằm trên thanh "Quét tiếp để thêm Bag".

**Nút kiểm thử ngoại lệ** (nhãn DEMO):

| Nút | Hiện khi | Kết quả |
|---|---|---|
| Quét đúng Bag | Mở popup bằng cách chạm một dòng Bag | Xác thực Bag đó, giữ như trước |
| Quét trùng Bag | Danh sách đã có ít nhất 1 Bag | Quét lại Bag đầu tiên của danh sách |
| Quét lại Bag đã IN | Công nhân có Bag Chờ làm (`ready`) | Đang có danh sách: báo "Hoàn tất hoặc hủy…". Không có danh sách: mở Execution Detail |
| Bag công nhân khác | Luôn | Báo lỗi |
| Bag sai công đoạn | Luôn | Báo lỗi |
| Mã không tồn tại | Luôn | Mã 381799999, báo lỗi |

**Nhận thêm Bag khi đang ON:**
1. Ở Execution Detail của Bag đang ON, bấm icon "Nhận thêm Bag".
2. Popup có cùng lưới Bag; bấm các Bag, rồi bấm "Xác nhận IN (n Bag)".
3. App quay lại Bag đang ON. Active Bag và Timer giữ nguyên.

**Bố cục 1024×600** (đã đo trên Chromium và Firefox):
- Ở Demo Mode, popup rộng 860px (bằng popup Batch IN) và cao tối đa `100dvh − 16px`.
- Lưới 5 cột × 2 hàng, nút cao 44px.
- Danh sách Bag cuộn riêng: cao tối đa 146px, còn 112px khi có dòng báo lỗi. Bag mới quét được tự cuộn tới.
- Footer "Hủy / Xác nhận IN (n Bag)" luôn hiển thị.
- Với 1 Bag (layout thẻ đơn), phần thông tin cuộn thêm khoảng 23px.

**Test:** `tests/demo-scanner.mjs`. Ảnh chụp: `docs/screenshots/demo-scanner/`.

**Mã nguồn:** `demoScanPanel()`, `demoScanAllButton()`, `demoScanAll()` trong `app.js`; tham số `demo` / `demoAction` của `Sevago.BatchIn.render`; CSS `.demo-scan*` trong `business.css`.
