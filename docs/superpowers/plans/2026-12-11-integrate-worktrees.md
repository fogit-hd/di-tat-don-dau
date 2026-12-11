# Tích hợp worktree ngày 2026-12-11

Owner yêu cầu tích hợp cả ba worktree, xử lý conflict, commit/push main và đợi redeploy.

- [x] Kiểm kê nhánh, bảo toàn landing chưa commit vào .tmp-integration-2026-12-11; không sửa worktree nguồn.
- [x] Merge feat/duck-quiz-sets, giữ các luật/câu hỏi/đường đua mới nhất từ nhánh này.
- [x] Merge feat/party-games, giữ API, mascot, route và catalog của toàn bộ game nhóm.
- [x] Áp landing chưa commit bằng patch ba chiều; ghép App, catalog, dialog và prerender thay vì bỏ thay đổi của game khác.
- [ ] Đồng bộ hợp đồng, kiểm thử backend, build frontend/backend, lint, game boundaries, regression và kiểm tra UI thực tế.
- [ ] Rà soát toàn bộ tích hợp; commit/push main, theo dõi frontend/backend Render hiện đang được dùng và xác minh route/asset/API.

Quyết định: làm trên main theo chỉ định chủ dự án. Không đưa log/.tmp hoặc secrets vào commit. Frontend hiện gọi be-ditatdondau.onrender.com; xác minh backend này, không tự chuyển lại VPS.

## Xác minh tích hợp

Backend 679 passed / 1 skipped khi chạy maxWorkers=1 ngoài sandbox; frontend/backend build thành công; frontend unit 24 passed, party UI 37 passed, landing SSR 2 passed. Contract sync, boundaries, Phaser setup và Duck regression đều qua. Lint exit 0, còn cảnh báo React. Review độc lập phát hiện thiếu proxy Socket production của sáu game, đã bổ sung vào Nginx. Trình duyệt local và HTTP local bị timeout trong môi trường này; không tính là đã kiểm tra UI tương tác. Kiểm tra production sau redeploy.
