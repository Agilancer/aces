#!/usr/bin/env python3
"""Build the card-art kit handed to an outside painter (ChatGPT or a person): dist/aces-card-art-kit.zip.
   python3 tools/cardkit/make_kit.py
Writes kit/parts.json and kit/PROMPTS.md from content.py, copies kit/ to dist/aces-card-art/, draws its templates/ and
a placeholder deck preview with kit/cardkit.py, and zips it. What comes back (aces-card-art-return.zip) holds parts/
named as in parts.json; `python3 cardkit.py build --width=N --out=DIR` in an unpacked kit lays out the deck from them."""
import json, shutil, subprocess, sys, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import content as C  # noqa: E402

KIT, DIST = HERE / 'kit', HERE.parents[1] / 'dist'
NAME = 'aces-card-art'

order = C.ORDER + [p['id'] for p in C.PARTS if p['id'] not in C.ORDER]
assert sorted(order) == sorted(p['id'] for p in C.PARTS), 'ORDER names a part twice or misses one'
parts = {'kit_version': C.KIT_VERSION, 'style': C.STYLE, 'never': C.NEVER, 'suits': C.SUITS, 'kinds': C.KINDS,
         'order': order, 'order_note': C.ORDER_NOTE, 'parts': C.PARTS}
(KIT / 'parts.json').write_text(json.dumps(parts, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')

REF = {'pip': '`templates/pip_{suit}_shape.png` (the exact silhouette)', 'ace': '`templates/ace_{suit}_shape.png` (the shape, with the game sigil inside)',
       'court': '`templates/guide_court.png` (the trims, the waist line, the corner kept plain)', 'face': '`templates/guide_face_frame.png`',
       'joker': '`templates/guide_joker.png`', 'back': '`templates/guide_back.png`'}
P = {p['id']: p for p in C.PARTS}
md = ['# Prompts', '',
      'Every part to paint, in the order to paint it. Each block below is the **whole** prompt: style, suit, subject and the',
      'technical rules together, ready to paste into an image tool. (`python3 cardkit.py prompt <id>` prints the same.)', '',
      C.ORDER_NOTE, '',
      'After each image: save it as the file name given (into `parts/`), or run `python3 cardkit.py add <image> <id>`.', '',
      '| # | Save as | What | Size | Background |', '|---|---|---|---|---|']
for n, pid in enumerate(order, 1):
    p, k = P[pid], C.KINDS[P[pid]['kind']]
    md.append(f"| {n} | `parts/{pid}.png` | {p['title']}{'' if p['required'] else ' *(optional)*'} | {k['size']} | {'transparent' if k['alpha'] else 'full card' if k['size'] == '1024x1536' else 'plain'} |")
md.append('')
for n, pid in enumerate(order, 1):
    p, k = P[pid], C.KINDS[P[pid]['kind']]
    full = '\n\n'.join([C.STYLE] + ([C.SUITS[p['suit']]] if p.get('suit') else []) + ['Subject: ' + p['subject'], k['tech'], C.NEVER])
    md += [f"## {n}. `{pid}`: {p['title']}{'' if p['required'] else ' (optional)'}", '',
           f"- **Save as:** `parts/{pid}.png`",
           f"- **Size:** {k['size']}" + (', transparent background (or flat pure white)' if k['alpha'] else ''),
           f"- **Used for:** {p['used']}",
           f"- **Layout reference:** {REF[p['kind']].format(suit=p.get('suit', ''))}", '',
           '```text', full, '```', '']
(KIT / 'PROMPTS.md').write_text('\n'.join(md), encoding='utf-8')

# stage, draw, zip
stage = DIST / NAME
if stage.exists():
    shutil.rmtree(stage)
shutil.copytree(KIT, stage, ignore=shutil.ignore_patterns('deck', 'previews', 'templates', '__pycache__', '*.zip', '.cache'))
for d in ('parts', 'overrides'):
    for f in (stage / d).iterdir():
        if f.name != 'README.txt':
            f.unlink()
run = lambda *a: subprocess.run([sys.executable, str(stage / 'cardkit.py'), *a], check=True, cwd=stage)
run('templates')
run('build')
shutil.rmtree(stage / 'deck')
out = DIST / f'{NAME}-kit.zip'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(stage.rglob('*')):
        if f.is_file():
            z.write(f, f'{NAME}/{f.relative_to(stage)}')
print(f'{out} ({out.stat().st_size / 1e6:.1f} MB, {sum(1 for f in stage.rglob("*") if f.is_file())} files)')
