# Nguồn và quy tắc

Nguồn đọc: `Downloads/SEVAGO_MES_Worker_Execution_Requirements.md`, `Downloads/SEVAGO_Worker_Demo.html`, PRD trong hội thoại, ảnh annotate mới nhất và brief triển khai 28 mục. Không có bản State Machine chính thức riêng trong nguồn cung cấp.

## Đã xác nhận trong yêu cầu mới

- Home là danh sách Bag dạng bảng; không Sidebar, dashboard riêng, card grid hay master-detail.
- Một Bag mở trang thực thi riêng. Bag OUT chỉ xem.
- Scan mở đúng ngữ cảnh sau validation; không tự IN / ON / OFF / OUT.
- Công nhân làm tuần tự từng Bag. Mở Bag khác không cấp quyền thực thi đồng thời.
- Tác vụ phụ giữ Bag, Worker, Seat, MO, Item và WC.
- Input mặc định từ OUT trước, công nhân kiểm đếm lại; cân không tự OUT.
- Đổi trả, cấp NVL / Solder, phát sinh có form và yêu cầu riêng.
- Không cấp quyền trực tiếp tách Bag, điều chuyển hoặc xử lý hàng hồi.
- Không báo thành công khi chưa lưu; mất kết nối phải chặn giao dịch chưa được xác nhận.

## Quy tắc demo kế thừa / cấu hình, cần BA xác nhận

| Quy tắc prototype | Tình trạng |
|---|---|
| Chờ IN → ready (đã IN) → SETUP tùy cấu hình → ON → OFF → OUT | Mô hình demo, không thay thế State Machine MES |
| ON → PAUSE → ON; yêu cầu chặn → PENDING | Mô hình demo |
| Xử lý PENDING từ ON đưa về PAUSE, công nhân chủ động tiếp tục | Chống tự ON, cần BA xác nhận |
| IN phải khớp số lượng / trọng lượng bàn giao mẫu; lệch gửi yêu cầu | Kế thừa mẫu, không tự suy ra dung sai thật |
| OFF: đạt + lỗi = số lượng nhận; lỗi cần ghi chú | Kế thừa demo, cần BA xác nhận quy tắc sản lượng |
| Bắt buộc cân đầu ra sau OFF ở cấu hình mặc định | Có thể tắt trong cấu hình thử; từng WC cần xác nhận |
| Sequential guard chặn bắt đầu / ghi nhận nghiệp vụ Bag khác khi có ON, SETUP, PAUSE, PENDING hoặc OFF | Diễn giải thận trọng của hành vi tuần tự, cần BA chốt từng trạng thái |
| Cấm chuyển người / logout khi ON hoặc SETUP | Kế thừa demo / mở rộng cho SETUP; auto-lock vẫn giữ timer |
| Yêu cầu waiting → processing → accept (vật tư) → done; phản hồi rejected giữ Bag chặn | Mô phỏng lifecycle, không cấp quyền approve cho công nhân |
| Mẫu OUT chuyển tới B5 | Chưa có quy tắc chọn người / trạm nhận chính thức |
| Bộ dữ liệu NV001 có 30 Bag; Bag ON/PAUSE/PENDING/OFF/SETUP khác thuộc NV002–NV006 | Fixture kiểm thử, không phải lịch điều phối thực tế |

## Mâu thuẫn đã giải quyết theo yêu cầu mới

Tài liệu requirements cũ và HTML cũ có Home Dashboard, sidebar hoặc master-detail. Brief mới và ảnh mới yêu cầu Table First và trang execution riêng: prototype theo yêu cầu mới, giữ nghiệp vụ hỗ trợ trong Account Menu.

Công thức hao hụt trong demo cũ là công thức minh họa. Brief mới cấm tự đặt công thức / ngưỡng. Bản mới giữ cân dư / thu hồi và lịch sử nhưng chỉ hiển thị chênh lệch trực tiếp với IN, không gán đó là hao hụt hay chặn theo một định mức tự đặt. Cần BA cung cấp công thức chính thức trước tích hợp.

## Danh sách cần BA / thiết bị xác nhận

1. State Machine và action permissions chính thức từng WC, SETUP, PLUG IN, PAUSE, PENDING; transitions và lý do.
2. Phạm vi Worker / Seat / máy, số Bag đồng thời và số người / máy / WC; quyền xem / thực hiện.
3. Thứ tự điều phối server, ưu tiên Bag và phạm vi ca / ngày / Bag tồn.
4. Field bắt buộc từng xưởng, Wax không cân từng công đoạn, đơn vị / precision / dung sai, TARE/ZERO/MC.
5. Định mức hao hụt, vật tư bổ sung / thu hồi / bụi / vụn và journal; không được suy ra từ chênh lệch thô.
6. Sản lượng đạt / NG, luồng QC, hàng hồi, tách Bag, điều chuyển tạm và bộ phận duyệt.
7. Return / finding / đá / Solder: catalog, limit, purity, color, unit conversion và nhận vật tư thay thế.
8. OFF / OUT điều kiện, chọn trạm / người nhận, lỗi sau bàn giao và quyền sửa giao dịch.
9. API / barcode schema / scanner terminator / cân protocol / machine state / printer.
10. Auth, phân quyền, auto-lock, switch worker, kiosk OS và session recovery thật.
11. Chính sách offline, đồng bộ và xử lý xung đột / idempotency server.
12. Màn hình touch thực tế, găng tay, ánh sáng, kích thước thiết bị và thử nghiệm tại xưởng.
13. Bậc nghề trên nút đổi người: tên trường trong hồ sơ nhân viên MES/HR (demo dùng `skillGrade` / `skillGradeMax`, thang 7 bậc) và thang bậc có giống nhau cho mọi công đoạn không. Thiếu dữ liệu thì app chỉ hiện tên, không tự điền.

Tất cả lựa chọn demo có thể rà trong `src/core.js`, `src/mock-data.js` và cấu hình Chế độ thử. Không dùng LocalStorage làm nguồn xác thực nghiệp vụ Production.

## Bổ sung V4 ngày 10/12/2026

Brief V4 cho phép thử Multi-IN độc lập với Multi-ON: chỉ bổ sung một ngoại lệ có kiểm quyền để nhận Bag trong Drawer. Các thao tác gia công Bag thứ hai vẫn bị sequential guard chặn. Mặc định demo NV001 có permission `multiIn`, cấu hình bật và limit 10; cần BA xác nhận trước khi dùng thật. Xem [EXECUTION_V4.md](EXECUTION_V4.md) cho mô hình thời gian, đổi bể, MC và các câu hỏi BA.
