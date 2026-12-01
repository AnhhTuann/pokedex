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

1. Tạo crosswalk ngoại vi với namespace riêng (`species`, `pokemon`, `pokemon_form`), unique theo namespace + external ID, FK về khóa Prisma ổn định và provenance. Backfill các khóa khớp chính xác trước. Dành ánh xạ legacy 10154/10160/10500 cho ba Mega đã tồn tại và ánh xạ source 10282/10283/10286 về chính các Prisma ID này. Tạo bản ghi riêng cho Togedemaru Totem và Pikachu World Cap với khóa nội bộ mới sau khi thông qua chiến lược ID public để tránh va chạm. Duy trì fixture cho dữ liệu client lưu số legacy và kiểm favorite, team, artwork, search và detail.
2. Thêm assignment Ability theo Pokémon ID Prisma, Ability ID Prisma, version group, slot, hidden và source. Dùng snapshot hiện tại làm lớp provenance riêng; chỉ gán version cụ thể khi có bằng chứng. So kết quả tập Ability cũ với kết quả bảng mới trước khi chuyển đọc.
3. Thêm learnset versioned, điều kiện tiến hóa và encounter slot bằng các bảng phụ. Giữ nguyên bản ghi thiếu method, level, chance ở trạng thái chưa xác minh. Không suy diễn xác suất. Xử lý cạnh 262 Phione–Manaphy bằng patch riêng giới hạn theo đúng ba giá trị trong báo cáo, có đối chiếu trước/sau và bản sao để phục hồi.
4. Thêm logical chapter key và quan hệ bản dịch nullable. Backfill bằng bản đồ chương đã duyệt, không suy từ vị trí đang trùng. Giữ ID CMS, tựa và nội dung khi thực hiện backfill. Kiểm version/lang, thứ tự và chiến lược phục hồi trước khi thêm ràng buộc duy nhất.

Các bảng phụ và ánh xạ dùng triển khai cộng thêm. Giai đoạn đầu thử rerun và rollback trên PostgreSQL cô lập, giữ đường đọc GraphQL hiện tại. Chuyển đường đọc từng nhóm chỉ sau khi so dữ liệu và hợp đồng. Khi hoàn tác, tắt đường đọc mới trước, giữ bảng cũ và dữ liệu phát sinh, sau đó xử lý bản sao và các dòng bất nhất.
