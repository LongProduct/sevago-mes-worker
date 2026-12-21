# Rà soát responsive và cảm ứng · 21/12/2026

Phạm vi: mọi màn, popup, bàn phím ảo. Không đổi luồng IN – ON – OFF – OUT, quyền, timer, bố cục 3 cột.
CSS dùng chung nằm trong `responsive.css` (nạp cuối cùng). Máy đo: `tests/responsive-audit.mjs`.

## 1. Cách đo

- Khoảng 100 tình huống màn hình, 8 kích thước, trên Chromium và Firefox (macOS), với cả hai cỡ chữ (chuẩn và lớn).
- Kích thước: 800×480, 1024×515 (1024×600 còn thanh trình duyệt), 1024×600, 1024×768, 1280×633 (1280×720 còn thanh trình duyệt), 1280×720, 1366×768, 1920×1080.
- Máy đo tìm: nút bị cắt hoặc bị che, đầu/chân popup lệch khỏi màn, cuộn ngang, trang tự cuộn, chữ tràn, vùng chạm < 44px, chữ < 14px, bàn phím che ô nhập hoặc nút xác nhận, lỗi console.

**Kết quả**

| | Chromium | Firefox |
|---|---|---|
| Trước khi sửa (1.584 lần đo) | 1.103 chỗ báo lỗi | 1.117 chỗ báo lỗi |
| Sau khi sửa (1.632 lần đo) | 0 | 0 |
| Lỗi console | 0 | 0 |

Một lỗi lặp lại ở nhiều kích thước được đếm nhiều lần. Bản sau có thêm ba tình huống trạng thái checklist.
Bản Portable (zip) và bản một file: đo lại ở 1024×600 và 800×480 trên hai trình duyệt, không có lỗi.
Hồi quy toàn bộ `tests/`: kết quả trên hai trình duyệt giống hệt bản trước khi sửa, không phát sinh lỗi mới.

## 2. Lỗi đã sửa

| # | Màn | Lỗi | Nguyên nhân | Cách sửa |
|---|---|---|---|---|
| 1 | OFF bước 1 và 2 | Chân popup bị cắt; sang bước 2 tiêu đề và nút đóng trượt lên khỏi màn | Nút chính bị ép 64px trong chân chỉ còn 52px; popup `overflow: hidden` vẫn tự cuộn khi focus | Một chân chung 68px, nút 56px cho mọi form toàn màn; popup dùng `overflow: clip` |
| 2 | OFF · ghi chú | Mở bàn phím chữ thì ô ghi chú bị che | Bàn phím 5–6 hàng, thân form không cuộn được | Bàn phím luôn 4 hàng, sát đáy; form kết thúc ở mép bàn phím, chỉ thân cuộn |
| 3 | OFF · tự kiểm | Không phân biệt "không có checklist", "đang tải", "lỗi tải", "thiếu checklist bắt buộc" | Chỉ dựa vào số tiêu chí 0/0 | Bốn trạng thái riêng, có nút tải lại. Đang tải, lỗi hoặc thiếu thì chưa cho OFF |
| 4 | OFF · tự kiểm 800px | Mỗi tiêu chí chiếm gần hết màn | Ảnh và nút xuống hàng dưới | Ảnh và nút cùng hàng với tiêu chí |
| 5 | Popup ở màn thấp + bàn phím | Mất nút xác nhận | Popup cao hơn phần còn lại | Giới hạn chiều cao theo bàn phím, đầu và chân gọn hơn khi đang gõ |
| 6 | Bag Detail, mã dài | Số lượng và trọng lượng trôi khỏi màn, chữ tràn | Nằm trong vùng cuộn, không có `min-width: 0` | Ghim ở đáy cột 2; số và đơn vị được xuống dòng |
| 7 | Bag Detail, cột 3 màn thấp | Quá giờ chuẩn hoặc lý do PAUSE dài đẩy "Khai báo đổi trả đá", "Tác vụ khác" khỏi màn | Các nút xếp dọc | Cao ≤ 650px: nút công cụ và nút nghiệp vụ OFF nằm chung hàng |
| 8 | Đăng nhập màn thấp | Nút Đăng nhập bị cắt | Chiều cao cố định theo 600px | Ẩn dòng phụ, phím 48px, ô nhập và nút luôn đủ |
| 9 | Nhận nhiều Bag | Chữ "Đã quét" đè sang cột kế; ở 800px số trọng lượng bị bẻ đôi | Ô không cho xuống dòng; cột quá hẹp | Xuống dòng trong cột, số không bị bẻ |
| 10 | Cân Bag | TARE / ZERO / Đọc cân nằm dưới mép popup | Nút loại cân chiếm hai hàng | Ba loại cân một hàng, mặt cân gọn hơn |
| 11 | PAUSE · Lý do khác | Chọn xong không thấy ô ghi chú bắt buộc | Ô hiện dưới phần đang cuộn | Tự cuộn tới ô ghi chú / bằng chứng |
| 12 | Xoay hoặc đổi cỡ màn khi đang gõ | Ô đang gõ khuất | Bàn phím chỉ tính vị trí lúc mở | Tính lại vị trí khi màn đổi kích thước |
| 13 | Đăng nhập, tìm lý do, quản lý đổi trả, dải mất kết nối | Vùng chạm < 44px, chữ < 14px | Kích thước cũ | Đưa về mức tối thiểu |

Ảnh Trước / Sau: `docs/screenshots/responsive/` (file `firefox-…` chụp trên Firefox).

## 3. Còn lại

- **800×480**: nội dung cột 2 và cột 3 của Bag Detail phải cuộn khi mã rất dài, hoặc khi PAUSE / OFF có thêm cảnh báo quá giờ. Tương tự, popup Cân cần cuộn để thấy TARE / ZERO. Nút chính vẫn luôn hiện.
- **800×480, chữ lớn, bàn phím mở**: popup "Báo phát sinh" còn 88px cho nội dung, đủ một ô nhập.
- **800px, bảng Nhận nhiều Bag**: mã sản phẩm dài xuống 3 dòng.
- **Chưa thử**: Firefox trên Linux, màn cảm ứng thật, bàn phím của hệ điều hành.
- **Dữ liệu checklist**: app đã đọc `bag.checklistStatus` (`loading` / `error`) và cấu hình `off.checklistRequired`. MES chưa cung cấp hai giá trị này; BA/Backend cần xác nhận tên trường. Khi chưa có, app chạy như trước. Backend vẫn phải tự kiểm tra checklist bắt buộc.

- **21 bộ test cũ vẫn báo lỗi**, đã lỗi từ trước đợt này vì mô tả giao diện hoặc dữ liệu cũ: adaptive-image, business-v6, demo-product-photos, drawer-gallery, edge-cases, exchange-ux, execution-v4, execution-v6, flows, header-worker, list-batch-off, list-compact, login-scan, mes-data, motion-actions, other-actions, system-menu, task-list, work-center, worker-switch, worker-ux. Cần cập nhật riêng.

## 4. Chạy lại

```bash
bash .claude/skills/sevago-worker/scripts/regression.sh chromium responsive-audit
ONLY='^off-' SIZES=1024x600,800x480 SHOT_DIR=/tmp/ra node tests/responsive-audit.mjs
```
