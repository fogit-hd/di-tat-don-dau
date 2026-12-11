# Tích hợp worktree ngày 2026-12-11

Owner yêu cầu tích hợp cả ba worktree, xử lý conflict, commit/push main và đợi redeploy.

- [x] Kiểm kê nhánh, bảo toàn landing chưa commit vào .tmp-integration-2026-12-11; không sửa worktree nguồn.
- [ ] Merge feat/duck-quiz-sets, giữ các luật/câu hỏi/đường đua mới nhất từ nhánh này.
- [ ] Merge feat/party-games, giữ API, mascot, route và catalog của toàn bộ game nhóm.
- [ ] Áp landing chưa commit bằng patch ba chiều; ghép App, catalog, dialog và prerender thay vì bỏ thay đổi của game khác.
- [ ] Đồng bộ hợp đồng, kiểm thử backend, build frontend/backend, lint, game boundaries, regression và kiểm tra UI thực tế.
- [ ] Rà soát toàn bộ tích hợp; commit/push main, theo dõi frontend/backend Render hiện đang được dùng và xác minh route/asset/API.

Quyết định: làm trên main theo chỉ định chủ dự án. Không đưa log/.tmp hoặc secrets vào commit. Frontend hiện gọi be-ditatdondau.onrender.com; xác minh backend này, không tự chuyển lại VPS.
