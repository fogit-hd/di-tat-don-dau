"""Export the approved long living paintings (design-preview, gitignored) into deployable game assets.

Usage: python -I scripts/duck-long-painting-assets.py
Writes frontend/public/assets/duck-race/host-v1/long/:
  sN.json                manifest the Phaser scene reads (painting px; tiles, road strip, flags metadata)
  sN-I.webp              full tiles (host)            sN-I-half.webp  half tiles (phone tier, downscaled only)
  sN-I-motion.png        motion map (R water, G flag, B sky), already half resolution, shared by both tiers
  sN-road.png            verge + road foreground strip
Approved 2026-12-02 (docs/duck-race/phaser/APPROVALS.md). Never redraws the paintings.
"""
import json, shutil, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design-preview/duck-race-host-v1/mood/journey'
OUT = ROOT / 'frontend/public/assets/duck-race/host-v1/long'
KEEP = ['width', 'height', 'tiles', 'roadTop', 'road', 'finaleFlag', 'panelStarts']

def main():
    if not SRC.exists():
        sys.exit(f'missing source {SRC}')
    OUT.mkdir(parents=True, exist_ok=True)
    for n in range(1, 6):
        meta = json.loads((SRC / f's{n}-long.json').read_text(encoding='utf-8'))
        for i, _ in enumerate(meta['tiles']):
            tile = SRC / f's{n}-long-{i}.webp'
            shutil.copyfile(tile, OUT / tile.name)
            shutil.copyfile(SRC / f's{n}-long-{i}-motion.png', OUT / f's{n}-long-{i}-motion.png')
            with Image.open(tile) as im:
                half = im.convert('RGB').resize((max(1, round(im.width / 2)), round(im.height / 2)), Image.LANCZOS)
                half.save(OUT / f's{n}-long-{i}-half.webp', 'WEBP', quality=82, method=6)
        shutil.copyfile(SRC / meta['road']['file'], OUT / meta['road']['file'])
        out = {k: meta[k] for k in KEEP if k in meta}
        (OUT / f's{n}.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        print('stage', n, 'ok')

main()
