# Changelog

Ghi từ v1.11. Thay đổi của các bản trước nằm trong `docs/`.

## v1.11 · Hệ thống màu ngữ nghĩa · 23/12/2026

- Giao diện trung tính + màu trạng thái + Brand làm điểm nhấn. Token trong `styles.css`, màu từng thành phần trong `semantic.css` (nạp cuối). Bố cục, cỡ chữ, kích thước, luồng IN–ON–OFF–OUT giữ nguyên.
- Brand #07554B chỉ cho tab đang chọn và hành động chính (IN, Bắt đầu, ON, OFF, OUT). PAUSE màu Amber, hành động nguy hiểm (Từ chối IN, xóa) màu Đỏ.
- Đang gia công / chuẩn bị: Xanh dương (stepper, timer, khung trạng thái, badge). Tạm dừng, chờ bàn giao, đã OFF: Amber. OUT / đạt: Xanh lá. NG / lỗi: Đỏ. Chưa tới: xám.
- Header nền trắng, icon và nút nhân viên trung tính. Thông tin Bag và khối Số lượng / Trọng lượng nền xám nhạt, số màu đen.
- Gom mã màu viết cứng trong CSS về token; ảnh demo (đá, ảnh mẫu) giữ màu riêng.
- Tương phản WCAG AA: chữ phụ #64748B chỉ đạt trên nền trắng, nên chữ phụ chung dùng #475569 (`--text-secondary-strong`); chữ amber trên hàng đang chọn dùng #92400E. `tests/responsive-audit.mjs` thêm kiểm tra tương phản: 0 lỗi ở 8 kích thước × 2 cỡ chữ, Chromium và Firefox.
- Ảnh Before/After: `docs/screenshots/semantic-colors/`. Chi tiết: `docs/COLOR_SYSTEM.md`.

## v1.11 · Tinh chỉnh màn thực thi · 23/12/2026

- Stepper IN–ON–OFF–OUT: viền mũi tên của bước đang chờ liền đủ 4 cạnh và đầu mũi tên (lớp nền bên trong lùi song song 1,5px). Bốn bước cùng hình, cao 40px, cách 4px.
- Thanh hành động dùng chung: đệm 8px 12px, nút cách nhau 8px, nút giữ 64px (56px ở màn thấp), không còn sát dải trạng thái.
- Bỏ đường kẻ ngang phía trên thanh hành động; thanh dùng nền chung của trang. Đường phân cách của dải trạng thái giữ nguyên.
- Header Chi tiết Bag dùng chung kích thước với Home: cao 64px, đệm 0 12px, nút 48px.
- Nút đổi người: dòng 2 là bậc nghề lấy từ hồ sơ nhân viên (`skillGrade` / `skillGradeMax`), không hiện mã nhân viên và chữ "Đổi người". Hồ sơ không có bậc nghề thì chỉ hiện tên. Demo có bậc nghề minh họa.

## v1.11 · Header danh sách Bag · 23/12/2026

- Ô Tìm / Quét (`search-scan`) cao 48px ở cả hai cỡ chữ, rộng 340px và co theo màn. Nút bàn phím ảo và quét mã giữ vùng chạm 44×44.
- Nút tải lại, toàn màn hình, thông báo, nhân viên và tài khoản cùng cao 48px, thẳng tâm với ô tìm. Header màn Chi tiết Bag giữ nguyên.

## v1.11 · Thanh tab danh sách Bag · 23/12/2026

- Sáu tab trạng thái và nút "Yêu cầu của tôi" cao cố định 48px ở cả hai cỡ chữ, padding 8px 12px, cách nhau 4px, rộng theo nội dung.
- Hover, bấm, đang chọn chỉ đổi màu. Giữ cỡ chữ, độ đậm, bo góc, màu và hàng tab 52px. Test: `tests/list-tabs.mjs`.

## v1.11 · Responsive và cảm ứng · 21/12/2026

- Mọi popup nhiều bước cùng kích thước, chân 68px, nút 56px; tiêu đề và chân không cuộn. Sửa màn OFF bị cắt nút.
- Bàn phím chữ luôn 4 hàng, không che ô nhập và nút xác nhận.
- OFF tự kiểm: phân biệt không có checklist, đang tải, lỗi tải, thiếu checklist bắt buộc; ba trường hợp sau chưa cho OFF.
- Bag Detail: số lượng và trọng lượng luôn hiện; nút cột 3 không bị đẩy khuất ở màn thấp.
- Chi tiết: `docs/RESPONSIVE_AUDIT.md`.

## v1.11 · Tối ưu riêng cột ảnh và thông tin

- Công cụ3D/4D, chỉ số ảnh, zoom và fullscreen overlay trong viewer; vuốt, pinch, double tap, kéo khi zoom; bỏ title/paging ngoài ảnh.
- Bag nổi bật, tên sản phẩm, mã dài và key–value attributes ở cột giữa; không scroll với mẫu đầy đủ1024×600.
- Cột3, Header, Stepper, Footer và status bar giữ nguyên, đã so DOM/CSS/geometry và pixel với animation cùng pha.
- Hướng dẫn/QA: `docs/COLUMN12_TOUCH_UPDATE.md`.

## v1.11 · Full layout Demo

- SO-261100037 đầy đủ field, MO20,6 góc render nhẫn local, timer12:35/30:00, PAUSE3:18/Pending5:20.
- Năm scene riêng, namespace `?demo=full`, giữ phiên cũ; media/Bag/phiếu profile không fallback vào Production.
- Bộ test gallery/timer/production separation và Portable ảnh offline; hướng dẫn `docs/FULL_LAYOUT_DEMO.md`.

## v1.11 · điều chỉnh full-height Bag Detail

- Chỉ còn hai tab3D/4D chia50/50; ảnh chưa phân loại không tự gán loại.
- Cột giữa phân bổ field theo chiều cao, giá trị18px, định lượng trên nền xanh xám.
- Timer flex-grow, chữ40–48px; gia công/tiêu chuẩn24px, dữ liệu thiếu hiện —. Giữ tỷ lệ3 cột và flow nghiệp vụ.

## v1.11 · cập nhật 21/12/2026 — Bag Detail3 cột

- Product Viewer34% / Bag Information36% / Execution30%, header52px, stepper40px, footer64px.
- Gallery3D/4D theo metadata, ảnh chưa phân loại giữ nhãn thật; trước/sau và preview/zoom dùng component cũ.
- Mã sản phẩm dài wrap, quantity/weight luôn nhìn thấy, Timer38px; business flow và Bag List giữ nguyên.
- Source, responsive/media/state tests và Portable cập nhật; chi tiết `docs/BAG_DETAIL_THREE_COLUMNS.md`.

## v1.11 · cập nhật 17/12/2026 — Stone worker declaration

- Stone Check: Quick Action đổi trả đá theo cấu hình/quyền, dưới Timer; lưu PAUSE rồi mở form.
- Form Đá fullscreen: sản phẩm thu gọn, bộ đếm +/- và Numeric Keypad, tổng hợp realtime. Bỏ entry phân bổ nhanh/sao chép hàng loạt.
- Gửi xong về Bag, theo dõi SER/phân bổ/thiếu; tách phân bổ kho khỏi MC giao thực tế.
- Nháp Worker/Bag/MO; giữ trạng thái và Timer khi hủy hoặc đổi người. Case Ruby5 + Sapphire1, MO5.
- Hồi quy Đá/Finding, quyền/Stamp/BOM, idempotency/retry và offline Portable. Chi tiết: `docs/STONE_DECLARATION_UPDATE.md`.

## v1.11 · 16/12/2026

**Thêm (US-12.1 / 12.2 / 12.3)**
- Khai báo đổi trả Đá và Finding từ "Tác vụ khác", tự PAUSE khi Bag đang ON.
- Phân bổ, phiếu báo thiếu, Rework và cấp vật tư (mô phỏng).
- Sao chép một dòng đá gắn tay sang nhiều sản phẩm, có "Chọn tất cả" và "Hoàn tác" (thay "Phân bổ nhanh" cũ).
- Trang Quản lý đổi trả cho Tổ trưởng; phiếu SER / CER trong "Yêu cầu của tôi".
- 8 Bag demo `US12-DEMO-01`…`08`, mã nhân viên `02468` và `01001`, bảng mô phỏng mở nhanh Bag ở ON.
- Mỗi trạm có tài khoản và MSNV demo riêng, chọn nhanh ngay ở màn đăng nhập (chỉ trong Chế độ thử).

**Thay đổi**
- "Khai báo đổi trả" thay form "Khai báo đổi bể" cũ. Công nhân ở B4 không còn khai báo Đá (BR-01).
- "Tác vụ khác" mở được khi Bag đang ON; tác vụ không tự đổi trạng thái Bag, trừ khi quy tắc yêu cầu PAUSE.

- Số phiên bản ở "Chế độ thử" thống nhất trên mọi màn hình (trước đây là v3 và v6).
- Ô đăng nhập và ô tìm Bag chỉ còn một viền khi được chọn.
- Danh sách Bag bỏ nền trắng phía sau các card.
- Bỏ nút "Aa · Cỡ chữ" ở màn đăng nhập; chỉnh cỡ chữ trong menu tài khoản (icon góc phải).
- Sửa bàn phím chữ bị lệch và thừa khoảng trắng sau khi dùng bàn phím số; không còn che ô nhập ở popup quét Bag.
- Nhân viên demo ở mọi trạm đi được đến OUT: có quyền xác nhận OUT, MC mô phỏng tự gửi dữ liệu cân, có thẻ MC mẫu (chỉ trong Chế độ thử).
- Câu báo thiếu quyền OUT chỉ rõ việc cần làm.
- Thêm chuyển động khi đổi màn, đổi trạng thái Bag, đổi tab, chạm nút và mở popup; tắt được trong Cài đặt giao diện.
- Màn Bag gọn hơn: bỏ nhãn lặp, ẩn Pending bằng 0 và Tiêu chuẩn chưa có dữ liệu, khung ảnh rộng hơn.
- Khi bắt buộc cân trước OUT, "Cân / Đối soát" là nút chính cho tới khi cân xong.

**Giới hạn**
- Chưa nối API thật. Các quy tắc chờ BA nằm trong [docs/EXCHANGE_US12.md](docs/EXCHANGE_US12.md).

## Shared Modal / Drawer dismissal

- Backdrop và ESC dùng chung chính sách `closeOnOutsideClick`; xác nhận nội dung chưa gửi, chặn đóng khi giao dịch đang chạy.
- Scanner Demo overlay dùng cùng controller; không click xuyên xuống ứng dụng. Xem `docs/MODAL_DISMISS.md`.
