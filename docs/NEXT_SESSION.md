# Điểm tiếp tục Walkthrough

Preview PostgreSQL `pokedex-batch2d-preview` tại `127.0.0.1:55439/pokedex_security_test` hiện có 1.236 hàng. Trong đó 1.224 vị trí khớp bản thảo seed hiện hành. CMS ứng dụng vẫn có đủ 795 hàng ban đầu và snapshot trước/sau cùng SHA-256. [Báo cáo tổng kết](FULL_WALKTHROUGH_REPORT.md)

## Quyết định cần biên tập viên

1. Duyệt bài chính cho Gold 249/254, Silver 547/549, Crystal 156/159 ở vị trí vi 12/13. Các ID còn lại trong sáu cặp phải được bảo toàn. So nội dung đề xuất tiếng Việt với bài tiếng Anh và duyệt cách truy cập bài đồng vị trí. Đã tạo bản thảo và dry-run có xung đột trong các thư mục `{gold,silver,crystal}-vi-12-13-editorial`. [Đối soát CMS](WALKTHROUGH_CMS_CONFLICTS.md)
2. Duyệt đổi thứ tự Sword 6–9. Dùng `sword-gym-order-proposal-after-review.json` với tám preview ID, vị trí đề xuất, SHA gốc và SHA sau khi sửa. Kiểm đối chiếu vị trí và giữ ID trước khi thử trên preview.
3. Xác định riêng phạm vi các bản lịch sử Green và Blue Nhật. Hai scope có 0 chương vi/en và chưa có trong registry. Cần nguồn đúng phiên bản và outline song ngữ trước khi triển khai.

## Duyệt nội dung và vận hành

- Báo cáo máy đọc liệt kê 250 chương đã rà soát mục tiêu và các vị trí đã chặn. Xác minh dữ kiện còn lại bằng nguồn riêng theo phiên bản. Giữ nguyên bản đã duyệt và chỉ phát hành plan mới cho lỗi có bằng chứng. [Tiêu chuẩn nội dung](WALKTHROUGH_CONTENT_GUIDELINES.md) · [Kết quả QA](WALKTHROUGH_FINAL_QA.md)
- Lưu state ngoài Git tại `~/.local/state/pokedex-batch2d-preview/finalization`. `current-audit.json` có từng vị trí và hash. `preview-final.json`, `application-cms-final.json`, `cms-id-crosswalk-final.json`, `receipts.json` và `import-runs.json` là hồ sơ đối soát của lượt này.
- Nếu cần lặp lại audit, vào `pokedex-backend`, nạp profile preview đã xác minh, rồi chạy `POKEDEX_VERSIONED_ENCOUNTER_READS=1 node --import tsx scripts/audit-walkthrough.ts <application-cms-readonly.json> <receipts-preview.json> <state-directory>`. Giữ đầu ra ngoài Git. [Khởi động preview](LOCAL_DATA_PREVIEW.md)
- Mọi thay đổi tương lai sử dụng workflow plan/SHA và chọn ID hoặc vị trí rõ ràng. Giữ plan và before/after. Với 783 ứng viên cập nhật và 441 ứng viên thêm mới ở CMS ứng dụng, cần phê duyệt riêng sau khi đóng phần dữ kiện và biên tập liên quan. [Quy trình nhập và hoàn tác](DATA_SYNC.md)
