# Kiểm kê PostgreSQL Pokédex

Ảnh chụp lúc **2026-11-30T14:46:08.041Z** từ môi trường ứng dụng loopback. Giao dịch REPEATABLE READ chỉ đọc. Không ghi dữ liệu vào database này. [JSON kiểm kê](database-audit.json) ghi khóa thiếu và SHA-256 từng nguồn. [Nguồn và giới hạn](DATA_SOURCES.md).

| Dataset | Dòng cục bộ | Khóa tham chiếu | Khớp | Thiếu | Ngoài nguồn | Trùng khóa chiếu | Độ phủ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Loài National Dex | 1,026 | 1,025 | 1,025 | 0 | 0 | 1 | 100.00% |
| Pokemon | 1,352 | 1,351 | 1,351 | 0 | 1 | 0 | 100.00% |
| Pokemon non-default | 326 | 326 | 326 | 0 | 0 | 0 | 100.00% |
| PokemonVariety | 327 | 326 | 324 | 2 | 3 | 0 | 99.39% |
| Type | 18 | 18 | 18 | 0 | 0 | 0 | 100.00% |
| Ability | 284 | 374 | 284 | 90 | 0 | 0 | 75.94% |
| Move | 798 | 938 | 798 | 140 | 0 | 0 | 85.07% |
| Item | 2,000 | 2,222 | 2,000 | 222 | 0 | 0 | 90.01% |
| Evolution | 485 | 484 | 484 | 0 | 1 | 0 | 100.00% |
| PokemonMove | 80,194 | 151,421 | 80,194 | 71,227 | 0 | 0 | 52.96% |
| Encounter | 39,067 | 40,183 | 17,110 | 23,073 | 21,957 | 0 | 42.58% |
| DexEntry | 6,995 | 8,010 | 6,985 | 1,025 | 10 | 0 | 87.20% |
| Walkthrough | 795 | Chưa có chuẩn số chương | — | — | — | Xem ma trận | — |

Độ phủ là tỷ lệ khóa nguồn khớp trong phạm vi CSV đã ghim. Hàng learnset, encounter, evolution và DexEntry so sánh khóa chiếu mô tả trong [Data Coverage](DATA_COVERAGE.md). Các số này không đại diện cho phần trăm dữ kiện game đã xác minh.

## Vấn đề xác nhận được

- **Nhận dạng form:** ID 10154 và 10160 đang bị dùng cho Mega Meganium và Mega Feraligatr trong khi snapshot gán chúng cho Togedemaru Totem và Pikachu World Cap. Legacy seed gán trực tiếp các ID này. Còn một khóa dự án ngoài nguồn được dùng cho Mega Emboar (10500). Giữ nguyên ID đang có cho đến khi duyệt ánh xạ và tác động lên favorite, team, form và learnset. Ba Mega tồn tại chính thức, xem [danh mục Legends: Z-A](https://legends.pokemon.com/en-us/story-world/pokemon).
- **Pokémon:** 327 dòng thiếu quan hệ Ability, một dòng thiếu chiều cao và cân nặng; tất cả dòng có category và mô tả không rỗng. Không thấy base stat dưới 1 hoặc số type ngoài phạm vi 1–2.
- **Ability:** 284/284 dòng thiếu generation, flavor text, short effect và full effect. Dịch vụ Prisma truyền thẳng các trường, GraphQL khai báo, Apollo yêu cầu và Ability Dex đọc đúng. PokeAPI có mô tả tiếng Anh cho các mẫu kiểm. Legacy seed tạo khóa/tên trước khi nạp metadata. Dry-run trên dữ liệu hiện tại đã xác nhận đủ 284/284 ID và slug, có 284 giá trị tiếng Anh cho mỗi trường văn bản và 284 giá trị generation; 0 lỗi truy vấn, 0 trường thiếu ở nguồn đối với tập này. Kế hoạch gồm 1.136 ô trống có thể bổ sung. Chưa áp dụng lên database đang dùng.
- **Move:** thiếu effect ở 79 dòng. Null Power ở 287 và Accuracy ở 205; có thể hợp lệ với move trạng thái, sát thương theo công thức hoặc luôn trúng. Không tìm thấy move có Power hoặc Accuracy null trong DB mà snapshot điền giá trị ở đúng slug. Vẫn cần xét phiên bản trước khi sửa.
- **Tiến hóa:** thêm cạnh 489 → 490 ngoài đồ thị nguồn, cần rà soát việc biểu diễn quan hệ sinh sản Phione/Manaphy như tiến hóa. Không phát hiện orphan hoặc self-edge.
- **Item:** thiếu flavor text ở 1 dòng, effect ở 1.046 và pocket ở cả 2.000. Category đầy đủ. Effect trống cần xem catalog ngôn ngữ và loại vật phẩm trước khi gắn lỗi.
- **Encounter:** tất cả 39.067 dòng thiếu method, min/max level và chance. Dữ liệu cục bộ chứa các slug riêng gồm Friend Safari và raid; các khóa ngoài nguồn phải đối chiếu theo từng game. Không thể suy ra tỷ lệ từ số dòng.
- **DexEntry:** có hai số thứ tự dưới 1. Kiểm tra game và mapping regional Dex trước khi sửa.
- **Quan hệ tài khoản:** 0 favorite, 1 team, 4 slot; không phát hiện orphan hoặc slot ngoài 1–6. Báo cáo không chứa tài khoản hay bản ghi cá nhân. Không phát hiện orphan trong các kiểm tra relation PokemonVariety, Evolution, PokemonMove, Encounter và DexEntry.
- **Walkthrough:** 795 chương có văn bản, 0 bản tóm tắt và 0 ảnh bìa. Có 413 chương tiếng Việt và 382 chương tiếng Anh. Xem [phân bố theo game](WALKTHROUGH_COVERAGE.md). Bản tóm tắt và ảnh bìa là trường tùy chọn.

## Artwork và sprite

| Nhóm | Cục bộ hợp lệ | Thiếu file ứng viên | Thiếu URL | HTTPS chưa kiểm HTTP | Nhóm trùng byte |
| --- | ---: | ---: | ---: | ---: | ---: |
| pokemon | 0 | 0 | 4 | 1,348 | 0 |
| pokemonShiny | 0 | 0 | 4 | 1,348 | 0 |
| variety | 0 | 0 | 4 | 323 | 0 |
| varietyShiny | 0 | 0 | 4 | 323 | 0 |
| pokemonWebpCandidates | 1,341 | 11 | 0 | 0 | 21 |
| shinyWebpCandidates | 1,339 | 13 | 0 | 0 | 18 |
| item | 1,024 | 0 | 0 | 976 | 13 |

Audit giải mã ảnh đang được tham chiếu cục bộ và WebP ứng viên theo slug. Không thấy file tham chiếu nào rỗng, hỏng hoặc sai định dạng trong các nhóm đã quét. File ứng viên thiếu không đồng nghĩa UI thiếu ảnh, vì database có thể lưu URL nguồn. Trùng byte có thể hợp lệ giữa nhiều form hoặc item, cần kiểm định thủ công để kết luận placeholder. Chưa có bằng chứng về trạng thái HTTP của toàn bộ URL remote hay về artwork Shiny chưa được phát hành.

## Batch 2 — đối chiếu mục tiêu

Đối chiếu chỉ đọc ngày 2026-11-30, giữ số liệu Batch 1 ở trên làm mốc. [Manifest Batch 2](batch-2-progress.json) liệt kê khóa Prisma và khóa nguồn, trạng thái hiện tại, quan hệ dự kiến, log kiểm ảnh và trạng thái theo chương.

- **Ability:** 284 dòng hiện có vẫn trống 1.136 ô. Đọc và xác minh ID, slug và generation trực tiếp với PokéAPI cho toàn bộ 314 mục được lập kế hoạch. Trong 90 slug vắng mặt, 30 được snapshot đánh dấu main-series và đủ metadata. 60 slug còn lại được giữ ngoài kế hoạch catalog game chính.
- **Liên kết Ability:** 315/327 Pokémon đạt đối chiếu đồng thời source Pokémon ID, slug và species ID. Kế hoạch có 527 assignment nguồn, gồm 397 slot thường và 130 hidden. Có chín Pokémon khớp định danh nhưng thiếu assignment trong snapshot và ba dòng vướng định danh. Giữ nguyên 12 dòng này. Slot và hidden được giữ trong manifest, quan hệ hiện hành chỉ biểu diễn tập membership.
- **Định danh:** local Prisma ID 1024 (10154, species 154), 53 (10160, species 160) và 1352 (10500, species 500) đang đại diện ba Mega. Snapshot gán Mega Meganium 10282, Mega Feraligatr 10283 và Mega Emboar 10286. ID 10154 nguồn thuộc Togedemaru Totem, species 777; 10160 thuộc Pikachu World Cap, species 25. Cả ba Mega hiện có PokémonVariety tương ứng; truy vấn mục tiêu ghi nhận 0 favorite, team slot, learnset, encounter, DexEntry và Ability bên các dòng Pokémon này. Giữ quan hệ bằng Prisma ID và kiểm lại client đang lưu số legacy trước khi chuyển đường đọc. [PokéAPI CSV đã ghim](https://github.com/PokeAPI/pokeapi/blob/de6760be38b60a3024f1d9054330ff265f0dc619/data/v2/csv/pokemon.csv)
- **Tiến hóa:** cạnh sai đã được định danh chính xác bằng bộ ba `id=262, fromPokemonId=489, toPokemonId=490`. Phione có thể sinh từ Manaphy trong game hỗ trợ sinh sản, nhưng không tiến hóa thành Manaphy. Đề xuất sửa đúng cạnh đó sau khi duyệt, có bản sao dòng gốc để hoàn tác, và test rằng hai Pokémon cùng quan hệ khác vẫn còn. [Serebii Pokédex](https://www.serebii.net/pokemon/phione/) · [Bulbapedia Phione](https://bulbapedia.bulbagarden.net/wiki/Phione)
- **Artwork:** kiểm 24 URL ảnh theo revision cụ thể, 14 PNG hợp lệ và 10 phản hồi 404. Đã bổ sung 4 WebP thường và 4 WebP Shiny cho Koraidon Sprinting/Gliding và Miraidon Drive/Glide. Từng Shiny được lấy từ đường dẫn Shiny riêng và so pixel đã giải mã với ảnh thường. Sáu ảnh Mega đã tìm thấy nhưng hoãn ghép do xung đột định danh; còn thiếu tổng cộng 7 file thường và 9 file Shiny so với danh sách mục tiêu. [Nguồn sprite đã ghim](https://github.com/PokeAPI/sprites/tree/97d1af6e69e0ca7b988526c1722d4e7f63ab5790/sprites/pokemon/other/official-artwork)

### Đối chiếu định danh ngày 2026-12-01

Truy vấn chỉ đọc xác nhận 1.352 Pokémon và ba cặp Mega legacy/canonical. Cột speciesId của ba Mega legacy khớp loài. Lỗi liên kết trực tiếp nằm ở hai khóa cha PokemonVariety.pokemonId.

| Form | Prisma legacy / public | Prisma canonical / ID nguồn | Form ID nguồn | National Dex | Cha variety legacy hiện tại → đề xuất |
| --- | --- | --- | --- | --- | --- |
| Mega Meganium | 1024 / 10154 | 242 / 10282 | 10507 | 154 | 777 → 154 |
| Mega Feraligatr | 53 / 10160 | 250 / 10283 | 10508 | 160 | 25 → 160 |
| Mega Emboar | 1352 / 10500 | 657 / 10286 | 10511 | 500 | 500 |

Các URL ảnh lưu ở ba dòng legacy trỏ đến loài gốc. Ba dòng canonical dùng ID nguồn Mega. Sáu WebP theo slug Mega đã có trong Git và giải mã được. Pixel ảnh thường khác Shiny trong từng cặp. Sáu PNG tải từ revision đã ghim khớp SHA của manifest. Trong danh sách thiếu ban đầu còn 4 ảnh thường và 6 Shiny vắng ở revision nguồn đã kiểm, sau khi tính sáu WebP có sẵn.

Fixture sửa 2 cha và xóa đúng cạnh 262, giữ favorite, team slot, URL đã sửa và cạnh đối chứng. Dry-run lần sau ghi 0 thay đổi. Truy vấn chỉ đọc còn xác nhận 284 Ability, 327 Pokémon chưa có liên kết Ability, 798 Move, 2.000 Item và 39.067 encounter thiếu cả bốn trường. [Cách lập kế hoạch và hoàn tác](DATA_SYNC.md)
