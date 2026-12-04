# Điểm tiếp tục sau Batch 7

## Checkpoint 2026-12-04

Mốc phát triển đã nghiệm thu trên PostgreSQL preview `pokedex-batch2d-preview`, tại `127.0.0.1:55439/pokedex_security_test`. Dùng [báo cáo Batch 7](BATCH_7_REPORT.md), [coverage theo nguồn](BATCH_7_DATA_COVERAGE.md) và [manifest](batch-2-progress.json) để xác định phần việc còn lại.

Hồ sơ máy đọc, lệnh kiểm và log QA ở `~/.local/state/pokedex-batch2d-preview/batch7-20261204`. Snapshot và hồ sơ import Batch 2F đã xác minh nằm ở thư mục cha. Kiểm tra biên nhận trước mỗi lần apply và tiếp tục từ phần còn thiếu. [Quy trình nhập](DATA_SYNC.md)

Walkthrough đã được chủ dự án chấp nhận để tiếp tục phát triển trên preview. Backlog bảo lưu 310 vị trí rà một phần, 810 chờ rà, 14 chờ quyết định biên tập và 1.284 seed đã đồng bộ cho 40 game, 6 phạm vi DLC. Lượt này chỉ ghi nhận số hàng Walkthrough, không mở nội dung hay ledger từng chương. [Backlog Walkthrough](WALKTHROUGH_MAINTENANCE_BACKLOG.md)

Batch 8 cần chủ dự án phê duyệt.

## Lượt chốt Batch 7

Ảnh shiny và genus đã áp dụng trên preview. Hồ sơ, plan đã kiểm và log mới ở `~/.local/state/pokedex-batch2d-preview/batch7-finalization`. Kiểm [backlog Batch 7](BATCH_7_MAINTENANCE_BACKLOG.md) và [QA lượt chốt](BATCH_7_QA_REPORT.md#xác-minh-lượt-chốt-batch-7) trước lần nhập tiếp theo. Batch 7 đã đóng để tiếp tục phát triển. Các giới hạn đã được chủ dự án chấp nhận hoãn. Batch 8 sẵn sàng tiếp nối sau khi chủ dự án phê duyệt bắt đầu.

## Batch 8 — Đã hoàn thành diễn tập cô lập

Chủ dự án đã cho phép chuẩn bị và diễn tập Batch 8. Backup, bản phục hồi, plan khóa SHA và log QA ở `~/.local/state/pokedex-batch8-rehearsal`. [Kết quả Batch 8](BATCH_8_REPORT.md)

Catalog trên clone đối chiếu được theo khóa và chạy lại 0 thay đổi. CMS chỉ thử trong giao dịch hoàn tác. Hai chênh lệch giữ lại là 10 mục Kalos Central dư và cạnh Phione → Manaphy. Trước bước ghi ứng dụng cần chốt xử lý chênh lệch, xác nhận đích và cửa sổ ghi, backup mới, phê duyệt SQL/catalog và đường lui. CMS cần phê duyệt riêng. [Danh sách phê duyệt](BATCH_8_MIGRATION_PLAN.md#phê-duyệt-cần-có-trước-ghi-ứng-dụng)

Batch 9 chờ chỉ đạo.

## Batch 9 — QA đã xác minh

Chế độ Calculator mặc định tải engine lịch sử khi cần. Hồ sơ QA ở `~/.local/state/pokedex-batch9`. Lượt cuối đạt trên preview, clone và fixture cô lập. Đủ điều kiện tiếp tục phát triển. Diễn tập migration đạt và quyền ghi thật vẫn chờ phê duyệt. Chưa đủ điều kiện production release. Dùng [checklist phát hành](RELEASE_READINESS.md) và [báo cáo Batch 9](BATCH_9_REPORT.md) cho quyết định tiếp theo.

## Đồng bộ cuối — Đã xác minh trên ứng dụng

Catalog và 156 vị trí CMS được duyệt đã đồng bộ vào `localhost:5432/pokedex`. Kết nối database trở lại bình thường lúc 12:59:41 ICT ngày 2026-12-04. API và Chromium trên ứng dụng đã đồng bộ đạt phạm vi kiểm. [Kết quả, SHA và đường lui](FINAL_SYNCHRONIZATION_REPORT.md)

Giữ 14 vị trí CMS khóa và toàn bộ [backlog Walkthrough](WALKTHROUGH_MAINTENANCE_BACKLOG.md), [backlog Batch 7](BATCH_7_MAINTENANCE_BACKLOG.md). Đợt này chỉ áp dụng cho ứng dụng cục bộ. Các đích và phạm vi xuất bản khác cần phê duyệt riêng.

## Hợp nhất Pokédex V2

Nhánh `feature/backend-security` nối tiếp `main` cục bộ. Worktree cô lập xác minh hợp nhất fast-forward và bản ứng viên Batch 1–9. Giữ các backlog trên cùng với báo cáo đồng bộ cuối. Xem [kết quả kiểm tra và checklist production](RELEASE_READINESS.md#cổng-push-và-triển-khai-production).

Chủ dự án đã cho phép push `main`. Push vẫn chờ người có quyền dashboard kiểm tra và chặn tự deploy trên Vercel và Render theo checklist phát hành. Ghi lại SHA đang phục vụ và giữ các tích hợp ở chế độ thủ công cho đến khi có lệnh triển khai. Khi có xác nhận, fetch lại, kiểm diff và ancestry, push bình thường rồi so SHA và lịch sử deployment của cả hai host. Deploy và migration production thực hiện trong đợt được duyệt riêng.
