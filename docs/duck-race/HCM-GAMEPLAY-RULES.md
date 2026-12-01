# Duck Race — Luật chơi "Đoàn kết về đích" (bản đề xuất v2, chờ duyệt)

Trạng thái: **đề xuất, chưa code**. Theo AGENTS.md, cần duyệt luật này và bản canvas (trạng thái HUD,
chuyển động) trước khi sửa engine.

Phương pháp: dựng lại flow hiện tại từ `backend/src/games/duck-race/experience/engine.ts` và
`events.ts`, thiết kế theo skill `game-design-core` (vòng lặp 30 giây, lựa chọn có ý nghĩa,
rủi ro – phần thưởng, vòng phản hồi), rồi soát số bằng skill `balance-check` (mục 6).

**Thay đổi so với v1 (theo góp ý ngày 2026-11-30):**

- v1 có lỗ hổng: bão trừ mọi người như nhau, nên thứ hạng không đổi. Ai cũng chọn Tự lực mà không bị thiệt gì.
- v2 cho thanh có **4 cách lấp**.
- Bão **trừ theo phần trăm điểm** và **tùy vào phần góp của từng người**.
- Gió xuôi **chỉ dành cho người có góp**.
- Mỗi phòng tối đa **50 người**, mỗi học sinh một máy.

## 1. Một câu

> **Mỗi người đua bằng kiến thức của mình, nhưng ai không góp sức giữ khối đoàn kết sẽ bị bão chia rẽ quật ngã.**

Ba thứ người chơi nhớ được:

1. **Trả lời đúng để tiến lên** (giữ nguyên lõi hiện tại).
2. **Sau mỗi câu đúng, chọn một trong ba cách: Tự lực, Tương trợ, Yêu cầu hỗ trợ.**
3. **Mỗi chặng phải góp sức vào Khối đoàn kết.** Không góp thì bão trừ nặng, và không được gió xuôi.

## 2. Flow hiện tại (đọc từ code)

```
[Sẵn sàng] → bấm "Trả lời" → [Câu hỏi 10 s, thưởng 50–150]
   ├─ đúng → +điểm (Ngôi sao ×2) → [Chọn 1/3 rương] → mở 1,85 s → [Chờ 5 s] → câu kế
   └─ sai  → (Ngôi sao: −điểm) → [Chờ 10 s] → câu kế
Mỗi 30 s: mọi người cùng nhận "tiếp sức" (cùng một số điểm 2–100).
Hết 5 phút: xếp hạng theo điểm. Vị trí vịt = điểm × 3,2 px.
```

Ba rương hiện có 125 sự kiện. Người chơi chỉ chọn mức may rủi, còn kết quả do bốc thăm.

## 3. Ai là "đoàn"?

- **Không chia đội.** Mỗi học sinh vào phòng bằng máy của mình và là một con vịt. Mỗi phòng tối đa **50 người**.
- **"Đoàn" là cả lớp trong phòng.**
- Với 50 người, mỗi người chỉ tương tác với **3 người xếp ngay trên và 3 người xếp ngay dưới mình**. Như vậy bấm chọn nhanh, người hạng 1 không bị cả lớp nhắm vào, và ai cũng có đối thủ sát nút.

## 4. Luật

### 4.1 Vòng 30 giây (giữ nguyên)

Câu hỏi 10 giây, đúng được 50–150 điểm, sai thì chờ 10 giây, Ngôi sao ×2 dùng một lần.

### 4.2 Sau câu đúng: chọn một trong ba

| Lựa chọn | Hiệu ứng | Có tính là góp sức? |
|---|---|---|
| **Tự lực** | Bạn **+30–50**. Có 1/10 cơ hội nhận *Bảo hộ*, 1/10 cơ hội nhận *Thử thách kiến thức* | Không. Nhưng giải đúng Thử thách thì có (xem 4.3) |
| **Tương trợ** | Chọn 1 trong **3 người xếp ngay dưới bạn**: họ **+25–40**, bạn **+35–45**, Khối **+3** | **Có** |
| **Yêu cầu hỗ trợ** | **Chỉ mở khi bạn ở nửa dưới bảng.** Chọn 1 trong **3 người xếp ngay trên bạn**: chuyển **4–6% điểm của họ** (tối thiểu 20, tối đa 50) sang bạn. Nếu họ có Bảo hộ thì yêu cầu bị chặn | Không |

Giới hạn trong mỗi chặng:

- Mỗi người **nhận tối đa 1 lần Tương trợ** và **bị Yêu cầu tối đa 2 lần**.
- Tương trợ chỉ cho người xếp **sau** mình, Yêu cầu chỉ tới người xếp **trên** mình.

### 4.3 Khối đoàn kết: bốn cách lấp thanh

Mỗi chặng có một thanh **Khối đoàn kết**. **Mục tiêu = 4,5 × số người chơi, làm tròn lên.**
Ví dụ: 7 người cần 32, 20 người cần 90, **40 người cần 180**, 50 người cần 225.

**Hai ngưỡng khác nhau, đừng nhầm:**

| Ngưỡng | Của ai | Dùng để làm gì |
|---|---|---|
| **Thanh đầy** (40 người: 180 điểm thanh) | Cả lớp | Đủ thì **không ai bị bão** và có gió xuôi |
| **2 lượt góp** | Từng người | Chỉ có tác dụng khi thanh **thiếu**: người đã góp 2 lượt không bị bão |

Ví dụ phòng 40 người: mỗi lượt góp đáng 2–3 điểm thanh. Nếu mỗi người góp khoảng 2 lượt thì thanh đạt khoảng 200, vượt 180 và đầy.
Trong mô phỏng, lớp 40 người đúng 70% chơi xen kẽ thì thanh đầy ở hầu hết các chặng.

| Cách góp | Thanh | Ý nghĩa với chủ đề |
|---|---|---|
| **Tương trợ** một người xếp sau | **+3** | Giúp nhau cùng tiến |
| **Chuỗi đúng**: mỗi 3 câu đúng liên tiếp | **+2** | Học bài tốt cũng là góp sức cho tập thể |
| **Giải đúng Thử thách kiến thức** (nhận từ Tự lực) | **+3** | Tự lực nhưng vẫn góp |
| **Đáp nghĩa**: vừa được Tương trợ, rồi trả lời đúng câu kế | **+2** | Được giúp thì góp lại |

Mỗi lần góp được tính là **một lượt góp** của người đó trong chặng. HUD hiện số lượt góp của bạn: "Bạn đã góp 1/2".

### 4.4 Hết chặng (mỗi 60 giây)

| Lượt góp của bạn trong chặng | 0 | 1 | 2 | 3 trở lên |
|---|---|---|---|---|
| **Thanh đủ: Gió xuôi** | 0 | **+40** | **+70** | **+80** |
| **Chặng 5 đủ: Đoàn kết về đích** | 0 | **+60** | **+100** | **+110** |
| **Thanh thiếu: Bão chia rẽ** | Mất **đủ** mức bão | Mất **nửa** mức bão | Không mất gì | Không mất gì |

- **Chia gió xuôi theo bậc:** góp nhiều được nhiều hơn, nhưng mỗi bậc thêm ít dần. Lượt thứ 3 chỉ thêm 10 điểm, để không ai "spam góp" thay vì học. Từ lượt thứ 4 không thêm gì.
- **Mức bão = 40% điểm đang có × phần trăm thanh còn thiếu.**
  - Ví dụ: thanh đạt 16/32 (thiếu 50%), bạn có 1.000 điểm và chưa góp → **−200**. Nếu bạn góp 1 lượt → −100.
  - Bảo hộ chặn được một lần bão.
- **Bão không có yếu tố ngẫu nhiên.** Mức trừ tính đúng theo công thức, nên người chơi luôn biết trước rủi ro và tự quyết có góp hay không. Phần ngẫu nhiên chỉ nằm ở các khoảng điểm thưởng (câu hỏi 50–150, Tự lực 30–50, Tương trợ 25–40 / 35–45, Yêu cầu 4–6%) và ở việc Tự lực có ra Bảo hộ hay Thử thách hay không.
- Cơ chế này **thay cho "tiếp sức 30 giây"** hiện tại.

### 4.5 Thắng thua

- Hết 5 phút, **ai nhiều điểm nhất thắng**. Giữ nguyên màn trao giải top 3 đã duyệt.
- Màn kết thêm một dòng: *"Cả lớp giữ vững khối đoàn kết 4/5 chặng"*.
- Danh hiệu **Kéo đoàn**: người có nhiều lượt góp nhất.

## 5. Vì sao bản này không còn spam Tự lực được

- **Bão trừ theo phần trăm điểm** và **chỉ trừ người không góp**, nên thứ hạng thay đổi thật. Nếu cả lớp chỉ bấm Tự lực, gần như chặng nào cũng bão, và cả lớp mất khoảng **30% tổng điểm**.
- **Ăn theo bị thiệt:** khi người khác lấp đầy thanh, người không góp được 0 điểm gió xuôi, còn người góp được tới +80 mỗi chặng. Người chỉ Tự lực giữa 6 người góp chỉ thắng **11,4%**, dưới mức công bằng 14,3%.
- **Phá vỡ thế "ai cũng Tự lực":** trong một phòng mà 6 người chỉ Tự lực, người duy nhất chịu góp thắng **30,3%**, hơn gấp đôi mức công bằng.
- **Không có lối chơi áp đảo:**
  - Tương trợ liên tục: bạn tặng điểm cho đối thủ.
  - Tự lực liên tục: bạn bỏ lỡ gió xuôi và hứng bão.
  - Cách tốt nhất là xen kẽ, góp đủ 2 lượt mỗi chặng rồi chơi cho mình.
- **Học tốt cũng là góp sức** nhờ chuỗi đúng và Thử thách, nên người giỏi không bị ép phải tặng điểm.

## 6. Soát cân bằng (balance-check, làm bằng tay)

- Mô phỏng Monte Carlo theo đúng nhịp của engine: câu hỏi 10 s, chọn 3,6 s, chờ 5 s, sai chờ 10 s, thưởng 50–150, Ngôi sao ×2.
- Script: `scripts/duck-hcm-balance-sim.py`. Mặc định chạy bộ số v2; đổi số bằng biến môi trường `RULES` (JSON).
- Cách đọc tỉ lệ thắng: tính cho mỗi người chơi, so với mức công bằng 1/số người.

**Tình trạng: CONCERNS** (không có chiến thuật áp đảo; còn điểm cần chơi thử, ghi ở cuối mục).

### Các lượt chỉnh v2

| Lượt | Thay đổi | Người chỉ Tự lực giữa 6 người góp | Người duy nhất góp giữa 6 người chỉ Tự lực |
|---|---|---|---|
| 1 | Mục tiêu 3×N, bão 30%, gió 40 (không góp 10) | **15,8%** ⚠ ăn theo có lời | 14,8% ⚠ góp không có lời |
| 2 | Mục tiêu 4,5×N, không góp thì gió 0, Tương trợ bản thân 35–45 | 15,3% | 25,9% |
| 3 | Bão 40%, gió **70**, về đích **100** cho mọi người có góp | 15,0% (vẫn ngang mức công bằng) | 30,4% |
| 4 | Thử chia gió theo bậc 0/40/70/90: bậc 3 lượt quá mạnh ở phòng 40 người (3,8% so với 2,5%) | 9,9% | 30,2% |
| **5 (chọn)** | Gió theo bậc **0/40/70/80**, về đích **0/60/100/110** | **11,4%** (dưới mức công bằng 14,3%) | **30,3%** |

### Kết quả bản chọn

7 người cùng trình độ 70%, mỗi người một kiểu chơi:

| Kiểu chơi | Thắng / người (công bằng 14,3%) |
|---|---|
| Góp đủ 2 lượt rồi chơi cho mình | 17,9% |
| Góp 3 lượt rồi chơi cho mình | 15,4% |
| Chỉ Tương trợ | 14,9% |
| Chọn ngẫu nhiên | 14,6% |
| Góp 1 lượt mỗi chặng | 12,9% |
| Chỉ Tự lực | 12,3% |
| Chỉ Yêu cầu hỗ trợ | 11,8% |

- Không kiểu nào vượt quá 1,3 lần mức công bằng.
- Spam Tự lực và spam Yêu cầu đều thua thiệt.
- Yêu cầu hỗ trợ là công cụ đuổi theo khi bị bỏ xa, không phải lối chơi cả ván.

Phòng **40 người** (mỗi kiểu 8 người, công bằng 2,5%):

| Góp 2 lượt | Góp 1 lượt | Góp 3 lượt | Ngẫu nhiên | Chỉ Tự lực |
|---|---|---|---|---|
| 3,2% | 2,7% | 2,6% | 2,3% | **1,7%** |

**Kiến thức vẫn quyết định.** Khi trình độ chênh nhau (đúng 50/60/70/80/90%), người đúng 90% thắng 69%, còn người đúng 50% thắng 0,3%.

**Bão theo trình độ lớp và sĩ số**, với lớp chơi xen kẽ:

| | 7 người | 40 người |
|---|---|---|
| Lớp đúng 60% | 3,4 bão / 5 chặng | 3,7 |
| Lớp đúng 80% | 1,0 | 0,0 |
| Cả lớp chỉ Tự lực (70%, 7 người) | 5,0, mất khoảng 30% tổng điểm | |

### Cần theo dõi

| Ưu tiên | Vấn đề | Đề xuất |
|---|---|---|
| 1 | Lớp 40–50 người đúng 80% gần như không bị bão | Chấp nhận: lớp giỏi được gió xuôi, và gió xuôi theo bậc vẫn tạo chênh lệch giữa người góp và người không góp |
| 2 | Phòng 40 người chỉ chạy 200 ván mỗi kịch bản, sai số khoảng ±0,4 điểm % | Chơi thử thật, đo lại |
| 3 | Mô phỏng giả định người chơi trả lời trong 2–8 s và chọn theo quy tắc đơn giản | Chơi thử thật với lớp |

## 7. Ảnh hưởng tới phần đã duyệt

- **Bỏ:** *Hoán đổi vị trí* (duyệt ngày 2026-11-08) và các rương "đầu lâu/xích/gỗ" với 125 sự kiện.
  Hiệu ứng gió và sét được dùng lại cho bão chia rẽ và gió xuôi.
- **Giữ:** câu hỏi, Ngôi sao, Bảo hộ, Thử thách kiến thức, trang phục, màn trao giải top 3.
- **Đổi:** mỗi phòng từ 7 lên **50** người. Phần này là một mốc riêng, gồm sức chứa server, đường đua đông vịt và thử tải.
- **Server vẫn quyết định toàn bộ:** điểm, chuyển điểm, lượt góp, thanh Khối đoàn kết, bão. Client chỉ hiển thị.
