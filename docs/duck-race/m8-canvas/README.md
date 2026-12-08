# Quiz Duck Race — M8 fixed racecourse candidates

These are ORIGINAL generated design references for an approval canvas, **not screenshots of a working game**. No gameplay implementation or renderer change is included. Each option proposes one fixed course for the entire race.

Tool for all three paintings: built-in `image_gen.imagegen` (`image_gen__imagegen` in this session), opaque generation; model identifier is not exposed by the tool. One generation call per option, no correction-generation calls. The M5 README and stage-1.webp were inspected for painterly style and geometry; the local stage art was not edited or supplied as an edit target. Each source returned 1672×941 despite the requested 1536×864.

All six deliverable images use RGB WebP quality 90, method 6. Each base painting is 1536×864. Each `-tile` image is the decoded base painting repeated twice at 3072×864, then encoded at quality 90. Tiles contain no new generated content.

## Files and exact generation prompts

### A — Làng quê

- [track-A.webp](track-A.webp): original generated painting, registered and loop-corrected as below. Tool/model: built-in image_gen / identifier not exposed.
- [track-A-tile.webp](track-A-tile.webp): 2× side-by-side verification derivative of that painting; inherits the same tool/model and exact prompt. Pillow compositing only, no additional prompt.

Exact prompt:

```text
Use case: stylized-concept. Paint ONE full-bleed original 1536x864 (16:9) background for Quiz Duck Race, design reference only, no UI. Detailed painterly oil/gouache brushwork, richly hand-painted natural landscape, luminous blue sky, same texture and finish as the M5 countryside painting described: visible small brushstrokes, lush green vegetation, atmospheric distance, ochre dirt. SIDE-ON horizontal racecourse, not perspective. STRICT GEOMETRY: thin grass verge above row 567; perfectly straight horizontal road top at EXACTLY row 567 of 864 (65.625% height). Flat plain brown dirt fills EVERY pixel from row 567 to bottom. Subtle painted earth texture only, no lines, tracks, markings, shadows, objects or vegetation anywhere on road. All props entirely above the road, on grass. SEAMLESS HORIZONTAL REPEAT: leftmost and rightmost 300px must continue each other with identical sky color, horizon levels, fence height/pattern and grass verge; keep these edge zones quiet, no large landmarks or cut-off decorations, evenly spaced fence posts same phase. No vignette. CONTENT: no people, spectators, ducks, birds, animals or characters anywhere, including tiny distant shapes. No text, letters, numbers, logos, watermarks, national flags, stars on red, political/military symbols. Plain single-color triangular pennants only. Original design, no imitation of existing games, brands or venues. Option A, Làng quê: countryside duck racecourse. White-painted wooden rail fence runs horizontally along grass verge; small bamboo-and-wood grandstand with colorful cloth canopies centered behind fence, empty benches; plain multicolor triangular bunting suspended between bamboo poles; colorful distance posts with plain color bands NO numbers; lotus pond with pink flowers and rice fields beyond, soft distant hills and morning blue sky. Keep largest grandstand and bunting within center 900px. Road occupies bottom 297px, absolutely empty.
```

### B — Hội chợ

- [track-B.webp](track-B.webp): original generated painting, registered and loop-corrected as below. Tool/model: built-in image_gen / identifier not exposed.
- [track-B-tile.webp](track-B-tile.webp): 2× side-by-side verification derivative of that painting; inherits the same tool/model and exact prompt. Pillow compositing only, no additional prompt.

Exact prompt:

```text
Use case: stylized-concept. Paint ONE full-bleed original 1536x864 (16:9) background for Quiz Duck Race, design reference only, no UI. Detailed painterly oil/gouache brushwork, richly hand-painted natural landscape, luminous blue sky, same texture and finish as the M5 countryside painting described: visible small brushstrokes, lush green vegetation, atmospheric distance, ochre dirt. SIDE-ON horizontal racecourse, not perspective. STRICT GEOMETRY: thin grass verge above row 567; perfectly straight horizontal road top at EXACTLY row 567 of 864 (65.625% height). Flat plain brown dirt fills EVERY pixel from row 567 to bottom. Subtle painted earth texture only, no lines, tracks, markings, shadows, objects or vegetation anywhere on road. All props entirely above the road, on grass. SEAMLESS HORIZONTAL REPEAT: leftmost and rightmost 300px must continue each other with identical sky color, horizon levels, fence height/pattern and grass verge; keep these edge zones quiet, no large landmarks or cut-off decorations, evenly spaced fence posts same phase. No vignette. CONTENT: no people, spectators, ducks, birds, animals or characters anywhere, including tiny distant shapes. No text, letters, numbers, logos, watermarks, national flags, stars on red, political/military symbols. Plain single-color triangular pennants only. Original design, no imitation of existing games, brands or venues. Option B, Hội chợ: festive fairground duck racecourse, richly painted oil/gouache. Striped red/white and blue/white tents behind a continuous low wooden rail fence, round paper lanterns hanging from cords, plain colorful triangular bunting, a few balloons tied on grass, hay bales sitting entirely on the grass verge behind fence. Empty fairground with warm afternoon light and blue sky, distant green trees. Tents and lanterns mostly within center 900px; quiet low fence, open lawn and sky in edge zones. All props above row 567, bottom 297px plain unobstructed dirt.
```

### C — Sân vận động

- [track-C.webp](track-C.webp): original generated painting, registered and loop-corrected as below. Tool/model: built-in image_gen / identifier not exposed.
- [track-C-tile.webp](track-C-tile.webp): 2× side-by-side verification derivative of that painting; inherits the same tool/model and exact prompt. Pillow compositing only, no additional prompt.

Exact prompt:

```text
Use case: stylized-concept. Paint ONE full-bleed original 1536x864 (16:9) background for Quiz Duck Race, design reference only, no UI. Detailed painterly oil/gouache brushwork, richly hand-painted natural landscape, luminous blue sky, same texture and finish as the M5 countryside painting described: visible small brushstrokes, lush green vegetation, atmospheric distance, ochre dirt. SIDE-ON horizontal racecourse, not perspective. STRICT GEOMETRY: thin grass verge above row 567; perfectly straight horizontal road top at EXACTLY row 567 of 864 (65.625% height). Flat plain brown dirt fills EVERY pixel from row 567 to bottom. Subtle painted earth texture only, no lines, tracks, markings, shadows, objects or vegetation anywhere on road. All props entirely above the road, on grass. SEAMLESS HORIZONTAL REPEAT: leftmost and rightmost 300px must continue each other with identical sky color, horizon levels, fence height/pattern and grass verge; keep these edge zones quiet, no large landmarks or cut-off decorations, evenly spaced fence posts same phase. No vignette. CONTENT: no people, spectators, ducks, birds, animals or characters anywhere, including tiny distant shapes. No text, letters, numbers, logos, watermarks, national flags, stars on red, political/military symbols. Plain single-color triangular pennants only. Original design, no imitation of existing games, brands or venues. Option C, Sân vận động: small sports-day stadium designed for duck races, WITHOUT any actual ducks or animal imagery. Low empty tiered stands painted in bright coral, yellow, teal and blue; a plain rectangular blank dark scoreboard panel with absolutely no text, digits, icons or graphics; plain single-color pennant flags along stand roof; trimmed green hedges and rounded leafy trees; bright midday blue sky with painted white clouds. Continuous low white rail fence on grass verge. Keep stands and scoreboard in center 900px; quiet trees, hedge and matching rail pattern toward both edges. Side-on view, all scene elements above row 567. Bottom 297px completely empty flat brown earth.
```

## Registration and seam post-processing

Pillow 12.3.0 and NumPy were used. Following the M5 band-registration approach, scenery and road were resized separately using Lanczos, discarding the generated soft transition. Scenery occupies rows 0–566 inclusive; road starts at **567**, filling all 297 remaining rows. All crop coordinates below are in the 1672×941 source, with exclusive lower bounds.

| Option | Scenery crop Y | Empty road crop Y | Output road top | Overlap width |
| --- | --- | --- | ---: | ---: |
| A | [0, 628) | [632, 941) | 567 | 251 px |
| B | [0, 602) | [606, 941) | 567 | 188 px |
| C | [0, 626) | [631, 941) | 567 | 256 px |

After band registration at 1536×864, overlap widths 128–300px were compared using mean absolute RGB error in fence rows 475–549. The lowest-error width was chosen. The right and left overlap strips were blended with a raised-cosine weight, followed by the unchanged center strip; the result was rolled by `-n//2` pixels and resized horizontally back to 1536px. This trims duplicate edge content and slightly widens the remaining composition. A final 32px raised-cosine correction on both ends matches their endpoint colors, including the road. This is edge cross-fading, so fine foliage/fence detail in the blend can be softer than central detail. No scenery was painted with procedural substitutes. All three 2× previews were visually inspected for continuous sky, horizon, rail and verge; no hard vertical splice was visible at preview scale.

## Checks on decoded final WebP files

RGB values and seam error use 0–255 units. Seam MAE averages absolute differences between columns 0 and 1535 over rows 0–566 and all channels. Lossy WebP introduces a small residual despite matching pre-encode endpoints.

| Option | Size | Row 566 mean RGB | Row 568 mean RGB | Seam MAE |
| --- | --- | --- | --- | ---: |
| A | 1536×864 | 102.58, 90.61, 9.65 | 195.31, 123.13, 52.76 | 3.0270 |
| B | 1536×864 | 128.09, 109.60, 30.00 | 184.03, 112.74, 49.22 | 2.9994 |
| C | 1536×864 | 122.66, 123.31, 36.35 | 169.80, 108.23, 45.79 | 3.3045 |

The road registration is an exact compositing boundary; lossy chroma compression can mix colors around this boundary. Numeric row checks support the transition but do not by themselves certify scene content. Visual review found empty dirt, no people/animals, no readable text or symbols; the stadium scoreboard is blank.

Open decision: owner selection of A, B or C. No gameplay milestone approval is inferred from these references.

## Reproduction of post-processing

Generated source filenames below refer to the tool-managed generation directory, outside this deliverable folder. No source copies are required by the game. The script was executed from the repository root via stdin and was not saved as a code file.

```python
from PIL import Image
import numpy as np
from pathlib import Path
root=Path(r'C:/Users/PHONG/.codex/generated_images/01a2574d-8365-7310-bffc-450e9d6003ce')
out=Path('docs/duck-race/m8-canvas')
out.mkdir(parents=True,exist_ok=True)
paths={"A":"exec-ba97d81a-a563-4c7a-9728-1ce9e260f0af.png","B":"exec-a45b6810-c6ca-4210-8d46-944028ac8443.png","C":"exec-d59cc642-952e-4965-8d88-5a17429c0526.png"}
bands={'A':(628,632),'B':(602,606),'C':(626,631)}
for k,p in paths.items():
 im=Image.open(root/p).convert('RGB')
 end,start=bands[k]
 registered=Image.new('RGB',(1536,864))
 registered.paste(im.crop((0,0,im.width,end)).resize((1536,567),Image.Resampling.LANCZOS),(0,0))
 registered.paste(im.crop((0,start,im.width,im.height)).resize((1536,297),Image.Resampling.LANCZOS),(0,567))
 a=np.array(registered).astype(float)
 # Pick overlap whose fence posts/rails align most closely.
 scores=[]
 for n in range(128,301):
  scores.append((np.mean(np.abs(a[475:550,:n]-a[475:550,-n:])),n))
 score,n=min(scores)
 t=(0.5-0.5*np.cos(np.linspace(0,np.pi,n)))[None,:,None]
 blend=a[:,-n:]*(1-t)+a[:,:n]*t
 periodic=np.concatenate((blend,a[:,n:-n]),axis=1)
 periodic=np.roll(periodic,-n//2,axis=1)
 final=Image.fromarray(np.uint8(np.clip(periodic,0,255))).resize((1536,864),Image.Resampling.LANCZOS)
 b=np.array(final).astype(float)
 # Smoothly equalize endpoints over 32px, all rows including empty road.
 target=(b[:,0]+b[:,-1])/2
 dl=target-b[:,0];dr=target-b[:,-1]
 for j in range(32):
  w=0.5+0.5*np.cos(np.pi*j/31)
  b[:,j]+=dl*w
  b[:,-1-j]+=dr*w
 final=Image.fromarray(np.uint8(np.clip(np.rint(b),0,255)))
 final.save(out/f'track-{k}.webp','WEBP',quality=90,method=6)
 decoded=Image.open(out/f'track-{k}.webp').convert('RGB')
 tile=Image.new('RGB',(3072,864));tile.paste(decoded,(0,0));tile.paste(decoded,(1536,0))
 tile.save(out/f'track-{k}-tile.webp','WEBP',quality=90,method=6)
 d=np.array(decoded).astype(float)
 print(k,'source',im.size,'scenery_end_exclusive',end,'road_start_source',start,'overlap',n,'fence_MAE',round(float(score),3),'size',decoded.size,'row566',np.round(d[566].mean(0),2).tolist(),'row568',np.round(d[568].mean(0),2).tolist(),'seam_MAE',round(float(np.mean(np.abs(d[:567,0]-d[:567,-1]))),4))

```


## Approved A: fixed looping course (2026-12-09)

The owner selected **A, Làng quê**, superseding the open choice above. These are generated art references and runtime assets, **not screenshots of a working Phaser game**. No renderer or gameplay source was changed.

### New paintings and exact prompts

All three paintings: built-in `image_gen.imagegen` (`image_gen__imagegen`); model identifier not exposed. One call per painting, no correction-generation calls. Each source returned 1672×941 despite the requested 1536×864. Final files are RGB WebP q90/method 6, 1536×864. References for the next call were the registered neighbour available then; the final road consistency edit below was applied after all three generations.

#### long/A-B.webp

Reference: track-A.webp, adjacent left neighbour. Tool/model: built-in image_gen / model not exposed.

Exact prompt:

```text
Use case: stylized-concept. Paint ONE full-bleed 1536x864 (16:9) Vietnamese countryside racecourse panorama segment, design reference only, no UI. Match the supplied approved track-A reference's detailed painterly oil/gouache brushwork, luminous blue morning sky, white cumulus clouds, warm light, blue distant hills, lush green rice fields, white rail fence, orange-brown road and scale exactly. SIDE-ON horizontal landscape. Strict geometry: thin grass verge and entire fence above row 567; plain flat dirt road begins at EXACTLY row 567 (65.625% height) with a perfectly straight horizontal edge and fills EVERY pixel below. Nothing on the road: no plants, props, shadows, lanes, lines or tracks. Consistent road colour and texture with track-A. No people, spectators, ducks, birds or animals anywhere; no readable text, letters, digits, logos, watermarks, national flags, red-with-star motifs, political or military symbols. Only plain single-colour triangular pennants. No panels, borders, vertical splices or vignette. Input image 1 is adjacent LEFT neighbour track-A, a reference for style and edge continuity. Create ONLY new segment A-B immediately RIGHT of track-A. The LEFTMOST 300px must match and continue track-A's RIGHTMOST 300px: sky/clouds, distant hills, lotus water, orange/white distance post and white fence height/pattern for a 256px linear overlap crossfade. Only this edge zone repeats the neighbour; all other scenery is new. Continue the white rail fence and colourful plain banded distance posts. Behind the fence paint a wide lotus pond with pink lotus flowers, rice fields and ONE small thatched bamboo shelter with plain multicolour bunting. No grandstand and no tiered benches. Keep rightmost 300px quiet with lotus pond, rice fields, low hills and continuous fence for the next segment.
```

#### long/A-C.webp

Reference: long/A-B.webp, adjacent left neighbour. Tool/model: built-in image_gen / model not exposed.

Exact prompt:

```text
Use case: stylized-concept. Paint ONE full-bleed 1536x864 (16:9) Vietnamese countryside racecourse panorama segment, design reference only, no UI. Match the supplied approved track-A reference's detailed painterly oil/gouache brushwork, luminous blue morning sky, white cumulus clouds, warm light, blue distant hills, lush green rice fields, white rail fence, orange-brown road and scale exactly. SIDE-ON horizontal landscape. Strict geometry: thin grass verge and entire fence above row 567; plain flat dirt road begins at EXACTLY row 567 (65.625% height) with a perfectly straight horizontal edge and fills EVERY pixel below. Nothing on the road: no plants, props, shadows, lanes, lines or tracks. Consistent road colour and texture with track-A. No people, spectators, ducks, birds or animals anywhere; no readable text, letters, digits, logos, watermarks, national flags, red-with-star motifs, political or military symbols. Only plain single-colour triangular pennants. No panels, borders, vertical splices or vignette. Input image 1 is adjacent LEFT neighbour A-B, a reference for style and edge continuity. Create ONLY new segment A-C immediately RIGHT of A-B. The LEFTMOST 300px must match and continue A-B's RIGHTMOST 300px: sky/clouds, distant hills, lotus water and white fence height/pattern for a 256px linear overlap crossfade. Only this edge zone repeats the neighbour; all other scenery is new. Continue white rail fence and plain colourful banded distance posts. Behind rice paddies paint banana and areca palms, a few small thatched cottages and haystacks, distant blue hills; plain multicolour bunting on TWO bamboo poles. No shelter as focal landmark, no grandstand or tiered benches. Rightmost 300px quiet rice field, low hills and continuous fence.
```

#### long/A-D.webp

References in order: long/A-C.webp (left neighbour), track-A.webp (right neighbour and loop destination). Tool/model: built-in image_gen / model not exposed.

Exact prompt:

```text
Use case: stylized-concept. Paint ONE full-bleed 1536x864 (16:9) Vietnamese countryside racecourse panorama segment, design reference only, no UI. Match the supplied approved track-A reference's detailed painterly oil/gouache brushwork, luminous blue morning sky, white cumulus clouds, warm light, blue distant hills, lush green rice fields, white rail fence, orange-brown road and scale exactly. SIDE-ON horizontal landscape. Strict geometry: thin grass verge and entire fence above row 567; plain flat dirt road begins at EXACTLY row 567 (65.625% height) with a perfectly straight horizontal edge and fills EVERY pixel below. Nothing on the road: no plants, props, shadows, lanes, lines or tracks. Consistent road colour and texture with track-A. No people, spectators, ducks, birds or animals anywhere; no readable text, letters, digits, logos, watermarks, national flags, red-with-star motifs, political or military symbols. Only plain single-colour triangular pennants. No panels, borders, vertical splices or vignette. Input image 1 is adjacent LEFT neighbour A-C. Input image 2 is adjacent RIGHT neighbour approved track-A, the loop destination. Create ONLY new segment A-D immediately RIGHT of A-C and immediately LEFT of track-A in a looping panorama A,B,C,D,A. Match A-C's RIGHTMOST 300px at this image's LEFTMOST 300px; match track-A's LEFTMOST 300px at this image's RIGHTMOST 300px. Both edge zones must match sky/clouds, hills, field and lotus water levels, white fence rail height and pattern for 256px overlap crossfades. The RIGHT 300px specifically leads into track-A's orange/white distance post, lotus pond, rice fields and low blue hills; no grandstand in D. Middle scenery is NEW open rice field and lotus edge, with sparse light plain multicolour bunting entirely above the road. Continue white rail fence and plain coloured distance posts. No shelter, no prominent cottages, no grandstand or benches. Keep right edge quiet, natural and matching track-A left edge. No collage or visible panel division.
```

### Registration and edits

Pillow 12.3.0 and NumPy 2.5.3. Scenery and road were initially resized separately, discarding the soft generated transition as in the original M8 registration. Crop bounds below are exclusive. Scenery was resized to 1536×567 and initial road to 1536×297.

After inspecting all paintings, the new segments' road bands were replaced with the **decoded approved track-A rows [567,864)** for consistent native road colour, texture and an entirely empty road. Final segments were encoded from raw generated scenery plus that approved road, at WebP q90/method 6. No procedural scenery was substituted. Original track-A was not changed. Lossy chroma encoding affects the first boundary rows, causing small decoded road-mean differences.

| Segment | Tool source basename | Scenery crop Y | Initial road crop Y |
| --- | --- | --- | --- |
| A-B | exec-408b3c8c-25fe-4e66-80da-9d86121a17a7.png | [0,618) | [622,941) |
| A-C | exec-52f0218e-1b9e-479b-84ba-0659f2bcbf4a.png | [0,617) | [621,941) |
| A-D | exec-eec78562-11e4-4c08-905f-edc580d1ac67.png | [0,617) | [621,941) |

Tool sources are in the tool-managed directory `C:/Users/PHONG/.codex/generated_images/01a25759-87d3-7870-bda3-1f0c5ec0c3de/`; they are not runtime dependencies.

Registration can be reproduced for each source with:

```python
from PIL import Image
im = Image.open(source).convert("RGB")
a = Image.open("docs/duck-race/m8-canvas/track-A.webp").convert("RGB")
out = Image.new("RGB", (1536, 864))
out.paste(im.crop((0, 0, im.width, scenery_end)).resize(
    (1536, 567), Image.Resampling.LANCZOS))
out.paste(a.crop((0, 567, 1536, 864)), (0, 567))
out.save(destination, quality=90, method=6)
```

The generator was asked for matching 300px edge zones; the builder blends 256px. New segments were not self-loop corrected. Approximate generated edge geometry can leave slightly soft/doubled fence posts and foliage within the overlaps. The assembled preview was visually inspected: continuous sky, hills, fence and verge, one grandstand per cycle, empty road, no people, animals, readable text or prohibited symbols observed.

### Build

`build_track.py` adapts the supplied M5 `build_long.py`; dependencies: Pillow and NumPy. Executed from repository root, exit 0:

```powershell
python docs/duck-race/m8-canvas/build_track.py C:\Users\PHONG\Desktop\Coding_Proj\chip-game-quiz
```

Inputs: [track-A, A-B, A-C, A-D]. Each contributes 1280px: a 256px **linear** overlap from its predecessor, then its columns 256..1279. D→A blends at x=0..255; A→B, B→C, C→D begin at 1280, 2560, 3840. Period is exactly **4*(1536-256)=5120**, without a fifth copy of A. A final 32px raised-cosine endpoint correction, following the original M8 method, makes first and last columns identical before encoding; lossy WebP introduces the residual below.

Runtime output: `frontend/public/assets/duck-race/track-v1/`.

- track-0.webp: 4096×864; track-1.webp: 1024×864. WebP q82/method 6, matching M5 compression.
- track-0-half.webp: 2048×432; track-1-half.webp: 512×432. WebP q80/method 6.
- track-0-motion.png: 2048×432; track-1-motion.png: 512×432. R=water, G=0, B=top-connected sky, 3px Gaussian blur and half-size resampling. M5 blue-water test is extended to teal water within the registered lotus pond band (rows 390..499); green leaves mostly stay still. Full-loop wrap-padded blur/resampling happens before cutting to avoid tile-edge mask seams.
- track-road.png: 1336×305 RGBA, approved A rows 559..863, 200px horizontal crossfade, 32px endpoint correction and 12px top alpha fade. Top=559.
- track-fallback.webp: byte-for-byte copy of approved 1536×864 track-A.webp, preserving its existing single-painting loop correction.
- track.json: width 5120, height 864, tiles [4096,1024], roadTop 567, road metadata, parallax 0.25, loop true, and four segment basenames. Mirrors M5 manifest structure with loop=true.

`long/loop-preview.webp`: decoded runtime panorama plus first 1536px (6656×864), scaled to **3328×432**, WebP q90. `long/build-checks.json` contains measurements printed by the build.

### Measurements

RGB means and MAE use 0..255 units. Seam MAE compares adjacent columns over rows 0..566, all RGB channels, on **decoded full-size runtime tiles**. These values include natural brush texture; they do not measure full-overlap geometric agreement.

| Segment | Size | Row 566 mean RGB | Row 568 mean RGB |
| --- | --- | --- | --- |
| track-A | 1536×864 | 102.58, 90.61, 9.65 | 195.31, 123.13, 52.76 |
| A-B | 1536×864 | 84.05, 98.21, 6.57 | 185.74, 128.19, 52.85 |
| A-C | 1536×864 | 75.07, 91.44, 4.11 | 185.89, 128.07, 53.61 |
| A-D | 1536×864 | 75.65, 87.64, 4.04 | 188.35, 126.67, 53.92 |

| Boundary | Decoded MAE |
| --- | ---: |
| Loop: 5119 → 0 (D→A) | 4.9982 |
| A→B begins: 1279 → 1280 | 12.1922 |
| B→C begins: 2559 → 2560 | 6.1193 |
| C→D begins: 3839 → 3840 | 6.6896 |
| D→A overlap ends: 255 → 256 | 10.5315 |
| A→B overlap ends: 1535 → 1536 | 7.2957 |
| B→C overlap ends: 2815 → 2816 | 6.3668 |
| C→D overlap ends / tile cut: 4095 → 4096 | 10.4227 |

Pre-encode loop endpoint MAE: **0.0000**. Half-size motion map: **40,128** pixels with water R>128; green channel is zero. Tiles: **4096 + 1024 = 5120**. Runtime directory total: **1,648,901 bytes**.

No renderer wiring was attempted; that remains the later task. No open art decisions. Compression and overlap softness are the limitations described above.

