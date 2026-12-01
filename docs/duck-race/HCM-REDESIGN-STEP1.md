# Duck Race — Đổi chủ đề sang "Tư tưởng Hồ Chí Minh về đại đoàn kết dân tộc"

Bước 1: Audit và kế hoạch. Chưa có code gameplay nào bị thay đổi. Mọi canvas ở Bước 2–3 là
bản thiết kế tham khảo, không phải ảnh chụp game Phaser đang chạy (theo AGENTS.md).

Nguồn chủ đề: Chương V, mục I.1 "Vai trò của đại đoàn kết toàn dân tộc" và I.2 "Lực lượng của
khối đại đoàn kết toàn dân tộc", Giáo trình Tư tưởng Hồ Chí Minh (NXB CTQG Sự thật, 2021), tr. 169–174.

## 0. Đã làm trước Bước 1: tạm dừng "Đi Tắt Đón Đầu"

| Nơi | Thay đổi |
| --- | --- |
| `backend/src/server.ts` | Không tạo/khởi động game nhà máy (không DB keep-alive, không vòng lặp, không socket `/socket.io`) trừ khi `FACTORY_GAME_ENABLED=true`. Mọi request đi vào Duck, Duck vẫn mount `/api/auth`, nên đăng nhập Google không đổi. |
| `frontend/src/App.tsx` | `/di-tat-don-dau`, `/wiki`, `/host/:code`, `/play/:code`, `/join/:code` chuyển về `/`. Code game nhà máy không còn trong bundle. |
| `frontend/src/shared/GameHub.tsx` | Thẻ game vẫn hiển thị, ở trạng thái "Đang dừng", không bấm được. |

Còn lại: khoảng 230 MB ảnh của game nhà máy trong `frontend/public/assets` (`ui` 164 MB,
`investments` 31 MB, `industries` 23 MB, `landing` 12 MB) vẫn được copy vào `dist` mỗi lần deploy.
Đây mới là phần nặng nhất khi deploy; cần quyết định có loại chúng khỏi build không.

## 1. Audit: giữ nguyên và được sửa

### Logic: giữ nguyên tuyệt đối

| File | Vai trò |
| --- | --- |
| `backend/src/games/duck-race/experience/engine.ts`, `events.ts` | Luật ván, điểm, rương, swap, xếp hạng (server-authoritative) |
| `backend/src/games/duck-race/{engine,motor,track,wind,terrain-shapes,score-motion}.ts` | Mô phỏng, va chạm, gió, địa hình |
| `shared/experience-contracts.ts` | `EXPERIENCE_RULES`: 8 phút, 7 nhóm, câu hỏi 10 s, 4 chặng × 2 phút |
| `shared/duck-*.ts` | Hợp đồng dữ liệu chung client/server |
| `frontend/src/games/duck-race/experience/{api,useExperienceRoom}.ts`, `phaser/bridge/*` | Luồng gửi/nhận server, input |
| Hitbox, tốc độ, cooldown, `pose-bounds.json`, anchor của sprite `duckee` | Không đụng |

### Nội dung: đổi chữ, giữ cấu trúc

| File | Việc |
| --- | --- |
| `backend/src/games/duck-race/experience/questions.ts` | Thay 45 câu (40 chính + 5 thưởng). Giữ nguyên `id` (`duck-course-01..45`), 4 đáp án `a–d`, đáp án đúng chỉ nằm ở server. |

### Trình bày: được sửa

| File | Việc |
| --- | --- |
| `frontend/src/games/duck-race/experience/DuckExperience.tsx` (`Entry`) + `experience.css` | Landing/lobby |
| `RacePanel.tsx`, `EventNotices.tsx`, `results/*`, `ui.tsx` | HUD trong trận |
| `createExperienceGame.ts`, `panorama.ts`, `RaceEffects.ts`, `PaintedFX.ts` | Nền 4 chặng, hiệu ứng môi trường |
| `public/assets/duck-race/experience-v6/eras/era-1..4.webp`, `hero-title.webp`, `eras-v3/hourglass.webp` | Ảnh nền và chữ tiêu đề theo chủ đề cũ |
| `frontend/src/shared/GameHub.tsx` | Mô tả thẻ Duck Race ("10 phút" đang sai, thực tế 8 phút) |

## 2. Điểm cần anh/chị quyết định trước Bước 2

1. **Three.js hay Phaser.** Brief viết theo Three.js (`InstancedMesh`, Bloom). Duck Race đã chạy
   trên Phaser 4.2.1 và AGENTS.md ghim Phaser. Thêm Three.js sẽ tạo WebGL context thứ hai và tải
   thêm khoảng 600 KB. Đề xuất: làm cùng mục tiêu bằng Phaser 4 (filter shader tùy biến cho mây/sương/cỏ,
   `ParticleEmitter` cho hạt bụi sáng, filter `Glow`/`Bloom` có sẵn của v4). Skill dùng: `.agents/skills/filters-and-postfx`,
   `particles`, `v4-new-features`.
2. **Thời lượng.** Brief nói "5 phút/ván"; luật hiện tại là 8 phút. Đổi thời lượng là đổi gameplay, nên
   đề xuất giữ 8 phút và chỉ sửa chữ hiển thị.
3. **"Chơi ngay / Quick Match".** Hiện không có matchmaking: chủ phòng tạo phòng, nhóm vào bằng mã/QR.
   Thêm ghép trận tự động là thay đổi server. Đề xuất: "Tạo phòng" (chủ phòng, 1 click sau đăng nhập) và
   "Vào phòng" (ô mã 7 ký tự + quét QR) là hai nút chính, không thêm Quick Match.
4. **Ảnh nền 4 chặng.** Cần 4 bức tranh nền mới. Brief cấm ảnh/sprite sheet AI cho *hiệu ứng động*;
   tranh nền tĩnh vẽ lớp, chuyển động do shader tạo, có chấp nhận không? Hay giữ tranh cũ và chỉ
   phủ lớp màu/biểu tượng mới?
5. **Bộ câu hỏi.** Viết 45 câu từ kiến thức chung về giáo trình, hay anh/chị gửi trang 169–174 / đề cương
   bài giảng để bám đúng câu chữ của giảng viên?

## 3. Đề xuất layout

### 3.1 Landing / lobby

```
┌──────────────────────────────────────────────────────────────┐
│  LIVE CANVAS (Phaser, landing mode): con đường làng, vịt đứng   │
│  chờ, mây/sương shader trôi, hạt sáng bay chậm                  │
│                                                                │
│   ĐẠI ĐOÀN KẾT — ĐUA VỊT                       ┌─────────────┐ │
│   "Đoàn kết, đoàn kết, đại đoàn kết.            │ [ TẠO PHÒNG ]│ │
│    Thành công, thành công, đại thành công."    │  ── hoặc ── │ │
│   8 phút · 7 nhóm · 4 chặng                    │ Mã [_______] │ │
│                                                │ [ VÀO PHÒNG ]│ │
│                                                └─────────────┘ │
│                                         ⏸ tạm dừng cảnh nền     │
└──────────────────────────────────────────────────────────────┘
```

- Nút chính có độ nảy (scale 0.97 → 1.02, spring ngắn khoảng 180 ms), hover nâng 3 px; tôn trọng
  `prefers-reduced-motion`.
- Khi bấm vào phòng: camera Phaser tween từ cảnh rộng vào vạch xuất phát (khoảng 600 ms) rồi mới hiện panel
  đặt tên nhóm, tránh chuyển trang giật.
- Mobile: panel nằm dưới, canvas thu gọn còn khoảng 45 vh.

### 3.2 HUD trong trận (giữ dữ liệu, đổi khung)

```
┌ Chặng 2/4: LỰC LƯỢNG ─────────── 05:12 ──────── Hạng 3/7 · 1.240đ ┐
│                                                                  │
│                         ĐƯỜNG ĐUA                                │
│                                                                  │
├──────────────────────────────────────────────────────────────────┤
│ Câu hỏi (10 s)  [A] [B] [C] [D]            │ Bảng xếp hạng gọn  │
└──────────────────────────────────────────────────────────────────┘
```

- Thanh trên: tên chặng theo chủ đề, đồng hồ, hạng và điểm (lấy từ snapshot server, không tính ở client).
- Hộp câu hỏi đáy màn hình, vòng đếm ngược 10 s.
- Thông báo sự kiện/rương giữ vị trí cũ, đổi khung và lời văn.

### 3.3 Bốn chặng (thay "4 thời đại")

| Chặng | Nội dung giáo trình | Cảnh nền | Hiệu ứng procedural |
| --- | --- | --- | --- |
| 1. Vai trò: vấn đề chiến lược | Đoàn kết quyết định thành công của cách mạng | Làng quê, lũy tre, bình minh | Mây trôi, cỏ lay theo gió, sương sớm |
| 2. Mục tiêu, nhiệm vụ hàng đầu | Đoàn kết là mục tiêu, nhiệm vụ của Đảng và dân tộc | Đình làng, sân hội họp | Đom đóm/bụi sáng, cờ bay |
| 3. Lực lượng: toàn dân | Mọi giai cấp, dân tộc, tôn giáo, kiều bào | Núi rừng, ruộng bậc thang, sông nước | Nước gợn sóng, sương thung lũng |
| 4. Nền tảng: công – nông – trí | Liên minh công nhân, nông dân, trí thức | Công trường, nhà máy, ánh hoàng hôn | Tàn lửa ấm, ánh sáng hội tụ |

Bảng màu: giữ token hiện có (giấy kem `#fff0d0`, xanh rêu `#204232`, hổ phách, teal).

## 4. Hiệu năng VFX (Bước 3)

- Một filter shader toàn cảnh cho mây/sương (noise + UV scroll): 1 pass.
- Một `ParticleEmitter` cho hạt không khí, khoảng 80 hạt, 1 draw call, giảm còn 30 trên máy yếu.
- Fog/vignette và glow nhẹ: gộp vào cùng pass cuối, không thêm render target thứ ba.
- Tắt toàn bộ khi `prefers-reduced-motion` hoặc khi bấm "tạm dừng cảnh nền".

## 5. Cổng duyệt

Mỗi bước tạo canvas trong `design-preview/duck-race-hcm-*/` và chờ duyệt trước khi code, theo
`docs/duck-race/phaser/APPROVALS.md`.
