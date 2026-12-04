# Batch 7 — Checkpoint 2026-12-04

Batch 7 đã đóng để tiếp tục phát triển theo nghiệm thu dựa trên rủi ro của chủ dự án. Coverage dữ liệu và cơ chế vẫn còn các mục bảo trì.

| Phạm vi | Kết quả |
| --- | --- |
| 7A | Kiểm số hàng cả 28 bảng, 29 khóa ngoại và các sai khác theo snapshot. |
| 7B–7C | Điền 2.000 Item pocket. Sửa 12 số Kalos Central và gỡ 10 dòng dư tạo từ seed Z-A. DexEntry 6.995 → 6.985, Kalos Central 163 → 153. |
| 7D | Tên hiển thị dùng chung, rà 1.354 Pokémon và 329 Variety, kiểm 4.913 đường dẫn artwork đã lưu. API giữ slug và ID. |
| 7E | Đối chiếu coverage theo bản game và phân biệt trường thiếu nguồn. Coverage lịch sử vẫn mở. |
| 7F | Team Builder đối chiếu tên trong draft với bằng chứng game và chặn chiêu trùng. Damage Calculator hiệu chỉnh làm tròn, sát thương tối thiểu, phòng thủ đặc biệt hệ Rock trong Sandstorm và phòng thủ dùng cho Psyshock, Psystrike, Secret Sword. Cơ chế không mô phỏng được có nhãn phạm vi. |
| 7G | Build, frontend lint, 55 unit test, 7 integration test, Chromium, đối chiếu DB, apply lại và rollback đạt. |

Mã thay đổi chính ở `repair-kalos-central-dex.ts`, `seed.ts`, các helper tên hiển thị, bề mặt catalog, `teamLegality.ts`, `damageCalc.ts` và test tương ứng. Không đổi layout, stylesheet hoặc dữ liệu tài khoản. Thay đổi dữ liệu chỉ áp dụng vào PostgreSQL preview. Không có commit, push hoặc deploy.

Encounter hiện đại và DLC, bốn bộ artwork và các giới hạn lịch sử hoặc luật đội hình được chuyển vào backlog bảo trì. [Backlog Batch 7](BATCH_7_MAINTENANCE_BACKLOG.md)

Walkthrough giữ 310 vị trí rà một phần, 810 chờ rà, 14 chờ biên tập và 1.284 seed trên 40 game cùng 6 DLC. Batch 8 cần phê duyệt của chủ dự án.

[Xem inventory](BATCH_7_DATA_INVENTORY.md) · [Coverage](BATCH_7_DATA_COVERAGE.md) · [Chuẩn hóa](BATCH_7_NORMALIZATION_REPORT.md) · [QA và rollback](BATCH_7_QA_REPORT.md)

## Lượt chốt và quyết định Batch 8

- Damage Calculator dùng `@smogon/calc@0.11.0` cho singles có dữ liệu tại Platinum, HeartGold, SoulSilver, Black, White, Black 2 và White 2. Các lựa chọn theo game đọc learnset, thông số Move và Ability assignment từ preview. Base stat, type và phép tính theo Gen IV/V lấy từ thư viện. Team Builder sửa nhận diện pocket `key` và `key-items`. [Smogon Damage Calculator](https://github.com/smogon/damage-calc)
- Điền hai ảnh shiny và hai genus theo crosswalk đã xác minh. Giữ toàn bộ số hàng. Kết quả mới có 58 unit test, 7 integration test và Chromium ở ba độ rộng. [QA lượt chốt](BATCH_7_QA_REPORT.md#xác-minh-lượt-chốt-batch-7)

**Đóng Batch 7 cho phát triển tiếp.** Kiểm tra tập trung trên preview khớp mốc dữ liệu và QA đã đạt. Không phát hiện blocker nghiêm trọng trong phạm vi kiểm tra. Batch 8 sẵn sàng về điều kiện tiếp nối và vẫn chờ chủ dự án phê duyệt bắt đầu. [QA nghiệm thu](BATCH_7_QA_REPORT.md#nghiệm-thu-dựa-trên-rủi-ro)
