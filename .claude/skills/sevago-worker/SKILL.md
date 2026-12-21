---
name: sevago-worker
description: Quy tắc và quy trình làm việc của dự án SEVAGO Worker Execution App (MES cho công nhân, màn cảm ứng 1024×600, luồng IN → ON → PAUSE → OFF → OUT). Dùng skill này cho MỌI việc trong repo này - sửa giao diện, sửa lỗi, thêm user story (US-xx), đổi trả Đá / Finding, Bag, Work Center, bàn phím ảo, quét mã, cân MC, đăng nhập trạm, dữ liệu demo, chạy test, đóng gói Portable / file HTML để demo - kể cả khi người dùng chỉ gửi ảnh chụp màn hình, nói "sao lỗi UI rồi", "run dev", "xuất file html" hoặc gọi skill ui-ux / ui-ux-pro-max. Đọc trước hai skill UI đó vì quy tắc ở đây được ưu tiên.
---

# SEVAGO Worker Execution App

Prototype MES cho công nhân xưởng trang sức: chạm bằng tay, hay đeo găng, đứng ở máy trạm 1024×600. Mục tiêu là công nhân làm đúng mà không phải suy nghĩ. MES, Kho, MC và cân đều là mô phỏng.

## Nguyên tắc làm việc

- **Trả lời bằng tiếng Việt, ngắn, dễ hiểu.** Người dùng thường gửi ảnh và một câu ngắn. Tìm nguyên nhân, sửa luôn, rồi nói đã đổi gì và thử ở đâu.
- **Không thiết kế lại màn đã chốt.** Sửa đúng chỗ được yêu cầu; thấy vấn đề khác thì báo, không tự làm.
- **Không tự đặt quy tắc nghiệp vụ.** Tài liệu thiếu hoặc mâu thuẫn thì chọn cách an toàn cho demo, đánh dấu `demo-config`, ghi vào mục "Cần BA xác nhận" của tài liệu tính năng và báo người dùng.
- **Nói thật.** Phần mô phỏng phải nói là mô phỏng; test nào chưa chạy hay đang lỗi thì nói rõ. Bỏ một tính năng cũ khi thay form thì phải báo.
- **Chỉ commit / push khi được yêu cầu.** Repo là công khai: không đưa thông tin cá nhân, dữ liệu sản xuất hay mật khẩu thật vào.
- **Có thể có người hoặc AI khác sửa cùng lúc.** Xem `git status` và nội dung hiện tại trước khi sửa; không hoàn tác thay đổi không phải của mình.

## Kỹ thuật

- HTML / CSS / JavaScript thuần. Script thường gắn vào `window.Sevago`, không module, framework, thư viện runtime hay bước build: app phải chạy khi mở thẳng file HTML, không cần mạng.
- `app.js` giữ state, sự kiện và điều hướng; `src/*.js` giữ quy tắc và phần dựng HTML. Tìm file theo bảng trong `docs/ARCHITECTURE.md`.
- State nằm ở Local Storage, khóa `sevago-mes-worker-demo-v3`. Thêm trường hay dữ liệu mẫu thì phải bổ sung cho state cũ trong `src/core.js`, nếu không người đang demo sẽ bị thiếu.
- Mọi thay đổi nghiệp vụ đi qua `commit()` / `Services.api.transact`: có kiểm tra quyền, chống chạm đúp và khôi phục khi lỗi.
- Quyền công nhân khai báo ở `src/mock-data.js`. Thêm nhân viên hoặc trạm demo thì kiểm tra họ đi được hết IN → OUT (`tests/demo-stations.mjs`).

## Giao diện

| Việc | Quy tắc |
|---|---|
| Khung | 1024×600, zoom 100%, Firefox và Chromium. Trang không cuộn; nội dung dài cuộn trong vùng của nó |
| Vùng chạm | ≥ 44px. Nút chính 64px ở thanh thao tác Bag Detail và đăng nhập, 56px ở chân popup (chân 68px) |
| Responsive | Sửa ở `responsive.css` (nạp cuối). Chạy `tests/responsive-audit.mjs`; danh sách lỗi đã gặp trong `docs/RESPONSIVE_AUDIT.md` |
| Chữ | Be Vietnam Pro, ≥ 14px. Dùng token `--worker-*` trong `worker.css` vì có hai cỡ chữ (chuẩn và lớn) |
| Màu | Token trong `styles.css`, chính `#07554b`. Không viết mã màu mới |
| Popup | Không chồng popup. Header và footer cố định, nội dung không bị footer che |
| Bàn phím ảo | Không che ô đang nhập, không làm form nhảy. Bàn phím số nổi cạnh ô, bàn phím chữ nằm sát đáy |
| Câu chữ | Nói việc cần làm tiếp theo. Không hiện lỗi kỹ thuật, tên module hay API cho công nhân |
| Ngõ cụt | Nút bị khóa hoặc báo lỗi phải nói lý do và lối ra ("Báo Tổ trưởng…") |

Sửa xong phải chụp màn ở 1024×600 và tự nhìn ảnh; test đạt vẫn có thể để nút bị khuất.

### Dùng cùng hai skill UI

`ui-ux` và `ui-ux-pro-max` viết cho dự án chung, nên chỉ lấy ý tưởng và checklist:

- Giữ token, font và component có sẵn. Không dùng bảng màu, font, Tailwind, shadcn, GSAP hay font tải từ mạng mà chúng gợi ý.
- Đo ở 1024×600 (thêm 1280×720), không cần 375px hay dark mode.
- Sửa lỗi hoặc chỉnh nhỏ thì làm luôn, bỏ qua bước brief và wireframe. Chỉ vẽ wireframe khi làm màn mới hoàn toàn hoặc người dùng yêu cầu.
- Dùng `ui-ux-pro-max` để tra cứu UX, ví dụ: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "touch target spacing" --domain ux`. Không dùng `--persist`, tránh tạo design system thứ hai.

## Quy tắc nghiệp vụ hay bị sai

- Mỗi công nhân chỉ ON một Bag. Xem Bag khác không được đổi Bag đang chạy hay Timer.
- PAUSE, ON, OFF, OUT không tự xảy ra, trừ khi tài liệu ghi rõ (khai báo đổi trả khi đang ON thì tự PAUSE). Gửi phiếu không tự ON lại.
- Trạng thái phiếu đổi trả và trạng thái Bag độc lập với nhau.
- Finding chỉ Tổ trưởng khai báo. Đá: Tổ trưởng, hoặc công nhân ở Stone check / Repair.
- Không quy đổi trọng lượng của nguồn; hiển thị theo `Sevago.Format`.
- OUT tùy Work Center: không cân + thẻ MC (Wax), dữ liệu cân MC (Stone check), cân tại trạm (Gia công, Đúc máy).

Chi tiết theo tính năng: `docs/EXCHANGE_US12.md`, `docs/WORK_CENTER_CONFIG.md`, `docs/PAUSE_CENTER.md`, `docs/STONE_AND_MC_V6.md`, `docs/LOGIN_V7.md`, `docs/WEIGHT_UNIT.md`.

## Bảo mật

- Không lưu mật khẩu hay thông tin xác thực nhạy cảm vào Local Storage hoặc log. Không tự đăng nhập lại công nhân đã đăng xuất.
- Mã nhân viên mẫu, nút mô phỏng và tài khoản demo chỉ hiện trong Chế độ thử (`demoMode()`).
- Kiểm tra quyền ở frontend chỉ để hướng dẫn; production phải kiểm tra lại ở backend.
- Dev server chỉ bind `127.0.0.1`.

## Quy trình

1. Đọc tài liệu tính năng và code liên quan, rồi sửa.
2. Sau khi sửa CSS / JS: `python3 .claude/skills/sevago-worker/scripts/refresh_hashes.py`. Thiếu bước này trình duyệt giữ bản cũ.
3. Chạy test liên quan trên cả Chromium và Firefox, xem ảnh màn đã đổi. Cách chạy và các lỗi cũ: [references/testing.md](references/testing.md).
4. Cập nhật tài liệu tính năng và `CHANGELOG.md`.
5. Đóng gói khi người dùng cần demo hoặc tính năng đã xong: [references/release.md](references/release.md).

Chạy thử: `python3 -m http.server 4173 --bind 127.0.0.1`, mở `http://127.0.0.1:4173`. Có thể đã có server chạy sẵn, kiểm tra trước.

Demo: ở màn đăng nhập chạm trạm rồi chạm tên. Kịch bản, Bag và mã mẫu nằm trong `docs/EXCHANGE_US12.md`.
