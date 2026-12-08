# M4: Duck Race chạy bằng bộ câu của host (bảng luật, chờ duyệt)

> Cập nhật 2026-12-08: Đã bỏ Sức bầy, điểm góp, danh hiệu Đầu đàn và thưởng/phạt cuối chặng. Luật hiện tại chỉ dùng điểm cá nhân; 5 chặng tự chuyển sau mỗi 60 giây. Kéo bạn vẫn cho bạn 35–45, người nhận 25–40 điểm; Trả ơn vẫn +15 cho cả hai. Các điểm thưởng và vật phẩm khác giữ nguyên; Khiên chặn Nhờ đẩy. Phần bên dưới là đề xuất lịch sử, các mô tả thanh chung không còn áp dụng.

Ngày 2026-12-08. Trạng thái: **đề xuất, chưa code.** Mốc M4 trong `QUIZ-REDESIGN-PLAN.md`.

## 1. Mục tiêu

- Game dùng bộ câu host chọn khi mở phòng (M2 đã lưu sẵn bản chép trong phòng). Bỏ hẳn bộ câu HCM202.
- Mỗi dạng câu có thời gian, điểm và gợi ý riêng, để người đoán bừa không có lợi hơn người biết bài.
- Đổi tên các cơ chế đang gắn với chủ đề "đoàn kết" sang tên theo chủ đề đua vịt. **Cơ chế và con số giữ nguyên**, vì đã được cân bằng bằng mô phỏng ở bản v2 (`HCM-GAMEPLAY-RULES.md`, mục 6).
- Điểm, chấm câu, thanh chung, bão và xếp hạng vẫn do máy chủ quyết định.

## 2. Giữ nguyên

- Ván 5 phút, 5 chặng 60 giây, tối đa 50 người.
- Sau câu đúng: chờ 5 giây. Ngôi sao (×2 nếu đúng, trừ nếu sai), Khiên, Kho báu 2,5%.
- Ba lựa chọn sau câu đúng, thanh chung của lớp, gió xuôi và bão cuối chặng: **giữ cơ chế và mọi con số**, chỉ đổi tên (mục 6).

## 3. Mỗi dạng câu

| | Trắc nghiệm | Đúng/Sai | Chọn nhiều | Gõ đáp án |
|---|---|---|---|---|
| Thời gian trả lời | 10–18 s theo độ dài chữ (như hiện nay) | **7–14 s** | **12–21 s** | **12–22 s** |
| Cách tính thời gian | 8 s + 0,04 s × ký tự (câu + lựa chọn) | 6 s + 0,04 s × ký tự câu | 11 s + 0,04 s × ký tự | 10 s + 0,04 s × ký tự câu |
| Điểm khi đúng | 10–25 | **8–16** | **14–30** | **16–32** |
| Chờ khi sai | 10 s | **14 s** | 10 s | 10 s |
| Gợi ý | Loại 2 lựa chọn sai (câu 3 lựa chọn: loại 1) | Không loại được: thẻ Gợi ý được giữ lại cho câu kế tiếp không phải Đúng/Sai | Hé 1 đáp án đúng (đánh dấu sẵn, khóa lại) | Hiện chữ cái đầu và số chữ cái: `r _ _ _ _ _ _` |
| Cách trả lời trên điện thoại | Bấm 1 lựa chọn là gửi | 2 nút lớn Đúng / Sai, bấm là gửi | Tick các lựa chọn rồi bấm **Gửi** | Gõ rồi bấm **Gửi** (Enter cũng gửi) |
| Chấm | Đúng lựa chọn | Đúng giá trị | Phải chọn đủ và không thừa | Không phân biệt hoa thường, bỏ khoảng trắng thừa và dấu câu cuối; dấu tiếng Việt vẫn tính |

- Sau khi trả lời, người chơi thấy đáp án đúng và giải thích, như hiện nay. Câu gõ đáp án hiện cách viết đầu tiên trong danh sách được chấp nhận.
- Thời gian có giới hạn trên để ván 5 phút vẫn có đủ số câu.

### Vì sao chọn các con số này

Mô phỏng một người chơi suốt 5 phút trên một dạng câu (tổng điểm từ câu hỏi, chưa tính thanh chung). "Đoán bừa" là bấm ngay sau 1 giây.

| Dạng | Biết 70% | Biết 50% | Đoán bừa | Đoán bừa / Biết 70% |
|---|---|---|---|---|
| Trắc nghiệm (giữ nguyên) | 299 | 238 | 124 | 41% |
| Đúng/Sai, **luật hiện tại** | 385 | 337 | **261** | 68% |
| Đúng/Sai, **đề xuất** | 251 | 214 | 149 | 59% |
| Chọn nhiều, luật hiện tại | 243 | 178 | 34 | |
| Chọn nhiều, **đề xuất** | 306 | 224 | 43 | 14% |
| Gõ đáp án, luật hiện tại | 222 | 156 | 0 | |
| Gõ đáp án, **đề xuất** | 304 | 215 | 0 | 0% |

- Nếu giữ luật cũ, đoán bừa câu Đúng/Sai được nhiều điểm hơn người biết 70% câu trắc nghiệm. Vì vậy Đúng/Sai được ít điểm hơn và chờ lâu hơn khi sai.
- Chọn nhiều và gõ đáp án khó hơn, cần nhiều thời gian hơn, nên được nhiều điểm hơn. Như vậy người biết bài được ngang trắc nghiệm, không bị thiệt.
- Mô phỏng: `scripts/duck-m4-type-sim.py`. Khi code M4 sẽ chạy lại cùng mô phỏng thanh chung (`scripts/duck-hcm-balance-sim.py`) cho phòng 7 và 40 người.

## 4. Bộ câu trong một ván

- Mỗi người có thứ tự câu xáo riêng. **Hết bộ thì xáo lại và hỏi tiếp** (hiện nay hết câu là dừng). Câu cuối vòng trước không được là câu đầu vòng sau.
- Một ván thường hỏi khoảng 12–18 câu mỗi người. Bộ dưới 15 câu sẽ có câu lặp lại. Ở bước chọn bộ khi Host thì hiện: "Bộ có 8 câu, người chơi sẽ gặp lại câu cũ".
- Vẫn cần tối thiểu 5 câu để mở phòng.
- **Câu thử thách** (trước đây lấy từ 5 câu HCM riêng): lấy ngẫu nhiên 1 câu trong bộ của host, ưu tiên dạng Chọn nhiều hoặc Gõ đáp án nếu bộ có. Đúng được **40 điểm** và thẻ Gợi ý, như hiện nay.
- Phòng nào cũng phải có bộ câu. Mở phòng không chọn bộ sẽ bị từ chối.

## 5. Bỏ phần HCM202

- Xóa `backend/src/games/duck-race/experience/questions.ts` (35 câu HCM).
- Bỏ các ô chuyện kể về Bác trên màn host (`BacStory`, `bac-stories.ts`). M5 sẽ quyết định thay ô đó bằng gì.
- Viết lại hướng dẫn "Cách chơi" và mọi thông báo trong ván theo tên mới ở mục 6.
- Phòng đang lưu trong Redis đổi sang khóa mới, nên phòng cũ không mở lại được sau khi cập nhật. Phòng chỉ sống 2 giờ, nên nên cập nhật vào lúc không có lớp nào đang chơi.

## 6. Đổi tên cơ chế

Cơ chế giữ nguyên, chỉ đổi chữ. Bạn sửa thẳng cột "Tên mới" nếu muốn tên khác.

| Hiện tại | Tên mới đề xuất | Cơ chế (giữ nguyên) |
|---|---|---|
| Khối đoàn kết | **Sức bầy** | Thanh chung của cả lớp trong mỗi chặng |
| Tự lực | **Chạy riêng** | Bạn +30–50, có thể nhận Khiên hoặc Câu thử thách |
| Tương trợ | **Kéo bạn** | Chọn 1 trong 3 người ngay sau: họ và bạn cùng được điểm, Sức bầy +3 |
| Yêu cầu hỗ trợ | **Nhờ đẩy** | Ở nửa dưới bảng: lấy 4–6% điểm của 1 trong 3 người ngay trên |
| Đáp nghĩa | **Trả ơn** | Vừa được Kéo bạn, trả lời đúng câu kế: Sức bầy +2 |
| Bão chia rẽ | **Bão** | Thanh thiếu: trừ theo phần trăm điểm, người góp ít bị trừ nhiều |
| Gió xuôi | Gió xuôi | Thanh đủ: cộng điểm theo số lượt góp |
| Đoàn kết về đích | **Cả bầy về đích** | Thưởng chặng cuối khi thanh đủ |
| Bảo hộ | **Khiên** | Chặn 1 lần Nhờ đẩy hoặc 1 lần Bão |
| Thử thách kiến thức | **Câu thử thách** | Đúng +40 và thẻ Gợi ý |
| Ngôi sao hi vọng | **Ngôi sao** | Câu kế ×2 nếu đúng, trừ nếu sai |
| Kéo đoàn (danh hiệu) | **Đầu đàn** | Người góp vào thanh nhiều nhất |
| Kho báu | Kho báu | Giữ nguyên |

## 7. Thay đổi kỹ thuật (để bạn biết phạm vi, không cần duyệt từng dòng)

- **Engine:** đọc câu từ `room.quizSet`, thời gian/điểm/gợi ý theo bảng mục 3, xáo lại khi hết bộ, câu thử thách lấy từ bộ.
- **Gửi đáp án:** đổi từ một mã lựa chọn sang câu trả lời theo dạng (`optionId`, `value`, `optionIds`, `text`). Máy chủ chấm bằng hàm chấm của M1.
- **Ẩn đáp án:** người chơi chỉ nhận câu hỏi không kèm đáp án, kèm phần gợi ý của riêng mình. Đáp án đúng chỉ gửi về sau khi đã chấm, như hiện nay.
- **Màn người chơi:** 4 kiểu ô trả lời theo mục 3, giữ giao diện hiện tại (M5 mới làm lại hình).
- **Màn host:** thêm tên bộ câu ở sảnh chờ, bỏ ô chuyện về Bác.
- **Kiểm thử:** cập nhật các test đang dựa vào bộ HCM sang bộ câu mẫu; thêm test cho từng dạng, xáo lại, gợi ý, và test đáp án không lọt ra trước khi chấm.

Theo AGENTS.md, M4 đổi luật chơi nên cần bạn duyệt bảng này trước khi code. M4 không đổi hình vịt, chuyển động hay đường đua; phần đó thuộc M5 và cần canvas riêng.

## 8. Cần bạn chốt

1. Con số ở mục 3 (thời gian, điểm, chờ khi sai, gợi ý cho từng dạng).
2. Tên mới ở mục 6.
3. Hết bộ thì xáo lại và hỏi tiếp (thay vì dừng).
4. Bỏ ô chuyện về Bác ngay ở M4, để trống tới M5.
