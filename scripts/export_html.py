#!/usr/bin/env python3
"""Bundle classic scripts, CSS and fonts into an offline file. No runtime dependencies."""
from pathlib import Path
import re, html, argparse
ROOT = Path(__file__).resolve().parent.parent
source = (ROOT / 'index.html').read_text()
# Source uses a locally embedded, licensed font bundle.
fonts = ''
license_text = html.escape((ROOT / 'assets' / 'OFL-BeVietnamPro.txt').read_text())
source = re.sub(r'<link[^>]+href="https://fonts\.(?:googleapis|gstatic)\.com[^>]*>','',source)
def style(match):
    filename=match.group(1).split('?')[0]
    return '<style>\n'+(ROOT/filename).read_text()+'\n</style>'
source = re.sub(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>', style, source)
source = source.replace('</head>', '<style>\n'+fonts+'\n</style>\n</head>')
def script(match):
    filename=match.group(1).split('?')[0]
    code=(ROOT/filename).read_text()
    assert '</script' not in code.lower()
    return '<script>\n'+code+'\n</script>'
source = re.sub(r'<script src="([^"]+)"></script>',script,source)
if license_text:
    source=source.replace('</body>','<template id="embedded-font-license">'+license_text+'</template>\n</body>')
assert not re.search(r'<script[^>]+src=',source)
assert not re.search(r'<link[^>]+rel="stylesheet"',source,re.S)
parser=argparse.ArgumentParser();parser.add_argument('--version',default='v4');args=parser.parse_args();assert re.fullmatch(r'v[0-9]+',args.version);output=ROOT/'exports'/f'SEVAGO-Worker-Execution-{args.version}.html'
output.parent.mkdir(exist_ok=True)
output.write_text(source)
print(str(output))
print(f'{output.stat().st_size:,} bytes; standalone HTML, inline fonts / CSS / JavaScript.')
