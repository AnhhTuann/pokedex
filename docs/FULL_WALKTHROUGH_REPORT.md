# Báo cáo tổng kết Walkthrough

## Kết quả audit theo rủi ro

154 vị trí cập nhật, 164 lượt cập nhật trong 92 plan. Chạy lại từng lô tại checkpoint tương ứng cho 0 thay đổi. 1,284 seed khớp preview. 154/154 vị trí sửa trong 324 vị trí duy nhất kiểm trên Chromium. CMS ứng dụng giữ 795 hàng và SHA-256 của bản xuất trước.

Đạt để tiếp tục phát triển trên preview cô lập. Các đoạn tuyến chính chưa được kiểm sâu và 14 vị trí biên tập vẫn giới hạn phạm vi sử dụng. Nghiệm thu đầy đủ và xuất bản còn mở. [Bảng quyết định chủ dự án](WALKTHROUGH_CMS_CONFLICTS.md#bảng-quyết-định-dành-cho-chủ-dự-án)

## Kết quả fast-track

Đã nhập 216 cập nhật qua 68 plan, không phát sinh vị trí mới. Chạy lại các lô tạo 0 thay đổi. Preview có 1.296 hàng tại 1.290 vị trí, trong đó 1.284 vị trí seed khớp. CMS ứng dụng có 795 hàng cùng SHA so với bản chụp trước. Số lần ghi CMS ứng dụng là 0.

Nghiệm thu nội dung ghi nhận 50 Accepted, 186 đã rà còn chi tiết, 1.040 chờ rà và 14 chờ quyết định biên tập. Trạng thái xuất bản vẫn chờ phê duyệt riêng. **NOT READY FOR BATCH 7.** [Nghiệm thu](WALKTHROUGH_ACCEPTANCE_REPORT.md) · [Bảng quyết định](WALKTHROUGH_CMS_CONFLICTS.md) · [QA](WALKTHROUGH_FINAL_QA.md)

Ngày đối soát 2026-12-02. Walkthrough hỗ trợ 38 game và sáu scope DLC. Các dữ kiện và các vị trí dưới đây đã được kiểm hoặc sửa trên preview. Trạng thái hoàn tất toàn bộ vẫn mở vì còn quyết định biên tập và các chương chưa được kiểm dữ kiện độc lập trong đợt này.

## Đối soát số lượng

| Chỉ số | Số lượng |
| --- | ---: |
| Lượt fast-track cũ | 938 |
| Lượt lặp của Violet | 32 |
| Vị trí fast-track duy nhất | 906 |
| Vị trí có hồ sơ xác minh từ trước | 1.180 |
| Seed hợp lệ lúc bắt đầu | 1.174 |
| Seed vi hiện hành | 609 |
| Seed en hiện hành | 615 |
| Seed duy nhất khớp SHA trong hồ sơ xác minh và khớp preview | 1.224 |
| Chương được rà soát dữ kiện theo mục tiêu trong đợt này | 250 |
| Chương DLC trong đợt rà soát | 44 |
| Preview, số hàng / vị trí duy nhất | 1.236 / 1.230 |
| CMS ứng dụng, số hàng / vị trí duy nhất | 795 / 789 |
| Seed hiện hành đã xuất bản ở CMS ứng dụng | 0 |

Sáu chương mở đầu Gold/Silver/Crystal được khôi phục từ bản thảo trong plan cũ. Có 44 chương DLC mới, 12 chương FireRed/LeafGreen bị thiếu trong preview được nhập lại từ bản thảo đã khớp SHA, và 206 vị trí game gốc được sửa dữ kiện. Có 209 lượt cập nhật đã áp dụng vì ba lượt sửa lại chạm vị trí đã cập nhật trong đợt. Tất cả 84 lượt chạy lại plan tạo **0 thay đổi**.

Chương khớp SHA xác minh được tính một lần theo game, ngôn ngữ và vị trí. Rà soát mới bao gồm các điều kiện mở DLC, các trận và nhiệm vụ trọng yếu của Johto, Galar, Paldea, Hisui, Lumiose, Alola, Unova, Kalos và Sinnoh. 974 bản thảo còn lại mang bằng chứng theo chương từ các đợt trước. Kiểm tra cấu trúc và khớp SHA không xác nhận tính đúng của từng dữ kiện. [Ma trận theo game và ngôn ngữ](WALKTHROUGH_COVERAGE.md) · [Báo cáo máy đọc](walkthrough-final-validation.json)

## Ghi preview và bảo toàn CMS

- Đối chiếu đủ 795 hàng ứng dụng trước và sau bằng bản xuất chỉ đọc. Cả hai bản xuất cùng SHA-256. Không ghi vào CMS ứng dụng.
- Preview giữ đủ ánh xạ 795 hàng CMS. Có 734 hàng trùng ID và đúng khóa chương, 61 hàng dùng ID preview khác. 37 ID số ứng dụng trong nhóm này trùng hàng preview khác phạm vi. Ánh xạ dựa trên game, ngôn ngữ, vị trí và giữ ID gốc cho cặp trùng tiếng Việt. Không phát hiện bản ghi bị thay thế xuyên game/ngôn ngữ. 56 hàng mới có ID riêng. Sequence và ID cao nhất đều là 1260.
- 453 biên nhận chèn đang hoạt động. 351 hàng khớp nguyên plan chèn, 102 hàng khớp plan sửa nội dung sau đó. Chín biên nhận đã hoàn tác vẫn được giữ như lịch sử. Không có biên nhận đang hoạt động sai định danh hoặc thiếu bản ghi.
- Có 783 vị trí là ứng viên cập nhật và 441 vị trí là ứng viên thêm mới vào ứng dụng. Mỗi lượt ghi ứng dụng cần duyệt riêng theo bài. Sáu vị trí Johto trùng giữ ở nhóm quyết định biên tập.

## Hạng mục còn mở

| Hạng mục | Việc cần duyệt hoặc kiểm |
| --- | --- |
| Gold/Silver/Crystal vi 12–13 | Chọn bài chính trong sáu cặp. Đã viết sáu bản dịch đề xuất. Hai bài mỗi vị trí giữ nguyên ID và HTML. |
| Sword vi/en 6–9 | Duyệt thứ tự Bea → Opal → Gordie → Piers. Đề xuất hoán vị giữ ID, có SHA trước và sau các sửa nội dung. |
| Green và Blue bản Nhật | Hai scope lịch sử chưa có chương ở cả hai ngôn ngữ hoặc selector. Cần xác định dữ liệu và tuyến chơi riêng theo đúng bản Nhật. |
| Duyệt dữ kiện toàn bộ | Hoàn tất kiểm đội hình và moveset, nội dung tùy chọn và hậu truyện, khác biệt phiên bản và đối chiếu ngôn ngữ theo từng chương. |
| Duyệt CMS ứng dụng | Biên tập viên duyệt bài và phê duyệt thay đổi theo ID hoặc vị trí; chỉ preview đã nhận nội dung. |

Plan, snapshot, bảng ánh xạ, biên nhận, log và ảnh Chromium nằm ngoài Git trong `~/.local/state/pokedex-batch2d-preview/finalization/`. Tệp [WALKTHROUGH_CMS_CONFLICTS.md](WALKTHROUGH_CMS_CONFLICTS.md) chứa danh sách ID, SHA gốc và quyết định cần duyệt. Tệp [WALKTHROUGH_DLC_SUPPORT.md](WALKTHROUGH_DLC_SUPPORT.md) mô tả định danh, API và giới hạn DLC. Kết quả build, test, ảnh và độ phủ Chromium ở [WALKTHROUGH_FINAL_QA.md](WALKTHROUGH_FINAL_QA.md).

## Cập nhật ngày 2026-12-03

Corpus hiện có 40 game và sáu DLC, với 639 seed vi và 645 seed en. Preview khớp toàn bộ 1.284 seed và giữ 12 hàng tại sáu vị trí biên tập trùng. 290 cập nhật và 60 chèn đi qua 64 plan. Chạy lại sau commit không tạo thay đổi. 795 hàng CMS ứng dụng khớp bản chụp đầu lượt và bản chụp lịch sử.

Đã sửa dữ kiện theo mục tiêu ở 214 vị trí vi/en, bổ sung 60 vị trí Green và Blue Nhật, nhập 50 vị trí từ checkpoint và sửa nguồn ở 26 vị trí. Đây là các nhóm rời nhau trong lần nhập 350 vị trí. Báo cáo nghiệm thu ghi 934 vị trí còn chờ nghiệm thu độc lập trong lượt này, sáu vị trí vi chờ quyết định hợp nhất biên tập và thứ tự Sword chờ duyệt. [Nghiệm thu](WALKTHROUGH_ACCEPTANCE_REPORT.md) · [QA cuối](WALKTHROUGH_FINAL_QA.md)
