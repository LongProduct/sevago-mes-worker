# Yêu cầu của tôi · đồng bộ Header / Footer (11/12/2026)

Chỉ đổi Header, Footer, nút Back và tiêu đề trang. Danh sách yêu cầu, Request Card, Status Badge, dữ liệu, nghiệp vụ, đăng nhập và phiên công nhân giữ nguyên.

## Header

- Dùng chính `header()` biến thể `list` của Home: Logo SEVAGO, thông tin trạm, Search & Scan Bag, Refresh, Fullscreen, Thông báo, Worker Identity, Account.
- Trang được thêm vào `compact-shell` (như Home và Bag Detail), nên cao 56px và cùng padding, khoảng cách, kích thước. Trước đây trang này dùng header 80px chưa nén.
- Không dùng header của Bag Detail, không tạo header riêng.
- Nút ✕ của Search & Scan bị ẩn khi ô tìm kiếm trống, như ở Home. Quy tắc `[hidden]` trước đây chỉ áp dụng cho `.is-list`.

## Tiêu đề trang

- `pageHeader()`: nút Back dùng chung (`backButton(true)`, 44×44, bo 8px, Arrow Left) và "Yêu cầu của tôi" nằm cùng một hàng, căn giữa theo chiều dọc.
- Đã bỏ nút "Yêu cầu · n" khi đang ở trang Yêu cầu của tôi. Các trang phụ khác giữ nút này.

## Footer

- `footer()` cho view `requests` dùng `systemFooter()` của Home: dải MES / Scanner / Cân có chấm trạng thái, mở Device Center.
- Nút "Chế độ thử" dùng `footerDemo()` chung với Home, cao 36px như Home (`.page-footer`).
- Đã bỏ footer v3 cũ (MES: … · Scanner: … · WC · Seat · Demo Data).

**Version:** `appVersion()` đọc từ `<meta name="sevago-build">` mà bản Portable chèn vào (ví dụ `v1.8`). Khi chạy từ mã nguồn (không có meta) thì dùng nhãn hiện tại của Home là `v3`. Home và Yêu cầu của tôi luôn hiện cùng một giá trị.

**Cần BA xác nhận:** footer của Bag Detail đang ghi `v6`, còn Home ghi `v3`. Đây là nhãn phiên bản giao diện, không phải version của bản build. Có muốn mọi trang đều hiện version build (ví dụ `v1.8`) không?

Test: `tests/my-requests.mjs`.
