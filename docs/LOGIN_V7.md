# SEVAGO Worker Login · Hai lớp xác thực & Đổi nhân viên

Cập nhật 11/12/2026 · Portable v1.4. Bản V7 (10/12/2026, v1.2) chỉ có đăng nhập bằng mã nhân viên. Bản này bổ sung **Authentication Login** (tài khoản + mật khẩu), tách **hai lớp phiên** và tối giản **Đổi nhân viên**. Danh sách Bag, Scan-first, IN rút gọn và các nghiệp vụ khác giữ nguyên.

> Nguyên tắc: một lần xác thực hệ thống, nhiều lần đổi nhân viên trong phiên đó. Ai dùng máy thì tự nhập mã nhân viên của mình.

## 1. Kiến trúc hai lớp

| | Layer 01 · Authentication Session | Layer 02 · Worker Session |
|---|---|---|
| Mục đích | Quyền truy cập hệ thống / Module trên thiết bị | Ai đang trực tiếp thao tác nghiệp vụ |
| Xác thực | Tài khoản + mật khẩu (`Services.auth.systemLogin`) | Mã nhân viên (`Services.auth.loginByCode`) |
| Kiểm tra | Tài khoản, mật khẩu, khóa tài khoản, quyền Module `MES-EXECUTION`, thiết bị (`deviceId`), Site, phạm vi Workcenter | Nhân viên tồn tại, còn hoạt động, quyền `execute`, Workcenter / Seat, **nằm trong phạm vi Layer 01** |
| State client | `state.authSession` = `{id, account, name, deviceId, scope, startedAt, expiresAt}` (không có mật khẩu) | `state.auth` = `{authenticated, workerId, sessionId, authSessionId, shiftId, locked, …}` |
| Thời hạn | `settings.authSessionMinutes` (demo 480 phút) | Đến khi Đổi nhân viên / Đổi ca / Đăng xuất / Layer 01 kết thúc |
| Kết thúc | Đăng xuất hệ thống, hết hạn | Đổi nhân viên, Đổi ca, Đăng xuất hệ thống, hết hạn Layer 01 |

Hai lớp dùng hai biến riêng. Worker Session luôn gắn với một Authentication Session (`authSessionId`). Nhân viên ngoài `scope.wcs` của tài khoản sẽ bị từ chối (mã lỗi `scope`).

**Backend (mock) kiểm tra trên từng giao dịch.** `Services.api.transact` và `Services.api.list` gọi `verify(state)` với sổ phiên giả lập backend (`sevago-mock-mes-sessions`). Sổ này chỉ chứa metadata, không có mật khẩu. Các điều kiện:
- Layer 01 còn tồn tại, chưa kết thúc, chưa hết hạn, đúng thiết bị.
- Layer 02 còn tồn tại, chưa kết thúc, thuộc đúng Layer 01, và **`workerId` khớp với mã mà client gửi lên**.

Vì vậy công nhân B không thể giao dịch dưới phiên của công nhân A, kể cả khi sửa Local Storage. Route guard phía UI (`gate()`) chỉ là lớp tiện dụng, không phải cơ chế bảo mật duy nhất.

## 2. Luồng

```
Lần đầu:     Authentication Login (Bước 1/2) → Worker Login (Bước 2/2) → Danh sách Bag hôm nay → Scan → Detail
Đổi người:   Nút Đổi nhân viên → kết thúc Worker Session → Worker Login (trống) → mã mới → danh sách của người mới
Đăng xuất:   Đăng xuất hệ thống → kết thúc Worker + Authentication Session → Authentication Login
```

Không có màn chào (Welcome) trung gian ở bất kỳ bước nào.

### Route guard (`gate()` trong `app.js`)

| Case | Điều kiện | Màn hình |
|---|---|---|
| 01 | Chưa có / không hợp lệ Layer 01 (kể cả URL trực tiếp, kể cả Local Storage bị sửa thành "đã đăng nhập") | Authentication Login |
| 02 | Có Layer 01, chưa có Layer 02 | Worker Login; không giao dịch được |
| 03 | Cả hai hợp lệ | Danh sách Bag, Scan-first, Detail, nghiệp vụ theo quyền |
| 04 | Layer 01 hết hạn (đồng hồ 1 giây, hoặc backend trả `auth-expired` khi giao dịch) | Khóa nghiệp vụ → Authentication Login, báo "Phiên hệ thống đã hết hạn". **Không OFF, OUT, đổi trạng thái Bag hay reset Timer.** Sau khi đăng nhập lại phải nhập mã nhân viên. |
| 05 | Layer 02 không hợp lệ, Layer 01 còn hợp lệ | Worker Login, không hỏi lại mật khẩu |

## 3. Screen 01 · Authentication Login

Dùng lại Login Layout (35 / 65). Brand Panel bên trái giữ nguyên, thông tin trạm lấy từ cấu hình thiết bị (`Mock.device` + `settings.device*`), không viết cứng.

Form bên phải gồm:
- "Bước 1 / 2"
- **Đăng nhập hệ thống** (27px)
- Mô tả
- **Tài khoản**, **Mật khẩu**: ô cao 56px, chữ 17px, bo góc 8px
- Icon hiện / ẩn mật khẩu và icon bàn phím ảo (vùng chạm 44px)
- Nút **Đăng nhập** (cao 56px, chữ 19px)
- Gợi ý tài khoản demo (chỉ hiện khi bật Demo Mode)

Không có đăng ký, mạng xã hội hay Remember Me.

Trạng thái nút:
- **Default · Focus · Pressed** như Worker Login.
- **Disabled** khi thiếu tài khoản hoặc mật khẩu.
- **Loading** ("Đang xác thực…", có `aria-busy`, chặn chạm đúp và gửi trùng).
- **Error** (viền đỏ, lỗi inline).
- **Success** (hiện 150ms rồi sang Worker Login).

Mật khẩu:
- Chỉ nằm trong ô nhập. Không vào state, Local Storage, Audit hay log.
- Được xóa khỏi ô ngay sau khi đăng nhập thành công, hoặc khi sai tài khoản / mật khẩu.
- Các lỗi khác (mất mạng, thiết bị…) giữ lại mật khẩu để thử lại.

| Mã lỗi | Thông báo |
|---|---|
| `empty` | Nhập tài khoản và mật khẩu. |
| `credentials` | Sai tài khoản hoặc mật khẩu. |
| `module` | Tài khoản chưa có quyền truy cập Thực thi sản xuất. |
| `account-locked` | Tài khoản đang bị khóa. Liên hệ quản trị hệ thống. |
| `device` | Thiết bị chưa được cấp quyền cho tài khoản này. Liên hệ bộ phận IT. |
| `offline` | Mất kết nối MES. Kiểm tra mạng rồi thử lại. |
| `auth-expired` | Phiên hệ thống đã hết hạn. Đăng nhập lại. |
| khác | Lỗi hệ thống. Thử lại hoặc báo quản lý ca. |

### Bàn phím ảo QWERTY (dùng lại `src/keyboard.js`)

- Chỉ mở khi chạm ô nhập hoặc icon bàn phím. Không hiện cố định. Chỉ có một bàn phím tại một thời điểm, và màn hình này không có bàn phím số.
- Có chữ thường (mặc định cho tài khoản và mật khẩu), Shift để gõ hoa, hàng số, phím `.` `-` `_`, Ký hiệu, Dấu cách, ⌫ Xóa, Xóa tất cả, Ẩn.
- **Enter ↵**: ở ô Tài khoản thì chuyển sang ô Mật khẩu; ở ô Mật khẩu thì gửi form.
- Chuyển giữa hai ô không làm mất dữ liệu.
- Vùng xem trước của bàn phím **luôn che mật khẩu** (`••••`), kể cả khi đã bật Hiện mật khẩu.
- **Bố cục khi bàn phím mở (sửa lỗi Layout Shift, 11/12/2026).**
  - Nguyên nhân cũ (`touch.css`): `body.keyboard-open .auth-screen` co chiều cao cả màn hình nên Brand Panel co theo; `.login-form-panel` bị ép `align-items: flex-start` + `padding-top: 12px` nên form dính lên đầu; bước / mô tả / gợi ý bị ẩn; bàn phím đặt `bottom: 48px` nên có dải trống phía dưới; `scrollIntoView` trong `keyboard.js` cuộn thêm trang.
  - Hiện tại: bàn phím là overlay `position: fixed; bottom: 0; left: 0; right: 0` trên màn hình xác thực, không tham gia layout. Layout 35/65, chiều rộng form và Brand Panel giữ nguyên, không ẩn nội dung.
  - `fitAuthForm()` (`app.js`) đo chiều cao thật của bàn phím. Nếu ô nhập / lỗi inline / nút Đăng nhập không bị che thì form đứng yên. Nếu bị che: cả form vừa vùng phía trên bàn phím thì căn giữa trong vùng đó; không vừa thì dịch lên vừa đủ để nút Đăng nhập cách bàn phím 12px, không đẩy ô Tài khoản ra khỏi mép trên. Không hardcode khoảng dịch; dùng `transform`, không scale / zoom.
  - Khoảng dịch không phụ thuộc ô đang focus, nên chuyển Tài khoản ↔ Mật khẩu không nhảy. Đóng bàn phím thì form về vị trí cũ; giữ giá trị và focus.
  - Motion: bàn phím trượt lên 180ms, trượt xuống 160ms, form 180ms; tắt hết khi `prefers-reduced-motion`. Animation chỉ áp dụng trên màn xác thực; các form nghiệp vụ dùng chung bàn phím không đổi.
  - Kiểm thử: `tests/auth-keyboard.mjs` (1024×600, 1280×720, 1366×768, 1920×1080 · Chromium + Firefox).
- Bàn phím vật lý dùng được bình thường. Enter ở ô Tài khoản cũng chuyển sang ô Mật khẩu. Scanner Adapter bỏ qua mọi ô trong `.login-form`, nên mật khẩu gõ nhanh không bị hiểu nhầm là quét mã.

## 4. Screen 02 · Worker Login (LOGIN / SWITCH) và màn khóa (UNLOCK)

Giữ nguyên UI mã nhân viên V7: ô 72px, bàn phím số 3 × 4 (1-9, Xóa, 0, ⌫), nút 56px. Chỉ thay đổi:
- Tiêu đề **Đăng nhập nhân viên**, mô tả "Nhập mã nhân viên để bắt đầu làm việc."
- "Bước 2 / 2" chỉ hiện ở lần đăng nhập đầu sau Layer 01.
- Một dòng nhỏ: "✓ Đã xác thực hệ thống" và nút **Đăng xuất hệ thống**. Không tạo card riêng.
- Ô nhập luôn trống khi mở. Mã đang gõ chỉ nằm trong bộ nhớ.

| Mode | UI | Hành vi |
|---|---|---|
| LOGIN | Có "Bước 2 / 2" và gợi ý mã demo | Tạo Worker Session đầu tiên |
| SWITCH | Giống LOGIN nhưng **không** có bước và **không** có gợi ý mã demo (tránh lộ người vừa dùng máy) | Phiên cũ đã kết thúc. Nhập bất kỳ mã hợp lệ nào, kể cả mã của chính người trước |
| UNLOCK | "Màn hình đã khóa" + nút **Mở khóa** (giữ nguyên) | Chỉ khôi phục phiên của người đang khóa (`create: false`, sai mã thì báo `mismatch`). Không dùng để đổi người. Có nút **Đổi nhân viên** riêng. |

Lỗi mã nhân viên được giữ như bản V7: `not-found`, `inactive`, `station-permission`, `station`, `offline`, `kiosk`, `mismatch`. Bổ sung thêm:
- `scope`: Nhân viên không thuộc phạm vi được cấp quyền của trạm này.
- `worker-session`: Phiên nhân viên không còn hợp lệ.

Lỗi hiển thị inline và mã đã nhập được giữ lại. Không có popup, và không tự quay lại người trước.

### Tài khoản hệ thống trên Worker Login (icon tròn, 11/12/2026)

- Nút chữ "Đăng xuất hệ thống" dưới form **đã bỏ**. Thay bằng icon tài khoản tròn 44 × 44px ở góc trên phải màn hình (top 16px, right 16px), nằm ngoài form, không có nhãn chữ (`aria-label="Tài khoản hệ thống"`), màu #07554B, nền trắng, viền nhạt. Có đủ trạng thái default / hover (chỉ thiết bị có hover) / pressed / menu mở / focus-visible.
- Chạm icon mở popover ngay dưới icon (bottom-end, rộng 220px, cách 8px, bo 8px, bóng nhẹ). Popover chỉ có một mục: icon đăng xuất + "Đăng xuất hệ thống" (cao 44px). Không có thông tin nhân viên, Bag hay ca.
- Đóng popover: chạm lại icon, chạm ra ngoài, hoặc ESC (focus trở về icon). Bàn phím: Enter / Space mở, focus vào mục menu. Popover được bật / tắt tại chỗ, không render lại màn hình, nên mã nhân viên đang nhập được giữ và form không dịch chuyển. Không dùng Modal / Drawer.
- Icon chỉ hiện khi đang ở Worker Login và Authentication Session còn hiệu lực: đăng nhập nhân viên lần đầu, sau Đổi nhân viên, sau Đổi ca. Không hiện ở Authentication Login, cũng không hiện ở màn khóa (màn khóa giữ nút "Đổi nhân viên" như cũ).
- Chỉ đăng xuất khi chọn "Đăng xuất hệ thống". Mục này dùng lại handler `system-logout` cũ (`endSystem`): kết thúc Authentication Session và Worker Session, xoá ngữ cảnh rồi về Authentication Login. Không PAUSE / OFF / OUT, không đổi Bag hay Timer, không có bước xác nhận mới.
- Dòng "Đã xác thực hệ thống" vẫn ở trong form và giữ chiều cao 44px, nên chiều cao form không đổi.
- Ở 1024 × 600, form chiếm gần hết chiều cao, nên khi mở popover (theo đúng spec bottom-end / 8px / item 44px) menu đè khoảng 12px lên góc phải trên của khung ô mã nhân viên. Vùng hiển thị chữ số không bị che; menu đóng khi chạm ra ngoài. Từ 1280 × 720 trở lên không có chồng lấn.
- Kiểm thử: `tests/system-menu.mjs` (4 kích thước × Chromium + Firefox). Ảnh: `docs/screenshots/system-menu/`.

## 5. Đổi nhân viên (tối giản)

Điểm vào:
- Header dùng chung (Danh sách Bag, Bag Detail, Yêu cầu của tôi): một nút gồm tên, dòng **mã · Đổi người** và icon chuyển người bên phải.
- Màn khóa: nút **Đổi nhân viên**.

Luồng (`switchWorker()` → `endWorker()`):
1. Kiểm tra giao dịch đang gửi (`busy`, Batch IN, MC, đang tải danh sách). Nếu có thì báo "Đang lưu giao dịch. Chờ hoàn tất rồi đổi nhân viên." và chưa đổi.
2. Ghi Audit `worker-switch` + `worker-session-end`. Kết thúc Worker Session trên backend.
3. `resetWorkerContext()` xóa toàn bộ ngữ cảnh UI của người trước: Active Bag hiển thị, Bag đang chọn, tìm kiếm, bộ lọc, chọn nhiều, Batch Scan, ngữ cảnh Scanner, xác thực quét, Drawer, form PAUSE, ngữ cảnh nghiệp vụ, lỗi danh sách, toast.
4. Mở thẳng Worker Login (mode SWITCH).

Không có popup xác nhận, card chuyển đổi, danh sách người gần đây, nút Hủy để khôi phục phiên cũ hay màn chào.

Khi người mới nhập mã, hệ thống tạo Worker Session mới và **tải lại danh sách từ MES** (`Services.api.list`), sau đó hiển thị danh sách Bag của người đó. Nếu tải lỗi thì báo "Không tải được danh sách Bag. Thử lại.".

### Giữ nguyên dữ liệu sản xuất

Đổi người **không**: reset Timer, ON / PAUSE / OFF / OUT tự động, ghi đè Active Bag, đổi chủ sở hữu Bag, chuyển Bag giữa nhân viên, xóa lịch sử hay xóa yêu cầu.

Timer được tính từ dữ liệu Bag (`runSince`, `runMs`, `pauseSince`, …), không phụ thuộc người đang hiện trên màn hình. Draft (form PAUSE, OFF) được lưu theo Bag, nên chỉ chủ Bag thấy lại khi đăng nhập lại.

Danh sách Bag lọc theo `ownerId` và `wc` của người đang đăng nhập (`Core.assigned`), nên không lộ dữ liệu giữa các nhân viên.

### Dùng chung màn hình ≠ dùng chung máy

Đổi người không PAUSE gì cả. Chỉ khi **bắt đầu / tiếp tục sản xuất** (ON, hết SETUP → ON, RESUME), hệ thống mới kiểm tra `Core.assertMachine`. Nếu máy của trạm (`device.machine`, mô hình Người + Máy, `settings.machineExclusive` bật) đang chạy Bag ON của **nhân viên khác** thì chặn, với thông báo "Máy M-1233 đang chạy Bag … của nhân viên khác…". Vị trí chạy được ghi vào `bag.runStation = {deviceId, seat, machine}`.

### Header: Worker Switch Button (15/12/2026)

- Tái sử dụng `workerSwitch()` thành **một nút Compact** `.worker-switch`: rộng auto 150–180px, cao 44px, bo 8px, padding 6px 12px, gap 8px. Nền `#E5F0EC`, viền `#B6D0C8`, chữ/icon `#07554B`. Dòng 1: tên 14px semibold, truncate khi dài. Dòng 2: **mã · Đổi người** 12px, luôn hiển thị. Icon chuyển 20px ở bên phải. Bỏ vai trò và divider bên trong. Cùng một variant tại List, Detail và các trang hỗ trợ. Có default / hover / pressed / focus-visible; không có dropdown hoặc button con. Icon tài khoản hệ thống và divider bên ngoài vẫn độc lập.
- Chạm nút → `switchWorker()` như cũ: kiểm tra giao dịch đang xử lý, kết thúc Worker Session rồi về thẳng Worker Login. Không có popup, không hiện / điền thông tin người trước. Authentication Session được giữ; Bag và Timer không đổi (không PAUSE / OFF / OUT).
- Ngoài cùng bên phải: divider + icon tài khoản hệ thống tròn 44px. Icon này dùng lại `systemAccountMenu()` của Worker Login, popover chỉ có "Đăng xuất hệ thống", logic đăng xuất giữ nguyên.
- Thứ tự nhóm phải:
  - Bag List: Làm mới → Fullscreen → Thông báo → Công nhân → | → Tài khoản.
  - Bag Detail: Quét → Fullscreen → Thông báo → Công nhân → | → Tài khoản.
  - Chiều cao header không đổi (List 56px, Detail 64px ở 1024 × 600).
- Menu nhân viên cũ (`account()`: Đổi ca, Khóa màn hình, thông tin tài khoản) **không còn điểm vào trên header**. Logic vẫn giữ nguyên: khóa tự động khi không thao tác vẫn chạy; test gọi trực tiếp action `lock` / `shift` qua `runAction()` trong `tests/helpers.mjs`.
- Kiểm thử: `tests/header-worker.mjs`. Ảnh: `docs/screenshots/header-worker/`.

## 6. Menu nhân viên

Menu hiển thị: Họ tên / mã, Vị trí (từ cấu hình), Ca, Tài khoản hệ thống. Bốn hành động tách riêng:

| Hành động | Phiên nhân viên | Phiên hệ thống | Trạng thái sản xuất |
|---|---|---|---|
| Đổi nhân viên | Kết thúc | Giữ | Không đổi |
| Đổi ca | Kết thúc sau khi bàn giao | Giữ | Không đổi; ON / SETUP chặn bàn giao |
| Khóa màn hình | Giữ (UNLOCK đúng người) | Giữ | Không đổi |
| Đăng xuất hệ thống | Kết thúc | Kết thúc | Không đổi |

### Đổi ca

Hộp thoại Đổi ca hiển thị:
- Ca hiện tại.
- Số Bag đang ON / SETUP, PAUSE, PENDING, Chờ OUT (kèm mã Bag) và chờ làm / chờ nhận (chỉ số lượng).
- Lựa chọn ca mới (`Mock.shifts`, demo-config).

Nếu còn Bag ON / SETUP thì nút **Xác nhận bàn giao ca** bị khóa, kèm yêu cầu tạm dừng hoặc hoàn thành trước. Xác nhận là một giao dịch MES (`shift:<workerSession>:<ca>`). Khi thành công:
- Ghi Audit `shift-change` `{from, to, openBags}`.
- `state.shiftId` = ca mới.
- Kết thúc Worker Session, quay về Worker Login để người ca mới tự nhập mã.

Không tự OFF và không chuyển quyền sở hữu Bag.

## 7. Audit

Mỗi bản ghi `state.auditLog` có:
- `workerId`, `workerSessionId`, `authAccount`, `authSessionId`, `shiftId`;
- `device {id, site, line, wc, seat, machine}`.

Các sự kiện:
- Phiên: `auth-login`, `auth-login-failed` (kèm tài khoản và mã lỗi, **không có mật khẩu**), `auth-logout`, `auth-expired`, `worker-login` (kèm `mode`), `login-failed`, `worker-session-end` (kèm `reason`), `worker-switch`.
- Ca và khóa: `shift-change`, `screen-lock` (thủ công / idle), `screen-unlock`, `screen-unlock-failed`.
- Nghiệp vụ: `in-confirmed`, `scan-*` và các sự kiện nghiệp vụ hiện có.

Giao dịch nghiệp vụ được gắn danh tính qua Worker Session mà backend kiểm tra. Ví dụ: `receivingCheck.workerId` khi IN, và sự kiện của Bag.

Mã nhân viên chỉ là thông tin nhận diện, không phải bằng chứng xác thực mạnh. Cơ chế được thiết kế để có thể mở rộng sang thẻ hoặc RFID: `Services.auth.card()` vẫn còn, và đầu đọc dạng HID có thể gõ thẳng vào ô mã.

## 8. Demo

| Loại | Giá trị |
|---|---|
| Tài khoản theo trạm | `giacong.demo`, `wax.demo`, `stone.demo`, `ducmay.demo` / 123456 (xem cuối trang) |
| Tài khoản hệ thống | **worker.demo / 123456**. Để thử lỗi: `office.demo` (không có Module), `locked.demo` (bị khóa), `b5.demo` (thiết bị khác), sai mật khẩu |
| Nhân viên | **06312** Thiên Bụt · **05679** Mai Phương (16 Bag riêng, `3817600xx`) · **00887** Trần Thị Trang (12 Bag riêng, `3817700xx`) · lỗi: `04410` ngừng hoạt động, `09999` không có quyền B4 |
| Thiết bị | `KIOSK-XSX-B4-08`, XSX · Line 01 · B4 · Seat 08 · M-1233 |
| Ca | Ca 1 06:00–14:00 · Ca 2 14:00–22:00 · Ca 3 22:00–06:00 |
| Hết hạn | Chế độ thử → "Mô phỏng phiên hệ thống hết hạn" |

Danh sách mặc định của 06312 giữ nguyên bộ dữ liệu cũ (30 Bag), vì các bộ test hiện có dựa trên bộ này. Kịch bản đúng 20 Bag nằm ở Chế độ thử → "Ca 20 Bag · MC bàn giao 3 đợt".

Tài khoản và mã demo chỉ dùng trong Demo Mode, không dùng cho Production. Mọi dữ liệu nằm trong trình duyệt và không gửi đến MES thật.

## 9. File thay đổi

- `src/services.js`: sổ phiên mock backend, `systemLogin / systemLogout / endWorkerSession / status / verify / expire`, `loginByCode` tạo Worker Session và kiểm tra phạm vi, `verify` trên mọi giao dịch, Scanner bỏ qua `.login-form`.
- `src/mock-data.js`: `accounts`, `shifts`, `device.deviceId`, `workerBags()`, `makeSession()` có thêm `sessionId` / `authSessionId`.
- `src/core.js`: migration (Bag demo 05679 / 00887, `authSession`, `shiftId`, `authSessionMinutes`, `machineExclusive`), `machineConflict` / `assertMachine`.
- `src/scan-first.js`: Audit có thêm ngữ cảnh phiên và thiết bị.
- `src/keyboard.js`: Enter (chuyển ô / gửi), Dấu cách cho mật khẩu, chữ thường mặc định cho tài khoản và mật khẩu, luôn che mật khẩu ở vùng xem trước, phím `.`.
- `app.js`:
  - Màn hình: `systemLoginView`, `brandPanel` dùng chung, `authView` (LOGIN / SWITCH / UNLOCK).
  - Phiên: `gate`, `resetWorkerContext`, `switchWorker / endWorker / endSystem`, xử lý lỗi phiên trong `commit`.
  - Đổi ca: `showShiftChange / confirmShiftChange`.
  - Header và menu; `runStation`.
- `touch.css`, `list.css`: form xác thực, dòng hệ thống, nút Đổi người, bố cục khi bàn phím ảo mở.
- Test: `tests/worker-switch.mjs` (mới), `tests/helpers.mjs` (`systemLogin`, `login`). Các suite cũ được thêm bước Layer 01; `core.mjs` có thêm kiểm tra phiên backend.

## 10. Cần BA / CTO xác nhận

1. **Thời hạn Layer 01** (demo 480 phút), gia hạn khi có hoạt động hay cố định; có cảnh báo trước khi hết hạn không.
2. **Lưu phiên trên Kiosk:** demo giữ cả hai phiên khi tải lại trang hoặc khởi động lại trình duyệt (đến khi hết hạn). Production nên dùng cookie httpOnly / token phía server. Có cần buộc đăng nhập lại Layer 01 sau mỗi lần khởi động thiết bị không?
3. **Đăng xuất hệ thống khi còn Bag ON:** bản V7 chặn đăng xuất / chuyển người khi đang ON. Bản này cho phép theo brief (không đổi trạng thái Bag). Cần xác nhận có chặn Đăng xuất hệ thống khi trạm còn Bag ON không.
4. **Điều kiện bàn giao ca:** demo chặn khi còn ON / SETUP; PAUSE / PENDING / Chờ OUT vẫn thuộc người cũ. Có cần chuyển giao Bag, chữ ký người nhận hay MC xác nhận không?
5. **Lịch ca** và nguồn dữ liệu ca (demo: 3 ca cố định); Worker Session có phải gắn với ca không?
6. **Xung đột máy:** quy tắc một máy chỉ chạy Bag của một nhân viên (`machineExclusive`). Máy có được chạy song song nhiều Bag / nhiều người không? Seat có ràng buộc tương tự không?
7. **Phạm vi tài khoản trạm:** một tài khoản cho một thiết bị hay nhiều thiết bị; danh sách Workcenter được phép; ai quản lý.
8. **Xung đột phiên nhân viên giữa các thiết bị:** một nhân viên có được đăng nhập đồng thời trên hai Kiosk không? Demo: mỗi thiết bị chỉ có một Worker Session đang mở.
9. **Draft chưa lưu khi đổi người:** demo lưu draft PAUSE / OFF theo Bag (chỉ chủ Bag thấy). Có cần cảnh báo hoặc hủy draft khi đổi người không?
10. **Đổi nhân viên từ màn khóa:** demo cho phép mọi người dùng; có cần quyền riêng không?
11. **Giới hạn nhập sai** mật khẩu / mã nhân viên, khóa tạm và cảnh báo.
12. Danh sách mặc định 30 Bag của 06312 khác số 20 Bag trong brief (xem mục 8).
- Ảnh chụp 1024 × 600: [docs/screenshots/login-2-layer](screenshots/login-2-layer/).

## Login Field dùng chung · 16/12/2026

Một bộ quy tắc trong `touch.css` cho Authentication Login (`.auth-field`), Worker Login, Đổi nhân viên và Mở khóa (`.login-field`). `worker.css` không còn ghi đè kích thước của ô.

| | Tiêu chuẩn | Chữ lớn |
| --- | --- | --- |
| Label (`--login-label`) | 16px | 18px |
| Value (`--login-value`), weight 600 | 28px | 32px |
| Chiều cao (min-height 88px, border-box) | 88px | khoảng 95px |

Padding 12px 16px (bên phải ô có icon là 4px vì icon tự có vùng chạm 44px), gap 4px, căn giữa dọc. Radius, màu viền và focus giữ nguyên.

Ở màn hình thấp (max-height 650px, landscape), chỗ cho ô 88px lấy từ khoảng đệm panel, dòng "Đã xác thực hệ thống" và dải báo lỗi gọn một dòng 16px. Khi có lỗi, ẩn gợi ý mã demo và rút mô tả còn một dòng. Keypad và nút Đăng nhập không đổi kích thước. Nút "Aa · Cỡ chữ" tạm ẩn khi bàn phím ảo mở ở Authentication Login để không che ô nhập.

Kiểm thử: `tests/login-field.mjs` (4 màn hình, Empty / Filled / Focused / Error, hai cỡ chữ, 1024 × 600).

## Tài khoản demo theo trạm (16/12/2026)

Mật khẩu chung: `123456`. Đăng nhập là máy nhận đúng trạm. Tài khoản trạm chỉ nhận nhân viên có trạm chính (`wc`) là trạm đó.

| Tài khoản trạm | Trạm | MSNV |
|---|---|---|
| `giacong.demo` | B4 · Gia công | `06312` (30 Bag), `05679` (16), `00887` (12), `01001` Tổ trưởng (4) |
| `wax.demo` | Wax setting | `03101` (6 Bag), `03102` (4) |
| `stone.demo` | WC-0137 · Stone check | `02468` (4 Bag) |
| `ducmay.demo` | Đúc máy | `04201` (4 Bag) |

Chế độ thử hiện nút chọn nhanh trạm và nhân viên ở bảng bên trái; tắt `demoMode` thì không hiện. `worker.demo` vẫn dùng được: giữ trạm hiện tại, `06312` vào được mọi trạm.

Cấu hình: `accounts` (`station`, `label`, `quick`) và `stationBags` trong `src/mock-data.js`.
