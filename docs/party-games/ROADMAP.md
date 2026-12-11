# Party games: lộ trình mở rộng

Mục tiêu: biến dự án từ 2 trò chơi thành một sân chơi nhiều thể loại. Tất cả dùng chung một kiểu chơi tại lớp/sự kiện:
host mở phòng trên màn hình lớn (đăng nhập Google như hiện tại), người chơi quét QR bằng điện thoại, 2–50 người, 5–12 phút một ván.

## Nguyên tắc chung

- Mỗi game sở hữu thư mục riêng `frontend/src/games/<slug>` và `backend/src/games/<slug>`. Không game nào import game khác.
- Phần dùng chung (phòng, mã phòng, QR, tham gia, kết nối realtime, đăng nhập host) nằm ở `shared/party`.
- Server quyết định điểm, đúng/sai, loại, xếp hạng. Màn hình chỉ hiển thị.
- Nội dung câu hỏi lấy từ ngân hàng chung `backend/src/shared/questions` (QUESTIONS) để game nào cũng mang tính học tập.
- Người bị loại vẫn có việc để làm. Không ai ngồi chờ không.
- Giao diện tiếng Việt, điện thoại trước (375px), host 1280–1920px.
- Hình vẽ: SVG/CSS tự vẽ trong code, không dùng ảnh của game khác, không dùng nhân vật có thật.

## Định nghĩa "xong" cho mỗi game

1. Luật chơi viết trong `docs/party-games/<slug>.md` (vòng lặp chính, điểm, kết thúc, trường hợp biên).
2. Engine thuần (không I/O) có unit test cho từng luật và trường hợp biên.
3. Màn host + màn người chơi + hình vẽ + chuyển động.
4. Bot tự chơi (script) chạy đủ 1 ván 49 người không lỗi.
5. Test trên trình duyệt: host tạo phòng, người chơi tham gia, chơi hết ván, màn kết quả. Xem ở 375px và 1366px.
6. Thẻ game trên trang chọn trò chơi. Các gate (build, test, lint, boundaries) đều đạt.

Chỉ làm một game tại một thời điểm; xong hết 6 bước mới sang game sau.

## Danh sách game (thứ tự làm)

| # | Game | Thể loại | Ý tưởng chính |
|---|------|----------|---------------|
| 1 | **Đảo Đúng Sai** (`dao-dung-sai`) | Sinh tồn / loại trực tiếp | Mỗi vòng một nhận định, chọn Đúng hay Sai. Sai thì rơi xuống biển; ngoài biển trả lời đúng 2 câu liên tiếp được vớt lên một lần. |
| 2 | **Thật hay Bịa** (`that-hay-bia`) | Lừa đảo vui / bluff | Câu hỏi bị che đáp án. Mỗi người bịa một đáp án nghe như thật; cả phòng bỏ phiếu tìm đáp án thật. Điểm khi tìm đúng và khi lừa được người khác. |
| 3 | **Chiếm Đất** (`chiem-dat`) | Chiến thuật theo đội | Bản đồ lục giác, 4 đội. Trả lời đúng nhận cờ; đội bỏ phiếu cắm cờ; vùng liền nhau được thưởng, có thể cướp ô yếu của đội khác. |
| 4 | **Phiên Chợ Tri Thức** (`phien-cho`) | Đấu giá / kinh tế | Mỗi vòng đấu giá một thẻ chủ đề. Người thắng giá phải trả lời: đúng nhân điểm, sai mất tiền cược. |
| 5 | **Mật Thư** (`mat-thu`) | Giải đố hợp tác | Đội 3–5 người, mỗi điện thoại giữ một mảnh manh mối; phải nói chuyện với nhau để giải chuỗi mật mã trước giờ. |
| 6 | **Trống Đồng** (`trong-dong`) | Nhịp điệu / phản xạ | Gõ theo nhịp trên điện thoại; cả phòng đồng bộ để đánh thức trống đồng; xen câu hỏi nhanh giữa các khúc. |

## Khung kỹ thuật dùng chung (làm cùng game 1)

- Backend `backend/src/shared/party/`: interface `PartyGame` (tạo trạng thái, tham gia, hành động, tick, view cho host, view cho từng người) và `createPartyServer(http, game)` lo HTTP, mã phòng, token, khóa tuần tự theo phòng, giới hạn tốc độ, socket.io riêng của game, phát trạng thái khi thay đổi.
- Frontend `frontend/src/shared/party/`: kết nối socket, lưu token người chơi để vào lại, sảnh host có QR và danh sách người chơi, màn nhập tên.
- `backend/src/server.ts` ghép các game vào một cổng như hiện tại.
- Script bot chung `scripts/party-bots.mjs <link> --count 49` cho mọi game có khai báo chiến lược bot.
