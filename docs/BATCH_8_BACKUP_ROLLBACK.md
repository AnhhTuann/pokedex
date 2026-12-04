# Batch 8 — Backup và khôi phục

Hai dump định dạng custom được tạo bằng `pg_dump --serializable-deferrable` với kết nối chỉ đọc. File có quyền 0600, lưu cùng `SHA256SUMS` ngoài Git trong `~/.local/state/pokedex-batch8-rehearsal`. Backup đầy đủ chứa dữ liệu tài khoản và CMS, vì vậy log chia sẻ chỉ dùng số hàng và fingerprint.

| Backup | SHA-256 |
| --- | --- |
| `application.dump` | `4d9271f8b459c070c06636faaa49576fa6530e7bf83b0ce459667532b653914c` |
| `preview.dump` | `1799cf85367d250daeada4b5719d1d263a7b60059555329f7836729367861fc8` |

Khôi phục cả hai bằng `pg_restore --single-transaction --exit-on-error` vào hai database riêng trong cụm PostgreSQL 15 cô lập. So sánh fingerprint toàn bảng của ứng dụng và preview với bản phục hồi. Ứng dụng được đối chiếu thêm sau diễn tập và khớp bản ban đầu. Dump là backup ở cấp database, cần xác minh riêng cấu hình cụm, role/grant và lưu trữ artwork trước mọi lần chuyển đích thật.

## Đường lui đã thử

Catalog chạy trong giao dịch serializable. Lượt ép rollback trả dữ liệu của cả 18 bảng gốc khớp bản phục hồi. Lượt commit tiếp theo chỉ vào clone. Sequence dùng `nextval` có thể tiến dù giao dịch hủy, nên kiểm tra rollback catalog xác nhận schema và dữ liệu logic, còn bản dump gốc giữ trạng thái sequence của nguồn. Sau commit, dùng backup đã xác minh để dựng instance phục hồi riêng, kiểm fingerprint, quyền kết nối và API rồi mới cân nhắc chuyển kết nối. Không đè database đang nhận traffic bằng lần restore thử nghiệm.

CMS có đường lui riêng. Diễn tập thử sửa lệch preimage, chạy cập nhật/chèn, chạy lại và rollback trong cùng giao dịch. Bản xuất toàn bộ 795 bài khớp từng dòng sau rollback, gồm ID và toàn bộ trường nội dung.
