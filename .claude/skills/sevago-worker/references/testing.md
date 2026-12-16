# Test

Test là các file Playwright trong `tests/`, chạy bằng Node, không cần dev server.

```bash
S=.claude/skills/sevago-worker/scripts
bash $S/regression.sh chromium exchange exchange-ux     # vài bộ
bash $S/regression.sh firefox                           # tất cả, khoảng 10–20 phút: chạy nền
SHOT_DIR=/tmp/shots node tests/exchange-ux.mjs          # kèm ảnh, cần APP_URL hoặc server 4173
```

- `APP_URL` đổi địa chỉ (trang, bản Portable, file HTML); `BROWSER` là `chromium` hoặc `firefox`. Log: `/tmp/sevago-tests`.
- Không sửa file app khi test đang chạy: kết quả sẽ lẫn bản cũ và mới.
- Không có Playwright thì đặt `PW_PACKAGE` trỏ tới `package.json` của nó.

| Sửa phần | Chạy |
|---|---|
| Đổi trả Đá / Finding | `exchange`, `exchange-ux`, `my-requests` |
| Đăng nhập, trạm, nhân viên demo | `demo-stations`, `login-field`, `auth-keyboard`, `core` |
| Chuyển động, thông tin màn Bag | `motion-ui`, `execution-v6`, `adaptive-image` |
| Bàn phím ảo | `numeric-keypad`, `keyboard-docked`, `auth-keyboard`, `exchange-ux` |
| Quét mã | `scanner-panel`, `smart-scan`, `demo-scanner` |
| Danh sách Bag | `task-list`, `task-list-business` |
| Màn thực thi, PAUSE, OFF | `execution-v6`, `pause-center`, `other-actions`, `receiving-pause`, `off-checklist` |
| `src/mock-data.js`, `src/core.js` | `core` và tất cả |

## Lỗi có từ trước (16/12/2026)

14 bộ dừng ở các dòng dưới trên cả hai trình duyệt, vì test viết cho giao diện đời cũ. Chúng dừng sớm nên phần sau chưa được kiểm tra. So cả **số dòng**: dừng ở dòng khác là lỗi mới.

`business-v6:102` · `edge-cases:30` · `execution-v4:153` · `flows:33` · `header-worker:229` · `list-batch-off:26` · `list-compact:100` · `login-scan:289` · `mes-data:89` · `motion-actions:208` · `system-menu:96` · `work-center:202` · `worker-switch:312` · `worker-ux:26`

Không sửa test cho đạt bằng cách bỏ kiểm tra. Sửa được bộ nào thì xóa khỏi danh sách này.
