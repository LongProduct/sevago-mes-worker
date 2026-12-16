# Work Center Configuration & Real MES Data Alignment

Ngày triển khai: 11/12/2026 · Portable v1.5. Tài liệu này gộp hai brief: **ALIGN WORKER EXECUTION WITH ACTUAL MES WORKFLOW** và **WORK CENTER CONFIGURATION & REAL MES DATA ALIGNMENT**.

> Ứng dụng **chưa tích hợp MES thật**. Mọi giá trị ghi "MES Screenshot" được đọc từ ảnh chụp màn hình MES và đưa vào dữ liệu mẫu (`src/mock-data.js`). Không có API nào được gọi.

## 1. Feature Gap Analysis

| # | Hạng mục | Trước | Sau | Ghi chú |
| --- | --- | --- | --- | --- |
| 1 | Master data Work Center | Không có; chỉ `operations.B4` | `Mock.workCenters` gồm 6 nhóm (Identification / Organization / Operation / Scope / Control / OUT), giá trị tri-state | §3 |
| 2 | Trạm / WC theo thiết bị | WC của công nhân cố định (`worker.wc`) | Trạm Kiosk quyết định WC (`Core.station`); công nhân có danh sách WC được phép (`wcs`) | §6 |
| 3 | Resolver cấu hình | Rải rác (`settings.model`, `requireOutputScale`, hardcode "XSX · Line 01", "Seat 08", "B5") | `Sevago.Config.resolve` (ExecutionConfigurationResolver) | §5 |
| 4 | Định dạng số | 3 số lẻ, mặc định "g", "chiếc" hardcode | 4 số lẻ; trọng lượng luôn hiển thị **Lượng** (11/12/2026, [WEIGHT_UNIT](WEIGHT_UNIT.md)); SL theo đơn vị riêng | §8 |
| 5 | Bag Detail | Luôn hiển thị mọi field ("—"), ảnh trang sức giả, máy luôn hiện | Chỉ field có dữ liệu, ảnh fallback trung tính, máy chỉ khi WC có máy, mã dài chạm để xem | §9 |
| 6 | Nhãn nút | "Nhận Bag · IN", "Tạm dừng", "Kết thúc · OFF", "Tiếp tục sản xuất", "Chuẩn bị · SETUP" | Chuẩn hoá: Tiếp nhận · IN / Bắt đầu SETUP / Bắt đầu · ON / PAUSE + OFF / Tiếp tục · RESUME / Bàn giao · OUT / Về danh sách | §9 |
| 7 | Từ chối IN | Drawer riêng, 5 lý do hardcode | Bước 2 trong cùng modal IN, 14 lý do master data, tìm kiếm + lọc nhóm + chọn 1, footer cố định | §10 |
| 8 | Modal IN | Mã Bag / Mã SP / SL / TL | Theo ảnh MES: icon, mã Bag, "Loại Bag · WC", "Đã xác thực Barcode", SL bàn giao, TL trước IN, ghi chú TL do MC (nếu WC dùng) | §10 |
| 9 | OUT | Một kiểu: cân trạm theo `requireOutputScale`, "Nơi nhận mẫu B5" | 3 kiểu theo cấu hình: không cân / cân trạm / MC xác nhận; MC giám sát quét thẻ; thiếu cấu hình ⇒ chặn | §11 |
| 10 | Sau OUT | Toast "Đã bàn giao Bag · OUT." | Toast "Bag OUT thành công", về danh sách, làm mới danh sách | §11 |
| 11 | Dữ liệu thật | Không | Bag Wax setting K6F-F1821736-01935 + 10 mã tham chiếu, Bag Stone check | §7 |
| 12 | > 500 Bag | Chưa kiểm | 630 dòng: làm mới ≈ 0,4 s, tìm kiếm ≈ 40 ms (Chromium/Firefox) | §13 |
| 13 | Partial OUT | Không | **Chưa làm**: cấu hình MES chưa xác định → hiển thị "OUT toàn bộ Bag · cấu hình OUT một phần chưa xác định" | BA §15 |
| 14 | Lý do OFF / checklist theo WC | Một bộ của B4 | Mỗi WC có `off.reasons` / `checklists` riêng (Wax: 3 lý do, không checklist) | Nguồn: demo-config |

## 2. Phân loại nguồn dữ liệu

| Ký hiệu | Ý nghĩa |
| --- | --- |
| **Verified from MES Screenshots** | Đọc từ ảnh MES. Giữ nguyên giá trị, không suy diễn. |
| **Verified from Source Code** | Hành vi đang có trong code của ứng dụng này. |
| **API Contract** | Chưa có. Các field ở §4 là đề xuất. |
| **Proposed UI Improvements** | Đề xuất giao diện, chưa phải quy tắc nghiệp vụ. |
| **Synthetic Demo Data** | Dữ liệu dựng để demo (`src: "synthetic"`). Không dùng cho Production. |
| **Pending Business Rules** | Cần BA / CTO xác nhận (§15). |

## 3. Work Center Configuration Mapping (`Mock.workCenters`)

### 3.1 Wax setting · Verified from MES Screenshots

| Nhóm | Trường | Giá trị | Trạng thái |
| --- | --- | --- | --- |
| Identification | ID | 3a2113f2-f012-4776-89bc-9cfd8c9f482a | không hiển thị cho công nhân |
| | Code | K6-1164031366-0002 | |
| | Standard Code / Name | WC-0006 · Wax setting | |
| | Description | Gắn đá trên sáp | |
| | Status / Operator Type | Hoạt động · Người vận hành | |
| | Created By / Date | — | không đọc được → `null` |
| Organization | Site | — | Unknown |
| | Production Unit / Line | Xưởng Wax - Resin · Sáp 1 | |
| | Seat / Machine | — | không có |
| Operation | Default Headcount / Utilization | 25.0000 · 100.0000% | admin, không hiển thị |
| | Execution Mode | Chỉ người (`HUMAN_ONLY`) | |
| | Tracking Mode | `"1"` | giữ nguyên, **không diễn giải** |
| | After OUT Domain / Skill Headcount | — | trống |
| | Routing Linked / Processes | 0 · 0 | |
| Scope | Product Groups | Sản phẩm, Mẫu | |
| | Required Phases | IN, OUT | master data, **không phải workflow** |
| Control | Has Machine / Material Control | Tắt / Tắt | `disabled` |
| | Finished Product Weight / Qty, Scrap Weight / Qty, Carot Weight, Broken Stone Weight | N/A | `na` (không chuyển thành `false`) |
| OUT | Full / Partial | — | `unknown` (không tự điền) |

### 3.2 Các Work Center khác

| Mã | Nguồn | Ghi chú |
| --- | --- | --- |
| WC-0137 · Stone check | MES Screenshot (popup IN): tên, Xưởng Sản xuất, loại Bag SALES_ORDER, "Sử dụng trọng lượng do MC ghi nhận" | Code thật chưa biết → dùng mã chuẩn làm khoá. Control = `unknown` |
| WC-M01 · Đúc máy (Demo) | Synthetic Demo Data | Có máy M-2201, SETUP trước ON |
| B4 · Gia công | Synthetic Demo Data (trạm demo cũ) | Giữ hành vi cũ, độ chính xác 3 → 4 |

### 3.3 Giá trị tri-state

`{ state: "na" | "disabled" | "enabled" | "required" | "unknown" }` → hiển thị `N/A / Tắt / Bật / Bắt buộc / Chưa xác định` (`Sevago.Format.tri`). Thiếu giá trị luôn là `unknown`, không bao giờ là `false`.

## 4. Bag Data Model Mapping

| Nhóm | Field | Nguồn demo | Hiển thị khi rỗng |
| --- | --- | --- | --- |
| Identification | `id` (Bag code, chữ + số + "-"), `bagType`, `bagCategory`, `mo` | MES screenshot / synthetic | ẩn |
| Execution | `state`, `wc`, `ownerId`, `assignedAt`, `receivedAt`, `startedAt`, `offAt`, `outAt`, `blockingRequest`, `outCheck` | app | — |
| Product | `item` (mã SP), `name`, `purity`, `color`, `previousItem`, `image` | MES screenshot / synthetic | ẩn; tiêu đề = `name` → `item` → `id`; ảnh rỗng → khung "Chưa có hình" |
| Qty / Weight | `qty`, `qtyUnit` (`pcs` → "chiếc"), `previousWeight`, `input`, `weightUnit` ("lượng"; nguồn g / kg được quy đổi một lần khi nạp) | MES screenshot / synthetic | "—"; 0 hiển thị 0.0000 |
| Time | `runMs`, `pauseMs`, `pendingMs`, `standardMs`, `standardTimeDisplay` | app / MES screenshot | Tiêu chuẩn "—"; không cảnh báo vượt giờ khi chỉ có `standardTimeDisplay` |
| Relationships | `childBags`, `requests` | demo | mục Bag con ẩn khi rỗng |

`standardTimeDisplay: "01:00"` là chuỗi MES nguyên gốc; đơn vị (giờ:phút hay phút:giây) chưa xác nhận nên chỉ hiển thị, không tính toán.

## 5. ExecutionConfigurationResolver (`src/execution-config.js`)

`Sevago.Config.resolve(state, bag)` trả về:

| Key | Nguồn | Ghi chú |
| --- | --- | --- |
| `wc` | master data → trạm | name, standardCode, productionUnit, line, seat, machine |
| `executionMode` | WC master → execution config → `settings.model` (demo) | kèm `source` |
| `machine` | `control.hasMachine` + mode | Disabled / N/A ⇒ không bao giờ hiện máy |
| `workflow` | cố định IN → [SETUP] → ON → OFF → OUT | SETUP khi Bag / cấu hình yêu cầu |
| `requiredPhases` | master data | chỉ tham khảo |
| `in` | `operation.in` | `mode: handover / mc-weight`, `allowReject`, `reasons` |
| `out` | `operation.out` + master `out` | `weightMode: none / station / mc`, `weighRequired`, `mcSupervisor`, `full`, `partial`, `noteRequired` |
| `off` | `operation.off`, `checklists`, `childBags` | |
| `fields`, `control`, `missing` | | `missing` liệt kê cấu hình bắt buộc còn thiếu |

Không có nhánh nào dựa trên **tên** Work Center. Thiếu `in` / `out` ⇒ `missing: true` ⇒ IN / OUT bị chặn kèm thông báo; không bao giờ bỏ qua kiểm tra. `checkSupervisor(state, code)` từ chối: rỗng, mã Bag, mã công nhân đang đăng nhập, mã không phải MC.

## 6. Trạm làm việc (station)

- `Core.station(s)` = `Mock.device` + `settings.device` (+ `deviceWc` / `deviceSeat` cũ). Header, trang đăng nhập, Audit, Bag Detail đều đọc từ đây (bỏ hardcode "Seat 08", "XSX · Line 01").
- `Core.worker(s)` trả về `wc` = WC của trạm khi WC đó nằm trong `worker.wcs`. Đăng nhập kiểm tra `wcs`, Seat (nếu trạm yêu cầu) và scope của Authentication Session.
- Demo: Chế độ thử → "Cấu hình Kiosk / WC mẫu" → chọn trạm → kết thúc Worker Session (Audit `station-change`) → đăng nhập lại.

## 7. Fixtures

| Kịch bản | Bag | Nguồn |
| --- | --- | --- |
| A · Wax setting | K6F-F1821736-01935: HTJ_ORDER, K6-ITEM, Đã điều phối, 1.0000 lượng, 1 pcs, không ảnh, tiêu chuẩn "01:00" | MES Screenshot |
| A · Wax setting | 01842, 01787, 01742, 01707, 01633, 01530, 01476, 01335, 01249, 01208 (tiền tố K6F-F1821736-) | Mã: MES Screenshot · SL / TL: Synthetic |
| B · Stone check | SO-261100012: SALES_ORDER, 61Y, 4 chiếc, 4.2130 lượng, IN dùng TL do MC | Giá trị: MES Screenshot · mã Bag: Synthetic |
| C · Máy | MC-DEMO-0001 (SETUP, máy M-2201, 18.2500 g) | Synthetic |
| D · Bag cha / con | 381746438 (C1, C2 – OFF một phần) | Synthetic (đã có) |
| E · Thiếu dữ liệu | K6F-F1821736-LONGCODE-0000987650001-REWORK: không tên / ảnh / tuổi vàng / TL / loại Bag, mã SP dài | Synthetic |

Fixtures được thêm một lần cho công nhân 06312 khi nâng cấp dữ liệu (`Core.upgrade`).

## 8. Formatting (`Sevago.Format`)

| Hàm | Quy tắc |
| --- | --- |
| `weight(v, unit)` | `4.2130 Lượng`; `1,250.0000 Lượng`; null → "—"; 0 → `0.0000 Lượng`; thiếu đơn vị = Lượng; g / kg quy đổi (xem [WEIGHT_UNIT](WEIGHT_UNIT.md)) |
| `qty(v, unit)` | `pcs` → "chiếc"; null → "—"; 0 → "0 chiếc" |
| `tri(t)` | N/A / Tắt / Bật / Bắt buộc / Chưa xác định |
| `text(v)` | null / "" → "—"; 0 → "0" |

Độ chính xác trọng lượng toàn app: 4 số lẻ (mặc định khi cấu hình không hợp lệ cũng là 4).

## 9. Bag Detail động

- Header theo ngữ cảnh; stepper theo `workflow` (không theo Required Phases).
- Cột trái: tiêu đề = tên SP → mã SP; mã SP dài cắt "…" và chạm để xem đầy đủ (không dùng hover); chỉ hiện field có dữ liệu; ảnh rỗng → "Chưa có hình".
- Cột phải: tên WC; dòng phụ = mã chuẩn · xưởng · line · WC code · Seat (nếu có) · máy (chỉ khi có) / "Chỉ người"; thời gian gia công / tạm dừng / pending / tiêu chuẩn.
- Nút theo trạng thái + cấu hình (màu ngữ nghĩa IN #2563EB, SETUP #475569, ON / RESUME #07834F, PAUSE #F5C451, OFF #B93636, OUT #07554B):

| Trạng thái | Nút |
| --- | --- |
| Đã điều phối (`in`) | Tiếp nhận · IN |
| Chờ SETUP / Chờ ON (`ready`) | Bắt đầu SETUP / Bắt đầu · ON |
| Đang SETUP | Báo phát sinh · Bắt đầu · ON |
| Đang ON | PAUSE · OFF |
| PAUSE | Thao tác khác · Tiếp tục · RESUME |
| Chờ OUT (`off`) | [Cân / Đối soát — chỉ khi OUT dùng cân trạm] · Bàn giao · OUT |
| Đã OUT | Lịch sử Bag · Về danh sách |

- Nghiệp vụ theo trạng thái lấy từ cấu hình WC: Wax setting tắt Material Control nhưng vẫn có "Xác thực cân MC". "Khai báo đổi trả" theo công đoạn và vai trò của US-12.
- Drawer "Thông tin Bag": 7 nhóm liền mạch, thêm "Công đoạn" (tên · mã chuẩn · code) và "Xưởng / Line"; không hiện UUID, Created By, Headcount, Utilization.

## 10. IN và Từ chối IN

- Scan-first không đổi. "Tiếp nhận · IN" mở modal: icon, mã Bag, "Loại Bag · WC", "Đã xác thực Barcode · hh:mm", Mã SP, SL bàn giao, TL trước IN; WC `in.mode = mc-weight` hiện "Sử dụng trọng lượng do MC ghi nhận.". Nút: **Từ chối IN** (viền đỏ) + **Xác nhận IN** (xanh #2563EB).
- Sau IN: giao dịch MES, Bag "Chờ làm", không tự ON (không đổi).
- Từ chối IN = bước 2 của cùng modal (không chồng modal): ô tìm kiếm (bàn phím ảo), chip nhóm (Tất cả / Điều phối / Máy móc / Nhân sự / Vật tư), danh sách chọn 1, ghi chú (bắt buộc khi lý do yêu cầu), footer cố định **Quay lại** / **Xác nhận từ chối**. Kết quả: yêu cầu `reject` (kèm `reasonCode`, `reasonCategory`), Bag PENDING (`beforePending = "in"`), Audit `in-rejected`.
- Bag chờ nhận xem ở chế độ chỉ đọc (đang làm Bag khác) vẫn có "Từ chối IN" → mở thẳng bước chọn lý do.
- 14 lý do (tên từ MES screenshot; mã RJ01–RJ14 và nhóm là đề xuất): Cần điều phối lại (sai máy) · Máy đang bảo trì · Máy móc hư không vận hành được · Vắng mặt · Cần điều phối lại (không đủ kỹ năng) · Đang bận (Hướng dẫn đào tạo nhân viên mới) · Đang bận (Hỗ trợ WC khác) · Màu kim loại, stamp tuổi không đúng với nhãn · Loại cast không đúng với bao hàng · Loại findings không đúng với bao hàng · Thiếu số lượng đá · Thiếu số lượng findings · Thiếu số lượng cast · Cast bị rỗ bọt nhiều / biến dạng nặng / thiếu chi tiết.

## 11. OUT theo cấu hình

| `out.weightMode` | Hành vi |
| --- | --- |
| `none` (Wax setting) | Modal OUT: Sản lượng đạt / lỗi, SL bàn giao, "Cân OUT: Không yêu cầu cân", TL trước IN. **Không phải mặc định** — chỉ áp dụng khi WC cấu hình. |
| `station` (B4, WC-M01) | Cân trạm như cũ; chặn khi `weighRequired` và chưa cân. |
| `mc` (Stone check) | OUT thực hiện qua "Xác thực cân MC"; chưa có dữ liệu cân MC ⇒ chặn kèm thông báo. |
| thiếu cấu hình | Chặn OUT: "Thiếu cấu hình OUT của Work Center…" |

MC giám sát (`out.mcSupervisor = required`): ô quét / nhập mã, trạng thái "Chưa quét mã MC giám sát" → "Đã xác thực · MC-021 · Võ Thị Hạnh". Máy quét HID khi modal OUT mở sẽ điền vào ô này. Từ chối mã Bag, mã công nhân đang đăng nhập (không bao giờ tự lấy từ phiên), mã không hợp lệ; mỗi lần quét ghi Audit `out-supervisor` / `out-supervisor-failed`. Bag lưu `outCheck = {at, workerId, weightMode, supervisorId, note}`.

Sau OUT thành công: toast **"Bag OUT thành công"**, về danh sách, làm mới danh sách.

## 12. Status mapping

| Trạng thái MES | `state` | Nhóm đếm (`Core.bagGroup`) |
| --- | --- | --- |
| Đã điều phối | `in` | Chờ nhận |
| Chờ Setup / Chờ ON | `ready` (+ cấu hình SETUP) | Chờ làm |
| Đang Setup | `setup` | Đang xử lý |
| Đang ON | `on` | Đang xử lý |
| Pause | `pause` | Đang xử lý |
| Pending | `pending` (chưa IN → Chờ nhận; đã IN → Đang xử lý) | 1 nhóm duy nhất |
| Chờ OUT | `off` | Chờ bàn giao |
| Chờ QC | — | **chưa có state**, xem BA §15 |
| Đã OUT | `out` | Đã bàn giao |

Mỗi Bag thuộc đúng một nhóm nên bộ đếm không trùng.

## 13. Kiểm thử

- Suite mới `tests/work-center.mjs` (Chromium + Firefox): resolver / tri-state / format; chặn Bag sai WC tại trạm; 05679 không được đăng nhập trạm Wax; Kịch bản A (IN → ON → OFF → OUT không cân + MC giám sát, mã Bag / mã chính mình bị từ chối); B (modal IN có TL do MC, Từ chối IN 14 lý do / tìm "cast" còn 3 / không chồng modal, OUT cần dữ liệu MC); C (máy, SETUP); E (thiếu dữ liệu, mã dài không tràn, chạm xem mã); drawer không có dữ liệu admin; 630 Bag.
- Cập nhật: `core` (78 Bag, độ chính xác 4, không mặc định gram), `receiving-pause` (modal IN mới + Từ chối IN), `bag-info`, `execution-v6`, `list-batch-off`, `business-v6` (4 số lẻ).
- Kết quả: 13 suite × 2 trình duyệt PASS; Portable v1.5 (zip + single file) PASS trên Chromium và Firefox, gồm `work-center` chạy trên bản zip.
- Ảnh: [`docs/screenshots/work-center/`](screenshots/work-center/).

## 14. File thay đổi

`src/execution-config.js` (mới) · `src/mock-data.js` · `src/core.js` (`station`, `workerWcs`, fixtures, độ chính xác / đơn vị) · `src/services.js` · `src/scan-first.js` · `src/execution-view.js` · `src/batch-in.js` · `app.js` · `business.css` · `index.html` · `scripts/build_portable.py` (v1.5) · CI · tests.

## 15. Pending Business Rules (BA / CTO)

1. **Tracking Mode = 1**: ý nghĩa? Hiện chỉ lưu, không dùng.
2. **Full / Partial OUT của Wax setting**: không đọc được từ ảnh. Demo chỉ OUT toàn bộ.
3. **OUT Wax không cân + MC giám sát bắt buộc**: lấy từ luồng TO-BE; cần xác nhận MC giám sát là bắt buộc hay tuỳ chọn, và danh sách MC hợp lệ theo xưởng / ca.
4. **Đơn vị "01:00"** (thời gian tiêu chuẩn): giờ:phút hay phút:giây? Chưa có ⇒ không cảnh báo vượt giờ.
5. **Cấu hình IN** theo WC (bàn giao / TL do MC / cân khi IN): đang là demo-config. Có WC nào bắt buộc cân khi IN không?
6. **Nhóm lý do từ chối IN** và lý do nào bắt buộc ghi chú: mã RJ01–RJ14 và nhóm là đề xuất.
7. **Lý do OFF / checklist theo WC**: chưa có master data thật; Wax đang dùng 3 lý do demo, không checklist.
8. **Chờ QC**: trạng thái MES này chưa có trong app; thuộc nhóm đếm nào?
9. **Đổi trạm khi đang có Bag ON ở WC cũ**: demo cho phép (Bag giữ nguyên, ẩn khỏi danh sách trạm mới). Có cần chặn?
10. **Seat theo WC**: demo dùng danh sách Seat chung cho công nhân (`seats`); MES có phân Seat theo từng WC không?
11. **Mã Work Center thật của Stone check** và các field Control: chưa có ảnh master data.
12. **Đơn vị "lượng"**: từ 11/12/2026 app chuẩn hóa mọi trọng lượng sang Lượng. Các câu hỏi về quy đổi g / kg nằm trong [WEIGHT_UNIT §6](WEIGHT_UNIT.md).
13. **API Contract**: cần endpoint trả về cấu hình WC (đúng các nhóm ở §3) và lý do từ chối IN / OFF / PAUSE theo WC; backend phải kiểm tra lại toàn bộ điều kiện IN / OUT / MC giám sát trên từng giao dịch.
