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

