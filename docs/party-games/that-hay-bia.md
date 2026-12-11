# Thật hay Bịa — luật chơi

Thể loại: bluff / lừa vui. 3–50 người. 6 vòng, khoảng 8–10 phút.

## Ý tưởng

Màn host hiện một câu hỏi nhưng che đáp án. Mỗi người bịa một đáp án nghe như thật. Sau đó cả phòng nhìn danh sách gồm đáp án thật lẫn các đáp án bịa và bỏ phiếu xem đâu là thật. Điểm đến từ hai cách: tìm ra sự thật, và lừa được người khác.

## Vòng lặp (mỗi vòng ~75 giây)

1. **Bịa (40 giây).** Câu hỏi hiện trên host và điện thoại. Mỗi người gõ một đáp án bịa (2–60 ký tự). Gửi xong vẫn sửa được tới khi hết giờ. Nếu tất cả đã gửi, vòng chuyển sớm.
2. **Chọn đáp án hiển thị.** Host hiện tối đa **6 lựa chọn**: đáp án thật + tối đa 5 đáp án bịa. Khi có nhiều hơn 5 đáp án bịa, server chọn ngẫu nhiên nhưng ưu tiên người chưa từng được hiện đáp án trong ván (ai cũng có lượt được "lên sóng"). Các đáp án trùng nhau (không phân biệt hoa thường, dấu cách) gộp làm một và chia điểm cho cả nhóm tác giả. Thứ tự hiển thị trộn ngẫu nhiên.
3. **Bỏ phiếu (20 giây).** Mỗi người chọn một lựa chọn mà mình nghĩ là thật. Không thấy và không chọn được đáp án của chính mình. Đổi phiếu được tới khi hết giờ. Ai cũng đã bầu thì chuyển sớm.
4. **Lộ kết quả (10 giây).** Lần lượt hiện ai bầu gì, tác giả từng đáp án bịa, và đáp án thật kèm lời giải thích.

## Điểm

- Bầu đúng đáp án thật: **+100**.
- Mỗi người bị đáp án bịa của bạn lừa: **+50** (đáp án gộp chung thì mỗi tác giả đều nhận +50 cho mỗi người bị lừa).
- Gõ trùng chính xác đáp án thật khi bịa: **+100** ("Bạn biết đáp án rồi!"); đáp án đó không được hiện như một đáp án bịa.
- Không gửi đáp án bịa thì vẫn được bầu; không bầu thì không có điểm bầu.

## Nội dung và an toàn

- Câu hỏi lấy từ ngân hàng chung, ưu tiên câu có đáp án đúng ngắn (≤ 60 ký tự); bỏ câu có chỗ trống mẫu `{{…}}` và phương án kiểu "Tất cả các phương án trên".
- Đáp án bịa bị chặn nếu chứa từ trong danh sách từ ngữ không phù hợp (lọc phía server, không phân biệt dấu).
- Trong lúc bỏ phiếu, host bấm **Ẩn** được một đáp án bịa không phù hợp; ai đã bầu nó được bầu lại, tác giả không được điểm cho đáp án đó.

## Trường hợp biên

- Cần ít nhất 3 người để bắt đầu.
- Nếu không ai gửi đáp án bịa, vòng đó chỉ có đáp án thật và 2 phương án sai lấy từ câu hỏi gốc (để vẫn có cái để bầu).
- Người vào giữa ván tham gia từ phần bịa của vòng kế tiếp.
- Host: Bắt đầu, Tạm dừng / Tiếp tục, Kết thúc sớm, Ẩn đáp án.

## Màn host

Bối cảnh: một sân khấu kể chuyện làng quê, có tấm màn đỏ và bảng gỗ. Lúc bịa: câu hỏi trên bảng, đồng hồ, số người đã gửi. Lúc bầu: 6 thẻ đáp án lớn đánh số A–F. Lúc lộ: thẻ nào bịa thì lật ra tên tác giả và "lừa được N người", thẻ thật sáng lên với dấu ấn "THẬT".

## Màn người chơi

Lúc bịa: ô nhập lớn, bộ đếm ký tự, nút Gửi/Sửa. Lúc bầu: danh sách thẻ để chạm chọn. Lúc lộ: bạn bầu đúng chưa, bạn lừa được ai, điểm vòng này.
