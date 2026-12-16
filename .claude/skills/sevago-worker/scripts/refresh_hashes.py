#!/usr/bin/env python3
"""Refresh the ?v=<hash> cache keys in index.html after editing CSS / JS."""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
index = ROOT / "index.html"
html = index.read_text(encoding="utf-8")


def fresh(m):
    if m[3] == "initial":  # owned by another change: leave as is
        return m[0]
    digest = hashlib.sha256((ROOT / m[2]).read_bytes()).hexdigest()[:12]
    return f'{m[1]}"{m[2]}?v={digest}"'


new = re.sub(r'((?:href|src)=)"([^"?:]+\.(?:css|js))\?v=(\w+)"', fresh, html)
if new != html:
    index.write_text(new, encoding="utf-8")
print("index.html updated" if new != html else "index.html already up to date")
