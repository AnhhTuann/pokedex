# Hỗ trợ DLC trong Walkthrough

Walkthrough và Admin CMS dùng cùng danh mục DLC do backend trả về qua trường GraphQL bổ sung `walkthroughDlcScopes`. Mỗi mục có `name`, `label`, `parentGames` và `area`. Các chương dùng cột Prisma `Walkthrough.gameVersion` hiện có. Không có migration. Cả truy vấn chương hiện hành và liên kết `/walkthrough` cũ tiếp tục hoạt động.

| Mã lưu trữ | Tên | Phiên bản áp dụng | Chương vi / en |
| --- | --- | --- | ---: |
| `sword-shield-isle-of-armor` | The Isle of Armor | Sword, Shield | 4 / 4 |
| `sword-shield-crown-tundra` | The Crown Tundra | Sword, Shield | 5 / 5 |
| `scarlet-violet-teal-mask` | The Teal Mask | Scarlet, Violet | 3 / 3 |
| `scarlet-violet-indigo-disk` | The Indigo Disk | Scarlet, Violet | 4 / 4 |
| `scarlet-violet-mochi-mayhem` | Mochi Mayhem | Scarlet, Violet | 2 / 2 |
| `legends-za-mega-dimension` | Mega Dimension | Legends: Z-A | 4 / 4 |

DLC chia sẻ một tập chương cho cặp phiên bản. Khác biệt như Klara/Avery, Pokémon độc quyền hoặc nhánh Dynamax Adventures và đối thủ theo phiên bản được ghi trong chương. Người chơi vẫn cần bản Expansion Pass tương thích với game đã mua. Mochi Mayhem là phần kết của The Hidden Treasure of Area Zero và dùng Mythical Pecha Berry. Trang Mega Dimension mô tả DLC diễn ra sau cốt truyện chính của Legends: Z-A. [Sword và Shield](https://www.pokemon.com/us/pokemon-video-games/pokemon-sword-and-pokemon-shield) · [Scarlet và Violet](https://en-americas-support.nintendo.com/app/answers/detail/a_id/61306/) · [Mythical Pecha Berry](https://sv-news.pokemon.co.jp/en/page/171.html) · [Mega Dimension](https://legends.pokemon.com/en-us/dlc)

- URL trực tiếp dùng `/walkthrough?game=sword-shield-isle-of-armor&language=en`. Đổi game hoặc ngôn ngữ cập nhật URL và bộ chương hiện hành. Mục lục, chương trước/sau và lịch sử đọc được giới hạn theo game/DLC và ngôn ngữ.
- CMS vẫn kiểm quyền quản trị ở server trước khi ghi. Mutation thêm/sửa kiểm mã scope, ngôn ngữ và trường chương. Reader truy vấn chính xác một scope và ngôn ngữ tại một thời điểm.
- Import dùng cùng danh mục scope. Tham chiếu địa điểm có thể ghi `version` của một game cha áp dụng. Nếu bỏ trống, importer dùng game cha đầu tiên. Địa điểm DLC chưa có trong bảng encounter giữ dưới dạng văn bản. Các liên kết Pokémon, Move, Item và Ability dùng định danh từ catalog, cùng ảnh WebP đã có.
- Cả 44 bản thảo đã nhập preview qua 12 plan chèn. Độ chi tiết đủ cho luồng truyện, điều kiện mở, trận chính, mục tiêu phụ tiêu biểu và checklist. Danh mục toàn bộ đội hình/chiêu, nhiệm vụ phụ, các nhánh raid và Pokémon độc quyền vẫn cần kiểm riêng.
- `green` và `blue-japan` thuộc các phiên bản tiếng Nhật được theo dõi trong kiểm kê cũ. Hai scope này chưa có trong registry walkthrough hiện hành hoặc seed song ngữ.

[Ma trận phủ](WALKTHROUGH_COVERAGE.md) · [Quy trình duyệt và nhập](DATA_SYNC.md)
