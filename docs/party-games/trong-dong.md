# Trống Đồng (`trong-dong`) — luật chơi

Game nhịp điệu cho cả lớp. Màn hình chiếu là mặt trống đồng: ngôi sao giữa, các vòng hoa văn và đàn chim Lạc bay quanh. Loa của máy chiếu phát tiếng trống. Mỗi điện thoại có hai mặt gõ: **Tùng** (mặt trống) và **Cắc** (tang trống). Giữa các đoạn trống có một câu hỏi nhanh; trả lời đúng thì đoạn sau được ×1,5.

3–50 người, chơi cá nhân, khoảng 4 phút.

## Một ván

6 đoạn trống. Mỗi đoạn có hai lượt, mỗi lượt gồm 4 phách đếm vào rồi 8 phách trống (lưới móc đơn, 16 ô):

1. **Nghe nhịp** (không tính điểm). Trống phát mẫu nhịp và mọi người gõ theo thử. Server dùng các lần gõ thử để **lên dây** cho từng điện thoại: lấy độ lệch trung vị giữa lần gõ và phách gần nhất (±350 ms), giới hạn trong ±300 ms. Nhờ vậy loa Bluetooth trễ, mạng chậm hay đồng hồ máy lệch đều được bù.
2. **Gõ thật**. Mẫu nhịp lặp lại và được tính điểm.
3. **Chấm điểm** (2 giây chờ gói gõ đến rồi 5 giây kết quả): tay trống giỏi nhất đoạn và **Hồn trống**, tức tỉ lệ phách trúng của cả phòng.
4. **Câu hỏi nhanh** 12 giây, 4 phương án, rồi 4 giây đáp án. Không có câu hỏi sau đoạn 6.

| Đoạn | BPM | Mặt gõ | Kiểu nhịp |
|---|---|---|---|
| 1 | 84 | Tùng | phách đen |
| 2 | 96 | Tùng | thêm móc đơn |
| 3 | 100 | Tùng + Cắc | xen kẽ |
| 4 | 108 | Tùng + Cắc | móc đơn |
| 5 | 120 | Tùng + Cắc | nghịch phách |
| 6 | 132 | Tùng + Cắc | dồn dập |

Mỗi độ khó có 3 mẫu nhịp và mỗi ván chọn ngẫu nhiên một mẫu.

## Chấm điểm (server)

- Điện thoại gom các lần gõ `[thời điểm theo đồng hồ server, mặt gõ]` và gửi một gói ở cuối mỗi lượt (tối đa số phách + 8 lần gõ). Gói đến muộn hơn 2 giây sau lượt thì bị từ chối.
- Server trừ độ lệch lên dây, rồi ghép mỗi lần gõ với phách gần nhất chưa được ghép trong ±250 ms.
  - Đúng mặt và lệch ≤ 90 ms: **Chuẩn** 100 điểm.
  - Đúng mặt và lệch ≤ 180 ms: **Được** 60 điểm.
  - Sai mặt hoặc lệch nhiều hơn: trượt.
- Chuỗi trúng liên tiếp cộng thêm +10 cho mỗi phách liên tiếp, tối đa +50 mỗi phách. Một phách trượt làm đứt chuỗi.
- Gõ lạc (không ghép được với phách nào) trừ 20 điểm mỗi lần, tối đa 200 mỗi đoạn. Gõ bừa không có lợi.
- **Trống thần**: trả lời đúng câu hỏi được 100 + tối đa 50 điểm theo tốc độ, và **điểm phách đoạn sau ×1,5**.
- **Trống vang**: Hồn trống là độ chính xác của cả phòng (Chuẩn tính 1, Được tính ½). Đạt mục tiêu thì mọi người đã gửi gói được +50. Mục tiêu **thích ứng**: bắt đầu 55%, mỗi lần đạt thì +5%, trượt thì −5%, nằm trong 40–80%. Phòng giỏi bị đẩy lên cao, phòng yếu vẫn có cơ hội. Cả phòng vừa đua nhau vừa cần nhau. Thử với 49 bot: mục tiêu cố định 60% thì đạt 6/6 đoạn, cố định 70% thì đạt 0/6, nên phải chuyển sang mục tiêu thích ứng.
- Xếp hạng theo điểm, rồi số phách Chuẩn, rồi thứ tự vào phòng.

## Người vào muộn và tạm dừng

- Người vào muộn bắt đầu chơi từ lượt Nghe nhịp của đoạn kế tiếp.
- Tạm dừng thì huỷ lượt đang diễn ra. Khi chơi tiếp, lượt đó được phát lại từ phần đếm vào và các gói gõ cũ bị bỏ qua.

## Ghi chú

Thời điểm gõ do điện thoại tự báo. Server chỉ kiểm tra cửa sổ thời gian, thứ tự và số lượng, nên ai cố tình sửa code trình duyệt vẫn có thể gian lận. Mức này chấp nhận được với một trò chơi trong lớp. Điểm và thứ hạng vẫn do server tính.
