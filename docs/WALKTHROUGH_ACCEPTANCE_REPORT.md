# Nghiệm thu walkthrough

## Audit theo rủi ro

| Trạng thái | Số vị trí theo ngôn ngữ |
| --- | ---: |
| Accepted | 156 |
| Reviewed with unresolved issues | 310 |
| Pending review | 810 |
| Correction required | 0 |
| Blocked by editorial decision | 14 |

Đối chiếu 1.290 khóa và 1,284 seed đồng bộ. Sáu khóa ngoài tập seed là vi chương 12 và 13 của từng bản Gold, Silver và Crystal, mỗi khóa có hai ID gốc. Tám khóa Sword vi/en 6–9 có seed, thuộc diện chờ duyệt thứ tự. [Bảng quyết định chủ dự án](WALKTHROUGH_CMS_CONFLICTS.md#bảng-quyết-định-dành-cho-chủ-dự-án)

Trong lượt này, sửa và đồng bộ 154 vị trí qua 92 plan. Ledger tại `~/.local/state/pokedex-batch2d-preview/bulk-acceptance`/`per-chapter.json` ghi đoạn đã rà, nguồn và SHA. Việc kiểm kê 810 mốc trên 92 cặp phạm vi/ngôn ngữ giúp định vị các bước truyện. Độ chính xác và trình tự dựa vào kiểm tra nội dung theo rủi ro. Chi tiết tùy chọn được lấy mẫu.

**Sẵn sàng phát triển walkthrough theo rủi ro.** Đạt để tiếp tục phát triển trên preview cô lập. Các đoạn tuyến chính chưa được kiểm sâu và 14 vị trí biên tập vẫn giới hạn phạm vi sử dụng.

**Nghiệm thu dữ kiện toàn bộ và xuất bản CMS.** Còn mở. Số lần ghi CMS ứng dụng là 0.

- Các đoạn Spear Pillar và League ở BDSP, đoạn cuối Sword/Shield và Paldea, Temple/Volo ở Hisui, cùng hồi kết Lumiose còn cần đối chiếu tiến trình ở mức chi tiết. Chưa phát hiện thêm lỗi chặn trong các tuyến đã sửa và kiểm trực tiếp.
- Nhóm Kanto Nhật và Hoenn còn cần lấy mẫu các nhánh tùy chọn, vật phẩm, encounter và đường phụ trong hang theo phiên bản.
- Các mốc Sinnoh DS, Johto DS và Unova mới được kiểm theo tuyến và mẫu trận chính. Ledger giữ các điều kiện trận và phần thưởng ngoài mẫu.
- Galar, Paldea, Hisui và Lumiose còn các chi tiết tùy chọn chưa được rà đầy đủ, gồm vị trí Diglett, biến thể raid và nhiệm vụ sau credits.
- Giữ sáu khóa vi Johto và tám khóa Sword chờ phê duyệt. Đối chiếu nguồn và bản dịch cho các lượt sửa sau bằng khóa chương và SHA hiện tại.

**NOT READY FOR BATCH 7.** Chờ quyết định riêng của chủ dự án.

## Nghiệm thu fast-track

| Trạng thái | Vị trí ngôn ngữ |
| --- | ---: |
| Accepted | 50 |
| Pending review | 1.040 |
| Reviewed with unresolved issues | 186 |
| Correction required | 0 |
| Blocked by editorial decision | 14 |

Tổng 1.290 vị trí gồm 1.284 bản seed và sáu vị trí vi Johto bị trùng ngoài tập seed. Trong 934 vị trí chờ ban đầu, 34 đã được nghiệm thu, 154 đã rà nhưng còn chi tiết, tám thuộc quyết định thứ tự Sword và 738 còn chờ. Trong giai đoạn fast-track có 216 vị trí sửa và đã đồng bộ. Cả 1.284 seed khớp preview. Xem `~/.local/state/pokedex-batch2d-preview/fast-acceptance/per-chapter-final.json` để tra theo vị trí, nguồn, SHA và biên nhận.

**Nội dung.** Còn kiểm đội hình, vật phẩm, nhánh hậu truyện, bản dịch và các bản có nguồn chưa đủ ở những vị trí được ghi trong ledger. Giới hạn phạm vi ở tuyến chính, điều kiện mở các điểm dừng, đội và phần thưởng của trận chính, tuyến hậu truyện và Legendary nổi bật, nhiệm vụ phụ liên quan, khác biệt bản và tương đương vi/en. Với DLC, kiểm điều kiện truy cập, nhánh chọn một lần, cách gặp lại, phần thưởng và mốc hoàn tất.

**Xuất bản.** CMS ứng dụng có 795 hàng dữ liệu nguyên vẹn. Cần duyệt sáu vị trí vi Johto, thứ tự Sword và phê duyệt xuất bản riêng. [Bảng quyết định của chủ dự án](WALKTHROUGH_CMS_CONFLICTS.md#bảng-quyết-định-dành-cho-chủ-dự-án)

**NOT READY FOR BATCH 7.**

**NOT READY FOR BATCH 7.** Đợt kiểm đã mở dữ liệu chương thực tế và sửa các lỗi có chứng cứ. Nghiệm thu dữ kiện toàn bộ vẫn mở.

## Tiêu chí còn mở

| Tiêu chí | Lý do chưa đóng |
| --- | --- |
| Tuyến chính, đội hình, phần thưởng, HM và khác biệt phiên bản | Nhiều chương mới có bằng chứng lịch sử hoặc rà theo mục tiêu. Cần đối chiếu từng chương còn đánh dấu chờ trong ledger. |
| Hậu truyện và nội dung tùy chọn | Còn kiểm chi tiết mốc Honey và vị trí Diglett theo khu ở Isle of Armor, raid theo bản, cách khôi phục cơ hội bắt chim/Regi ở Crown Tundra, Pokédex DLC và nhiệm vụ phụ ngoài các tuyến đã ghi. |
| Green và Blue Nhật | Đã có đủ tuyến Kanto chính và chương hậu truyện; cần xác minh toàn bộ vật phẩm, encounter và cơ chế riêng từng bản theo từng chương. |
| Ngôn ngữ | Các seed hiện có khớp vị trí và số mục theo cặp. Cần duyệt ngữ nghĩa từng chương chưa có đối chiếu độc lập và sáu vị trí vi 12–13 còn trùng ở Johto. |
| Trình tự Sword 6–9 | Thứ tự đúng đã chạy thử với tám ID trên preview; thay đổi bền vững cần biên tập viên duyệt. |
| Bài trùng và văn bản quá chung | Nhóm đoạn trùng tự động cần kiểm ngữ cảnh theo bản. Cùng văn bản có thể phù hợp với các tuyến chung, kể cả các bản Kanto. |
| Nguồn và artwork | Đã kiểm cú pháp tham chiếu, canonical entity và WebP trên preview. Cần xem lại các nguồn bị chặn hoặc timeout, kiểm chất lượng nguồn và bằng chứng theo từng khẳng định. |
| Xuất bản | Chờ quyết định cho từng bài CMS ứng dụng. |

Xem [lượt kiểm QA](WALKTHROUGH_FINAL_QA.md), [phạm vi](WALKTHROUGH_COVERAGE.md) và [trạng thái audit theo dữ kiện](WALKTHROUGH_INDEPENDENT_AUDIT.md).

## Số liệu theo vị trí và ngôn ngữ

| Trạng thái trong lượt này | Số vị trí |
| --- | ---: |
| Sửa dữ kiện theo mục tiêu | 214 |
| Green và Blue Nhật mới có nguồn trực tiếp, rà một phần | 60 |
| Nhập lại bản sửa checkpoint, còn thiếu nghiệm thu độc lập toàn chương | 50 |
| Chỉ sửa nguồn tham khảo | 26 |
| Còn chờ nghiệm thu độc lập trong lượt này | 934 |
| Tổng seed vi/en | 1.284 |
| Vị trí vi đang có hai bài và chờ biên tập ngoài tập seed | 6 |

Trong 250 bản có rà mục tiêu ở đợt trước, 230 còn khớp chính xác hash hiện tại. Trạng thái này có cột riêng trong hồ sơ từng chương. Cả 1.284 seed hiện khớp nội dung preview. Có 65 nhóm đoạn dài trùng nguyên văn từ năm vị trí trở lên cần duyệt theo ngữ cảnh. Không có lỗi bộ phân tích seed, kiểm entity hoặc kiểm WebP trong lượt đối chiếu toàn corpus.
