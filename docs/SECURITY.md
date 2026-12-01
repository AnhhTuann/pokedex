# Bảo mật backend Pokédex

## Kiểm soát đang áp dụng

| Khu vực | Hiện trạng |
| --- | --- |
| JWT | HS256, chữ ký từ `JWT_SECRET` tối thiểu 32 ký tự, hạn 7 ngày. Token thiếu hạn, quá tuổi, sai chữ ký, sai thuật toán hoặc có ID không hợp lệ bị từ chối. |
| Mật khẩu | bcrypt cost 12. Đăng ký yêu cầu ít nhất 8 ký tự và tối đa 72 byte UTF-8. Đăng nhập giữ tương thích với hash cũ và dùng phép so sánh bcrypt với hash dự phòng khi tài khoản vắng mặt. Ràng buộc unique xử lý đăng ký đồng thời. |
| Phân quyền | `myFavorites`, `myTeam`, `toggleFavorite` và `saveTeam` lấy ID từ JWT. Ghi CMS, đồng bộ và `checkUpdates` kiểm role hiện tại trong database. |
| HTTP | Helmet, CORS allowlist, CSRF của Apollo, production tắt introspection/landing page. Tra cứu dự phòng qua PokéAPI có ngân sách 5 giây. GraphQL 1 MiB, yêu cầu tạo phiên tải xuống 3 MiB, dữ liệu giải mã tối đa 2 MiB. API GraphQL và tải xuống có `Cache-Control: no-store`. |
| Tần suất | 180 request GraphQL/phút/IP, 10 mutation login hoặc register/phút/IP, 20 request tạo phiên tải xuống/phút/IP. Giới hạn theo tiến trình. Chặn phát nhiều mutation xác thực trong một operation. |
| GraphQL | Tối đa 5.000 token parse, 12 tầng trường, 240 lượt chọn mở rộng và 240 điểm theo chi phí trường gốc. Fragment được tính mỗi lần mở rộng. HTTP batching tắt. Lỗi nội bộ trả thông báo chung, không trả stack trace. |
| PostgreSQL | Ghi yêu thích và đội dùng transaction với khóa hàng người dùng. Xóa yêu thích đi theo FK thực của Pokémon, tránh nhầm PK với số Pokédex. Đổi đội dùng danh sách ID ổn định và ghi nguyên tử. |

Giới hạn hiện tại không thay cho rate limit dùng chung trên nhiều replica. Giữ reverse proxy trực tiếp là điểm vào duy nhất khi bật `TRUST_PROXY_HOPS`, ghi đè header chuyển tiếp tại proxy và kiểm tra giới hạn tại staging. Giám sát 429, độ trễ GraphQL, lỗi DB và dung lượng tiến trình. Mức chi phí GraphQL dựa trên hình dạng operation, nên cần cân chỉnh theo kích thước dữ liệu thực. Hạn chế quyền DB của tài khoản runtime và quyền admin ứng dụng.

## Audit phụ thuộc

Apollo Server **5.5.2**, adapter **@as-integrations/express4 1.1.2**, Express **4.22.3**. Apollo 5 yêu cầu GraphQL.js ≥16.11.0. Backend của dự án yêu cầu Node.js ≥22.15.0 để dùng bản vá GraphQL Tools. CI dùng Node.js 22 và kiểm tra engine khi cài. [Hướng dẫn chính thức](https://www.apollographql.com/docs/apollo-server/migration)

| Mục baseline | Phân loại và điều kiện | Kết quả |
| --- | --- | --- |
| `@apollo/server@4.13.0` | Trực tiếp runtime. XS-Search liên quan đến điều kiện trình duyệt với request đọc. Xác thực của ứng dụng dùng bearer, danh mục công khai. | 5.5.2, bỏ cảnh báo cũ. [Advisory](https://github.com/advisories/GHSA-9q82-xgwf-vj6h) |
| `@graphql-tools/schema@9.0.19`, `merge@8.4.2`, `utils@9.2.1` | Bắc cầu qua Apollo. Cảnh báo merge cũ đòi dữ liệu không tin cậy vào utility. Ứng dụng ghép SDL và resolver tĩnh tại startup. | Schema 10.1.1, merge 9.2.4 và utils 12.0.2. Cảnh báo cũ hết. [Advisory](https://github.com/advisories/GHSA-7mx3-vvmw-hjmv) |
| `uuid@9.0.1` | Bắc cầu runtime qua Apollo 4. Advisory liên quan các hàm UUID với bộ đệm caller cung cấp. Không tìm thấy ứng dụng gọi API đó. | Rời cây Apollo khi nâng lên 5.5.2. [Advisory](https://github.com/advisories/GHSA-w5hq-g745-h8pq) |
| `qs@6.14.2` | Bắc cầu runtime qua Express. Advisory bao gồm xử lý query lồng nhau và stringify với cấu hình comma. Ứng dụng chỉ dùng query đơn giản cho REST và JSON cho body. | Express 4.22.3 dùng qs 6.16.2. Query parser đặt thành simple. [Advisory](https://github.com/advisories/GHSA-4mjr-xmp4-gh2g) |
| `esbuild@0.27.7` | Bắc cầu dev qua tsx. Điều kiện advisory là development server trên Windows. | tsx 4.23.15 dùng esbuild 0.28.2. [Advisory](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr) |

**CVE-2026-114604 đã được xử lý trong cây cài đặt.** Advisory ảnh hưởng utils 10.10.1 đến 12.0.1 và vá ở 12.0.2. Apollo 5.5.2 vẫn là bản mới nhất quan sát trên npm, với dải khai báo loại trừ 12.0.2 để duy trì tương thích Node 20. Bản vá phụ thuộc `@whatwg-node/promise-helpers@2`, yêu cầu Node ≥22.15.0. Override chỉ áp dụng dưới `@apollo/server`. Kiểm thử cài sạch với engine strict, build, HTTP trên PostgreSQL và browser production build đã dùng Node 22.23.5. Kiểm tra cây cài đặt xác nhận Apollo, schema và merge cùng dùng utils 12.0.2. Khi Apollo hỗ trợ bản vá trong dải chính thức, bỏ override và chạy lại toàn bộ kiểm thử. [Advisory](https://github.com/advisories/GHSA-c4qx-w738-7hr3) · [Apollo changelog](https://github.com/apollographql/apollo-server/blob/main/packages/server/CHANGELOG.md)

Rà soát source cho thấy ứng dụng dùng executable schema cục bộ, GraphQL 16 và không nhận kết quả incremental từ upstream để ghép lại. Đây là kết luận về đường đi dữ liệu đã kiểm tra, không phải kết luận về toàn bộ hệ thống. `npm audit` và `npm audit --omit=dev` báo **0** ở cả frontend và backend trong lần xác minh RC. Security gate vẫn chạy đầy đủ.
