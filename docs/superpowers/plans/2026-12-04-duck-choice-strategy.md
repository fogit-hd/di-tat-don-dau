# Duck Race: điểm thấp, Đáp nghĩa và kho báu — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Do not delegate or create a branch; the owner works on main.

**Goal:** Giảm điểm câu thường, làm rõ lợi thế hợp tác, hạn chế yêu cầu liên tiếp và chuẩn bị bản xem cho hai luồng mới.

**Architecture:** Backend giữ toàn quyền tính điểm và kiểm tra hành động. DTO nằm trong shared rồi sinh bản sao độc lập cho mỗi deployment. Bản xem StrategyPreview chỉ dùng dữ liệu giả, không gửi hành động vào phòng thật.

**Tech Stack:** TypeScript, Vitest, React, Phaser 4.2.1; asset rương có sẵn.

## Phần đã được yêu cầu triển khai

- [x] Câu thường đúng nhận 10–25 điểm thay cho 50–150. Ngôi sao vẫn nhân đôi thưởng câu được phát.
- [x] Lưu người đã Tương trợ trong trạng thái riêng của người nhận. Câu kế đúng thưởng mỗi bên 15 điểm; sai/hết giờ xóa liên kết mà không thưởng. Tick/reload không trả thưởng lại. Nếu có nhiều người giúp qua ranh giới chặng, mỗi liên kết duy nhất được xử lý một lần.
- [x] Hai Yêu cầu hỗ trợ liên tiếp tính cả lượt bị khiên chặn. Chỉ Tự lực đã chốt hoặc Tương trợ đã chọn người thành công mới xóa chuỗi. Không xóa khi đổi màn, đổi chặng hay tải lại.
- [x] Kiểm thử thưởng, liên kết, tổng điểm chuyển, giới hạn và migration trạng thái cũ.

## Bản xem đã duyệt và tích hợp phòng thật

Đường dẫn local: `/duck-race/preview/strategy` (chỉ development).

- [x] Thử thách một câu khó. Đề xuất đúng nhận 40 điểm + một thẻ Gợi ý; sai/hết giờ không thưởng. Thẻ không cộng dồn, tự dùng ở câu thường kế để loại hai đáp án sai; không dùng trong Thử thách.
- [x] Ba rương cùng hình dáng, chỉ mở một. Rung nhẹ, dùng sáu frame đã đăng ký chung kích thước, mở tại chỗ, rồi hiện kết quả và chuyển động điểm.
- [x] Mô phỏng ba kết quả: hoán đổi 25%, nhân đôi điểm 25%, cộng 200 điểm 50%. Kịch bản có thể chọn để xem từng kết quả, không đại diện cho một đợt phát thưởng thật.
- [x] Duyệt canvas và phần thưởng Gợi ý trước khi tích hợp các trạng thái mới.
- [x] Sau duyệt: server quay 5% một lần cho mỗi câu thường đúng, không áp dụng câu Thử thách, không quay lại khi retry. Câu đúng vẫn nhận điểm thường và sau rương tiếp tục chọn cách.
- [x] Server chốt một rương bằng khóa lượt/cycle; không để client gửi phần thưởng hoặc xác suất. Nhân đôi dùng điểm tại lúc chốt. Hoán đổi chọn một người khác do người chơi tự chọn trong toàn bộ danh sách, có kèm điểm và thứ hạng, đổi điểm và tọa độ dựa trên điểm qua cùng đường cập nhật điểm; không đổi danh tính, trang sức hay tiến độ câu hỏi. Phòng một người: nếu quay ra hoán đổi thì nhận 200 điểm, phải ghi rõ trên giao diện.
- [x] Timer, pause, reconnect, snapshot và kết thúc trận xử lý đúng trạng thái mở rương/gợi ý; không nhận hai lần. Giữ tỉ lệ 25/25/50 ở luật; theo yêu cầu mới, không hiển thị dòng ghi chú tỉ lệ bên dưới ba rương.
- [x] Kiểm thử đầy đủ 100 ngưỡng quay hiếm, 100 ngưỡng phần thưởng, chuyển điểm hai chiều, không nhận lại, loại đáp án chỉ ở private snapshot và không tạo chuỗi rương từ câu Thử thách.

## Xác minh và phát hành

- [x] 107 kiểm thử experience qua, gồm HTTP và transport 50 người.
- [x] Kiểm tra TypeScript sau khi tạo bản xem.
- [x] Build frontend/backend, ranh giới game và hồi quy đều qua. Lint không có lỗi, còn cảnh báo hiện hữu.
- [x] Không commit, push hoặc deploy trong đợt này nếu chưa được chủ dự án yêu cầu.

## Điều chỉnh chủ dự án 2026-12-04

- Kho báu: 5% sau câu thường đúng. Không đổi tỉ lệ kết quả 25/25/50.
- Nhân đôi toàn bộ điểm tại lúc server chốt phần thưởng, không phải điểm của câu vừa trả lời.
- Hoán đổi chờ người chơi chọn đối tượng từ toàn bộ vịt khác; chỉ lúc chọn hợp lệ mới đổi cả điểm và vị trí. Không bị giới hạn nửa dưới BXH hay ba hạng lân cận.
- Host nhận sự kiện công khai ngay khi phát hiện kho báu, trước lúc mở. Bản xem có thông báo chữ lớn, khung SVG riêng, vào 380ms, giữ 4s, ra 240ms, không chặn thao tác, có chế độ giảm chuyển động.
- Khi tích hợp: sự kiện công khai có ID để không hiện lại khi reconnect; nhiều phát hiện đồng thời phải xếp hàng, không ghi đè mất sự kiện. Bản xem đã có hàng đợi chúc mừng.

## Điều chỉnh nút thả kho báu và nội dung kết quả

- Host có nút “Thả kho báu”; mỗi lần bấm trao một kho báu cho một người ngẫu nhiên trong phòng và phát thông báo chúc mừng. Bản xem mô phỏng chọn người và thông báo. Khi tích hợp, chỉ server được chọn người và ghi nhận rương, xác minh host/phòng đang đua, retry cùng request không phát hai lần; người chơi thường không được gọi lệnh host.
- Kết quả trong bảng rương sau hoán đổi chỉ hiển thị “Điểm của bạn: trước → sau”. Thông báo trên đường đua vẫn là câu ngắn “Đã hoán đổi điểm và vị trí với [tên nhóm]”. Không hiển thị biến động điểm của nhóm được chọn.
- Bỏ dòng ghi chú “Hoán đổi 25% · Nhân đôi điểm 25% · Nhận 200 điểm 50%” khỏi giao diện rương.

## Xác minh tích hợp phòng thật 2026-12-04

- API, engine, snapshot riêng và UI phòng thật đã nối đủ rương báu, nút thả rương, chọn đối tượng, thông báo host và Gợi ý.
- Bộ hồi quy render kiểm tra danh sách 49 đối tượng, biên nhận riêng, nút chỉ dành cho host. HTTP kiểm tra quyền, retry và trả thưởng.
- Build hai phía, lint, đồng bộ hợp đồng, ranh giới game, cấu hình Phaser và emblem qua. Lint còn cảnh báo hiện hữu; kiểm thử DB tích hợp bị bỏ qua theo cấu hình.
- Chưa kiểm tra trực quan bằng trình duyệt trong lượt này vì công cụ điều khiển trình duyệt không khả dụng. Chưa commit, push hoặc triển khai công khai.
