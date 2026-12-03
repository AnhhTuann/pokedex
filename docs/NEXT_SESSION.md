# Điểm tiếp tục Walkthrough

## Checkpoint audit theo rủi ro

Đạt để tiếp tục phát triển trên preview cô lập. Các đoạn tuyến chính chưa được kiểm sâu và 14 vị trí biên tập vẫn giới hạn phạm vi sử dụng. **NOT READY FOR BATCH 7.**

Đọc `per-chapter.json` và `maintenance-backlog.json` tại `~/.local/state/pokedex-batch2d-preview/bulk-acceptance`. Mốc hiện tại gồm 156 đã nghiệm thu, 310 đã rà một phần, 810 chờ rà, 0 cần sửa và 14 chờ quyết định biên tập. 154 vị trí sửa và 1,284 seed khớp preview. Tiếp tục từ các chi tiết và rủi ro đã ghi trong ledger. [Bảng quyết định chủ dự án](WALKTHROUGH_CMS_CONFLICTS.md#bảng-quyết-định-dành-cho-chủ-dự-án)

**NOT READY FOR BATCH 7.** Fast-track đã đồng bộ 216 cập nhật. Có 50 vị trí Accepted, 186 đã rà còn chi tiết, 1.040 chờ rà và 14 chờ biên tập. Dùng `~/.local/state/pokedex-batch2d-preview/fast-acceptance/per-chapter-final.json` làm điểm tiếp tục. Ưu tiên 738 vị trí chưa rà trong nhóm 934 ban đầu và đóng các điểm mở ở những bản đã sửa. Sáu quyết định Johto và một hoán vị Sword chờ chủ dự án. [Bảng quyết định](WALKTHROUGH_CMS_CONFLICTS.md#bảng-quyết-định-dành-cho-chủ-dự-án)

## Checkpoint trước fast-track

**NOT READY FOR BATCH 7.** Giữ phạm vi audit walkthrough. Lượt 2026-12-03 áp dụng 290 cập nhật và 60 chương mới vào PostgreSQL preview `pokedex-batch2d-preview` tại `127.0.0.1:55439/pokedex_security_test`. Preview có 1.296 hàng ở 1.290 vị trí. Đủ 1.284 seed vi/en khớp nội dung preview. Hai bản xuất chỉ đọc CMS ứng dụng cùng SHA-256 và cùng 795 hàng. [Báo cáo tổng kết](FULL_WALKTHROUGH_REPORT.md)

## Việc tiếp theo

1. Mở `~/.local/state/pokedex-batch2d-preview/resume-20261203/per-chapter.json` và ưu tiên các chương chưa rà độc lập, sau đó đóng các chi tiết chưa đủ bằng chứng ở nhóm đã sửa theo mục tiêu. Tập trung hậu truyện, đội hình, phần thưởng, phiên bản, chất lượng bản dịch và các nhánh tùy chọn DLC liệt kê trong báo cáo nghiệm thu. [Nghiệm thu](WALKTHROUGH_ACCEPTANCE_REPORT.md)
2. Biên tập viên duyệt bài chính Gold 249/254, Silver 547/549, Crystal 156/159 ở vi 12/13, rồi chọn cách duy trì truy cập bài đồng vị trí. Duyệt riêng thứ tự Sword 6–9. Bản thử giữ ID và đã trả lại savepoint. [Hồ sơ CMS](WALKTHROUGH_CMS_CONFLICTS.md)
3. Tiếp tục đối chiếu độ chi tiết của Green và Blue Nhật theo nguồn đúng phiên bản, bắt đầu với encounter, vật phẩm và các cơ chế khác biệt. Các bài đã nhập vào preview và xuất hiện trong bộ chọn.
4. Dùng plan theo SHA và đích đã xác minh cho mọi lần nhập tiếp theo. Lưu plan, bản chụp, kết quả chạy lại và hồ sơ khôi phục ngoài Git. Các thay đổi CMS ứng dụng cần phê duyệt riêng. [Quy trình nhập và hoàn tác](DATA_SYNC.md)

Hồ sơ mới ở `~/.local/state/pokedex-batch2d-preview/resume-20261203`. Hồ sơ gốc ở `~/.local/state/pokedex-batch2d-preview/finalization`. Dùng `pokedex-backend/scripts/audit-walkthrough.ts` với cờ `POKEDEX_VERSIONED_ENCOUNTER_READS=1` và ba đối số là snapshot CMS chỉ đọc, snapshot biên nhận preview và thư mục state gốc chứa các plan. [Khởi động preview](LOCAL_DATA_PREVIEW.md)

## Backlog Batch 7

- Chuẩn hóa tên hiển thị trên toàn frontend cho mọi Pokémon và mọi dạng thay thế và đối chiếu tên chính thức cho dạng vùng, Mega, Gigantamax, Totem, cosplay, cap và dạng thay thế.
- Bỏ dấu gạch nối do slug ở chỗ không thuộc tên chính thức. Giữ dấu gạch nối chính thức và bảo toàn toàn bộ ID, slug chuẩn, URL, đường dẫn ảnh và quan hệ cơ sở dữ liệu.
- Rà tên hiển thị của Move, Ability, Item, Nature và Location.
- Đối soát các thực thể catalog còn thiếu được ghi nhận trong audit walkthrough, dựa trên bằng chứng theo bản game.

Batch 7 chưa bắt đầu.
