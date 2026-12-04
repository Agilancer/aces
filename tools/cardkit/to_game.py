#!/usr/bin/env python3
"""Lay the deck out and put it in the game: assets/cards/<id>.webp (whole cards: the hand, the title, the backs) and
assets/cards/board/<id>.webp (as the Slab shows them).
   python3 tools/cardkit/to_game.py                               the painted parts kept in tools/cardkit/painted/
   python3 tools/cardkit/to_game.py aces-card-art-return.zip      the painted parts that came back (or an unpacked kit folder)
Only image files are taken from what came back, by name, into parts/ and overrides/ of a scratch copy of kit/; nothing
in it is run. The layout is the repo's kit/layout.json."""
import shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'assets' / 'cards'
EXTS = ('.png', '.webp', '.jpg', '.jpeg')


def take(name, data, tmp):
    """An image that came back, filed by the folder it was in (parts/ or overrides/)."""
    p = Path(name)
    if p.suffix.lower() not in EXTS or p.name.startswith('.'):
        return
    folder = 'overrides' if 'overrides' in p.parts else 'parts' if 'parts' in p.parts else None
    if folder:
        (tmp / folder / p.name).write_bytes(data)


with tempfile.TemporaryDirectory() as t:
    tmp = Path(t) / 'kit'
    shutil.copytree(HERE / 'kit', tmp, ignore=shutil.ignore_patterns('deck', 'previews', 'templates', '__pycache__', '*.zip'))
    for d in ('parts', 'overrides'):
        for f in (tmp / d).iterdir():
            if f.suffix.lower() in EXTS:
                f.unlink()
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'painted'
    if src.exists():
        if src.is_dir():
            for f in src.rglob('*'):
                if f.is_file():
                    take(str(f.relative_to(src)), f.read_bytes(), tmp)
        else:
            with zipfile.ZipFile(src) as z:
                for i in z.infolist():
                    if not i.is_dir():
                        take(i.filename, z.read(i), tmp)
        print('parts:', ', '.join(sorted(f.stem for f in (tmp / 'parts').iterdir() if f.suffix.lower() in EXTS)) or 'none')
    if OUT.exists():
        shutil.rmtree(OUT)
    subprocess.run([sys.executable, str(tmp / 'cardkit.py'), 'export', str(OUT)], check=True, cwd=tmp)
n = sum(1 for f in OUT.rglob('*.webp'))
print(f'{OUT.relative_to(HERE.parents[1])}: {n} cards, {sum(f.stat().st_size for f in OUT.rglob("*.webp")) / 1e6:.1f} MB')
