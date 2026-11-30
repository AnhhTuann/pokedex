# Redesign và kiểm tra phát hành

Ứng dụng có 15 route React Router. Route được tải qua `lazy` và `Suspense`, còn shell giữ nguyên qua chuyển route. Hai gói npm chạy độc lập. Frontend dùng Apollo Client cho dữ liệu máy chủ và Zustand cho theme-independent state, auth, Team Builder và Catch Tracker. Backend dùng Express và Apollo Server, kết nối PostgreSQL qua Prisma.

## Hoàn tất đợt polish

1. Rà ảnh trước/sau theo từng viewport và theme. Giảm chiều cao ô trống Team Builder, căn vùng tìm kiếm Location Dex và đồng nhất khoảng cách biểu tượng trong nút.
2. Tách lời giải thích cho bản nháp Team Builder và đội của tài khoản. API `saveTeam` hỗ trợ lưu danh sách Pokémon theo người dùng, còn Team Builder giữ cấu hình chi tiết trên thiết bị. Luồng này không tự động đồng bộ.
3. Yêu cầu xác nhận quyền CMS từ API. Dữ liệu Dashboard và yêu thích theo người dùng sử dụng truy vấn không ghi vào cache dùng chung. Cache danh mục tách theo bộ lọc và kích thước trang.
4. Chạy audit cho gói đầy đủ và cây production. Cập nhật theo dải phiên bản tương thích, kiểm tra build và các hành trình sau cập nhật.

## Trước khi phát hành

- Chạy lint, test và build trong từng gói phù hợp, cùng `git diff --check` tại thư mục gốc.
- Kiểm 15 route trên desktop, tablet và mobile ở cả hai theme. Kiểm bàn phím, drawer, phân trang, đăng nhập, yêu thích và quyền CMS.
- Kiểm các thao tác ghi với PostgreSQL riêng, dữ liệu mẫu nhỏ và tài khoản tạm. Xác minh host thực tế có định tuyến cho `/graphql`, `/api` và `/images`.
- Xem phần phụ thuộc còn mở trong báo cáo audit. Lập kế hoạch riêng cho Apollo Server major và các phụ thuộc bắc cầu chưa thể cập nhật an toàn.

## Audit phụ thuộc ở mốc UI polish

Xem [audit backend hiện hành](SECURITY.md) để biết phiên bản và advisory sau đợt hardening.

`npm audit` đếm các gói bị ảnh hưởng, bao gồm cả gói phụ thuộc bắc cầu. Kết quả sau cập nhật còn phụ thuộc vào dữ liệu advisory tại thời điểm chạy.

| Gói | Đầy đủ trước → sau | Production trước → sau |
| --- | --- | --- |
| Frontend | 43 → 0 | 35 → 0 |
| Backend | 11 → 7 | 10 → 6 |

Frontend đồng bộ nhóm Tiptap trong major 3 và cập nhật các bản tương thích của Vite, React Router, DOMPurify cùng các phụ thuộc bắc cầu. Backend cập nhật Sharp và các bản trong phạm vi lockfile cho Express, body-parser và proxy-addr. Cảnh báo critical gắn với proxy-addr đã hết trên kết quả audit.

- Apollo Server 4 là phụ thuộc trực tiếp. Cảnh báo XS-Search liên quan đến truy vấn đọc bằng trình duyệt. GraphQL xác thực bằng bearer, còn dữ liệu danh mục là công khai. Bản vá của nhà cung cấp nằm trong Apollo Server 5 và cần kế hoạch nâng major riêng. [Apollo advisory](https://github.com/advisories/GHSA-9q82-xgwf-vj6h)
- `@graphql-tools/schema`, `@graphql-tools/merge` và `@graphql-tools/utils` nằm trong cây Apollo. Ứng dụng chuyển SDL và resolver tĩnh lúc startup. Chưa xác nhận đường đi từ đầu vào HTTP đến hàm merge bị ảnh hưởng. [GraphQL Tools advisory](https://github.com/advisories/GHSA-7mx3-vvmw-hjmv)
- `qs` là phụ thuộc runtime của Express. Audit còn đánh dấu bản trong nhánh query parser. Rà phạm vi sử dụng parser và tương thích trước khi ghi đè phiên bản. `uuid` cũng còn trong cây runtime. `esbuild` chỉ xuất hiện trong audit đầy đủ của backend và advisory liên quan đến máy chủ dev trên Windows. [qs advisory](https://github.com/advisories/GHSA-4mjr-xmp4-gh2g) [uuid advisory](https://github.com/advisories/GHSA-w5hq-g745-h8pq) [esbuild advisory](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr)

Kiểm tra ủy quyền dùng hai tài khoản thường và tài khoản admin tạm. Các ca kiểm bao gồm từ chối ghi ẩn danh, tách dữ liệu hai tài khoản, từ chối thao tác CMS của tài khoản thường và cho phép admin ghi. Kiểm tra trạng thái triển khai và các advisory còn mở trước khi phát hành công khai.
