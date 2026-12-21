#!/bin/bash
# Run every suite through file:// (no dev server needed).
#   bash regression.sh [chromium|firefox] [suite ...]
# Exit code is always 0: compare the FAIL lines with references/testing.md.
root=$(cd "$(dirname "$0")/../../../.." && pwd); cd "$root" || exit 1
browser=${1:-chromium}; shift
logs=${LOG_DIR:-/tmp/sevago-tests}; mkdir -p "$logs"
[ -n "$APP_URL" ] || APP_URL="file://${root// /%20}/index.html"
export APP_URL BROWSER=$browser
if [ $# -eq 0 ]; then
  for f in tests/*.mjs; do
    n=$(basename "$f" .mjs)
    case $n in helpers|playwright|portable) ;; *) set -- "$@" "$n";; esac
  done
fi
for n in "$@"; do
  log="$logs/$browser-$n.log"
  limit=240; [ "$n" = responsive-audit ] && limit=900
  if perl -e 'alarm shift; exec @ARGV' $limit node "tests/$n.mjs" >"$log" 2>&1; then echo "PASS $n"
  else echo "FAIL $n $(grep -oE "$n\.mjs:[0-9]+" "$log" | head -1)"; fi
done
