# Bag Detail & Execution V4 Minimal

Ngày triển khai: 10/12/2026. Bám ảnh UI V4 và brief refactor hiện tại; giữ stack HTML/CSS/JavaScript thuần. Tài liệu State Machine chính thức chưa được cung cấp thêm. Không nâng các quy tắc demo thành quy tắc Production.

## Layout và component

- Header 60px chỉ trên màn thực thi; danh sách / login giữ nguyên.
- Bag Page Header một hàng: back, mã Bag, badge trạng thái, Nhận Bag + số chưa IN thuộc phạm vi Worker.
- Chevron read-only theo cấu hình 4 hoặc 5 bước. `ready` là viền xanh, khác ON nền xanh đặc; PAUSE / PENDING màu cảnh báo. Không có trigger đổi trạng thái hoặc Previous / Next.
- Một surface 50/50; bên trái ảnh placeholder, sản phẩm / Item / MO, Thông tin Bag và hai metric. Bên phải thời gian thực thi, gia công / thực tế, Pause / Pending / tiêu chuẩn.
- Bốn quick actions: Cân, Đổi trả, Cấp NVL, Thêm. Thêm giữ Solder, phát sinh, máy, hướng dẫn và các tác vụ được cấu hình / cấp quyền. Chức năng Hướng dẫn không lặp với secondary action ở trạng thái ready.
- Shared Right Drawer 480px ở 1024px, cao toàn viewport, header/footer cố định, nội dung cuộn và animation 200ms. Dùng lại `#dialog` và form / keyboard có sẵn.
- Action Bar 1/3 + 2/3 luôn nhìn thấy. Portrait xếp dọc surface, quick actions 2 cột, Action Bar sticky.
- Token bổ sung chỉ scoped trong `.is-execution` và dialog ngữ cảnh execution. Không ghi đè DS toàn ứng dụng. Không dùng CSS scale / zoom.

Component tái sử dụng: `btn`, `icon`, `badge`, `field`, `choices`, `showDialog`, native dialog focus, transaction `commit`, Core, mock MES / scale / HID và Virtual Keyboard.

Component mới trong `src/execution-view.js`: execution page, product / metrics surface, controlled Chevron, timer format / view, contextual More và nội dung Bag Information. `showDrawer` trong app là cấu hình của Dialog hiện tại, không tạo Drawer Base riêng cho từng nghiệp vụ.

## Quick Receive — chỉ là Demo Behavior

> **Đã thay thế (10/12/2026):** IN không còn cân / kiểm đếm / checklist. Xem [SIMPLIFIED_IN](SIMPLIFIED_IN.md). Các mục về cân khi IN dưới đây chỉ còn giá trị lịch sử.


- NV001 được thêm permission `multiIn` trong mock profile. Workcenter demo bật `demoMultiIn`, giới hạn mặc định **10 Bag chưa OUT đã được nhận**. Giá trị này để tương thích fixture đã có; không phải giới hạn BA phê duyệt.
- Khi đã có Bag khác được tiếp nhận, cần cả permission `multiIn` và cấu hình bật Multi-IN. Giới hạn áp dụng lên số Bag đã IN nhưng chưa OUT, bao gồm ready / SETUP / ON / PAUSE / PENDING / OFF.
- Kiểm tra Worker / WC, Bag hợp lệ, state chờ IN, quyền, capacity, số kiểm đếm và cân đối chiếu.
- Công nhân xác nhận đã nhận Bag vật lý. Nếu cấu hình `operation.requireInScale`, bắt buộc TARE / đọc cân stable và kiểm tra kết nối qua adapter hiện có.
- Chỉ lưu IN sau Mock API thành công; retry không ghi trùng. Giữ `selectedId`, `state.currentId`, `runSince` và `runMs` của Bag đang thực thi. Không tự ON, pause hoặc mở Bag mới.
- HID / nhập mã trong Incoming Drawer mở bước đối chiếu; không tự ghi IN. Quét ngoài Drawer giữ validation tuần tự cũ.
- Multi-ON không được cấp hoặc nới. Core vẫn chặn bắt đầu Bag thứ hai khi đang có phiên khác.
- Cấu hình Multi-IN / capacity nằm trong Chế độ thử → Cấu hình Kiosk / WC mẫu; không là Admin Production.

## Thời gian và dữ liệu theo công đoạn

- `duration` dùng HH:MM:SS, phần giờ không modulo 24. Thực thi = SETUP + thời gian ON; gia công = thời gian ON; thực tế = thực thi + tổng thời gian chờ / tạm dừng.
- Thêm `pendingMs` để tách Pending khỏi Pause cho thao tác V4. Không thay đổi `pauseMs` tổng cũ đang phục vụ lịch sử / năng suất.
- Các khoảng chờ cũ chưa tách loại được giữ dưới `legacyWaitMs`, có nhãn “Chờ gộp trước V4” trong Drawer. Không suy đoán đó là Pause hay Pending.
- Timer tính từ timestamp và phần tích lũy; mở Drawer, nhận thêm, điều hướng và reload không reset.
- Precision / unit / tên operation / máy / fields / actions / standardMs lấy từ mock WC profile và `bag.operation` override. `fields` có thể đọc giá trị tại Bag, `operation.values` hoặc operation config. Không hardcode Flask hay xưởng vào layout.
- Chưa có standardMs hợp lệ thì hiển thị `—`, không cảnh báo quá chuẩn. Không có công thức hao hụt mới.

## Business Rules cần BA xác nhận

1. Ai có quyền Multi-IN, trạng thái nào được nhận thêm, số lượng Bag tối đa và phạm vi đếm.
2. Phân biệt Multi-IN với Multi-ON, phân công nhiều Worker / máy và policy đổi Bag đang thực thi.
3. Quy trình xác nhận Bag vật lý, IN cân bắt buộc, MC, nguồn nhập tay, dung sai, precision / unit từng WC.
4. Tách Pause / Pending / Setup, định nghĩa “thực thi” và “thực tế”, standard time chính thức, xử lý dữ liệu lịch sử.
5. Trạng thái tiếp theo sau OFF: prototype biểu thị OFF hoàn thành, OUT sẵn sàng và chờ công nhân xác nhận.
6. Khai báo đổi bể hiện gửi yêu cầu Sản phẩm lỗi qua nghiệp vụ phát sinh; không đổi trả kho hoặc tự tách / sửa Bag. Cần form / quyền / lifecycle chính thức.
7. Cân MC chỉ xuất hiện khi có `mcWeigh`; worker mẫu mặc định không có. Chưa tích hợp phê duyệt / xác thực MC server.
8. API nhận thêm nguyên tử, version / optimistic concurrency và idempotency phía MES; mock khóa giao dịch chỉ trong phiên hiện tại.

## Giới hạn

MES / auth / hardware / approvals vẫn là demo. Dữ liệu chính thức, ảnh sản phẩm và bản vẽ chưa có. Kiểm thử browser không thay thế kiểm thử touchscreen, găng tay, cân và scanner vật lý tại xưởng. Source keyboard và các Device Adapter không bị thay đổi.
