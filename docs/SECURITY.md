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

Apollo Server **5.5.2**, adapter **@as-integrations/express4 1.1.2**, Express **4.22.3**. Apollo 5 yêu cầu Node.js ≥20 và GraphQL.js ≥16.11.0. CI kiểm Node.js 22. [Hướng dẫn chính thức](https://www.apollographql.com/docs/apollo-server/migration)

| Mục baseline | Phân loại và điều kiện | Kết quả |
| --- | --- | --- |
| `@apollo/server@4.13.0` | Trực tiếp runtime. XS-Search liên quan đến điều kiện trình duyệt với request đọc. Xác thực của ứng dụng dùng bearer, danh mục công khai. | 5.5.2, bỏ cảnh báo cũ. [Advisory](https://github.com/advisories/GHSA-9q82-xgwf-vj6h) |
| `@graphql-tools/schema@9.0.19`, `merge@8.4.2`, `utils@9.2.1` | Bắc cầu qua Apollo. Cảnh báo merge cũ đòi dữ liệu không tin cậy vào utility. Ứng dụng ghép SDL và resolver tĩnh tại startup. | Schema 10.1.1, merge 9.2.4 và utils 12.0.1. Cảnh báo cũ hết. [Advisory](https://github.com/advisories/GHSA-7mx3-vvmw-hjmv) |
| `uuid@9.0.1` | Bắc cầu runtime qua Apollo 4. Advisory liên quan các hàm UUID với bộ đệm caller cung cấp. Không tìm thấy ứng dụng gọi API đó. | Rời cây Apollo khi nâng lên 5.5.2. [Advisory](https://github.com/advisories/GHSA-w5hq-g745-h8pq) |
| `qs@6.14.2` | Bắc cầu runtime qua Express. Advisory bao gồm xử lý query lồng nhau và stringify với cấu hình comma. Ứng dụng chỉ dùng query đơn giản cho REST và JSON cho body. | Express 4.22.3 dùng qs 6.16.2. Query parser đặt thành simple. [Advisory](https://github.com/advisories/GHSA-4mjr-xmp4-gh2g) |
| `esbuild@0.27.7` | Bắc cầu dev qua tsx. Điều kiện advisory là development server trên Windows. | tsx 4.23.15 dùng esbuild 0.28.2. [Advisory](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr) |

**Còn mở** một cảnh báo high runtime mới, `@graphql-tools/utils@12.0.1` qua Apollo 5. Nó liên quan đến việc ghép kết quả GraphQL incremental có path do nguồn không tin cậy cung cấp. Ứng dụng dùng GraphQL 16, schema cục bộ và không cấu hình gateway hay chuyển tiếp kết quả incremental từ upstream. Chưa chứng minh khả năng khai thác qua API, và đánh giá này không thay thế bản vá. Bản vá 12.0.2 nằm ngoài dải được Apollo 5.5.2 khai báo. Cần bản Apollo tương thích và kiểm thử lại trước phát hành. [Advisory](https://github.com/advisories/GHSA-c4qx-w738-7hr3)
