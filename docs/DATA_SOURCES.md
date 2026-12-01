# Nguồn dữ liệu và phạm vi

Ngày đối chiếu **2026-11-30**. Tham chiếu có phiên bản trong [JSON audit](database-audit.json).

| Nguồn | Sử dụng và giới hạn |
| --- | --- |
| [PokéAPI CSV, commit de6760be](https://github.com/PokeAPI/pokeapi/tree/de6760be38b60a3024f1d9054330ff265f0dc619/data/v2/csv) | Khóa loài, Pokémon, form, type, ability, move, learnset, tiến hóa, item, Pokédex và encounter. Chứa cả bản ghi ngoài phạm vi chơi chính; cần lọc phạm vi khi đặt mục tiêu nhập. |
| [PokéAPI v2](https://pokeapi.co/docs/v2) | Metadata Ability tiếng Anh từ endpoint gắn source ID. API trực tiếp có thể khác snapshot; dry-run kiểm lại ID và slug. |
| [PokeAPI/sprites](https://github.com/PokeAPI/sprites) | Nguồn URL artwork và sprite hiện dùng. Audit cục bộ giải mã các file hiện diện; chưa kiểm HTTP toàn bộ URL nguồn. |
| [Red và Green, Pokémon Nhật](https://www.pokemon.co.jp/game/other/gb-rg/) và [bản Blue Nhật](https://www.pokemon.co.jp/ex/VCAMAP/game/) | Xác nhận các phiên bản khu vực riêng. Blue Nhật cần phạm vi bản thảo riêng để tránh đè Blue quốc tế. |
| [Sword và Shield](https://www.pokemon.com/us/pokemon-video-games/pokemon-sword-and-pokemon-shield) | Xác nhận Isle of Armor và Crown Tundra đã phát hành, gắn với cả hai bản game. |
| [Scarlet và Violet](https://www.pokemon.com/uk/pokemon-video-games/pokemon-scarlet-and-pokemon-violet), [thông cáo về epilogue](https://press.pokemon.com/en-AU/Mythical-Pokemon-from-Kitakami-Discovered) | Xác nhận DLC và Mochi Mayhem; áp dụng theo game cha. |
| [Mega Dimension](https://legends.pokemon.com/en-us/news/mega-dimension-launch), [trang DLC](https://legends.pokemon.com/en-us/dlc?pubDate=20251210) | Xác nhận phát hành DLC và điều kiện mở sau cốt truyện chính. |
| [Winds và Waves](https://windswaves.pokemon.com/en-us/) | Công bố lịch 2027. Để ngoài phạm vi walkthrough đã phát hành tại ngày kiểm. |

PokéAPI có phạm vi encounter và phiên bản không đồng đều. Khác biệt giữa catalog cục bộ và nguồn cần soát bằng bước đối chiếu thủ công cuộc gặp theo game, phương thức và cấp độ. Không suy ra phân bố Pokémon theo thế hệ hoặc số Dex. Các trang phát hành xác minh game và DLC, chưa xác minh đội hình, map, item hoặc tiến trình từng chương.

## Đối chiếu mục tiêu Batch 2

- [CSV Pokémon theo commit Batch 1](https://github.com/PokeAPI/pokeapi/blob/de6760be38b60a3024f1d9054330ff265f0dc619/data/v2/csv/pokemon.csv) và [assignments Ability cùng commit](https://github.com/PokeAPI/pokeapi/blob/de6760be38b60a3024f1d9054330ff265f0dc619/data/v2/csv/pokemon_abilities.csv). Catalog quyết định phạm vi main-series, slot và hidden; endpoint Ability kiểm lại ID, slug và generation.
- [PokeAPI/sprites, commit 97d1af6](https://github.com/PokeAPI/sprites/tree/97d1af6e69e0ca7b988526c1722d4e7f63ab5790/sprites/pokemon/other/official-artwork). Đối chiếu HTTP và decode từng file ngày 2026-11-30. Phản hồi 404 chỉ xác nhận thiếu nguồn ở revision này.
- [Pokémon Legends: Z-A](https://legends.pokemon.com/en-us/story-world/pokemon) xác nhận ba Mega được phát hành. [Serebii](https://www.serebii.net/pokemon/phione/) và [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Phione) xác nhận khác biệt giữa sinh sản và tiến hóa ở Phione.

Ngày 2026-12-01, đã tải lại và đối chiếu SHA-256 của bốn CSV pokemon, pokemon_forms, pokemon_species và pokemon_evolution với JSON Batch 1. Phione và Manaphy có trường loài tiền tiến hóa trống trong snapshot. Điều kiện sinh sản và kết luận về cạnh 489 → 490 được kiểm lại trên trang Phione. [PokéAPI CSV đã ghim](https://github.com/PokeAPI/pokeapi/tree/de6760be38b60a3024f1d9054330ff265f0dc619/data/v2/csv) · [Serebii](https://www.serebii.net/pokemon/phione/) · [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Phione)

Batch 2B đối chiếu `moves.csv`, `types.csv`, `move_damage_classes.csv`, `pokemon_moves.csv` và `version_groups.csv` theo revision đã ghim. PokéAPI live cung cấp bản mô tả và effect tiếng Anh nếu có. Nguồn chính thức xác nhận cơ chế G-Max riêng của Sword/Shield và Z-Move của Ultra Sun/Ultra Moon. Light of Ruin được giữ với bằng chứng chơi ở Legends: Z-A; các dòng học chiêu lịch sử trong CSV cần đối chiếu trước khi dùng để xác định nơi chơi được. [Snapshot CSV](https://github.com/PokeAPI/pokeapi/tree/de6760be38b60a3024f1d9054330ff265f0dc619/data/v2/csv) · [Gigantamax](https://swordshield.pokemon.com/en-us/gameplay/gigantamax/) · [Ultra Sun và Ultra Moon](https://www.pokemon.com/uk/pokemon-video-games/pokemon-ultra-sun-and-pokemon-ultra-moon) · [Light of Ruin](https://bulbapedia.bulbagarden.net/wiki/Light_of_Ruin_(move))

Batch 2B kiểm lại 10 URL còn thiếu trên nhánh master của PokeAPI/sprites và ghi nhận 404 cho cả 10. Nguồn trò chơi ghi nhận partner Pikachu và Eevee của Let's Go bị khóa Shiny. Thông cáo chính thức xác nhận Swimming Build và Aquatic Mode; các form di chuyển còn lại cần URL artwork đúng form và đúng biến thể trước khi bổ sung. [PokeAPI/sprites](https://github.com/PokeAPI/sprites) · [Partner Pokémon](https://bulbapedia.bulbagarden.net/wiki/Partner_Pok%C3%A9mon_%28Let%27s_Go%2C_Pikachu%21_and_Let%27s_Go%2C_Eevee%21%29) · [Thông cáo Scarlet/Violet](https://press.pokemon.com/en/NEW-DETAILS-REVEALED-FOR-POKEMON-SCARLET-AND-POKEMON-VIOLET-INCLUDING-)

Item Batch 2D dùng `items.csv`, `item_categories.csv` và `item_pockets.csv` cùng revision đã ghim, và đối chiếu tên, danh mục, mô tả và giá với PokéAPI live. Tên Hopo Berry được xác nhận từ danh mục Legends: Arceus vì API thiếu tên tiếng Anh. Nguồn theo phiên bản dùng để xác nhận scope và loại trừ Strange Ball khỏi vật phẩm có thể nhận. [Hopo Berry](https://www.serebii.net/legendsarceus/items.shtml) · [Strange Ball](https://bulbapedia.bulbagarden.net/wiki/Strange_Ball) · [Picnic](https://www.serebii.net/scarletviolet/picnic.shtml) · [TM Scarlet/Violet](https://bulbapedia.bulbagarden.net/wiki/TMs) · [Mega Stones](https://bulbapedia.bulbagarden.net/wiki/Mega_Stone)
