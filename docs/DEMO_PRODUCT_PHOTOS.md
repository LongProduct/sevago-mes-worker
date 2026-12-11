# Local Demo Product Photography — Portable v1.8

## Dữ liệu

Bổ sung 8 ảnh WebP chụp sản phẩm thực tế, dung lượng tổng **423,242 bytes** (~413 KiB), tại `assets/products/`. Gồm nhẫn vàng trắng 750/18K, mặt dây vàng, bông tai, vòng tay trong quá trình chế tác và các mẫu sáp Wax có vị trí gắn đá. Tác giả Mauro Cateb; nguồn Wikimedia Commons, giấy phép và các thay đổi kích thước được ghi đầy đủ trong [SOURCES.md](../assets/products/SOURCES.md) và [manifest.json](../assets/products/manifest.json).

Ảnh vuông / dọc được tạo bằng resize + đặt nguyên ảnh giữa canvas trắng khi cần; không crop hoặc kéo méo chi tiết sản phẩm. Không dùng AI tạo ảnh. Các ảnh mẫu không chứng nhận hàm lượng hoặc thiết kế của Item MES hiện tại. Nhãn 18K của dữ liệu synthetic là fixture UI; ảnh nhẫn và vòng tay có mô tả nguồn 750 gold, ảnh mặt dây được nguồn mô tả là gold nhưng không xác nhận assay.

## Các ca có thể thử

| Work Center / Bag | Ca ảnh |
| --- | --- |
| Wax · K6F-F1821736-01935 | Nhiều ảnh: mẫu sáp ngang + mẫu sáp vuông |
| Wax · K6F-F1821736-01842 | Một ảnh vuông |
| Wax · K6F-F1821736-01787 | Một ảnh dọc |
| Wax · K6F-F1821736-01249 | Không có ảnh |
| Wax · K6F-F1821736-01208 | Ảnh lỗi / fallback |
| B4 · 381746431 | Nhẫn vàng 18K, hai tỉ lệ ảnh |
| B4 · 381746432 | Mặt dây vàng |
| B4 · 381746433 | Bông tai |
| B4 · 381746446 | Fixture Vòng tay |

9/11 Bag Wax mặc định có ảnh hợp lệ. Bộ B4 chủ yếu có ảnh theo tên loại sản phẩm; giữ ca thiếu ảnh / lỗi (`381746440` / `381746441`). Không đổi mã Bag, số lượng, cân, trạng thái hoặc clocks. Chỉ tên hiển thị của fixture synthetic `381746446` là Vòng tay để kiểm thử đúng loại ảnh; không áp dụng lên dữ liệu có `nameSource: mes` hoặc đã có ảnh chính thức.

`broken-demo.webp` là file local cố ý không decode được, không phải ảnh sản phẩm. Link lỗi này thực sự đi qua image error handler, nhưng server trả file local nên không tạo request 404 / CDN hoặc phụ thuộc Internet. Danh sách ảnh hợp lệ không dùng file này.

## Nguồn dùng chung và bảo vệ dữ liệu MES

- `Mock.demoProductPhotos` / `Mock.demoMedia` là catalog ảnh Demo dùng chung, suy ra đúng loại sản phẩm từ Bag; không gán nhẫn cho sản phẩm chưa rõ loại. Bag ở Wax dùng mẫu sáp.
- `ProductImages.media/items` là bộ phân giải dùng chung cho Bag Detail, Bag Information và Image Preview. Ảnh chính thức trong `bag.images` / `bag.image` **luôn ưu tiên**, kể cả khi ảnh đó lỗi; không thay bằng ảnh mẫu.
- Catalog chỉ bật khi `settings.demoMode === true` và trạm có `demo: true`. Tắt Demo Mode hoặc trạm không phải demo không nhận ảnh mẫu. Tái sử dụng Demo Mode hiện tại; không tạo quyền, API hay Business Rule mới.
- Ảnh mẫu có nhãn **Ảnh mẫu Demo**; Drawer có tác giả / giấy phép và ghi rõ không phải ảnh kỹ thuật MES.
- Ảnh mẫu không được ghi đè vào trường ảnh chính thức của Bag. Reload phiên cũ chỉ bổ sung cấu hình hiển thị, không reset dữ liệu sản xuất.
- Migration metadata Wax cũ được điều chỉnh để giữ nguyên `bag.image` đã lưu thay vì xóa ảnh chính thức.

Các màn hình hiện có không hiển thị ảnh sản phẩm (chỉ hiển thị mã / tên) giữ nguyên. Hình đá trong BOM dùng nguồn ảnh đá riêng, không thay bằng ảnh trang sức.

## Responsive và tương tác

Giữ layout adaptive v1.7: flexible track + container query theo chiều cao panel, contain, placeholder gọn. Không thay Header, Stepper, Timer, Action Bar hoặc State Machine. Nhãn ảnh dùng overlay không tăng chiều cao section. Drawer tái sử dụng component ảnh; chạm ảnh mở viewer toàn màn hình và chuyển nhiều ảnh như trước.

## Portable / Pages / Offline

- Folder Portable và ZIP v1.8 chứa **toàn bộ assets/products/**, gồm ảnh, ca lỗi, nguồn và giấy phép.
- Single HTML v1.8 chuyển các đường dẫn ảnh local trong catalog thành data URL và nhúng attribution. Copy riêng HTML sang thư mục trống vẫn có ảnh; không cần assets, Node, Python hoặc CDN.
- Source và folder dùng `assets/products/...` tương đối, không bắt đầu bằng `/`, phù hợp GitHub Pages dưới repository path. Không gọi Commons trong runtime; Internet chỉ được dùng ở bước lấy ảnh cho dự án.

## File thay đổi

- `assets/products/*`: ảnh local, manifest, sources và ca decode lỗi.
- `src/mock-data.js`: catalog và mapping Demo; bảo toàn trường ảnh chính thức.
- `src/core.js`: bật mặc định Demo Mode trong prototype, giữ nguyên giá trị false đã cấu hình.
- `src/product-images.js`: phân giải official/demo, nhãn Demo, renderer Info dùng chung.
- `src/execution-view.js`, `app.js`: truyền context Demo tới component ảnh.
- `execution.css`: nhãn ảnh và thumbnail trong Info, không đổi layout chính.
- `scripts/build_portable.py`: copy ảnh, nhúng single HTML và đóng gói v1.8.
- `tests/demo-product-photos.mjs`: ảnh thật, source sync, mode guards, thiếu/lỗi, 4 viewport × 5 trạng thái.
- Các test adaptive / Work Center / Info được cập nhật đúng ảnh Demo mới.

## Kiểm thử

`node tests/demo-product-photos.mjs`; Firefox: `BROWSER=firefox node tests/demo-product-photos.mjs`. `APP_URL` có thể trỏ HTTP hoặc file HTML offline.

Bộ ảnh kiểm tra IN / ON / PAUSE / OFF / OUT tại 1024×600, 1280×720, 1366×768, 1920×1080 (20 tổ hợp), ảnh vuông / ngang / dọc, nhiều ảnh, liên kết cùng nguồn giữa Detail / Info / Preview, placeholder, ảnh decode lỗi, official-image precedence và Demo-disabled/production-station guards. Không cho phép request ảnh ngoài origin hoặc lỗi Console. Giữ các bộ regression Core, Work Center, MES data, Bag Information, Execution và Portable.

### Kết quả cuối

Đã qua trên Chromium và Firefox local: 20 tổ hợp viewport × state cho mỗi engine; đồng bộ Info/Preview; no-image/broken-image; Demo/production guards. HTML standalone được copy riêng sang /tmp (không có thư mục assets), bật browser-context offline và vẫn qua bộ ảnh. Folder Portable đã qua boot + ON/PAUSE + session recovery + zero network requests. Đã đối chiếu byte-for-byte toàn bộ assets được đóng gói; kiểm thử repository subpath `/published-demo/assets/products/...` mô phỏng URL GitHub Pages. Không phải một lần publish/CI Linux mới. Regression Core, MES data, Work Center, Bag Info, Execution V6 và adaptive image đã qua.
