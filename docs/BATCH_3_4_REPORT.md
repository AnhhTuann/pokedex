# Tiến độ Batch 3A, 3B và 4

Checkpoint 2026-12-02. Đã hoàn tất thêm Platinum chương 7–8, gồm 2 vi và 2 en. Tổng Batch 3A **102/178** gồm **51 vi và 51 en**. FireRed (30), LeafGreen (30) và Emerald (26) đạt chỉ tiêu bản thảo từ các phiên trước. Platinum đạt 16/32. HeartGold và SoulSilver đều 0/30. Chưa hoàn tất đợt nào trong phạm vi lần tiếp tục này.

| Kiểm tra phiên này | Kết quả |
| --- | --- |
| Dry-run cập nhật theo ID 435–438 | 4 đề xuất hợp lệ, 0 xung đột |
| Preview | 4 bài CMS được cập nhật, 0 chương mới qua luồng chèn. Bốn hàng gốc được sao từ bản xuất đã kiểm hash để lập plan trên preview |
| Idempotency và rollback | 4 lượt áp dụng lại ghi 0. Hai bản đầu chương 7 rollback thành công trước khi áp dụng bản hoàn chỉnh |
| Thực thể và artwork | Các liên kết đã khai báo qua xác thực importer, không phát hiện lỗi tham chiếu |
| Chromium | 24/24 ở hai ngôn ngữ, sáng/tối và ba kích thước |
| Git | `git diff --check` đạt |
| Build, lint, unit test và HTTP integration | Chưa chạy lại ở mốc nội dung này |

Còn 76 bản Batch 3A. Batch 3B và Batch 4 chờ thực hiện theo phạm vi đã ghi trong báo cáo từng đợt. Số vị trí CMS của các đợt sau chưa phải số chương đã được biên tập. Điểm tiếp tục là **Platinum chương 9**, vi **439**, en **440**. Bài mới qua kiểm tra trên preview và chờ quy trình CMS ứng dụng riêng. [Handoff, plan và SHA-256](NEXT_SESSION.md) · [Batch 3A](BATCH_3A_REPORT.md) · [Batch 3B](BATCH_3B_REPORT.md) · [Batch 4](BATCH_4_REPORT.md)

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

Batch 3B đã có 6 bản nháp làm việc cho Pallet Town tại `~/.local/state/pokedex-batch2d-preview/batch3b/{red,blue,yellow}-1/{vi,en}-draft.json`. Các bản nháp chờ xác thực importer, đối chiếu hash và QA preview nên chưa tính vào tiến độ.

## Checkpoint Kanto 1–3

Đã duyệt sáu draft chương 1 có sẵn, thêm ngày xác minh và giữ nội dung. Đã viết 12 bản chương 2–3. Red, Blue và Yellow mỗi game có **6/30** bản đã xác minh. Cả lô cập nhật **18 ID CMS**, 0 xung đột, 0 chèn qua luồng gap và 18 lần apply lại ghi 0. Chromium **108/108** kiểm tiếng Việt và Anh, sáng/tối và ba kích thước. Manifest giữ SHA nội dung gốc của 90 hàng CMS Red/Blue/Yellow. Không có vị trí trùng hoặc thiếu bản dịch ở ba game này.

Còn **72** bản Red/Blue/Yellow và các game Batch 3B khác. Batch 4 chưa bắt đầu. Tiếp tục chương 4, Red vi/en **461/462**, Blue **108/107**, Yellow **756/755**. [Handoff](NEXT_SESSION.md)

Kiểm tra mới: Prisma generate, backend build/unit 30/30, frontend lint/build/unit 13/13, HTTP integration 1/1 trên PostgreSQL schema-only mới cổng 55443, Chromium 108/108 và `git diff --check`. Log ở thư mục state Batch 3B.

## Checkpoint Kanto 4–8

Đã xác minh **30** bản mới, cập nhật đúng 30 ID CMS trên preview và lưu SHA nội dung gốc. Có 0 xung đột, 0 chèn qua luồng gap và 30 lượt apply lại ghi 0. Chromium **180/180** qua hai ngôn ngữ, hai giao diện và ba kích thước. Yellow giữ các quà starter theo điều kiện, đội Raichu duy nhất của Surge, đội Erika/Koga riêng, và Jessie/James cùng Persian của Giovanni ở Game Corner. Red/Blue đã qua Silph Co. và Sabrina. `git diff --check` đạt. Build, lint, unit và HTTP từ lô Kanto 1–3 là kết quả kế thừa.

Red, Blue và Yellow đạt **48/90**, mỗi game 8 vi và 8 en. Tiếp tục chương **9**, Red **472/471**, Blue **118/117** và Yellow **765/766** theo thứ tự vi/en. Còn **42** bản của ba game, các game Batch 3B khác và Batch 4. [Handoff](NEXT_SESSION.md)

## Hoàn tất Generation I và bắt đầu Generation II

Red, Blue và Yellow đạt **90/90**. Đã xác minh 42 bản chương 9–15 và 6 bản Gold/Silver/Crystal chương 1. Batch 3B hiện **96** bản đã xác minh; tổng cùng Batch 3A là **274** (137 vi, 137 en). Preview cập nhật đúng 48 ID, giữ hash nội dung CMS gốc, 0 xung đột, 0 chèn theo luồng gap và 48 lượt áp dụng lại ghi 0. Chromium **288/288** (252 Kanto, 36 Johto). Build backend/frontend, lint, Prisma generate, unit backend **30/30**, unit frontend **13/13**, HTTP integration **1/1** và git diff check đạt trong phiên này. Cổng 55444 đã bận khi tạo DB thử nghiệm HTTP; lần sau dùng cổng loopback được Docker cấp và chạy đạt.

Đã lưu audit CMS chỉ đọc của Gold/Silver/Crystal. Sáu nhóm trùng vị trí 12–13 đều ở tiếng Việt và được ghi trong manifest, chưa áp dụng plan cho các vị trí trùng. Tiếp tục chương **2**, Gold **229/230**, Silver **525/526**, Crystal **135/136** theo thứ tự vi/en. [Handoff](NEXT_SESSION.md)
