# Party games — tiến độ (file bàn giao giữa các phiên)

Cập nhật lần cuối: 2026-12-09T03:40+07:00

Worktree: `C:\Users\PHONG\Desktop\Coding_Proj\chip-game-party`, nhánh `feat/party-games` (cắt từ origin/main 5378432).
Lộ trình: `docs/party-games/ROADMAP.md`. Làm từng game một; xong đủ 6 bước "xong" mới sang game sau.
Người dùng đã giao toàn quyền (2026-12-09): tự quyết thiết kế, luật, vẽ, test; không chờ phản hồi.
Giới hạn tự đặt: commit trên nhánh này, được push nhánh và mở PR; KHÔNG merge vào main, KHÔNG deploy VPS/Render.
Không đụng `frontend/src/games/duck-race`, `backend/src/games/duck-race` (một phiên khác đang làm Duck Race ở worktree `chip-game-quiz`).
Ưu tiên giao code cho Codex (`codex-delegate`), Claude giữ thiết kế, review, commit.

## Game 1 — Đảo Đúng Sai (`dao-dung-sai`)

- [x] Luật: `docs/party-games/dao-dung-sai.md`
- [x] Bản thiết kế: `design-preview/party/dao-dung-sai.html` (gitignored, chỉ tham khảo)
- [ ] Backend khung `backend/src/shared/party` + engine + test (Codex đang chạy)
- [ ] Frontend khung `frontend/src/shared/party` + màn host/điện thoại + thẻ trên hub
- [ ] Bot `scripts/party-bots.mjs` chạy 49 người
- [ ] Test trình duyệt 375px / 1366px, chơi hết ván
- [ ] Commit

## Bước tiếp theo

Chờ Codex xong backend → review, chạy gate (`cd backend && npm run build && npx vitest run`, `node scripts/check-game-boundaries.cjs`) → brief frontend.
