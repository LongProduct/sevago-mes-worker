# Tiếp nhận Bag (IN) rút gọn

Ngày triển khai: 10/12/2026 · Portable v1.3. Tài liệu này **thay thế** các mô tả trước về cân / kiểm đếm / checklist khi IN trong [RECEIVING_AND_PAUSE](RECEIVING_AND_PAUSE.md), [BATCH_IN_QUICK_OFF §2](BATCH_IN_QUICK_OFF.md), [SCAN_FIRST_V7 §7–8](SCAN_FIRST_V7.md) và [EXECUTION_V4](EXECUTION_V4.md).

## 1. Nguyên tắc

Barcode của Bag đã được đối chiếu ở bước Scan-first, nên IN chỉ còn là việc **công nhân xác nhận đã nhận Bag vật lý**. Khi IN không có:

- cân, TARE, đọc cân, nhập tay, giá trị mô phỏng;
- nhập số lượng / trọng lượng, tính chênh lệch;
- đối chiếu bằng mắt ("Đúng mã Bag này"), checkbox kiểm vật lý, kiểm nguyên liệu;
- thẻ cảnh báo vàng, nút yêu cầu QC trong form, form "Chưa đủ điều kiện nhận".

Các validation tương ứng cũng **đã bị xoá khỏi code**, không chỉ ẩn khỏi giao diện.

## 2. Luồng

```
Danh sách → chạm Bag / "Quét để nhận" → Modal quét → validate → Bag Detail
          → "Nhận Bag · IN" → Modal "Tiếp nhận Bag" → Xác nhận IN → Chờ làm (ready)
```

Sau IN, Bag chờ SETUP / ON và **không bao giờ tự ON**.

## 3. Modal "Tiếp nhận Bag" (Compact Center Modal)

- **1 Bag** (rộng 520px), toàn bộ chỉ đọc: Mã Bag, Mã sản phẩm, Số lượng bàn giao, Trọng lượng bàn giao + đơn vị của công đoạn, trạng thái "Đã quét Barcode · hh:mm" (hoặc "Mã nhập dự phòng"). Hai nút: Hủy, Xác nhận IN.
- **Nhiều Bag** (rộng 860px), tiêu đề "Tiếp nhận N Bag". Dòng tổng gồm số Bag, tổng SL bàn giao và tổng TL theo từng đơn vị. Bảng có các cột Mã Bag / Barcode, Mã SP, SL, TL, Trạng thái, Bỏ. Nút "Xác nhận IN · n Bag". Khi bỏ bớt còn 1 Bag, modal chuyển về layout 1 Bag.
- Bấm Hủy hoặc đóng modal thì không ghi IN.

## 4. Validation duy nhất (`Sevago.Receiving.check`)

| Điều kiện                                       | Nguồn                              |
| ----------------------------------------------- | ---------------------------------- |
| Phiên đăng nhập hợp lệ, không khoá              | `s.auth`                           |
| Bag tồn tại và hợp lệ                           | `Core.assertReceive`               |
| Thuộc công nhân / đúng WC                       | `Core.assertReceive` → `assertBag` |
| Trạng thái cho phép IN (`in`) và không IN trùng | `Core.assertReceive`               |
| Quyền `execute`; giới hạn Multi-IN hiện hành    | `Core.assertReceive` (không đổi)   |
| Đã quét Barcode trong phiên                     | `Sevago.Scan.verified`             |
| MES online                                      | `s.online`, `s.devices`            |

Khi submit, guard chạy lại toàn bộ các điều kiện trên. Hệ thống còn kiểm tra `receivingRevision`: nếu dữ liệu bàn giao đã đổi, IN bị chặn với thông báo "Dữ liệu bàn giao đã thay đổi…".

## 5. Dữ liệu ghi nhận

- Mỗi Bag chạy một giao dịch MES riêng (`in:<bagId>:<revision>`), có idempotency.
- Khi IN thành công, Bag ghi `state = "ready"`, `receivedAt`, `receivedQty = qty` (SL bàn giao) và `receivingRevision + 1`.
- Bag ghi thêm `receivingCheck = {at, workerId, method: "scan-confirmed", verification, handover: {qty, weight}, activeExecutionBagId}`.
- Event `IN` được thêm vào lịch sử Bag; Audit Log ghi `in-confirmed`.
- **Không** tạo bản ghi cân giả. `weights` và `input` của Bag giữ nguyên. SL / TL bàn giao không bị sửa.
- Nếu chỉ thành công một phần, hệ thống báo "n Bag đã IN · m Bag lỗi…". Bag lỗi giữ trạng thái Chờ nhận và có thể thử lại ngay trong modal.

## 6. Áp dụng thống nhất

| Điểm vào                                | Hành vi                                                                                                                              |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Single IN (Bag Detail, trạng thái IN)   | Nút "Nhận Bag · IN". Nếu chưa quét thì mở Modal quét trước.                                                                          |
| Batch IN (danh sách)                    | Chỉ chọn được Bag đã quét → modal nhiều Bag                                                                                          |
| Smart Scan (11/12/2026)                 | Quét Bag chưa IN → modal, quét tiếp để thêm → "Xác nhận IN (n Bag)" ([SMART_SCAN](SMART_SCAN.md))                                                                                                 |
| Quick Receive (Bag Detail đang ON)      | Danh sách chờ nhận → "Quét để nhận" → modal. Active Bag và timer giữ nguyên; khoảng dừng ghi theo `operation.receiving.interruption` |
| HID scanner khi Drawer chờ nhận đang mở | Mở Modal quét chế độ nhận                                                                                                            |

"Từ chối IN" vẫn có trên Bag Detail chỉ đọc (Bag chờ nhận khi đang làm Bag khác). **Cập nhật v1.5:** "Từ chối IN" nằm trong modal "Tiếp nhận Bag" (bước chọn lý do trong cùng modal, 14 lý do master data); nút trên Bag Detail là "Tiếp nhận · IN". Xem [WORK_CENTER_CONFIG §10](WORK_CENTER_CONFIG.md).

## 7. Phần cân được giữ nguyên

Phần cân ngoài IN không đổi: cân sản xuất / OUT, đối soát sau OFF, cân trong PAUSE (kiểm tra / dư / thu hồi), xác nhận cân MC, Scale Adapter (TARE / ZERO / stable / disconnect) và nhập tay theo quyền.

## 8. File thay đổi

- `src/receiving.js`: viết lại; chỉ còn `incoming / policy / format / check / confirm`.
- `src/batch-in.js`: renderer modal dùng chung cho 1 hoặc nhiều Bag.
- `app.js`: xoá form tiếp nhận cũ (scan form, đối chiếu bằng mắt, TARE / đọc cân / nhập tay, draft), thêm `openReceive / renderReceive / confirmReceive`.
- `src/execution-view.js`: thẻ trạng thái IN ("Đã quét Barcode · Xác nhận IN").
- `src/mock-data.js`: bỏ cấu hình cân khi IN (`requireInScale`, batch companion).
- `business.css`: style `receive-modal`, `.rc-*`; xoá style cân của Batch IN.
- Test: `receiving-pause-core`, `receiving-pause`, `list-batch-off`, `execution-v6`, `login-scan`.

## 9. Cần BA xác nhận

1. **Sai lệch phát hiện khi nhận:** IN không còn kiểm đếm / cân. Nếu công nhân thấy thiếu hàng hoặc sai lệch, quy trình chính thức là "Từ chối IN" (PENDING) hay IN rồi báo ở OFF / OUT?
2. **Trọng lượng đầu vào cho đối soát:** demo dùng TL bàn giao (`previousWeight`) làm mốc. Cần xác nhận đây là nguồn đúng cho đối soát hao hụt sau OFF.
3. ~~Từ chối IN trong modal~~ — đã đưa vào modal ở v1.5.
4. **Bag thiếu dữ liệu TL bàn giao:** demo hiển thị "—" và vẫn cho IN. Có cần chặn không?
5. **Mã nhập dự phòng:** demo coi là đã xác thực, tương đương quét. Có cần MC duyệt trước khi IN không?
6. Các mục cũ của [BATCH_IN_QUICK_OFF §BA](BATCH_IN_QUICK_OFF.md) về "Bag IN kèm giữ trọng lượng" và "kiểm đếm khi Batch IN" **không còn áp dụng**.
