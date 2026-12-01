# Độ phủ dữ liệu và đề xuất mở rộng schema

[Báo cáo đọc PostgreSQL](DATABASE_AUDIT.md) có số đếm theo model. [JSON](database-audit.json) có khóa thiếu và khác biệt, cùng SHA của snapshot. [Nguồn](DATA_SOURCES.md) mô tả tính cập nhật và các mốc phát hành.

## Phạm vi so sánh

- **Loài và form:** National species theo `pokemon_species.id`. Với dòng mặc định thiếu species ID, audit dùng National number làm khóa đối chiếu. Dòng Pokémon được so theo source `pokemon.id` với trường legacy `pokedexNumber`. `PokemonVariety` so theo cặp ID/tên non-default Pokémon; CSV `pokemon_forms` chứa namespace khác, chỉ dùng thống kê cho đến khi có bảng ánh xạ. Chưa xác minh hết trạng thái battle-only, giới tính, cụ thể Mega Dimension và độ phủ theo game.
- **Type, Ability, Move, Item:** chỉ so 18 type chiến đấu chuẩn. Ability, Move, Item so slug vì Prisma ID nội bộ. Catalog nguồn có thể chứa move hoặc item ngoài game chính. Nhóm khác biệt chỉ là ứng viên sau khi duyệt loại phát hành, ngôn ngữ và version.
- **Learnset:** so bộ ba Pokémon ID, slug move, learn method. CSV thực tế mang version group, cấp và thứ tự. Khóa ba trường ở DB có thể gộp các phiên bản và cấp; phần trăm chỉ mô tả projection. Seed lịch sử lấy detail cuối; cần lấy từng detail theo version thay vì cho rằng bản cuối áp dụng mọi game.
- **Evolution:** so đồ thị loài, chưa có điều kiện. Điều kiện theo version group, dạng yêu cầu, thời điểm, item, trade, friendship, môi trường, weather, party hoặc biểu thức đặc biệt cần được lưu có cấu trúc. Đừng chuyển temporary form thành cạnh evolution.
- **Encounter:** so Pokémon ID, area slug ghép từ location/area, version. Một số slug cục bộ thuộc convention riêng; source có nhiều method/slot và các version không đồng đều. So khớp không xác minh tỷ lệ, exclusivity, playable availability, gift, trade, scripted, raid hay điều kiện xuất hiện. Cần phân biệt slot rarity của nguồn và xác suất giao diện trước khi trình bày.
- **DexEntry:** map FK Prisma sang loài và ghép slug Pokédex. Snapshot gồm National và các Pokédex ngoài phạm vi ứng dụng. Hai game cùng khu vực có thể khác danh sách; không suy ra exclusivity hoặc khả năng xuất hiện chỉ từ DexEntry.
- **Nội dung đa ngôn ngữ:** Walkthrough có scope ngôn ngữ; phần lớn catalog chỉ có một trường nội dung không kèm locale. Chưa định lượng được độ phủ vi/en của catalog Pokémon, Ability, Move và Item. Nguồn trống sau truy vấn thành công và yêu cầu thất bại được tách riêng trong plan Ability.
- **API runtime:** kiểm kê báo cáo cột PostgreSQL. Các dịch vụ bổ sung fallback hoặc dữ liệu on-demand có thể trả khác. Hệ thống xét nguồn riêng cho Pokédex theo phiên bản cần kiểm thử riêng.

## Đề xuất migration cộng thêm

| Khu vực | Cấu trúc đề xuất |
| --- | --- |
| Pokémon / form | Bảng crosswalk gắn ID Prisma với ID riêng cho từng namespace species, Pokémon và pokemon_form; đánh dấu default, gender, battle-only, game availability và provenance. Giữ các ID đang dùng cho favorite và team. |
| Ability | Catalog ID nguồn, bảng nội dung locale + version group; bảng nối gồm Pokémon ID, Ability ID, slot, hidden và version group. Giữ quan hệ cũ trong giai đoạn tương thích. |
| Move / learnset | Bảng move properties versioned có null đúng nghĩa và long/short effect theo locale; bảng learnset versioned có source Pokémon, move, method, level, version group, order và chi tiết nguồn. Không ghi đè khóa cũ. |
| Tiến hóa | Bảng điều kiện nối cặp dạng/loài, trigger, version group, nhiều nhánh điều kiện và provenance. Có thể tái tạo cạnh legacy từ các điều kiện đã được xác minh. |
| Item / location | Item source ID, pocket, locale, game scope; region, location, location area và version độc lập. Encounter slot tách method, min/max, condition, rarity, kind và version. DexEntry dùng khóa Pokédex, lưu relation khi có bằng chứng về availability. |
| Walkthrough | Thêm logical chapter key và phiên bản dịch liên kết, ràng buộc duy nhất theo phạm vi sau khi giải quyết dữ liệu cũ; lưu provenance và trạng thái review. Giữ ID chương cũ và toàn bộ chỉnh sửa CMS. |

Tạo bảng phụ nullable trên bản sao đã được phê duyệt. Backfill theo khóa đối chiếu có nguồn, xuất báo cáo xung đột, bật đọc bóng và so kết quả trước khi chuyển đường đọc. Viết kiểm thử các trường hợp form đụng ID, phiên bản học move, tiến hóa nhiều điều kiện, gặp Pokémon theo game và bản dịch chương. Có thể quay lại đường đọc cũ nếu khác biệt chưa được duyệt. Giữ bảng cũ và bản sao khôi phục; migration và thay đổi GraphQL thuộc bước duyệt riêng.

## Batch 2 — thứ tự triển khai đề xuất

1. Tạo crosswalk ngoại vi với namespace riêng (`species`, `pokemon`, `pokemon_form`), unique theo namespace + external ID, FK về khóa Prisma ổn định và provenance. Backfill các khóa khớp chính xác trước. Giữ public ID legacy 10154/10160/10500. Ánh xạ ba ID Prisma legacy 1024/53/1352 sang ba dòng canonical 242/250/657 đã tồn tại. Dùng các dòng canonical cho source 10282/10283/10286. Tạo bản ghi riêng cho Togedemaru Totem và Pikachu World Cap với khóa nội bộ mới sau khi thông qua chiến lược ID public để tránh va chạm. Duy trì fixture cho dữ liệu client lưu số legacy và kiểm favorite, team, artwork, search và detail.
2. Thêm assignment Ability theo Pokémon ID Prisma, Ability ID Prisma, version group, slot, hidden và source. Dùng snapshot hiện tại làm lớp provenance riêng; chỉ gán version cụ thể khi có bằng chứng. So kết quả tập Ability cũ với kết quả bảng mới trước khi chuyển đọc.
3. Thêm learnset versioned, điều kiện tiến hóa và encounter slot bằng các bảng phụ. Giữ nguyên bản ghi thiếu method, level, chance ở trạng thái chưa xác minh. Không suy diễn xác suất. Xử lý cạnh 262 Phione–Manaphy bằng patch riêng giới hạn theo đúng ba giá trị trong báo cáo, có đối chiếu trước/sau và bản sao để phục hồi.
4. Thêm logical chapter key và quan hệ bản dịch nullable. Backfill bằng bản đồ chương đã duyệt, không suy từ vị trí đang trùng. Giữ ID CMS, tựa và nội dung khi thực hiện backfill. Kiểm version/lang, thứ tự và chiến lược phục hồi trước khi thêm ràng buộc duy nhất.

Các bảng phụ và ánh xạ dùng triển khai cộng thêm. Giai đoạn đầu thử rerun và rollback trên PostgreSQL cô lập, giữ đường đọc GraphQL hiện tại. Chuyển đường đọc từng nhóm chỉ sau khi so dữ liệu và hợp đồng. Khi hoàn tác, tắt đường đọc mới trước, giữ bảng cũ và dữ liệu phát sinh, sau đó xử lý bản sao và các dòng bất nhất.

### Đề xuất SQL định danh đã thử trên PostgreSQL cô lập

[SQL cộng thêm](../pokedex-backend/prisma/sql/proposals/batch-2-pokemon-identity.sql) tách ID ngoại vi theo namespace và ánh xạ alias nội bộ. Namespace species trỏ vào dòng Pokémon mặc định của loài, pokemon trỏ vào dòng canonical của Pokémon nguồn, còn pokemon_form cần đối chiếu form nguồn trước khi gán. Backfill từ dữ liệu đã đối chiếu, lưu revision và báo cáo khóa thiếu hoặc đụng. Hai form nguồn 10154 và 10160 cần chính sách cấp public ID mới vì namespace công khai cũ đã dùng hai số này.

Sau backfill, đọc đối chiếu search/detail, danh sách Mega, team và favorite. Cần xử lý trùng hiển thị vì sửa cha sẽ đưa mỗi cặp canonical/legacy về cùng một loài. Tắt đường đọc mới khi hoàn tác, xuất dữ liệu của hai bảng phụ trước khi cân nhắc gỡ. [SQL rollback thử nghiệm](../pokedex-backend/prisma/sql/proposals/batch-2-pokemon-identity.rollback.sql) áp dụng lúc chưa có phụ thuộc và dữ liệu cần giữ. Các đề xuất Ability, learnset, evolution condition, encounter và chapter identity chưa có DDL được thử.

## Batch 2B — độ phủ Move

140 ứng viên đã được kiểm ID, slug, generation, type, damage class, power, accuracy và PP với API. 36 đủ điều kiện thử nhập, gồm 21 move main-series và 15 move có phạm vi game riêng. 104 ứng viên được giữ ngoài lượt nhập, gồm 53 Z-Move, 19 Max Move, 18 Shadow Move, 5 move chỉ dành cho NPC, 4 move phân phối qua sự kiện, 3 move cơ chế chiến đấu và 2 hành động partner chưa có bằng chứng learnset trong snapshot. Snapshot không có dòng G-Max. 10 trong 36 move đủ điều kiện thiếu effect tiếng Anh trong nguồn và giữ null. [Manifest theo ứng viên](batch-2-progress.json)

Dữ liệu Move mới là catalog một bộ thông số. Cần bảng thuộc tính theo version group và kiểm khả dụng trước khi dùng thông số hoặc mô tả để kết luận cơ chế từng phiên bản. Sau Move, Item cần đối chiếu riêng phạm vi game, giá snapshot so với API, pocket và ảnh trước khi duyệt import.

### Đề xuất Ability assignment đã thử trên PostgreSQL cô lập

Bảng phụ lưu khóa Pokémon và Ability Prisma, ID Ability nguồn, slot, hidden, revision và version group tùy chọn. Unique index tách slot theo snapshot và theo version group. Giá trị version group trống giữ assignment cấp snapshot. Chỉ gán phạm vi game khi nguồn xác nhận. Fixture thêm đủ 527 assignment cho 315 Pokémon, gồm 397 slot thường và 130 hidden, chạy lại với 0 hàng mới. Thử rollback gỡ bảng phụ và giữ 315 Pokémon fixture. Quan hệ Ability legacy và mô tả biên tập giữ nguyên trong test. [DDL đề xuất](../pokedex-backend/prisma/sql/proposals/batch-2-ability-assignment.sql) · [Rollback](../pokedex-backend/prisma/sql/proposals/batch-2-ability-assignment.rollback.sql)

Đối chiếu lại đủ 30 ứng viên Ability main-series. Ba alias Mega có bằng chứng nhất quán giữa PokéAPI live và snapshot qua ID canonical, gồm Mega Meganium với Mega Sol, Mega Feraligatr với Dragonize và Mega Emboar với Mold Breaker. Chín form còn lại trả assignment rỗng ở cả hai nguồn. Cần thử đường đọc alias canonical và đối chiếu dữ liệu theo phiên bản trước khi đổi GraphQL.

## Batch 2D — Item, alias và learnset

Preview thêm 221 Item từ 222 ứng viên. Strange Ball ở namespace ID 2219 chỉ dùng làm marker khi chuyển Pokémon và giữ ngoài catalog vật phẩm có thể nhận. Có 90 giá dương chỉ ở CSV và 132 cặp giá 0/null; cả 221 hàng mới giữ cost null. Pinned sprite giải mã thành công cho 222 ứng viên, trong đó 61 ứng viên có WebP cục bộ hợp lệ. Catalog nguồn phân loại Teal Mask và Crystal Cluster vào event-items; đây là vật phẩm sự kiện trong cốt truyện. [Manifest](batch-2-progress.json)

Ba alias Mega và sáu khóa source namespace đã có trong preview. Đọc catalog thông thường bỏ alias; tra theo ID tường minh giữ số cũ và dùng ảnh canonical. Ability assignment có 527 hàng phạm vi snapshot. Việc cấp public ID riêng cho Togedemaru Totem và Pikachu World Cap còn chờ đối chiếu phiên bản và khóa tham chiếu.

Versioned learnset đã thêm 16.486 dòng FireRed/LeafGreen vào bảng phụ gồm 4.049 Level Up, 8.079 TM, 962 HM, 979 Egg và 2.417 Tutor. Chạy lại thêm 0 dòng và giữ số lượng 80.194 hàng legacy. GraphQL trả dữ liệu scope này theo game và giữ query Move hiện hành.

Giữ 104 Move ngoài danh mục learnable trong manifest. Mô hình tương lai cần một khóa nguồn theo namespace, loại kích hoạt, nhóm phiên bản, điều kiện kích hoạt có nguồn và tham chiếu chiêu gốc nếu có. Chỉ biểu diễn power hay cơ chế khi nguồn xác nhận cho scope đó. UI và damage calculator hiện hành tiếp tục dùng catalog learnable; Z/Max/G-Max/Shadow, event và hiệu ứng chiến đấu cần đường đọc có ngữ cảnh riêng.

## Batch 2E — nâng cấp preview

Preview có 1.354 Pokémon. Togedemaru Totem dùng public ID 20010154 và namespace Pokémon 10154; Pikachu World Cap dùng public ID 20010160 và namespace Pokémon 10160. Mega giữ các URL cũ. Totem có nguồn quà tặng ở Ultra Moon, World Cap có nguồn phân phối lịch sử ở Sword/Shield. [Totem](https://www.serebii.net/ultrasunultramoon/gift.shtml) · [Phân phối World Cap](https://www.serebii.net/news/2020/30-October-2020.shtml)

Đã nhập 506/702 dòng điều kiện tiến hóa. 191 dòng chờ ánh xạ dạng khác mặc định và 5 dòng chờ xác minh loài/phạm vi. Mỗi phương án giữ nguồn riêng, kèm cặp directed edge và phiên bản nguồn. Có thể đối chiếu cả tám nhánh Eevee. Bảng legacy, dữ liệu sinh sản và các form tạm thời giữ luồng riêng.

Đã thêm 19.304 dòng Emerald, 30.897 Platinum và 32.216 HeartGold/SoulSilver, tổng cộng 98.903 dòng versioned cùng FireRed/LeafGreen. 80.194 dòng legacy giữ nguyên. Encounter vẫn còn 39.067 dòng thiếu metadata. Cần đối chiếu quyền truy cập, slot, điều kiện và ý nghĩa rarity của từng phương thức trước khi backfill. [Manifest](batch-2-progress.json)
