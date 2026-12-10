#!/bin/sh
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
