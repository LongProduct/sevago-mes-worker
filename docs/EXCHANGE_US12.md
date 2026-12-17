# US-12 · Khai báo đổi trả Đá / Finding

Ngày triển khai: 16/12/2026. Nguồn: `SEVAGO_US12_Implementation.md`, US-12.1 (VER2), US-12.2, US-12.3. Thay form "Khai báo đổi bể đá" của V6. Kho, KHSX, MC và IOOO đều là **mô phỏng trong trình duyệt**, chưa có API thật.

## Cập nhật Stone US-12.2 · 17/12/2026

Xem [báo cáo cập nhật và kiểm thử](STONE_DECLARATION_UPDATE.md). Phần mô tả dưới đây là lịch sử bản 16/12; riêng Đá đã thay đổi:

- Entry Stone Check trực tiếp dưới Timer; PAUSE được lưu trước khi mở form.
- Form Đá fullscreen, header Bag/MO/công đoạn/số sản phẩm; mặc định các sản phẩm thu gọn. Có tăng/giảm và Numeric Keypad; số đếm ban đầu bằng 0.
- Không có Phân bổ nhanh hoặc Sao chép hàng loạt trong form Đá. Logic cũ còn giữ trong source để tương thích, không cung cấp entry cho công nhân.
- Sau gửi Đá, trở về Bag; tóm tắt SER cập nhật tự động, mở lại phiếu chỉ đọc.
- Nháp mới tách theo Worker/Bag/MO/loại. Nháp cũ không có MO được giữ trong storage, không tự ghép vào một MO khi không xác định được nguồn.
- SAPP-2MM của MO-123 dùng BOM **4 viên/chiếc**; các MO khác giữ dữ liệu cũ.
- Không gọi adapter phân bổ hoặc gửi phiếu giả trong Production Mode khi chưa có API thật.

## Luồng (lịch sử 16/12)

ON → Tác vụ khác → **Khai báo đổi trả** → chọn Đá / Finding → hệ thống PAUSE → form theo sản phẩm → Gửi phiếu → phân bổ tự động → đủ: *Chờ cấp*; thiếu: *Thiếu nguyên liệu* kèm phiếu báo thiếu.

- Mở Drawer hoặc chọn loại chưa có quyền không đổi trạng thái Bag. PAUSE chỉ chạy khi chọn loại được phép; form chỉ mở khi PAUSE thành công. PAUSE lỗi thì Bag giữ ON.
- Đóng form giữ PAUSE và giữ nháp. Gửi phiếu không tự ON.
- Nháp tách theo công nhân + Bag + loại phiếu. Gửi lỗi giữ nháp. Sau khi gửi, phiếu chỉ đọc.

## Quyền

| Chức năng | Ai |
|---|---|
| Khai báo Đá | Tổ trưởng; công nhân tại Stone check, Repair (BR-01) |
| Khai báo Finding | Chỉ Tổ trưởng. Công nhân thấy hướng dẫn báo Tổ trưởng |
| Quản lý đổi trả | Tổ trưởng (nút "Đổi trả" trên danh sách Bag) |
| Hủy phiếu | Tổ trưởng: phiếu tự tạo; MC / QLSX: phiếu trong phạm vi |
| Yêu cầu của tôi | Công nhân xem SER / CER của mình, không có quyền quản lý |

Kiểm tra quyền trong bản này chạy ở frontend. Production phải kiểm tra lại ở backend.

## Form

Số nhóm sản phẩm cố định bằng số lượng **MO**, không phải số lượng Bag. Mã trùng, vượt BOM, thiếu stamp (Đá chủ) hoặc thiếu chiều dài (nhóm Dây) đều chặn gửi. Số cần đổi lớn hơn bể + rớt chỉ cảnh báo. Trọng lượng đá hiển thị theo đơn vị nguồn, không quy đổi.

**Sao chép sang sản phẩm khác** (thay "Phân bổ nhanh" của V6; US-12.2 chưa mô tả): chỉ cho Đá gắn tay, khi dòng nguồn hợp lệ và MO có từ 2 sản phẩm. Sao chép cả bể, rớt, lung lay và cần đổi. Sản phẩm đã có mã được giữ nguyên. "Hoàn tác" chỉ bỏ các dòng chưa sửa, dùng được đến khi đóng form.

## Vòng đời phiếu

| Trạng thái | Chuyển khi |
|---|---|
| Chờ xử lý | Vừa gửi; Kho chưa phản hồi. Tự gọi lại, không tạo phiếu mới |
| Chờ cấp | Phân bổ đủ mọi mã |
| Thiếu nguyên liệu | Thiếu ít nhất 1 mã; mỗi mã thiếu có 1 phiếu báo thiếu `RWK-…` |
| Đang sản xuất | KHSX tạo Rework Order |
| Hoàn thành | MC chuyển đủ vật tư thực tế |
| Đã hủy | Hủy từ 3 trạng thái đầu, bắt buộc lý do; trả phần đã phân bổ, hủy phiếu thiếu chưa rework |

Trạng thái phiếu và trạng thái Bag độc lập với nhau.

## File

| File | Vai trò |
|---|---|
| `src/exchange-data.js` | Dữ liệu demo và cấu hình (`stoneOperations`, `stoneRule`, `states`, `teamStates`, `retry`, `cancelReasons`, `pageSize`, `days`) |
| `src/exchange.js` | Quyền, nháp, kiểm tra, tổng hợp, bộ lọc |
| `src/exchange-service.js` | Mock IOOO / Kho / KHSX / MC. Thay file này khi có API |
| `src/exchange-view.js`, `exchange.css` | Form, chi tiết, trang quản lý |
| `tests/exchange.mjs` | Kiểm thử nghiệp vụ |
| `tests/exchange-ux.mjs` | Kịch bản demo, đo UI và chụp ảnh |

## Hướng dẫn demo

Ở màn đăng nhập, chạm trạm rồi chạm tên nhân viên ở bảng bên trái. Hoặc nhập tài khoản trạm, mật khẩu `123456`.

| Vai trò | Trạm · tài khoản | Mã nhân viên | Bag |
|---|---|---|---|
| Công nhân · Đá | Stone check · `stone.demo` | `02468` | `US12-DEMO-01`, `02` (MO 5), `05` (MO 1), `06` (MO 20) |
| Tổ trưởng · Finding, quản lý | Gia công · `giacong.demo` | `01001` | `US12-DEMO-03`, `04` (MO 5), `07` (MO 1), `08` (MO 20) |
| Công nhân không có quyền | Gia công · `giacong.demo` | `06312` | Bag bất kỳ: không có "Khai báo đổi trả" |

Bước chung cho mọi kịch bản:

1. Chế độ thử (chân trang) → **Đổi trả Đá / Finding (Kho, KHSX, MC)** → mục **Mở Bag demo ở trạng thái ON** → chọn Bag. Bag mở ở ON, Timer chạy. Các Bag đang làm khác của công nhân được giải phóng.
2. Bấm `•••` → **Khai báo đổi trả**. Tổ trưởng chọn thêm Đá hoặc Finding.
3. Bag tự chuyển PAUSE, form mở. Mở sản phẩm, **Thêm mã**, nhập số, **Gửi phiếu**.

| Kịch bản | Bag | Thao tác | Kết quả |
|---|---|---|---|
| MO 1 sản phẩm, thiếu toàn bộ | 05 | #1: `CZ-WH-1.5MM`, rớt 3 | Phân bổ 0, thiếu 3 |
| MO 5, thiếu một phần | 01 | `RUBY-3MM`: #1 = 2, #3 = 1, #5 = 2 | Cần 5, phân bổ 4, thiếu 1 |
| Nhiều mã trên một sản phẩm | 01 | #1: thêm `RUBY-3MM`, `SAPP-2MM`, `EMER-4MM` (chọn Stamp) | 3 dòng trong một nhóm |
| Vượt BOM | 01 | `RUBY-3MM`, rớt 3 | Báo đỏ, không gửi được |
| MO 20, phân bổ đủ | 06 | #20: `SAPP-2MM`, rớt 4 | Chờ cấp |
| Sao chép nhanh | 06 | #1: `SAPP-2MM`, rớt 2 → **Sao chép sang sản phẩm khác** → **Chọn tất cả** → **Áp dụng** | 20 sản phẩm, tổng 40 viên |
| Gửi phiếu lỗi | bất kỳ | Bảng mô phỏng → **Lỗi khi gửi phiếu (1 lần)**, rồi khai báo và gửi | Báo lỗi, dữ liệu còn nguyên. Gửi lại thì thành công |
| Kho không phản hồi | bất kỳ | Bảng mô phỏng → **Không phản hồi**, rồi gửi phiếu | Cảnh báo sau khoảng 5 giây. Chọn **Bình thường** để tự phân bổ tiếp |
| Finding nhóm Dây | 03 | `BALL-WH-2MM`, số lượng 1, chọn chiều dài | Thiếu chiều dài thì không gửi được |
| Finding thiếu toàn bộ | 07 | `BACK-05`, số lượng 1 | Thiếu 1 |
| Phiếu đã gửi, chỉ xem | — | Danh sách Bag → **Yêu cầu** → chọn phiếu | Không có ô nhập |
| Quản lý, hủy phiếu | — | `01001` → nút **Đổi trả** | Chỉ hủy được phiếu tự tạo |
| Vòng đời | — | Bảng mô phỏng → chọn phiếu thiếu → Tạo Rework → Bổ sung đủ → MC chuyển | Đang sản xuất → Chờ cấp → Hoàn thành |

RUBY-3MM và DCP-08 chỉ còn 4 cho tất cả phiếu. Trước khi thử lại, chọn **Tồn mẫu** trong bảng mô phỏng.

## Rà soát UI/UX 16/12/2026

Ảnh: [screenshots/us12](screenshots/us12) (35 màn, vài màn có thêm cỡ chữ lớn). `tests/exchange-ux.mjs` chạy các kịch bản trên và đo từng màn ở cả hai cỡ chữ. Đã sửa:

- Footer nói rõ vì sao chưa gửi được hoặc sắp gửi gì.
- Tên sản phẩm luôn hiển thị khi cuộn trong nhóm.
- Dòng vừa thêm chỉ nhắc nhập, không báo đỏ ngay.
- Bàn phím chữ không còn làm co form hay che kết quả tìm mã.
- Chi tiết phiếu chỉ mở sản phẩm có khai báo; sản phẩm còn lại gom một dòng.
- Công nhân không thấy tên module và thời điểm gọi hệ thống. Tổ trưởng vẫn xem đủ lịch sử.
- "Đã cấp đủ" đổi thành "Phân bổ đủ" để không lẫn với "Chờ cấp".

Ngày ở bộ lọc hiển thị theo ngôn ngữ của trình duyệt (có thể là MM/DD). Ngày trong bảng luôn là DD/MM/YYYY.

## Đang mô phỏng, chưa nối API

BOM, MO, Stamp, tồn kho, phân bổ, phiếu báo thiếu (Kafka), Rework Order, MC chuyển trọng lượng, số phiếu SER / CER / RWK / RO, vai trò Tổ trưởng, gọi lại khi lỗi. Dữ liệu nằm trong Local Storage của trình duyệt.

## Cần BA xác nhận

1. Công đoạn công nhân được khai báo Đá: BR-01 (Stone check, Repair) hay AC-11 (thêm Wax Set, Setting)? Demo theo BR-01.
2. Số nhóm Finding: cố định theo MO (BR / AC) hay cho thêm / bớt (mục 4.1)? Demo cố định.
3. Chiều dài Dây: chọn từ danh mục hay nhập số? Demo chọn từ danh mục.
4. Phân bổ đủ: gọi "Đã cấp" (12.1 / 12.2) hay "Chờ cấp" (12.3)? Demo tách kết quả phân bổ và trạng thái cấp.
5. Có được hủy phiếu "Chờ xử lý"? BR-01 cho phép, bảng 6.1 không nhắc. Demo cho phép.
6. Thời điểm PAUSE và việc giữ PAUSE khi hủy form.
7. Đá chỉ lung lay, không bể / rớt: khai báo thế nào khi số cần đổi tối thiểu là 1?
8. Một mã Đá chủ có nhiều stamp: giới hạn BOM cộng thế nào? Demo chặn theo tổng của mã trên mỗi chiếc.
9. Thiếu một phần: chiếc nào được cấp trước, có tách Bag không? Demo không tự chỉ định.
10. Contract API, SLA, số lần và khoảng cách gọi lại. Demo: 3 lần nhanh, sau đó gọi lại định kỳ.
11. Phạm vi Tổ trưởng / MC / QLSX, và Tổ trưởng có được khai báo khi Bag của công nhân đang ON không?
12. Phân bổ, rework và hủy xảy ra đồng thời phải được khóa ở backend.
13. Bổ sung "Sao chép sang sản phẩm khác" vào US-12.2? Có áp dụng cho Đá chủ và Finding không? Demo chỉ cho Đá gắn tay.
