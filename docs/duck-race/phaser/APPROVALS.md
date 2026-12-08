# Phaser migration approvals

| Milestone | State | Evidence |
| --- | --- | --- |
| Setup: install engine and agent skills; prepare plan/canvas | Authorized, completed | User requested Phaser migration and installation on 2026-11-04 |
| V1: native duck, horizontal world, camera and player desktop/mobile layout | **Approved; implemented as isolated interactive preview** | User: “canvas tôi duyệt”, with obstacle grounding/contact-shadow feedback, 2026-11-04. `design-preview/duck-race-phaser-v1/`; `/duck-race/preview/phaser`; see `V1-REPORT.md` |
| V2: obstacles, jump/crouch/roll rules, combat and recovery | **Selected vertical crawl model approved and implemented in isolated preview; other obstacle art NOT approved** | Latest scope: “tôi duyệt mỗi cái này, không duyệt mấy cái kia.” The attached `94992c33…png` is the selected model. See `CRAWL-REPORT.md`. Previous V2 behavior approval does not authorize the other paintings. |
| V3: water, mud, weather, catcher, equipment registration | Not submitted; no coding approval | Must supply terrain transition and captured-duck animation canvases first |
| V4: host, lobby/results integration, input effects, 50-player presentation | Not submitted; no coding approval | Must supply host and responsive state canvases first |
| V5: final integration, old-renderer removal and release checks | Not submitted; no coding approval | Must supply final state/responsive comparison first |

A user response approving one milestone authorizes that milestone only. Record their actual response and any modifications before implementation. Never pre-fill a future approval.

V1 is delivered through an isolated interactive preview before live-room collision parity in V2. The current live renderer remains available. Obstacle feedback recorded for V2: painted silhouettes must share the road perspective, physical base and contact shadow; the duck must touch the visible model at the actual collision surface. Show ground registration, occlusion and contact states in the V2 canvas before implementing those obstacles.

V2 was explicitly approved after the protruding-pillar/missing-Shift revision. Later steering requests a further correction to the crawl canopy's orientation: entrance on the left, exit on the right, matching +X travel, rather than a portal facing the viewer. New V2 Phaser runtime art has not been activated yet.

Further refinement: user requested a much lower, Shift-only opening, plus denser randomly positioned and sized obstacles without overlaps. The authoritative crawl-only and dense-course policies are implemented and tested; see `V2-RULES-UPDATE.md`. The lower painted concept is at `design-preview/duck-race-phaser-v2/crawl-direction.svg`; new Phaser obstacle art integration remains pending visual review. These policy changes do not activate a V2 Phaser renderer.

Latest visual feedback: the cavity still looked filled by wood and black shading. The concept was redrawn with no internal apron/backboard, continuous sand texture and visible daylight through the low left-to-right opening. Dedicated review uses the exact native sprites at fixed scale 3.2. No gameplay rules changed in this art revision.

The latest explicitly requested mouse UX fixes are applied to existing Duck Race and the V1 preview without changing obstacle gameplay: pointer-only focus treatment, game-text/image drag suppression, and game-surface context-menu suppression. Keyboard focus and editable field selection are preserved.

Visual review continuation: user approved the low naturally shaded cavity (“ổn, tôi duyệt canvas model này”), then asked to change the supports from diagonal to vertically aligned on screen. Clarification: “Hai trụ thẳng hàng trên–dưới màn hình, cùng vị trí X; vịt bò từ trái qua phải dưới thanh chắn.” The revised canvas is pending visual confirmation. Overall V2 approval persists; no runtime model activated by this art-only revision.

## Latest controlling approval — one model only

User: “cái này đúng nha, tôi duyệt mỗi cái này, không duyệt mấy cái kia. tiếp tục”. The supplied attachment is retained as `frontend/public/assets/duck-race/phaser-v2/approved-reference.png`. Its rear cap is plain wood (not the subsequent iron-faced review variant). Only this vertically aligned, low Shift crawl barrier is activated in the isolated `/duck-race/preview/phaser` fixture. Other obstacle paintings, water/mud/catcher art, and a switch of live rooms to Phaser remain unapproved. No new approval of the entire six-model board is inferred.

## Latest user steering — restore original and implement wind

User rejected both oblique review canvases and confirmed that the original long tapered silhouette is the intended shape. User then explicitly requested: “đúng, hãy thiết kế, sau đó áp trực tiếp vào game”, followed by the complete WindManager implementation request and two-direction airborne physics. This authorizes the exact original whole painting and the requested wind feature without another approval loop for those items. It does not authorize the previously rejected paintings or a wholesale live-renderer migration.

The original transparent painting now renders as one uniformly scaled image in Phaser and in the existing live obstacle view. No independently stretched middle or redesigned equal-sized cross-caps remain in this implementation. The new wind module and local Phaser controls are described in `WIND-SYSTEM.md`.

## 2026-11-06 — experience canvas V4 approved for implementation

User: “canvas này ổn, bắt đầu thiết kế”, replying to the complete V4 package and explicit statement that it had not yet been applied to live rooms. This approves implementing the submitted landing, code → check → name → lobby flow, 12-minute/seven-group points-only experience, responsive question/chest states, cosmetic-only scarf/goggles and native damage/fall/recovery sequence. References: `design-preview/duck-race-experience-v4/README.md`, seven comps and native motion preview; `V3-SCROLL-REVISION.md` supplies the preceding four-scenes-per-era motion proposal.

New rooms use the V4 rules and a dedicated Phaser view. Existing persisted rooms keep their previous engine until they finish; no reset or reinterpretation of their funds/state. The earlier manual-motor/no-passive-movement contract remains applicable only to those legacy rooms and the older isolated migration previews. In V4 the common cruising animation never changes points/ranks; gains and losses change the relative point coordinate, at 3.2 world px/point. This approval does not authorize deployment or a rewrite of the factory game.

## 2026-11-06 — recipient receipts, painted chest/weather FX and event expansion

User explicitly requested fixing duplicate joins from repeated Chrome submissions, central recipient-specific chest notices (including percentages and multi-target events), applying the already-created lightning/wind canvas, and adding more interactions. This authorizes that subset of the V5 review package and the requested notices; it does **not** authorize replacing the host layout with the separate 50/25/25 canvas. This change keeps the existing host composition and original native duck model.

## 2026-11-07 — approved host results ceremony applied

User: “áp dụng vào dự án này”, referring to `design-preview/duck-race-results-v1/?rev=8` after the grounded silver-box and compact-wing gold corrections. This authorizes the current results ceremony in Quiz Duck Race: host-only top 3, distinct bronze climb / silver gift unfolding / gold parachute entrances in 3 → 2 → 1 order, native crown retrieval / two-wing lift / fitted wearing cels, and lower ranks 4–7. Player results remain personal. This is approval of this results surface, not the separate host realtime layout or other migration milestones.

Implemented in `frontend/src/games/duck-race/experience/results/` with an independently owned Phaser instance. Eight native palette variants preserve the approved model geometry. Server-supplied final ranks and points are read-only; no client animation changes outcomes. See `RESULTS-CEREMONY.md` for verification and local fixture.

## 2026-11-07 — eight-minute correction and approved art integration

User explicitly requested eight minutes, four distinct eras 1.0–4.0, correcting deployed era rendering, applying the previously approved lightning/wind/weather and three-second background-free event notices, and retaining wardrobe items at results. This authorizes those corrections to current quiz-v4 rooms. New rules are 480 seconds with era boundaries at 120, 240 and 360 seconds. Historical durations above describe earlier versions.

The four approved industrial paintings and six-cel effects from the notices-v8 canvas are packaged in `public/assets/duck-race/experience-v6/`. The renderer scrolls a whole aspect-preserved painting instead of stretching separate scenery/road strips. No deployment was performed.

## 2026-11-07 — replacement bronze and silver ceremony

User requested replacing all second- and third-place animation. In the V2 review
response they selected “Cần sửa top 2”, followed by “Thay toàn bộ ý tưởng của top 2”.
The revised silver motion in V3 was explicitly approved with “Duyệt top 2 mới”.
The applied pair is the V2 bronze spring/landing/wave and V3 silver rope swing,
two-foot contact, grip release, medal retrieval and two-wing presentation.

The final PNG cels, their body scale, selected wardrobe and prop occlusion are
exported into production assets. A rope socket above the handhold drives Phaser
geometry during the silver entry. The first-place sequence uses its previously
approved parachute/crown cels. This approval authorizes integration into the
current result surface. Deployment remains a separate action.

## 2026-11-07 — bronze skateboard and number card V5

User rejected the V4 entrance and requested replacing the entire arrival. They
then explicitly approved V5 with “Duyệt top 3 V5” at
`design-preview/duck-race-results-v5/?view=bronze`. This approves its wooden
runway, skateboard arrival, native-foot dismount, kick-away, card retrieval,
upright copper number 3 and two-wing chest-height presentation in the current
host results ceremony. The production export retains eight original duckee
palettes and the selected registered scarf/glasses. The reviewed bronze turn
is 4.4 seconds, followed by silver then gold. This approval covers integration.

## 2026-11-07 — fitted crown and eye-aligned glasses

User approved the crown in the wardrobe review with “duyệt vương miệng”, and
explicitly requested placing glasses over the eyes and treating glasses as
the on-head selection, mutually exclusive with normal hats. They separately
confirmed “Vương miện được đeo cùng kính”. This authorizes the fitted winner
crown and the requested correction to existing glasses throughout the game.

The knit cap, safety helmet, leaf pin and bow models remain review proposals.
The live wardrobe's existing glasses choices are grouped as “Trang sức trên
đầu”. The review combines glasses and hats into one selection rather than
allowing a glasses/hats stack. The award crown is the explicitly approved
exception and remains compatible with both glasses styles and scarves.

## 2026-11-08 — score and position swap

User approved with “ok, tôi duyệt” after reviewing the swap canvas and the
example exchanging 1,200 and 800 points. This covers swapping the two server
scores and moving their original dressed ducks with gold/cyan portals over
900ms. Reference `design-preview/duck-race-swap-v1/storyboard.png`. The event
belongs to the explosive chest and lets the opener choose one other group.
Both recipients receive a receipt and the host log records the exchange.

## 2026-11-09 — wardrobe V2 integration

User explicitly selected “Duyệt để áp dụng” for the interactive V2 review at
`design-preview/duck-race-wardrobe-v2/`. Approved additions: knit cap, safety
helmet, leaf pin, bow tie, necktie, satchel, business suit/trousers and worker
overalls. The head slot replaces hats with glasses; body accessories share one
slot with scarves. Full outfits are exclusive: selecting a set clears separate
items; selecting a separate item removes the set. This approval covers lobby,
race, portraits and all three already-approved awards choreographies. No body
redesign or motion timing changes. Crown remains compatible with glasses;
it replaces a hat for the coronation rather than stacking on the hat.

## 2026-11-09 — winner party V1

User approved “Duyệt để áp dụng” for hat stowing and three native-frame winner dances. Integrate after coronation, retain glasses and outfits, keep bronze/silver choreography and remove visible motion-description captions as requested.

## 2026-11-30 — "Đoàn kết về đích" rules v2

User approved with "Duyệt canvas" after reviewing the interactive rules canvas
`design-preview/duck-race-hcm-rules-v1/` (v2) and `docs/duck-race/HCM-GAMEPLAY-RULES.md` (v2).
Approved: after each correct answer choose Tự lực / Tương trợ / Yêu cầu hỗ trợ (targets limited to the
3 players ranked just below / above); the Khối đoàn kết bar per stage with target ceil(4.5 × players)
and four sources (Tương trợ +3, every 3rd consecutive correct answer +2, correct Thử thách +3,
Đáp nghĩa +2), each counted as one personal contribution; stage-end Gió xuôi tiers 0/40/70/80
(stage 5: 0/60/100/110) and Bão chia rẽ = 40% × points × missing fraction × 1 / 0.5 / 0 by
contributions 0 / 1 / 2+, no randomness, Bảo hộ blocks one storm; Kéo đoàn title; class result line.
This replaces the three chests, their 125 events, the score/position swap (2026-11-08) and the 30 s
shared grant. Wind and lightning FX are reused. All scoring stays server-authoritative.
Raising room capacity from 7 to 50 is a separate milestone; the canvas's 40-duck view is a
reference for it, not an approval to change capacity in this change.

## 2026-12-01 — 50-player capacity and performance

User asked to "tối giản, tối ưu hóa phần để mượt hơn với 50 người chơi" and then "Bắt đầu tối ưu".
This authorizes raising the quiz-v4 room capacity from 7 to 50 (one student = one duck) and the
performance work it needs: smaller/less frequent realtime snapshots, and a race view with 50 ducks at
integer scale ×1 where only the top 5 and the viewer's own duck are labelled, as shown in the approved
rules canvas `design-preview/duck-race-hcm-rules-v1/` (40-duck view). Rules, scores and timings are unchanged.

## 2026-12-01 — host screen canvas v3 ("áp dụng vào bản ở local")

After reviewing `design-preview/duck-race-host-v1/` the user asked to apply it to the local game
and selected all four parts: the wind-sweep stage transition, the five new HCM stage paintings,
Bác's archival portrait + handwritten story board per stage, and the whole host layout (compact
HUD, 50-player leaderboard, top-5 labels, minimap, results). Approved details:
- Stage change: a wavy, randomly phased wind front sweeps left→right; the new painting is revealed
  exactly behind it; mist puffs hide the seam; wind cels (`experience-v6/fx/wind`) and leaves
  (`wind-v1`) run ahead; the wind leaves the right edge before dissolving. No road wind, storm or
  lightning in the transition — those stay in-race events only. Reduced motion: instant swap.
- Ducks never stand on the grass verge: the road band starts below painting row 567.
- Per stage: portrait appears after the transition, then the story board (Playwrite VN title,
  Pangolin body/closing; title and closing on one line). Stage-4 photo licence is doubtful
  (CC BY-SA "own work"); the user chose to keep it.
Assets: `frontend/public/assets/duck-race/host-v1/`. Scores stay server-authoritative.

## 2026-12-01 — Living long painting per stage (design canvas, approved)

User reply: "Duyệt, làm tiếp" on `design-preview/duck-race-host-v1/long-stage.html` (stage 1).
- One long stitched painting per stage (~17.8k source px), scrolled at duck speed, never repeated.
- WebGL living motion: flags wave, water ripples, sky drifts, foliage sways; the road stays still.
- Approval covers the design and extending it to stages 2–5. Game integration (Phaser filter,
  phone run-out fallback) still needs its own canvas review before coding.

## 2026-12-02 — Long painting game integration (canvas, approved)

User reply: "Duyệt cả 5" on the integration review canvas (https://claude.ai/artifact/3LH7zEk5jLdP3HxMErEUzL).
This authorizes integrating the five long living paintings into the Phaser race (steps A–E):
1. Phone tier: a 2048×432 tile set downscaled from the same source paintings (never redrawn).
2. Phone living FX: flags + water only, no sky drift; all FX off under reduced motion or < 40 fps.
3. Run-out: background stops at the painting's last edge, road and ducks keep running (no loop seam).
4. Preload: first tile of the next stage once the current stage has ~30% of its time left (host and phone).
5. Hosting: tiles ship in `frontend/public/assets/duck-race/` with the frontend on Render (~35 MB).
Camera-windowed tile streaming (visible tile ±1), old 1536×864 stage painting as the loading/
no-WebGL fallback, StageSweep transition kept. Scores stay server-authoritative.

## 2026-12-02 — Stage unity emblems replace the progress bar (canvas, approved)

User reply: "ổn rồi, áp dụng vào bản chính" on the stage-emblem canvas
(https://claude.ai/artifact/69zXj7XeSNy5WVCpkSjk5P, version 5). The canvas is a design reference,
not a screenshot of the running game. This authorizes replacing the unity `<progress>` bar on the
player HUD and the host HUD with one emblem per stage:
1. Chiếc nón lá — at 100% the hat rocks as if worn while walking, a light streak sweeps across it.
2. Ngôi sao — the star shrinks into the centre of a red flag that unfurls and waves.
3. Chim bồ câu — olive branch appears, the wing flaps (wing and body cut by their own outlines), clouds drift past.
4. Con thuyền chung — flag on the mast, the boat bobs on two counter-moving waves.
5. Hoa sen — petal layers sway, pink glow breathes, ripples spread, pollen rises.
Rules shared by all five: the whole outline is visible from the start with dashed empty slots;
about 18–40 large pieces fill in a fixed seeded order; one piece per share of the bar.
At 100% the finishing motion starts from the last build pose (no jump: seams fade out, new
scenery fades in) and loops until the stage ends, even if the stage's scenes are still playing.
Reduced motion: static finished emblem. Bar, target and stage stay server-authoritative; the
emblem only displays them.

## 2026-12-02 — Khối đoàn kết counted in percent (rules canvas, approved)

User reply: "Duyệt cả ba" on https://claude.ai/artifact/M2DGR9wAQJPvnUen3W4bM3 (rules canvas with a
simulated estimate; a design reference, not the running game). This changes the rules approved
2026-11-30 for the unity bar:
1. Every correct answer adds +1 to the stage's Khối (on top of Tương trợ +3, Chuỗi đúng +2,
   Thử thách +3, Đáp nghĩa +2), whatever the player chooses afterwards.
2. Stage targets = ceil(factor × players) with factors 2.6 · 3.0 · 3.2 · 3.4 · 3.6
   (was 2.8 · 3.4 · 3.7 · 3.9 · 4.1).
3. Contributions are shown and rewarded as a percentage of the stage target. "Phần của bạn" =
   100% ÷ players. End of stage tier: 0 given → tier 0; below half a share → tier 1; from half a
   share → tier 2 (safe from the storm); from a full share → tier 3 (largest tailwind). Wind and
   storm amounts per tier are unchanged. Scores and the bar stay server-authoritative.

## 2026-12-02 — Player top HUD strip (canvas, approved)

User reply: "duyệt, design đi." on the player-hud canvas (player-hud.html, shown in the browser
pane; a design reference, not a screenshot of the running game). This authorizes rebuilding the
player's race top bar:
1. Laptop: one row about 84px tall, three parts: stage (title + 5-step track) | 60px stage emblem
   beside "Khối đoàn kết N%", a status chip, three streak dots and a round "?" button that opens the
   existing "Góp sức" list | name, points and a dark rank badge on the right.
2. The personal line becomes one coloured chip: "Còn x% để an toàn" (orange) → "An toàn · còn x% để
   gió xuôi lớn nhất" (green; phones: "An toàn") → "Gió xuôi lớn nhất" (gold). "Chuỗi đúng n/3"
   becomes three dots. The emblem never stacks above the text.
3. Phone: two rows (stage + score; 46px emblem + Khối % + chip), about 104px tall.
Host screen unchanged. Thresholds and amounts stay server-authoritative; the chip only formats them.

## 2026-12-03 — Equal duck size on the player view, dash and knockout dust

User request: "vịt giữ nguyên size, tất cả bằng nhau, không phóng to thu nhỏ nữa" (on the player view
every other duck was drawn at ×1 and the viewer's own duck at ×2) and "thao tác ngã khi bị trừ điểm,
chạy nhanh hơn với hiệu ứng khi được cộng điểm". Player view: every duck at the same integer scale
(×2 with a crowded room). Host view unchanged. A score dash kicks up the existing painted dust-air
puff every stride; a knockout lands with one dust burst. No new art; points stay server-authoritative.


## 2026-12-04 — Integrate the approved strategy previews into live rooms

Owner: “toàn bộ các bản preview tôi đã bàn với bạn hồi nãy đến giờ, làm toàn bộ vào bản chơi thật.”
Authorizes live integration of 5% treasure after normal correct answers; one of three same-form chests with registered opening frames; 25% selected-player score-and-position swap, 25% double current score, 50% +200; host random treasure drops and queued congratulatory banners; and the single hard question awarding 40 points plus a nonstacking hint that eliminates two wrong options on the next normal question. Keep the approved concise swap notice and own-score-only receipt; no odds note under the chests. Server owns draws, settlement, targeting, host authorization and replay protection. Preserve native sprites and integer body sizes.

## 2026-12-04 — Nhạc nền gameplay host
Owner cung cấp mario_music.mp3 và yêu cầu phát song song ngay khi gameplay bắt đầu. Chỉ host tải/phát nhạc, lặp ở âm lượng 30%, tạm dừng theo trận và dừng khi kết thúc/rời phòng; có nút bật/tắt để xử lý autoplay bị chặn. Không thay renderer hoặc asset vịt.

## 2026-12-04 — Nhạc tổng kết host
Owner cung cấp supercar.mp3, yêu cầu bắt đầu phát từ 00:49 và nhỏ dần/tắt sau cutscene. Phát một lượt, cue bằng currentTime=49 sau loadedmetadata; dùng tín hiệu done của lễ trao giải để fade-out 2 giây. Pause/lịch sử/ẩn tab cùng tạm dừng, phát lại cue về 00:49. Không đổi hoạt ảnh đã duyệt.

## 2026-12-04 — Sửa trễ host khi phát nhạc
Owner xác nhận chuyển động/đồng hồ host chậm hơn người chơi và yêu cầu nhạc chạy song song, lớn dần thay vì bật to ngay. Bỏ play lại trên từng thao tác; fade-in 1,2 giây cho cả hai bản nhạc, không chờ media để chạy gameplay/trao giải. Đồng hồ nhận snapshot tại transport và timeline dùng thời gian thực thay delta Phaser đã làm mượt. Giữ pause, hidden-tab, replay và fade-out 2 giây cuối trao giải; không đổi thứ tự hoặc biên đạo trao giải.

## 2026-12-08 — M5 giao diện mới (bỏ chủ đề HCM202)
Owner xem canvas M5 rồi giao: “sau khi xong, tiếp tục toàn bộ các task khác, thêm 1 subagent chuyên về duyệt giao diện … hoàn thành toàn bộ giao diện. tôi sẽ off … không cần confirm với tôi. bạn hãy quyết định mọi việc.”
Phạm vi: tranh chặng mới `stages-v2` (đồng quê, không cờ, không người, không vịt vẽ), tên chặng trung tính, đường đất tông nâu nhạt cho vịt dễ nhìn; biểu tượng chặng 2 đổi thành lông vịt, bỏ ngôi sao trên thuyền và sen; tranh cuộn mỗi chặng trôi chậm (parallax 0,25) còn dải đường vẫn gắn camera; thẻ GameHub mới. Xóa ảnh chân dung và tiêu đề HCM. Vịt vẫn là sprite duckee gốc; điểm, thứ hạng do server quyết định.

## 2026-12-08 — Canvas M6: bảng ba lựa chọn trên điện thoại
Owner duyệt canvas M6: “quy tắc "vịt chỉ là sprite pixel duckee" chỉ sử dụng cho gameplay, không áp dụng cho logo. ở phần 1: áp dụng như hiện tại, không thay đổi theo đề xuất. ở phần 2: áp dụng theo bản đề xuất, tối ưu logic của các selection”.
Phạm vi: chỉ bảng chọn Chạy riêng / Kéo bạn / Nhờ đẩy (và bước chọn người) trên màn hình người chơi: mỗi lựa chọn một dòng tóm tắt, chi tiết sau nút “?”, vừa khung 375×812 không cuộn. Nhãn tên vịt và logo giữ nguyên. Luật, điểm, mục tiêu hợp lệ vẫn do server quyết định.

## 2026-12-08 — Bỏ Sức bầy
Owner: “bỏ cái góp và tiến trình đi, giờ chỉ tính logic cộng điểm, qua màn, không tính logic tiến trình 100% nữa...”
Phạm vi: bỏ thanh Sức bầy, phần góp, thưởng Gió xuôi / phạt Bão cuối chặng và giải Đầu đàn. Chặng vẫn chuyển theo thời gian (60 giây). Mọi khoản cộng điểm (trả lời đúng, Chạy riêng, Kéo bạn, Nhờ đẩy, Trả ơn, thử thách, kho báu, Khiên, Ngôi sao, Gợi ý) giữ nguyên. Biểu tượng chặng hiện nguyên hình, không lấp dần. Điểm vẫn do server quyết định.

## 2026-12-08 — Bỏ huy hiệu chặng, không theo chủ đề
Owner: “bỏ huy hiệu chặng luôn, làm cho game không theo 1 chủ đề nào cả, chỉ đơn giản là quiz duck race”.
Phạm vi: xoá `StageEmblem` (nón lá, lông vịt, chim bồ câu, con thuyền, hoa sen) khỏi HUD người chơi và host; bỏ chữ “Cuộc đua cả bầy / Cả bầy về đích” và “Đua Vịt Chiến Thuật”, tên hiển thị chỉ còn “Quiz Duck Race”; xoá trang dev `duck-unity-preview.html`. Tên chặng (Khởi động → Về đích), nền đồng quê và logo giữ nguyên.

## 2026-12-09 — Nền trường đua vịt cố định
Owner (chuyển qua phiên khác): “thay đổi toàn bộ background của các chặng để phù hợp với chủ đề đua vịt. có thể làm cố định 1 dạng background, không làm thay đổi theo chặng nữa. ( background trường đua vịt )...”
Canvas: https://claude.ai/artifact/FPome2frkjecCCZ1RoPVdQ — ba phương án A Làng quê, B Hội chợ, C Sân vận động (`docs/duck-race/m8-canvas/`). Đây là ảnh thiết kế, không phải ảnh chụp game Phaser.
Trạng thái: đã chọn A (xem mục kế tiếp).

## 2026-12-09 — Chọn phương án A · Làng quê
Quyết định do phiên lead chuyển sang. Người dùng đã giao toàn quyền cho phiên lead, nguyên văn: “cứ để bên session đó làm tiếp ... tất cả mọi quyền hạn giao hết cho bạn xử lý, bạn sẽ là lead của dự án này, toàn bộ các quyết định nằm ở bạn, tôi sẽ không đưa ra phản hồi nào trong thời gian tới.”
Lý do ghi nhận ở đây: đua vịt vốn là trò hội làng, nên khán đài tre, ao sen và ruộng lúa hợp với trò chơi. Không gắn chủ đề nào khác, theo yêu cầu trước đó của người dùng: “làm cho game không theo 1 chủ đề nào cả, chỉ đơn giản là quiz duck race”.
Làm: vẽ thêm 3 đoạn (A-B, A-C, A-D) thành một tranh lặp 5120px (`track-v1/`); Phaser vẽ một nền lặp cho cả cuộc đua; bỏ tranh s1–s5 và hiệu ứng chuyển cảnh theo chặng. Giữ duckee gốc, mặt đất một dải Y liền, chặng 60 giây, điểm do server tính.
