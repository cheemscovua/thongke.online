# thongke.online — Hệ thống điều hành Marketing Cờ Vua Logic

> Phiên bản phát hành: xem `release.json` (V1.0 → V10.0). Chạy bằng `npm i` và `npm start`, **không Docker, không build**, không cần Redis/MongoDB/PostgreSQL. Ứng dụng nội bộ có đăng nhập, không hiển thị dữ liệu nhân viên công khai.

## 1. Yêu cầu

- Node.js **22.16+** (khuyến nghị dùng cùng một phiên bản Node LTS ổn định đã kiểm thử trên VPS; phiên bản kiểm thử: 22.16.0).
- Máy chủ có HTTPS khi dùng production, Nginx hoặc Caddy sẵn có làm reverse proxy.
- Tài khoản quản trị tạo lần đầu bằng CLI. Không có tài khoản mặc định / mật khẩu mặc định.

## 2. Chạy nhanh Windows / Linux

```bash
npm i
npm run create-admin -- admin@example.com "DoiMatKhau_ItNhat12KyTu!" "Chu he thong"
npm start
```

Mở **http://localhost:3126**. Quản trị / nhân viên dùng cùng trang đăng nhập. Có thể đổi cổng bằng `.env`:

```bash
cp .env.example .env
```

Windows: copy `.env.example` sang `.env` bằng Explorer hoặc `copy .env.example .env`.

```env
NODE_ENV=development
HOST=127.0.0.1
PORT=3126
PUBLIC_URL=http://localhost:3126
```

Nếu chạy ở `NODE_ENV=production`, bắt buộc cấu hình `SESSION_SECRET` dài ít nhất 32 ký tự. Cookie có cờ `Secure` nên **cần HTTPS**. `DATA_DIR` mặc định `storage` nhưng nên đặt ngoài thư mục mã nguồn trên VPS.

**Quan trọng:** Lệnh tạo tài khoản với mật khẩu là tham số dòng lệnh có thể lưu trong shell history. Trên VPS có thể dùng biến môi trường `ADMIN_PASSWORD` rồi thay tham số mật khẩu bằng dấu `-`.

## 3. Quy trình sử dụng

1. Chủ hệ thống đăng nhập -> **Nhân viên & website** -> tạo nhân viên, cập nhật danh sách website/kênh.
2. **Nhiệm vụ** -> giao việc cho nhân viên, chọn website, hạn chót, số bài/sản phẩm mục tiêu.
3. Nhân viên đăng nhập -> **Báo cáo cuối ngày** -> tạo báo cáo -> thêm URL hoặc bằng chứng ảnh/PDF -> gửi báo cáo.
4. Quản lý duyệt hoặc yêu cầu sửa; chỉ sau khi **đã duyệt**, số lượng sản phẩm mới được tính vào nhiệm vụ và KPI. Việc thông báo hoàn tất không có nghĩa nội dung đã được xác minh.
5. **Tổng quan / Thống kê** -> xem tổng số nhiệm vụ, nhân viên, từng website, báo cáo chờ duyệt, quá hạn.
6. **Việc định kỳ** -> khai báo việc lặp lại; dùng systemd timer để tạo nhiệm vụ theo lịch, chống tạo trùng.
7. **Đồng bộ website** -> cấp khóa HMAC riêng từng website, tích hợp ví dụ ở `deploy/example-webhook-client.js`.
8. **KPI / Chiến dịch / Số liệu** -> đánh giá kết quả đã duyệt, mục tiêu theo khoảng thời gian; nhập dữ liệu thủ công hoặc đồng bộ GA4/YouTube nếu cấu hình được quyền API.
9. **Trợ lý báo cáo** -> báo cáo tổng hợp định lượng miễn phí, hoặc dùng AI khi có `OPENAI_API_KEY`.

## 4. Các phiên bản

| Phiên bản | Chức năng được mở |
|---|---|
| V1.0 | Tài khoản, website, nhiệm vụ, báo cáo nháp/nộp cuối ngày |
| V2.0 | Link/ảnh/PDF bằng chứng, duyệt, trả về sửa, từ chối |
| V3.0 | Dashboard theo ngày, nhân viên và website; xuất CSV |
| V4.0 | Nhiệm vụ định kỳ, tự tạo việc hằng ngày |
| V5.0 | Webhook HMAC có dấu thời gian, chống ghi nhận sự kiện trùng |
| V6.0 | KPI theo website, nhân viên, khoảng ngày, kết quả được duyệt |
| V7.0 | Báo cáo quy tắc & tích hợp AI tùy chọn |
| V8.0 | Số liệu nền tảng, nhập thủ công, đồng bộ GA4/YouTube tùy chọn |
| V9.0 | Chiến dịch, ngân sách, khách quan tâm, gắn nhiệm vụ chiến dịch |
| V10.0 | Nhật ký audit, PWA chỉ cache tệp tĩnh, script và cấu hình VPS |

**Mỗi thư mục V1–V10 có mã nguồn và release.json riêng.** Các bảng cơ sở dữ liệu dùng chung cấu trúc mở rộng, nhưng giao diện và API bị giới hạn theo phiên bản. Không chuyển ngược dữ liệu V10 về V1 để chạy production. Khi sử dụng chính thức, hãy cài **V10**.

## 5. Cách hệ thống tính số liệu

- `Đã gửi` = báo cáo nhân viên nộp, không đồng nghĩa với đã hoàn thành.
- `Đã duyệt` = quản lý xác nhận báo cáo.
- `Hoàn thành nhiệm vụ` = tổng số sản phẩm thuộc các báo cáo **đã duyệt** gắn nhiệm vụ đó đạt hoặc vượt chỉ tiêu.
- `Sự kiện nguồn` = website gửi webhook chữ ký hợp lệ, **không tự duyệt** báo cáo nhân viên.
- `Số liệu GA4/YouTube` chỉ hiển thị khi đã cấp API và đồng bộ thành công; nguồn nhập tay gắn nhãn `manual`.

Các bảng xếp hạng chỉ phản ánh số lượng, không tự đo chất lượng bài viết hoặc doanh thu thực tế nếu không có dữ liệu.

## 6. Đồng bộ webhook từ các website

Vào **Đồng bộ website** -> tạo kết nối, sao chép `hook_url` và `secret` (chỉ hiện 1 lần). Ở website nguồn, gọi khi xuất bản **thành công**. Mẫu Node.js nằm tại `deploy/example-webhook-client.js`.

HTTP POST tới `/api/webhooks/<integration_id>` với:

```
X-Thongke-Timestamp: <unix timestamp seconds>
X-Thongke-Signature: sha256=<HMAC_SHA256(secret, timestamp + '.' + raw JSON body)>
Content-Type: application/json
```

Ví dụ JSON:

```json
{"event_id":"article-123","kind":"article.published","external_id":"123","url":"https://thongtincovua.online/bai-viet","actor":"Nhan vien A","happened_at":"2026-11-12T10:00:00.000Z"}
```

- Sai chữ ký / lệch thời gian quá 5 phút: bị từ chối.
- Trùng `event_id` từ cùng kết nối: không tăng đếm.
- `secret` được mã hóa trong SQLite bằng khóa dẫn xuất từ `SESSION_SECRET`. **Không đổi SESSION_SECRET bừa bãi** vì kết nối webhook cũ sẽ không thể giải mã. Nếu phải đổi, tạo khóa webhook mới.
- Webhook có thể xác nhận bằng chứng URL trùng; không tự xác nhận toàn bộ nhiệm vụ.
- Không tự truy cập URL do nhân viên nhập (tránh SSRF). Kiểm tra bằng chứng công khai bằng người duyệt hoặc dữ liệu website nguồn.

## 7. Đồng bộ số liệu nền tảng (V8+)

- **GA4**: `GA4_PROPERTY_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON_PATH`; tài khoản dịch vụ phải được cấp quyền đọc tài sản GA4. Chỉ lấy dữ liệu 7 ngày gần đây, `page_views`, `active_users`, đối chiếu `hostName` với website đang quản lý.
- **YouTube**: `YOUTUBE_API_KEY`, `YOUTUBE_CHANNEL_ID`; lưu snapshot tổng lượt xem, subscriber và tổng video của kênh vào ngày đồng bộ. **Không** gán nhầm tổng số lượt xem kênh thành lượt xem riêng trong ngày.
- **AI**: `OPENAI_API_KEY`, `OPENAI_MODEL` tùy chọn. Chỉ gửi thống kê tổng hợp, hạn chế gửi thông tin cá nhân. Tính năng AI phụ thuộc mạng, quota và API.

Không có API/không có quyền -> sử dụng phần nhập chỉ số thủ công và báo cáo tổng hợp mặc định.

## 8. Sao lưu / nghiệm thu

```bash
npm test
npm run health
npm run backup
npm run restore-check -- /duong/dan/backup.sqlite
npm run generate-tasks
npm run daily-summary -- 2026-11-12
```

`npm run backup` sử dụng SQLite Online Backup API, sao lưu cả thư mục bằng chứng, giữ 14 bản gần nhất. **Vẫn cần copy bản sao lưu ra một nơi khác với VPS** để phòng mất toàn bộ máy. Hãy thử khôi phục vào môi trường tách biệt trước khi xóa/sửa dữ liệu production.

## 9. Giới hạn đã biết

- Chưa thử nghiệm tải thực tế lớn hoặc triển khai trên VPS của bạn.
- Chưa tích hợp tự động Facebook/TikTok vì cần quyền API tương ứng.
- Không gửi email/Zalo tự động; báo cáo cuối ngày được xem trong web và có thể chạy lệnh xuất ra console.
- PWA chỉ lưu asset tĩnh, **không cache dữ liệu nhân viên** khi offline.
- Không có hệ thống chấm điểm chất lượng nội dung tự động; người quản lý vẫn nghiệm thu.
- Quản trị nội bộ: không dùng để giám sát bí mật nhân viên, cần quy định rõ mục đích, quyền và thời gian lưu dữ liệu.

Xem thêm **README_VPS.md** khi triển khai thực tế.
