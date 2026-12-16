# Adaptive Pause Action Center

Ngày triển khai: 10/12/2026. Timer, Animated Stepper, Contextual Header và Execution Action Bar giữ nguyên.

## UI

- **Center Modal** thay Right Drawer khi chọn lý do PAUSE. Drawer vẫn dùng cho Thông tin Bag, Quick Receive và Hướng dẫn.
- Header và Footer cố định, chỉ vùng nội dung cuộn, chiều cao tối đa 90dvh.
- Bỏ card thông tin Bag và các ghi chú kỹ thuật. Dưới tiêu đề chỉ còn `Bag · Công đoạn · Workcenter`.
- **Bố cục thích ứng** theo số lý do thực tế đủ điều kiện (không viết cứng số lượng):

| Số lý do | Bố cục | Chiều rộng tại 1024px |
|---|---|---|
| 0 | Thông báo ngắn "Không có lý do phù hợp", nút xác nhận bị khóa | 560 |
| 1–4 | Lưới 2 cột | 560 |
| 5–8 | Lưới 4 cột | 760 |
| 9–12 | Chia nhóm theo Category, nhóm "Thường dùng" đứng đầu, lưới 4 cột | 880 |
| > 12 | Modal lớn: ô Tìm kiếm, bộ lọc Category, các nhóm | 960 × 90dvh |

Đã kiểm thử ở 1024 × 600 với 1, 4, 8, 12, 24 và 50 lý do. Mỗi lý do cao ≥ 56px và tự xuống dòng khi tên dài; không cuộn ngang.

## Cấu hình lý do (`Sevago.Mock.pauseReasons`, demo-config)

| Trường | Ý nghĩa |
|---|---|
| `code`, `name`, `category`, `icon`, `order` | Mã, tên, nhóm, icon, thứ tự hiển thị |
| `sites`, `productionUnits`, `workcenters` | Phạm vi áp dụng (`"*"` hoặc danh sách) |
| `states` | Trạng thái thực thi được phép mở (lý do thường: `on`; lý do kèm nghiệp vụ: `on`, `pause`) |
| `actionType` | `reason-only` hoặc `reason-with-action` |
| `form` | Form nghiệp vụ liên kết: `weigh` · `mc-weigh` · `return` · `material` · `solder` · `machine-issue` · `issue` · `broken-request` |
| `requiresPause` | Mở từ Drawer "Tác vụ khác" khi đang ON: phải xác nhận PAUSE trước khi form mở. Mặc định `false` |
| `requiredNote`, `requiredEvidence` | Bắt buộc ghi chú / bằng chứng trước khi xác nhận |
| `resumeCondition` | `manual` (mặc định) hoặc `task-completed`: chỉ được tiếp tục khi tác vụ của phiên PAUSE đã hoàn tất |
| `frequent` | Lý do thường dùng do quản trị cấu hình. Luôn đứng trước, sau đó theo `order`. Không sắp xếp theo lịch sử sử dụng |
| `active` | Bật / tắt lý do |
| `permission`, `confirmLabel` | Quyền cần có; nhãn nút xác nhận (ví dụ "Dừng & Cân Bag") |

Một lý do chỉ hiển thị khi khớp cả Site, Production Unit, Workcenter, trạng thái, quyền, và form liên kết đã được bật ở công đoạn. Riêng Khai báo đổi trả / Xác thực MC còn phải qua bộ quy tắc nghiệp vụ theo ngữ cảnh. Cấu hình được đọc trực tiếp mỗi lần mở modal, nên thay đổi cấu hình có hiệu lực ngay.

## Tương tác

- Chọn một lý do, có trạng thái đã chọn rõ ràng (viền, nền, dấu ✓). Chạm chọn không tự xác nhận.
- Nút xác nhận bị khóa cho đến khi chọn lý do và nhập đủ ghi chú / bằng chứng bắt buộc. Ô ghi chú dùng bàn phím ảo.
- Nhãn nút Footer đổi theo lựa chọn:
  - Lý do thường: "Xác nhận PAUSE".
  - Lý do kèm nghiệp vụ: nhãn trong `confirmLabel`, ví dụ "Dừng & Cân Bag", "Dừng & Đổi trả", "Dừng & Cấp NVL".
  - Trong phiên PAUSE: "Mở <tác vụ>".
- Chống chạm đúp: nút bị khóa trong lúc lưu. Nếu API PAUSE thất bại, modal vẫn mở, Bag giữ ON, nút được mở lại để thử lại.
- **Lý do thường:** PAUSE → lưu lý do → đóng modal.
- **Lý do kèm nghiệp vụ:** PAUSE → chờ API thành công → mở đúng form có sẵn (Cân Bag, Đổi trả, Cấp NVL, Cấp Solder, Khai báo đổi trả Đá / Finding, Báo sự cố máy, Báo phát sinh). Mở form theo `form` liên kết, không theo mã lý do.
- Hủy modal trước khi xác nhận: Bag giữ ON. Hủy form nghiệp vụ sau khi đã PAUSE: Bag giữ PAUSE. Không bao giờ tự RESUME.

## Lỗi đã sửa trong lúc triển khai

`Pause.choose()` kiểm tra lại lý do **sau khi** Bag đã chuyển sang PAUSE, nên các lý do chỉ cấu hình cho trạng thái ON bị từ chối và giao dịch bị rollback. Nay lý do đã được kiểm tra lúc còn ON được truyền thẳng vào `choose()`.

## Cần BA xác nhận

1. Danh mục lý do chính thức theo Site / Production Unit / Workcenter, nhóm và danh sách "thường dùng".
2. **Bằng chứng:** dạng nào (ảnh, số biên bản, chữ ký)? Demo dùng ô nhập mã tham chiếu.
3. **Điều kiện tiếp tục:** ngoài `manual` và `task-completed` còn quy tắc nào (QC duyệt, hết thời gian chờ…)?
4. Lý do kèm nghiệp vụ nào phải chuyển sang PENDING (yêu cầu chặn) thay vì PAUSE? Hiện vẫn theo quy tắc cũ: chỉ PENDING khi yêu cầu được gửi kèm "chặn Bag".
5. Nguồn Site / Production Unit của thiết bị. Demo mặc định XSX / Line 01.
