# Backlog bảo trì Batch 7

Chủ dự án đã chấp nhận hoãn các mục dưới đây để tiếp tục phát triển. Mốc QA và dữ liệu đã xác minh nằm trong [báo cáo Batch 7](BATCH_7_REPORT.md).

## Encounter và coverage theo phiên bản

| Phạm vi | Dữ liệu encounter theo phiên bản còn thiếu |
| --- | --- |
| Brilliant Diamond và Shining Pearl | 0 hàng cho `brilliant-diamond` và `shining-pearl`. |
| Legends: Arceus | 0 hàng cho `legends-arceus`. |
| Scarlet và Violet | 0 hàng cho `scarlet` và `violet`. |
| The Teal Mask | 0 hàng cho `the-teal-mask-scarlet` và `the-teal-mask-violet`. |
| The Indigo Disk | 0 hàng cho `the-indigo-disk-scarlet` và `the-indigo-disk-violet`. |
| Legends: Z-A và Mega Dimension | 0 hàng cho `legends-za` và `mega-dimension`. |

Isle of Armor hiện có 7.150 hàng Sword và 7.148 hàng Shield. Crown Tundra có 5.618 hàng Sword và 5.571 hàng Shield. Sáu hàng Yellow vẫn chờ đối chiếu slot/version. Khi có nguồn tái lập được, giữ định danh form, area, phương thức, điều kiện và phạm vi đúng bản phát hành. Learnset tách riêng vẫn thiếu ở Isle of Armor, Crown Tundra, The Teal Mask, The Indigo Disk và Mega Dimension. Điều kiện tiến hóa cho một số form và availability theo bản game còn cần bằng chứng. [Coverage](BATCH_7_DATA_COVERAGE.md)

## Artwork

Bốn form dưới đây đều thiếu cả ảnh thường và shiny trong Pokémon và Variety. Giữ placeholder hiện có cho đến khi tìm được tài sản đúng form.

| Form | ID nguồn | Biến thể thiếu |
| --- | ---: | --- |
| Koraidon Limited Build | 10264 | Thường, shiny |
| Koraidon Swimming Build | 10266 | Thường, shiny |
| Miraidon Low-Power Mode | 10268 | Thường, shiny |
| Miraidon Aquatic Mode | 10270 | Thường, shiny |

## Damage Calculator

Chế độ Modern estimate tính singles với stat/type hiện đại và phạm vi fixed-power. Chế độ lịch sử tính singles ở Platinum, HeartGold, SoulSilver, Black, White, Black 2 và White 2 với stat/type Gen IV/V, Move theo version group và Ability assignment có bằng chứng. Các game còn lại chưa có chế độ tính lịch sử. Backlog gồm luật Gen I–III, các game ngoài danh sách, biến thể luật Legends/Champions, doubles, multi-hit, biến hình, power/sát thương phụ thuộc trạng thái chưa mô hình hóa và Ability cần điều kiện kích hoạt bổ sung. Vite vẫn cảnh báo kích thước chunk Calculator.

## Team Builder

Draft cục bộ giữ nguyên lựa chọn. Team Builder chặn thêm chiêu trùng, đối chiếu form và loài với encounter theo version, move với learnset theo nhóm, Ability với slot và hidden assignment, và item với cơ chế cầm đồ cùng bằng chứng nguồn. Thiếu bằng chứng được hiển thị là Unknown.

Backlog gồm availability đầy đủ qua trade, transfer, event và DLC, điều kiện đạt form hoặc Hidden Ability, tương thích đồng thời giữa các nguồn học chiêu, item theo quy tắc bản game, và luật cấp đội theo format như Species Clause, Item Clause, banlist và hạn chế Pokémon đặc biệt.
