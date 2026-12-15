# Direct ON Action (14/12/2026)

Nút **"Bắt đầu · ON"** (hoặc "Bắt đầu SETUP" khi công đoạn yêu cầu SETUP) trên Bag Detail gửi giao dịch ngay khi chạm một lần. Đã bỏ hẳn popup "Bắt đầu gia công · ON" (thông tin Bag lặp lại, ghi chú mẫu, Hủy, Xác nhận bắt đầu).

Code: `startDirect()` trong `app.js`. Layout Bag Detail, Product Image Gallery, Timer, Chevron Stepper, PAUSE, OFF Checklist, OUT, Authentication, Worker Switching không đổi.

## Luồng

1. Chạm "Bắt đầu · ON".
2. Kiểm tra quy tắc **trước khi gửi**, không có loading nếu bị chặn:
   - Bag đã IN (`state = ready`).
   - Quyền và phiên công nhân, Bag thuộc công nhân, đúng Work Center / trạm (`Core.assertBag(..., "execute")`).
   - Xung đột Bag đang thực hiện (`Core.validateState` trong `transition`).
   - Máy / thiết bị: máy không chạy Bag khác (`Core.assertMachine`, bỏ qua khi vào SETUP).
   - SETUP: nếu công đoạn yêu cầu SETUP thì chuyển SETUP, không ON thẳng.
3. Gửi giao dịch qua `commit()` (khóa `start:<bag>:<revision>`). Nút bị khóa, `aria-busy="true"`, `data-loading="true"` (spinner dùng chung của action bar), nhãn "Đang bắt đầu…".
4. Thành công: Bag "Đang gia công · ON", Timer bắt đầu tại thời điểm MES phản hồi, Chevron ON chuyển động, màu trạng thái ON, action bar đổi thành **PAUSE** + **OFF**. Vẫn ở Bag Detail. Không popup và không toast thành công.
5. Thất bại (không đủ điều kiện, MES từ chối, mất kết nối): thông báo ngắn ở dòng lỗi phía trên Bag Detail; trạng thái và Timer giữ nguyên (state được khôi phục); nút trở lại "Bắt đầu · ON" để thử lại.

Chống gửi trùng: cờ `starting` + `busy` của `commit()` + nút disabled; chạm đúp chỉ tạo 1 sự kiện ON. Backend vẫn kiểm tra phiên và quyền trên từng giao dịch; kiểm tra phía UI không phải lớp bảo mật duy nhất.

## Kiểm thử (1024×600)

- `tests/motion-actions.mjs`: MES từ chối → nút có loading, không popup, Bag giữ `ready`, Timer không chạy, Chevron đứng yên, lỗi hiện trên trang, nút được khôi phục; chạm đúp → đúng 1 ON, không popup, action bar PAUSE + OFF, Timer chạy, Chevron chuyển động, không xê dịch layout.
- `tests/worker-switch.mjs`: xung đột máy M-1233 → thông báo trên trang, Bag giữ `ready`.
- Đã cập nhật `work-center`, `mes-data`, `portable` (ON một chạm).

## Cần BA / Backend xác nhận

1. Thời điểm bắt đầu Timer: demo lấy thời điểm client nhận phản hồi MES. API thật nên trả về `startedAt` do MES ghi nhận để app dùng trực tiếp.
2. "Bắt đầu SETUP" cũng một chạm như ON. Có cần xác nhận riêng cho SETUP không?
