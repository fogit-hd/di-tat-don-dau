# Chiếm Đất — luật chơi

Thể loại: chiến thuật theo đội. 4–50 người. 8 vòng, khoảng 8 phút.

## Ý tưởng

Cả phòng chia thành các làng tranh nhau một vùng đồng bằng gồm các ô lục giác. Trả lời đúng thì làng có thêm cờ. Sau đó cả làng cùng chọn chỗ cắm cờ: mở rộng sang ô trống, giữ ô ở biên, hoặc cướp ô của làng bên. Hết ván, làng nào có đất giá trị nhất và liền mạch nhất thì thắng.

## Đội

- Từ 4 đến 7 người: 2 làng. Từ 8 người trở lên: 4 làng.
- Tên làng: **Lúa** (vàng), **Sen** (hồng), **Tre** (xanh lá), **Sông** (xanh dương). Mỗi làng có màu kèm hoa văn riêng, nên không chỉ phân biệt bằng màu.
- Server chia đội lúc bắt đầu theo thứ tự vào phòng, xoay vòng, nên các đội chênh nhau tối đa 1 người.
- Người vào muộn được xếp vào làng ít người nhất.

## Bản đồ

- Lục giác bán kính 3, tức 37 ô, toạ độ trục (q, r).
- Mỗi làng có một ô **Nhà** ở góc bản đồ. Ô Nhà không bị cướp.
- Với 2 làng, hai ô Nhà nằm đối diện nhau.
- Giá trị ô:
  - ruộng: 1 (phần lớn các ô);
  - **chợ**: 2 (6 ô ở vòng 2, đối xứng);
  - **đình làng**: 3 (ô trung tâm).
- Bố cục cố định và đối xứng để công bằng.

## Mỗi vòng (~40 giây)

1. **Hỏi (15 giây).**
   - Mọi người trả lời cùng một câu trắc nghiệm trên điện thoại.
   - Trả lời đúng thì người đó nhận **1 cờ** cho vòng này.
   - Ai đã trả lời thì không đổi được đáp án.
2. **Cắm cờ (15 giây).**
   - Ai có cờ thì chạm một ô để cắm; đổi ô được tới khi hết giờ.
   - Ô được cắm:
     - ô của làng mình nằm ở biên (gia cố);
     - ô trống kề đất làng mình;
     - ô của làng khác kề đất làng mình.
   - Điện thoại hiện số cờ cả làng đang dồn vào từng ô, để cả làng phối hợp.
3. **Phân xử (8 giây).** Tính sức mạnh từng ô = số cờ mỗi làng cắm vào ô đó.
   - **Ô trống:** làng có nhiều cờ nhất chiếm ô. Hoà thì ô vẫn trống.
   - **Ô có chủ:**
     - Phòng thủ = 1 + số cờ chủ ô cắm vào.
     - Làng tấn công mạnh nhất chiếm ô nếu số cờ của làng đó **lớn hơn** phòng thủ.
     - Nếu hai làng tấn công bằng nhau và đều vượt phòng thủ, ô vẫn thuộc chủ cũ.
   - Mọi thay đổi diễn ra cùng lúc, tính trên bản đồ của đầu vòng.
   - Ô mất kết nối với ô Nhà vẫn thuộc làng đó, nhưng không được tính thưởng vùng liền.

Cờ chỉ dùng trong vòng đó, không để dành.

## Cân bằng đội lệch người

Nếu các làng chênh nhau 1 người, làng ít người hơn được cộng **+1 cờ dự bị** mỗi vòng khi có ít nhất một người trả lời đúng. Cờ dự bị tự cắm vào ô mà làng đang dồn nhiều cờ nhất.

## Điểm

Khi kết thúc:
- **Điểm làng** = tổng giá trị các ô sở hữu + số ô của vùng liền lớn nhất chứa ô Nhà.
- Xếp hạng làng theo điểm làng. Hoà thì so số ô, rồi số câu đúng.
- **Cá nhân** (để vinh danh):
  - Mỗi câu đúng: 100 điểm.
  - Mỗi lần cờ của bạn góp phần chiếm hoặc giữ thành công một ô: +50 điểm.
  - Thành viên làng thắng: +200 điểm.
- Bục vinh danh hiện thứ hạng các làng và "Người cắm cờ giỏi nhất" (điểm cá nhân cao nhất).

## Kết thúc

- Hết 8 vòng.
- Hoặc sớm hơn nếu một làng sở hữu từ 60% số ô trở lên ở cuối một vòng.
- Host được bấm Kết thúc sớm.

## Host

- Bắt đầu: cần ít nhất 4 người.
- Tạm dừng / Tiếp tục, Kết thúc sớm.

## Màn host

- Bản đồ lục giác lớn ở giữa, ô có màu và hoa văn của làng; chợ và đình có biểu tượng.
- Lúc hỏi: câu hỏi ở trên, số người đã trả lời.
- Lúc cắm cờ: chỉ hiện "Đã cắm X/Y cờ". Màn host là màn chung nên không lộ làng nào dồn cờ vào đâu; mỗi làng chỉ xem kế hoạch của mình trên điện thoại.
- Lúc phân xử: hiện số cờ thật của từng làng trên từng ô (tính cả cờ dự bị).
- Lúc phân xử:
  - ô đổi chủ nháy lên;
  - mũi tên tấn công;
  - dòng tóm tắt, ví dụ "Sen cướp Chợ Đông từ Lúa".
- Bên phải là bảng điểm các làng.

## Màn người chơi

- Đầu màn hình có huy hiệu làng (màu + hoa văn + tên).
- Lúc hỏi: 4 nút đáp án.
- Lúc cắm cờ: bản đồ thu nhỏ, ô được cắm có viền sáng, kèm số cờ của làng trên từng ô.
- Kết quả vòng: bạn đúng hay sai, cờ của bạn đã giúp được gì.
