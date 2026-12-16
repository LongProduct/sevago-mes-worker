# Worker-first UX · Test Report

Ngày: 16/12/2026. Browser Zoom 100%. Runtime source: nhánh `codex/worker-first-ux-20261216`, commit `608ccb1`.

## Kết quả local

| Bộ kiểm thử | Chromium macOS | Firefox macOS |
| --- | --- | --- |
| Worker UI: 14 captures, hai chế độ, 4 viewport, Bag bất biến, reload và per-worker settings | PASS | PASS |
| Forms: 26 captures gồm 8 trạng thái, cân/đổi trả/cấp/Solder/phát sinh/đổi bể/MC, checklist, batch nhận | PASS | PASS |
| IN, API lỗi, offline, duplicate, Quick Receive và PAUSE → business form → RESUME → OFF → OUT | PASS | PASS |
| Authentication keyboard: nhập tài khoản/mật khẩu, masking, không che field, error, Reduced Motion | PASS | PASS |
| Portable 1.9 `file://`: 16 modules, offline ON → PAUSE, khôi phục phiên, không request mạng | PASS | PASS |

Regression Chromium: `core`, `mes-data-core`, `off-checklist`, `worker-switch`, `numeric-keypad`, `weight-unit`, `list-batch-off`, `header-worker`, `list-compact`, `execution-v6`, `bag-info`, `work-center` đều PASS.

Work Center kiểm tra Wax, Stone, trạm người + máy/SETUP, cấu hình thiếu và 630 Bag. Validation, giám sát MC, cân đầu vào/đầu ra theo từng WC được giữ nguyên. Các assertion giao diện cũ về label/chiều cao/cỡ chữ đã được cập nhật tương ứng tại các suite đã chạy; assertion nghiệp vụ giữ nguyên.

## Audit định lượng

| Probe | Trước | Sau Standard / Large |
| --- | --- | --- |
| Mẫu text <14px trong 12 captures cùng luồng | 167 | 0 |
| Mẫu control <44px trong 12 captures cùng luồng | 21 | 0 |
| Sau cập nhật: 40 captures mỗi browser local | — | 0 mẫu chữ <14px, 0 control <44px, 0 lỗi contrast được probe phát hiện |
| Timer | cỡ rải ở các state | 64px / 72px, 700, tabular numbers |
| Metrics | cỡ rải | 32px / 36px, 700 |
| Action Bar | 68px | 72px, nút chính 64px, trong viewport |
| Bag row | 56px | 60px / 64px |

Số đếm là các mẫu có thể lặp giữa màn hình. Probe contrast kiểm tra text visible trên nền CSS kế thừa; native disabled controls được miễn trừ, chữ lớn áp dụng ngưỡng 3:1, chữ thường 4.5:1. Không dùng probe để chứng nhận ảnh sản phẩm hoặc toàn bộ WCAG.

Các viewport: 1024 × 600, 1280 × 720, 1366 × 768, 1920 × 1080. Có kiểm tra mất focus/pressed, `prefers-reduced-motion`, mã Bag Wax dài và các touch target khác trên Header.

## Linux CI

- Lượt đầu: [Chromium + Firefox · Ubuntu 24.04 · PASS](https://github.com/LongProduct/sevago-mes-worker/actions/runs/49705927599), source `2a8f63e`.
- Lượt kiểm tra cuối source `608ccb1`: [Worker-first accessibility · PASS](https://github.com/LongProduct/sevago-mes-worker/actions/runs/49706649881). **Chromium Linux: PASS; Firefox Linux: PASS**, cả hai job trên Ubuntu 24.04.
- Workflow `.github/workflows/worker-ux.yml` dùng Node 22, Playwright 1.62.1, Chromium và Firefox Linux, cài browser + system dependencies; lưu ảnh/JSON audit trong artifact.

## Phạm vi bảo toàn

- Không sửa `Core`, services/API, auth/session validation, state machine, Scanner/scale adapter, OFF Checklist logic, Stone/MC transaction logic hoặc mock Bag data.
- Đổi Standard/Large chỉ đổi CSS data attribute và khóa UI preference riêng. Form draft giữ nguyên khi đổi mode và resize. Timer không bị reset.
- Snapshot Bag trước/sau đổi mode không thay đổi; regression worker switch giữ quyền sở hữu, Authentication Session và production clocks.
- Bản Portable chứa cùng source hiện tại, local fonts/images, không cần CDN.

## Giới hạn cần xác nhận thực địa

- Chưa thử trực tiếp trên touchscreen công nghiệp, găng tay hoặc màn có độ sáng thấp ở xưởng.
- Chưa có usability test với công nhân lớn tuổi; cần quan sát mức đọc/chạm và thời gian hoàn thành nhiệm vụ thực tế.
- Preference hiện theo Worker ID trên trình duyệt/thiết bị; chưa đồng bộ profile MES giữa thiết bị.
- Các visual test lịch sử ngoài danh sách đã chạy không được dùng để tuyên bố pass; hợp đồng hiện tại là Worker tokens và bộ audit mới. Pipeline QA Worker riêng không chứng nhận toàn bộ ERP.
