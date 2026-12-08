"""Build the fixed countryside loop. Usage: python build_track.py <repo>

Requires Pillow and NumPy. Adapted from M5 build_long.py; no renderer changes.
Only writes in m8-canvas/long and public/assets/duck-race/track-v1.
"""
import json
from pathlib import Path
import shutil
import sys

import numpy as np
from PIL import Image, ImageFilter

W, H, OV, GROUND, TILE = 1536, 864, 256, 567, 4096
STEP = W - OV


def equalize_endpoints(a, fade=32):
    """Same small raised-cosine endpoint correction as the approved M8 art."""
    a = a.astype(np.float32).copy()
    target = (a[:, 0] + a[:, -1]) / 2
    left, right = target - a[:, 0], target - a[:, -1]
    for j in range(fade):
        weight = 0.5 + 0.5 * np.cos(np.pi * j / (fade - 1))
        a[:, j] += left * weight
        a[:, -1-j] += right * weight
    return np.rint(a.clip(0, 255)).astype(np.uint8)


def stitch(images):
    """Four cyclic linear overlaps, without an extra duplicate A segment.

    At i*1280, previous[1280:1536] overlaps current[0:256].
    This includes D->A at x=0; period is exactly 4*1280 = 5120.
    """
    ramp = np.linspace(0, 1, OV, dtype=np.float32)[None, :, None]
    canvas = np.empty((H, len(images) * STEP, 3), np.float32)
    for i, current in enumerate(images):
        previous = images[i-1]
        x = i * STEP
        canvas[:, x:x+OV] = previous[:, -OV:] * (1-ramp) + current[:, :OV] * ramp
        canvas[:, x+OV:x+STEP] = current[:, OV:STEP]
    return equalize_endpoints(canvas)


def motion(rgb):
    """M5 half-size map: R=water, G=0, B=top-connected sky.

    Add a teal-water test in the registered pond band: M5's blue-only
    predicate misses this painting's green-blue lotus water. Leaves remain
    still. The map is made for the full loop before cutting to avoid blur
    boundaries at tile joins and to wrap the outer blur correctly.
    """
    a = rgb.astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bright = (r+g+b) / 3
    rows = np.arange(H)[:, None]
    skyish = ((b > r+8) & (b >= g-6) & (bright > 110)) | ((bright > 205) & (np.abs(r-b) < 40))
    skyish |= (r > 170) & (bright > 150) & (np.abs(r-g) < 120) & (rows < GROUND*0.55)
    sky = np.logical_and.accumulate(skyish, axis=0)
    blue = (b > g+4) & (b > r+18)
    teal = (g > r+12) & (b > r+12) & (b >= g-18) & (rows >= 390) & (rows < 500)
    water = (~sky) & (blue | teal) & (rows < GROUND-6) & (rows > 60)
    m = np.zeros(rgb.shape, np.uint8)
    m[..., 0] = water * 255
    m[..., 2] = sky * 255
    # Horizontal wrap padding for the 3px blur and Lanczos resampling.
    pad = 16
    padded = np.concatenate((m[:, -pad:], m, m[:, :pad]), axis=1)
    blurred = Image.fromarray(padded).filter(ImageFilter.GaussianBlur(3))
    small = blurred.resize((blurred.width//2, H//2), Image.Resampling.LANCZOS)
    return small.crop((pad//2, 0, pad//2+rgb.shape[1]//2, H//2))


def road(source, out):
    top, fade = GROUND-8, 200
    band = source[top:].astype(np.float32)
    ramp = np.linspace(0, 1, fade, dtype=np.float32)[None, :, None]
    tile = band[:, :W-fade].copy()
    tile[:, :fade] = band[:, W-fade:] * (1-ramp) + band[:, :fade] * ramp
    tile = equalize_endpoints(tile)
    alpha = np.full(tile.shape[:2]+(1,), 255, np.uint8)
    alpha[:12] = np.rint(np.linspace(0, 255, 12))[:, None, None].astype(np.uint8)
    rgba = np.concatenate((tile, alpha), axis=2)
    Image.fromarray(rgba).save(out/'track-road.png', optimize=True)
    return {'file': 'track-road.png', 'width': rgba.shape[1], 'top': top}


def seam(a, x):
    return round(float(np.abs(a[:GROUND, x-1].astype(float)-a[:GROUND, x].astype(float)).mean()), 4)


def main(repo):
    doc = repo/'docs/duck-race/m8-canvas'
    out = repo/'frontend/public/assets/duck-race/track-v1'
    paths = [doc/'track-A.webp'] + [doc/'long'/f'A-{c}.webp' for c in 'BCD']
    images = []
    segment_checks = []
    for path in paths:
        with Image.open(path) as im:
            if im.size != (W, H):
                raise ValueError(f'{path}: expected {(W,H)}, got {im.size}')
            a = np.array(im.convert('RGB'))
        images.append(a.astype(np.float32))
        check = {'file': path.name, 'size': [W, H],
                 'row566': np.round(a[566].mean(0), 2).tolist(),
                 'row568': np.round(a[568].mean(0), 2).tolist()}
        segment_checks.append(check)
        print(json.dumps(check))
    out.mkdir(parents=True, exist_ok=True)
    pano = stitch(images)
    width = pano.shape[1]
    assert width == 5120 and np.array_equal(pano[:, 0], pano[:, -1])
    motion_map = motion(pano)
    tiles, decoded = [], []
    for i, x in enumerate(range(0, width, TILE)):
        part = pano[:, x:x+TILE]
        tiles.append(part.shape[1])
        im = Image.fromarray(part)
        im.save(out/f'track-{i}.webp', quality=82, method=6)
        im.resize((part.shape[1]//2, H//2), Image.Resampling.LANCZOS).save(out/f'track-{i}-half.webp', quality=80, method=6)
        motion_map.crop((x//2, 0, (x+part.shape[1])//2, H//2)).save(out/f'track-{i}-motion.png', optimize=True)
        with Image.open(out/f'track-{i}.webp') as saved:
            decoded.append(np.array(saved.convert('RGB')))
    meta = {'width': width, 'height': H, 'tiles': tiles, 'roadTop': GROUND,
            'road': road(images[0], out), 'parallax': 0.25, 'loop': True,
            'segments': [p.name for p in paths]}
    (out/'track.json').write_text(json.dumps(meta, indent=2)+'\n', encoding='utf-8')
    shutil.copyfile(paths[0], out/'track-fallback.webp')
    runtime = np.concatenate(decoded, axis=1)
    preview = Image.fromarray(np.concatenate((runtime, runtime[:, :W]), axis=1))
    preview.resize((3328, 432), Image.Resampling.LANCZOS).save(doc/'long/loop-preview.webp', quality=90, method=6)
    report = {'segments': segment_checks, 'width': width, 'tiles': tiles,
              'preencode_loop_seam_MAE': seam(pano, 0),
              'decoded_loop_seam_MAE': seam(runtime, 0),
              'decoded_internal_joint_MAE': {str(x): seam(runtime, x) for x in (1280, 2560, 3840)},
              'decoded_overlap_end_MAE': {str(x): seam(runtime, x) for x in (256, 1536, 2816, 4096)},
              'motion_water_pixels_over_128': int((np.array(motion_map)[..., 0] > 128).sum()),
              'total_runtime_bytes': sum(p.stat().st_size for p in out.iterdir() if p.is_file())}
    (doc/'long/build-checks.json').write_text(json.dumps(report, indent=2)+'\n', encoding='utf-8')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python build_track.py <repo>')
    main(Path(sys.argv[1]).resolve())
