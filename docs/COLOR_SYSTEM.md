# Hệ thống màu ngữ nghĩa

Giao diện trung tính, màu chỉ dùng để báo trạng thái, Brand làm điểm nhấn. Màu không phải tín hiệu duy nhất: mọi trạng thái vẫn có chữ, icon hoặc số bước.

## Token (`styles.css`)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--brand` | #07554B | Logo, tab đang chọn, hành động chính |
| `--background` | #F3F4F6 | Nền trang, khối thông tin phụ |
| `--surface` | #FFFFFF | Thẻ, header, popup |
| `--border` | #D1D5DB | Viền |
| `--border-input` | #9CA3AF | Viền ô nhập |
| `--text` | #1F2937 | Chữ chính, số liệu |
| `--text-secondary` | #64748B | Chữ phụ trên nền trắng |
| `--text-secondary-strong` | #475569 | Chữ phụ chung (`--muted`), đạt AA cả trên nền xám và nền màu nhạt |
| `--processing` / `-bg` | #1D4ED8 / #DBEAFE | Đang gia công, chuẩn bị |
| `--success` / `-bg` | #15803D / #DCFCE7 | Hoàn thành, OK, thiết bị sẵn sàng |
| `--warning` / `-bg` | #B45309 / #FEF3C7 | Tạm dừng, chờ bàn giao, cảnh báo |
| `--warning-strong` | #92400E | Chữ amber trên nền có tô màu |
| `--danger` / `-bg` | #B91C1C / #FEE2E2 | Lỗi, NG, hành động nguy hiểm |

Viền nhạt: `--brand-border`, `--processing-border`, `--success-border`, `--warning-border`, `--danger-border` (trộn 30–35% với trắng).

## Áp vào thành phần (`semantic.css`)

| Thành phần | Quy tắc |
|---|---|
| Header | Nền trắng, icon và nút nhân viên trung tính |
| Tab trạng thái | Tab đang chọn Brand, còn lại xám |
| Stepper | Xong = xanh lá, đang làm = xanh dương, tạm dừng / chờ = amber, chưa tới = xám, bước kế tiếp = viền Brand |
| Thông tin Bag | Trung tính; Số lượng / Trọng lượng nền xám nhạt, số màu đen |
| Ảnh sản phẩm | Nền trung tính, tab ảnh đang chọn Brand |
| Khung trạng thái + Timer | ON / chuẩn bị xanh dương; PAUSE / chờ / OFF amber; OUT xanh lá; còn lại trung tính |
| Nút phụ | Viền trung tính |
| Nút chính | IN, Bắt đầu, ON, OFF, OUT: Brand. PAUSE: Amber. Từ chối / xóa: Đỏ |
| Badge | Theo trạng thái ở trên |
| Checklist | OK xanh lá, NG đỏ, chưa kiểm xám |
| Dải trạng thái thiết bị | Sẵn sàng xanh lá, có vấn đề amber / đỏ |

## Kiểm tra

`tests/responsive-audit.mjs` đo tương phản mọi chữ hiển thị (AA: 4.5, chữ lớn 3) trên 102 cảnh × 8 kích thước × 2 cỡ chữ. Kết quả 23/12/2026: 0 lỗi ở Chromium và Firefox.

Ảnh Before/After 1024×600: `docs/screenshots/semantic-colors/`.
