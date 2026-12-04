# Batch 7B, 7C và 7E — Đối chiếu dữ liệu

Đối chiếu dùng snapshot PokéAPI đã ghim `de6760be38b60a3024f1d9054330ff265f0dc619` và hồ sơ Batch 2F đã có. [Nguồn](DATA_SOURCES.md)

| Phạm vi | Kết quả |
| --- | --- |
| Pokémon chính và dạng có bảng stat độc lập | 1.351/1.351 định danh nguồn khớp ID, slug và loài. 8.106/8.106 giá trị stat, 2.116/2.116 slot hệ và toàn bộ chiều cao, cân nặng, base experience có giá trị ở nguồn đều khớp. Ba hàng Mega legacy được giữ theo alias. |
| Ability | 314/314 slug main-series trong snapshot. 60 slug còn lại ngoài phạm vi main-series. Bảng slot theo phiên bản có 21.512 hàng. |
| Move | 834/938 slug trong catalog chuẩn. 104 slug đặc biệt có hồ sơ `SpecialMoveReference`. Cần phân loại tính hợp lệ theo game và cơ chế trước khi dùng trong chiến đấu. |
| Item | 2.221/2.222 slug. Strange Ball được giữ ngoài catalog vật phẩm có thể nhận theo scope đã duyệt. Có 291 hàng giá và 1.611 hàng bằng chứng nắm giữ trong tự nhiên. |
| Learnset theo phiên bản | 665.810/665.810 hàng đã nhập theo scope snapshot. BDSP 25.678, Legends: Arceus 5.449, Scarlet/Violet 54.266, Legends: Z-A 23.776. |
| Encounter theo phiên bản | 117.579/117.585 dòng nguồn. Sáu trường hợp xung đột mapping slot/version Yellow còn chờ. BDSP, Legends: Arceus, Scarlet/Violet và Legends: Z-A thiếu encounter chi tiết trong snapshot đang dùng. |
| DLC | Isle of Armor có 7.150 dòng Sword và 7.148 Shield. Crown Tundra có 5.618 dòng Sword và 5.571 Shield. Năm nhóm DLC trong hồ sơ learnset thiếu tập dòng tách riêng. |
| Evolution | 484 cạnh legacy và 702 phương án điều kiện nguồn. Điều kiện theo form và version group cần tiếp tục đối chiếu từng trường hợp, đặc biệt với cơ chế đặc thù. |
| Pokédex theo vùng | 6.983 vị trí không thuộc National trong scope nguồn đều hiện diện. Đối chiếu ban đầu phát hiện 12 số X/Y bị seed Z-A ghi đè và 10 dòng Kalos Central dư. Lumiose City 232 và Hyperspace 132 đã có đủ dòng theo nguồn. |

Các bảng hiện hành chứa 10.015 hàng thông số Move lịch sử. Phạm vi lịch sử còn mở gồm stat và type đổi theo gen, các trường Move/Item thiếu bằng chứng, availability theo từng version, và luật riêng của Legends: Arceus, Legends: Z-A, Champions. Số dòng đã nhập mô tả coverage của snapshot và các scope được duyệt.

Đã khôi phục 12 số Pokédex Kalos Central X/Y tại đúng ID. Đã gỡ 10 dòng giả lập và 10 membership `kalos-central` tương ứng. Tổng Kalos Central 163 → 153, khớp snapshot. Script seed đã bỏ bước tạo các dòng sai. Không chạy lại seed. Các cờ `legends-za` được giữ trong lượt sửa tập trung này.

Snapshot lịch sử còn 235 dòng stat và 36 slot type chưa nối vào luồng battle. Cần giữ ranh giới version group và nguồn trước khi mở rộng. Số liệu đối chiếu catalog lưu ở `~/.local/state/pokedex-batch2d-preview/batch-7-data`.

Backfill Item pocket từ ba CSV có SHA trùng `itemSnapshotHashes` trong `item-sync-core.ts`. Ghép exact slug và category cho cả 2.221 Item, giữ 221 pocket hiện có và điền 2.000 giá trị trống. SHA plan `baeb6df49ff7e9a2beb6bbb3cd4ba020473c7ca93484f24fdaaf284b6e55bb4f`. Đây là phân loại catalog theo nguồn. Pocket riêng theo từng game cần dữ liệu version-specific.

## Đối chiếu chốt Batch 7

Bốn CSV encounter, version, learnset và evolution tại PokéAPI `5787c890a4d0650e4c624bf1d17e5e7286b4500c` trùng từng byte với snapshot đã nhập. Vì vậy lượt này thêm 0 hàng vào encounter, learnset và evolution. Coverage preview giữ 117.579 encounter theo version, 665.810 learnset và 702 điều kiện tiến hóa. Encounter có cấu trúc cho BDSP, Legends: Arceus, Scarlet/Violet, Legends: Z-A và DLC tương ứng vẫn thiếu trong nguồn này. PokeDB mô tả tập dữ liệu bổ sung, nhưng lần tải export gặp trang xác minh truy cập và repo tham khảo không chứa file dữ liệu. [PokéAPI CSV](https://github.com/PokeAPI/pokeapi/tree/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv) · [PokeDB Data Export](https://pokedb.org/data-export)

Bổ sung genus tiếng Anh theo loài nguồn cho Togedemaru Totem và Pikachu (World Cap). Hai category trống → 0. Sáu category `Seed Pokémon` khớp genus nguồn. Toàn bộ 2.221 giá trị Fling effect, gồm cả null, khớp đối chiếu snapshot Item và danh mục hiệu ứng.

Chủ dự án đã chấp nhận hoãn các khoảng trống được liệt kê để đóng Batch 7 cho phát triển tiếp. [Danh sách theo version và DLC](BATCH_7_MAINTENANCE_BACKLOG.md#encounter-và-coverage-theo-phiên-bản)
