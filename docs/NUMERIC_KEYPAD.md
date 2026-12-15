# Floating Numeric Keypad (14/12/2026)

Một component bàn phím số dùng chung cho **mọi trường số trong form nghiệp vụ**: số lượng, số đá, số chiếc lỗi, trọng lượng, giá trị cân mô phỏng, Cấp nguyên liệu / Solder… Code nằm trong `src/keyboard.js` (phần *Floating Numeric Keypad*), CSS trong `touch.css`, API `Sevago.NumericPad`.

Không đổi:
- Keypad tích hợp ở màn đăng nhập mã nhân viên (`src/numeric-keypad.js`, `Sevago.Keypad`).
- Bàn phím QWERTY của Authentication Login.
- Bàn phím chữ-số cho mã Bag (`data-keyboard="code"`).
- Bàn phím chữ cho ghi chú.

Layout số trải ngang toàn màn hình cũ (`7 8 9 4 5 6` trên một hàng, có preview riêng và các nút Hủy nhập / Ẩn / Xóa tất cả / Xác nhận) đã bị bỏ.

## Layout

| | | | |
|---|---|---|---|
| 7 | 8 | 9 | ⌫ (xóa 1 ký tự) |
| 4 | 5 | 6 | Xóa (xóa tất cả) |
| 1 | 2 | 3 | **Xác nhận** (row span 2) |
| 0 | 00 | . | ↑ |

- Chỉ có **một** nút Xác nhận, màu `#07554B`, cao bằng 2 hàng.
- Integer mode không có phím `.`; phím `0` chiếm ô đó (rộng 2 cột).
- Header gọn: tên trường + đơn vị (ví dụ "Giá trị giả lập đặt lên cân · Lượng") và nút **Hủy**. Lỗi hiện ngay dưới lưới phím.
- Kích thước: rộng 320px; phím cao 52px; gap 8px; bo góc 8px; chữ số 22px; font Be Vietnam Pro; shadow nhẹ. Hiệu ứng chỉ là fade 120ms (tắt khi `prefers-reduced-motion`). Không phụ thuộc hover, `touch-action: manipulation`.

## Vị trí nổi

Keypad `position: fixed`, đặt cạnh trường đang nhập theo thứ tự ưu tiên:

1. Bên phải trường nếu đủ chỗ.
2. Bên trái.
3. Phía dưới.
4. Phía trên.
5. Nếu không đủ chỗ: **Compact Overlay** (rộng 280px, phím 44px) ở góc viewport xa trường nhập nhất.

Keypad luôn nằm trong viewport và không che trường đang nhập, nên nút Xác nhận luôn nhìn thấy.

Keypad **không** đặt `body.keyboard-open`, `--keyboard-height` luôn là `0px`, nên Modal, Drawer, Global Header, Footer và layout chính không di chuyển hay đổi chiều cao (không layout shift).

Vị trí được tính lại khi resize, khi cuộn (kể cả vùng cuộn trong modal), và khi drawer / modal chạy xong animation (có hiệu chỉnh cho ancestor có transform).

## Chế độ nhập

| | Integer | Decimal |
|---|---|---|
| Dùng cho | số lượng chiếc, số viên đá, số chiếc lỗi, giới hạn | trọng lượng (Lượng) |
| Ký tự | chữ số | chữ số + **một** dấu `.` |
| Số lẻ | 0 | tối đa `precision` (mặc định 4) |
| Sau Xác nhận | giữ nguyên số nguyên | format đủ `precision`: `12.5` → `12.5000`, `0` → `0.0000`, `.1235` → `0.1235` |

- Không cho số âm. Số 0 ở đầu bị bỏ (`025` → `25`). Bấm `.` đầu tiên → `0.`; `00` khi đang trống → `0`.
- Không tự quy đổi đơn vị. Đơn vị chỉ để hiển thị (`data-unit`, chuẩn "Lượng").
- Kiểm tra khi Xác nhận:
  - bắt buộc (`required`);
  - số nguyên;
  - `allowZero`;
  - `min` / `max`, ví dụ "Tối thiểu 0.0001 Lượng.", "Tối đa 10 chiếc.".
- Khi giá trị không hợp lệ, keypad vẫn mở và hiện lỗi.

## Hành vi

- Chạm trường → keypad mở. Giá trị gõ ra cập nhật **trực tiếp trong input** (không có vùng nhập thứ hai). Phím đầu tiên thay giá trị đang có.
- ⌫ xóa 1 ký tự, Xóa xóa hết.
- Xác nhận lưu giá trị hợp lệ, phát sự kiện `change` rồi đóng. **Không bao giờ submit form nghiệp vụ.**
- Hủy (hoặc Esc) khôi phục giá trị trước khi mở keypad.
- Chạm ra ngoài (không phải trường số khác) thì đóng keypad và giữ giá trị đang gõ.
- Chuyển sang trường khác: keypad đi theo trường mới, giá trị của trường trước được giữ. Các trường khác trong form không bị ảnh hưởng.
- Bàn phím vật lý (áp dụng cùng quy tắc như phím ảo):

  | Phím | Tác dụng |
  |---|---|
  | `0–9` | nhập số |
  | `.` hoặc `,` | dấu thập phân |
  | Backspace | xóa 1 ký tự |
  | Delete | xóa tất cả |
  | Enter | xác nhận, không submit form |
  | Esc | hủy, không đóng modal |
  | các chữ cái | bị chặn |

## Cấu hình

Mặc định đọc từ thuộc tính của input; business rule nằm ở cấu hình form / công đoạn, không nằm trong component.

| Config | Thuộc tính input | Mặc định |
|---|---|---|
| `inputMode` | `data-keyboard="integer" \| "decimal"`; `type="number"` với `step=""`/`"1"` → integer | integer |
| `precision` | `data-precision` | 4 (decimal) / 0 (integer) |
| `min`, `max` | `min`, `max` | không giới hạn (luôn ≥ 0) |
| `unit` | `data-unit` | — |
| `allowZero` | `data-allow-zero="false"` | true |
| `initialValue` | — | giá trị hiện tại |
| `onConfirm(value)`, `onCancel()` | — | — |

Trọng lượng dùng `Sevago.Format.weightInputAttrs()`, tức `type="text" data-keyboard="decimal" data-precision="4" data-unit="Lượng" step="0.0001"`. Không dùng `type="number"` để tránh dấu phẩy thập phân theo locale.

Mở bằng code:

```js
Sevago.NumericPad.open(input, {
  inputMode: "integer", min: 1, max: 10, unit: "chiếc", allowZero: false,
  initialValue: "3",
  onConfirm: (v) => …, onCancel: () => …,
});
Sevago.NumericPad.close();
Sevago.NumericPad.active; // input đang dùng keypad hoặc null
```

## Kiểm thử

`tests/numeric-keypad.mjs` (1024×600, Chromium + Firefox), đã thêm vào CI. Kiểm tra:
- **Layout và kích thước:** thứ tự phím; một nút Xác nhận span 2 hàng; rộng 300–340; phím 48–56; font 20–24; bo góc 8; màu `#07554B`; Be Vietnam Pro.
- **Vị trí:** nằm trong viewport, không che input, không có vùng nhập thứ hai, không `keyboard-open`, `--keyboard-height: 0px`, modal và drawer không xê dịch.
- **Decimal (Cân Bag):**
  - nhập trực tiếp; `12.5` → `12.5000`;
  - giới hạn 4 số lẻ; chặn dấu `.` thứ hai;
  - ⌫ và Xóa; `.` → `0.1235`; `00` → `0` → `0.0000`;
  - Hủy khôi phục giá trị cũ;
  - phím vật lý (`,` → `.`, chữ bị chặn, Enter không submit, Esc không đóng modal).
- **Cấp Solder:** 0 bị chặn theo `min` 0.0001.
- **Integer (Cấp nguyên liệu, viên):** không có `.`; 0 chiếm 2 ô; chặn dưới `min` 1; bỏ số 0 ở đầu.
- **API trong Drawer:** `initialValue`, `max` (vượt giới hạn), `allowZero`, `onCancel` / `onConfirm`, chuyển trường giữ giá trị.
- **Bàn phím được giữ nguyên:** ô tìm mã Bag vẫn mở QWERTY; keypad đăng nhập không đổi.

Ảnh: `docs/screenshots/numeric-keypad/`.

## Cần BA xác nhận

1. Hành vi chạm ra ngoài keypad: hiện giữ giá trị đang gõ (chưa format). Có muốn coi đó là Xác nhận (validate + format) hay Hủy không?
2. Giới hạn `max` cho trọng lượng (Cân / Solder) chưa có trong cấu hình nghiệp vụ.
