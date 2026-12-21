> Cột1/2 hiện tại: xem [bản cập nhật touch](COLUMN12_TOUCH_UPDATE.md). Thông số cột3 và shell bên dưới vẫn giữ nguyên.

# Bag Detail · Three-column layout · 21/12/2026

## Điều chỉnh full-height cùng layout

- Viewer chỉ có hai tab 3D/4D, mỗi tab50%. Ảnh chưa phân loại không gán thành loại ảnh; chọn loại không có dữ liệu hiển thị Empty State. Ảnh gốc chưa phân loại vẫn được giữ trong dữ liệu và Drawer.
- Cột giữa phân bổ các field theo chiều cao với grid rows linh hoạt; có divider nhẹ trước hàm lượng/màu. Giá trị18px, định lượng28px trên nền xanh xám. Không dùng margin-top:auto. Thông tin Bag vẫn nằm cuối cột; chỉ nội dung định danh dài cuộn khi thiếu diện tích.
- Timer `flex:1 0 auto`, min-height104px, căn giữa, chữ40–48px. Gia công và tiêu chuẩn24px/600; standard lấy cùng dữ liệu hiện hữu `operation.standardMs`/`bag.standardMs`, hoặc chuỗi MES `standardTimeDisplay` khi chưa có đơn vị xác định. Thiếu dữ liệu hiển thị —, không tự gán định mức hoặc cảnh báo.
- Header/Stepper/Footer, tỷ lệ34/36/30 và Business Logic giữ nguyên.
- Test bổ sung: đúng2 tab bằng chiều rộng, ảnh chưa phân loại→empty3D, standard thiếu→— /45000ms→00:00:45 /raw01:00 giữ nguyên; timer flex-grow1; giá trị thời gian24px; định lượng có nền.

## Audit và phạm vi

Ứng dụng hiện tại dùng HTML/CSS và classic JavaScript. Đã audit `Execution.page/statePanel/stepper/info`, `ProductImages`, contextual header, actionMap, Config, Worker typography và các flow US-12. Không đổi framework, business rules, dữ liệu Bag, ownership, timer, API/device adapter hoặc danh sách Bag.

Tái sử dụng: Chevron Stepper, statePanel (semantic state và mọi cảnh báo), Execution timer/update loop, actionMap và các handler, ProductImages preview/zoom/pinch, Information Drawer, guide, more, Quick Actions theo cấu hình, trạng thái SER. Không thêm component gallery/keyboard nghiệp vụ riêng.

## Layout

- Header ngữ cảnh 52px; trạng thái Bag vẫn hiện. Không thêm logo/module title.
- Stepper 40px, tiếp tục nhận controlled state từ MES logic và giữ animation hiện tại.
- Grid `minmax(0,34fr) minmax(0,36fr) minmax(0,30fr)`, gap10px, ba cột cao bằng nhau.
- Trái: mã Bag, bộ chọn loại ảnh, ảnh contain giãn theo phần chiều cao còn lại, trước/sau, mở fullscreen và zoom/pinch hiện hữu.
- Giữa: loại Bag → Bag → mã sản phẩm (`item`) → Item cũ (`previousItem`), hàm lượng/màu; số lượng và trọng lượng được giữ luôn nhìn thấy trên nút Thông tin Bag. Phần định danh dài có thể cuộn nội bộ. Mã không ellipsis, xuống dòng `overflow-wrap:anywhere`.
- Phải: state panel compact, Timer40–48px/tabular/không giới hạn24h; gia công/tiêu chuẩn24px; Hướng dẫn có icon+text; Tác vụ khác; Quick Actions theo quyền/công đoạn và trạng thái SER hiện hữu. Không title Stone Check/WC hay nút BOM trên main.
- Footer64px, một nút chiếm toàn bộ hàng; hai nút tỷ lệ1:2. Khi cấu hình yêu cầu cân trước OUT, nút cân dẫn vẫn giữ tỷ lệ2:1 tương ứng actionMap. Không thay đổi điều kiện thực thi.
- Chỉ nội dung định danh/column phải cuộn khi cần; Header/Stepper/Footer/System Status cố định. Portrait dùng hai cột trên và execution dưới, cuộn trong main; không scale/zoom CSS.

## Ảnh 3D / 4D

Entry ảnh nhận metadata tùy chọn:

```js
images: [
  { src: 'assets/products/example.webp', alt: 'Ảnh sản phẩm', viewType: '3d' },
  { src: 'assets/products/example-4d.webp', viewType: '4d' }
]
```

Chỉ phân nhóm khi `viewType` ghi rõ `3d` hoặc `4d` (không phân loại từ tên ảnh/Workcenter/nhân viên). Ảnh string hoặc thiếu metadata **không được đưa vào nhóm3D/4D**; vẫn có trong Drawer gallery nguồn chung. Không còn tab Ảnh hiện có. Demo vẫn ghi rõ Ảnh mẫu Demo. Không tạo ảnh giả hay gán ảnh mẫu thành ảnh kỹ thuật MES. Loại không có ảnh hiển thị empty state, không lấy ảnh loại khác thay thế.

Gallery state (loại, index) chỉ trong Map UI, không lưu vào MES/Bag. Preview mở đúng nhóm và đúng ảnh đang xem. Drawer vẫn dùng gallery thumbnail/nguồn chung như cũ; CSS mới scoped ở `.exec-three`, không làm icon thumbnail tràn.

## Dữ liệu

Mọi giá trị đọc từ Bag hiện tại. Mã Bag MES/Wax và US12 hiện có không bị đổi thành mã minh họa SO-261100037. Fixture kiểm thử dùng SALES_ORDER, mã dài GY11RG033096A00A00CZWW3CZWW3012, qty3 và0.1662 để kiểm tra bố cục; fixture không seed vào phiên công nhân.

Quy chuẩn Format hiện tại tiếp tục dùng Lượng, 4 chữ số thập phân, dấu chấm phần lẻ/dấu phẩy hàng nghìn. Không có giá trị thì hiện —, không đoán thông tin nguyên liệu hoặc Item cũ.

Dữ liệu tham chiếu (MO/tên sản phẩm/xưởng/line/WC/Seat/máy/Flask/BOM/hướng dẫn/lịch sử) giữ trong Information Drawer. Bổ sung Seat/máy ở Drawer vì đã dời khỏi main.

## Tệp

| Tệp | Thay đổi |
| --- | --- |
| `src/execution-view.js` | Cấu trúc3 cột, dữ liệu định danh, duration, giữ renderer/action logic |
| `src/product-images.js` | Metadata viewType, segmented viewer, UI state/index, preview theo nhóm; tái sử dụng loader/zoom |
| `app.js` | Truyền gallery slot hiện tại vào preview |
| `three-column.css` | CSS scoped mới cho Bag Detail, header/stepper/footer, typography, internal scroll và portrait |
| `index.html` | Nạp CSS cuối và cache hash |
| `tests/three-column.mjs` | QA layout/media/state/navigation |
| `tests/execution-quick.mjs` | Đo full width theo content box mới có padding/border |

## Kiểm thử thực tế

Chromium và Firefox cục bộ trên **macOS**, Zoom100%:

- `three-column.mjs`: IN/ready/SETUP/ON/PAUSE/PENDING/OFF/OUT, PAUSE→RESUME thực tế giữ startedAt và runMs; tỷ lệ34/36/30; ba chiều cao bằng nhau; header52; footer trong viewport; qty/weight luôn trên Info; timer92:13:20; mã dài wrap; typed/unknown/empty media; prev/next/preview/zoom không thay đổi snapshot Bag; Information Drawer giữ MO.
- Responsive:1024×600,1280×720,1366×768,1920×1080; không page overflow/console error.
- `stone-declaration.mjs` Chromium/Firefox: luồng US-12.2, PAUSE, form, numeric input, submit→Bag, allocation/retry, readonly, đổi người/Timer.
- `exchange.mjs` Chromium: regression Đá/Finding, allocation, lifecycle, quyền và audit.
- `task-list-business.mjs` Chromium: OFF từ Bag Detail qua checklist bắt buộc; Batch Scan/IN giữ nguyên.
- `execution-quick.mjs` Chromium: cả8 trạng thái, quyền/cấu hình, PAUSE lỗi và context.
- `portable.mjs` Chromium: boot single-file offline, không network request, persistence qua browser restart, login2 lớp, đổi người, ON→PAUSE, reset.
- `node --check` và `git diff --check` đạt.

Ảnh: [ON1024](screenshots/three-column/chromium-on.png), [PAUSE1024](screenshots/three-column/chromium-pause.png), [Mã dài1024](screenshots/three-column/chromium-1024x600.png). Có ảnh cả8 trạng thái và4viewport của mỗi trình duyệt trong cùng thư mục.

Chưa chạy Firefox Linux cho thay đổi này: host hiện tại là Darwin, không có Docker. Không sử dụng kết quả Linux của một commit cũ làm bằng chứng cho layout mới.

## Cần xác nhận

1. Contract metadata phân loại ảnh kỹ thuật3D/4D từ MES. `viewType` là adapter UI đề xuất; cần mapping với field chính thức. Không tự gán loại cho dữ liệu thiếu metadata.
2. Có seed riêng Bag minh họa SO-261100037 vào demo hay không: hiện giữ bộ Bag đã thống nhất, không thay mã thật hoặc reset phiên đang lưu.
3. Các vấn đề nghiệp vụ đổi trả đã ghi ở `STONE_DECLARATION_UPDATE.md` vẫn giữ nguyên, không thay quyền/PAUSE/RESUME theo redesign này.
