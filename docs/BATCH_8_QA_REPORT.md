# Batch 8 — QA bản phục hồi

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| SHA-256 dump và restore | 2/2 dump hợp lệ. Fingerprint 18 bảng ứng dụng và 28 bảng preview khớp bản phục hồi tương ứng. |
| Catalog và checksum dữ liệu | 10 bảng bổ sung có 817.637 hàng. `EXCEPT ALL` sau ánh xạ khóa có 0 dòng lệch ở mỗi bảng. Chạy lại catalog có 0 thay đổi. Rollback khớp fingerprint 18 bảng gốc. |
| Ràng buộc | 29 khóa ngoại validated, 28 ràng buộc khóa chính/unique. 44 unique index hợp lệ, 0 index invalid. |
| Dữ liệu ứng dụng | 2 User, 1 Team, 4 TeamSlot, 0 UserPokemon, 795 Walkthrough và 0 hàng lịch sử Prisma giữ nguyên fingerprint. User bao gồm trường xác thực và role. Catch Tracker, Team Builder draft, token trình duyệt và theme thuộc lưu trữ trình duyệt theo mã hiện tại. |
| Backend `npm run build`, `npm test` | Đạt, 31/31 unit test. Tái sử dụng kết quả Prisma generate của Batch 7 với Prisma schema hiện hành. |
| Backend `npm run test:integration` | 1/1 đạt trên fixture schema-only cô lập, ngoài bản phục hồi có dữ liệu thật. |
| Backend `node --import tsx --test tests/canonical-read.integration.ts` | 6/6 đạt qua HTTP trên clone đã đồng bộ. |
| Frontend `npm run lint`, `npm test`, `npm run build` | Đạt, 27/27 unit test. Vite vẫn cảnh báo kích thước chunk đã ghi ở Batch 7. |
| Chromium | Catalog, tên form, ảnh, các luồng encyclopedia và Damage Calculator hiện đại/Platinum/Black đạt ở 1.440, 820, 390 px. |
| CMS | 50 cập nhật, 106 chèn; chạy lại 0. Thử preimage lệch bị chặn. Rollback giữ đúng bản chụp 795 bài. |
| `git diff --check` | Đạt. |

Các bản ghi chi tiết ở `~/.local/state/pokedex-batch8-rehearsal`. Fixture HTTP ban đầu gặp lệnh tạo schema public trùng, sau đó dùng schema-only có bỏ câu tạo public mặc định. Lượt Chromium Calculator đầu hết thời gian chờ. Lượt cuối trên dịch vụ cục bộ đang chạy đạt cả ba độ rộng. SQL rehearsal chưa được dùng với hệ thống nhận traffic hoặc dữ liệu ghi đồng thời ngoài clone.
