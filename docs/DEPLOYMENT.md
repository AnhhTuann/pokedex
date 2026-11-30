# Triển khai và vận hành

Dùng Node.js 22, PostgreSQL có schema tương thích và hai thư mục npm độc lập. Build backend bằng `npm ci`, `npx prisma generate`, `npm run build`. Chạy `npm start` từ `pokedex-backend` để đường dẫn `public/images` chính xác. Frontend build bằng `npm ci` và `npm run build`, phục vụ `dist/` với fallback SPA. [Yêu cầu Apollo](https://www.apollographql.com/docs/apollo-server/migration)

| Biến | Cấu hình |
| --- | --- |
| `DATABASE_URL` | PostgreSQL từ secret store. Dùng user quyền tối thiểu. |
| `JWT_SECRET` | Chuỗi ngẫu nhiên riêng cho môi trường, ít nhất 32 ký tự. Đổi secret làm các token cũ hết hiệu lực. |
| `NODE_ENV` | `production` ở staging và production. |
| `PORT`, `BIND_HOST` | Port 3000 và địa chỉ 0.0.0.0 mặc định. Bind loopback khi backend và proxy ở cùng máy. |
| `CORS_ORIGIN` | Các origin HTTP(S) đầy đủ, phân cách dấu phẩy. Production chỉ khai báo origin đã duyệt. |
| `TRUST_PROXY_HOPS` | Mặc định 0. Đặt số hop chính xác khi backend chỉ nhận qua proxy đã cấu hình. |
| `VITE_GRAPHQL_API_URL`, `VITE_API_BASE_URL` | URL public lúc build, hoặc proxy cùng origin cho `/graphql`, `/api`, `/images`. Chỉ chứa URL public. |

Phục vụ TLS ở reverse proxy. Proxy giới hạn lưu lượng đa replica và giữ header IP chuẩn. Phiên tải xuống giữ trong RAM tiến trình. Với nhiều replica, cần định tuyến nhất quán cho thao tác tạo và tải phiên hoặc thiết kế kho phiên dùng chung. Kiểm tra `/api/ping` cho liveness. Dùng truy vấn đọc GraphQL qua proxy để kiểm DB và thử `/images` để kiểm asset. Giữ WebP trên ổ bền vững và lên lịch backup nếu updater ghi asset. Docker Compose hiện tại dành cho phát triển cục bộ.

## Backup và rollback

Trước phát hành, dùng backup provider hoặc `pg_dump --format=custom` với thông tin kết nối lấy từ secret store. Ghi thời điểm, phiên bản schema và checksum. Lưu dump, asset và manifest phiên bản ở kho kiểm soát truy cập. Thử khôi phục ở PostgreSQL riêng, rồi so số lượng dữ liệu và kiểm thử quyền. Chỉ khôi phục production theo cửa sổ vận hành được duyệt.

Đợt hardening này không cần migration Prisma. Khi rollback ứng dụng, đưa artifact frontend và backend về revision đã duyệt, giữ database cùng asset và kiểm lại health, danh mục, tài khoản, quyền CMS. Rà lại advisory của artifact rollback vì phiên bản Apollo cũ có cảnh báo riêng. Nếu phát hiện lỗi dữ liệu, dừng ghi, chụp backup mới và chạy quy trình khôi phục đã diễn tập.
