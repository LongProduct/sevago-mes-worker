# Đóng gói để demo

```bash
python3 scripts/build_portable.py
```

Tạo trong `exports/`:

- `SEVAGO-Worker-SingleFile-v<bản>.html`: một file, chép sang máy trạm là chạy. Đưa file này khi người dùng xin "file html để demo".
- `SEVAGO-Worker-Portable-v<bản>.zip`: bản đầy đủ có file khởi động.

Số bản nằm ở `VERSION` trong `scripts/build_portable.py` và phải khớp thẻ `<meta name="sevago-build">` của `index.html`. Không ghi đè bản cũ; đổi số bản khi phát hành bản mới.

Sau khi đóng gói, kiểm tra trên **bản đóng gói**, không phải mã nguồn. Giải nén zip ra thư mục tạm rồi chạy trên cả hai trình duyệt:

```bash
APP_URL="file:///<thư mục tạm>/SEVAGO-Worker-Portable/app/index.html" BROWSER=firefox node tests/portable.mjs
```

Chạy `portable`, `demo-stations`, `exchange` cho cả zip và file HTML.

Bản đóng gói không chứa `.git`, `.github`, `.claude`, test, tài liệu phát triển, cache hay thông tin xác thực.

Nhắc người dùng: dữ liệu lưu riêng theo từng máy và trình duyệt; bấm F11, zoom 100%; trước khi demo lại thì chọn **Tồn mẫu** trong Chế độ thử → Đổi trả.
