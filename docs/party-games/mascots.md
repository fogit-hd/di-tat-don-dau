# Linh vật dùng chung, thành tựu và xu

Mọi party game dùng chung một bộ linh vật và một hồ sơ người chơi, giống Blooket hoặc Kahoot. Người chơi chọn linh vật một lần khi vào phòng. Linh vật đó xuất hiện ở sảnh chờ, trên bảng xếp hạng, ở bục vinh danh và ở đầu màn điện thoại của mọi game.

## Nguyên tắc thiết kế nhân vật (skill character-design)

- **Ba lớp nhận diện.** Lớp 1 là bóng đen: mỗi loài một dáng riêng (sừng, tai, vây, mào, mai…) để nhận ra ở cỡ 20px. Lớp 2 là màu: 2–3 khối màu chính. Lớp 3 mới đến chi tiết.
- **Mỗi linh vật một điểm nhấn.** Ví dụ: khăn rằn, gươm, kính, trăng khuyết. Điểm nhấn được ghi bằng chữ trong danh mục (trường `mark`), nên màu sắc không bao giờ là tín hiệu duy nhất.
- **Phong cách chung.** Viền mực 3px màu #2b1d14, khối phẳng, đầu to, mắt và miệng dùng chung bộ biểu cảm: bình thường, vui khi đúng, buồn khi sai. Có thở, chớp mắt và điểm nhấn đung đưa; tất cả tắt khi `prefers-reduced-motion`.
- **Văn hoá.** Lấy cảm hứng Việt (trống đồng, tranh Đông Hồ, nón lá, khăn rằn, sự tích Hồ Gươm, Thỏ Ngọc), vẽ tôn trọng, không biếm hoạ con người. Không dùng biểu tượng chính trị hay quốc kỳ.

## Danh mục

Nguồn duy nhất là `shared/party-mascots.ts`. `node scripts/sync-party-contracts.cjs` chép file này sang `backend/src/shared/party/mascots.ts` và `frontend/src/shared/party/mascots/contract.ts`; thêm `--check` để kiểm tra hai bản chép còn khớp.

- **Loài.** 24 loài thường và 6 loài huyền thoại, mỗi loài có bóng đen riêng.
- **Phụ kiện.** Đội đầu, đeo mắt hoặc đeo cổ, gắn vào điểm neo của từng loài.
- **Bảng màu đặc biệt.** Đồng, Vàng, Ngọc, Đêm sao.
- **Miễn phí: 54 linh vật.** Gồm 24 loài gốc và 30 biến thể có phụ kiện. Ai cũng chọn được, không cần đăng nhập.
- **Bị khoá: 30 linh vật.** Mở bằng thành tựu (huyền thoại, vương miện, hào quang) hoặc mua bằng xu (bảng màu đặc biệt, phụ kiện hiếm).

## Xu và thành tựu (server tính, không tin điện thoại)

Chỉ người chơi đăng nhập Google (dùng chung phiên `/api/auth/google`) mới tích xu và mở khoá.

**Xu mỗi ván, cộng khi ván kết thúc:**
- 10 xu vì đã tham gia;
- thưởng hạng: 40 xu cho hạng 1, 25 cho hạng 2, 15 cho hạng 3, 5 nếu nằm trong nửa trên bảng;
- 2 xu mỗi câu đúng, tối đa 30.

Ván phải có ít nhất 3 người mới tính hạng, để chống tự tạo phòng một mình để cày.

**Chống cộng trùng.** Mỗi lần cộng xu ghi một dòng `PartyAward`, khoá duy nhất là (game, mã phòng, người chơi). Ván chơi lại hay server khởi động lại cũng không cộng hai lần.

**Giá:** Hiếm 300 xu, Quý 800 xu, Huyền thoại 2.000 xu (một số chỉ mở bằng thành tựu). Một ván thường cho 30–80 xu, nên khoảng 6 ván mở được một con Hiếm.

**Thành tựu.** Mỗi thành tựu mở một linh vật và thưởng thêm xu. Chỉ số được cộng dồn trong hồ sơ: số ván, số lần hạng 1, số lần vào top 3, chuỗi đúng dài nhất, tổng câu đúng, số game khác nhau đã chơi, tổng điểm.

**Chuỗi và điểm dùng chung thang điểm chung.** Câu đúng được 500 + tối đa 500 theo tốc độ. Chuỗi đúng cộng thêm 100 mỗi câu, tối đa +500. Mỗi game trả về một bảng kết quả chung khi kết thúc (hook `results`).

## Màn hình

- **Vào phòng.** Lưới linh vật: con miễn phí chọn ngay, con đã mở có dấu sở hữu, con bị khoá hiện ổ khoá kèm điều kiện mở.
- **Tủ linh vật `/party/linh-vat`.** Bộ sưu tập, số xu, thành tựu với thanh tiến độ, cửa hàng mua bằng xu, chọn linh vật mặc định.
- **Trong game.** Host lấy linh vật theo `roster.players[].avatar`, điện thoại lấy từ `me.avatar`. Linh vật đổi biểu cảm theo kết quả từng câu.
