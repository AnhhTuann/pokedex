# Batch 9 — Bảo mật

Kiểm tra chạy trên preview, clone và fixture PostgreSQL cục bộ. Dữ liệu đăng ký và phân quyền thử nghiệm chỉ nằm trong fixture.

| Kiểm tra | Bằng chứng |
| --- | --- |
| Auth, JWT, phân quyền và phân tách tài khoản | Unit test kiểm token giả, hết hạn, sai thuật toán và thiếu expiry. Suite HTTP kiểm tài khoản, truy cập team, admin và reject anonymous. Chromium xác nhận đăng ký, lỗi đăng nhập, đăng nhập đúng và quyền Admin CMS. |
| Giới hạn GraphQL và đầu vào | Unit test policy và HTTP kiểm complexity, validation, payload quá lớn, introspection và lỗi chuẩn hóa. Fixture trả HTTP 429 và Retry-After. Giới hạn cấu hình là 180 yêu cầu mỗi phút, cửa sổ đo đã có traffic QA. |
| CORS, header và lỗi | Suite HTTP chạy production, xác nhận origin được phép, origin ngoài danh sách, header an ninh và không trả stack trace cho lỗi kiểm thử. |
| SQL và CMS | Rà truy vấn runtime dùng API Prisma hoặc mẫu SQL tham số hóa, không thấy `$queryRawUnsafe` hoặc `$executeRawUnsafe` trong backend runtime. Chromium xác nhận sanitizer giữ heading và loại form, iframe, inline style. Thử preimage CMS lệch bị chặn. |
| Dependency | `npm audit --json` trả 0 advisory ở cả hai package tại thời điểm QA. |

Không phát hiện lỗi nghiêm trọng hoặc mức cao trong phạm vi đã kiểm. Kiểm tra này không bao gồm đánh giá xâm nhập, tải đối kháng hoặc xác minh cấu hình host sản xuất. Vẫn cần kiểm JWT secret, proxy tin cậy, HTTPS, CORS đúng domain và URL API/asset của bản build trước release. [Checklist](RELEASE_READINESS.md)
