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
