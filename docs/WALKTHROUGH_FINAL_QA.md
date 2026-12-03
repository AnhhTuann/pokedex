# QA cuối của walkthrough

## QA audit theo rủi ro

| Kiểm mới | Kết quả |
| --- | --- |
| Prisma generate, backend build, frontend lint và build | Đạt |
| Backend unit và HTTP integration | 31/31 và 1/1 |
| Import và rollback integration | 2/2 |
| Frontend unit | 13/13 |
| Corpus, thực thể và artwork | 1,284 seed khớp preview, 2.592 lượt tham chiếu thực thể, 202 WebP |
| Preview | 154 vị trí cập nhật trong 92 plan, chạy lại từng lô cho 0 thay đổi |
| Chromium | 154/154 vị trí sửa trong 324 vị trí duy nhất kiểm trên Chromium. |
| CMS ứng dụng | 795 hàng xuất chỉ đọc, trùng hash |
| Git diff check | Đạt |

Dùng lại `npm ci` và hồ sơ hoàn tác thứ tự Sword. Các bài kiểm mới lưu ở `~/.local/state/pokedex-batch2d-preview/bulk-acceptance` và thư mục tương ứng của từng lô.

## Kiểm chứng fast-track

| Lệnh hoặc kiểm tra mới | Kết quả |
| --- | --- |
| Backend `npx prisma generate` và `npm run build` | Đạt trên Node 22.23.5 |
| Backend `npm test` | 31/31 |
| Backend `npm run test:integration` | 1/1 trên fixture PostgreSQL 15 loopback sạch |
| Backend `node --import tsx --test tests/walkthrough-review.integration.ts tests/walkthrough-insert.integration.ts` | 2/2 trên fixture loopback riêng, có bảng biên nhận |
| Frontend `npm run lint`, `npm run build`, `npm test` | Đạt, 13/13 test |
| Targeted preview dry-run và apply | 68 plan, 216 cập nhật, 0 chèn, 0 xung đột, gồm kiểm hoàn tác và áp lại trong giao dịch |
| Targeted preview replay sau commit | 0 thay đổi, 216 khớp |
| Audit corpus | 1.284 seed khớp, 2.592 lượt tham chiếu entity, 202 WebP, 513 biên nhận hoạt động khớp nội dung chèn hoặc cập nhật duyệt và 9 biên nhận lịch sử đã hoàn tác |
| CMS ứng dụng | 795 hàng xuất lại chỉ đọc, trùng byte với bản chụp trước. SHA-256 `4ce72039dbb0c4221cf7bec5476131f4ed7eca9506a314ce23e2753556fc69cb` |
| Chromium trên preview thật | 347 vị trí duy nhất, đủ 216 vị trí cập nhật. Kiểm tiêu đề, tóm tắt, đoạn nội dung đầu và điều hướng. Mẫu gồm 390, 820 và 1440 px ở hai theme. Năm timeout ban đầu qua lượt chạy lại. |
| `git diff --check` và `git diff --cached --check` | Đạt |

Dùng lại kết quả `npm ci`, lần thử hoán vị Sword và lượt probe nguồn của checkpoint. Lượt này xác nhận dữ liệu Sword vẫn trùng SHA và audit tổng hợp 1.266 URL tham khảo HTTPS riêng biệt. Việc đối chiếu dữ kiện theo chương theo dõi riêng trong ledger. Nhật ký và bản chụp nằm trong `fast-acceptance` và `fast-acceptance-supplement` ở thư mục state preview.

## Lượt 2026-12-03

| Kiểm tra | Kết quả quan sát |
| --- | --- |
| `npm ci` ở hai package | Đạt trên Node 22.23.5 |
| Backend `npx prisma generate`, `npm run build` | Đạt |
| Backend `npm test` | 31/31 |
| Backend `npm run test:integration` | 1/1 trên PostgreSQL 15 loopback sạch |
| `node --import tsx --test tests/walkthrough-review.integration.ts tests/walkthrough-insert.integration.ts` | 2/2 trên fixture loopback riêng, có schema biên nhận |
| Frontend `npm run lint`, `npm run build` | Đạt |
| Frontend `npm test` | 13/13 |
| Chromium 158 | 92 tổ hợp phạm vi/ngôn ngữ, 556 lượt mở và đối chiếu, 546 vị trí duy nhất, đủ 350 vị trí nhập, 0 lỗi |
| Bộ chọn bản Nhật và artwork | Đã kiểm bằng bàn phím, ảnh Venusaur và Blastoise tải thành công |
| Seed, canonical refs và WebP | 1.284 seed khớp preview, 2.592 lượt tham chiếu entity, 202 WebP khác nhau, 0 lỗi |
| CMS ứng dụng | 795 hàng xuất chỉ đọc trước/sau trùng byte, SHA-256 `4ce72039dbb0c4221cf7bec5476131f4ed7eca9506a314ce23e2753556fc69cb` |
| Preview sau commit | 1.296 hàng, 290 cập nhật, 60 chèn, 513 biên nhận hoạt động, 9 biên nhận lịch sử đã hoàn tác. Chạy lại 64 plan tạo 0 thay đổi. |
| `git diff --check` và `git diff --cached --check` | Đạt |

Browser kiểm tiêu đề, tóm tắt và đoạn nội dung đầu của mỗi mẫu trên preview thật. Mẫu 390, 820 và 1440 px bao phủ cả hai theme. Ảnh chụp, JSON và log lưu ở `~/.local/state/pokedex-batch2d-preview/resume-20261203`. Bộ kiểm thử HTTP và rollback chạy trên hai fixture riêng. Lượt chạy ban đầu với fixture cũ thiếu thông tin kết nối, còn fixture regression đầu chưa có bảng biên nhận. Cả hai suite đã đạt khi chạy trên các fixture sạch được khởi tạo đầy đủ.

Probe nguồn cuối kiểm 1.197 URL. Có 1.108 HTTP 200, một HTTP 202, hai HTTP 400, 32 HTTP 403, 41 HTTP 429, một HTTP 503 và 12 lỗi kết nối hoặc timeout. Không còn URL trả 404 trong lượt này, sau khi bỏ hoặc thay các liên kết 404 đã biết. Các kết quả bị chặn hoặc lỗi cần kiểm lại, và mã 200 chỉ xác nhận phản hồi HTTP. Ledger nguồn chứa URL và vị trí liên quan. [Nghiệm thu](WALKTHROUGH_ACCEPTANCE_REPORT.md)

## Hồ sơ lịch sử ngày 2026-12-02

## Chromium

Chromium 148 đã chạy 88 tổ hợp từ bộ chọn, gồm 38 game và sáu DLC, cả vi và en. Có 262 lượt chọn chương đầu, giữa và cuối. Hai ngôn ngữ của Mochi Mayhem chỉ có hai chương nên mỗi ngôn ngữ chọn hai vị trí. Lượt cuối ghi 0 lỗi. Lượt đầu có tám timeout tải chương trong một đợt truy cập dồn dập. Lượt sau chia nhóm theo cửa sổ rate limit và qua đủ các tổ hợp. Các lượt kiểm tra đường đọc dùng dữ liệu preview thật.

- Bộ chọn game/DLC, URL trực tiếp, đổi ngôn ngữ, điều hướng giữa các chương và mục lục được kiểm bằng thao tác browser. Mẫu hiển thị dùng 390 px, 820 px và 1440 px, gồm cả Light Mode và Dark Mode.
- FireRed vi chương 4 tải được artwork Raichu và ảnh đầu trang Charizard. Chromium mở được Pidgey, Brick Break, Tiny Mushroom, Arena Trap và ngăn encounter Route 5 từ liên kết thực tế trong chương. Kiểm riêng các ảnh đầu trang của cả sáu DLC.
- Mô phỏng dữ liệu rỗng và phản hồi 503, sau đó kiểm đổi ngôn ngữ và thử lại với dữ liệu thật. Preview chế độ Admin CMS dùng nội dung Isle of Armor thật và danh tính giả lập, kiểm chế độ sửa, preview và cảnh báo bỏ bản nháp.
- Thử riêng với đăng nhập thật trên fixture PostgreSQL cô lập. Phiên ẩn danh và tài khoản thành viên chuyển hướng khỏi CMS. Tài khoản admin mở Crown Tundra en, viết bản nháp chưa lưu và thấy preview hiển thị. Kiểm lại fixture có 0 chương được lưu.

Kiểm browser là đại diện cho từng scope và ngôn ngữ. Các lượt kiểm không bao gồm mọi bài, mọi liên kết hoặc toàn bộ kích cỡ màn hình cho từng scope. Đợt kiểm bổ sung sau khi nhập lại các bản sửa đối chiếu tiêu đề và tóm tắt của 42 chương và có 0 lỗi. Hồ sơ JSON và ảnh ở ngoài Git trong `~/.local/state/pokedex-batch2d-preview/finalization/`, gồm `browser.json`, `browser-targeted.json`, `browser-supplement.json` và `browser-real-auth.json`.

| Mẫu ảnh | Tệp |
| --- | --- |
| FireRed vi, điện thoại, sáng | `firered-vi-390-light.png` |
| Emerald en, tablet, tối | `emerald-en-820-dark.png` |
| Crystal en, desktop, sáng | `crystal-en-1440-light.png` |
| Legends: Z-A vi, điện thoại, tối | `legends-za-vi-390-dark.png` |
| Isle of Armor en, tablet, sáng | `sword-shield-isle-of-armor-en-820-light.png` |
| Indigo Disk vi, desktop, tối | `scarlet-violet-indigo-disk-vi-1440-dark.png` |
| Admin đăng nhập thật, desktop, tối | `supplement-real-admin-preview-1440-dark.png` |

## Build, test và dữ liệu

| Kiểm tra mới | Kết quả |
| --- | --- |
| `npm ci` trong hai package | Đạt |
| Backend `npx prisma generate` và `npm run build` | Đạt |
| Backend `npm test` | 31/31 |
| Backend `npm run test:integration` | 1/1 trên fixture sạch, kiểm quyền và ranh giới scope/ngôn ngữ DLC |
| Backend `node --import tsx --test tests/walkthrough-review.integration.ts tests/walkthrough-insert.integration.ts` | 2/2, kiểm xung đột, chống ghi đè, concurrency, idempotency và hoàn tác có chọn lọc |
| Frontend `npm run lint` và `npm run build` | Đạt |
| Frontend `npm test` | 13/13 |
| `git diff --check` và `git diff --cached --check` | Đạt |

Lượt HTTP đầu tiên trên fixture cũ thất bại vì test giả định chỉ có một Pokémon thuộc game Red. Fixture có dữ liệu lần chạy trước. Cùng suite đạt trên PostgreSQL 15 mới tại loopback. Các migration proposal được dùng để khởi tạo fixture nhằm chạy kiểm thử.

Báo cáo máy đọc và hồ sơ chi tiết trong `current-audit.json` ghi kết quả theo game, ngôn ngữ và vị trí. Audit chạy importer ở chế độ chỉ đọc trên toàn bộ 1.224 bản thảo. Có 0 tệp lỗi, 1.004 URL nguồn HTTPS riêng biệt, 2.410 tham chiếu thực thể và 197 tệp ảnh WebP riêng biệt. Không có chênh lệch số phần giữa các cặp chương hiện có. Audit so các đoạn dài trùng nguyên văn và kiểm cú pháp URL. Rà soát độ chính xác nội dung, bản dịch và khả năng truy cập của toàn bộ nguồn bên ngoài vẫn cần kiểm riêng. [Báo cáo máy đọc](walkthrough-final-validation.json) · [Ma trận kết quả](WALKTHROUGH_COVERAGE.md)
