# Đối soát CMS walkthrough

## Xung đột tiếng Việt của Thế hệ II

CMS ứng dụng và preview có cùng 12 bài tại sáu vị trí trùng. Đã đối chiếu toàn bộ HTML theo SHA-256 UTF-8. Cả 12 hash hiện tại trùng bản chụp fast-track và preview. Model Walkthrough không lưu tác giả, thời điểm sửa hay lịch sử bản sửa. Các khác biệt về độ dài, hình và bố cục có thể thuộc nội dung do quản trị viên biên tập, vì vậy cả hai bản tại mỗi vị trí cần được lưu nguyên.

| Bản game | Vị trí | ID đề xuất làm bài chính | ID bài đồng vị trí cần giữ | ID tiếng Anh |
| --- | ---: | ---: | ---: | ---: |
| Gold | 12 | 249 | 251 | 250 |
| Gold | 13 | 254 | 253 | 252 |
| Silver | 12 | 547 | 545 | 546 |
| Silver | 13 | 549 | 550 | 548 |
| Crystal | 12 | 156 | 155 | 157 |
| Crystal | 13 | 159 | 160 | 158 |

Vị trí 12 nối Hall of Fame với Kanto qua vé do Elm cấp và tàu S.S. Aqua, sau đó mở đường đến Red ở Mt. Silver khi đủ 16 huy hiệu. Hai bài tiếng Việt trong mỗi cặp đều kể đoạn này. Bài được đề xuất có hai đề mục và sáu ảnh, tương ứng với bài tiếng Anh gốc. Bài còn lại có hai đề mục cùng chủ đề và mười ảnh. Cần lưu cả ảnh và HTML riêng của từng bản. [Kịch bản Elm](https://github.com/pret/pokegold/blob/5141f8d2348550609e7a9d181fb4c82007254805/maps/ElmsLab.asm) · [Điều kiện mở Mt. Silver](https://github.com/pret/pokegold/blob/5141f8d2348550609e7a9d181fb4c82007254805/maps/OaksLab.asm)

Vị trí 13 là chương tra cứu HM, vật phẩm nhiệm vụ và trao đổi NPC. Bài được đề xuất có ba đề mục và 12 ảnh như bài tiếng Anh gốc. Bài đồng vị trí có hai đề mục và không có ảnh. Bài chính được đề xuất cho Silver và Crystal vẫn ghi “Pokémon Gold” trong đề mục trao đổi NPC. Crystal dùng Abra để lấy Machop ở Goldenrod, Dragonair cái để lấy Dodrio ở Blackthorn, Haunter để lấy Xatu ở Pewter và có thêm giao dịch Dugtrio lấy Magneton tại Power Plant. Gold và Silver dùng cùng bảng trao đổi. [Bảng trao đổi Gold/Silver](https://github.com/pret/pokegold/blob/5141f8d2348550609e7a9d181fb4c82007254805/data/events/npc_trades.asm) · [Bảng trao đổi Crystal](https://github.com/pret/pokecrystal/blob/96e5274b540c3b7f82be6622c18b6c419ea81f72/data/events/npc_trades.asm)

### Nội dung gốc cần bảo toàn

| Game | Vị trí | CMS ID | Tiêu đề gốc | SHA-256 nội dung |
| --- | ---: | ---: | --- | --- |
| crystal | 12 | 155 | Phần 12: Hành trình khám phá Kanto & Trận quyết chiến đỉnh cao với Red tại Mt. Silver | `4858f2bf05d2a5020e88e6810d4f18f02853029a86c2165e56d4bcf19451cedf` |
| crystal | 12 | 156 | Phần 12: Hành trình Kanto & Trận quyết chiến Red trên đỉnh Mt. Silver | `0c3323ff57dc7d5ee681d2931c42518e928342f9eaa4430b04a876674fa4c506` |
| crystal | 13 | 159 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi NPC bản Crystal | `40e8bd1f8145f970d5103625bd22c5192f64729dd52199d9a85490427d2dc4e0` |
| crystal | 13 | 160 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi Pokémon Johto | `b9288ee2ff42f7f35c3284b21200c083196614953742f5b028f7a5ac3eecffe9` |
| gold | 12 | 249 | Phần 12: Hành trình Kanto & Trận quyết chiến Red trên đỉnh Mt. Silver | `0c3323ff57dc7d5ee681d2931c42518e928342f9eaa4430b04a876674fa4c506` |
| gold | 12 | 251 | Phần 12: Hành trình khám phá Kanto & Trận quyết chiến đỉnh cao với Red tại Mt. Silver | `4858f2bf05d2a5020e88e6810d4f18f02853029a86c2165e56d4bcf19451cedf` |
| gold | 13 | 253 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi Pokémon Johto | `b9288ee2ff42f7f35c3284b21200c083196614953742f5b028f7a5ac3eecffe9` |
| gold | 13 | 254 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi NPC bản Gold | `9ab42482a9ca26787fbca4ba45c27dcce118560819d7409ae41e94f8c7b2dfc0` |
| silver | 12 | 545 | Phần 12: Hành trình khám phá Kanto & Trận quyết chiến đỉnh cao với Red tại Mt. Silver | `4858f2bf05d2a5020e88e6810d4f18f02853029a86c2165e56d4bcf19451cedf` |
| silver | 12 | 547 | Phần 12: Hành trình Kanto & Trận quyết chiến Red trên đỉnh Mt. Silver | `0c3323ff57dc7d5ee681d2931c42518e928342f9eaa4430b04a876674fa4c506` |
| silver | 13 | 549 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi NPC bản Silver | `501586284e4eb887ba182dca8babb3a1bdf0e1f5641cd57e2aa7d76aedd95e3c` |
| silver | 13 | 550 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi Pokémon Johto | `b9288ee2ff42f7f35c3284b21200c083196614953742f5b028f7a5ac3eecffe9` |

Không có liên kết `href` trong HTML gốc của 12 bài hoặc sáu bài tiếng Anh đối chiếu. Không có FK PostgreSQL tham chiếu bảng Walkthrough ở preview. Tham chiếu từ bookmark hay hệ thống bên ngoài chưa thể kiểm chứng.

### Phê duyệt cần có

1. Biên tập viên xác nhận bài chính và bài đồng vị trí cho từng cặp trong bảng. Giữ nguyên ID, thứ tự và HTML gốc của cả 12 bài trong quá trình duyệt. Cần quyết định riêng cách truy cập bài đồng vị trí từ CMS và các liên kết sẵn có nếu chọn ẩn bài khỏi điều hướng mặc định.
2. Duyệt bản tiếng Việt mới cho từng vị trí, đối chiếu với tiếng Anh đã sửa và xác nhận nội dung, hình minh họa nào phải giữ. Lưu HTML gốc, metadata và SHA-256 theo từng ID trước mọi sửa đổi.
3. Sau khi duyệt cả sáu lựa chọn, diễn tập phương án trên preview. Kiểm bộ đếm bài, ID, hash, liên kết cũ, danh sách chương và hoàn tác trước khi quyết định thay đổi CMS ứng dụng. Workflow cập nhật hiện tại từ chối vị trí có hai hàng nên cần cơ chế chọn bài chính được duyệt. Sáu vị trí vẫn chờ xử lý.

### Sửa lỗi dữ kiện

Đã sửa riêng mục 12 và 13 cho Gold, Silver và Crystal với dữ liệu game được ghim theo revision. Các bản cũ xếp S.S. Ticket sau Red hoặc đưa người chơi qua Cerulean Cave. Một số còn đưa Mewtwo, Safari Zone, vật phẩm nhiệm vụ sai đời game hoặc GTS vào hướng dẫn. Các bản sửa dùng đúng điều kiện mở Kanto, giải quyết Machine Part, bật Poké Flute từ radio, điều kiện 16 huy hiệu, đội Red và bảng HM/trao đổi NPC theo phiên bản. Sáu phần tử seed đã sửa được lập thành ba plan chỉ đọc, hai đề xuất và không có xung đột trong mỗi plan, kèm bản gốc đầy đủ trong thư mục state ngoài Git.

Đã sửa thêm Gold, Silver và Crystal 14–15 ở cả hai ngôn ngữ. Các bản sửa xác định đúng 26 dạng Unown, thứ tự nhận cánh và cấp của Ho-Oh, Lugia theo phiên bản. Gold và Silver hướng dẫn S.S. Ticket sau Hall of Fame, nhiệm vụ Pass và hoạt động phụ. Crystal hướng dẫn Suicune tại Tin Tower, sự kiện Celebi trên Virtual Console và Battle Tower ở phía tây Olivine. Sáu plan chỉ đọc có tổng cộng 12 đề xuất và không có xung đột. [Dữ liệu Gold/Silver](https://github.com/pret/pokegold/tree/5141f8d2348550609e7a9d181fb4c82007254805)

Các lỗi lân cận ghi nhận khi rà soát, với số chương theo seed. Các vị trí 2–11 của Silver và Crystal đã có bản sửa vi/en với 40 đề xuất, được lập riêng thành bốn plan preview chỉ đọc. Nội dung dùng chung được đối chiếu theo bảng đội hình, bản đồ và kịch bản game. Bản Crystal bổ sung Floria, Eusine, Clear Bell, Suicune và bài kiểm tra ở Dragon Shrine theo đúng tiến trình.

- Gold 11, vi/en, từng đặt điều kiện hậu truyện sau Red và nhắc đến Battle Tower. Mốc đúng là S.S. Ticket sau Hall of Fame và Battle Tower ở Crystal. [Battle Tower Crystal](https://github.com/pret/pokecrystal/blob/96e5274b540c3b7f82be6622c18b6c419ea81f72/maps/BattleTowerOutside.asm)
- Silver EN 2–5. Chương 2 yêu cầu Cut trước khi có Hive Badge và gắn Headbutt với Department Store. Chương 3 dùng Spell Tag để tiến hóa Slowpoke thành Slowking. Chương 4 đặt ba Gym và Safari Zone tại Goldenrod, chương 5 gọi Janine là Gym Leader ở Ecruteak và đưa Snorlax lên Route 35. [Bản đồ và kịch bản Gold/Silver](https://github.com/pret/pokegold/tree/5141f8d2348550609e7a9d181fb4c82007254805/maps)
- Silver EN 6–11. Chương 6–7 đặt Jasmine ở Goldenrod và dùng Safari Zone làm đường chính. Chương 8 đặt Pryce ở Gym thứ tám trong tiêu đề. Chương 9–10 nối sai Route 45/46 với Ice Path và Victory Road. Chương 10 đưa Crabominable vào Elite Four, chương 11 mô tả sai đội Will và thêm Battle Tower, Safari Zone cùng Mewtwo. [Bản đồ Gold/Silver](https://github.com/pret/pokegold/tree/5141f8d2348550609e7a9d181fb4c82007254805/maps) · [Đội hình đối thủ](https://github.com/pret/pokegold/blob/5141f8d2348550609e7a9d181fb4c82007254805/data/trainers/parties.asm)
- Crystal EN 2–5, 9–11. Chương 2 ghi Running Shoes. Chương 3 liệt kê sai đội đối thủ sau Slowpoke Well. Chương 4 đặt SquirtBottle ở Route 35 và yêu cầu Flash để vào Underground. Chương 5 ghi Pokémon Center của Ecruteak đóng cửa vì Bill. Chương 9 đặt trận với Silver trong khu Warehouse thay vì Underground trước Warehouse. Chương 10 đặt League trên năm đảo, chương 11 gán họ Alakazam vào đội Will. Cả hai ngôn ngữ đã có đề xuất sửa. Rà soát mở rộng cũng phát hiện sai đường từ Ecruteak đến Olivine, sai đội Chuck, Jasmine và Pryce cùng sai lối vào căn cứ Mahogany ở Crystal 6–8. [Bản đồ Crystal](https://github.com/pret/pokecrystal/tree/96e5274b540c3b7f82be6622c18b6c419ea81f72/maps) · [Đội hình đối thủ](https://github.com/pret/pokecrystal/blob/96e5274b540c3b7f82be6622c18b6c419ea81f72/data/trainers/parties.asm)

## Định danh preview và biên nhận

Số liệu chụp trước khi áp dụng các bản sửa mới. Preview có 1.180 hàng tại 1.174 vị trí duy nhất. CMS ứng dụng có 795 hàng tại 789 vị trí duy nhất. Cùng sáu vị trí tiếng Việt nói trên tạo toàn bộ phần chênh giữa hàng và vị trí duy nhất.

| So sánh 795 hàng CMS với preview | Số hàng |
| --- | ---: |
| Cùng ID và cùng game, ngôn ngữ, vị trí | 734 |
| Cùng vị trí, ID preview khác | 49 |
| Chưa có vị trí trong preview lúc chụp | 12 |

Trong 734 hàng cùng ID và vị trí, 722 hash nội dung preview khớp đầu ra plan cập nhật và 12 hàng khớp trọn vẹn CMS ứng dụng. Bản CSV fast-track có 536 ID ứng dụng và cả 536 hash nội dung vẫn trùng khi đọc lại ứng dụng. CSV này không chứa 259 ID ứng dụng còn lại. Bản chụp ứng dụng hiện tại giữ hash của đủ 795 ID để kiểm sau.

Trong 49 ID thay thế, 37 ID ứng dụng trùng ID số của hàng preview thuộc game hoặc ngôn ngữ khác. Các bài Alpha Sapphire và Black tương ứng nằm ở ID preview 796–832. Có 12 bài FireRed và LeafGreen ở vị trí 4–6 vi/en nằm ở ID preview 1–12. Mười hai bài FireRed và LeafGreen vị trí 1–3 vi/en còn thiếu lúc chụp. Crosswalk theo ID và vị trí, snapshot chỉ đọc và plan được lưu ngoài Git trong thư mục `final-audit` của profile preview.

Preview có 397 biên nhận đang hoạt động trong 406 biên nhận. Cả 397 khớp game, ngôn ngữ và vị trí trong plan gốc có SHA khớp. 395 hàng khớp trọn payload plan chèn. Hai hàng đã được cập nhật và khớp hash đầu ra của plan cập nhật cho đúng ID và vị trí. Chín biên nhận Emerald tiếng Anh đã rollback mang ID 13, 15, 17, 19, 21, 23, 25, 27, 29 hiện thuộc bài Alpha Sapphire. Cờ rollback phân biệt các biên nhận lịch sử với các biên nhận còn hiệu lực. Sequence và ID cao nhất cùng là 1204, `is_called=true` tại thời điểm chụp.

Giữ crosswalk làm bằng chứng cho việc đối chiếu và dùng bộ ba game/ngôn ngữ/vị trí để kiểm trước khi lập plan. Trước khi cân nhắc đổi ID preview, cần một plan riêng có kiểm hash toàn hàng, kiểm xung đột ID, ánh xạ tất cả biên nhận còn hiệu lực, giữ biên nhận lịch sử và thử khôi phục trên PostgreSQL cách ly. Báo cáo này chỉ dùng giao dịch đọc ở CMS ứng dụng và preview.

## Kiểm chứng đã chạy

- `PrismaClient.$transaction` với `SET TRANSACTION READ ONLY` và Repeatable Read cho 795 hàng CMS ứng dụng.
- `docker exec ... psql` với `BEGIN READ ONLY` cho bảng Walkthrough, sequence, FK và biên nhận preview.
- Đối chiếu SHA-256 của CSV, ID/vị trí, và nội dung plan với bản chụp hiện thời.
- `node --import tsx scripts/review-walkthrough.ts --dry-run` trên đích loopback đã xác minh cho sáu bài tiếng Anh ở vị trí 12–13 và 12 bài Gold/Silver/Crystal vi/en ở vị trí 14–15. Cộng thêm 40 bài Silver/Crystal vi/en ở vị trí 2–11, kết quả có 58 đề xuất và không có xung đột.

## Kiểm chứng sau khi áp dụng trên preview

Snapshot hoàn chỉnh của 795 hàng CMS ứng dụng ở đầu và cuối đợt trùng từng byte khi dùng cùng định dạng xuất. SHA-256 là `9698d66ccebd98f4bc13774e6c991397f3fef0b0acdf43b2a402fad9b1c70916`. Preview hiện ánh xạ được đủ 795 bài, gồm 734 giữ cùng ID và 61 dùng ID khác trong preview. Mười hai bài FireRed/LeafGreen ở vị trí 1–3 đã nhập bằng bản được duyệt. Các vị trí còn lại giữ nguyên khóa chương.

Toàn bộ 12 bài xung đột vẫn nguyên vẹn. Sáu bản dịch mới cho vi 12–13 được lưu trong `finalization/{gold,silver,crystal}-vi-12-13-editorial/draft.json`. Ba dry-run cho đúng sáu xung đột và 0 đề xuất được phép ghi. Các lỗi nội dung Johto 2–11 đã được sửa vi/en qua reviewed update; các ví dụ lỗi cũ ở trên được giữ để truy vết.

Sword cần duyệt tám thay đổi vị trí. Thứ tự đề xuất ở cả hai ngôn ngữ là Bea 9→6, Opal 6→7, Gordie 7→8 và Piers 8→9. Hồ sơ `finalization/sword-gym-order-proposal-after-review.json` giữ từng ID, tựa chương, SHA gốc và SHA hiện tại. Thứ tự đã lưu chưa đổi. [Trận Gym Sword](https://www.serebii.net/swordshield/gyms.shtml)

## Kiểm lại ngày 2026-12-03

Sáu đề xuất vẫn chọn Gold 249/254, Silver 547/549, Crystal 156/159 làm bài chính. Giữ ID và dữ liệu của sáu bài đồng vị trí. Sau khi duyệt bản dịch đối chiếu với en, đề xuất ưu tiên bài chính trong bộ chọn và giữ truy cập tới bài đồng vị trí qua URL theo ID. Cần quyết định cách hiển thị bài đồng vị trí trước khi thay đổi giao diện hoặc vị trí. Hồ sơ `resume-20261203/johto-editorial-proposals.json` lưu ID, SHA bài chính, SHA bài còn lại và SHA bản en dùng đối chiếu.

Hoán vị Sword đã thử trong giao dịch có savepoint trên preview. Trước khi thử, tám ID, tựa, vị trí và SHA nội dung khớp đề xuất. Trong giao dịch, Bea → Opal → Gordie → Piers xuất hiện ở vị trí 6–9 vi/en và nội dung từng ID giữ nguyên. Sau khi trả lại savepoint, cả tám hàng được đối chiếu lại với bản chụp trước thử. Hồ sơ `resume-20261203/sword-reorder-trial.json` ghi kết quả. Việc áp dụng bền vững trên preview chờ duyệt biên tập.

## Bảng quyết định dành cho chủ dự án

| Phạm vi | Bài vi chính ↔ en | Bài vi lưu trữ | Quyết định cần duyệt |
| --- | --- | --- | --- |
| Gold 12 | 249 ↔ 250 | 251 | Duyệt bản vi theo bản en và cách mở bài lưu trữ |
| Gold 13 | 254 ↔ 252 | 253 | Duyệt bản vi theo bản en và cách mở bài lưu trữ |
| Silver 12 | 547 ↔ 546 | 545 | Duyệt bản vi theo bản en và cách mở bài lưu trữ |
| Silver 13 | 549 ↔ 548 | 550 | Duyệt bản vi theo bản en và cách mở bài lưu trữ |
| Crystal 12 | 156 ↔ 157 | 155 | Duyệt bản vi theo bản en và cách mở bài lưu trữ |
| Crystal 13 | 159 ↔ 158 | 160 | Duyệt bản vi theo bản en và cách mở bài lưu trữ |
| Sword vi/en 6–9 | 937/953 → 934/950 → 935/951 → 936/952 | | Duyệt hoán vị trên preview |

### Bản gốc Johto

| Phạm vi | ID | Tiêu đề gốc | Nội dung gốc | SHA-256 HTML |
| --- | ---: | --- | --- | --- |
| Gold 12 | 249 | Phần 12: Hành trình Kanto & Trận quyết chiến Red trên đỉnh Mt. Silver | Vé tàu, Gym Kanto và đội Red, sáu ảnh | `0c3323ff57dc7d5ee681d2931c42518e928342f9eaa4430b04a876674fa4c506` |
| Gold 12 | 251 | Phần 12: Hành trình khám phá Kanto & Trận quyết chiến đỉnh cao với Red tại Mt. Silver | Hướng dẫn Gym Kanto và bảng khắc chế Red, mười ảnh | `4858f2bf05d2a5020e88e6810d4f18f02853029a86c2165e56d4bcf19451cedf` |
| Gold 13 | 254 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi NPC bản Gold | Ba mục về HM, vật phẩm nhiệm vụ và trao đổi NPC, mười hai ảnh | `9ab42482a9ca26787fbca4ba45c27dcce118560819d7409ae41e94f8c7b2dfc0` |
| Gold 13 | 253 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi Pokémon Johto | Hai mục về HM, vật phẩm và trao đổi NPC bằng văn bản | `b9288ee2ff42f7f35c3284b21200c083196614953742f5b028f7a5ac3eecffe9` |
| Silver 12 | 547 | Phần 12: Hành trình Kanto & Trận quyết chiến Red trên đỉnh Mt. Silver | Vé tàu, Gym Kanto và đội Red, sáu ảnh | `0c3323ff57dc7d5ee681d2931c42518e928342f9eaa4430b04a876674fa4c506` |
| Silver 12 | 545 | Phần 12: Hành trình khám phá Kanto & Trận quyết chiến đỉnh cao với Red tại Mt. Silver | Hướng dẫn Gym Kanto và bảng khắc chế Red, mười ảnh | `4858f2bf05d2a5020e88e6810d4f18f02853029a86c2165e56d4bcf19451cedf` |
| Silver 13 | 549 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi NPC bản Silver | Ba mục về HM, vật phẩm nhiệm vụ và trao đổi NPC, mười hai ảnh | `501586284e4eb887ba182dca8babb3a1bdf0e1f5641cd57e2aa7d76aedd95e3c` |
| Silver 13 | 550 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi Pokémon Johto | Hai mục về HM, vật phẩm và trao đổi NPC bằng văn bản | `b9288ee2ff42f7f35c3284b21200c083196614953742f5b028f7a5ac3eecffe9` |
| Crystal 12 | 156 | Phần 12: Hành trình Kanto & Trận quyết chiến Red trên đỉnh Mt. Silver | Vé tàu, Gym Kanto và đội Red, sáu ảnh | `0c3323ff57dc7d5ee681d2931c42518e928342f9eaa4430b04a876674fa4c506` |
| Crystal 12 | 155 | Phần 12: Hành trình khám phá Kanto & Trận quyết chiến đỉnh cao với Red tại Mt. Silver | Hướng dẫn Gym Kanto và bảng khắc chế Red, mười ảnh | `4858f2bf05d2a5020e88e6810d4f18f02853029a86c2165e56d4bcf19451cedf` |
| Crystal 13 | 159 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi NPC bản Crystal | Ba mục về HM, vật phẩm nhiệm vụ và trao đổi NPC, mười hai ảnh | `40e8bd1f8145f970d5103625bd22c5192f64729dd52199d9a85490427d2dc4e0` |
| Crystal 13 | 160 | Phần 13: Toàn tập HMs, Vật phẩm Nhiệm vụ & Trao đổi Pokémon Johto | Hai mục về HM, vật phẩm và trao đổi NPC bằng văn bản | `b9288ee2ff42f7f35c3284b21200c083196614953742f5b028f7a5ac3eecffe9` |

Ưu tiên các bài chính vì cấu trúc và số ảnh tương ứng với bài en gốc. Duyệt bản vi mới theo bản en hiện hành, đặc biệt tên phiên bản và danh sách trao đổi Crystal ở chương 13. Giữ bài phụ tại khóa hiện tại và đề xuất giữ đường truy cập theo ID. Cách này giữ ánh xạ song ngữ của bảng mà không tạo thêm một vị trí chương độc lập.

Sau phê duyệt, chụp toàn bộ 12 bài vi và sáu bài en trong giao dịch đọc trên preview. Xác minh ID, game, ngôn ngữ, vị trí, tiêu đề và SHA trước khi thử ánh xạ hiển thị. Thử bằng fixture hoặc giao dịch có savepoint. Nếu cần sửa bài chính, lưu HTML và metadata gốc riêng và yêu cầu một plan theo ID cho vị trí trùng, vì importer thông thường chặn khóa trùng. Để hoàn tác, gỡ ánh xạ ưu tiên và phục hồi bản chụp bài chính nếu từng áp dụng bản dịch, có kiểm SHA trạng thái sau khi ghi. Kiểm lại cả 12 SHA gốc.

### Thứ tự Sword

| Chương | Vị trí hiện tại → đề xuất | ID preview vi / en |
| --- | --- | --- |
| Bea và Huy hiệu Đấu | 9 → 6 | 937 / 953 |
| Opal và Huy hiệu Tiên | 6 → 7 | 934 / 950 |
| Gordie và Huy hiệu Đá | 7 → 8 | 935 / 951 |
| Piers và Huy hiệu Bóng tối | 8 → 9 | 936 / 952 |

Bea ở Stow-on-Side trước Opal ở Ballonlea. Sau đó đến Gordie tại Circhester rồi Piers tại Spikemuth. Tám ID chỉ thuộc preview. Lượt kiểm này xác nhận vị trí và SHA vẫn khớp đề xuất trước lần thử. Hồ sơ `resume-20261203/sword-reorder-trial.json` đối chiếu thứ tự thử, hash nội dung và bản chụp đã khôi phục qua savepoint. Khi được duyệt, dùng phép hoán vị ngược theo tám ID và kiểm lại toàn hàng để hoàn tác. [Các Gym Sword và Shield](https://www.serebii.net/swordshield/gyms.shtml)

## Tái xác nhận hồ sơ ở lượt audit theo rủi ro

Đối chiếu bản xuất CMS chỉ đọc và snapshot preview với hồ sơ đã duyệt để chuẩn bị quyết định. Cả 12 bài Johto khớp toàn hàng. Tám bài Sword khớp ID, tiêu đề, thứ tự hiện tại và SHA. Giữ nguyên đề xuất và bằng chứng savepoint trong bảng trên. Sáu khóa Johto không có seed gồm `gold/vi/12`, `gold/vi/13`, `silver/vi/12`, `silver/vi/13`, `crystal/vi/12` và `crystal/vi/13`. Mỗi khóa có hai hàng CMS và hai hàng preview. Tám vị trí Sword có seed và đã đồng bộ, nhưng vẫn chờ phê duyệt hoán vị.
