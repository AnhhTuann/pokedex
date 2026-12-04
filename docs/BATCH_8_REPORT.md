# Batch 8 — Kết quả diễn tập migration

Đã hoàn thành backup chỉ đọc, phục hồi PostgreSQL 15 cô lập, lập chênh lệch, chạy catalog và thử CMS trong giao dịch hoàn tác. **Bản phục hồi đạt diễn tập trong phạm vi đã chạy. Chưa sẵn sàng ghi database ứng dụng.** Chủ dự án đã cho phép chuẩn bị và diễn tập cô lập.

| Hạng mục | Kết quả |
| --- | --- |
| Backup và phục hồi | Dump ứng dụng khớp fingerprint của 18 bảng sau khi phục hồi. Dump preview cũng được phục hồi độc lập để đối chiếu. |
| Catalog | Thêm 818.458 hàng, cập nhật 2.308 hàng. Có 817.637 hàng trong 10 bảng identity, lịch sử và tham chiếu mới. Đối chiếu hai phía theo khóa đã ánh xạ khớp. Chạy lại 0 thay đổi. |
| Toàn vẹn | 29 khóa ngoại validated, 28 ràng buộc khóa chính/unique, 44 unique index hợp lệ, 0 index không hợp lệ. |
| Dữ liệu ứng dụng | 2 tài khoản, 1 team, 4 team slot, 0 favorite và 795 bài CMS khớp fingerprint ban đầu. Ứng dụng có 0 lượt ghi trong Batch 8. |
| CMS | Lập plan 1.284 draft. Diễn tập 50 cập nhật và 106 bản chèn đủ điều kiện. Chạy lại 0. Rollback trả 795 bài về đúng bản chụp. |
| QA | 58 unit test, 7 integration test, hai build, frontend lint, Chromium desktop/tablet/mobile và `git diff --check` đạt. |

Hai sai khác catalog cần quyết định trước khi nhắm tới parity với preview gồm 10 mục Kalos Central dư và cạnh tiến hóa Phione → Manaphy. Bản diễn tập giữ các hàng này theo phạm vi phi phá hủy. Plan CMS còn 1.120 draft bảo trì và 14 vị trí khóa biên tập. Phê duyệt CMS cần quyết định riêng.

[Inventory và kế hoạch](BATCH_8_MIGRATION_PLAN.md) · [Backup và khôi phục](BATCH_8_BACKUP_ROLLBACK.md) · [CMS](BATCH_8_CMS_SYNC_REPORT.md) · [QA](BATCH_8_QA_REPORT.md)

## Preflight đồng bộ cuối

Đã tạo backup mới, xác minh 18 bảng và thử đúng gói catalog gồm 11 chỉnh sửa bổ sung trên bản phục hồi mới. Đích ứng dụng vẫn chỉ đọc. Xem SHA, số hàng và điều kiện phê duyệt trong [báo cáo đồng bộ cuối](FINAL_SYNCHRONIZATION_REPORT.md).

## Kết quả ghi ứng dụng đã được duyệt

Gói cuối đã áp dụng vào database cục bộ và khớp bản diễn tập có bổ sung 11 dòng gỡ đã duyệt. CMS áp dụng 50 cập nhật và 106 chèn theo phê duyệt riêng. Xem số liệu thực thi, thời gian và rollback tại [báo cáo đồng bộ cuối](FINAL_SYNCHRONIZATION_REPORT.md#kết-quả-trên-database-ứng-dụng).
