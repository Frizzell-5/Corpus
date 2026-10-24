"""Turn the artifact fragment (atlas.html) into a standalone HTML document.

usage: make_app.py atlas.html out.html --online|--offline
--online  : adds manifest, service worker and a link back to the project page (for the website)
--offline : self-contained copy for the downloadable zip (opens by double-click, no server needed)
"""
import sys, re

src, out, mode = sys.argv[1], sys.argv[2], sys.argv[3]
html = open(src, encoding='utf-8').read()
cdn = {
    'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js': 'vendor/three.min.js',
    'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js': 'vendor/OrbitControls.js',
}
for a, b in cdn.items():
    assert a in html, a
    html = html.replace(a, b)

head, body = html.split('<div id="app">', 1)
body = '<div id="app">' + body
version = open('VERSION').read().strip()
meta = f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Corpus Atlas: zoom from the whole human body to organs, nephrons, single cells and every membrane transporter, with live physiology, drugs and diseases.">
<meta name="theme-color" content="#11121b">
<meta name="generator" content="Corpus Atlas {version}">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="icons/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="icons/icon-180.png">
'''
tail = ''
if mode == '--online':
    meta += '<link rel="manifest" href="manifest.webmanifest">\n'
    body = body.replace('<button class="hbtn" id="libBtn">',
                        '<a class="hbtn" href="./" style="text-decoration:none">About</a>\n    <button class="hbtn" id="libBtn">', 1)
    tail = "<script>if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});</script>\n"
doc = f'<!doctype html>\n<html lang="en">\n<head>\n{meta}{head.strip()}\n</head>\n<body>\n{body.strip()}\n{tail}</body>\n</html>\n'
open(out, 'w', encoding='utf-8').write(doc)
print('wrote', out)
