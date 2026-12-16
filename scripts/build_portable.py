#!/usr/bin/env python3
"""Build SEVAGO Worker Portable (USB, offline) from the current source.

Outputs (source files are only read, never moved or modified):
  exports/SEVAGO-Worker-Portable/            unpacked portable folder
  exports/SEVAGO-Worker-Portable-v1.0.zip    Version A
  exports/SEVAGO-Worker-SingleFile-v1.0.html Version B

The app is classic <script>/<link> HTML with inline fonts (base64), inline SVG
icons and in-browser mock adapters, so it runs from file:// with no web server
and no Python/Node runtime on the target machine. Launchers only open a browser.
"""
from pathlib import Path
import base64, datetime, html, os, re, shutil, stat, subprocess, zipfile

VERSION = "1.11"
ROOT = Path(__file__).resolve().parent.parent
EXPORTS = ROOT / "exports"
NAME = "SEVAGO-Worker-Portable"
OUT = EXPORTS / NAME
APP = OUT / "app"
ZIP = EXPORTS / f"{NAME}-v{VERSION}.zip"
SINGLE = EXPORTS / f"SEVAGO-Worker-SingleFile-v{VERSION}.html"
TODAY = datetime.date.today().isoformat()


def git(*args):
    try:
        return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()
    except Exception:
        return ""


COMMIT = git("rev-parse", "--short", "HEAD") or "unknown"
DIRTY = bool(git("status", "--porcelain", "--", ".", ":!exports"))
BUILD = f"v{VERSION} · {TODAY} · {COMMIT}{' + local changes' if DIRTY else ''}"

source = (ROOT / "index.html").read_text()
# Runtime files = exactly what index.html references (+ font licence).
refs = re.findall(r'(?:href|src)="([^"?#:]+\.(?:css|js))(?:\?[^"]*)?"', source)
runtime = sorted(set(refs)) + ["assets/OFL-BeVietnamPro.txt"]
product_assets = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "assets/products").rglob("*") if p.is_file())
runtime += product_assets
for f in runtime:
    if not (ROOT / f).is_file():
        raise SystemExit(f"Missing runtime file: {f}")
    text = (ROOT / f).read_text() if f.endswith((".css", ".js")) else ""
    if re.search(r"https?://(?!www\.w3\.org/2000/svg)", text):
        raise SystemExit(f"External URL found in {f}; portable build must be offline")

# ---------------- Version A: portable folder ----------------
if OUT.exists():
    shutil.rmtree(OUT)
APP.mkdir(parents=True)
for f in runtime:
    dst = APP / f
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / f, dst)
# Relative paths only; drop dev cache-busting query strings.
portable_index = re.sub(r'((?:href|src)="[^"?]+)\?v=[^"]*"', r'\1"', source)
portable_index, stamped = re.subn(
    r'<meta name="sevago-build" content="([^"\s]+)[^"]*" />',
    f'<meta name="sevago-build" content="{html.escape(BUILD)}" />',
    portable_index,
)
if stamped != 1 or f'name="sevago-build" content="v{VERSION} ' not in source:
    raise SystemExit(f"index.html must carry the version v{VERSION} once (meta sevago-build)")
(APP / "index.html").write_text(portable_index)

LINUX = r"""#!/bin/sh
# SEVAGO Worker Portable — Linux launcher (Firefox preferred).
# Runs from file:// — no web server, no Python/Node needed.
#   ./start-linux.sh           open in a normal window (F11 = fullscreen)
#   ./start-linux.sh --kiosk   open fullscreen kiosk (Firefox/Chromium not already running)
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
APP="$DIR/app/index.html"
if [ ! -f "$APP" ]; then
  echo "Khong tim thay app/index.html. Hay giai nen day du thu muc SEVAGO-Worker-Portable." >&2
  exit 1
fi
KIOSK=""
[ "$1" = "--kiosk" ] && KIOSK=1
case "$DIR" in
  /media/*|/run/media/*|/mnt/*)
    echo "Canh bao: dang chay tu USB. Nen copy thu muc vao thu muc Home (vd ~/SEVAGO-Worker-Portable)." >&2 ;;
esac
for b in firefox firefox-esr; do
  if command -v "$b" >/dev/null 2>&1; then
    echo "Mo bang $b: $APP"
    if [ -n "$KIOSK" ]; then exec "$b" --kiosk "$APP"; else exec "$b" --new-window "$APP"; fi
  fi
done
if command -v flatpak >/dev/null 2>&1 && flatpak info org.mozilla.firefox >/dev/null 2>&1; then
  echo "Mo bang Firefox (Flatpak): $APP"
  if [ -n "$KIOSK" ]; then exec flatpak run org.mozilla.firefox --kiosk "$APP"; else exec flatpak run org.mozilla.firefox --new-window "$APP"; fi
fi
for b in chromium chromium-browser google-chrome google-chrome-stable microsoft-edge; do
  if command -v "$b" >/dev/null 2>&1; then
    echo "Khong co Firefox. Mo bang $b: $APP"
    if [ -n "$KIOSK" ]; then exec "$b" --kiosk "$APP"; else exec "$b" --new-window "$APP"; fi
  fi
done
if command -v xdg-open >/dev/null 2>&1; then
  echo "Mo bang trinh duyet mac dinh: $APP"
  exec xdg-open "$APP"
fi
echo "Khong tim thay trinh duyet. Cai Firefox hoac mo truc tiep file: $APP" >&2
exit 1
"""

WINDOWS = r"""@echo off
rem SEVAGO Worker Portable - Windows launcher (Firefox preferred, then Edge/Chrome).
rem Runs from file:// - no web server, no Python/Node needed. Add --kiosk for fullscreen kiosk.
setlocal
set "APP=%~dp0app\index.html"
if not exist "%APP%" (
  echo Khong tim thay app\index.html. Hay giai nen day du thu muc SEVAGO-Worker-Portable.
  pause
  exit /b 1
)
set "MODE=-new-window"
if /i "%~1"=="--kiosk" set "MODE=--kiosk"
for %%F in ("%ProgramFiles%\Mozilla Firefox\firefox.exe" "%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe" "%LocalAppData%\Mozilla Firefox\firefox.exe") do (
  if exist %%F (
    start "" %%F %MODE% "%APP%"
    exit /b 0
  )
)
for %%F in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe") do (
  if exist %%F (
    if /i "%~1"=="--kiosk" (start "" %%F --kiosk "%APP%") else (start "" %%F --new-window "%APP%")
    exit /b 0
  )
)
start "" "%APP%"
exit /b 0
"""

MACOS = r"""#!/bin/sh
# SEVAGO Worker Portable — macOS launcher (Firefox preferred). No server/runtime needed.
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
APP="$DIR/app/index.html"
if [ ! -f "$APP" ]; then
  echo "Khong tim thay app/index.html. Hay giai nen day du thu muc SEVAGO-Worker-Portable."
  exit 1
fi
for a in "Firefox" "Google Chrome" "Microsoft Edge" "Chromium"; do
  if open -Ra "$a" >/dev/null 2>&1; then
    echo "Mo bang $a: $APP"
    open -na "$a" --args "$APP" 2>/dev/null || open -a "$a" "$APP"
    exit 0
  fi
done
open "$APP"
"""

GUIDE = f"""SEVAGO WORKER PORTABLE – HƯỚNG DẪN SỬ DỤNG
Phiên bản: {BUILD}
================================================================

Đây là bản DEMO / THỬ NGHIỆM. Dữ liệu là dữ liệu mẫu, không kết nối MES thật,
không gửi bất kỳ dữ liệu nào lên hệ thống Production. Không cần Internet.

1. YÊU CẦU
- Trình duyệt: Firefox (khuyến nghị, đã kiểm thử) hoặc Chromium / Google Chrome / Microsoft Edge.
- Hệ điều hành: Linux (ưu tiên), Windows 10/11, macOS.
- KHÔNG cần cài Node.js, npm, Python hay web server. Ứng dụng mở trực tiếp file HTML.
- Màn hình khuyến nghị: 1024 × 600, nằm ngang (Landscape), Zoom trình duyệt 100% (Ctrl+0).

2. COPY QUA USB
- Copy file SEVAGO-Worker-Portable-v{VERSION}.zip vào USB.
- Trên máy xưởng, copy file zip từ USB vào thư mục Home (Linux: /home/<tên>/),
  KHÔNG chạy trực tiếp từ USB: Firefox dạng Snap/Flatpak thường không đọc được ổ USB,
  và dữ liệu demo sẽ gắn với đường dẫn thư mục.

3. GIẢI NÉN
- Linux: chuột phải file zip → "Extract Here", hoặc lệnh: unzip SEVAGO-Worker-Portable-v{VERSION}.zip
- Windows: chuột phải → "Extract All…".  macOS: nhấp đúp file zip.
- Sau khi giải nén có thư mục SEVAGO-Worker-Portable gồm: app/, start-linux.sh,
  start-windows.bat, start-macos.command, HUONG-DAN.txt, VERSION.txt, CHANGELOG.md.
- Đường dẫn có khoảng trắng vẫn chạy được.

4. MỞ ỨNG DỤNG
- Linux: mở Terminal trong thư mục SEVAGO-Worker-Portable, chạy:
      sh start-linux.sh
  hoặc chế độ Kiosk toàn màn hình (đóng Firefox trước):
      sh start-linux.sh --kiosk
  (Có thể chuột phải start-linux.sh → Properties → cho phép chạy như chương trình.)
  Launcher tìm lần lượt: Firefox → Firefox ESR → Firefox Flatpak → Chromium/Chrome/Edge → trình duyệt mặc định.
- Windows: nhấp đúp start-windows.bat (Firefox → Edge → Chrome → mặc định).
- macOS: nhấp đúp start-macos.command. Lần đầu có thể cần chuột phải → Open,
  hoặc chạy:  xattr -d com.apple.quarantine start-macos.command
- Cách thủ công (mọi hệ điều hành): mở Firefox, kéo thả file app/index.html vào cửa sổ,
  hoặc File → Open File… → chọn app/index.html.

5. FULLSCREEN
- Nhấn F11, hoặc nút Fullscreen (biểu tượng khung) trên Header của ứng dụng.
- Kiosk: start-linux.sh --kiosk / start-windows.bat --kiosk (thoát bằng Alt+F4).

6. DÙNG DỮ LIỆU DEMO
- CÁCH NHANH: ở màn đăng nhập, chạm tên trạm rồi chạm tên nhân viên ở bảng xanh bên trái.
  Mật khẩu chung 123456. Tài khoản trạm → mã nhân viên:
  giacong.demo → 06312, 05679, 00887, 01001 (Tổ trưởng) · wax.demo → 03101, 03102
  stone.demo → 02468 · ducmay.demo → 04201. "Đổi trạm khác" để sang trạm khác.
- Bước 1 · Đăng nhập hệ thống: tài khoản worker.demo, mật khẩu 123456
  (chạm ô nhập hoặc icon bàn phím để mở bàn phím ảo; mật khẩu luôn được che).
- Bước 2 · Đăng nhập nhân viên: chạm bàn phím số để nhập MÃ NHÂN VIÊN
  (giữ nguyên số 0 đầu mã) → "Đăng nhập".
  Mã demo: 06312 (Thiên Bụt), 05679 (Mai Phương · 16 Bag), 00887 (Trần Thị Trang · 12 Bag).
- Đổi nhân viên: nút "Đổi người" trên header (hoặc icon trên màn Bag) → người mới
  tự nhập mã của mình. Không cần nhập lại mật khẩu hệ thống. Bag và Timer giữ nguyên.
- Menu nhân viên: Đổi nhân viên · Đổi ca · Khóa màn hình · Đăng xuất hệ thống.
  Thử lỗi: 04410 (đã ngừng hoạt động), 09999 (không có quyền tại trạm).
  Phím "Xóa" xóa toàn bộ, phím ⌫ xóa một số. Có thể gõ bằng bàn phím vật lý + Enter.
- QUÉT TRƯỚC KHI LÀM (Scan-first): chạm Bag chưa nhận / chưa bắt đầu sẽ mở cửa sổ
  "Quét mã Bag". Quét mã trên Bag vật lý → tự mở đúng Bag. Quét sai mã → báo lỗi, quét lại.
  Quét không tự IN hoặc ON. "Quét nhiều Bag · IN" để nhận nhiều Bag một lần.
  Nhập mã dự phòng (khi Scanner hỏng) cần quyền + lý do và được ghi Audit Log.
- Kịch bản ca 20 Bag (MC bàn giao 3 đợt 5/7/8): Chế độ thử → "Ca 20 Bag · MC bàn giao 3 đợt".
- Chế độ thử (chân trang, góc phải "Chế độ thử"):
  · Nạp tình huống IN / ready / SETUP / ON / PAUSE / PENDING / OFF cho Bag 381746438.
  · Nạp ca QC, QC phân công thêm Bag (giả lập QC).
  · Nạp MC · 3 Bag Chờ OUT + dữ liệu cân (giả lập MC gửi dữ liệu cân).
  · Mô phỏng quét mã Bag, giao dịch bị MES từ chối, mất kết nối MES.
- Scanner giả lập: trong cửa sổ "Quét mã Bag" có các nút "Mô phỏng Scanner (Demo)"
  (đúng Bag, Bag khác, Bag công nhân khác, Bag sai công đoạn, mã không tồn tại).
  Máy quét USB dạng bàn phím (HID) dùng được trực tiếp: quét khi không cần chạm ô nhập nào.
- Nhận Bag (IN): quét mã Bag → "Tiếp nhận · IN" → kiểm tra thông tin bàn giao (chỉ xem)
  → "Xác nhận IN". Khi IN không cân và không nhập số lượng / trọng lượng.
  "Từ chối IN" nằm trong cùng cửa sổ: chọn 1 lý do (tìm kiếm / lọc nhóm) → "Xác nhận từ chối".
- Trạm / Work Center demo: Chế độ thử → "Cấu hình Kiosk / WC mẫu" → chọn trạm
  (B4 · Gia công, WC-0006 · Wax setting, WC-0137 · Stone check, WC-M01 · Đúc máy (Demo))
  → Lưu → đăng nhập lại 06312. Mỗi trạm có cấu hình IN / OUT riêng:
  · Wax setting: OUT không cân, cần quét mã MC giám sát (demo: MC-021 hoặc MC-034).
  · Stone check: IN dùng trọng lượng do MC ghi nhận; OUT cần dữ liệu cân MC.
  · Đúc máy (Demo): có máy M-2201, yêu cầu SETUP trước ON.
- Đổi trả Đá / Finding: Tác vụ khác → "Khai báo đổi trả". Chọn loại xong ứng dụng tự PAUSE Bag rồi mở form.
  · Đá: trạm WC-0137 · Stone check, mã 02468. Finding và trang quản lý "Đổi trả": trạm B4, mã 01001 (Tổ trưởng).
  · Mở nhanh Bag ở ON: Chế độ thử → "Đổi trả Đá / Finding (Kho, KHSX, MC)" → chọn Bag US12-DEMO (MO 1, 5 hoặc 20 sản phẩm).
  · Thiếu một phần: RUBY-3MM / DCP-08 tổng 5 (tồn 4). Thiếu toàn bộ: CZ-WH-1.5MM / BACK-05.
  · Cùng bảng đó giả lập Kho không phản hồi, tạo Rework, bổ sung, MC chuyển vật tư.
- Cân giả lập (cân sản xuất / OUT / MC): trong form cân nhập "Giá trị đặt lên cân (mô phỏng)" → TARE → Đọc cân.
- Dữ liệu thử được lưu trong trình duyệt (Local Storage) và còn lại khi tải lại
  hoặc khởi động lại trình duyệt, miễn là mở cùng trình duyệt và cùng thư mục.

7. RESET DỮ LIỆU DEMO
- Chế độ thử → "Đặt lại dữ liệu demo" → xác nhận. Ứng dụng quay về dữ liệu mẫu ban đầu.
- Hoặc xóa dữ liệu trang của trình duyệt (Firefox: Settings → Privacy → Cookies and Site Data).

8. NẾU KHÔNG MỞ ĐƯỢC
- "Không tìm thấy trình duyệt": cài Firefox (Linux: sudo apt install firefox-esr) hoặc mở app/index.html thủ công.
- Trang trắng / không đọc được file: copy thư mục vào Home rồi mở lại (Snap/Flatpak không đọc USB).
- start-linux.sh không chạy: dùng lệnh  sh start-linux.sh  (không cần quyền thực thi).
- Hiển thị quá to/nhỏ: nhấn Ctrl+0 để về Zoom 100%.
- Dữ liệu không được lưu (thông báo "Chỉ lưu phiên" ở chân trang): trình duyệt đang ở chế độ
  riêng tư hoặc chặn Local Storage → mở cửa sổ thường.
- Muốn bắt đầu lại sạch: dùng Reset demo (mục 7).

9. GIỚI HẠN PHẦN CỨNG THẬT
- Scanner: chỉ hỗ trợ máy quét dạng bàn phím USB (HID) gõ mã + Enter. Chưa hỗ trợ Scanner
  qua cổng COM/Serial, Bluetooth SDK hay camera.
- Cân điện tử: CHƯA kết nối cân thật (Serial/USB/TCP). Số cân là giá trị mô phỏng nhập tay.
- MES / đăng nhập / QC / MC / yêu cầu phát sinh: đều là mô phỏng trong trình duyệt.
- Máy in, thẻ nhân viên thật, ảnh sản phẩm thật: chưa tích hợp.
- Fullscreen phụ thuộc quyền trình duyệt; Kiosk không khóa hệ điều hành.

Phiên bản: {BUILD}
"""

VERSION_TXT = f"""SEVAGO Worker Execution — Portable
Version: {VERSION}
Build: {BUILD}
Build date: {TODAY}
Source commit: {COMMIT}{' (with uncommitted local changes)' if DIRTY else ''}
Runtime: browser only (file://). No server, Python or Node.js required.
Data: demo data only; stored in browser Local Storage.
Font: Be Vietnam Pro (SIL OFL 1.1, app/assets/OFL-BeVietnamPro.txt).
"""

(OUT / "start-linux.sh").write_text(LINUX)
(OUT / "start-macos.command").write_text(MACOS)
(OUT / "start-windows.bat").write_text(WINDOWS.replace("\n", "\r\n"))
(OUT / "HUONG-DAN.txt").write_text(GUIDE)
(OUT / "VERSION.txt").write_text(VERSION_TXT)
shutil.copy2(ROOT / "CHANGELOG.md", OUT / "CHANGELOG.md")
for f in ("start-linux.sh", "start-macos.command"):
    p = OUT / f
    p.chmod(p.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)

# ZIP with a top-level folder and executable bits preserved.
if ZIP.exists():
    ZIP.unlink()
with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for path in sorted(OUT.rglob("*")):
        if path.is_dir() or path.name == ".DS_Store":
            continue
        arc = f"{NAME}/{path.relative_to(OUT).as_posix()}"
        info = zipfile.ZipInfo(arc, date_time=datetime.datetime.now().timetuple()[:6])
        mode = 0o755 if path.suffix in (".sh", ".command") else 0o644
        info.external_attr = (stat.S_IFREG | mode) << 16
        info.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(info, path.read_bytes())

# ---------------- Version B: single HTML ----------------
def inline_style(m):
    return "<style>\n" + (APP / m.group(1)).read_text() + "\n</style>"


def inline_script(m):
    code = (APP / m.group(1)).read_text()
    # Keep the folder build relative; embed local demo pictures in the single
    # HTML so it remains self-contained when copied without its assets folder.
    for rel in product_assets:
        if rel.endswith((".webp", ".jpg", ".jpeg")) and rel in code:
            mime = "image/webp" if rel.endswith(".webp") else "image/jpeg"
            code = code.replace(rel, "data:" + mime + ";base64," + base64.b64encode((APP / rel).read_bytes()).decode())
    assert "</script" not in code.lower()
    return "<script>\n" + code + "\n</script>"


single = re.sub(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>', inline_style, portable_index)
single = re.sub(r'<script src="([^"]+)"></script>', inline_script, single)
single = single.replace(
    "</body>",
    '<template id="demo-photo-attributions">'
    + html.escape((APP / "assets/products/SOURCES.md").read_text())
    + "</template>\n"
    + '<template id="embedded-font-license">'
    + html.escape((APP / "assets/OFL-BeVietnamPro.txt").read_text())
    + "</template>\n</body>",
)
assert not re.search(r"<script[^>]+src=", single)
assert not re.search(r'<link[^>]+rel="stylesheet"', single)
SINGLE.write_text(single)

print(OUT)
print(f"{ZIP}  ({ZIP.stat().st_size:,} bytes)")
print(f"{SINGLE}  ({SINGLE.stat().st_size:,} bytes)")
print("Build:", BUILD)
