# Đồng bộ cuối — Đã thực thi và xác minh

**Catalog và CMS đã được đồng bộ theo phê duyệt riêng của chủ dự án.** Phần preflight dưới đây lưu bằng chứng trước lần ghi. Đích ứng dụng là `localhost:5432/pokedex` qua container `pokedex-db`, PostgreSQL 15.20, system identifier `7712339086252683298`, database OID `16384`. Hai lần lấy mẫu không có phiên khác kết nối database; bộ đếm insert/update/delete giữ 138.980/589/107. Đây là quan sát tại thời điểm lấy mẫu. Cửa sổ đã được chủ dự án xác nhận trong lượt ủy quyền cuối.

## Hồ sơ cần duyệt

| Hồ sơ | Phạm vi hoặc SHA-256 |
| --- | --- |
| Backup ứng dụng mới | `564a0796dd6c740fe588dd85ce70e40c9a21902d918e6d7ec9c7431fdb21cb73` |
| Fingerprint baseline | `47c24b4cabcda67a8b09e47b51177b4c81a31c6e9b22a5ac962cbf884a7b8816` |
| `catalog.sql` chứa dữ liệu staging và SQL | `1b8f97b87965562f2bc4bd92cd0bb8f8520893cb44a22092475a769583c516b1` |
| Preimage 11 dòng cần gỡ | `2756b1fca6cf56bf41b3e129d7f35cdb9c6c286f39900e81f7ce36da5c34c3d4` |
| `cms.sql` | `965b77aa476ce04d7267e08d2c35e4eb885b041d3ab7bc0477a5364e4e086dc3` |
| Plan nội dung CMS | `7b3d2bbbcc952f2e5880a3535d1c917d7ffc8d0e659d1ff76d304d146d5de498` |
| Danh sách CMS theo game, ngôn ngữ, vị trí, ID và hash | `ea8c254d5eda25720f32fa354c215670693df01c269f370adaf36c7d7dd4a5ab` |
| `cms-rollback.sql` | `ef49298a9ae82f08686521f3aa4593dcc570d1773b11e73e7249116dac128597` |

File riêng ở `~/.local/state/pokedex-final-preflight`. Có thể kiểm chính xác [danh sách publication 156 vị trí](/home/tuan/.local/state/pokedex-final-preflight/cms-publication-scope.tsv) và [plan CMS có preimage](/home/tuan/.local/state/pokedex-final-preflight/cms-publication-plan.json). Các ID của bản chèn do sequence cấp khi chạy và ghi vào receipt; cột ID gốc để trống cho các vị trí này.

Backup đã kiểm SHA và phục hồi bằng `pg_restore --single-transaction --exit-on-error`. Fingerprint của cả 18 bảng gốc khớp baseline Batch 8, bản backup phục hồi và lần đọc lại đích. Plan catalog dùng SQL Batch 8 và staging tạm, khóa bảng trước khi đối chiếu fingerprint. Lượt preflight hoàn thành trước khi mở cửa sổ ghi được phê duyệt.

## Chỉnh sửa catalog cần phê duyệt

Gói catalog dự kiến thêm **818.458 hàng**, cập nhật **2.308 hàng** và gỡ đúng **11 hàng** có preimage khóa SHA. Kết quả mong đợi gồm 6.985 DexEntry và 484 cạnh Evolution. Các thay đổi không xóa Pokémon hoặc artwork. Không có khóa ngoại hướng vào hai bảng hàng cần gỡ trong schema kiểm. Đối chiếu ID nguồn và metadata trước khi gỡ.

| Bảng | ID hàng | Bằng chứng |
| --- | --- | --- |
| DexEntry Kalos Central | 6997 Chikorita, 6998 Bayleef, 6999 Meganium, 7000 Totodile, 7001 Croconaw, 7002 Feraligatr, 7003 Tepig, 7004 Pignite, 7005 Emboar, 7007 Zygarde 50% | Mười mục giả lập của seed Z-A nằm ngoài 153 vị trí Kalos Central X/Y theo snapshot đã ghim. Plan đồng thời giữ 12 lần sửa số vùng và 10 lần sửa membership đã diễn tập. |
| Evolution | 262, Phione 489 → Manaphy 490 | Quan hệ sinh sản và tiến hóa đã đối chiếu ở Batch 1–2. Snapshot không ghi loài tiền tiến hóa cho cả hai. |

[Phạm vi Kalos](BATCH_7_DATA_COVERAGE.md) · [Bằng chứng Phione](DATA_SOURCES.md) · [Quy trình hoàn tác](BATCH_8_BACKUP_ROLLBACK.md)

## Phạm vi CMS

Trong 1.284 draft, **156 đã nghiệm thu** gồm 50 cập nhật giữ ID/cover và 106 bản chèn, **310 rà một phần**, **810 chờ rà**, và **8 khóa Sword**. Sáu vị trí GSC khóa biên tập nằm ngoài 1.284 seed. SQL CMS xác minh preimage, tiêu đề/vị trí và receipt dưới khóa. Scope công bố chỉ gồm 156 bản trong TSV. Nội dung đang lưu và các sửa đổi của quản trị viên ngoài vị trí này giữ nguyên.

| Vị trí | ID chính vi ↔ en | ID vi đồng vị trí | Khuyến nghị |
| --- | --- | --- | --- |
| Gold 12 | 249 ↔ 250 | 251 | Giữ bài chính và truy cập theo ID cho bài đồng vị trí sau khi duyệt. |
| Gold 13 | 254 ↔ 252 | 253 | Giữ bài chính và truy cập theo ID cho bài đồng vị trí sau khi duyệt. |
| Silver 12 | 547 ↔ 546 | 545 | Giữ bài chính và truy cập theo ID cho bài đồng vị trí sau khi duyệt. |
| Silver 13 | 549 ↔ 548 | 550 | Giữ bài chính và truy cập theo ID cho bài đồng vị trí sau khi duyệt. |
| Crystal 12 | 156 ↔ 157 | 155 | Giữ bài chính và truy cập theo ID cho bài đồng vị trí sau khi duyệt. |
| Crystal 13 | 159 ↔ 158 | 160 | Giữ bài chính và truy cập theo ID cho bài đồng vị trí sau khi duyệt. |
| Sword 6–9 vi/en | 937/953, 934/950, 935/951, 936/952 | ID preview | Sau khi duyệt riêng, sắp Bea → Opal → Gordie → Piers và giữ ID/hash. |

Cả 14 vị trí tiếp tục bị khóa trong gói này. [Hồ sơ quyết định biên tập](WALKTHROUGH_CMS_CONFLICTS.md#bảng-quyết-định-dành-cho-chủ-dự-án)

## Phạm vi phê duyệt và đường lui

1. Xác nhận đích và thời gian bắt đầu/kết thúc cửa sổ bảo trì theo múi giờ. Chốt ai dừng tác vụ ghi và ai có quyền chuyển kết nối hoặc phục hồi.
2. Xác nhận cho phép ghi bằng đúng SHA của `catalog.sql`, gồm 10 DexEntry và Evolution ID 262 nêu trên.
3. Chọn phê duyệt riêng `cms.sql` cho đúng 156 vị trí theo TSV hoặc tiếp tục giữ toàn bộ CMS. Giữ khóa 14 vị trí.
4. Duyệt ngưỡng dừng và đường lui. Dừng ghi nếu có drift, lock timeout, lỗi ràng buộc hoặc sai số hàng. Trước commit, rollback giao dịch. Sau commit, giữ cửa sổ bảo trì và khôi phục sang instance riêng từ backup đã thử, đối chiếu fingerprint 18 bảng và API rồi chuyển kết nối theo quyền đã duyệt. Với CMS đã commit, chỉ chạy SQL hoàn tác theo ID, receipt và preimage sau khi xác minh các bài chưa bị sửa tiếp.

Trước thực thi phải kiểm lại đích, không có phiên ghi, backup đủ mới và SHA toàn gói. Nếu fingerprint khác, tạo lại plan cho phạm vi thay đổi và xin phê duyệt lại. Số đếm thực tế trên ứng dụng trong lượt preflight là **0 thay đổi catalog và 0 xuất bản CMS**. QA sau ghi sẽ chạy khi có phê duyệt.

## Kết quả chạy đúng gói SHA trên clone

`catalog.sql` chạy thành công trên bản phục hồi mới, cho 6.985 DexEntry, 484 Evolution và giữ 795 bài CMS. Lần chạy lại của gói một lần chặn ở baseline guard trước khi ghi. Batch 8 đã xác minh chạy lại phần DML ra 0 thay đổi. `cms.sql` áp dụng 50 cập nhật và 106 bản chèn trên clone. Lần chạy lại ghi 0. `cms-rollback.sql` khôi phục 50 bài và gỡ đúng 106 bản chèn có receipt. Fingerprint tài khoản, favorite, team, team slot, CMS và lịch sử Prisma khớp trước diễn tập. Receipt thử nghiệm đánh dấu 106 lần hoàn tác.

API clone trả `ready: true`, và `canonical-read.integration.ts` đạt 6/6 sau diễn tập gói cuối. Đây là QA trên clone. Kết quả hậu kiểm trực tiếp được ghi bên dưới.

## Kết quả trên database ứng dụng

- Cửa sổ được ủy quyền ngày 2026-12-04 từ **12:56:48 đến 13:56:48 ICT (UTC+7)**. Kiểm cluster ID, database OID, backup SHA và fingerprint ngay trước khi ghi. PostgreSQL từ chối kết nối mới trong khi phiên bảo trì duy nhất thực thi. Kết nối thường được khôi phục lúc **12:59:41 ICT**.
- Catalog thêm **818.458 hàng**, cập nhật **2.308**, gỡ **10 DexEntry** thuộc danh sách và **Evolution ID 262**. Catalog toàn bảng khớp bản diễn tập, 29 khóa ngoại validated, không còn hàng mục tiêu cần gỡ. Catalog có guard một lần đã kiểm trên clone. Hậu kiểm ứng dụng đối chiếu fingerprint thay cho chạy lại lệnh xóa.
- CMS cập nhật **50 bài** giữ ID và cover, chèn **106 bài** cùng **106 receipt**. Tổng **901 bài**. Đối chiếu toàn bộ 156 nội dung theo SHA-256 và đủ 745 bài ngoài phạm vi theo toàn hàng. Chạy lại CMS ghi **0**. Giữ nguyên 14 vị trí khóa biên tập và các backlog.
- Fingerprint giữ nguyên **2 tài khoản, 1 team, 4 team slot, 0 favorite**. Không cần kích hoạt rollback.

| Bảng chính | Số hàng cuối |
| --- | ---: |
| Pokémon / Variety / Type | 1.354 / 329 / 18 |
| Ability / Move / Item | 314 / 834 / 2.221 |
| DexEntry / Evolution | 6.985 / 484 |
| Encounter legacy / encounter theo phiên bản | 39.067 / 117.579 |
| Learnset legacy / theo phiên bản | 80.194 / 665.810 |
| Ability assignment / điều kiện tiến hóa | 21.512 / 702 |
| CMS / receipt | 901 / 106 |

Prisma generate, backend/frontend build, frontend lint, **58 unit test**, **1 HTTP integration trên fixture** và **6 canonical integration trên database ứng dụng** đạt. API localhost báo `ready: true`. Chromium kiểm tìm Alolan Raticate, mở Totem Togedemaru, ảnh WebP, Team Builder theo Yellow, Calculator hiện đại/Platinum ở 1.440, 820, 390 px, và bài Walkthrough mới qua GraphQL lẫn reader. `git diff --check` đạt. Không có deploy.

Số hàng từng bảng, log thực thi và fingerprint nằm trong manifest và thư mục preflight riêng. Các giới hạn encounter/DLC, artwork, cơ chế lịch sử và legality vẫn ghi ở [backlog Batch 7](BATCH_7_MAINTENANCE_BACKLOG.md). Các giới hạn nội dung giữ ở [backlog Walkthrough](WALKTHROUGH_MAINTENANCE_BACKLOG.md).
