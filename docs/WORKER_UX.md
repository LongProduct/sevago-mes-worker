# SEVAGO Worker-first UX · 16/12/2026

## Phạm vi và kết luận audit

Audit source HTML/JavaScript/CSS hiện có, CSS đã render tại 1024 × 600 và các luồng đang hoạt động. Giữ kiến trúc, component, API, validation và State Machine; bổ sung một lớp token Worker và một module tùy chọn hiển thị. Không đổi dữ liệu seed, mã Bag, Work Center hoặc độ chính xác Lượng.

Các vấn đề đo được trước thay đổi:

| Mức | Vấn đề | Cải tiến |
| --- | --- | --- |
| Cao | 167 mẫu chữ <14px trên 12 ảnh audit; nhãn, mã sản phẩm, thông tin cân và Drawer thường 11–13px | Body/label/caption có vai trò riêng; caption nghiệp vụ tối thiểu 14px |
| Cao | 21 mẫu control nhỏ hơn 44px, gồm tìm kiếm, profile và nút phụ | Shared touch tokens; icon tối thiểu 44px, action chính 64px, numeric keys 56/64px |
| Cao | ON chỉ ghi PAUSE / OFF | Icon + “Tạm dừng · PAUSE” / “Kết thúc · OFF”; giữ handler cũ |
| Vừa | Bag Detail dành diện tích cho MO, Bag Type, BOM thay vì ảnh/Timer | Chỉ để hàm lượng, màu và thông tin tác nghiệp; BOM/MO/Bag Type vẫn có trong Thông tin Bag. Thông số công đoạn do cấu hình cung cấp tiếp tục hiện trên màn chính. |
| Vừa | Chữ lớn có thể làm Footer bị cắt, Header co nút | Bỏ số liệu Footer lặp với Tabs, giữ tổng bàn giao/sản lượng; giữ icon targets, search linh hoạt |
| Vừa | Không có chế độ chữ riêng theo người | Worker Standard / Large Text dùng cùng DOM và component; nhớ tùy chọn theo Worker ID |
| Vừa | Focus không đồng nhất; chuyển động Stepper lặp lại | Focus hai tông dễ nhận biết, pressed state; bỏ stripe lặp; tôn trọng Reduced Motion |

Số đo là mẫu lặp trên màn hình, không phải số lỗi độc lập. Đây là audit kỹ thuật; chưa thay thế thử nghiệm đọc/chạm với công nhân lớn tuổi tại xưởng.

## Typography tokens

Font giữ nguyên **Be Vietnam Pro**, đóng gói local.

| Vai trò | CSS token | Worker Standard | Large Text | Weight |
| --- | --- | --- | --- | --- |
| Timer | `--worker-timer` | 64px | 72px | 700 |
| Số lượng / trọng lượng | `--worker-metric` | 32px | 36px | 700 |
| Tên trang | `--worker-heading` | 24px | 26px | 600 |
| Section | `--worker-section` | 20px | 22px | 600 |
| Hành động chính | `--worker-action` | 20px | 22px | 600 |
| Body | `--worker-body` | 18px | 20px | 400 |
| Label | `--worker-label` | 16px | 18px | 500 |
| Caption | `--worker-caption` | 14px | 16px | 400 |

Bảng dùng body cho mã Bag, label cho ô dữ liệu và caption cho dòng phụ/status. Header dùng caption, tên trang Bag dùng section để giữ một tầng Header. Không tăng mọi chữ lên body. Footer là thông tin hệ thống tham khảo, giữ 14px ở cả hai chế độ. Trọng lượng vẫn lấy formatter hiện có, 4 số thập phân, Lượng, tabular numbers.

## Touch guidelines

- Hành động chính: 64px; phụ: 48px / 52px. Icon: 44px / 48px; khoảng cách 8–12px.
- Input form: 52px / 56px. Form đăng nhập hệ thống có container 80px gồm label và input 52px; cả control có vùng chạm rõ ràng.
- Numeric key: 56px / 64px; phím xác nhận vẫn span 2 hàng. Bàn phím QWERTY giữ cấu trúc, phím tối thiểu 44px.
- Bag List: row 60px / 64px. Sticky header; cuộn dữ liệu riêng. Không thêm dashboard/sidebar.
- Không thu nhỏ nút để nhét nội dung; form dài cuộn body, giữ nút đóng/xác nhận. OFF Checklist cho phép hàng cao hơn để đọc mô tả và ảnh tham chiếu.
- Tên dài ellipsis khi cần; dữ liệu kỹ thuật và mã đầy đủ xem qua thao tác hiện có. Trạng thái có chữ và icon, không chỉ màu.
- Warning, error và điều kiện chặn giữ nguyên; chưa đủ điều kiện vẫn disabled theo cùng handler.

## Cách đổi chế độ

Trước đăng nhập: nút **Aa · Cỡ chữ**. Sau đăng nhập: icon tài khoản hệ thống → **Cỡ chữ** → **Tiêu chuẩn / Chữ lớn**. Lựa chọn đang dùng có dấu ✓ và `aria-pressed`.

`src/display.js` lưu tại khóa UI riêng `sevago-worker-display-v1`, tách khỏi `sevago-mes-worker-demo-v3`. Tùy chọn của khách trước đăng nhập và từng Worker ID độc lập. Đăng nhập lại cùng worker khôi phục chế độ, worker khác dùng tùy chọn của họ. Chỉ ghi tùy chọn UI; không gọi giao dịch, không chạm Worker Session, Bag, Timer hay quyền sở hữu. Trong Production, cần nối tùy chọn này với profile nếu muốn dùng xuyên thiết bị; hiện chỉ nhớ trên trình duyệt/thiết bị này.

## Screen audit coverage

| Màn hình / luồng | Thay đổi |
| --- | --- |
| Authentication Login | Heading/label/placeholder tương phản cao, input lớn, focus; bàn phím không che field |
| Worker Login / Switching | Numeric keys lớn; Worker Switch giữ toàn vùng chạm và handler hiện có |
| Daily Bag List | Mã Bag nổi bật, row 60–64, chữ phụ ≥14, trạng thái chữ; tổng bàn giao gọn |
| Scan / Batch IN | Shared dialog/body/footer, table/caption dễ đọc, không tự IN khi scan |
| Bag Detail / ON | Timer 64/72, metrics 32/36, ảnh flexible, reference trong Info, action label tiếng Việt |
| PAUSE / RESUME | Selection tiles đủ chạm, giữ PAUSE-first và chủ động RESUME |
| OFF Checklist | Heading, mô tả tiêu chí không ellipsis, ảnh tham chiếu lớn; giữ kết luận/điều kiện OFF |
| OUT / cân | Form lớn và đơn vị Lượng hiện rõ; nguồn cân/validation giữ nguyên |
| MC / đổi bể | Áp dụng cùng typography và touch tokens; không đổi thẩm quyền / quy trình |
| Keyboard / Keypad | Dùng lại các module cũ; tăng vùng chạm, giữ validation và masking |
| Thông tin Bag | Continuous Drawer giữ đủ section, font label/value rõ; ảnh preview giữ variant riêng |
| Yêu cầu / Thông báo | Chữ nội dung và trạng thái rõ; Header/Footer dùng chung |
| Modal / Drawer | Body cuộn độc lập; close/focus và footer dễ chạm |

## Accessibility checklist

- [x] Font local; phân vai chữ; không dùng CSS zoom/scale cho App.
- [x] Token chữ tối thiểu 14px cho nội dung nghiệp vụ được audit.
- [x] Contrast probe text: 4.5:1 chữ thường, 3:1 chữ lớn theo WCAG; disabled controls miễn trừ. Probe tính màu nền kế thừa, không tuyên bố kiểm chứng pixel ảnh sản phẩm.
- [x] Semantic label + icon + màu cho các trạng thái và hành động.
- [x] Focus-visible và pressed; không cần hover để biết chức năng.
- [x] Reduced Motion tắt animation/transition; bỏ hiệu ứng stripe lặp.
- [x] Tùy chọn hiển thị có dấu ✓ / aria-pressed và lưu riêng theo worker.
- [x] Đổi token không render lại form, không xóa giá trị đang nhập.
- [x] Main Action Bar vẫn trong viewport ở Standard/Large và 4 kích thước kiểm thử.
- [ ] Thử nghiệm thực địa với công nhân lớn tuổi, găng tay, ánh sáng xưởng và màn cảm ứng công nghiệp.
- [ ] Đánh giá toàn diện với screen reader, bàn phím assistive và ảnh sản phẩm thực tế; không tuyên bố chứng nhận WCAG toàn hệ thống.

## Source và kiến trúc

- `worker.css`: lớp token và contract dùng chung, tải cuối sau các stylesheet hiện có; selector scoped theo `html[data-worker-display]`.
- `src/display.js`: UI preferences, áp dụng token qua data attribute, không sửa Core/API.
- `app.js`: entry Cỡ chữ dùng Shared Dialog, sync UI mode lúc render, Footer gọn.
- `src/execution-view.js`: action labels và hierarchy; `info()` vẫn giữ dữ liệu tham khảo.
- `index.html`: load token/module mới và cache hashes.
- `scripts/build_portable.py`: bản 1.9 có đủ module, ảnh/font local. Các export cũ người dùng đã xóa được giữ nguyên trạng thái xóa.

## Ảnh trước / sau

| Màn | Trước | Worker Standard | Large Text |
| --- | --- | --- | --- |
| Bag List | [Trước](screenshots/worker-ux/before/chromium/03-bag-list.png) | [Sau](screenshots/worker-ux/after/chromium/03-bag-list.png) | [Chữ lớn](screenshots/worker-ux/after/chromium/13-large-list.png) |
| ON | [Trước](screenshots/worker-ux/before/chromium/04-execution-on.png) | [Sau](screenshots/worker-ux/after/chromium/04-execution-on.png) | [Chữ lớn](screenshots/worker-ux/after/chromium/14-large-execution.png) |
| Thông tin Bag | [Trước](screenshots/worker-ux/before/chromium/05-info.png) | [Sau](screenshots/worker-ux/after/chromium/05-info.png) | Dùng cùng component |
| Worker Login | [Trước](screenshots/worker-ux/before/chromium/02-worker-login.png) | [Sau](screenshots/worker-ux/after/chromium/02-worker-login.png) | [Chữ lớn](screenshots/worker-ux/after/chromium/19-large-worker-login.png) |
| OFF Checklist | Luồng cũ giữ nguyên | [Checklist](screenshots/worker-ux/after/chromium/16-off-checklist.png) | Có trong bộ audit form |

## Kiểm thử

- `tests/worker-ux.mjs`: 14 screen captures, Standard/Large, 4 viewport, số chữ và touch targets, contrast; không mutate Bags khi đổi chế độ, giữ Action Bar, reload/per-worker isolation.
- `tests/worker-ux-forms.mjs`: 8 trạng thái, form cân/đổi trả/cấp NVL/Solder/phát sinh/MC/đổi bể, OFF Checklist, batch scan/IN, Large Login; audit leaf text, touch targets và contrast.
- `tests/ux-contrast.mjs`: probe màu foreground/background của text visible.
- Regression: Core, MES data core, OFF checklist, receiving-pause, numeric-keypad, auth-keyboard, worker-switch và weight-unit.
- Các assertion pixel cũ cần dùng giá trị Worker tokens mới thay cho 11–13px / nút 40px. Các assertion nghiệp vụ giữ nguyên.
- Kết quả browser/CI cụ thể được ghi trong [WORKER_UX_TEST_REPORT.md](WORKER_UX_TEST_REPORT.md).
