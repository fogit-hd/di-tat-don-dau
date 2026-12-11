# Phiên Chợ Tri Thức — luật chơi

Thể loại: đấu giá kín / quản lý vốn. 3–50 người. 6 phiên, khoảng 6 phút.

## Ý tưởng

Mỗi phiên chợ bày ra một "sạp" câu hỏi. Trước khi xem câu hỏi, người chơi chỉ biết chủ đề và độ khó của nó. Ai tự tin thì trả giá cao để mua sạp: trả lời đúng thì lãi lớn, sai thì mất tiền đã trả. Ai không mua sạp vẫn trả lời được để kiếm chút tiền lẻ. Hết 6 phiên, ai nhiều xu nhất là **Nhà buôn giỏi nhất chợ**.

## Vốn

- Mỗi người bắt đầu với **1000 xu**.
- Ví không bao giờ âm.
- Đầu mỗi phiên, ai có dưới 100 xu được **trợ cấp lên 100 xu**, để không ai bị loại hẳn.

## Mỗi phiên (~45 giây)

1. **Bày sạp (4 giây).** Host hiện chủ đề và độ khó của sạp:
   - câu dễ: **×1,5**;
   - câu khó: **×2,5**.
2. **Trả giá kín (15 giây).**
   - Mỗi người nhập giá từ 0 đến **tối đa 500 xu** (và không quá số xu đang có), làm tròn bội số 10.
   - Đổi giá được tới khi hết giờ.
   - Không ai thấy giá của người khác.
   - Trả giá 0 nghĩa là không mua.
   - Ai cũng đã trả giá thì chuyển sớm.
3. **Mở giá.** Sạp có **K = ⌈số người / 3⌉ chỗ** (ít nhất 1 chỗ).
   - Những người trả giá cao nhất (giá > 0) mua được chỗ.
   - Hai người cùng giá thì **người ít xu hơn** được ưu tiên; vẫn bằng nhau thì ai chốt giá trước.
   - Người mua trả ngay số xu đã đặt.
4. **Trả lời (15 giây).**
   - Mọi người đều trả lời cùng một câu trắc nghiệm, chọn một lần, không đổi.
   - Ai cũng đã trả lời thì chuyển sớm.
5. **Tất toán (8 giây).**
   - Người mua sạp, trả lời đúng: nhận lại **giá × hệ số**, làm tròn xuống bội số 10. Ví dụ trả 200 cho sạp ×2,5 thì nhận 500, tức lãi 300.
   - Người mua sạp, trả lời sai hoặc không trả lời: mất số xu đã trả.
   - Người không mua sạp, trả lời đúng: **+50 xu**.
   - Lộ đáp án, lời giải và bảng "Ai mua với giá bao nhiêu".

## Vì sao có trần giá

Bản đầu không có trần. Khi chạy 49 bot, người nhất có 29.480 xu, trung vị chỉ 1.230: người giàu trả giá cao hơn hẳn mọi người nên lần nào cũng mua được sạp, lãi lại cộng dồn. Từ phiên 3 trở đi không ai đuổi kịp. Trần 500 xu giới hạn lãi mỗi phiên ở mức +750. Thêm vào đó, hoà giá thì người nghèo hơn được mua trước, nên người đang dẫn không chiếm hết chỗ.

## Chiến thuật

- Câu khó ×2,5 chỉ đáng mua giá cao nếu bạn chắc trên 40%; câu dễ ×1,5 cần chắc trên 67%.
- Vì chỉ có K chỗ, trả giá quá thấp thì không mua được; trả quá cao thì rủi ro lớn.
- Chủ đề lộ trước giúp người nắm vững một mảng kiến thức tận dụng được lợi thế.

## Kết thúc

- Hết 6 phiên. Xếp hạng theo số xu.
- Hoà thì so lãi lớn nhất trong một phiên, rồi số câu đúng.
- Host: Bắt đầu (cần ít nhất 3 người), Tạm dừng / Tiếp tục, Kết thúc sớm.
- Người vào giữa ván được 1000 xu và chơi từ phiên sau.

## Màn host

- Bối cảnh: phiên chợ quê có mái lá, quầy gỗ, đèn lồng.
- Lúc bày sạp và trả giá:
  - giữa màn là tấm thẻ sạp to: tên chủ đề, nhãn độ khó, hệ số ×;
  - "Đã trả giá X/Y" và số chỗ K.
- Lúc mở giá: dãy người mua, theo thứ tự giá từ cao xuống, kèm giá đã trả; dòng "Giá thấp nhất mua được: N xu".
- Lúc trả lời: câu hỏi và 4 phương án.
- Lúc tất toán: người mua đúng (xanh, +lãi) và sai (đỏ, −giá), kèm dấu ✓/✗ và chữ, không chỉ dựa vào màu.
- Bên phải là bảng 8 nhà buôn giàu nhất.

## Màn người chơi

- Đầu màn: ví (số xu).
- Lúc trả giá:
  - thanh trượt kèm các nút nhanh 0 / 10% / 25% / 50% / Tất tay, ô số, nút "Chốt giá";
  - nhắc "Đúng: +X xu · Sai: −Y xu" theo giá đang chọn.
- Lúc mở giá: "Bạn đã mua sạp với N xu" hoặc "Không mua được, giá thấp nhất mua được là M".
- Lúc trả lời: 4 nút.
- Lúc tất toán: kết quả và số xu thay đổi.
