# Party games — tiến độ (file bàn giao giữa các phiên)

Cập nhật lần cuối: 2026-12-09T05:02+07:00

Worktree: `C:\Users\PHONG\Desktop\Coding_Proj\chip-game-party`, nhánh `feat/party-games` (cắt từ origin/main 5378432).
Lộ trình: `docs/party-games/ROADMAP.md`. Làm từng game một; xong đủ 6 bước "xong" mới sang game sau.
Người dùng đã giao toàn quyền (2026-12-09): tự quyết thiết kế, luật, vẽ, test; không chờ phản hồi.
Giới hạn tự đặt: commit trên nhánh này, được push nhánh và mở PR; KHÔNG merge vào main, KHÔNG deploy VPS/Render.
Không đụng `frontend/src/games/duck-race`, `backend/src/games/duck-race` (một phiên khác đang làm Duck Race ở worktree `chip-game-quiz`).
Ưu tiên giao code cho Codex (`codex-delegate`), Claude giữ thiết kế, review, commit.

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

- [ ] Luật: `docs/party-games/chiem-dat.md`
- [ ] Bản thiết kế, backend, frontend, bot, test trình duyệt, commit

## Bước tiếp theo

Game 3 Chiếm Đất: viết luật (xem ROADMAP), rồi lặp lại quy trình game 2. Cách test cục bộ:
1. `cd backend && npx tsx ../scripts/party-local-test-server.mjs --port 4607` (đăng nhập giả, chỉ 127.0.0.1)
2. `cd frontend && npm run dev` (cổng 4517). Nếu trang trắng với lỗi "Outdated Optimize Dep" thì khởi động lại Vite.
3. Trình duyệt: localStorage `host-session`=`local`, tạo phòng; bot: `node scripts/party-bots.mjs <link join> --count 20 --api http://127.0.0.1:4607`.

Lưu ý font: Georgia không hiển thị đúng chữ "ầ"; dùng `"Noto Serif","Times New Roman",Cambria,serif`.
