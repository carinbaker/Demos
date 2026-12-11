"""Bundle Song Maker+ into one self-contained HTML file (dist/song-maker-plus.html).

Handy for sharing or hosting anywhere: everything (Tone.js, scripts, styles,
the silent audio clip) is inlined, so the single file works on its own.
Usage:  python3 build-single-file.py
"""
import base64, os, re

here = os.path.dirname(os.path.abspath(__file__))
read = lambda p: open(os.path.join(here, p), encoding='utf-8').read()

html = read('index.html')
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + read('style.css') + '\n</style>')
for src in re.findall(r'<script src="([^"]+)"></script>', html):
    code = read(src).replace('</script', '<\\/script')
    html = html.replace(f'<script src="{src}"></script>', f'<script>\n{code}\n</script>')
wav = base64.b64encode(open(os.path.join(here, 'silence.wav'), 'rb').read()).decode()
html = html.replace('src="silence.wav"', f'src="data:audio/wav;base64,{wav}"')
# Icons, manifest and offline cache only make sense in the hosted folder version.
html = re.sub(r'\s*<link rel="(apple-touch-icon|icon|manifest)"[^>]*>', '', html)
html = html.replace("navigator.serviceWorker.register('sw.js')", "Promise.reject()")

os.makedirs(os.path.join(here, 'dist'), exist_ok=True)
out = os.path.join(here, 'dist', 'song-maker-plus.html')
open(out, 'w', encoding='utf-8').write(html)
print('wrote', out, len(html) // 1024, 'KB')
