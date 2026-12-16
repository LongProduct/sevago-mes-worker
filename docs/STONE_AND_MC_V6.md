# V6 · Khai báo đổi bể đá & Xác thực cân MC

Ngày triển khai: 10/12/2026. Stack giữ nguyên (HTML / CSS / JavaScript thuần). Contextual Header, Chevron, Workspace, Quick Receive, Pause Action Center và Sticky Action Bar giữ nguyên; không đưa lại hàng Quick Actions cố định.

> **Cập nhật 16/12/2026:** form "Khai báo đổi bể" đã được thay bằng [Khai báo đổi trả Đá / Finding (US-12)](EXCHANGE_US12.md). Các phần về phiếu đá bên dưới chỉ còn giá trị lịch sử; phần Xác thực cân MC vẫn áp dụng.

> **Nguồn tham chiếu:** brief V6. Ảnh hệ thống MES thực tế **chưa nhận được** trong phiên triển khai, nên danh sách trường lấy theo brief. Mọi quy tắc chưa được xác nhận nằm trong cấu hình `source: "demo-config"` và được liệt kê ở mục cuối.

## 1. Nghiệp vụ theo ngữ cảnh

`src/business-actions.js` quyết định nghiệp vụ hiển thị từ:

| Yếu tố | Nguồn |
|---|---|
| Operation Type | `operation.actions` của Workcenter |
| Bag Status / Execution State | `operation.contextualActions[id].states` |
| Worker Permission | `operation.contextualActions[id].permission` |
| Business Rules | Phạm vi Worker / WC, Bag hợp lệ; BOM và dữ liệu MC kiểm tra trong form |

Cấu hình demo hiện tại: Khai báo đổi trả → theo US-12; Xác thực cân MC → `off` · quyền `mcConfirm`.

- **Chờ OUT:** hai nút hiện ngay trong vùng trạng thái, kèm số Bag chờ xác nhận MC.
- **PAUSE:** Pause Action Center lấy danh sách qua cùng bộ quy tắc, nên có Khai báo đổi trả (khi công đoạn / vai trò được phép) và không có Xác thực cân MC. Gửi phiếu sẽ hoàn tất tác vụ PAUSE; không tự tiếp tục.
- **ON:** Khai báo đổi trả mở từ Drawer "Tác vụ khác", tự PAUSE trong luồng (US-12). Xác thực cân MC không áp dụng.

## 2. State Management

| Khóa | Vị trí | Ý nghĩa |
|---|---|---|
| `activeExecutionBagId` | `state` | Bag đang thực thi. Phiếu đá và xác nhận MC không ghi đè |
| `declarationBagId` | `state.businessContext` | Bag đang khai báo đổi bể, tách khỏi Bag đang thực thi |
| `selectedProductPiece` | `state.businessContext` | Chiếc đang chọn trong phiếu |
| `selectedStoneCode` | `state.businessContext` | Mã đá đang chọn; luôn đối chiếu lại với BOM khi mở form |
| `stoneDeclarationDraft` | `state.stoneDeclarationDrafts[bagId]` | Phiếu nháp theo từng Bag, lưu cục bộ cho đến khi gửi thành công |
| `mcConfirmationBatch` | `state.mcBatches[]` + `businessContext.mcConfirmationBatchId` | Lô dữ liệu MC và lô đang xem |
| `pendingMCConfirmations` | `Sevago.Mc.pending(state)` (tính ra) | Dòng chưa xác nhận, Bag còn Chờ OUT, gửi cho công nhân đăng nhập |

`pendingMCConfirmations` được tính lại mỗi lần, không lưu riêng, nên số đếm không bị lệch sau giao dịch. Nếu tải lại trang khi đang xác nhận, dòng ở trạng thái `saving` sẽ trở về `pending`.

## 3. Data Mapping · Khai báo đổi bể đá

| Trường trên form | Nguồn dữ liệu | Khóa gửi MES (payload) |
|---|---|---|
| Mã MO / Bag | `bag.mo`, `bag.id` | `mo`, `bagId` |
| Mã Item | `bag.item` | `item` |
| Mã Item cũ | `bag.previousItem` (hiện `—` khi MES không có) | `previousItem` |
| Ngày khai báo | thời điểm tạo phiếu | `declaredAt` |
| Nhân viên khai báo | worker đăng nhập | `workerId` |
| Công đoạn khai báo | `bag.wc` | `declareOperation` |
| Công đoạn cần cấp stone | `stoneDeclaration.supplyOperations` | `supplyOperation` |
| Phân bổ nhanh đổi bể đá | sao chép số lỗi của một mã đá sang các chiếc đã chọn | phản ánh trong `pieces` |
| Chiếc cần đổi | chiếc 1…`receivedQty` | `pieces[].no` |
| Mã đá · Hình ảnh đá · Phương thức gắn · BOM / 1 chiếc | BOM của Item (`Mock.stoneBom` → thay bằng MES) | `pieces[].stones` (khóa mã đá) |
| Bể do công đoạn khác · Bể do đục đá · Số viên rớt · Số viên lung lay | `stoneDeclaration.defectGroups` | `pieces[].stones[code][groupId]` |
| Các trường số lượng khác | Thêm vào `defectGroups`, không cần sửa code | như trên |
| Tổng hợp mã đá | tổng theo nhóm + tổng lỗi + cần cấp (`supplyGroups`) + số chiếc | `summary[]` |
| Số chiếc có phát sinh | số chiếc có ít nhất 1 viên lỗi | `affectedPieces` |
| Thêm / xóa sản phẩm | thêm chiếc trong phạm vi Bag; xóa chiếc đã có dữ liệu cần chạm 2 lần | — |
| Gửi phiếu đá | bước Kiểm tra phiếu → Gửi; idempotency key `stone:<draftId>` | `draftId`, `configSource` |

Kiểm tra trước khi gửi: quyền và trạng thái (qua bộ quy tắc ngữ cảnh), phạm vi Bag, BOM tồn tại, mã đá thuộc BOM, nhóm lỗi hợp lệ, số nguyên ≥ 0, chiếc nằm trong phạm vi Bag, đã chọn công đoạn cấp stone, có ít nhất một lỗi, giới hạn theo `limitRule` và chống gửi trùng (bận + draftId + idempotency key). Chỉ báo thành công khi MES (mô phỏng) chấp nhận. Nếu lỗi, phiếu nháp được giữ nguyên.

## 4. Data Mapping · Xác thực cân MC

| Trường trên màn hình | Dữ liệu MC (`Services.mc`) | Ghi vào Bag khi xác nhận |
|---|---|---|
| Tổng số Bag | `rows.length` | — |
| Tổng trọng lượng | Σ `outWeight` (xem BA #5) | — |
| Tổng số lượng thành phẩm | Σ `finishedQty` | — |
| Công nhân đang thao tác | worker đăng nhập trên thiết bị | `mcConfirmation.confirmedBy` |
| Công nhân nhận dữ liệu | `batch.receiverId` | phải trùng công nhân đăng nhập |
| MC gửi dữ liệu | `batch.mcId`, `mcName`, `sentAt` | `mcConfirmation.mcId` |
| Mã Bag | `row.bagId` | — |
| Trọng lượng IN | `row.inWeight` | `mcConfirmation.inWeight` |
| Tổng trọng lượng OUT | `row.outWeight` | `mcConfirmation.outWeight` |
| Trọng lượng thành phẩm | `row.finishedWeight` | `mcConfirmation.finishedWeight`, `weights[]` loại `mc` |
| Số lượng thành phẩm | `row.finishedQty` | `mcConfirmation.finishedQty` |
| Trọng lượng hao hụt | `row.lossWeight` (MC cung cấp, app không tự tính) | `mcConfirmation.lossWeight` |

Quy tắc đã triển khai:
- Nhận dữ liệu MC chỉ tạo lô, không bao giờ tự xác nhận OUT.
- Mỗi Bag là một giao dịch MES riêng (`mc-out:<batch>:<bag>`). Xác nhận một phần thì Bag lỗi giữ Chờ OUT và có nút thử lại riêng.
- Đang xác nhận thì không đóng được màn hình (cả nút Đóng, nút X và phím Esc).
- Xác nhận Bag khác không đổi `currentId` / `activeExecutionBagId`.
- Có quyền `mcConfirm` thì xác nhận từng Bag; có thêm `mcConfirmAll` thì xác nhận cả lô. Trong demo: NV001 có cả hai quyền, NV002 và nhân viên demo của các trạm (`02468`, `01001`, `03101`, `03102`, `04201`, `05679`, `00887`) chỉ có quyền xác nhận từng Bag. Ai được cấp quyền này trong thực tế: cần BA xác nhận.
- Trong Chế độ thử, bấm OUT ở công đoạn dùng cân MC mà chưa có dữ liệu thì app mô phỏng MC gửi dữ liệu rồi mở màn xác nhận. Ngoài Chế độ thử vẫn chờ MC gửi.
- Kiểm tra dữ liệu: công nhân nhận dữ liệu, MC gửi, Bag thuộc phạm vi và đang Chờ OUT, không còn yêu cầu chặn, đơn vị và độ chính xác khớp công đoạn, trọng lượng không âm, số lượng thành phẩm là số nguyên và không vượt số lượng đã nhận.

## 5. Nghiệp vụ cần BA xác nhận

1. **Ảnh MES thực tế:** chưa nhận được. Cần đối chiếu nhãn, thứ tự và các trường nằm ngoài vùng hiển thị.
2. **Trạng thái hiển thị nghiệp vụ:** hiện cấu hình Khai báo đổi bể ở ON, PAUSE và OFF, Xác thực cân MC chỉ ở OFF. Có được khai báo đổi bể ở READY / SETUP / sau OUT không?
3. **Phân bổ nhanh đổi bể đá:** source hiện tại không có logic này. Demo hiểu là *sao chép số lỗi của một mã đá từ chiếc đang chọn sang các chiếc khác*. Cần quy tắc chính thức, ví dụ chia đều một tổng số.
4. **Công thức "Cần cấp":** demo cộng mọi nhóm lỗi (`supplyGroups`). Cần xác nhận nhóm nào được cấp đá, có tính hao hụt hay đá dự phòng không.
5. **Giới hạn số lỗi:** demo dùng `limitRule: "bomPerPiece"` (lỗi của một mã đá trên một chiếc không vượt BOM / 1 chiếc). Cần xác nhận hoặc tắt.
6. **Danh sách công đoạn cần cấp stone** và nguồn Mã Item cũ.
7. **Tổng trọng lượng trên màn MC** là tổng OUT hay tổng thành phẩm?
8. **Phân quyền MC:** tên quyền (`mcConfirm`, `mcConfirmAll`) và ai được cấp. Quyền `mcWeigh` cũ (loại cân "Cân MC" trong form Cân Bag) giữ nguyên.
9. **Sau khi xác nhận OUT bằng dữ liệu MC:** có cần cân đầu ra riêng khi bật `requireOutputScale` không? Demo coi dữ liệu MC thay cho cân đầu ra.
10. **Quy định đóng màn hình xác thực:** demo chặn đóng khi đang giao dịch; dòng chưa xác nhận vẫn chờ. Cần xác nhận có bắt buộc xử lý hết lô trước khi rời màn hình không.
11. **Phiếu đá và trạng thái Bag:** gửi phiếu không đổi trạng thái Bag và không tạo PENDING. Cần xác nhận có phải chặn OUT cho đến khi kho đá cấp không.
12. **Hủy / sửa phiếu đã gửi:** chưa có trong phạm vi.

## 6. Demo

Chế độ thử → **Nạp MC · 3 Bag Chờ OUT + dữ liệu cân**, **MC gửi dữ liệu nhầm công nhân**, **Xác nhận MC kế tiếp: 1 Bag bị MES từ chối**. BOM mẫu chỉ có cho Item `R_4819xx` / `R_4820xx` (trừ `R_482016-Y-W-18`); Bag QC demo không có BOM, dùng để kiểm thử trường hợp thiếu BOM.
