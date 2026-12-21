# Tối ưu cột1 và cột2 · 21/12/2026

## Phạm vi

Chỉ sửa renderer ảnh inline và nội dung/spacing cột thông tin. Không refactor component cột3, không đổi grid34/36/30, Header/Stepper/Footer/Status bar hoặc Business Logic.

## Viewer

- Bỏ heading mã Bag ở cột ảnh. Chỉ còn3D/4D, toàn bộ overlay trong image-slot: hai tab phía trên, Demo + chỉ số1/3, Zoom Out/In và Fullscreen phía dưới. Target44×44px trở lên.
- Bỏ Previous/Next và thanh điều khiển ngoài ảnh. Vuốt ngang khi ảnh vừa khung để chuyển ảnh. Đang zoom thì kéo để xem chi tiết, không nhầm với đổi ảnh.
- Pinch hai ngón zoom1–5×; double tap đổi2×/vừa khung. Zoom+/- mỗi lần0.5×. Chuyển ảnh/loại luôn reset scale/offset.
- Có bàn phím Arrow Left/Right để đổi ảnh; +/- và0 để zoom/reset. Focus/pressed state rõ ràng. Không phụ thuộc hover.
- Object-fit contain, viewer dùng toàn chiều cao còn lại. Pan có giới hạn theo ảnh thực, không kéo nội dung ra ngoài cột.
- Trạng thái type/index/scale/pan nằm trong Map UI; không ghi Bag, Worker, Timer hoặc MES.
- Fullscreen/zoom/pinch trong popup cũ giữ nguyên. Drawer thumbnail giữ nguyên. Dùng chung nguồn media, loader và gallery preview; không tạo popup mới.

## Cột thông tin

- Bag24px nổi bật đầu cột; tên sản phẩm lấy từ Bag.
- Mã sản phẩm17px wrap đầy đủ; Item cũ trên dòng key/value.
- Loại Bag/Hàm lượng/Màu là3 dòng key/value, label14px/value16px.
- Số lượng/cân IN26px/700 cạnh nhau, nền xanh xám đã có; Thông tin Bag44px cuối cột mở Drawer cũ.
- Padding12px, gap8px. Không space-between để kéo giãn danh sách, không tạo ô field cao. Mẫu SO-261100037 không scroll cột giữa ở1024×600; dữ liệu dài hơn thực tế vẫn được cuộn nội bộ khi cần.
- Dữ liệu Demo sáu ảnh đã có tiếp tục dùng; không tạo fallback dữ liệu Production.

## Bằng chứng giữ nguyên cột3

Trước khi sửa đã chụp/đo bản gốc và dựng bản gốc từ chính ba file backup trên một server tạm độc lập. Đối chiếu với bản mới ở cùng1024×600 và thời gian cố định:

- Cột3: `innerHTML` giống nhau; tag, rect, width/height/padding/gap, font, màu/background/border, flex/grid và cấu trúc hành động giống nhau cho mọi descendant.
- Header, Chevron, Footer Action Bar và System Status: cùng DOM và computed geometry/style.
- Crop PNG cột3 giống byte sau khi tạm dừng animation về cùng trạng thái để chụp deterministic. Animation chỉ bị chuẩn hóa trong test harness, không sửa CSS animation của app.

Ảnh [trước](screenshots/column12/before-1024x600.png), [sau](screenshots/column12/after-1024x600.png); [cột3 trước](screenshots/column12/column3-before.png), [cột3 sau](screenshots/column12/column3-after.png). Snapshot JSON `before-layout.json` / `after-layout.json` trong cùng thư mục.

## File

- `src/product-images.js`: inline viewer/gesture controller; giữ preview/Drawer cũ.
- `src/execution-view.js`: chỉ markup cột1/2 trong page renderer; cột3 được giữ nguyên chuỗi HTML/render call.
- `three-column.css`: selector mới chỉ nhắm viewer và bag-reference; không sửa selector của cột3 hoặc shell.
- `tests/column12-touch.mjs`: gesture/layout/context QA.
- `tests/helpers.mjs`, `tests/demo-layout.mjs`, `tests/three-column.mjs`: chuyển test sang gesture thay paging button đã bỏ.
- `index.html`: cache hashes; Portable được rebuild từ source.

## Kiểm thử

- Chromium + Firefox macOS,1024×600/zoom100%: swipe, zoom controls, double tap, pan, reset khi đổi ảnh/loại, fullscreen và Drawer. Touch target>=44px, không scrollbar cột2/default, không overflow trang/console error; snapshot Bag trước/sau gesture giống nhau.
- Chromium: dùng native multi-touch qua browser protocol để kiểm thử pinch2 ngón.
- Firefox: pinch được kiểm thử bằng PointerEvent simulation; mouse pointer thực cho swipe/pan/double-click. Chưa kiểm thử thao tác2 ngón trên phần cứng Firefox Linux.
- `demo-layout.mjs`: cả6 ảnh3D/4D, clock chạy, các scene, form20 sản phẩm, dữ liệu/session isolation và Production guard.
- `three-column.mjs`:8 trạng thái, long code, timer92h,4 viewport, gallery/Drawer.
- `stone-declaration.mjs`: regression US-12.2, Timer/PAUSE/Worker context.
- Portable offline và source parity sau build.
