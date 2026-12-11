# Party games — tiến độ (file bàn giao giữa các phiên)

Cập nhật lần cuối: 2026-12-09T11:05+07:00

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
- [x] Frontend host/điện thoại + thẻ hub (Claude tự viết). Xem thử DEV: `/phien-cho/preview/host?phase=countdown|show|bid|question|settle|finished&n=N`; đã chụp 1280/1366/1920. Có dãy xu "đã trả giá", huy hiệu top 3, thống kê chợ, mưa xu và chồng xu trên bục.
- [x] Test trình duyệt: phòng PD9D153, 1 người thật (375px) + 8 bot, hết 6 phiên, 95 thao tác, 0 lỗi. Đã kiểm: trả giá, hụt chỗ (giá thấp nhất mua được 310), +50 xu khi không mua mà đúng, bục vinh danh. Đã sửa lỗi rê chuột làm nút đáp án vàng như đã chọn.
- [x] Commit — **game 4 xong**

## Game 5 — Mật Thư (`mat-thu`)

- [x] Luật: `docs/party-games/mat-thu.md` (đội 3–5 người, 8 mật thư: thường → đọc ngược → tráo khoá; Rương vàng +30; mảnh dự phòng khi còn 20 giây, điểm chia đôi)
- [x] Backend engine + test (commit 6f0d87a; 26 test, có tên đồng đội trong view)
- [x] Bot: 49 bot, 13 đội, hết 8 mật thư, 96 thao tác, 0 lỗi. 72 rương mở / 24 khoá chặt / 8 rương vàng; điểm đội từ 591 đến 1148, rương vàng chia cho 6 đội khác nhau
- [x] Frontend host/điện thoại + thẻ hub (Claude tự viết): rừng đêm, lửa trại, rương gỗ có 7 trạng thái (đang giải, đã gửi, dự phòng, mở, vàng, khoá chặt), thẻ vai, mảnh thư có ký hiệu SVG, bàn khoá chọn rồi xác nhận. Xem thử DEV: `/mat-thu/preview/host?phase=countdown|brief|solve|reveal|finished&n=N`
- [x] Test trình duyệt: phòng M266D90, 1 người thật (375px) + 11 bot, 3 đội. Đã kiểm: chia đội, vai xoay vòng, mảnh thư, xin mảnh dự phòng rồi mở đúng (+53 = chia đôi), kết thúc sớm, bục vinh danh. Sửa lỗi: nút dự phòng không hiện vì server chỉ gửi view khi có sự kiện; nay điện thoại tự tính theo đồng hồ, server vẫn kiểm tra.
- [x] Commit — **game 5 xong**

## Game 6 — Trống Đồng (`trong-dong`)

- [x] Luật: `docs/party-games/trong-dong.md` (6 đoạn 84→132 BPM, Tùng rồi Tùng + Cắc; gõ thử tự lên dây độ trễ từng máy; câu hỏi nhanh cho ×1,5; Hồn trống thích ứng 40–80%)
- [x] Backend engine + test (commit b530a42; 16 test engine + 2 HTTP). Điểm do server chấm từ một gói gõ mỗi lượt; tạm dừng thì phát lại lượt từ nhịp đếm.
- [x] Bot: 49 bot, mỗi bot có độ trễ máy riêng (−120…+220 ms) để kiểm tra phần lên dây; 819 thao tác, 0 lỗi; điểm từ 3.259 đến 10.617. Ngưỡng cố định 60% thì đạt 6/6 đoạn, 70% thì 0/6, nên chuyển sang mục tiêu thích ứng (55 → 60 → 65 → 70 trượt → 65 → 70 trượt).
- [x] Frontend (Claude tự viết): mặt trống đồng SVG (sao 14 cánh, vòng hoa văn, chim Lạc bay vòng), nốt bay vào tâm đúng phách, trống tổng hợp bằng Web Audio trên loa host, đồng hồ Hồn trống, làn nốt rơi và hai mặt gõ trên điện thoại. Xem thử DEV: `/trong-dong/preview/host?phase=countdown|listen|play|grace|tally|question|answer|finished&n=N&soul=0.5`
- [x] Test trình duyệt: phòng T0D8505 và TAABFBE, 1 điện thoại + 5–7 bot. Sửa 2 lỗi: (1) điện thoại không gửi gói gõ vì effect bị huỷ đúng lúc lượt kết thúc; (2) gửi trùng khi effect chạy lại (StrictMode/HMR). Lưu ý: khung trình duyệt bị ẩn thì requestAnimationFrame dừng, nên thử độ chính xác gõ phải để tab hiện.
- [x] Commit — **game 6 xong**

## Bước tiếp theo

Người dùng (2026-12-09): tự động lặp sang các game còn lại, đề cao **sáng tạo, thi đua, hình ảnh cuốn hút**.
1. Đã xong 6 game trong lộ trình. Việc tiếp theo: lên lộ trình đợt 2 (thể loại mới), hoặc chơi thử với người thật để chỉnh cân bằng.

Gate: `cd backend && npm run build && npm test`; `cd frontend && npm run lint && npm run build`; `node scripts/check-game-boundaries.cjs`; `node scripts/<x>-party.test.mjs` cho từng game.

Cách test cục bộ:
1. `cd backend && npx tsx ../scripts/party-local-test-server.mjs --port 4607` (đăng nhập giả, chỉ 127.0.0.1). Muốn chạy bot không cần host thì thêm `--game <slug> --auto-start N`.
2. `cd frontend && npm run dev` (cổng 4517). Nếu trang trắng với lỗi "Outdated Optimize Dep" thì khởi động lại Vite.
3. Trình duyệt: localStorage `host-session`=`local`, tạo phòng; bot: `node scripts/party-bots.mjs <link join> --count 20 --api http://127.0.0.1:4607`.
4. Muốn dừng máy chủ cũ thì tìm PID bằng `netstat -ano | grep 4607` rồi `taskkill //PID <pid> //F`.

Lưu ý font: Georgia không hiển thị đúng chữ "ầ"; dùng `"Noto Serif","Times New Roman",Cambria,serif`.

## Đợt đồng bộ — nhân vật dùng chung + thang điểm chung (đang làm, 2026-12-09)

Yêu cầu của chủ dự án: 6 game đang tính điểm và hiển thị người chơi mỗi game một kiểu; cần đồng bộ như Blooket/Kahoot. Nhân vật dùng chung, **mỗi nhân vật phải có điểm nhấn riêng**, làm ở mức chuyên nghiệp (được dồn nhiều usage). Sau đó chơi thử như người thật từng game, kiểm tra logic, ổn thì sang game mới.

Đã có skill hỗ trợ (cài toàn cục ở `~/.agents/skills`): `character-design`, `svg-character-animation`. Skill `svg-illustration` (narumiruna) cài không được: tên trong repo khác, cần tìm lại.

- [x] Backend: `backend/src/shared/party/avatars.ts` (12 linh vật: trau, meo, ca-chep, chim-lac, rua, voi, khi, ga, cu, tho, ho, rong; `pickAvatar` chọn con ít người dùng nhất). `server.ts` nhận `avatar` khi vào phòng (zod enum), lưu vào Member, trả trong `roster.players[].avatar` và `me.avatar`; vào lại có thể đổi. `types.ts` thêm `PartyJoiner` cho hook `join`. Thêm test trong `server.test.ts`. tsc đạt; test party core 8/8 (trước khi thêm test mới, cần chạy lại).
- [x] Làm lại bộ linh vật theo kiểu khối Blooket (chủ dự án chê bản đầu "quá xấu"): `frontend/src/shared/party/mascots/Mascot.tsx`. Mọi con dùng chung khối 72×70 bo góc và cùng mẫu mắt, không viền đen, đáy khối tối hơn; khác nhau ở phần nhô ra, hoa văn trên khối và điểm nhấn. 30 loài + 17 phụ kiện + 4 bộ áo. Hiệu ứng chỉ ở màn chọn (`animated`), trong game là ảnh tĩnh. Xem thử DEV: `/party/mascots?size=150&only=free|locked`.
- [x] Danh mục chung `shared/party-mascots.ts`, chép sang 2 nơi bằng `node scripts/sync-party-contracts.cjs` (`--check` trong gate): 54 con miễn phí + 30 con khoá (12 mở bằng thành tựu, 18 mua bằng xu), 12 thành tựu, công thức xu, thang điểm chung. Thiết kế chi tiết: `docs/party-games/mascots.md`.
- [ ] Đợi chủ dự án duyệt phong cách khối, rồi: backend hồ sơ (Prisma PartyProfile + PartyAward, xu, mua, thành tựu, hook `results`), `avatars.ts` dùng danh mục chung, màn chọn trong PartyJoin, trang Tủ linh vật `/party/linh-vat`.
- [ ] Frontend dùng chung: `frontend/src/shared/party/avatars.ts` + `Avatar.tsx` (SVG), ô chọn linh vật trong `PartyJoin` (lưu vào session), roster trong `PartyLobby` hiện linh vật.
- [ ] Thang điểm chung: `backend/src/shared/party/scoring.ts` — câu đúng = 500 + tối đa 500 theo thời gian còn lại; chuỗi đúng +100 mỗi câu, tối đa +500; thưởng riêng của game quy về cùng thang. Áp vào 6 engine (dao-dung-sai, that-hay-bia, chiem-dat, phien-cho (ví tiền — cần xem lại), mat-thu, trong-dong) và sửa test.
- [ ] Từng game: hiện linh vật ở bảng xếp hạng, bục vinh danh, đầu màn điện thoại (host lấy avatar từ `packet.roster` theo id, điện thoại từ `me.avatar`).
- [ ] Chơi thử từng game như người thật + bot, chạy gate, commit, push.
