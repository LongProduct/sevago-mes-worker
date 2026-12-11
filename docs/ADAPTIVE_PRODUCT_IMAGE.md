> Cập nhật v1.8 đã bổ sung ảnh Demo local cho phần lớn Bag. Xem [DEMO_PRODUCT_PHOTOS.md](DEMO_PRODUCT_PHOTOS.md); các quy tắc adaptive và preview dưới đây giữ nguyên.

# Adaptive Product Image — Bag Detail

## Audit và thay đổi

Trước cập nhật, `.product-v62 > *` có `flex: 0 0 auto`; rule cuối V6.2 ép ảnh còn 116 × 116px và ghi đè các rule 140/180px trước đó. Khoảng trống còn lại của panel không được phân bổ cho ảnh. Preview trước chỉ là nội dung ảnh trong dialog thông thường.

Giữ nguyên App Shell, Contextual Header, Action Bar, Timer, Chevron, màu nghiệp vụ, Work Center configuration và các thao tác sản xuất. Không thêm ảnh vào Mock Data và không đổi dữ liệu Bag.

- Panel trái dùng Flex; vùng thông tin / metrics / thông số giữ chiều cao theo nội dung.
- `.product-main.has-valid-image` nhận chiều cao còn lại; ảnh ở flexible Grid track, `min-height` nhỏ và `object-fit: contain`.
- Container Query dựa trên **chiều cao thực tế panel**, không chỉ bề rộng viewport. Panel thấp (≤430px) đặt ảnh gọn cạnh thông tin để bảo toàn metrics/thông số; panel cao đặt thông tin trước, ảnh toàn chiều ngang bên dưới như hình tham chiếu.
- Khi dữ liệu rất dài, vùng ảnh co trước; panel trái được cuộn riêng nếu vẫn thiếu không gian. Không đẩy Action Bar ra ngoài viewport hoặc chồng lên Timer.
- Không dùng scale/zoom cho ứng dụng. Transform chỉ dành cho thao tác xem chi tiết ảnh trong preview.

## Ảnh hợp lệ và placeholder

`Sevago.ProductImages` là component UI dùng chung cho panel và preview:

- Nhận `bag.image` như trước và `bag.images` (mảng URL hoặc `{src/url, alt}`). Loại trùng URL, không tự tạo nguồn ảnh.
- Chỉ mở rộng vùng ảnh sau khi decode/load thành công và `naturalWidth/naturalHeight > 0`.
- Thử ảnh kế tiếp khi một nguồn lỗi; nếu không còn ảnh hợp lệ, dùng placeholder 112 × 80px với nhãn **Chưa có hình ảnh**. Không có broken-image nhìn thấy hoặc nút mở preview trống.
- Cache trạng thái media chỉ ở UI memory; không sửa Bag, audit, request, cân hoặc thời gian sản xuất.
- Bộ Wax mặc định chưa có ảnh thực tế nên vẫn hiển thị placeholder; không chèn hình sản phẩm giả để minh họa tính năng.

## Preview

Tái sử dụng `#dialog`, `showDialog` và `closeDialog` hiện có; thêm variant phủ toàn viewport. Không tạo Drawer/Dialog Base mới.

- Ảnh căn giữa, contain, giữ tỷ lệ. Đóng 48 × 48px; ESC giữ lifecycle đóng dialog hiện tại.
- Chuyển ảnh trước/sau và chỉ số ảnh khi có nhiều ảnh.
- Phóng/thu 100–500%, Vừa màn hình, wheel, double click, kéo ảnh khi phóng to.
- Pointer Events hỗ trợ hai ngón pinch quanh điểm chạm và giới hạn pan trong ảnh. Touch-action chỉ tắt trên vùng preview, không thay Browser Zoom của toàn app.
- Đóng preview hủy listener và ResizeObserver, tránh tích lũy sự kiện qua nhiều lần mở.
- Không PAUSE/RESUME tự động, không gọi giao dịch MES khi xem ảnh.

## File chính

| File | Thay đổi |
| --- | --- |
| `execution.css` | Thay khối thumbnail V6.2 bằng adaptive tracks / compact placeholder; style fullscreen viewer |
| `src/product-images.js` | Media list, load/error fallback, panel renderer, fullscreen gallery, zoom/pan/pinch |
| `src/execution-view.js` | Tái sử dụng renderer ảnh và giữ nguyên các khối thông tin / thao tác |
| `app.js` | Mount media sau render; nối action ảnh; cleanup cùng lifecycle dialog |
| `index.html` | Load module và cập nhật cache hashes |
| `scripts/build_portable.py` | Portable v1.7, tự đóng gói module mới từ index |
| `tests/adaptive-image.mjs` | Kiểm thử adaptive / preview / regression context |
| `tests/portable.mjs` | Xác nhận module ProductImages có trong bản offline |

## Kiểm thử

`node tests/adaptive-image.mjs`; Firefox: `BROWSER=firefox node tests/adaptive-image.mjs`. Đặt `APP_URL=file:///.../exports/SEVAGO-Worker-SingleFile-v1.7.html` để chạy trực tiếp bản standalone.

Đã đo ở Browser Zoom 100%, Chromium và Firefox local:

| Viewport | Chiều cao vùng ảnh hợp lệ |
| --- | --- |
| 1024 × 600 | 108px |
| 1280 × 720 | 146px |
| 1366 × 768 | 184px |
| 1920 × 1080 | 515px |

Các số trên là fixture kiểm thử có đủ MO/Bag Type/hàm lượng/màu/BOM, không phải kích thước ảnh hardcode. Đã kiểm tra cùng bề rộng nhưng đổi chiều cao, ảnh landscape/portrait, no-image/broken decode/alternate fallback, gallery, nút zoom, pinch, dữ liệu sản xuất bất biến, Timer tick không dịch Action Bar, OFF, Drawer/hướng dẫn và portrait.

Pinch được kiểm thử bằng hai touch contacts qua Chromium CDP; Firefox kiểm tra hợp đồng Pointer Events bằng sự kiện tổng hợp và nút zoom/pan. Chưa kiểm thử phần cứng touchscreen Linux; CI Ubuntu hiện có được bổ sung bộ adaptive theo matrix Firefox/Chrome/Edge, chưa có CI run mới từ bản local này.

Không đưa ảnh sản phẩm giả vào app. Các SVG có chữ TEST chỉ nằm trong test fixtures để kiểm tra tỷ lệ / crop / decode, không phải hình ảnh sản xuất.

Probe skill đã chạy trên trang đăng nhập hiện tại: báo màu placeholder cũ có tương phản 2.43:1 và scrollbar 8px khác mẫu skill. Đây là các thành phần có sẵn ngoài phạm vi ảnh Bag Detail, được giữ nguyên theo yêu cầu không redesign app. Kiểm thử Bag Detail trực tiếp dùng bộ Playwright riêng và ảnh chụp ở `/tmp/adaptive-*`.

### Kết quả cuối

Bộ adaptive đã qua trên Chromium và Firefox, cả HTTP local lẫn HTML single-file v1.7. Portable boot/persistence/ON→PAUSE offline đã qua, 15 modules, không request mạng ngoài. Regression đã qua: Execution V6 (8 states), Bag Information Drawer, Work Center, MES Bag data, Smart Scan/Quick Receive, motion và semantic actions. Script runtime trong thư mục Portable đã được đối chiếu byte-for-byte với source và ZIP có module mới. Không có lỗi Console trong các bộ kiểm thử đạt này.
