# Demo layout đầy đủ · 21/12/2026

## Mở bản đánh giá

Dev: `http://127.0.0.1:4173/?demo=full`.

Chọn trạm Stone Check hoặc nhập `stone.demo` / `123456`, rồi mã công nhân `02468`. Mở Bag đầu danh sách **SO-261100037**.

Đường `?demo=full` dùng storage riêng `sevago-mes-worker-demo-v3:layout-full-v1`, không đọc/ghi phiên ở URL thường hoặc legacy storage. Mock session registry cũng tách namespace để đăng nhập bộ layout không kết thúc phiên hệ thống/nhân viên ở URL thường. Phiên mới/reset Demo ở URL thường cũng khởi tạo bộ layout Stone Check đầy đủ theo yêu cầu mới. Phiên đã lưu vẫn giữ trạm, dữ liệu và Timer; không tự reset để đổi bộ dữ liệu. Các bộ Wax/B4/US12 cũ tiếp tục có trong cấu hình và dùng cho test nghiệp vụ/empty/error chuyên biệt.

## Dữ liệu mặc định

| Trường | Giá trị |
| --- | --- |
| Loại Bag | SALES_ORDER |
| Bag | SO-261100037 |
| Item | GY11RG033096A00A00CZWW3CZWW3012 |
| Item cũ | RG033096-18KW |
| Tên | Nhẫn vàng đính đá |
| Hàm lượng / màu | 18K / Trắng |
| Số lượng / cân IN | 20 chiếc / 12.5000 Lượng |
| MO | MO-261200128, 20 sản phẩm |
| Xưởng / Line | Xưởng sản xuất / Line 01 |
| Công đoạn / WC | Stone Check / WC-0137 |
| Gia công | Khởi tạo00:12:35, tiếp tục chạy khi ON |
| Tiêu chuẩn | 00:30:00 |
| PAUSE / Pending đã ghi nhận | 00:03:18 /00:05:20 |

Thời gian chờ dùng đúng mô hình hiện tại: `pauseMs=518000`, `pendingMs=320000`, `legacyWaitMs=0`; `Core.waitTimes` tách PAUSE198000 và Pending320000. Không thay công thức Timer. Reload và chọn lại cùng scene giữ dữ liệu đang lưu, không ghi đè runMs/runSince/startedAt.

BOM, lịch sử cân IN, kỹ thuật, ghi chú và lịch sử thực thi có dữ liệu Demo. OFF/OUT của Bag đang ON hiển thị **Chưa OFF / Chưa OUT**, không bịa thời điểm hoàn thành tương lai để lấp dữ liệu.

## Sáu ảnh local

`assets/products/layout-ring/` có ba góc3D và ba frame4D của **cùng một mô hình nhẫn**. Render gốc bằng `scripts/render_demo_ring.mjs`: shank3D, đá chủ chia facet, đá hai vai, góc camera và ánh sáng. WebP1000×1000, không tải CDN/ảnh stock; không phải ảnh placeholder hay ảnh được gán nhãn lại từ sản phẩm khác.

Nhóm4D là ba khung góc mô phỏng turntable để kiểm thử gallery, không phải dữ liệu máy scan4D hoặc ảnh kỹ thuật MES. UI/Drawer ghi rõ Demo; metadata `viewType` gắn trực tiếp vào từng asset. Chỉ có hai tab3D/4D; mỗi tab có vuốt/fullscreen/zoom.

## Các tình huống

Chân trang **Chế độ thử** → **Bộ dữ liệu đầy đủ · từng tình huống độc lập**:

- Đầy đủ · ON, có mã dài và sáu ảnh.
- PAUSE, giữ thời gian gia công và tăng thời gian dừng.
- Vượt tiêu chuẩn, semantic warning theo rule hiện có.
- Số lượng lớn200 chiếc, MO Demo riêng200 sản phẩm, BOM tính theo qty.
- Có SER đổi trả đá, đã phân bổ và đang Chờ cấp; không giả là MC đã giao thực tế.

Bank là các scene Demo độc lập, không đưa nhiều Bag ON vào cùng registry thực thi. Khi chuyển scene, lưu snapshot scene cũ rồi đưa scene mới vào registry; không chuyển quyền Bag hoặc thay quy tắc Multi-ON. Kho mẫu gồm phần tồn đã dành cho SER khởi tạo; lượng khả dụng của các test US12 cũ vẫn giữ nguyên.

## Tách khỏi Production

`src/demo-layout-data.js` sở hữu fixture/master/ảnh mẫu riêng. Chỉ seed khi `demoFullLayout=true`, Demo Mode bật và thiết bị là Demo. Production import bỏ qua expand/enrich, seed Bag/MO/phiếu và request/quan hệ mẫu; không bổ sung trường thiếu trên Bag MES thật. Thiết bị chưa có trạng thái không được tự báo Connected. Nếu registry đã có SO-261100037 không thuộc profile Demo, không seed thêm record trùng mã.

Ảnh lưu ở `demoImages`, không ghi đè `image/images` chính thức. Production không lấy media Demo, không đưa Bag/phiếu của profile vào phạm vi công nhân. Nếu Production thiếu ảnh/định mức thì tiếp tục thể hiện dữ liệu thật hoặc trạng thái thiếu theo UI hiện hành. Các adapter thật MES/Kho/cân chưa được tích hợp trong prototype; không mô tả profile này là dữ liệu Production.

## Tệp

- `src/demo-layout-data.js`: bank, master, media, initializer và chọn scene.
- `src/services.js`: namespace mock session registry, giữ nguyên logic xác thực.
- `src/core.js`: namespace storage và phạm vi profile Demo, gọi seed đã guard.
- `src/product-images.js`: lấy media profile qua adapter Demo trước fallback ảnh cũ; giữ ưu tiên ảnh chính thức.
- `src/execution-config.js`: org Demo của fixture, không sửa master WC chung.
- `src/execution-view.js`: dữ liệu tham chiếu Demo/nhãn Chưa OFF-OUT có nghĩa; không bịa sự kiện.
- `app.js`: defaults phiên mới và entry scene trong panel Demo hiện có.
- `three-column.css`: row mã dài dùng chiều cao tự nhiên; cân/qty và material cùng thấy tại1024×600.
- `scripts/render_demo_ring.mjs`, `assets/products/layout-ring/`, `assets/products/SOURCES.md`: render và nguồn tài sản.
- `tests/demo-layout.mjs`, `tests/portable.mjs`, `tests/exchange.mjs`: kiểm thử bộ dữ liệu, offline và bộ đếm request theo dữ liệu mới.

## QA

Chromium/Firefox trên macOS tại1024×600: đúng các giá trị; không dấu — trong cột giữa; hai tab/3 ảnh mỗi tab, decode cả6 ảnh, vuốt/preview/zoom; Timer tăng; PAUSE→form20 sản phẩm→hủy→RESUME giữ startedAt; năm scene; material hiển thị đủ; không page overflow/console error; dữ liệu phiên URL thường nguyên byte; reload không ghi đè Bag; seed/media/scope bị chặn khi Production Mode.

Single-file Portable cũng chạy bài full demo từ `file://...?demo=full`, gồm toàn bộ6 ảnh đã nhúng, không cần thư mục ảnh ngoài. Bộ kiểm thử Portable hiện có xác minh boot offline, login2 lớp, đổi người, ON→PAUSE, persistence/restart/reset và không request mạng.

Ảnh: [Chromium](screenshots/full-demo/chromium-1024x600.png), [Firefox](screenshots/full-demo/firefox-1024x600.png). Chưa chạy Linux cho cập nhật này.
