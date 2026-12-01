# Elite Pokédex Wiki

Bách khoa Pokémon với các trang tra cứu Pokémon, chiêu thức, đặc tính, vật phẩm, địa điểm, tương khắc hệ và bản tính. Ứng dụng cũng có Catch Tracker, Team Builder, máy tính sát thương, hướng dẫn theo phiên bản và công cụ quản lý chương dành cho quản trị viên.

## Cấu trúc

- [Frontend](pokedex-frontend) dùng React 19, React Router 7, Vite 6, TypeScript, SCSS Modules, Apollo Client, Zustand, Motion và Tiptap.
- [Backend](pokedex-backend) dùng Express 4, Apollo Server 5, GraphQL, Prisma 5 và PostgreSQL. Artwork WebP được phục vụ từ `pokedex-backend/public/images`.
- Hai thư mục có `package.json` và lockfile riêng. Cài đặt và chạy lệnh trong từng thư mục.

## Chạy cục bộ

Dùng Node.js 22.15.0 trở lên, ưu tiên bản vá mới của Node 22 và một PostgreSQL phát triển có schema và dữ liệu Pokédex. Docker Compose ở thư mục gốc mô tả PostgreSQL cục bộ. Cấu hình `DATABASE_URL` và `JWT_SECRET` trong `pokedex-backend/.env` từ mẫu tương ứng.

```sh
cd pokedex-backend
npm ci
PORT=4177 npm run dev
```

Trong terminal khác, từ thư mục gốc:

```sh
cd pokedex-frontend
npm ci
VITE_API_BASE_URL=http://127.0.0.1:4177 VITE_GRAPHQL_API_URL=/graphql npm run dev
```

Mở địa chỉ Vite in ra. Nếu cổng 4177 bận, chọn một cổng trống và đặt cả `PORT` lẫn URL frontend tương ứng. Kiểm tra backend qua `/api/ping` và `/graphql`. Khi triển khai, dùng proxy cùng origin hoặc cấu hình URL API và asset của môi trường đích.

## Dữ liệu trên thiết bị và tài khoản

Bản nháp Team Builder, Catch Tracker và yêu thích của khách lưu trên trình duyệt. Dashboard đọc đội của tài khoản và yêu thích đã đăng nhập từ API. Khi chỉnh bản nháp, đội tài khoản vẫn giữ dữ liệu đã lưu trước đó.

## Kiểm tra

Frontend chạy `npm run lint`, `npm test` và `npm run build`. Backend chạy `npm test` và `npm run build`. Chạy `git diff --check` ở thư mục gốc. Dùng database và tài khoản tạm cho các bài kiểm tra thao tác ghi.

- [Design system](docs/DESIGN_SYSTEM.md)
- [Quy ước UI và UX](docs/UI_UX_GUIDELINES.md)
- [Redesign và kiểm tra phát hành](docs/REDESIGN_PLAN.md)

- [Bảo mật](docs/SECURITY.md)
- [Triển khai và rollback](docs/DEPLOYMENT.md)
- [Danh sách kiểm tra phát hành](docs/RELEASE_CHECKLIST.md)

- [Ghi chú bản RC đề xuất](docs/RELEASE_NOTES.md)

### Kiểm kê và đồng bộ Pokémon

Xem [quy trình đồng bộ và import](docs/DATA_SYNC.md), [báo cáo PostgreSQL](docs/DATABASE_AUDIT.md) và [ma trận walkthrough](docs/WALKTHROUGH_COVERAGE.md). Công cụ hỗ trợ kiểm kê chỉ đọc, lập phương án bổ sung Ability và import chương theo game/ngôn ngữ lên cơ sở dữ liệu cô lập. Legacy seed bị khóa mặc định.
