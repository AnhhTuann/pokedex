# QA cuối của walkthrough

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
