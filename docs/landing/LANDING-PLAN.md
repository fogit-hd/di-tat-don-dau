# Landing "/": kế hoạch làm lại (bản nháp chờ duyệt)

Prompt dưới đây dành cho Claude Code trong repo chip-game. Bản canvas cũ (cuộn 3D, màn chiếu, điện thoại bay) bị bỏ vì rối.

```xml
<context>
Repo: chip-game (monorepo: frontend Vite 8 + React 19 + react-router-dom 7, backend riêng; frontend chạy trên Render bằng nginx tĩnh, backend chạy trên VPS).
Trang "/" hiện là frontend/src/shared/GameHub.tsx + game-hub.css: 2 thẻ game (Đi Tắt Đón Đầu "Đang dừng", Quiz Duck Race), chữ tiêu đề dạng ảnh SVG, footer "Game phát triển bởi fon, welcome bạn nhee."
SEO hiện tại: SPA render bằng JS; index.html chỉ có <title>Chọn trò chơi</title> và một meta description; không có robots.txt, sitemap.xml, Open Graph, canonical hay dữ liệu có cấu trúc.
Đã thử và bị từ chối: (1) landing kể chuyện theo một chủ đề lịch sử; (2) landing trung lập nhưng nặng 3D, cuộn dài 4 đoạn, nhiều chuyển động. Lý do: xấu, rối, khó tiếp cận.
Luật repo phải giữ: không import chéo giữa hai game; tài khoản/phiên dùng chung ở shared; giữ kiểu triển khai 2 dịch vụ; điểm và xếp hạng do máy chủ tính; giao diện tiếng Việt; không đưa bí mật vào code; chỉ commit khi người dùng yêu cầu.
</context>

<goal>
Trang "/" là cửa vào chung của dự án: trong 5 giây người mới hiểu đây là gì, chọn được game, hoặc nhập mã phòng. Trang không gắn chủ đề nội dung nào. Trang được máy tìm kiếm đọc được đầy đủ mà không cần chạy JS.
</goal>

<design_rules>
- Một cột nội dung, tối đa 1120px, khoảng trắng rộng. Mỗi phần một ý. Không có hiệu ứng cuộn ghim (sticky scroll), không Three.js, không canvas WebGL.
- Thứ tự phần (đúng 6, không thêm):
  1. Header: tên dự án [PROJECT_NAME] bên trái; bên phải 1 nút "Vào phòng".
  2. Hero: H1 một dòng nói dự án là gì; 1 câu phụ ≤ 20 từ; ô "Mã phòng" + nút "Vào phòng"; liên kết phụ "Xem các game". Ảnh minh họa thật lấy từ game (không vẽ mới).
  3. Các game: lưới thẻ, mỗi thẻ = ảnh thật của game, tên (H2/H3), 1 câu mô tả, 3 nhãn ngắn (thời lượng, số người, thể loại), trạng thái ("Đang mở" / "Đang dừng"), 1 nút. Chỉ game có thật; không thẻ "Sắp có".
  4. Cách chơi: 3 bước ngang (Người dẫn tạo phòng → Người chơi nhập mã trên điện thoại → Điểm cập nhật trực tiếp). Mỗi bước 1 biểu tượng + 1 câu.
  5. Hỏi đáp: 4–5 câu (Có cần cài app không? Bao nhiêu người chơi được? Cần đăng nhập không? Dùng trên máy chiếu thế nào?). Dùng <details>. Chỉ ghi điều đã kiểm chứng trong code; điều chưa chắc thì hỏi người dùng.
  6. Footer: giới thiệu ngắn dự án, liên kết các game, dòng "Game phát triển bởi fon, welcome bạn nhee."
- Màu: 1 nền sáng, 1 màu chữ đậm, 1 màu nhấn cho nút chính. Tương phản chữ ≥ 4.5:1. Font: 1 font tiêu đề + 1 font chữ thường, đều hỗ trợ tiếng Việt, tự host.
- Chuyển động: chỉ CSS nhẹ (thẻ nhấc 2–4px khi hover, ảnh hiện dần khi vào màn hình), tắt hết khi prefers-reduced-motion.
- Điện thoại (375px): một cột; ô mã phòng và nút chính nằm trong màn hình đầu tiên; vùng bấm ≥ 44px.
</design_rules>

<seo_rules>
- Nội dung landing (H1, mô tả, thẻ game, cách chơi, hỏi đáp, footer) phải có sẵn trong HTML trả về, không phụ thuộc JS. Chọn cách ít thay đổi nhất: prerender route "/" lúc build, hoặc viết sẵn HTML tĩnh trong index.html rồi React gắn vào. Nêu cách chọn và lý do trước khi làm.
- <title> và meta description riêng cho "/" (title ≤ 60 ký tự, description 120–155 ký tự, tiếng Việt). Canonical [SITE_URL]/. Open Graph + Twitter card với ảnh 1200×630 lấy từ ảnh game có sẵn.
- JSON-LD: WebSite + ItemList các game (VideoGame: name, description, url, image, inLanguage "vi").
- public/robots.txt (cho phép "/", chặn /duck-race/host/, /duck-race/play/, /duck-race/join/, /duck-race/preview/) và public/sitemap.xml (chỉ "/" và "/duck-race").
- Các route host/play/join/preview gửi X-Robots-Tag: noindex qua frontend/nginx/static.conf và proxy.conf.template, giữ nguyên các header cache đã có.
- Đúng 1 H1; tiêu đề phân cấp; ảnh có alt, width, height, loading="lazy" (trừ ảnh hero), định dạng webp ≤ 200KB.
- Mục tiêu đo bằng Lighthouse (mobile) trên bản build: SEO ≥ 95, Accessibility ≥ 95, Performance ≥ 90, LCP ≤ 2.5s, CLS ≤ 0.05.
</seo_rules>

<scope>
Được sửa: frontend/index.html, frontend/src/shared/GameHub.tsx, frontend/src/shared/game-hub.css (hoặc thay bằng file mới trong frontend/src/shared/landing/), frontend/public/robots.txt, frontend/public/sitemap.xml, frontend/public/og/*, frontend/nginx/static.conf, frontend/nginx/proxy.conf.template, frontend/vite.config.* (chỉ nếu chọn prerender).
Không được sửa: frontend/src/games/**, backend/**, shared/** ngoài frontend, design-preview/**, luồng vào phòng/tạo phòng của /duck-race.
Ô "Mã phòng" trên landing chỉ chuyển hướng tới /duck-race/join/:code; không gọi API mới.
</scope>

<process>
1. Kiểm tra: đọc GameHub.tsx, App.tsx, index.html, nginx; chạy bản hiện tại; ghi lại điểm Lighthouse ban đầu.
2. Canvas duyệt: làm 1 file HTML tĩnh (desktop 1280 + điện thoại 375), dùng ảnh thật trong frontend/public/assets. Đánh dấu "bản thiết kế tham khảo". DỪNG, chờ người dùng duyệt. Không viết code React trước khi có duyệt.
3. Ghi lần duyệt vào docs/landing/APPROVALS.md.
4. Giao Codex (codex-delegate) các phần cơ học: robots.txt, sitemap.xml, header nginx, thẻ meta/OG/JSON-LD, ảnh OG. Claude làm phần giao diện React/CSS theo canvas đã duyệt.
5. Review diff, chạy cổng kiểm tra, đo Lighthouse lại, chụp ảnh desktop + điện thoại.
</process>

<checks>
npm run build -w frontend
npm run lint -w frontend
node scripts/check-game-boundaries.cjs
curl bản build: HTML của "/" chứa H1, tên các game và câu hỏi đáp khi tắt JS.
Lighthouse mobile đạt các ngưỡng ở seo_rules.
</checks>

<stop_and_ask>
- Trước khi thêm bất kỳ dependency nào (kể cả plugin prerender).
- Khi không xác minh được một câu trong phần Hỏi đáp hoặc số liệu trên thẻ game.
- Khi [PROJECT_NAME] hoặc [SITE_URL] chưa được người dùng cho.
- Trước khi commit, push hoặc mở PR.
</stop_and_ask>

<report>
Sau mỗi bước: ✅ việc đã xong, file đã sửa, kết quả kiểm tra. Cuối cùng: điểm Lighthouse trước/sau, ảnh chụp 1280 và 375, câu hỏi còn mở.
</report>
```

🎯 Target: Claude Code (session hiện tại, giao phần cơ học cho Codex). 💡 Khóa bố cục 6 phần cố định, bỏ 3D và cuộn ghim, đặt SEO thành điều kiện đo được.

Skill dùng khi làm: `design-taste-frontend` (dựng landing), `no-ai-design-slop` + `ux-heuristics` (soát độ rối), `seo-audit` (SEO), `fixing-accessibility` (truy cập), `codex-delegate` (phần cơ học).
