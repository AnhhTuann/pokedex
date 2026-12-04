# Batch 7D — Tên hiển thị và artwork

## Tên

Bảng tên dùng snapshot PokéAPI `de6760be38b60a3024f1d9054330ff265f0dc619` và quy ước theo dạng khi cần phân biệt. Đã đối chiếu toàn bộ 1.354 hàng Pokémon và 329 Variety. Phạm vi gồm form theo vùng, Mega, Primal, Gigantamax, Totem, cosplay, cap, dạng chiến đấu và các dạng có nhãn riêng. Ví dụ đã kiểm gồm Alolan Raticate, Alolan Diglett, Mega Charizard X, Pikachu (Original Cap), Ho-Oh và Porygon-Z.

Các danh mục preview đã đối chiếu gồm 834 Move, 314 Ability và 2.221 Item. Bảng tên còn có 25 Nature, 1.104 tên location và 870 tên location area từ nguồn, cùng nhãn game của ứng dụng và tên version hoặc version group. Với dạng thiếu nhãn tiếng Anh riêng, dùng nhãn từ form identifier hiện có. Giữ slug API, public ID, URL, khóa quan hệ và đường dẫn artwork. Pokémon search tiếp tục nhận slug và thêm truy vấn tên hiển thị phổ biến, kể cả tiền tố dạng vùng và Mega.

Tên hiển thị dùng chung tại `pokedex-frontend/src/lib/displayName.ts` và `catalogDisplayNames.json`. Kết quả từng dòng lưu ngoài Git tại `~/.local/state/pokedex-batch2d-preview/batch7-names`.

## Artwork

| Phạm vi | Có giá trị và giải mã được | Trống |
| --- | ---: | ---: |
| Pokémon thường | 1.350 | 4 |
| Pokémon shiny | 1.348 | 6 |
| Variety thường | 325 | 4 |
| Variety shiny | 323 | 6 |
| Item | 2.221 | 0 |

Kiểm 4.913 URL/đường dẫn duy nhất, trong đó 1.084 đường dẫn Item cục bộ được đọc và giải mã từ thư mục public. Mọi đường dẫn có giá trị đều giải mã thành công. Kiểm tra mapping dùng source ID hoặc slug cùng biến thể thường/shiny. Có 12 tham chiếu trỏ về hình dạng thường trong ba Mega alias legacy, tính trên hai bảng và hai biến thể. Canonical-read API đã kiểm alias trả cùng artwork với Mega canonical. Dữ liệu URL legacy được giữ nguyên.

Bốn form Koraidon/Miraidon thiếu cả artwork thường và shiny. Togedemaru Totem và Pikachu (World Cap) thiếu shiny. Mười URL fallback theo ID đều trả HTTP 404. Các giá trị trống được giữ để chờ nguồn đúng form và đúng biến thể. Đây là kiểm tra mapping bằng ID và khả năng giải mã, chưa xác nhận nội dung mỹ thuật thủ công từng ảnh. Bằng chứng từng URL ở `artwork-report.jsonl` và `artwork-missing-fallbacks.json` trong thư mục QA ngoài Git.

## Đối chiếu chốt Batch 7

Quét các nhãn ghi đè hiện hành sau khi thêm Mega Dimension và Pokémon Champions. Không còn khóa có dấu gạch ngang được trả nguyên văn dưới dạng slug thường trong bảng nhãn. Phạm vi quét gồm 659 nhãn Pokémon, 64 Move, 15 Ability, 880 Item, 1.299 Location và 44 game/DLC. Các tên quy tắc dùng chung và 25 Nature đi qua hàm định dạng; các số này đếm nhãn ghi đè, không đếm tổng hàng trong catalog.

Đã bổ sung 2 URL shiny từ ID nguồn 10154 và 10160 vào cả Pokémon và Variety. Không đổi public ID 20010154 và 20010160 hoặc URL ảnh thường. Mỗi ảnh shiny có SHA-256 riêng với ảnh thường và đã giải mã thành công. Đã xác minh API nhân vật vẫn trả đúng hai Mega alias cũ. Tổng thiếu mỗi bảng Pokémon và Variety hiện là 4 ảnh thường và 4 ảnh shiny, thuộc bốn dạng Koraidon/Miraidon. 48 URL ứng viên được kiểm tại các thư mục official artwork, HOME, Showdown và sprite tiêu chuẩn. [Revision artwork đã ghim](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/other/official-artwork/shiny)
