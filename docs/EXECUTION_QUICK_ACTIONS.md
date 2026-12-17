# Quick Actions trong panel gia công

## Thay đổi

Stone Check cấu hình nút **Khai báo đổi trả đá** (Gem, outline brand, 48px) trong panel gia công, dưới Timer và dải thời gian. Chỉ hiển thị khi Bag ON hoặc PAUSE và vượt qua các điều kiện hiện có. Không thêm hàng tác vụ toàn trang, không sửa Bag List hoặc Authentication.

`operation.executionQuickActions` là cấu hình trình bày, không cấp thêm quyền:

```js
executionQuickActions: [{
  id: "stone-exchange", task: "broken-request", type: "stone",
  label: "Khai báo đổi trả đá", icon: "gem", states: ["on", "pause"]
}]
```

`BusinessActions.quick(state, bag)` kiểm tra phạm vi, execute, task từ Pause.options, quyền khai báo US-12, trạng thái, MO và BOM trước khi render. Handler kiểm tra lại khi chạm. Không kiểm tra tên công đoạn hoặc mã nhân viên trong renderer/handler. Có thể khai báo cùng metadata ở công đoạn khác; quyền nghiệp vụ vẫn phải được MES cho phép. Những task khác có form hiện hữu có thể dùng `task` để đi qua handler `more-task` hiện tại; chưa cấu hình Quick Action đổi bể khi chưa có yêu cầu nghiệp vụ cụ thể.

Nút gọi `startExchange(bag, "stone")` hiện có. Khi ON: commit PAUSE thành công rồi mới mở form US-12.2. Nếu API lỗi, Bag vẫn ON và Timer không bị reset. Khi đang PAUSE: dùng lại phiên PAUSE; hủy form vẫn PAUSE; không tự RESUME, OFF hoặc OUT. Danh sách sản phẩm vẫn lấy theo MO hiện tại.

Chỉ bỏ mục trùng khỏi **Tác vụ khác** khi Quick Action thực sự hiển thị. Tổ trưởng có quyền Finding vẫn thấy mục riêng **Khai báo đổi trả Finding** trong menu; không mất nghiệp vụ vì chỉ đưa Đá ra panel. Pause Action Center vẫn giữ lý do/nghiệp vụ hiện hữu.

## Trạng thái

| Trạng thái | Quick Action đá |
| --- | --- |
| IN, Ready, SETUP, Pending, OUT | Ẩn |
| ON, PAUSE | Hiển thị khi cấu hình và quyền hợp lệ |
| OFF | Giữ tác vụ đối soát/đổi trả hiện tại, không thêm nút mới |

## Tệp thay đổi

- `src/mock-data.js`: cấu hình trình bày Stone Check.
- `src/business-actions.js`: resolver Quick Actions dùng chung.
- `src/execution-view.js`: render trong panel, loại mục trùng theo tác vụ/loại.
- `app.js`: gọi trực tiếp flow hiện tại, kiểm tra lại quyền.
- `execution.css`: outline full width 48px, icon 22px, chữ 16px/600.
- `index.html`: cache hash cho source cập nhật.
- `tests/execution-quick.mjs`: kiểm tra trạng thái, quyền, layout và rollback.
- `tests/exchange.mjs`: dùng entry mới cho Stone Check, giữ regression US-12.

## Kiểm thử

- `node tests/execution-quick.mjs` và `BROWSER=firefox node tests/execution-quick.mjs`: tám trạng thái, quyền request/execute, revoked/invalid, thiếu MO, cấu hình tắt/đổi alias, giữ Finding của Tổ trưởng; PAUSE thất bại không mở form; một chạm mở đúng năm sản phẩm; hủy/mở lại giữ một phiên PAUSE; không overflow 1024×600.
- `tests/exchange.mjs`: hồi quy đầy đủ Đá/Finding, PAUSE, submit, allocation/retry, lifecycle, hủy phiếu, màn Tổ trưởng.
- Screenshot: [Chromium](screenshots/execution-quick/chromium-1024x600.png), [Firefox](screenshots/execution-quick/firefox-1024x600.png).
- Kiểm thử trình duyệt cục bộ trên macOS; chưa chạy Linux cho thay đổi này.

## Quy tắc còn chờ BA

Không thay đổi xung đột BR-01/AC-11 của US-12: danh sách công đoạn được phép đổi trả đá vẫn theo cấu hình hiện tại. Quick Action là cấu hình Demo; Production cần nhận metadata trình bày và quyền từ MES. Không tự bật đổi trả cho mọi công đoạn hoặc quyền mới.
