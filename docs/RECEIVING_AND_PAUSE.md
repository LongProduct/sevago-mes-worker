# Tiếp nhận Bag & nghiệp vụ trong PAUSE

Triển khai trực tiếp trên code hiện có, giữ khung execution, Chevron, danh sách dạng bảng và Virtual Keyboard. Không thêm Sidebar, Work Queue hoặc màn Dashboard.

## Assigned / IN / ON

- QC phân công chỉ tạo Bag chờ nhận. `assignedAt` / `assignedBy` là thông tin phân công; chưa có `receivedAt`, `startedAt` hoặc `runSince`.
- Vì tương thích dữ liệu demo cũ, `state: "in"` **có nghĩa chờ IN**, không phải đã ghi nhận IN. Nhãn UI là “Đã phân công · Chờ nhận”. Giao dịch IN thành công chuyển sang `ready` (“Đã nhận · Chờ làm”).
- ON chỉ bắt đầu khi công nhân chủ động thực hiện action ON sau IN / SETUP nếu có. Tiếp nhận không tạo phiên sản xuất.
- Sáu tab được phân nhóm bởi `Core.bagGroup`: Tất cả, Chờ nhận, Chờ làm, Đang xử lý, Chờ bàn giao, Đã bàn giao. PENDING do từ chối nhận **trước IN** vẫn thuộc Chờ nhận, không chiếm phiên thực thi.

## Quick Receive

> **Đã thay thế (10/12/2026):** IN không còn cân / kiểm đếm / checklist. Xem [SIMPLIFIED_IN](SIMPLIFIED_IN.md). Các mục về cân khi IN dưới đây chỉ còn giá trị lịch sử.


1. Header “Nhận Bag” đếm Bag chưa IN thuộc Worker / WC.
2. Shared Right Drawer liệt kê mã Bag / Item / WC / số lượng / trọng lượng bàn giao / thời gian phân công.
3. Scan hoặc chạm “Kiểm tra & Nhận” mở form đối chiếu. Scan chỉ nhận diện Bag, không ghi IN hoặc đổi trang thực thi. Khi đang kiểm tra Bag B, scan Bag C báo rõ và giữ nguyên draft B.
4. Xác nhận mã Bag vật lý bằng Barcode hoặc nút đối chiếu trực quan; xác nhận đã nhận vật lý và đã kiểm tra nguyên liệu nếu cấu hình yêu cầu.
5. Kiểm đếm và đọc cân qua adapter hiện có. Nhập tay chỉ khi có quyền `manualWeight`, chính sách cho phép và có lý do. Không tái sử dụng stable flag cũ khi mở lại form cân.
6. Hiển thị số bàn giao / số thực nhận / chênh lệch / kết quả. Nút IN chỉ bật khi đủ điều kiện và MES online. Guard kiểm tra lại khi submit; không tin trạng thái enable của UI.
7. Sau khi lưu thành công, có lựa chọn nhận Bag khác hoặc đóng. Giữ nguyên `selectedId`, `state.currentId`, `activeExecutionBagId`, timestamp và thời gian tích lũy của Bag đang sản xuất.

Các context được tách: `state.activeExecutionBagId` là phiên thực thi; `receivingBagId`, `receivingFormState`, `receivingDrafts` là UI tiếp nhận. `Receiving.incoming` được tính từ state theo phạm vi Worker. Không dùng receiving ID làm execution ID.

## Quy tắc cân — cấu hình, không tự suy ra tiêu chuẩn vàng

- Đơn vị / precision từ operation hiện tại.
- `operation.receiving` và `bag.receivingPolicy` cung cấp kiểm tra số lượng, yêu cầu cân / nguyên liệu, quyền nhập tay và chính sách đối soát.
- Demo B4 giữ chính sách đối chiếu tuyệt đối **dung sai 0** của luồng cũ trong mock config. Đây không phải dung sai ngành vàng được BA chốt.
- Hỗ trợ `weightCheck: {mode: "absolute", tolerance: ...}` và `measurement-only` khi cấu hình cung cấp rõ. Thiếu / sai cấu hình sẽ chặn IN, không tự đặt ngưỡng.
- Không tự chuyển đổi đơn vị. Reading từ cân khác đơn vị MES sẽ bị chặn đến khi có cấu hình / adapter chuyển đổi chính thức.
- Khi số / cân lệch: dùng yêu cầu kiểm tra / từ chối IN đã có (`type: reject`, cùng lifecycle xử lý). Bag chưa IN; khi phản hồi hoàn tất, quay về chờ kiểm tra trước IN. Không tự nhận và không đổi Active Bag.

## QC event & bảo toàn draft

`MockQcAssignments` là feed mô phỏng, dùng listener để gửi phân công mới. App chỉ thêm assignment, cập nhật count / rows; không tự mở Drawer, không render lại form đang nhập. Nếu sự kiện đến khi transaction đang lưu, sự kiện được giữ ngoài snapshot, áp dụng sau thành công hoặc rollback, tránh mất phân công khi API lỗi.

Mô phỏng bằng nút “QC phân công thêm · Demo” ở Chế độ thử và Incoming Drawer. Không có API QC / WebSocket thật đã kết nối.

## Pause Action Center

- Khi ON, không có hàng Quick Actions. Sticky bar chỉ có Tạm dừng / OFF. Thông tin Bag và hướng dẫn hiện có được giữ.
- Tạm dừng → chọn lý do / nghiệp vụ → xác nhận PAUSE qua API → **chỉ sau thành công** mới mở form hiện có. Từ 16/12/2026, khi ON cũng mở được form trực tiếp từ Drawer "Tác vụ khác" mà không PAUSE, xem [EXECUTION_V6](EXECUTION_V6.md).
- Các tác vụ gồm cân kiểm tra, đổi trả, NVL, Solder, máy, phát sinh, kỹ thuật, nghỉ, lý do khác và tác vụ theo quyền / operation.
- Khi PAUSE: Thao tác khác / Tiếp tục sản xuất. Mở thêm nghiệp vụ không tạo PAUSE mới, không đổi `pauseSince`, không reset thời gian gia công.
- Form đóng khi chưa gửi vẫn giữ Bag ở PAUSE và lưu draft cho tác vụ. Mở lại phục hồi catalog, đơn vị, lượng, lý do và ghi chú. Reading cân phải được xác nhận lại.
- Hoàn tất form không tự RESUME. Request đang chặn / bị từ chối chưa xử lý sẽ chặn tiếp tục. Các request không chặn giữ chính sách cũ, không tự bổ sung một vòng phê duyệt.
- Phiên PAUSE giữ ID / mốc bắt đầu / tasks / request ID / draft / trạng thái. Các phiên cũ lưu trong `pauseSessions`; audit events và yêu cầu / cân vẫn giữ nguyên.
- Cân IN chỉ ở tiếp nhận. Cân OUT / đối soát chỉ sau OFF. PAUSE không cho ghi cân input/output; chỉ cân kiểm tra, dư, thu hồi hoặc MC nếu được cấp quyền.

## Demo để thử

Đăng nhập NV001 / 123456 → Chế độ thử:

- “Nạp ca QC · 6 chờ nhận / 2 chờ làm / 1 ON / 1 OUT”: fixture 10 Bag đúng phân bố yêu cầu. Đây là ca đã có lịch sử, không phải QC assignment tự ON.
- “QC phân công 10 Bag · Tất cả chưa IN”: 10 Bag đều chưa tiếp nhận vật lý.
- “QC phân công thêm · Demo”: chỉ tạo assignment mới.

## File và thành phần

- `src/receiving.js`: context draft, policy, validation và ghi nhận IN độc lập execution.
- `src/pause-actions.js`: catalog quyền / công đoạn, một pause session nhiều task, draft / request linkage, guard RESUME.
- `app.js`: nối shared Drawer / form, transaction success hook, QC feed, bảo toàn context và draft.
- `src/core.js`: phân loại status, active context và giới hạn nhận đúng Bag đã nhận thực tế.
- `src/mock-data.js`, `src/services.js`: fixture QC và event adapter mô phỏng; Scale / HID / Auth adapter cũ vẫn được sử dụng.
- `src/execution-view.js`, `execution.css`: action theo state và touch selection; giữ nguyên Chevron.
- `tests/receiving-pause-core.mjs`, `tests/receiving-pause.mjs`: nghiệp vụ A–F và ON → PAUSE → tác vụ → RESUME → OFF → OUT.

## Cần BA / MES xác nhận trước Production

Quyền và hạn mức Multi-IN; policy định lượng / cân / precision / unit / dung sai; schema phân công và quyền QC; mapping trạng thái từ chối nhận; tác vụ nào yêu cầu chờ phản hồi trước RESUME; loại cân trong PAUSE; audit / idempotency / version phía server. Demo vẫn dùng LocalStorage và Mock API, chưa có MES / cân vật lý thật. Dữ liệu ngày ca và các khoảng chờ cũ chưa tách loại giữ giới hạn đã ghi trong V4.

## Kiểm thử

`node tests/receiving-pause-core.mjs` và `node tests/receiving-pause.mjs`; Firefox dùng `BROWSER=firefox`. Các kịch bản bao gồm QC mới không IN, nhận đúng ba Bag, sai lượng / dung sai, API reject / offline, event QC trong lúc nhập / rollback, scanner theo context, draft decimal, PAUSE lưu lỗi không mở form, hủy / mở lại form, nhiều tác vụ cùng phiên, request chặn / retry / hoàn tất, explicit RESUME và OFF / cân OUT / OUT. Bộ danh sách 30/60/100 Bag vẫn được kiểm tra riêng.
