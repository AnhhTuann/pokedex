# Triển khai và vận hành

Dùng Node.js 22.15.0 trở lên, ưu tiên bản vá mới của dòng Node 22, PostgreSQL có schema tương thích và hai thư mục npm độc lập. Build backend bằng `npm ci --engine-strict`, `npx prisma generate`, `npm run build`. Chạy `npm start` từ `pokedex-backend` để đường dẫn `public/images` chính xác. Frontend build bằng `npm ci` và `npm run build`, phục vụ `dist/` với fallback SPA. [Yêu cầu Apollo](https://www.apollographql.com/docs/apollo-server/migration)

| Biến | Cấu hình |
| --- | --- |
| `DATABASE_URL` | PostgreSQL từ secret store. Dùng user quyền tối thiểu. |
| `JWT_SECRET` | Chuỗi ngẫu nhiên riêng cho môi trường, ít nhất 32 ký tự. Đổi secret làm các token cũ hết hiệu lực. |
| `NODE_ENV` | `production` ở staging và production. |
| `PORT`, `BIND_HOST` | Port 3000 và địa chỉ 0.0.0.0 mặc định. Bind loopback khi backend và proxy ở cùng máy. |
| `CORS_ORIGIN` | Các origin HTTP(S) đầy đủ, phân cách dấu phẩy. Production chỉ khai báo origin đã duyệt. |
| `TRUST_PROXY_HOPS` | Mặc định 0. Đặt số hop chính xác khi backend chỉ nhận qua proxy đã cấu hình. |
| `VITE_GRAPHQL_API_URL`, `VITE_API_BASE_URL` | URL public lúc build, hoặc proxy cùng origin cho `/graphql`, `/api`, `/images`. Chỉ chứa URL public. |

Phục vụ TLS ở reverse proxy. Proxy giới hạn lưu lượng đa replica và giữ header IP chuẩn. Phiên tải xuống giữ trong RAM tiến trình. Với nhiều replica, cần định tuyến nhất quán cho thao tác tạo và tải phiên hoặc thiết kế kho phiên dùng chung. Kiểm tra `/api/ping` cho liveness. Dùng `/api/ready` cho readiness. Endpoint chạy truy vấn DB tối giản, dùng chung probe đang chạy và trả 503 nếu DB lỗi, quá 2 giây hoặc backend đang dừng. Dùng một truy vấn GraphQL đọc qua proxy và thử `/images` cho smoke test. Giữ WebP trên ổ bền vững và lên lịch backup nếu updater ghi asset. Docker Compose hiện tại dành cho phát triển cục bộ.

## Backup và rollback

Trước phát hành, dùng backup provider hoặc `pg_dump --format=custom` với thông tin kết nối lấy từ secret store. Ghi thời điểm, phiên bản schema và checksum. Lưu dump, asset và manifest phiên bản ở kho kiểm soát truy cập. Thử khôi phục ở PostgreSQL riêng, rồi so số lượng dữ liệu và kiểm thử quyền. Chỉ khôi phục production theo cửa sổ vận hành được duyệt.

Đợt hardening này không cần migration Prisma. Khi rollback ứng dụng, đưa artifact frontend và backend về revision đã duyệt, giữ database cùng asset và kiểm lại health, danh mục, tài khoản, quyền CMS. Rà lại advisory của artifact rollback vì phiên bản Apollo cũ có cảnh báo riêng. Nếu phát hiện lỗi dữ liệu, dừng ghi, chụp backup mới và chạy quy trình khôi phục đã diễn tập.

## Staging trên Vercel và Render

1. Tạo project Preview trên Vercel, Web Service riêng trên Render và PostgreSQL riêng cho staging. Tắt auto-deploy nếu dùng quy trình duyệt tay. Chỉ cấp tài khoản thử nghiệm và secret riêng, kể cả JWT. Ghi revision và bản build có thể rollback trước khi thay đổi. [Render deploys](https://render.com/docs/deploys)
2. Vercel đặt root là `pokedex-frontend`, preset Vite, build `npm run build` và output `dist`. Giữ fallback trong `vercel.json` cho deep link SPA. Đặt `VITE_GRAPHQL_API_URL` tới HTTPS Render kèm `/graphql`, cùng `VITE_API_BASE_URL` tới origin backend. Chỉ dùng URL cùng origin nếu đã có proxy riêng cho `/graphql`, `/api`, `/images` trước fallback. [Vercel rewrites](https://vercel.com/docs/routing/rewrites)
3. Render đặt root là `pokedex-backend`, build `npm ci --engine-strict && npx prisma generate && npm run build`, start `npm start`, Node 22 bản vá đáp ứng engine và `BIND_HOST=0.0.0.0`. Dùng `PORT` Render cấp. Đặt HTTP health path thành `/api/ready`. CORS chỉ gồm origin staging chính xác, kể cả origin Preview nào được cấp phép. Kiểm cả HTTPS GraphQL, ảnh WebP và header bảo mật qua URL công khai. [Render Web Services](https://render.com/docs/web-services) · [Render health checks](https://render.com/docs/health-checks)
4. PostgreSQL dùng URL nội bộ đã xác minh của đúng dịch vụ staging và user runtime quyền tối thiểu. Đặt `connection_limit` của Prisma sao cho tổng pool của số replica tối đa và tiến trình vận hành nhỏ hơn giới hạn DB sau khi trừ phần dự phòng. Xác nhận `pool_timeout` và TLS theo cấu hình DB. So giới hạn trong dashboard và thử một số request đồng thời ở staging. [Prisma connection pool](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool) · [Render PostgreSQL pooling](https://render.com/docs/postgresql-connection-pooling)
5. Giữ `TRUST_PROXY_HOPS=0` cho tới khi xác nhận đường đi cố định và proxy cuối loại bỏ header IP do client gửi hoặc thay bằng IP đã xác minh. Tránh topology có đường ngắn hơn đi thẳng tới backend. Rate limit trong RAM được tính theo từng replica và dùng chung IP proxy nếu chưa tin các hop. Muốn giới hạn nhất quán giữa replica, đặt rate limit tại edge đã có và xác minh bằng lưu lượng phân phối qua ít nhất hai instance. Phiên tải xuống hiện cần giữ request trên cùng instance. [Express behind proxies](https://expressjs.com/en/guide/behind-proxies.html)
6. Mở và refresh trực tiếp cả 15 route. Kiểm tra đăng ký và đăng nhập lại sau JWT hết hạn, quyền CMS, artwork, yêu thích, đội, tracker và chọn bản game. Dùng phiên trình duyệt thử mất kết nối, GraphQL lỗi và khôi phục bằng reload. Thử start mới và SIGTERM, ghi thời gian readiness và xác minh request đang chạy theo cửa sổ drain. Trên gói Render có spin-down hoặc filesystem tạm thời, đo cold start thật và kiểm độ bền asset sau restart/redeploy. [Render Free](https://render.com/docs/free) · [Render persistent disks](https://render.com/docs/persistent-disks)

**Phạm vi xác minh hiện tại** Tệp cấu hình thực được kiểm tra trong workspace trỏ loopback. Repo có fallback Vercel và hướng dẫn Render. Chưa xác minh project cloud, môi trường biến, gói dịch vụ, số replica, topology hoặc giới hạn DB thực qua dashboard. Lab hướng browser và API qua hai origin để kiểm thử CORS và deep link trong production build. Lab không thay cho smoke test HTTPS trên cloud.

## Diễn tập khôi phục

1. Chọn database nguồn dùng một lần và đích PostgreSQL mới, tách production. Ghi revision, version PostgreSQL và Node, checksum của database dump, build frontend, build backend và bộ asset. Backup config bằng tham chiếu secret store theo môi trường.
2. Tạo dump custom với `pg_dump -Fc --no-owner --no-acl`. Kiểm checksum trước khi khôi phục. Dùng `pg_restore --exit-on-error --no-owner --no-acl` vào database trống. So counts các bảng chính và xác minh truy vấn đọc có xác thực.
3. Đưa bản build backend đã duyệt cùng bộ phụ thuộc lockfile vào thư mục riêng. Khôi phục asset vào `public/images` đúng đường dẫn. Nạp `DATABASE_URL` của đích riêng và `JWT_SECRET` từ nguồn đã duyệt. Kiểm readiness, login và WebP. Giữ secret cũ chỉ khi cần duy trì phiên và key còn đáng tin cậy.
4. Khôi phục frontend artifact và giữ đúng URL API đã được đóng vào bản build. Nếu cần đổi origin phải build lại. Mở danh mục và refresh deep link trước khi chuyển lưu lượng. Rollback trên provider cần dùng artifact hoặc revision đã duyệt và được thực hiện thủ công.

Diễn tập local RC đạt trên PostgreSQL 15 tạm. Checksum dump, hai artifact và mẫu WebP khớp. Counts nguồn và đích khớp ở năm bảng User, UserPokemon, TeamSlot, Walkthrough và Pokemon. Backend được dựng lại với cấu hình môi trường riêng, login lại đọc đúng yêu thích và thứ tự đội. Ảnh WebP phục hồi trả đúng SHA-256. Frontend dựng lại từ artifact mở được danh mục và deep link Move Dex. Khi tạm dừng database, `/api/ready` trả 503 còn `/api/ping` trả 200. Readiness trở về 200 sau khi database tiếp tục. Diễn tập dùng một ảnh mẫu và artifact local. Rollback trên dashboard Vercel hoặc Render và khôi phục toàn bộ kho asset vẫn cần thử trên staging.

### Cấu hình riêng cho RC staging

| Nơi cấu hình | Giá trị dùng cho staging |
| --- | --- |
| PostgreSQL | Instance hoặc database riêng `pokedex_rc_staging`, user runtime riêng, schema đúng revision và catalog thử nghiệm đã duyệt. Dùng dữ liệu mẫu, tài khoản dùng một lần và không chép tài khoản production. |
| Render staging | Branch `release/v2.0.0-rc.1`, Auto-Deploy Off, Node 22 bản vá ≥22.15.0, `NODE_ENV=production`, `BIND_HOST=0.0.0.0`, `TRUST_PROXY_HOPS=0` cho tới khi xác minh đường đi. `DATABASE_URL` từ secret store staging, `JWT_SECRET` ngẫu nhiên riêng, `CORS_ORIGIN` là origin HTTPS Vercel staging chính xác. Health check `/api/ready`. |
| Vercel staging | Project riêng hoặc môi trường Preview được kiểm soát. Scope URL backend chỉ cho staging, với `VITE_GRAPHQL_API_URL=<origin HTTPS Render staging>/graphql` và `VITE_API_BASE_URL=<origin HTTPS Render staging>`. Chuẩn bị cấu hình trước khi build frontend. |

Xác nhận tên service và database trong dashboard trước khi cấp schema hoặc ghi fixture. Sau khi CI đạt, deploy thủ công backend staging và chờ readiness 200, rồi deploy frontend staging từ cùng revision. Kiểm tra HTTPS/CORS, deep link, media và các luồng trong checklist bằng tài khoản tạm. Chuẩn bị bản build rollback và backup asset đầy đủ trước khi xét production.
