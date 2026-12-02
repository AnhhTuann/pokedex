# Báo cáo Batch 3A

Mốc ghi nhận 2026-12-01. Batch 3A bổ sung chèn chương vào vị trí trống và tiếp tục viết Emerald. FireRed và LeafGreen giữ nguyên 60 bản thảo đã xác minh cùng ID, nguồn và SHA-256 trong manifest. Batch 3A dùng lại dữ liệu Batch 2F. Cơ sở dữ liệu ứng dụng chỉ được đọc để lấy nội dung gốc của Emerald.

## Chèn chương đã duyệt

- `pokedex-backend/scripts/review-walkthrough.ts` cung cấp lập plan chèn, apply, lập plan rollback và rollback. Luồng cập nhật hiện có vẫn dùng ID CMS.
- `pokedex-backend/scripts/walkthrough-insert-core.ts` ràng buộc mỗi đề xuất vào game, ngôn ngữ, vị trí và tựa. Mỗi lượt ghi kiểm lại SHA-256, đích loopback, khóa bảng trước khi đọc và từ chối vị trí hoặc tựa đã bị chiếm. Cùng plan, chỉ coi là chạy lại khi toàn bộ hàng và biên nhận khớp.
- `pokedex-backend/prisma/sql/proposals/batch-3a-walkthrough-insert.sql` tạo bảng biên nhận theo SHA, vị trí và ID bài. Giao dịch ghi bài và biên nhận cùng nhau. Rollback kiểm toàn bộ hàng, dùng ID đích cụ thể và đánh dấu biên nhận đã thu hồi. Plan đã thu hồi cần được thay bằng plan mới nếu chèn lại. Bảng Walkthrough giữ nguyên cấu trúc và các ID cũ.
- Chạy SQL proposal trên preview trước khi dùng tính năng chèn. Preview hiện tại đã có bảng. Các lệnh chi tiết nằm trong [Data Sync](DATA_SYNC.md).

## Xác minh

| Kiểm tra | Kết quả |
| --- | --- |
| Backend `npx prisma generate`, `npm run build`, `npm test` | Thành công, 30/30 unit test. |
| `node --import tsx --test tests/walkthrough-insert.integration.ts` | 1/1 trên PostgreSQL 15 loopback dùng một lần, cổng 55440. Kiểm vị trí 3–11, so nguyên toàn bộ hàng 1, 2, 12, 13, áp dụng lại 0, cạnh tranh hai plan, vị trí/tựa bận, SHA/đích sai, giao dịch apply và rollback thất bại không để lại thay đổi từng phần, bài admin sửa được giữ, plan đã thu hồi bị từ chối. |
| `node --import tsx --test tests/walkthrough-review.integration.ts` | Ca cập nhật theo ID đạt, gồm bảo toàn ảnh bìa, lỗi nội dung thay đổi và rollback. |
| Backend `npm run test:integration` | 1/1 trên PostgreSQL 15 cô lập, schema-only từ preview. |
| Frontend `npm run lint`, `npm run build`, `npm test` | Thành công, 13/13 unit test. |
| Chromium | Bản Emerald vi/en ở preview, cả tối và sáng tại 1440, 820 và 390 px. Kiểm mục lục, đổi ngôn ngữ, ảnh và liên kết trong bài. Số lượt theo chương trong manifest. |

## Tiến độ nội dung

**Emerald chương 3** đã xác minh và nhập cả hai bản. Nội dung gồm tuyến Mr. Briney, Dewford Gym, đội Emerald của Brawly, HM05 Flash, đường Granite Cave, Letter và TM47 Steel Wing. Bản vi cập nhật ID **781**. Bản en được chèn vào vị trí **3** theo plan riêng, khi en 12–13 đã có trên preview. Chromium đạt **12/12**. [Nguồn Emerald chương 3](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Emerald/Part_3) · [Manifest và SHA](batch-2-progress.json)

Plan ngoài Git nằm trong `~/.local/state/pokedex-batch2d-preview/batch3a/`. Mỗi thư mục chương chứa plan cập nhật vi, chèn en, thử xung đột và rollback theo ID, nhật ký apply và kiểm trình duyệt. Bản CMS gốc đối chiếu theo SHA trước khi sao sang preview. Công cụ báo xung đột với vị trí en 12 có ID 794 và không đưa bài này vào plan ghi.

Emerald đã đạt **26/26 bản thảo**. Đợt này hoàn thành **22 bản chương 3–13**, gồm **9 chèn en** và **13 cập nhật** theo ID. Chromium đạt **132/132 lượt** cho lô Emerald. Chương en 12–13 giữ nguyên ID **794–795** trong các lượt chèn và được duyệt cập nhật nội dung riêng sau đó. Lần apply lại và rollback lặp ghi 0. [Ma trận Emerald](WALKTHROUGH_COVERAGE.md) · [Hồ sơ từng chương](batch-2-progress.json)

**Platinum đã đạt 10/32 bản thảo**, đủ chương 1–5 vi/en. Đã giữ 10 ID và áp dụng các đề xuất ngày 2026-12-01 trên preview. Đã sửa mốc starter trên Route 201, kiểm đường đến Oreburgh, giải cứu Valley Windworks/Eterna và đặt Fantina là Gym thứ ba ở chương 5. Chromium đạt **60/60 lượt**. Chương 9 chưa duyệt cần chuyển trọng tâm sang Celestic và Surf để khớp thứ tự Platinum. [Mục lục Platinum](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Platinum) · [Ma trận](WALKTHROUGH_COVERAGE.md)

## Tổng hợp và điểm tiếp tục

| Game | Đã xác minh | Mục tiêu |
| --- | ---: | ---: |
| FireRed | 30 | 30 |
| LeafGreen | 30 | 30 |
| Emerald | 26 | 26 |
| Platinum | 10 | 32 |
| HeartGold | 0 | 30 |
| SoulSilver | 0 | 30 |
| **Tổng** | **96** | **178** |

**Tiếp tục Platinum chương 6**, vi ID **433** và en ID **434**. Đối chiếu Route 209, Solaceon Ruins và Defog đúng bản Platinum, rồi theo Route 210–215 đến Veilstone. Sau khi hoàn tất Platinum 6–16, tiếp tục HeartGold và SoulSilver. Tổng còn **82 bản thảo**. [Hướng dẫn nguồn Solaceon](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Platinum/Part_7) · [Manifest](batch-2-progress.json)

Batch 3A áp dụng **23 cập nhật** và **9 chèn** trên preview. Các bản ghi en mới có ID preview riêng. Đường kiểm duyệt trước khi ghi CMS ứng dụng vẫn là một bước vận hành riêng. Các lượt kiểm thử dùng dependency đã cài. Không có commit, push, merge hay deploy.

## Checkpoint 2026-12-02

Platinum chương 6 đã hoàn tất vi **433** và en **434**. Bản nháp từ phiên trước được sửa theo đúng đội Barry từng starter, thứ tự cầu thang Solaceon Ruins, quyền dùng Defog từ Relic Badge và hướng đông từ Route 210 sang Route 215. Phạm vi kết thúc ở cổng tây Veilstone. Hai plan cập nhật preview đều có một đề xuất, 0 xung đột và mỗi plan cập nhật đúng một hàng. Manifest lưu cả SHA CMS gốc lẫn SHA trước/sau trên preview. Chromium đạt **12/12** lượt mới với hai ngôn ngữ, hai giao diện và ba kích thước. Lượt đầu của smoke script cũ dùng khóa Solaceon không có trong HTML đã được sửa thành `solaceon-ruins-b5f`. [Tuyến Solaceon](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Platinum/Part_7) · [Manifest](batch-2-progress.json)

Platinum **12/32**, Batch 3A **98/178**. Tiếp tục chương 7, vi **435** và en **436**. [Handoff](NEXT_SESSION.md)

## Checkpoint Platinum chương 7–8

Đã xác minh và áp dụng bốn bản vi/en theo ID 435–438. Chương 7 hướng dẫn lộ trình bao cát, trận Maylene và trận đôi ở Galactic Warehouse. Chương 8 hướng dẫn đường tới Pastoria, đội Barry theo starter, nút điều chỉnh mực nước, Crasher Wake và tuyến đuổi Grunt để lấy SecretPotion. Bản chương 7 đầu tiên được rollback theo plan để bổ sung đầy đủ các bước nửa tây Gym trước khi áp dụng bản cuối. [Veilstone](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Platinum/Part_8) · [Pastoria](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Platinum/Part_10)

Bốn dry-run có 0 xung đột, bốn lần apply lại ghi 0, Chromium **24/24** lượt mới. Platinum **16/32**, toàn đợt **102/178**. Tiếp theo chương 9 vi **439**, en **440**. [Handoff](NEXT_SESSION.md)

## Checkpoint Platinum 9–11

Đã xác minh 3 vi và 3 en, cập nhật 6 CMS ID 439–444 trên preview. Có 0 xung đột, 0 lần chèn chương mới qua luồng chèn, 6 lượt chạy lại ghi 0. Hai plan đầu chương 10 đã rollback để sửa đội Barry và đường thang nâng trước khi áp dụng bản cuối. Chromium bản cuối đạt **36/36**. Mới chạy Prisma generate, backend build và unit **30/30**, frontend lint, build và unit **13/13**, HTTP integration **1/1** trên PostgreSQL loopback riêng, và git diff check.

Batch 3A **108/178** gồm **54 vi và 54 en**. Platinum **22/32**, còn 10 bản Platinum và 60 HeartGold/SoulSilver. Batch 3B và 4 chưa bắt đầu. Tiếp tục **Platinum chương 12**, vi **446**, en **445**. [Handoff](NEXT_SESSION.md)

## Checkpoint Platinum 12–16 và Johto 1–2

Platinum đạt **32/32**. HeartGold và SoulSilver mỗi bản đạt **4/30**. Batch 3A đạt **126/178** gồm 63 vi và 63 en. Đã xác minh thêm 18 bản và áp dụng 18 cập nhật theo ID trên preview, 0 xung đột CMS ở plan cuối, 0 chương chèn theo luồng gap và 18 lượt apply lại ghi 0. Giữ SHA nội dung CMS gốc. Dry-run đầu của chương 12 từ chối slug Giratina chung. Plan cuối dùng bản ghi loài có slug `giratina-altered` cho liên kết tham khảo; nội dung mô tả trận Origin Forme. Chromium **108/108** ở ba kích thước, hai theme và hai ngôn ngữ.

Còn 52 bản Johto và toàn bộ Batch 3B–4. Tiếp tục chương 3 trong HeartGold (vi 263, en 264) và SoulSilver (vi 559, en 560). [Handoff](NEXT_SESSION.md)

Kiểm tra mới tại mốc Platinum: Prisma generate, backend build, backend unit **30/30**, frontend lint, frontend build và frontend unit **13/13** đều đạt. Log ngoài Git: `platinum-final-backend.log` và `platinum-final-frontend.log` trong thư mục Batch 3A.

## Checkpoint Johto 3–5 và tham chiếu Giratina

HeartGold và SoulSilver đã xác minh thêm chương 3–5 vi/en, mỗi bản đạt **10/30**, Batch 3A **138/178** (69 vi, 69 en). Chương 3 phản ánh Ekans hoang dã ở Route 32–33 của SoulSilver. Bốn bản đầu chương 3 được rollback trên preview để hoàn thiện chỉ dẫn công tắc Gym và dữ liệu gặp Pokémon, sau đó áp dụng bản cuối. Có 12 cập nhật chương Johto, 12 lượt áp dụng lại ghi 0, 0 xung đột ở plan cuối và Chromium **72/72**.

Đã đối chiếu catalog preview và sửa đúng liên kết cùng artwork Giratina Origin Forme, public ID **10007**, trong Platinum 12 vi **446** và en **445**. Hai plan cập nhật đúng ID và giữ SHA CMS gốc. Nội dung gameplay giữ nguyên. Chromium **12/12** cho lần sửa này. Không tính hai lần sửa vào số bản thảo mới. Không có lượt ghi vào DB ứng dụng.

Còn **40** bản Johto. Tiếp tục HeartGold chương 6 (vi **269**, en **270**) và SoulSilver chương 6 (vi **566**, en **565**). Batch 3B và 4 chưa bắt đầu. [Handoff](NEXT_SESSION.md)

## Checkpoint Johto chương 6–10

HeartGold và SoulSilver mỗi game đạt **20/30**. Batch 3A đạt **158/178** gồm **79 vi và 79 en**. 20 bản mới đã xác minh và cập nhật trên preview theo CMS ID gốc, 0 xung đột và 20 lượt apply lại ghi 0. Không có chương thêm qua luồng chèn. Mỗi bản có tuyến riêng ở sự kiện huyền thoại: HeartGold dùng Rainbow Wing/Clear Bell cho Ho-Oh, SoulSilver dùng Silver Wing/Tidal Bell cho Lugia. Chromium **120/120** cho lô cuối sau khi sửa bộ chọn tiêu đề song ngữ ở smoke chương 7.

Kiểm tra mới: Prisma generate, backend build, frontend lint/build, backend unit **30/30**, frontend unit **13/13** và `git diff --check` đạt. HTTP integration thất bại tại truy vấn fixture trên database kiểm thử đã dùng ở cổng 55441. Trên PostgreSQL loopback mới cổng 55442 chỉ phục hồi schema preview, HTTP integration đạt **1/1**. Log `johto-678-http.log` và `johto-678-http-fresh.log` nằm ngoài Git cùng các plan.

Còn **20 bản Johto**, sau đó là Batch 3B và 4. Tiếp tục chương 11, HeartGold vi **279**, en **280**, SoulSilver vi **576**, en **575**. [Handoff](NEXT_SESSION.md)


## Checkpoint hoàn tất Batch 3A

Đã xác minh chương 11–15 của HeartGold và SoulSilver. Hai game đạt **30/30** mỗi game, Batch 3A đạt **178/178** (89 vi, 89 en). Preview cập nhật 20 bản theo ID, 0 xung đột, 20 lượt áp dụng lại ghi 0, Chromium **120/120**. Không tìm thấy gói `Johto_Chapters_06_08_Drafts` ở các vị trí có thể kiểm tra. Chương 6–10 đã đủ và được giữ nguyên theo manifest.

Chuyển sang Batch 3B. Đã xuất chỉ đọc 90 bài Kanto Red/Blue/Yellow (15 chương mỗi game/ngôn ngữ) để đối chiếu ID và SHA. Chương 1 là điểm tiếp tục: Red vi **456**, en **455**; Blue vi **101**, en **102**; Yellow vi **749**, en **750**. [Handoff](NEXT_SESSION.md)
