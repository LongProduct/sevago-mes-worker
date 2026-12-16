# Compact Worker Task List · 16/12/2026

> Cập nhật mới nhất: đã bỏ nút Chọn, Selection Mode, checkbox và thanh chọn thủ công khỏi Daily Bag List. Batch IN dùng quét liên tiếp; OFF thực hiện qua Bag Detail.

## Đã triển khai

Danh sách Bag dùng `ul/li` và Task Row, không còn table/thead/cột dữ liệu. Giữ nguyên Header, Status Tabs/counters, tìm kiếm/Scan, Yêu cầu và Footer. Nút Yêu cầu căn sát bên phải; không có nút thay thế Chọn.

- Row 72px, gap 4px, padding 8px 12px, bo 8px, nền trắng, border nhẹ.
- Mã Bag 20px semibold, công đoạn/số lượng 16px; trạng thái 16px medium, Timer 20px semibold. Large Text giữ cỡ chữ phụ lớn hơn theo tùy chọn đã lưu.
- Ba vùng: mã/công đoạn/số lượng/ưu tiên; trạng thái/thời gian; vùng hành động 48px với icon 24px và chữ 16px.
- Không hiển thị mã Item, Synthetic Demo Data, dữ liệu kỹ thuật hay thông tin rỗng trên từng dòng. Dữ liệu gốc vẫn nguyên vẹn và có thể xem tại Bag Detail/Thông tin Bag. Demo vẫn được nhận diện qua Footer hiện có.
- Không có số lượng thì bỏ phần số lượng; không tự tạo giá trị thay cho dữ liệu MES thiếu.
- ON hiển thị timer chạy HH:MM:SS; PAUSE/PENDING có thời gian gia công đã ghi nhận nếu có; SETUP có timer chuẩn bị. OFF/OUT chỉ hiển thị mốc thời gian thật nếu có dữ liệu.
- Vùng danh sách cuộn riêng; tại 1024 × 600 hiển thị 5 Bag đầy đủ và một phần dòng kế tiếp. Header không tăng chiều cao. Không có cuộn ngang ở 4 viewport landscape được kiểm tra.

## Interaction và nghiệp vụ

| Trạng thái | Hành động hiển thị |
| --- | --- |
| Chờ nhận / Chờ làm | Quét Bag |
| SETUP / ON / PAUSE / PENDING / OFF | Mở Bag |
| OUT | Xem Bag |

Toàn bộ phần nội dung Task Row là một button native. Vùng hành động bên phải là thành phần của cùng button, không có button lồng nhau. Enter/Space hoạt động theo hành vi native. Danh sách không có checkbox hoặc Selection Mode.

Task Row tiếp tục gọi `open-bag → openOrScan()` hiện có. Điều kiện `Sevago.Scan.requires` quyết định mở Scan Modal hay mở Bag đã được xác thực trong phiên. PENDING chưa IN vẫn giữ guard quét hiện có dù label hành động là “Mở Bag”. Không tự IN/ON/OFF/OUT khi chạm dòng.

Batch IN dùng quét liên tiếp các Bag vật lý qua Scanner hiện có rồi xác nhận chung. Không có lựa chọn thủ công để bỏ qua xác thực. Các validation, quyền Multi-IN, chống gửi trùng và trạng thái sau IN vẫn do logic hiện tại quyết định.

Quick OFF trước đây là shortcut mở `openOff()` cho Bag ON đầu tiên được chọn, không phải một quy trình OFF độc lập. Bỏ entry Selection Mode trên danh sách; công nhân mở Bag ON → **Kết thúc · OFF** trên Bag Detail. Form lý do, tự kiểm, OFF từng phần/toàn phần và validation không thay đổi. Không bổ sung nút thay thế trên List.

## Files

- `src/task-list.js`: renderer của danh sách, mapping nhãn/contextual action và thời gian hiển thị; không ghi dữ liệu.
- `task-list.css`: style chỉ áp dụng Task List, không tác động Bag Detail/Dialog.
- `app.js`: nối renderer vào List; tái sử dụng vùng cuộn, handler mở/quét, selection và timer hiện có.
- `index.html`: nạp module/CSS mới và cập nhật cache hashes.
- `tests/helpers.mjs`: hỗ trợ mở cả row cũ và Task Row cho các suite hiện có.
- `tests/task-list.mjs`, `tests/task-list-business.mjs`: kiểm thử giao diện, quyền quét, điều hướng, state/timer và giao dịch hàng loạt.
- Portable 1.10: đóng gói cùng source/ảnh/font local, 17 modules.

## Before / After · 1024 × 600, Zoom 100%

- [Before](screenshots/task-list/before-1024x600.png)
- [After Chromium](screenshots/task-list/after-chromium-1024x600.png)
- [After Firefox](screenshots/task-list/after-firefox-1024x600.png)
- [Nhiều trạng thái — Chromium](screenshots/task-list/after-states-chromium-1024x600.png)
- [Nhiều trạng thái — Firefox](screenshots/task-list/after-states-firefox-1024x600.png)

Ảnh mặc định dùng bộ Wax có mã MES chính xác, không thêm số lượng thiếu. Ảnh nhiều trạng thái dùng test fixture trong browser context riêng; không thay Mock Data hay dữ liệu phiên của người dùng.

## Kết quả kiểm thử

- PASS Chromium + Firefox local: 72px row, 48px action, 5 dòng đầy đủ, không table/header cột, mapping Quét/Mở/Xem, click dòng không chuyển trạng thái, guard scan, timer chạy, OUT chỉ xem, tìm kiếm, giữ scroll, không có Selection Mode.
- PASS Chromium + Firefox: mở Bag ON → OFF tại Detail → lý do → tự kiểm đầy đủ → OFF; quét liên tiếp hai Bag vật lý → Batch IN → Chờ làm, không tự ON.
- PASS regression receiving/pause trên Chromium: API lỗi/retry/offline/duplicate, Quick Receive, PAUSE-first, business forms, RESUME, OFF và OUT.
- PASS so sánh DOM trước/sau: Global Header, Footer, Status Tabs, Requests và nút bật Selection không đổi.
- PASS 1024 × 600, 1280 × 720, 1366 × 768, 1920 × 1080, Standard/Large: không cuộn document ngang.
- PASS Portable offline: 17 modules, đăng nhập hai lớp, ON → PAUSE, khôi phục phiên, không request mạng ngoài.

### Suite lịch sử / vấn đề có sẵn ngoài phạm vi

`list-batch-off.mjs` còn là suite lịch sử cho Selection Mode đã được bỏ. Acceptance mới dùng `task-list.mjs` và `task-list-business.mjs`; không báo suite Selection Mode cũ là PASS.

Suite `list-batch-off.mjs` mở rộng gặp assertion vị trí header OFF sau khi sang checklist: y từ 0 thành -7px. Đã tái hiện **đúng cùng sai lệch trên snapshot trước Task List**, ở cả Chromium và Firefox cho bản hiện tại. Không sửa CSS/HTML Popup trong task này theo yêu cầu giữ nguyên Popup. Các assertion nghiệp vụ trước đó của Batch IN đã chạy qua; bộ `task-list-business.mjs` kiểm tra riêng và hoàn thành Quick OFF/Batch IN. Không báo toàn bộ suite legacy này là PASS.

Chưa chạy lại Linux CI cho Task List; kết quả Linux của Worker-first 1.9 là cho phiên bản trước, không dùng để tuyên bố Task List 1.10 đã qua Linux.


## Bỏ Selection Mode · kết quả kiểm tra mới nhất

- PASS Chromium + Firefox tại 1024 × 600: không còn `.select-mode-button`, `.task-select` hoặc `.selection-bar`; không có handler kích hoạt Selection Mode trong app.
- PASS: Requests có cạnh phải bằng cạnh phải toolbar; chiều rộng nhóm tools bằng chính chiều rộng Requests, không giữ chỗ nút cũ.
- PASS: Global Header/Footer giữ nguyên DOM và geometry; mã Bag vẫn 20px, row 72px và typography không thay đổi.
- PASS: OFF qua Detail yêu cầu lý do + checklist rồi mới chuyển OFF; Batch IN từ hai mã được quét vật lý chuyển sang Chờ làm, không tự ON.
- [Ảnh sau khi bỏ Chọn · 1024 × 600](screenshots/task-list/no-select-1024x600.png).
