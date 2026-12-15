# Batch IN & Quick OFF từ danh sách Bag

Ngày triển khai: 10/12/2026. Compact Bag List, Contextual Header, Unified Search & Scan và Execution V6 được giữ nguyên.

> **Ảnh MES thực tế chưa nhận được** trong phiên triển khai. Các quy tắc lấy từ brief; quy tắc chưa xác nhận đặt trong cấu hình `source: "demo-config"`.

## 1. Chọn nhiều Bag

- Nút **Chọn** trên toolbar bật chế độ chọn. Khi tắt, bảng không có cột checkbox và không có thanh hành động.
- Ô chọn 44 × 44px, không phụ thuộc hover. Chạm vào phần còn lại của dòng vẫn mở Bag Detail. Không bao giờ tự chọn tất cả.
- Chỉ chọn được các Bag cùng nghiệp vụ:
  - **IN**: Bag đã phân công nhưng chưa nhận. Kiểm tra qua `Core.assertReceive`, gồm cả giới hạn Multi-IN hiện hành.
  - **OFF**: Bag đang ON. Kiểm tra qua `Core.assertBag` và yêu cầu chặn.
  - Bag không đủ điều kiện có ô chọn bị khóa, kèm lý do trong `title`.
- **Thanh hành động** chỉ xuất hiện khi đã chọn ít nhất 1 Bag. Thanh hiển thị số Bag, tổng số lượng, tổng trọng lượng theo đơn vị, nút Bỏ chọn và nút chính (Nhận IN · n Bag / Kết thúc OFF).

## 2. Batch IN

> **Đã thay thế (10/12/2026):** IN không còn cân / kiểm đếm / checklist. Xem [SIMPLIFIED_IN](SIMPLIFIED_IN.md). Các mục về cân khi IN dưới đây chỉ còn giá trị lịch sử.


Luồng: QC phân công → bàn giao vật lý → chọn các Bag thực nhận → **Nhận IN** → mỗi dòng: kiểm vật lý (chạm hoặc quét mã) + nguyên liệu → cân → **Xác nhận IN**.

- Mỗi dòng là một Receiving form chuẩn (`Sevago.Receiving.create / evaluate / apply`). Quy tắc số lượng, dung sai, quyền nhập tay, kiểm nguyên liệu, kết nối MES và revision giống hệt Single IN và Quick Receive.
- Cột hiển thị: Bag chính, Mã Bag, Loại Bag, Mã SP, Mã Item cũ, SL trước IN, TL trước IN, TL thực tế, Kiểm tra, Trạng thái, Cân lại, Từ chối.
- **Bag chính** được cân bằng Scale Adapter (TARE → Đọc cân, hoặc Nhập tay nếu có quyền). **Bag IN kèm** giữ trọng lượng trước IN **chỉ khi** cấu hình `operation.receiving.batch.companionWeight = "keep-previous"`. Không có cấu hình này thì từng Bag phải được cân.
- **Cân lại** một Bag kèm: Bag đó bắt buộc phải có lần cân riêng, không được giữ trọng lượng cũ.
- **Từ chối** một dòng: mở form "Chưa đủ điều kiện nhận" có sẵn → Bag chuyển PENDING → dòng đó rời khỏi lô, quay lại màn Batch IN với các Bag còn lại.
- Mỗi Bag là một giao dịch MES riêng (`in:<batch>:<bag>`). Nếu thành công một phần thì Bag lỗi giữ Chờ nhận và có thể thử lại. Có khóa chống gửi trùng.
- Không tự ON. Không thay đổi Bag đang thực thi hay timer của nó.

## 3. Quick OFF và OFF Form dùng chung

- Có thể OFF ngay từ danh sách (chọn Bag ON → Kết thúc OFF) hoặc từ Bag Detail (Kết thúc · OFF). Cả hai mở **cùng một form** (`src/off-form.js`). Mở form không làm thay đổi trạng thái.
- Các bước (từ 14/12/2026, [OFF_CHECKLIST](OFF_CHECKLIST.md)): **1 · Lý do OFF** (lý do theo cấu hình, ghi chú, phạm vi Bag con) → **2 · Tự kiểm** (Checklist + kết luận, Quay lại · Hoàn thành OFF). Cả hai bước trong một Fullscreen Modal chung. Đã bỏ bước Xác nhận và ô sản lượng đạt / lỗi.
- **Bag cha/con** (`bag.childBags`, quan hệ lấy từ MES, không bị sửa):
  - Chỉ Bag con chưa OFF mới chọn được.
  - Chọn tất cả: **OFF toàn phần**, Bag cha chuyển Chờ OUT, `good` / `ng` là tổng của các lần OFF.
  - Chọn một phần: **OFF từng phần**, chỉ các Bag con đã chọn chuyển OFF, Bag cha vẫn ON và timer không đổi.
  - Bag không có Bag con: không hiện phần chọn Bag con.
- Batch OFF nhiều Bag bị chặn bằng cấu hình `operation.off.batchOff = false`.

## 4. Checklist tự kiểm

- Cấu hình theo công đoạn và sản phẩm trong `operation.checklists[]` (`appliesTo.items`, `appliesTo.stoneBom`). Bộ "Stone check" 4 tiêu chí chỉ áp dụng cho Item có BOM đá, không áp cho toàn công đoạn.
- Mỗi tiêu chí gồm: STT, tên, mô tả, nhóm, ảnh Đạt / Không đạt (một hoặc nhiều, chỉ hiện khi có, chạm để phóng to), nút Đạt / Không đạt cao 48px. Chi tiết: [OFF_CHECKLIST](OFF_CHECKLIST.md).
- Có thanh tiến độ. Chỉ vùng nội dung cuộn. Action bar cố định. Không cuộn ngang. **Không bao giờ tự đánh dấu Đạt.**
- Chưa đánh giá đủ tiêu chí thì không OFF được. Có tiêu chí không đạt thì xử lý theo `operation.off.checklistFailPolicy`: demo dùng `require-note` (bắt buộc ghi chú); đặt `block` thì chặn OFF.
- Kết quả được lưu vào `bag.offRecords[].checklist`.

## 5. Status Mapping

State Machine không đổi. Bảng dưới chỉ là cách hiển thị.

| Trạng thái nghiệp vụ | State | Nhãn hiển thị | Tab |
|---|---|---|---|
| Đã điều phối | `in` | Đã phân công · Chờ nhận | Chờ nhận |
| Chờ SETUP | `ready` + công đoạn cần SETUP | Đã nhận · Chờ SETUP | Chờ làm |
| Chờ ON | `ready` | Đã nhận · Chờ làm | Chờ làm |
| Đang SETUP | `setup` | Đang chuẩn bị · SETUP | Đang xử lý |
| ON | `on` | Đang gia công · ON | Đang xử lý |
| PAUSE | `pause` | Tạm dừng · PAUSE | Đang xử lý |
| PENDING | `pending` (đã IN) | Chờ xử lý · PENDING | Đang xử lý |
| PENDING trước IN (từ chối IN) | `pending` (chưa IN) | Chờ xử lý · PENDING | Chờ nhận |
| **Chờ QC** | `pending` + lý do / yêu cầu chứa "QC" | Chờ QC · PENDING | Đang xử lý |
| Chờ OUT | `off` | Chờ bàn giao · OFF | Chờ bàn giao |
| OUT | `out` | Đã bàn giao · OUT | Đã bàn giao |

## 6. Cần BA xác nhận

1. **Ảnh MES:** chưa nhận được. Cần đối chiếu nhãn, cột và thứ tự các bước.
2. **Bag IN kèm giữ trọng lượng hiện tại:** quy tắc chính thức là gì? Có dung sai tổng lô không? Cân lại Bag kèm khi nào là bắt buộc?
3. **Số lượng khi Batch IN:** có kiểm đếm từng Bag không, hay chỉ xác nhận vật lý? Hiện đang giữ quy tắc `quantityMode: exact` với số lượng trước IN.
4. **Giới hạn Multi-IN** áp dụng cho Batch IN (demo: 10 Bag đã nhận chưa OUT).
5. **Danh sách lý do OFF** chính thức theo công đoạn.
6. **OFF từng phần:** Bag cha có tiếp tục tính thời gian gia công không? Sản lượng tính theo Bag con hay theo Bag cha? Sau OFF từng phần có cần cân hay OUT riêng cho Bag con không?
7. **Nguồn dữ liệu Bag cha/con:** demo chỉ có Bag 381746438 với C1, C2.
8. **Tiêu chí không đạt:** cần ghi chú, chặn OFF, tự ghi nhận sản phẩm lỗi, hay tạo yêu cầu QC?
9. **Nguồn Checklist:** checklist theo công đoạn / Item / họ sản phẩm, ảnh mẫu đạt / không đạt thật.
10. **Vị trí "Chờ QC":** demo coi là PENDING (QC xử lý ngoại lệ trong lúc sản xuất). Nếu là bước QC sau OFF và trước OUT thì cần thêm trạng thái hoặc điều kiện OUT. Thay đổi này cần phê duyệt State Machine.
11. **Batch OFF nhiều Bag:** hiện chưa cho phép, chờ quyết định.
12. **Mã Item cũ:** nguồn dữ liệu. Demo hiển thị "—" khi không có.
