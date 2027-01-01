"""يبني نسخة الكمبيوتر: ملف HTML واحد فيه الطائرات والأصوات. الاستعمال: python3 tools/build_pc.py out.html"""
import base64, os, re, sys
R = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs')
rd = lambda f: open(os.path.join(R, f), encoding='utf-8').read()
glb = lambda f: 'data:model/gltf-binary;base64,' + base64.b64encode(open(os.path.join(R, 'models', f), 'rb').read()).decode()
s = rd('index.html')
m = re.findall(r'<script src="models/kc10snd\.js[^>]*></script>', s); assert len(m) == 1, m
s = s.replace(m[0], '<script>' + rd('models/kc10snd.js') + '</script>')
g = re.search(r'<script[^>]*GLTFLoader[^>]*></script>', s); assert g, 'GLTFLoader'
lic = '\n'.join(rd('models/LICENSE-%s.txt' % n) for n in ('kc10', 'b787', 'f15', 'an225', 'veh')).replace('--', '- -')
def sub1(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)
src = {'KC10_SRC': 'kc10.glb', 'B787_SRC': 'b787.glb', 'F15_SRC': 'f15.glb', 'AN_SRC': 'an225.glb', 'STORM_SRC': 'storm.glb', 'VEH_SRC': 'veh.glb'}
for k, f in src.items():
    assert 'window.%s||' % k in s, k
blk = '\n<!-- ' + lic + ' -->\n<script>window.PC_FILE=1;' + ''.join('window.%s="%s";' % (k, glb(f)) for k, f in src.items()) + '</script>\n<script>' + rd('models/f15snd.js') + '</script>\n'
s = s[:g.end()] + blk + s[g.end():]
# المكتبات داخل الملف نفسه
for n in ('three.min', 'GLTFLoader', 'leaflet'):
    t = '<script src="lib/%s.js"></script>' % n
    s = sub1(s, t, '<script>' + rd('lib/%s.js' % n) + '</script>')
# لا ملفات جانبية بجوار النسخة المنفردة
s = re.sub(r'<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\s*', '', s)
i = s.rindex("<script>if('serviceWorker' in navigator)"); s = s[:i] + s[s.index('</script>', i) + 9:]
b = re.search(r'const CUR=(\d+);', s)[1]
s = s.replace('<head>', '<head>\n<!-- YAHYA AIR - نسخة الكمبيوتر %s -->' % b, 1)
open(sys.argv[1], 'w', encoding='utf-8').write(s)
print('build', b, round(len(s.encode()) / 1e6, 1), 'MB')
