import os, shutil, subprocess
html = open('index.html').read()
OLD = '<meta name="viewport" content="width=device-width, initial-scale=1">'
assert OLD in html
tags = '''<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#F7EEDC">
<meta name="robots" content="noindex">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="ميزان">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="application-name" content="ميزان">'''
html = html.replace(OLD, tags, 1)
reg = '<script>if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });</script>\n</body>'
assert '</body>' in html; html = html.replace('</body>', reg, 1)
shutil.rmtree('dist', ignore_errors=True); os.makedirs('dist/icons')
open('dist/index.html', 'w').write(html)
for f in ('manifest.webmanifest', 'sw.js', '_headers'): shutil.copy('pwa/' + f, 'dist/' + f)
for name, size in (('icon-192', 192), ('icon-512', 512), ('icon-maskable-512', 512), ('apple-touch-icon', 180), ('favicon-32', 32)):
    subprocess.check_call(['rsvg-convert', '-w', str(size), '-h', str(size), 'pwa/icon.svg', '-o', f'dist/icons/{name}.png'])
print('dist ok', len(html))
