# Hướng dẫn triển khai thongke.online trên VPS Ubuntu – KHÔNG DOCKER

Tài liệu này hướng dẫn **thêm** website mới vào VPS hiện có nhiều website. **Không xóa, reboot hoặc thay thế Nginx/Caddy/Docker của các website khác.** Cổng mặc định: **3126**.

## 0. Kiểm tra VPS và sao lưu cấu hình trước khi sửa

```bash
node -v
which node
sudo ss -ltnp | grep -E ':80 |:443 |:3126 ' || true
sudo systemctl status nginx --no-pager || true
sudo systemctl status caddy --no-pager || true
df -h /
```

Nếu 3126 đã dùng thì đổi `PORT` trong cấu hình ứng dụng, `ExecStart` / `.env`, và `proxy_pass` cho trùng khớp. Nếu cổng 80/443 đã có proxy **không chạy thêm proxy khác**. Hãy sao lưu file cấu hình trước khi bổ sung domain.

## 1. Chuẩn bị Node.js 22.16+ và thư mục

Nếu VPS đang dùng Node 22.16+ hoặc Node 24 LTS tương thích, giữ phiên bản đang ổn. Tránh nâng toàn hệ thống mà chưa kiểm thử các website khác.

```bash
sudo useradd --system --home /var/lib/thongke-online --shell /usr/sbin/nologin thongke 2>/dev/null || true
sudo mkdir -p /var/www/thongke.online /var/lib/thongke-online
sudo chown -R thongke:thongke /var/lib/thongke-online
sudo chmod 700 /var/lib/thongke-online
```

Giải nén **bản V10.0** vào `/var/www/thongke.online` và đảm bảo `server.js` nằm trực tiếp trong thư mục này. Dùng SFTP/VS Code SSH hoặc `unzip`. Nên để mã nguồn thuộc `root`, chỉ cấp quyền đọc cho tài khoản `thongke`; folder dữ liệu có quyền ghi riêng.

```bash
cd /var/www/thongke.online
npm i --omit=dev
```

## 2. Cấu hình bí mật và domain

Không đưa `.env` và khóa API vào mã nguồn hoặc Git. Dùng `/etc/thongke-online.env`:

```bash
sudo bash -c 'umask 027; cat > /etc/thongke-online.env <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=3126
PUBLIC_URL=https://thongke.online
DATA_DIR=/var/lib/thongke-online
SESSION_SECRET=$(openssl rand -hex 48)
EOF'
sudo chown root:thongke /etc/thongke-online.env
sudo chmod 640 /etc/thongke-online.env
```

Lưu bản sao an toàn của `SESSION_SECRET` vì khóa webhook mã hóa bằng khóa này. **Không tải file này lên kênh chia sẻ công khai.**

## 3. Tạo tài khoản chủ hệ thống

Để tránh mật khẩu lưu trong lịch sử dòng lệnh, có thể nhập mật khẩu tạm vào biến shell và xóa sau khi xong:

```bash
read -r -s -p 'Mat khau admin (>=12 ky tu): ' ADMIN_PASSWORD; echo
export ADMIN_PASSWORD
cd /var/www/thongke.online
sudo -u thongke env ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  NODE_ENV=production DATA_DIR=/var/lib/thongke-online \
  SESSION_SECRET="$(sudo sed -n 's/^SESSION_SECRET=//p' /etc/thongke-online.env)" \
  /usr/bin/node scripts/create-admin.js admin@example.com - 'Chu he thong'
unset ADMIN_PASSWORD
```

Thay email trước khi chạy. Nếu Node nằm tại NVM `~/.nvm/.../node`, đổi `/usr/bin/node` thành đường dẫn thực lấy từ `which node`; dùng cùng đường dẫn trong file systemd. Tài khoản chủ chỉ được tạo **một lần**.

## 4. systemd

Copy `deploy/thongke-online.service`, `deploy/thongke-backup.service`, `deploy/thongke-backup.timer`, `deploy/thongke-tasks.service`, `deploy/thongke-tasks.timer` vào `/etc/systemd/system/`. Sửa `ExecStart` cho khớp `which node`. Không dùng `node` quản lý qua Docker.

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now thongke-online.service
sudo systemctl enable --now thongke-backup.timer
sudo systemctl enable --now thongke-tasks.timer
sudo systemctl status thongke-online --no-pager
curl -s http://127.0.0.1:3126/api/health
journalctl -u thongke-online -n 100 --no-pager
```

Chú ý: `npm start` là lệnh chạy local; trên VPS systemd gọi thẳng `node server.js` để hoạt động ổn định. Hai cách chạy cùng mã nguồn, không cần build.

## 5. Nginx + HTTPS (khi VPS đã dùng Nginx)

**Đừng kích hoạt tệp mẫu SSL ngay nếu chưa có chứng chỉ**, vì Nginx sẽ báo lỗi `ssl_certificate` không tồn tại. Thực hiện một trong hai cách:

- Nếu có Certbot cho Nginx: trước tiên tạo server block HTTP cho `thongke.online` chuyển tiếp tới `127.0.0.1:3126`; chạy `sudo certbot --nginx -d thongke.online`, sau đó bổ sung chuyển hướng HTTPS.
- Nếu chứng chỉ đã cấp: chỉnh đường dẫn trong `deploy/nginx-thongke-online.conf` cho đúng và thêm vào danh sách site hiện tại.

Luôn chạy `sudo nginx -t` trước khi reload; nếu kiểm tra lỗi thì **không reload**. Bảo đảm DNS trỏ đúng IP của VPS.

```bash
sudo nginx -t
sudo systemctl reload nginx
curl -I https://thongke.online/login
```

### VPS đang dùng Caddy?

Nếu cổng 80/443 do Caddy dùng, **không cài Nginx song song để cạnh tranh cổng**. Thêm site block này vào Caddyfile **đang dùng**:

```caddyfile
thongke.online {
    reverse_proxy 127.0.0.1:3126
}
```

Kiểm tra và reload theo cách triển khai Caddy hiện tại. Nên bảo đảm cấu hình proxy giữ đúng Host và HTTPS.

## 6. Tự động sao lưu và kiểm tra khôi phục

```bash
sudo systemctl start thongke-backup.service
sudo systemctl list-timers '*thongke*'
sudo ls -lh /var/lib/thongke-online/backups/
```

`backups/` chứa bản snapshot SQLite và ảnh/PDF bằng chứng. Sao chép thường xuyên sang ổ/máy khác. Mỗi tháng thử `node scripts/restore-check.js /duong/dan/thongke-backup.sqlite` và khôi phục vào môi trường tách biệt.

## 7. Cập nhật mã nguồn mà không mất dữ liệu

1. Sao lưu snapshot SQLite + thư mục evidence.
2. `sudo systemctl stop thongke-online`.
3. Thay **mã nguồn** ở `/var/www/thongke.online`, không xóa `/var/lib/thongke-online` và `/etc/thongke-online.env`.
4. `npm i`, `npm test` (với test sử dụng DATA_DIR tạm), `sudo systemctl start thongke-online`.
5. Kiểm tra `/api/health`, đăng nhập, tạo thử nhiệm vụ và báo cáo.

**Không tự động chạy migrations phá hủy dữ liệu**. Nếu thay schema trong tương lai cần backup và migration có kiểm thử.

## 8. Checklist nghiệm thu trước khi công khai

- [ ] HTTPS thực, cookie Secure, chứng chỉ SSL tự gia hạn
- [ ] Cổng 3126 chỉ bind localhost; không mở firewall ra internet
- [ ] Có tài khoản owner mạnh, đã thử đổi mật khẩu
- [ ] Nhân viên chỉ xem nhiệm vụ/báo cáo của họ
- [ ] Nộp bài, đính kèm minh chứng, duyệt/trả lại đúng quyền
- [ ] Webhook có chữ ký HMAC và không ghi trùng
- [ ] Sao lưu và restore-check thành công
- [ ] Kiểm tra đủ dung lượng VPS, log rotation và giới hạn file
- [ ] Hoàn thiện chính sách quyền riêng tư nội bộ, thông báo việc theo dõi nhiệm vụ

**Chưa thực hiện thao tác trực tiếp trên VPS của người dùng.** Đây là cấu hình mẫu, cần xem cổng và reverse proxy hiện hữu để áp dụng đúng.
