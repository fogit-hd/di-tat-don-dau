# Party games — tiến độ (file bàn giao giữa các phiên)

Cập nhật lần cuối: 2026-12-09T06:30+07:00

Worktree: `C:\Users\PHONG\Desktop\Coding_Proj\chip-game-party`, nhánh `feat/party-games` (cắt từ origin/main 5378432).
Lộ trình: `docs/party-games/ROADMAP.md`. Làm từng game một; xong đủ 6 bước "xong" mới sang game sau.
Người dùng đã giao toàn quyền (2026-12-09): tự quyết thiết kế, luật, vẽ, test; không chờ phản hồi.
Giới hạn tự đặt: commit trên nhánh này, được push nhánh và mở PR; KHÔNG merge vào main, KHÔNG deploy VPS/Render.
Không đụng `frontend/src/games/duck-race`, `backend/src/games/duck-race` (một phiên khác đang làm Duck Race ở worktree `chip-game-quiz`).
**2026-12-09: người dùng bảo bỏ quy tắc giao Codex/Cursor — Claude tự viết code luôn** (cả hai đều hết quota).

## Game 1 — Đảo Đúng Sai (`dao-dung-sai`)

- [x] Luật: `docs/party-games/dao-dung-sai.md`
- [x] Bản thiết kế: `design-preview/party/dao-dung-sai.html` (gitignored, chỉ tham khảo)
- [x] Backend khung `backend/src/shared/party` + engine + test (commit 7fd6d29)
- [x] Frontend khung `frontend/src/shared/party` + màn host/điện thoại + thẻ trên hub (commit c78d475)
- [x] Bot `scripts/party-bots.mjs` chạy 49 người: đủ 12 vòng, 0 lỗi (commit 2da86f2)
- [x] Test trình duyệt: phòng S82E0C7, 1 người thật + 20 bot, hết 12 vòng tới bục vinh danh
- [x] Đánh bóng giao diện: nút host, 50 token ngoài biển, bảng kết quả dưới câu hỏi, màn vinh danh 2 cột, minh hoạ landing, sảnh điện thoại. Xem thử DEV: `/dao-dung-sai/preview/host?phase=question|reveal|finished&sea=N[&calm=1]`, đã chụp 1280/1366/1920
- [x] Commit — **game 1 xong**

## Game 2 — Thật hay Bịa (`that-hay-bia`)

- [x] Luật: `docs/party-games/that-hay-bia.md`
- [x] Backend engine + test (commit 87af8fa; 30 test)
- [x] Bản thiết kế: `design-preview/party/that-hay-bia.html` (gitignored, chỉ tham khảo)
- [x] Frontend host/điện thoại + thẻ hub. Xem thử DEV: `/that-hay-bia/preview/host?phase=write|vote|reveal|finished&n=N`
- [x] Bot chiến lược bịa/bầu: 49 bot hết 6 vòng, 570 thao tác, 0 từ chối, 0 lỗi (commit c83835e)
- [x] Test trình duyệt: phòng B23FE1C, 1 người thật (375px) + 8 bot; đã thử chặn từ, ẩn thẻ, tính điểm, hết 6 vòng tới bục vinh danh
- [x] Commit — **game 2 xong**

## Game 3 — Chiếm Đất (`chiem-dat`)

- [x] Luật: `docs/party-games/chiem-dat.md` (host không lộ kế hoạch cắm cờ trước khi phân xử)
- [x] Bản thiết kế: `design-preview/party/chiem-dat.html` (gitignored)
- [x] Backend engine + test (commit 676b1f9; 41 test)
- [x] Bot: 49 bot hết 8 vòng, 652 thao tác, 0 từ chối, 0 lỗi; điểm làng 22/17/16/12 (commit 810347a)
- [x] Frontend host/điện thoại + thẻ hub. Xem thử DEV: `/chiem-dat/preview/host?phase=question|plant|resolve|finished&teams=2|4&n=N`
- [x] Test trình duyệt: phòng C106788, 1 người thật (375px) + 9 bot, 4 làng, hết 8 vòng tới bục vinh danh
- [x] Commit — **game 3 xong**

## Game 4 — Phiên Chợ Tri Thức (`phien-cho`)

- [x] Luật: `docs/party-games/phien-cho.md` (trần giá 500 xu/phiên; hoà giá thì người ít xu hơn mua trước)
- [x] Bản thiết kế: `design-preview/party/phien-cho.html` (gitignored)
- [x] Backend engine + test (commit 673f6c5, sửa cân bằng ở e823a6d; 45 test)
- [x] Bot: 49 bot hết 6 phiên, 578 thao tác, 0 lỗi. Chưa có trần: nhất 29.480 / trung vị 1.230 (người dẫn đầu bỏ xa). Có trần: nhất 4.170 / trung vị 1.200, top 5 cách nhau dưới 500 (e823a6d)
- [ ] Frontend host/điện thoại + thẻ hub — **Claude đang tự viết, dở dang, CHƯA commit** (file nằm trên đĩa trong `frontend/src/games/phien-cho/`). Spec: `docs/party-games/briefs/phien-cho-frontend.md`. Mẫu: `frontend/src/games/chiem-dat/`.
  - Đã viết: `contracts.ts`, `room.ts`, `market.ts` (formatCoins "2.340 xu", multiplierLabel "×2,5", profitHint, clampBid, quickBids, BID_CAP=500), `StageArt.tsx` (Coin, Roof, LotCard, MarketArt), `PcLanding.tsx`, `PcJoin.tsx`, `PcHost.tsx`.
  - Còn thiếu: `PcHostScene.tsx` (export `PcHostScene` + `PcHostFinished`; sân khấu trái có Roof/LotCard/quầy gỗ, cột phải "Nhà buôn giàu nhất" top 8; question: dãy người mua 8 + "và N người khác", "Giá thấp nhất mua được"; settle: ✓/✗ ±xu, "N người không mua đã đúng (+50 xu)"; finished: bục 3 + hạng 4–10 hai cột), `host-fixture.ts`, `PcHostPreview.tsx`, `PcPlay.tsx`, `PcPlayerControls.tsx` (bid: slider 0..maxBid bước 10, nút nhanh, ô số, gợi ý lãi/lỗ, "Chốt giá N xu", lỗi 422 inline; answer; kết quả), `pc.css` (tiền tố `pc-`, tông chợ đêm: thatch #c99a4b, gỗ #7a4b25/#a8703c, vải #f6ead0, mực #2d1e10, đèn #d8402f, xu #e9b83b, nền #2a1d14), `frontend/public/phien-cho.svg`, nối dây App.tsx + vite proxy `/phien-cho-socket` + thẻ GameHub + game-hub.css, `scripts/pc-party.test.mjs`.
- [ ] Test trình duyệt (điện thoại 375px + bot), chụp `/phien-cho/preview/host?phase=show|bid|question|settle|finished&n=30`
- [ ] Commit, push

## Game 5 — Mật Thư (`mat-thu`)

- [x] Luật nháp: `docs/party-games/mat-thu.md` (chưa làm gì thêm; chỉ bắt đầu sau khi game 4 xong)

## Bước tiếp theo

1. Claude viết nốt các file frontend còn thiếu ở trên (tự viết, không giao Codex). Chạy gate, khởi động lại Vite (vì đổi `vite.config.ts`) và máy chủ 4607, chụp màn preview, test điện thoại + bot, rồi commit.
2. Game 5 Mật Thư: bản thiết kế → backend (brief Codex) → bot → frontend → test → commit.

Gate: `cd backend && npm run build && npm test`; `cd frontend && npm run lint && npm run build`; `node scripts/check-game-boundaries.cjs`; `node scripts/<x>-party.test.mjs` cho từng game.

Cách test cục bộ:
1. `cd backend && npx tsx ../scripts/party-local-test-server.mjs --port 4607` (đăng nhập giả, chỉ 127.0.0.1). Muốn chạy bot không cần host thì thêm `--game <slug> --auto-start N`.
2. `cd frontend && npm run dev` (cổng 4517). Nếu trang trắng với lỗi "Outdated Optimize Dep" thì khởi động lại Vite.
3. Trình duyệt: localStorage `host-session`=`local`, tạo phòng; bot: `node scripts/party-bots.mjs <link join> --count 20 --api http://127.0.0.1:4607`.
4. Muốn dừng máy chủ cũ thì tìm PID bằng `netstat -ano | grep 4607` rồi `taskkill //PID <pid> //F`.

Lưu ý font: Georgia không hiển thị đúng chữ "ầ"; dùng `"Noto Serif","Times New Roman",Cambria,serif`.
