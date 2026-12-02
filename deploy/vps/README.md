# Backend và Postgres trên VPS Việt Nam

Backend (cả hai game) và database Postgres chạy trên một VPS ở TP.HCM. Mục đích là giảm ping và không còn cảnh máy tự tắt như Render free. Frontend vẫn ở Render (`sys.neoforcelab.com`); trình duyệt gọi thẳng vào API mới.

```
Người chơi ──HTTPS/WebSocket──> api.neoforcelab.com ─ VPS: Caddy → Node :4607 → Postgres (nội bộ)
           ──HTTPS────────────> sys.neoforcelab.com ─ Render: frontend tĩnh, ảnh
```

Muốn giữ database ở Supabase thì dùng khối (B) trong `.env.example` và bỏ qua mục 5–6.

## ⚠️ Thanh toán và dữ liệu

- **Trả theo giờ** nghĩa là máy chạy liên tục và bị trừ tiền từng giờ. Máy **không** tự tắt khi hết một giờ.
- **Số dư về 0:** nhà cung cấp tạm khóa máy, sau thời gian ân hạn sẽ **xóa máy cùng ổ đĩa**, mất luôn database.
- **Thuê lại** là tạo một máy mới, ổ trống, có thể đổi IP. Phải cài lại theo hướng dẫn này rồi khôi phục từ bản sao lưu (mục 7).
- Vì vậy: nạp đủ tiền hoặc chuyển sang trả theo tháng khi đã chạy ổn, và **tải bản sao lưu về máy mình** thường xuyên (mục 7).

## 1. Thuê VPS

Ví dụ CloudFly: vào **Compute → Cloud Server**, chọn **Standard**, khu vực **TP.HCM**, **Ubuntu 24.04**, cấu hình **2 CPU / 4 GB / 60 GB** (có Postgres) hoặc **2 CPU / 2 GB / 40 GB** (không có Postgres), 1 IPv4. Mở cổng 22, 80, 443.

## 2. Trỏ tên miền

Tạo bản ghi DNS `A` cho `api.neoforcelab.com` trỏ tới IP của VPS. Nếu tên miền ở Cloudflare thì để **DNS only** (đám mây xám).

## 3. Đăng nhập và cài Docker

Từ PowerShell trên Windows:

```powershell
ssh root@IP_CUA_VPS
```

Trên VPS:

```bash
adduser deploy && usermod -aG sudo deploy && su - deploy
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && newgrp docker
sudo ufw allow 22 && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw --force enable
git clone https://github.com/fogit-hd/di-tat-don-dau.git
cd di-tat-don-dau/deploy/vps
```

## 4. Điền `.env`

```bash
cp .env.example .env
openssl rand -hex 24        # chép chuỗi này làm mật khẩu Postgres
nano .env
```

- `POSTGRES_PASSWORD`: chuỗi vừa tạo. Dán chuỗi đó thay cho `PASTE_POSTGRES_PASSWORD` trong **cả hai** URL `DATABASE_URL` và `DIRECT_URL`.
- `?schema=`: giữ đúng tên schema đang dùng trên Supabase. Xem trong `DATABASE_URL` của backend Render; nếu không có tham số `schema` thì để `public`.
- `GOOGLE_CLIENT_ID`: chép từ Render (giá trị công khai, cũng có trong `config.js` của frontend).
- `AUTH_SESSION_SECRET`, `CONTENT_RELOAD_TOKEN`: tạo mới bằng `openssl rand -hex 32`. Khóa mới làm người chơi phải đăng nhập Google lại một lần; muốn giữ phiên cũ thì chép `AUTH_SESSION_SECRET` từ Render.
- `NODE_HEAP_MB=1024` nếu VPS có 4 GB.

Lưu bằng `Ctrl+O`, `Enter`, thoát bằng `Ctrl+X`.

## 5. Chuyển dữ liệu từ Supabase sang (làm một lần)

Muốn bắt đầu với database trống thì bỏ qua mục này: backend tự tạo bảng và nạp nội dung game nhờ `SEED_ON_BOOT=1`.

1. **Khởi động riêng Postgres**, chưa bật backend:

   ```bash
   docker compose up -d postgres
   ```

2. **Lấy URL Supabase.** Dùng `DIRECT_URL` trên Render (cổng 5432), **xóa toàn bộ phần sau dấu `?`** vì `pg_dump` không hiểu tham số `schema`/`pgbouncer`. Ví dụ:
   `postgresql://postgres.PROJECT:MATKHAU@aws-0-REGION.pooler.supabase.com:5432/postgres`

3. **Tạm dừng game** trên Render để dữ liệu không đổi trong lúc chuyển, rồi xuất dữ liệu. Thay `ditatdondau` bằng schema của anh (hoặc `public`):

   ```bash
   SRC='postgresql://...supabase...:5432/postgres'
   docker compose run --rm --no-deps -T postgres pg_dump "$SRC" --schema=ditatdondau --no-owner --no-privileges -Fc > supabase.dump
   ls -lh supabase.dump
   ```

4. **Nạp vào Postgres trên VPS:**

   ```bash
   docker compose exec -T postgres pg_restore -U chip -d chipgame --no-owner --no-privileges < supabase.dump
   ```

   Thấy vài dòng cảnh báo về extension hoặc quyền là bình thường. Nếu có lỗi về bảng dữ liệu thì gửi nguyên đoạn lỗi để xử lý.

## 6. Chạy toàn bộ

```bash
docker compose up -d --build
docker compose ps                   # backend, caddy, postgres, pgbackup đều Up / healthy
docker compose logs -f backend      # chờ dòng "API listening on 4607", Ctrl+C để thoát
curl https://api.neoforcelab.com/health                 # {"ok":true}
curl https://api.neoforcelab.com/api/duck-race/health
```

Sau đó trên Render, service **frontend**, tab Environment, đặt bốn biến rồi chạy **Manual Deploy**:

```
API_URL=https://api.neoforcelab.com
SOCKET_URL=https://api.neoforcelab.com
DUCK_API_URL=https://api.neoforcelab.com
DUCK_SOCKET_URL=https://api.neoforcelab.com
```

Kiểm tra: `curl https://sys.neoforcelab.com/config.js` phải thấy `api.neoforcelab.com`. Rồi chơi thử một phòng Duck Race với host và một điện thoại. Giữ backend Render và Supabase vài ngày để lùi lại khi cần; muốn lùi thì đặt bốn biến trên về `https://be-ditatdondau.onrender.com`.

## 7. Sao lưu và khôi phục

Service `pgbackup` tạo một bản sao lưu mỗi ngày trong `deploy/vps/backups/` (giữ 14 ngày).

```bash
ls -lh ~/di-tat-don-dau/deploy/vps/backups/                       # xem các bản sao lưu
docker compose exec -T postgres pg_dump -U chip -d chipgame -Fc > backups/manual-$(date +%Y%m%d).dump   # sao lưu ngay
```

Các bản này vẫn nằm **trên VPS**: VPS bị xóa thì mất theo. **Tải về máy mình mỗi tuần, và trước mỗi lần đổi gói hoặc để số dư cạn.** Từ PowerShell trên Windows:

```powershell
scp "deploy@IP_CUA_VPS:~/di-tat-don-dau/deploy/vps/backups/*.dump" "$HOME\Documents\neoforce-backups\"
```

**Khôi phục** trên VPS mới (đã làm mục 3–4) hoặc trên VPS hiện tại. Chép file lên trước:

```powershell
scp "$HOME\Documents\neoforce-backups\chipgame-YYYYMMDD-HHMM.dump" "deploy@IP_CUA_VPS:~/di-tat-don-dau/deploy/vps/"
```

Rồi chạy trên VPS:

```bash
docker compose stop backend
docker compose up -d postgres
docker compose exec -T postgres pg_restore -U chip -d chipgame --clean --if-exists --no-owner --no-privileges < chipgame-YYYYMMDD-HHMM.dump
docker compose up -d
```

## Dùng hằng ngày

| Việc | Lệnh (trong `~/di-tat-don-dau/deploy/vps`) |
|---|---|
| Trạng thái | `docker compose ps` |
| Log backend | `docker compose logs -f backend` |
| RAM và CPU | `docker stats --no-stream` |
| Khởi động lại backend | `docker compose restart backend` |
| Cập nhật code mới | `git pull && docker compose up -d --build` |
| Vào database | `docker compose exec postgres psql -U chip -d chipgame` |
| Tắt tất cả (dữ liệu vẫn giữ) | `docker compose down` |

Không chạy `docker compose down -v`: lệnh này **xóa luôn database**.

Postgres không mở cổng ra internet; chỉ backend kết nối được. Khi VPS khởi động lại, mọi service tự chạy lại.

## Đo ping

```powershell
curl.exe -s -o NUL -w "connect %{time_connect}s\n" https://api.neoforcelab.com/health
```

VPS ở TP.HCM, đo từ Wi-Fi FPT: kỳ vọng dưới khoảng 0,015 s.
