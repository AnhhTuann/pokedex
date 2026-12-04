# Sẵn sàng phát hành Pokédex V2

| Phạm vi | Quyết định |
| --- | --- |
| Phát triển | Sẵn sàng tiếp tục. Batch 9 đạt QA trong phạm vi preview và clone. |
| Migration | Diễn tập đạt. Quyền ghi ứng dụng và kế hoạch chạy thật còn chờ duyệt. |
| Production | Chưa sẵn sàng. Cần hoàn thành các mục bắt buộc bên dưới. |

## Cấu hình và build

- Chạy Node.js theo engine trong package, dùng lockfile của từng package. Backend cần `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, và cấu hình port, binding, trust proxy phù hợp với host. Giữ secret ngoài Git và bundle. Kiểm `/api/ping` và `/api/ready` sau khi bật cờ đọc theo schema đã migration.
- Nếu reverse proxy phục vụ cùng origin, build frontend với `VITE_GRAPHQL_API_URL=/graphql` và cấu hình route `/graphql`, `/api`, `/images` về backend. Với hai origin, đặt GraphQL URL và asset base URL HTTPS của đích trước build, rồi khớp CORS. Kiểm SPA deep link và rà bundle đầu ra để loại localhost.
- Lượt QA từng phải build lại vì cấu hình máy mặc định trỏ `localhost:4000`. Bản build kiểm cuối dùng proxy rõ ràng. Xác minh đường dẫn artwork và bản sao lưu tài sản trên host đích. [Hướng dẫn triển khai](DEPLOYMENT.md) · [Security](SECURITY.md)

## Điều kiện bắt buộc trước migration và release

- [ ] Chủ dự án xác nhận danh tính database đích, người vận hành và cửa sổ bảo trì.
- [ ] Tạo backup mới của đúng đích, xác minh checksum, restore trên instance cô lập, xác nhận role/grant và dữ liệu/kho artwork.
- [ ] Duyệt SHA chính xác của SQL và catalog plan trên đích đã xác minh, fingerprint nguồn, ánh xạ ID và số lượng dự kiến.
- [ ] Duyệt xử lý 10 mục Kalos Central dư và sửa cạnh Phione → Manaphy, hoặc ghi quyết định giữ chênh lệch cho đợt phát hành.
- [ ] Phê duyệt rõ quyền ghi và rollback. Chốt ngưỡng dừng, cửa sổ xử lý ghi đồng thời, cách bảo toàn dữ liệu mới và người có quyền chuyển kết nối.
- [ ] Nếu xuất bản CMS, phê duyệt riêng SHA và phạm vi chapter ID/position. Giữ nguyên 14 vị trí khóa biên tập.
- [ ] Sau migration được duyệt, kiểm integrity, fingerprint dữ liệu chủ sở hữu, API, auth, artwork, lượt chạy lại và browser smoke trước khi duyệt phát hành.

Chạy SQL additive và catalog theo thứ tự dependency đã diễn tập. Khi thất bại trước commit, rollback và đối chiếu fingerprint. Nếu phải phục hồi sau commit, dựng instance riêng từ backup đã kiểm và xác minh quyền kết nối, tài khoản, team, CMS và API trước khi chuyển traffic theo phê duyệt. [Kế hoạch migration](BATCH_8_MIGRATION_PLAN.md) · [Runbook backup và rollback](BATCH_8_BACKUP_ROLLBACK.md)

## Ghi chú phát hành và bảo trì

Bản ứng viên gồm chuẩn hóa tên hiển thị, các backfill catalog đã duyệt trên preview, khả năng đọc dữ liệu theo phiên bản, Team Builder với bằng chứng theo game, Calculator lịch sử Gen IV/V trong phạm vi hỗ trợ, và tải engine lịch sử theo nhu cầu. Lượt QA này không phát hành ứng dụng hoặc CMS.

Backlog vẫn giữ encounter hiện đại/DLC, artwork bốn form, giới hạn lịch sử và legality, cùng toàn bộ vị trí Walkthrough. Bổ sung theo dõi RUM, React render profile, memory dài hạn, cache artwork và budget entry chunk khi có số liệu đại diện. [Backlog Batch 7](BATCH_7_MAINTENANCE_BACKLOG.md) · [Backlog Walkthrough](WALKTHROUGH_MAINTENANCE_BACKLOG.md)

## Preflight đồng bộ cuối

Backup mới đã restore và fingerprint khớp. Các SHA của SQL, dữ liệu catalog, phạm vi CMS, đường lui và danh sách 14 vị trí vẫn khóa nằm trong [gói phê duyệt](FINAL_SYNCHRONIZATION_REPORT.md). Mốc production vẫn chờ cửa sổ bảo trì và phê duyệt đúng gói. Cần kiểm lại backup và fingerprint ngay trước khi ghi.

## Trạng thái sau đợt đồng bộ được duyệt

Các mục giữ quyền ghi của phần checklist đã được giải quyết cho đích **cục bộ** `localhost:5432/pokedex`, gồm backup đã thử phục hồi, SHA, hai chỉnh sửa catalog, cửa sổ bảo trì và phê duyệt riêng CMS. Hậu kiểm cục bộ đạt và quyền kết nối thường đã khôi phục. Không có phê duyệt deploy hay đích production khác. Giữ các yêu cầu cấu hình host và phê duyệt cho mọi đợt sau. [Kết quả thực thi](FINAL_SYNCHRONIZATION_REPORT.md#kết-quả-trên-database-ứng-dụng)

## Cổng push và triển khai production

| Nền tảng | Quan sát và điều kiện |
| --- | --- |
| GitHub | Workflow `verify.yml` chỉ chạy CI. Lịch sử GitHub có deployment Production do `vercel[bot]` tạo. Giữ push đến khi xác minh các tích hợp theo dõi `main` đã được chặn tự deploy. |
| Vercel | Repo có fallback SPA trong `pokedex-frontend/vercel.json`. Workspace Vercel được truy cập không tìm thấy project `pokedex`. Xác định project/Git scope thực tế và xác nhận Git deploy của production branch đã tắt hoặc ngắt kết nối. Trước deploy thủ công, xác nhận root frontend, output `dist` và hai URL HTTPS công khai dùng khi build. |
| Render | Repo hướng dẫn cấu hình thủ công, chưa xác minh service hoặc Auto-Deploy trong dashboard. Xác nhận Auto-Deploy Off hoặc service không theo dõi `main`. Khi có lệnh deploy, kiểm root backend, Node, build/start, secret, CORS, health path `/api/ready` và độ bền kho artwork. |
| Neon | Xác nhận project, branch, database, quyền runtime, TLS và kết nối pool. Dùng endpoint trực tiếp cho backup và SQL đã duyệt. Chốt schema và chạy thử restore trên instance cô lập trước khi cấp quyền ghi production. |

### Kiểm tra bản hợp nhất cục bộ

- Node 22.23.5. `npm ci --engine-strict` ở cả hai package, Prisma generate/validate, backend build, frontend lint/build đều đạt. Unit test đạt 31 backend và 27 frontend. Audit đầy đủ và audit runtime ở cả hai package ghi nhận 0 lỗ hổng. Frontend build còn cảnh báo kích thước chunk.
- PostgreSQL 15 cô lập. HTTP, ability assignment, identity repair, walkthrough insert/review, item/move sync và 6 ca canonical qua GraphQL đạt. Hai suite import sử dụng plan fixture tổng hợp để kiểm rollback và tính lặp lại. Gói SQL catalog/CMS đã chạy trên bản phục hồi riêng, với 29 khóa ngoại validated. Prisma diff nhận diện đúng 11 bảng bổ sung quản lý bằng SQL. Dùng quy trình SQL đã duyệt và tránh đồng bộ schema theo hướng xóa các bảng bổ sung.
- API trả `/api/ping` 200, `/api/ready` 200 và WebP 200. Kiểm 1.084 URL artwork nội bộ có tệp tương ứng. Không có migration trùng nội dung hoặc dấu conflict. `git diff --check` đạt, gồm sửa khoảng trắng trên 46 dòng trống đã có trong script design skill và một dòng tài liệu backup.
- Chromium đạt 15 route ở 1.440, 820 và 390 px với hai giao diện. Kiểm thêm form và artwork, Team Builder theo game, Calculator hiện đại/Platinum, hiển thị bài CMS đã đồng bộ và luồng tài khoản, quyền Dashboard/CMS trên fixture.

### Trình tự sau khi có phê duyệt triển khai riêng

1. Chốt revision đã kiểm, cấu hình cloud, backup đã thử phục hồi và phương án rollback trước cửa sổ bảo trì.
2. Xác minh SQL/catalog theo đúng Neon branch và phê duyệt CMS riêng nếu có. Kiểm constraint và fingerprint sau thay đổi được duyệt. Chỉ bật các cờ đọc V2 sau khi schema và dữ liệu tương ứng sẵn sàng.
3. Triển khai thủ công backend, chờ readiness và kiểm GraphQL, quyền truy cập, artwork qua HTTPS. Triển khai frontend cùng revision rồi kiểm deep link, luồng đăng nhập và route chính. Dùng artifact đã duyệt để rollback ứng dụng nếu smoke test thất bại.

### Xác nhận thủ công trước push

- [ ] **Vercel** — Tại team sở hữu frontend production, mở **Project → Settings → Git**. Kiểm repo `AnhhTuann/pokedex` và các project có thể deploy khi `main` thay đổi. Nếu còn liên kết có thể tự deploy, chọn **Disconnect** cho liên kết Git tương ứng. Giữ deployment đang phục vụ và domain. Chỉ nối lại khi được phép deploy. CLI trong phiên này không tìm thấy project hoặc deployment lịch sử trong team truy cập được. [Vercel Git](https://vercel.com/docs/git/vercel-for-github)
- [ ] **Render** — Tại backend production, mở **Service → Settings → Auto-Deploy**, xác nhận repo/branch và chọn **Off** nếu bật. Ghi lại revision từ tab **Deploys** và giữ service đang chạy. Phiên này chưa có quyền vào dashboard Render. [Render Auto-Deploy](https://render.com/docs/deploys#configuring-auto-deploys)
- [ ] **Sau push** — Fetch `origin/main`, so SHA với `main`, rồi đối chiếu tab **Deployments** trên Vercel và **Deploys** trên Render với revision trước push. Xác nhận không có deployment mới gắn với SHA vừa đẩy và revision đang phục vụ giữ nguyên.

Preflight Git đã kiểm diff và lịch sử 23 commit V2. Gitleaks báo 52 kết quả `generic-api-key`, tất cả được đối chiếu là trường `key` chứa slug thực thể game trong seed Walkthrough. Không phát hiện thông tin xác thực trong phạm vi đã quét. Hai tài liệu được cập nhật sau QA, mã ứng dụng giữ đúng revision `c61e2da`. Chưa push hoặc kích hoạt deploy.
