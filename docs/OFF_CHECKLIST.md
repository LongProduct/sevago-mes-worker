# Simplified OFF Checklist (14/12/2026)

Luồng OFF Bag dùng chung cho **Bag Detail** ("Kết thúc · OFF") và **Quick OFF** từ danh sách (chọn Bag ON → Kết thúc OFF). Cả hai mở cùng một form, `src/off-form.js` (`Sevago.Off`). Mở form không đổi trạng thái Bag.

IN, ON, PAUSE, OUT, Timer, Authentication, Worker Switching và Work Center Configuration không đổi.

## 1. Luồng 2 bước · Unified Fullscreen OFF Modal (cập nhật 14/12/2026)

Cả hai bước nằm trong **một** dialog fullscreen `#dialog.fullscreen-form.off-dialog` (1024×600). Khi chuyển bước, dialog không đóng / mở lại; chỉ đổi bước đang active, nội dung body và nhãn footer.

| Vùng | Kích thước | Nội dung |
|---|---|---|
| Header cố định | 52px | **Kết thúc OFF · Bag [Mã Bag]** + nút đóng 44px |
| Stepper | 44px | "1 · Lý do OFF" (sau khi xong hiện ✓) · "2 · Tự kiểm n/N". Hiện ngay từ bước 1; sang bước 2 qua stepper vẫn phải đủ điều kiện bước 1 |
| Thông tin Bag dùng chung | 44px | Tên sản phẩm; Bag · Item · tuổi · màu (· OFF từng phần). Bên phải: bước 1 hiện **Số lượng N chiếc**, bước 2 hiện tiến độ n/N |
| Body | flex fill, `overflow-y: auto`, padding 16px | Bước 1: lý do / phạm vi Bag con / ghi chú, căn từ trên xuống, không kéo giãn. Bước 2: danh sách Checklist (không đổi) |
| Kết luận tự kiểm | chỉ ở bước 2 | Giữa body và footer |
| Footer cố định | 64px (nút 52px) | Bước 1: **Hủy · Tiếp tục tự kiểm →** · Bước 2: **Quay lại · Hoàn thành OFF** |

- Chuyển bước: width / height dialog, vị trí header, stepper, thông tin Bag, footer và mép trên của body không đổi (test so sánh tọa độ); body fade 140ms (`.off-fade`, tắt khi `prefers-reduced-motion`). Body cuộn về đầu khi đổi bước.
- Chỉ body cuộn; không cuộn cả modal, không cuộn ngang.
- Đã bỏ bước "Xác nhận" (bước 3) và nút "Tiếp tục" ở bước Checklist. "Hoàn thành OFF" gửi giao dịch ngay.
- Không nhập **Sản lượng đạt / lỗi** ở bước 1; chọn Bag con nằm ngay trong bước 1.
- "Tiếp tục tự kiểm" kiểm tra: đã chọn lý do; "Khác" có ghi chú; có Bag con được chọn; OFF từng phần chỉ khi `off.partialOff`. Lỗi hiện ngay dưới form, không chuyển bước.
- "Quay lại" và stepper giữ nguyên lý do, ghi chú, phạm vi và kết quả đã chấm.
- Bản nháp lưu theo Bag (`state.offDrafts`). Bản nháp cũ của form 4 bước được chuyển tự động (`children` → bước 1, `review` → bước 2).
- Phiên bản trước (cùng ngày) dùng Compact Center Modal cho bước 1; nay thay bằng Fullscreen Modal chung để hai bước đồng bộ.

## 2. Checklist (bước 2)

- Tiêu chí lấy từ `operation.checklists[]` theo công đoạn và sản phẩm (`appliesTo.items`, `appliesTo.stoneBom`). Số tiêu chí không hardcode; sắp theo `step`.
- Mỗi hàng: STT · tên · mô tả · nhóm tiêu chí (`criterion.group` hoặc tên bộ checklist) · ảnh tham chiếu Đạt / Không đạt (nếu có) · nút **Đạt** / **Không đạt** (48px).
- Một danh sách liên tục cho phạm vi Bag đang OFF. Không Product Tabs, không chia theo sản phẩm, không Inspection Matrix, không cột Sản phẩm #1…#N.
- Không mặc định chọn Đạt. Có thể đổi kết quả bất kỳ lúc nào trước khi hoàn thành. Tiến độ n/N cập nhật ngay.
- Hàng cao 64–80px. Mô tả / nhóm dài bị cắt bằng "…" thay vì làm hàng cao thêm. Không cuộn ngang.
- Công đoạn chưa cấu hình tiêu chí cho sản phẩm: hiện một dòng thông báo nhỏ; kết luận "Không có tiêu chí tự kiểm" và cho phép hoàn thành (giữ quy tắc cũ, cần BA xác nhận).

### Ảnh tham chiếu

- Hỗ trợ một ảnh (`okImage` / `ngImage`) hoặc nhiều ảnh (`okImages[]` / `ngImages[]`); có thể dùng cả hai.
- Thumbnail 52×52 viền xanh (Đạt) / cam (Không đạt), nhãn nhỏ ở đáy. Chạm để xem phóng to (lớp phủ trong dialog, chạm để đóng).
- Không có ảnh: không hiện placeholder, cột ảnh thu về 0 và hàng không cao thêm.

## 3. Kết luận tự kiểm & điều kiện Hoàn thành OFF

| Kết luận | Khi nào | Hoàn thành OFF |
|---|---|---|
| Chưa hoàn thành tự kiểm · "Còn N tiêu chí chưa kiểm tra." | còn tiêu chí chưa chấm | Disabled |
| Tất cả tiêu chí đạt | mọi tiêu chí Đạt | Cho phép |
| Có tiêu chí không đạt · liệt kê tên tiêu chí | ≥ 1 Không đạt | Theo `off.checklistFailPolicy` |
| Không có tiêu chí tự kiểm | công đoạn / sản phẩm không cấu hình | Cho phép |

- `checklistFailPolicy: "require-note"` (demo): khi có Không đạt, khung kết luận hiện ô **Ghi chú nguyên nhân / xử lý \*** (dùng chung ghi chú của bước 1).
- `checklistFailPolicy: "block"`: không cho OFF khi có Không đạt.
- **Số chiếc lỗi** chỉ hỏi khi có tiêu chí Không đạt **và** công đoạn cấu hình `off.defectQty: "on-fail"` (demo B4). Ô trống mặc định, nhập số nguyên 0 … SL phạm vi OFF. **Không suy ra số chiếc lỗi từ số tiêu chí không đạt.** Không cấu hình thì không hỏi, `ng = 0`.
- Sản lượng ghi nhận: `ng` = số chiếc lỗi đã nhập (hoặc 0), `good` = SL phạm vi OFF − `ng` (`Sevago.Off.quantities`).
- Mọi điều kiện được kiểm tra lại khi bấm Hoàn thành OFF (`Sevago.Off.validate`); lỗi đầu tiên hiện dưới form. Backend vẫn phải kiểm tra lại trạng thái và quyền trên giao dịch (khóa chống gửi trùng `off:<draftId>`).
- Bản ghi `bag.offRecords[]` lưu `reason`, `scope`, `children`, `good`, `ng`, `note`, `conclusion` (`ok` / `ng` / `none`) và `checklist[]` (key, step, name, result).

## 4. Layout (1024×600, zoom 100%)

- Bước 1: fullscreen chung; lý do 2 cột cao 48px; Bag con 48px; textarea ghi chú 56px; nội dung căn trên, không giãn theo chiều cao màn hình.
- Bước 2: header 52 · stepper 44 · thông tin Bag 44 · danh sách (cuộn) · kết luận 56–88 · footer 64 (nút 52px). Font Be Vietnam Pro, màu thương hiệu `#07554B` (`--primary`), Đạt đã chọn dùng nền `--primary-light`, Không đạt dùng nền / viền cảnh báo.
- Bàn phím ảo mở khi nhập ghi chú / số chiếc lỗi và hiển thị bản xem trước giá trị ở thanh trên của bàn phím.

## 5. Cấu hình (`operation.off`)

```js
off: {
  reasons: ["Hoàn thành công đoạn", "Hết ca làm việc", "Chuyển công đoạn khác", "Khác"],
  batchOff: false,
  partialOff: true,
  checklistFailPolicy: "require-note", // | "block"
  defectQty: "on-fail",                // bỏ trống = không hỏi số chiếc lỗi
}
```

## 6. Kiểm thử

- `tests/off-checklist.mjs` (Node, không cần trình duyệt): 2 bước, quy tắc lý do / "Khác", tiêu chí theo cấu hình (thứ tự, nhóm, nhiều ảnh), không mặc định Đạt, kết luận pending/ok/ng/none, đổi kết quả, số chiếc lỗi chỉ khi cấu hình và không suy luận, policy `block`, lọc theo sản phẩm, phạm vi Bag con, migrate bản nháp cũ.
- `tests/list-batch-off.mjs` (Chromium + Firefox): Quick OFF từ danh sách và OFF từ Bag Detail; bước 1 đã là fullscreen chung (title, stepper, thông tin Bag, kích thước header 48–56 / stepper 40–44 / footer ≈64), lý do không bị kéo giãn, không có ô SL đạt; chuyển bước / quay lại không layout shift (cùng dialog, cùng tọa độ header / stepper / thông tin Bag / footer / mép body), body fade; chặn sang bước 2 khi chưa có lý do; 2 ô stepper, không tab sản phẩm; hàng 64–80px; ảnh nhiều tấm + phóng to; header / footer sticky; kết luận 3 trạng thái; ô số chiếc lỗi trống; Quay lại giữ kết quả; OFF từng phần / toàn phần, không gửi trùng.
- Cập nhật: `receiving-pause.mjs`, `mes-data.mjs` (luồng 2 bước).
- Ảnh: `docs/screenshots/off-checklist/`.

## 7. Cần BA xác nhận

1. **Sản lượng khi OFF:** bỏ nhập SL đạt/lỗi ở bước 1; app ghi `good = SL phạm vi − số chiếc lỗi`. MES có cần SL đạt/lỗi do công nhân nhập ở mọi công đoạn không?
2. **Số chiếc lỗi khi có Không đạt** (`defectQty: "on-fail"`, demo bật cho B4): bắt buộc hay tùy chọn? Có cần ghi nhận theo từng chiếc (mã chiếc / ảnh) không?
3. **Tiêu chí không đạt:** ghi chú (demo), chặn OFF, hay tạo yêu cầu QC?
4. **Công đoạn không có checklist** (WC-0006, WC-0137, WC-M01 trong demo): cho OFF ngay hay phải có checklist?
5. **Ảnh tham chiếu thật** và nguồn dữ liệu (MES / PLM), số ảnh tối đa mỗi tiêu chí.
6. **Lý do OFF** chính thức theo công đoạn; lý do nào bắt buộc ghi chú (demo: chỉ "Khác").
