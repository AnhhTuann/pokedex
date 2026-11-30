# Danh sách kiểm tra phát hành

- [ ] CI chạy cài phụ thuộc, lint frontend, test và build hai gói. Kiểm kết quả Prisma generate và test HTTP trên PostgreSQL cô lập.
- [ ] Xem `npm audit` và `npm audit --omit=dev` của cả hai gói. Xử lý mục high còn mở trong [SECURITY](SECURITY.md).
- [ ] Kiểm TLS, CORS, đường dẫn proxy, trusted hops và rate limit ở staging. Kiểm asset thực, deep link SPA và liveness.
- [ ] Kiểm danh mục, bản game, JWT hết hạn, dữ liệu riêng của hai tài khoản, và ranh giới quyền CMS trên staging.
- [ ] Xác minh backup DB và asset đã được thử khôi phục. Ghi revision rollback và người duyệt.
- [ ] Đo LCP, CLS, INP và độ trễ GraphQL với cache, mạng và dữ liệu đại diện cho người dùng.

## Đồng bộ đội tùy chọn

Team Builder giữ bản nháp trong trình duyệt. `myTeam` đọc đội của tài khoản và `saveTeam` lưu danh sách Pokémon theo thứ tự tối đa sáu vị trí. API hiện tại chỉ lưu roster. Các cấu hình chiêu, vật phẩm, nature và khả năng nằm trong bản nháp.

Thiết kế đề xuất bắt đầu bằng thao tác **Xem đội tài khoản** để so với bản nháp, giữ nguyên hai bản cho tới khi người dùng xác nhận **Nạp đội** hoặc **Lưu lên tài khoản**. Cho phép xuất JSON dự phòng và nhập JSON vào bản nháp trước khi lưu. Trước khi cho phép ghi từ UI, bổ sung điều kiện phiên bản phía máy chủ để phát hiện cập nhật từ tab hoặc thiết bị khác. Khi có xung đột, hiển thị hai phiên bản và cho người dùng chọn. Đợt hiện tại giữ UI và các khóa localStorage hiện có.

## Số đo đợt hardening

Chromium desktop 1440×900, production build qua proxy loopback và PostgreSQL mẫu cô lập. Ba lần tải tài liệu dùng chung cache trình duyệt, không throttle mạng. Font ngoài được chặn trong phép đo để giảm sai lệch do mạng.

- LCP 384–416 ms. CLS 0,0096. Tương tác mẫu đổi theme và tìm kiếm có độ trễ quan sát tối đa 32 ms qua Event Timing. Đây là số đo lab, chưa phải INP thực địa.
- JS entry 485,40 kB trước gzip, 150,20 kB gzip. CMS 488,10 kB trước gzip, 154,64 kB gzip, tải theo route. WebP được giải mã thành công trong Chromium.
- 20 request GraphQL đã làm nóng qua proxy, danh mục Kanto cho bản Red trên dữ liệu mẫu. Median 9,64 ms, p95 10,87 ms.
- PostgreSQL `EXPLAIN ANALYZE` trên mẫu dùng index của `DexEntry.regionName` và khóa chính `TeamSlot`. Hai truy vấn mẫu thực thi lần lượt 0,111 ms và 0,115 ms. Số đo không dự báo tải production. Danh mục Pokémon vẫn đọc các hàng khớp để giữ thứ tự và cách đếm species hiện tại trước khi phân trang. Cần đo với dữ liệu đại diện trước khi thay đổi cách phân trang hoặc thêm index.
