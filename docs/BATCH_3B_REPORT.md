# Trạng thái Batch 3B

Chưa bắt đầu xác minh chương trong đợt này. Điểm tiếp tục hiện ở Platinum chương 9 thuộc Batch 3A.

Phạm vi còn lại gồm Red, Blue, Yellow, Gold, Silver, Crystal, Ruby, Sapphire, Diamond, Pearl, Black, White, Black 2 và White 2. Cần rà soát hỗ trợ các bản Nhật. Ma trận CMS ghi nhận vị trí trùng ở Gold/Silver/Crystal và chênh lệch số bản dịch Ruby/Sapphire. Số hàng CMS là mốc kiểm kê ban đầu. [Ma trận](WALKTHROUGH_COVERAGE.md)

Checkpoint mới của Batch 3A là Platinum chương 12, vi 446 và en 445. Đợt này vẫn chờ Batch 3A. [Handoff](NEXT_SESSION.md)

Đợt này vẫn chờ Batch 3A. Platinum đã đạt 32/32 và checkpoint hiện là HeartGold/SoulSilver chương 3. [Handoff](NEXT_SESSION.md)

Batch 3A đạt 138/178. Đợt này chưa bắt đầu. [Checkpoint hiện hành](NEXT_SESSION.md)

Batch 3A hiện đạt 158/178. Đợt này chưa bắt đầu. [Checkpoint hiện hành](NEXT_SESSION.md)

Batch 3A đã đạt 178/178. Đã bắt đầu đối chiếu nguồn và CMS cho Red/Blue/Yellow. Đã kiểm kê 90 hàng bằng bản xuất chỉ đọc, chưa tính chương nào hoàn tất. [Handoff](NEXT_SESSION.md)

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

## Fast-track 2026-12-02 (đợt 2)

Đã hoàn tất draft+apply preview cho phần lớn Batch 3B: gold, silver, crystal (vi 12/en 14 mỗi game; vi orders 12–13 bị chặn do trùng vị trí CMS), ruby, sapphire (đủ 13/13 cả hai ngôn ngữ; en orders 3–10 là insert mới), diamond, pearl (16/16), black, white, black-2, white-2 (17/17). Tổng fast-track tính tới thời điểm này: 522 bản verified trên preview (gồm cả một phần Batch 4/5 đã apply sớm: x, y, alpha-sapphire, sun, moon, shield). Manifest: `walkthrough.fasttrack`. [Checkpoint](NEXT_SESSION.md)
