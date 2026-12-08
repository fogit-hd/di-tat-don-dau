# Party games — tiến độ (file bàn giao giữa các phiên)

Cập nhật lần cuối: 2026-12-09T03:55+07:00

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
- [ ] Frontend khung `frontend/src/shared/party` + màn host/điện thoại + thẻ trên hub (Codex đang chạy, brief ở scratchpad)
- [x] Bot `scripts/party-bots.mjs` chạy 49 người: đủ 12 vòng, 0 lỗi (commit 2da86f2)
- [ ] Test trình duyệt 375px / 1366px, chơi hết ván
- [ ] Commit

## Bước tiếp theo

Chờ Codex xong frontend → review diff, chạy gate (`cd frontend && npm run lint && npm run build`, `node scripts/check-game-boundaries.cjs`, backend vitest) → test trình duyệt:
1. `cd backend && npx tsx ../scripts/party-local-test-server.mjs --port 4607` (đăng nhập giả, chỉ 127.0.0.1)
2. `cd frontend && npm run dev` (cổng 4517, proxy /api và /dao-dung-sai-socket về 4607)
3. Trình duyệt: đặt localStorage `host-session`=`local`, mở /dao-dung-sai, tạo phòng; chạy `node scripts/party-bots.mjs <link join> --count 20 --api http://127.0.0.1:4607`; xem host 1366px và một người chơi 375px.
