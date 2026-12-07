# Duck Race: bộ câu hỏi tự tạo và làm lại game

Bản kế hoạch, 2026-12-08. Chưa code phần nào trong file này.

## Chủ dự án đã chốt

- Bỏ hẳn chủ đề Tư tưởng Hồ Chí Minh (HCM202): bộ 35 câu, 5 chặng đặt tên theo bài, bảng tiêu đề, câu trích, truyện Bác, tên "Khối đoàn kết". Duck Race chỉ còn là game đua vịt trả lời câu hỏi, dùng được với mọi chủ đề.
- Làm lại nền, cân bằng lại luật, viết lại chữ, làm lại phần lớn giao diện để game có nét riêng.
- Mỗi phòng chạy bằng bộ câu của host. Không còn bộ câu mặc định.
- 4 dạng câu: trắc nghiệm một đáp án, đúng/sai, chọn nhiều đáp án, gõ câu trả lời.
- Bộ câu lưu theo tài khoản Google của host, dùng lại được, có thêm/sửa/xóa.
- Cách nhập: soạn từng câu trên web, nhập file Excel/CSV, và cho AI đọc file (pptx, pdf, docx, xlsx, txt) để soạn.
- Khung cấu hình AI: tick dạng câu được phép, số câu. AI phải trả đúng số câu, đúng dạng. Kết quả vào bộ câu để host sửa tiếp.
- Luồng trên landing: Host → chọn game → (mới) chọn hoặc tạo bộ câu → tạo phòng.

## Các mốc

| Mốc | Nội dung | Cần duyệt trước |
|---|---|---|
| M1 | Bảng `QuizSet` / `QuizQuestion` (Prisma), API CRUD theo tài khoản, chấm điểm 4 dạng câu trên máy chủ | Không có giao diện |
| M2 | Trang quản lý bộ câu + bước chọn bộ câu khi Host; nhập CSV/Excel | Canvas giao diện |
| M3 | AI soạn câu từ file: đọc file trên máy chủ, gọi model, trả bản nháp vào bộ câu | Chọn nhà cung cấp AI và chi phí |
| M4 | Engine đọc bộ câu của phòng; thời gian và Gợi ý theo dạng câu; cân bằng lại điểm | Bảng luật mới |
| M5 | Làm lại hình ảnh và chữ Duck Race, bỏ chủ đề HCM | Canvas theo `phaser/APPROVALS.md` |

Câu trả lời đúng chỉ nằm trên máy chủ, như hiện nay. Máy người chơi chỉ nhận đề.

## Còn phải chốt

1. **AI:** dùng Claude API (tính tiền theo lượng chữ). Đề xuất Claude Haiku 5.5 cho rẻ, Sonnet 5.5 nếu cần câu hỏi tốt hơn. Khóa API do chủ dự án tự đặt trong `.env` trên VPS.
2. **Thư viện mới:** đọc pptx/pdf/docx/xlsx cần thêm thư viện ở backend; nhập Excel trên web cần thêm thư viện đọc xlsx.
3. **Luật cũ gắn với chủ đề:** Khối đoàn kết, Tương trợ, Yêu cầu hỗ trợ, Đáp nghĩa, Kho báu, Thử thách. Giữ cơ chế và đổi tên, hay thiết kế lại trong bảng luật M4.
4. **Gợi ý theo dạng câu:** trắc nghiệm loại 2 đáp án sai; chọn nhiều hé 1 đáp án đúng; đúng/sai không có gợi ý; gõ câu hé chữ cái đầu.
5. **Giới hạn:** số câu tối đa một bộ, dung lượng file tải lên, số lần AI soạn mỗi ngày.
