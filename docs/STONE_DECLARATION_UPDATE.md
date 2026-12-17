# Stone Exchange US-12.2 · Cập nhật 17/12/2026

## Nguồn và audit

Đã đối chiếu bản Markdown gốc cục bộ tại Downloads: **US-12.2 Khai báo đổi trả đá**, **US-12.3 Xem danh sách đổi trả đá/findings**, và **SEVAGO_US12_Implementation.md**, cùng yêu cầu mới ngày 17/12. Ảnh tham chiếu định hướng form; không đổi layout ngoài phạm vi.

Source hiện tại đã có quyền theo loại, BOM/Stamp, nháp, PAUSE, form chung Đá/Finding, tổng hợp, adapter phân bổ atomic trong một state JS, idempotency, retry tự động và vòng đời IOOO/Kho/KHSX/MC. Không viết lại service hoặc State Machine. “Phân bổ nhanh” đã được thay bằng sao chép ở bản cũ; lần này gỡ cả entry sao chép khỏi form Đá theo phạm vi chưa triển khai hàng loạt.

## Kết quả triển khai

- Nút Gem **Khai báo đổi trả đá** trong panel gia công, dưới Timer, 48px/outline brand. Metadata `executionQuickActions` quyết định vị trí; quyền US-12 vẫn được kiểm tra lại khi chạm. Không hardcode Workcenter hoặc nhân viên trong renderer/handler. Menu không lặp Đá, vẫn giữ Finding cho Tổ trưởng.
- Form Đá fullscreen duy nhất; header/footer cố định, chỉ body cuộn. Header kế thừa Bag, MO, công đoạn và số sản phẩm. Tự sinh nhóm theo số lượng MO, thu gọn mặc định; không thêm/xóa nhóm. Chỉ thêm/xóa dòng đá trong sản phẩm có phát sinh.
- BOM picker, ảnh, loại đá, định mức readonly, search/duplicate và Stamp theo MO được tái sử dụng. Stamp ẩn cho đá gắn tay.
- Bộ đếm Đá dùng +/- 44×48px, nhãn 16px, số 24px, mặc định 0. Chạm input mở Numeric Keypad chung; không resize fullscreen modal. Vẫn nhập được bằng bàn phím vật lý. Min/max và số nguyên được kiểm tra trước gửi; cần đổi tự tính từ bể/rớt trừ khi sửa tay. Lung lay không được tự cộng.
- Tổng hợp readonly realtime: số sản phẩm có khai báo, số mã, tổng viên, bảng theo mã. Công đoạn cần cấp dùng chung toàn phiếu và chỉ chọn từ cấu hình, không chọn kho hay nhập tồn.
- Một SER cho toàn phiếu; khóa nội dung sau gửi; worker/bag/MO/item/workspace snapshot lưu cùng phiếu. Nháp mới tách theo Worker/Bag/MO/loại; không sửa phiếu cũ. Nháp legacy còn nguyên, không tự ghép MO vì thiếu thông tin nguồn.
- Gửi Đá thành công trở về Bag, hiển thị SER/trạng thái/cần/phân bổ/thiếu và Xem chi tiết. Nhiều phiếu có nút Lịch sử, chỉ thấy phiếu thuộc phạm vi. Kết quả chưa có hiển thị rõ, không điền số 0 giả.
- Phân bổ vẫn tự chạy, không có nút công nhân phân bổ. Thiếu tạo một RWK/mã/phiếu với `originalTicketId`, không phân bổ ngầm theo từng chiếc. Retry giữ một SER. **Chờ cấp** là đã phân bổ đủ; **Hoàn thành** cần MC cấp thực tế. Không đổi Bag theo trạng thái phiếu.
- Hủy form giữ PAUSE và nháp. Không tự RESUME/OFF/OUT. Điều kiện tiếp tục giữ nguyên `Pause.assertResume`, không tự thêm hoặc bỏ yêu cầu Tổ trưởng/MC.
- Adapter giả lập và công cụ demo bị chặn trong Production Mode; chưa có API đổi trả thật. Demo/Portable vẫn dùng dữ liệu cục bộ, không gửi MES.

## File và component

| File | Thay đổi |
| --- | --- |
| `src/exchange-view.js` | Form Đá, counter, accordion summary, trạng thái SER tại Bag; giữ form Finding |
| `exchange.css` | Scoped `.ex-stone`, header hai dòng, counter touch, status nhỏ gọn |
| `src/exchange.js` | Nháp có MO, mặc định 0/thu gọn; giữ các validation BOM/Stamp |
| `src/exchange-data.js` | SAPP-2MM BOM4 riêng MO-123 |
| `src/exchange-service.js` | Snapshot context, liên kết RWK→SER; giữ allocation/retry/idempotency |
| `src/execution-view.js`, `src/business-actions.js`, `src/mock-data.js` | Quick Action theo metadata, hiển thị trạng thái request |
| `app.js` | Routing, tăng/giảm, return Bag, refresh allocation, chặn mock Production |
| `index.html` | Cache hash |
| `tests/stone-declaration.mjs`, `tests/exchange.mjs`, `tests/execution-quick.mjs` | Kịch bản và regression |

Tái sử dụng: shared Dialog/Drawer, nút/badge/token, Numeric Keypad/Virtual Keyboard, Ex.bom/stamps/validate/summary, commit rollback, startExchange, ExchangeService, Execution Timer, Worker Switching. Không tạo service hoặc keyboard trùng chức năng.

## Kết quả kiểm thử thực tế

Chromium và Firefox cục bộ (macOS), 1024×600/zoom100%:

- `stone-declaration.mjs`: MO5, chỉ #1/#3/#5 phát sinh; Ruby5 + Sapphire1 =6; nhiều mã cùng sản phẩm, sản phẩm không khai báo; nút +/-; nhập vật lý/Keypad; BOM vượt bị chặn; đủ kho/thiếu một phần/hết kho; một RWK cho mỗi mã thiếu; submit và allocate idempotent; chưa chia thiếu cho từng chiếc; MO isolation; submit quay lại Bag PAUSE, giữ Timer; timeout tự retry không gửi lại; xem phiếu readonly; chuyển nhân viên không chuyển quyền Bag và khôi phục Timer khi đăng nhập lại.
- `exchange.mjs`: regression Đá và **Finding US-12.1**, quyền công nhân/Tổ trưởng, Stamp bắt buộc/trùng Stamp, BOM cộng theo mã, warning không chặn, chỉ lung lay, hủy form/khôi phục nháp, lỗi submit và gửi trùng, tự phân bổ/retry/rework/MC, readonly, quản lý/hủy phiếu.
- `execution-quick.mjs`: cả 8 trạng thái Bag, quyền execute/request, không cấu hình/khác cấu hình, invalid/revoked/thiếuMO, giữ Finding của Tổ trưởng, PAUSE API lỗi, hủy/mở lại không tạo phiên PAUSE mới, không overflow.
- `portable.mjs`: single-file offline, không request mạng, font nhúng, 2 lớp đăng nhập, chuyển người, ON→PAUSE, persistence/restart/reset.
- `node --check` và `git diff --check`: không lỗi cú pháp/whitespace. Console trong các luồng kiểm thử không lỗi.

Ảnh: [Form mặc định](screenshots/stone-declaration/chromium-empty.png), [Nhập đá](screenshots/stone-declaration/chromium-form.png), [Tổng hợp](screenshots/stone-declaration/chromium-summary.png), [Bag sau gửi](screenshots/stone-declaration/chromium-bag.png). Có bản Firefox cùng thư mục. Chưa kiểm thử Linux cho thay đổi này.

## Cần BA/CTO xác nhận và giới hạn

1. Tự PAUSE khi chọn nghiệp vụ và giữ PAUSE khi hủy: đang triển khai theo đề xuất được yêu cầu cho Demo, chưa coi là phê duyệt MES Production.
2. BR-01 chỉ Stone Check/Repair; AC-11 mở thêm Wax/Setting. Giữ rule cấu hình BR-01 hiện tại, không tự mở rộng quyền.
3. US-12.2 “Đã cấp” sau allocation khác US-12.3 “Chờ cấp” đến khi MC giao thật. Giữ allocationResult và fulfillment status tách biệt như yêu cầu mới.
4. Chỉ lung lay nhưng không cần đổi: rule chưa rõ. Giữ validation min1; không tự lưu dòng đổi trả 0 viên hoặc tự sinh phiếu khác.
5. Cùng mã nhiều Stamp: hiện cộng BOM theo mã/chiếc. Chưa tự đặt quy tắc ưu tiên chiếc nào khi thiếu, trả pcs ảnh hưởng hoặc tách Bag.
6. Quyền Tổ trưởng/MC để tiếp tục ON cần contract chính thức; giữ điều kiện resume hiện hành, không tự cấp quyền hoặc tự ON theo status SER.
7. US-12.3 bảng 6.1 bỏ sót hủy Chờ xử lý nhưng BR-01 có: giữ rule cũ, không sửa Finding/quản lý ngoài phạm vi.
8. Backend Production còn cần API auth, sequence unique, row lock, idempotency, Kafka/stock reservation, lịch retry/SLA và scope MC/Tổ trưởng. LocalStorage và adapter hiện tại chỉ Demo, không chứng minh đã tích hợp Kho/MES/MC.
9. Không triển khai khai báo hàng loạt. Logic sao chép cũ còn trong source để tương thích, nhưng không có entry trong luồng Đá.
