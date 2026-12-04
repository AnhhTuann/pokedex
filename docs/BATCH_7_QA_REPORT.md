# Batch 7G — Kết quả QA

Ngày 2026-12-04. Chạy từ hai package độc lập bằng Node.js 22.23.5. Log lệnh và ảnh nằm tại `~/.local/state/pokedex-batch2d-preview/batch7-20261204` và `../batch-7` tính từ thư mục QA.

| Lệnh hoặc kiểm tra | Kết quả |
| --- | --- |
| Frontend `npm ci`, `npm run lint`, `npm run build` | Đạt. Vite cảnh báo chunk chính 611,51 kB trước gzip. |
| Frontend `npm test` | 24/24 đạt, gồm tên hiển thị, luật tính damage và Team Builder. |
| Backend `npm ci`, `npx prisma generate`, `npm run build` | Đạt. Backend dùng build TypeScript để kiểm kiểu. |
| Backend `npm test` | 31/31 đạt. |
| Backend `npm run test:integration` | 1/1 đạt trên PostgreSQL loopback dùng một lần, tạo từ schema preview sạch. |
| Backend `node --import tsx --test tests/canonical-read.integration.ts` | 6/6 đạt với cờ đọc versioned, lịch sử và canonical trên preview. |
| GraphQL preview | 153 số Pokédex Kalos Central, 12 số đã sửa và 10 loài dư đã loại khỏi scope đều khớp plan. Master Ball trả pocket `pokeballs`. |
| Chromium, 1.440 / 820 / 390 px | Đạt luồng chi tiết Alolan Raticate, Mega Charizard X, Pikachu (Original Cap), hai theme. Kiểm desktop cho Move, Item, Ability, Nature và Location. |
| Chromium chức năng | Team Builder chặn chiêu trùng, đọc move và Ability đã lưu từ draft ở Yellow. Damage Calculator hiển thị roll và trạng thái Eviolite ngoài phạm vi, kiểm cả hai theme tại ba độ rộng. |
| PostgreSQL và Git | 29/29 khóa ngoại validated. `git diff --check` đạt. |

Lượt chạy lại HTTP trên cùng fixture từng lỗi do test để lại Pokémon mẫu cho Red. Lượt cuối dùng fixture mới. Canonical-read ban đầu thiếu `POKEDEX_GAME_DATA_READS=1`; bật đúng cấu hình preview thì cả sáu test đạt. Chromium chỉ kiểm các luồng được liệt kê.

## Import, chạy lại và rollback

| Plan | Apply | Apply lại | Rollback | Rollback lại | Apply cuối |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kalos Central | 22 | 0 | 22 | 0 | 22 |
| Item pocket | 2.000 | 0 | 2.000 | 0 | 2.000 |

So byte-for-byte toàn bộ bản xuất Pokémon và DexEntry cho Kalos Central, cùng toàn bộ Item cho pocket. Bản rollback trùng baseline và bản apply cuối trùng lần apply đầu. Cả hai plan chạy giao dịch serializable. Kalos dùng lệnh `node --import tsx scripts/repair-kalos-central-dex.ts --apply <plan> <sha256>` và `--rollback` trên preview đã xác minh. Plan và log ngoài Git ở `~/.local/state/pokedex-batch2d-preview/batch-7-data`. SQL Item pocket và hồ sơ apply ở thư mục QA.

## Xác minh lượt chốt Batch 7

Log mới và ảnh chụp ở `~/.local/state/pokedex-batch2d-preview/batch7-finalization`.

| Lệnh hoặc kiểm tra | Kết quả |
| --- | --- |
| Backend `npm ci`, `npx prisma generate`, `npm run build`, `npm test` | Đạt, 31/31 unit test. |
| Frontend `npm ci`, `npm run lint`, `npm test`, `npm run build` | Đạt, 27/27 unit test. Ba test mới kiểm stat/type lịch sử, dãy roll Platinum và Flash Fire trong Black. |
| Backend `npm run test:integration` | 1/1 đạt trên fixture PostgreSQL loopback sạch. |
| Backend `node --import tsx --test tests/canonical-read.integration.ts` | 6/6 đạt. Kiểm thêm hai shiny URL qua crosswalk và Bicycle không cầm được. |
| Chromium | Modern estimate, Platinum và Black hoạt động ở 1.440, 820 và 390 px, cả hai theme. |
| PostgreSQL và Git | Số hàng cả 28 bảng giữ nguyên, 29/29 khóa ngoại validated. `git diff --check` đạt. |

Plan artwork và genus SHA-256 `387299fb400a96492defc4053c6c4a1ba3139bf232d377264192fe535af6f8d3`. Số hàng qua apply, apply lại, rollback, rollback lại và apply cuối lần lượt **4, 0, 4, 0, 4**. Snapshot toàn bộ Pokémon và Variety của lượt rollback trùng baseline từng byte. Snapshot sau lần apply cuối trùng lượt apply đầu. Vite cảnh báo chunk Calculator vượt 500 kB trước gzip sau khi thêm thư viện.

## Nghiệm thu dựa trên rủi ro

Tái sử dụng build, frontend lint, 58 unit test, 7 integration test, Chromium và hồ sơ rollback của lượt chốt. Kiểm tra mới dùng giao dịch chỉ đọc trên preview đã xác minh loopback. PostgreSQL ghi nhận 29 khóa ngoại đã validate, 0 chưa validate, 6.985 DexEntry, 0 Item pocket trống, 117.579 encounter theo version và 665.810 learnset. Hai shiny URL đã nhập vẫn hiện diện theo đúng public ID. `/api/ready` trả `ready: true` và `git diff --check` đạt. Không phát hiện lỗi nghiêm trọng, hỏng dữ liệu hoặc hồi quy chức năng trong phạm vi kiểm tra và bằng chứng được tái sử dụng. [Phạm vi được hoãn](BATCH_7_MAINTENANCE_BACKLOG.md)
