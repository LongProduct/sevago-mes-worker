#!/bin/sh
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
