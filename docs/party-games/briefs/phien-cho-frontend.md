# Task: frontend for party game "Phiên Chợ Tri Thức" (slug `phien-cho`)

Repo: C:/Users/PHONG/Desktop/Coding_Proj/chip-game-party, branch feat/party-games. Do NOT git add or commit.

## Goal
Make the sealed-bid knowledge auction playable in the browser. You build:
- the landing page;
- the host big screen (TV, 16:9);
- the phone screen.

The backend is done and committed. `backend/src/games/phien-cho/engine.ts` is the source of truth for view shapes and actions; read the hostView and playerView functions carefully. Rules (Vietnamese) are in `docs/party-games/phien-cho.md`.

The visual reference is `design-preview/party/phien-cho.html`, a static design reference only. It shows an evening village market:
- thatched roof and red lanterns;
- a wooden counter;
- a cloth "lot" card showing topic + difficulty + a large gold multiplier;
- gold coins as currency;
- a richest-traders column on the right.

## Template: copy the pattern of game 3, `frontend/src/games/chiem-dat/`
It is the most recent and closest example. Read it all first:
- `room.ts`, `contracts.ts`;
- `CdLanding`, `CdHost` + `CdHostScene`, `CdJoin`, `CdPlay` + `CdPlayerControls`;
- `CdHostPreview` + `host-fixture.ts` (the DEV-only preview);
- `StageArt`;
- `scripts/cd-party.test.mjs`.

Shared kit: `frontend/src/shared/party/` (usePartyRoom, PartyJoin, PartyLobby, useCountdown, storage, party.css). Reuse it; do not change it.

Never import from another game folder; copy instead. This is enforced by `scripts/check-game-boundaries.cjs`, which already lists `phien-cho`.

Wiring, mirroring chiem-dat exactly:
- **App.tsx:**
  - lazy routes `/phien-cho`, `/phien-cho/host/:code`, `/phien-cho/join/:code`, `/phien-cho/play/:code`;
  - DEV-only `/phien-cho/preview/host?phase=show|bid|question|settle|finished&n=N` with a fixture (default 30 players, max 50);
  - document.title "Phiên Chợ Tri Thức".
- **vite.config.ts** proxy `'/phien-cho-socket'`.
- **Hub card** in `GameHub.tsx` + `game-hub.css`, after Chiếm Đất. Line: "Trả giá kín để mua câu hỏi, đúng thì lãi to". Use a small distinct lantern/stall illustration.
- **`frontend/public/phien-cho.svg`** brand mark.

## Host (`PcHost` / `PcHostScene`)
Must fit 1280x720, 1366x768 and 1920x1080: no scroll, nothing clipped, controls never covering content.
- **Layout:** the market stage on the left, with the roof, lanterns and counter as CSS/SVG art. A right column titled "Nhà buôn giàu nhất" shows the top 8 from `wallets`, with names from the roster and coin amounts formatted with a thin space or dot grouping (e.g. "2 340 xu").
- **Lobby:** `PartyLobby` (min 3).
- **Countdown.**
- **Show:** the big lot card animates in: topicLabel, difficulty tag (Dễ/Khó), and the multiplier "×1,5"/"×2,5" (Vietnamese decimal comma).
- **Bid:**
  - the lot card stays;
  - timer;
  - "Đã trả giá X/Y · K chỗ" (`bidCount`/`activeCount`/`slots`);
  - no amounts (the server sends none).
- **Question:**
  - the prompt and options;
  - a strip "Người mua sạp" listing the buyers in descending order with amounts (names from roster; if more than 8, show 8 + "và N người khác");
  - "Giá thấp nhất mua được: N xu".
- **Settle:**
  - correct option highlighted, plus the explanation;
  - buyers' results from `results`, with ✓ + "+X xu" for correct and ✗ + "−Y xu" for wrong. Use text and symbols, not just colour.
  - The total for non-buyers who were correct: "N người không mua đã đúng (+50 xu)".
- **Finished:**
  - podium "Nhà buôn giỏi nhất chợ" for the top 3 (wallet, bestProfit as "Lãi đậm nhất: +N xu");
  - ranks 4–10 in two columns;
  - buttons Chơi ván mới and Chọn trò chơi.
- **Bottom control strip:** Tạm dừng/Tiếp tục, Kết thúc sớm.

## Phone (`PcPlay` / `PcPlayerControls`)
375x667 first. No horizontal scroll. Tap targets at least 44px.
- **Header** (sticky): wallet "1 240 xu"; round and timer only while playing (not in lobby or finished; do not show "Vòng 0/6").
- **Lobby:** waiting + own name.
- **Show:** the lot card and "Chuẩn bị trả giá".
- **Bid:**
  - the lot card;
  - a big amount display;
  - a range slider (step 10, 0..`maxBid`). The player view has `maxBid` = min(wallet, 500); the server rejects anything above it with 422;
  - quick buttons 0 / 100 / 200 / 300 / "Tối đa" (= `maxBid`), each clamped to `maxBid`;
  - a small line "Trần giá mỗi phiên: 500 xu · hoà giá thì người ít xu hơn được mua trước";
  - a number input;
  - the hint "Đúng: +X xu · Sai: −Y xu", where X = floor(amount*multiplier/10)*10 − amount and Y = amount;
  - "Chốt giá N xu" button. After sending, show "Đã chốt N xu"; the bid can still be changed.
  - Show the server 422 message inline.
  - If `subsidy` is set, a note "Chợ trợ cấp: ví được nâng lên 100 xu".
  - If not `active`: "Bạn sẽ vào chơi từ phiên sau".
- **Question:**
  - "Bạn đã mua sạp với N xu" or "Không mua được (giá thấp nhất mua được: M xu)" or "Bạn không trả giá phiên này";
  - 4 option buttons, chosen once;
  - "Đã chốt" with visually hidden text.
- **Settle:**
  - the result and its delta;
  - the correct answer and explanation.
- **Finished:** final rank and wallet.

## Contracts
`frontend/src/games/phien-cho/contracts.ts`: write out the view types from the backend (explicitly). Do not import from backend.

## Art and accessibility
- Hand-made SVG/CSS only. No new dependencies, no emoji, no image generation.
- Vietnamese UI with correct diacritics.
- Never use the Georgia font (it renders "ầ" wrong). Use system-ui or `"Noto Serif","Times New Roman",Cambria,serif`.
- Colour is never the only signal.
- Focus is visible.
- Animations are CSS only and respect `prefers-reduced-motion`.

## Tests and gates
Add `scripts/pc-party.test.mjs` like `scripts/cd-party.test.mjs`. It should check:
- routes, proxy, no cross-game imports, DEV-only preview;
- pure helpers:
  - coin formatting;
  - the multiplier label with a comma;
  - the profit hint math for ×1.5 and ×2.5 (e.g. 90 → +130 at ×2.5, 90 → +40 at ×1.5);
  - quick-bid rounding.

Gates: all must pass, report each. If the sandbox blocks a command with spawn EPERM, say so and use the fallback `npx vite build --configLoader native`.
- `cd frontend && npm run lint`
- `cd frontend && npm run build`
- `node scripts/check-game-boundaries.cjs`
- `node scripts/pc-party.test.mjs`
- `node scripts/cd-party.test.mjs`
- `node scripts/thb-party.test.mjs`
- `node scripts/dao-party.test.mjs`

## Do not touch
- `backend/`
- `frontend/src/shared/party/*`
- other game folders
- docs/plans files (do not create any)

## Report
What changed, every file touched, each gate result, the DEV preview URLs (port 4517), and open questions.
