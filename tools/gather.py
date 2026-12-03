#!/usr/bin/env python3
"""Aces of the Hollow's art and sound, gathered from a Hollowbound checkout (which holds Velscour's) into assets/.
   python3 tools/gather.py /path/to/hollowbound [/path/to/velscour]
Only what the game shows is taken: the creatures of its five chapters (the bestiary cut down to them), six heroes,
the interface metal, item pictures, five wall textures and the music sets in src/audio.js. With a Velscour checkout
the pedlar and the chests are cut again as well (otherwise they are kept as they are)."""
import sys, json, re, shutil
from pathlib import Path

HB = Path(sys.argv[1]); ROOT = Path(__file__).resolve().parents[1]; OUT = ROOT / 'assets'
def cp(rel, to=None):
    dst = OUT / (to or rel); dst.parent.mkdir(parents=True, exist_ok=True); shutil.copy(HB / 'assets' / rel, dst)

data = (ROOT / 'src/data.js').read_text(); audio = (ROOT / 'src/audio.js').read_text()
# creatures: every [group, sheet] pool named in data.js
pools = set(re.findall(r"\['(\w+)', '(\w+)'\]", data))
b = json.loads((HB / 'assets/bestiary.json').read_text())
rows = [r for r in b['rows'] if (r[12], r[13]) in pools]
files = sorted({b['files'][r[2]] for r in rows})
for r in rows: r[2] = files.index(b['files'][r[2]])
(OUT).mkdir(exist_ok=True)
(OUT / 'bestiary.json').write_text(json.dumps({'cols': b['cols'], 'files': files, 'rows': rows}, separators=(',', ':')))
for f in files: cp(f)
classes = re.findall(r"^  (\w+): \{ icon:", data, re.M)
for c in classes: cp(f'sprites/select/hd/{c}.webp'); cp(f'ui/skills/{c}_skills.png')
for s in set(re.findall(r"\['(\w+)', 1024,", data)): cp(f'sprites/held/{s}.webp')
goods = set(re.findall(r"\w+: '(\w+)'", data[data.index('const GOODS'):data.index('const W =')]))
for g in goods: cp(f'ui/kit/goods/{g}.webp')
for i in ['gold', 'slot_main', 'slot_chest', 'slot_neck']: cp(f'ui/kit/icons/{i}.webp')
for f in (HB / 'assets/ui/hb').glob('*.webp'): cp(f'ui/hb/{f.name}')
for f in ['ui/logo.webp', 'ui/potion_red.png', 'ui/favicon.ico', 'ui/icon-180.png', 'ui/icon-192.png']: cp(f)
for t in set(re.findall(r"tex: '(\w+)'", data)): cp(f'env/textures/surfaces/{t}.png', f'tex/{t}.png')
for m in set(re.findall(r"'([a-z]+_[a-z0-9_]+)'", audio[audio.index('const MUSIC'):audio.index('export function unlock')])): cp(f'audio/music/{m}.mp3', f'music/{m}.mp3')
if (HB / 'assets/poker').exists():
    for f in (HB / 'assets/poker').iterdir(): cp(f'poker/{f.name}', f'props/{f.name}')
shutil.copy(HB / 'src/core/foley.js', ROOT / 'src/foley.js')
n = sum(1 for p in OUT.rglob('*') if p.is_file()); size = sum(p.stat().st_size for p in OUT.rglob('*') if p.is_file())
print(f'{len(rows)} creatures on {len(files)} sheets; {n} files, {size / 1e6:.1f} MB')
