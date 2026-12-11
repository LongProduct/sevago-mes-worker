# Bag List — dữ liệu tham chiếu MES / Wax setting

## Phạm vi và nguồn

Cập nhật nguồn dữ liệu dùng chung; không sửa CSS, layout, Header, Tabs, Table, Footer hay State Machine. Đây vẫn là Demo Data, chưa kết nối MES. Mã Bag / Work Center và các trường tham chiếu lấy từ dữ liệu người dùng cung cấp; worker, phiên đăng nhập, API và các tình huống giao dịch là mô phỏng.

Phiên Demo **mới** mặc định: Xưởng Wax - Resin → Sáp 1 → Wax setting (WC-0006; khóa Work Center `K6-1164031366-0002`), HUMAN_ONLY. Bộ B4, Stone check và máy vẫn giữ nguyên, chọn tại **Chế độ thử → Cấu hình Kiosk / WC mẫu**. Không đổi WC hoặc reset sản xuất của phiên đã lưu. Khởi tạo lại demo chỉ xảy ra khi người dùng chủ động chọn Đặt lại demo.

## Bộ mã chính xác

1. K6F-F1821736-01935
2. K6F-F1821736-01842
3. K6F-F1821736-01787
4. K6F-F1821736-01742
5. K6F-F1821736-01707
6. K6F-F1821736-01633
7. K6F-F1821736-01530
8. K6F-F1821736-01476
9. K6F-F1821736-01335
10. K6F-F1821736-01249
11. K6F-F1821736-01208

`id` là chuỗi mã gốc, cùng một giá trị trong list, Scanner / Smart Scan, Single / Batch IN, Quick Receive, Reject IN, thực thi, Drawer, yêu cầu, lịch sử và cân MC. Không parse sang số, không rút prefix, không tạo mã tương tự bộ tham chiếu.

| Dữ liệu | Nguồn / xử lý |
| --- | --- |
| Item | K6-ITEM |
| Bag Type | HTJ_ORDER |
| Công đoạn / chuẩn | Wax setting / WC-0006, lấy qua Work Center master |
| Xưởng / Line / chế độ | Xưởng Wax - Resin / Sáp 1 / Chỉ người, lấy qua Work Center master |
| Trạng thái MES gốc | `originalMesStatus: Đã điều phối`, không ghi đè sau giao dịch Demo |
| Ưu tiên / nhóm Bag | `null` khi không có dữ liệu; không tạo ngẫu nhiên |
| Tên sản phẩm / MO / hàm lượng / màu / ảnh / máy | Không có nguồn cho bộ Wax này: không tự tạo |
| Số lượng / trọng lượng | Giữ số liệu đã có từ ảnh chi tiết trước của **01935**: 1 chiếc, 1.0000 lượng. Mười Bag còn lại chưa có nguồn: `null`, UI “—” |
| Thời điểm phân công | Chưa được cung cấp: `null`; không gán giờ giả |

Hai dòng của ô đầu: mã Bag đầy đủ / `Wax setting · K6-ITEM`. Không tăng chiều cao dòng. Header chỉ hiển thị mã WC chuẩn thay vì khóa WC dài; cấu trúc component giữ nguyên.

Tổng trong Smart Scan / Batch IN không coi dữ liệu thiếu là 0. Nếu thiếu một số lượng / trọng lượng, tổng tương ứng hiện “—”, không hiển thị một tổng thiếu nhưng trông như đã đầy đủ. Không tự bổ sung số lượng để vượt qua kiểm tra OFF hoặc cân; chờ dữ liệu MES / bàn giao thực tế.

## Mapping hiển thị

| MES | State nội bộ hiện có | Tab |
| --- | --- | --- |
| Đã điều phối | in (chờ IN) | Chờ nhận |
| Chờ ON | ready | Chờ làm |
| Đang ON | on | Đang xử lý |
| Chờ OUT | off | Chờ bàn giao |
| Đã OUT | out | Đã bàn giao |

SETUP, PAUSE, PENDING / QC giữ phân nhóm hiện tại. Trạng thái gốc và trạng thái thực thi tách biệt: reload không áp lại Đã điều phối lên Bag đã IN/ON/OFF/OUT.

## Dữ liệu synthetic và migration

- `dataOrigin` / `dataLabel` tách `mes-reference` / `MES Reference · Demo Data` khỏi `synthetic` / `Synthetic Demo Data`.
- Bag bổ sung do QC hoặc ca 20 Bag khi đang chọn Wax dùng prefix **SYNTHETIC-WAX-**; không tạo thêm mã K6F giả hoặc mã số trông như dữ liệu MES. Nhãn synthetic có ở dòng phụ và phần Thông tin Bag.
- Dữ liệu numeric B4 / các WC khác vẫn giữ để kiểm thử, được đánh dấu synthetic.
- Migration `bagDataVersion: 1` sửa metadata tham chiếu, bỏ số lượng / cân giả của các Bag Wax **chưa IN** từ fixture cũ. Không thay mã đã lưu, state, received quantity, cân đã nhận, request ID, current/active context, clock, PAUSE hay lịch sử giao dịch.
- Phiên numeric synthetic cũ đã lưu được giữ nguyên mã để bảo toàn danh tính / liên kết; không phải thành viên bộ 11 mã tham chiếu. Không đổi mã một Bag đang sản xuất.
- MC mock lấy đơn vị / precision từ cấu hình công đoạn (Lượng, [WEIGHT_UNIT](WEIGHT_UNIT.md)); không cố định gram. Dữ liệu thiếu không trở thành cân 0. Dữ liệu MC mô phỏng không đồng nghĩa giao dịch OUT thành công.

## Kiểm thử

- `node tests/mes-data-core.mjs`: exact identifiers, metadata/null, status mapping, shared scan/IN references, null-safe totals, MC units, migration idempotent và bảo toàn phiên đang sản xuất.
- `node tests/mes-data.mjs`; `BROWSER=firefox node tests/mes-data.mjs`: default Wax, toàn mã hiển thị đủ tại 1024×600, hai dòng/chiều cao cũ, 6 counters, Search/HID/Smart Batch Scan, Single/Batch/Quick IN, Reject IN liên kết đúng Bag, PAUSE/RESUME/reload timer, OFF/OUT có MC, bàn phím mã chữ/số/dấu gạch ngang, đổi WC B4 + worker session và không mất dữ liệu Wax.
- Regression: Core, nhận/PAUSE, Work Center, list, Batch IN / OFF, MC, đăng nhập hai lớp / đổi công nhân và portable.

## Dữ liệu cần bổ sung từ MES

Priority và nhóm của từng Bag; số lượng/cân/đơn vị của 10 Bag chưa có chi tiết; thời điểm điều phối; phân công worker thực tế; các chính sách Multi-IN/ON, SETUP và cân theo Work Center vẫn theo tài liệu cấu hình, không suy ra quy tắc riêng cho toàn app từ Wax setting.

### Kết quả kiểm tra tại bản cập nhật

Đã qua bộ mới trên Chromium và Firefox, gồm kiểm thử trực tiếp file HTML độc lập. Các bộ Core, Receiving/Pause, Work Center (Chromium/Firefox), List Compact, Batch IN/OFF, Business V6/MC, hai lớp đăng nhập/đổi công nhân và Auth Keyboard đã qua trong phiên kiểm tra. Bản portable chạy offline với font nhúng, persistence và không có request mạng ngoài. Không có lỗi Console hoặc tràn trang trong bộ dữ liệu mới tại 1024 × 600. CI đã được bổ sung hai bộ MES data; kết quả này là kiểm thử local, chưa phải một CI run mới trên GitHub.
