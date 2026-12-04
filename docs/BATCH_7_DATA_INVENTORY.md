# Batch 7A — Inventory PostgreSQL preview

Ngày 2026-12-04. Kiểm tra ở `127.0.0.1:55439/pokedex_security_test` sau khi xác minh tên, nhãn và binding loopback của container. Truy vấn dùng một giao dịch Repeatable Read chỉ đọc. Số liệu ở [manifest inventory](batch-7-data-inventory.json). Kết quả từng hàng, theo nhóm phiên bản và sai khác slug thô lưu ngoài Git trong `~/.local/state/pokedex-batch2d-preview/batch7-20261204`.

| Bảng | Baseline |
| --- | ---: |
| Pokémon / Variety / Type | 1.354 / 329 / 18 |
| Ability / Move / Item | 314 / 834 / 2.221 |
| Encounter / PokemonMove / Evolution / DexEntry | 39.067 / 80.194 / 484 / 6.995 |
| VersionedEncounter / PokemonVersionedMove | 117.579 / 665.810 |
| PokemonEvolutionCondition / PokemonAbilityAssignment | 702 / 21.512 |
| MoveVersionProperties / SpecialMoveReference | 10.015 / 104 |
| ItemVersionPrice / ItemVersionHeldEvidence | 291 / 1.611 |
| PokemonLegacyAlias / PokemonSourceIdentity | 3 / 10 |
| Walkthrough / WalkthroughInsertionReceipt | 1.296 / 522 |
| User / UserPokemon / Team / TeamSlot | 0 / 0 / 0 / 0 |

29 khóa ngoại đã validate. Không có nhóm encounter legacy trùng cả Pokémon, location, version, phương thức, khoảng cấp và xác suất. Không có cạnh tiến hóa trỏ về chính mình. Cả 1.354 Pokémon có type và stat dương. 14 Pokémon thiếu liên kết Ability legacy, sáu dòng có category `Seed Pokémon`, hai dòng thiếu description và category. So theo mô tả khả năng dùng Ability của từng nhóm game trước khi bổ sung quan hệ.

39.067 encounter legacy thiếu cả phương thức, khoảng cấp và xác suất. Dùng bảng versioned để lấy bằng chứng chi tiết. 89 Move thiếu effect, 1.266 Item thiếu effect, 2.000 Item thiếu pocket và toàn bộ 2.221 Item có cost hiện hành null. Bảng giá versioned vẫn có 291 hàng. Các trường power, accuracy, giá, hiệu ứng và dữ liệu theo phiên bản có thể để trống theo ngữ nghĩa nguồn.

So thô theo slug với CSV đã ghim cho thấy Pokémon có ba dòng legacy dư, Move có 104 slug nguồn ngoài catalog chính, Ability có 60 và Item có một. `PokemonVariety` chỉ có 329 dòng. Nguồn `pokemon_forms.csv` có 1.579 dòng bao gồm form mặc định, cosmetic và form dùng chung bản ghi Pokémon. Dùng định danh nguồn và quan hệ để phân loại chênh lệch. [Coverage và phạm vi](BATCH_7_DATA_COVERAGE.md)

Sau bản sửa Kalos Central, `DexEntry` giảm 6.995 → 6.985. Cả 27 bảng còn lại giữ nguyên số hàng. 29 khóa ngoại vẫn ở trạng thái validated. Không đổi số hàng dữ liệu người dùng hoặc Walkthrough. [Kiểm tra rollback](BATCH_7_QA_REPORT.md)

Đã backfill 2.000 Item pocket trống. Đủ 2.221/2.221 Item khớp category và pocket theo chuỗi khóa nguồn Item → Category → Pocket. Số hàng Item giữ ở 2.221. [Coverage](BATCH_7_DATA_COVERAGE.md)

Lượt chốt Batch 7 giữ số hàng của cả 28 bảng và 29 khóa ngoại đã validate. Hai Pokémon form được backfill genus và hai cặp Pokémon/Variety được điền URL shiny. Pokémon và Variety mỗi bảng còn 4 ảnh thường và 4 ảnh shiny trống.
