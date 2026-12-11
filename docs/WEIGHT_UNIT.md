# Weight Unit Standard · Lượng (11/12/2026)

Mọi trọng lượng Bag và nguyên liệu trên UI đều hiển thị bằng **Lượng**, qua một Shared Weight Formatter duy nhất là `Sevago.Format` trong `src/execution-config.js`. Không có Page, Modal hay Drawer nào tự ghi đơn vị riêng.

## 1. Quy chuẩn hiển thị

| Quy tắc | Giá trị |
|---|---|
| Đơn vị | `Lượng` (khóa dữ liệu `lượng`) |
| Số lẻ | 4 |
| Dấu thập phân / hàng nghìn | `.` / `,` |
| Giá trị 0 | `0.0000 Lượng` |
| Không có dữ liệu | `—` (không bao giờ hiển thị thành 0) |
| Ví dụ | `1.0000 Lượng` · `4.2130 Lượng` · `12.5000 Lượng` · `1,250.0000 Lượng` |

- Chỉ làm tròn ở lớp hiển thị. Dữ liệu được lưu đủ độ chính xác.
- Không áp dụng cho số lượng (chiếc), số viên đá hay kích thước (mm). Các đơn vị này giữ nguyên.

## 2. Shared Weight Formatter (`Sevago.Format`)

| Hàm | Kết quả |
|---|---|
| `weight(v, unit?)` | `"12.5000 Lượng"` / `"—"` |
| `weightNumber(v, unit?)` | `"1,250.0000"` / `"—"`: ô bảng, ô cột đã ghi đơn vị trên tiêu đề |
| `weightHtml(v, unit?)` | `<span class="weight-value"><span class="weight-num">…</span> <small class="weight-unit">Lượng</small></span>` |
| `toLuong(v, unit?)` | Giá trị bằng Lượng, đủ độ chính xác. Không có đơn vị hoặc `lượng` thì giữ nguyên; `g` / `gr` / `gram` / `kg` thì quy đổi; đơn vị không phải trọng lượng thì `null` |
| `sumWeights([[v, unit], …])` | `{ value, missing }`: tổng bằng Lượng. Một giá trị thiếu làm cả tổng thành `—` |
| `measure(v, unit)` | Lượng nguyên liệu: đơn vị trọng lượng chuyển sang Lượng; `viên` / `chiếc` giữ nguyên |
| `unitLabel(unit)` | `"Lượng"` cho đơn vị trọng lượng; các đơn vị khác giữ nguyên |
| `weightInputAttrs(min?)` | `min`, `step="0.0001"`, `data-precision="4"`, `data-unit="Lượng"`, `data-keyboard="decimal"` |
| Hằng số | `WEIGHT_UNIT`, `WEIGHT_LABEL`, `WEIGHT_PRECISION`, `WEIGHT_STEP`, `GRAMS_PER_LUONG` |

Tham số `unit` là đơn vị của giá trị được lưu (`Core.operation(s, b).weightUnit`). Formatter chỉ quy đổi một lần, từ đơn vị nguồn sang Lượng.

## 3. Dữ liệu & quy đổi

Đơn vị gốc đã được kiểm tra trước khi cập nhật:

| Nguồn | Đơn vị gốc | Xử lý |
|---|---|---|
| MES Wax `K6F-F1821736-01935` (1), Stone check `SO-261100012` (4.213) | `lượng` | Giữ nguyên |
| Synthetic B4 / WC-M01 / MC-DEMO, Solder / Vàng bổ sung, cân mô phỏng, MC mô phỏng | `"g"` (chỉ là nhãn demo, không có nguồn đo thật) | Chuyển sang Lượng, **giữ nguyên số** (ví dụ 12.5 → `12.5000 Lượng`) |
| Dữ liệu MES / API gửi bằng `g` hoặc `kg` | `g`, `kg` | Quy đổi một lần (÷ 37.5 với g; × 1000 ÷ 37.5 với kg), lưu bản gốc trong `weightSource` |

**Migration** `Core.normalizeWeights` chạy mỗi lần nạp dữ liệu và an toàn khi chạy lại. Sau khi chạy, mọi `weightUnit` đều là `lượng`, nên không bao giờ quy đổi hai lần.
- Bag nguồn MES (`dataOrigin` / `src` bắt đầu bằng `mes`) dùng `g` / `kg`: quy đổi các trường `previousWeight`, `input`, `weights[].value`, `weighing.*` và `mcConfirmation.*`.
- Bản ghi demo (Bag synthetic, yêu cầu nguyên liệu cũ, lô MC mô phỏng) chỉ đổi nhãn đơn vị.

**Giữ nguyên:**
- Công thức hao hụt. Demo vẫn chưa tính hao hụt; MC gửi `lossWeight`.
- Tổng trọng lượng: cộng đủ độ chính xác bằng Lượng, chỉ làm tròn khi hiển thị.
- Kiểm tra độ chính xác 4 số khi nhập.

## 4. Vị trí đã cập nhật

| Màn hình | Thay đổi |
|---|---|
| Bag Detail | Cột TL OUT trước / Trọng lượng IN: giá trị 28px, `Lượng` nhỏ (`weight-unit`), tabular numbers |
| Single IN / trạng thái IN | "Bàn giao 3 chiếc · 12.5000 Lượng" |
| Batch IN / Smart Scan / Quick Receive | Tổng "TL bàn giao" dùng `sumWeights`. Cột bảng ghi "TL bàn giao (Lượng)", ô chỉ hiện số. Thẻ 1 Bag dùng `weightHtml` |
| Danh sách chờ nhận / danh sách quét | `weight()` |
| Selection bar (Batch IN / OFF) | Một tổng bằng Lượng. Bag thiếu dữ liệu làm tổng thành `—` (trước đây tính là 0) |
| Cân Bag | Màn cân `— Lượng` / `12.3456 Lượng`; ô nhập 4 số lẻ, dấu `.`; "Đối chiếu IN" và chênh lệch bằng Lượng (trước đây là `g`, 3 số lẻ); sự kiện "Cân output · 12.3456 Lượng" |
| Cấp Solder / Cấp NVL / Đổi trả | Nguyên liệu trọng lượng: `Lượng · 18K · Vàng`, step 0.0001, bàn phím ảo hiện "Lượng". Nguyên liệu tính bằng viên / chiếc giữ nguyên |
| OUT / MC Weight Verification | Tổng trọng lượng `48.9560 Lượng`; bảng TL IN / OUT / thành phẩm / hao hụt hiện 4 số lẻ; thiếu dữ liệu hiện `—` (trước đây `NaN` / 0) |
| Thông tin Bag / Lịch sử cân / Lịch sử sản xuất | `weight()`; số lượng nguyên liệu dùng `measure()` |
| Yêu cầu của tôi (chi tiết) | Nguyên liệu `AU-18K-Y · 0.2500 Lượng` |

Danh sách Bag hằng ngày không có cột trọng lượng; footer chỉ ghi số chiếc.

## 5. Design System · Weight

- **Giá trị:** giữ font-size và màu của component (ví dụ Bag metrics 28px, primary). Dùng `font-variant-numeric: tabular-nums` và `white-space: nowrap` (`.weight-value`, `.weight-cell`, `.mc-table td`, `.scale-weight`).
- **Đơn vị:** `.weight-unit` bằng 0.72em, weight 500. Component có style `small` riêng thì giữ style đó.
- **Hiển thị một lần:** bảng chỉ ghi đơn vị trên tiêu đề cột hoặc ở dòng tổng, mỗi ô chỉ là số.
- **Ô nhập:** `type="text"` + `data-keyboard="decimal"` (bàn phím ảo số) + `step="0.0001"` + `data-precision="4"` + `data-unit="Lượng"`. Không dùng `type="number"`, vì trình duyệt sẽ hiện dấu phẩy theo locale `vi`.
- Mọi selector dùng `:where()`, nên typography hiện tại không đổi và không gây Layout Shift.

## 6. Cần BA / API xác nhận

1. **Quy đổi g / kg → Lượng:** demo dùng 1 Lượng = 37.5 g (10 chỉ), chỉ khi nguồn gửi `g` / `kg`. Cần xác nhận API Contract: MES luôn gửi Lượng hay có trường đơn vị?
2. **Dữ liệu synthetic** trước đây ghi "g" (B4 12.5, MC-DEMO 18.25, nguyên liệu Solder / AU) được chuyển sang Lượng và giữ nguyên số, vì đây là số mẫu, không phải số đo. Nếu BA muốn coi các số này là gram thì phải quy đổi.
3. **Cân thật / thiết bị MC** trả đơn vị gì? Adapter cần gửi kèm đơn vị để quy đổi một lần.
4. **Làm tròn:** hiện làm tròn nửa lên ở số lẻ thứ 4 khi hiển thị. Có cần quy tắc làm tròn riêng cho đối soát hoặc báo cáo không?
5. **Hao hụt:** công thức và ngưỡng vẫn chưa xác nhận (không đổi so với trước).

Test: `tests/weight-unit.mjs`, cùng các bộ `work-center`, `bag-info`, `execution-v6`, `list-batch-off`, `receiving-pause` và `core` đã cập nhật. Ảnh chụp: `docs/screenshots/weight-unit/`.
