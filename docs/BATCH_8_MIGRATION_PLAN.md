# Batch 8 — Kế hoạch migration và chênh lệch

Nguồn là database ứng dụng cục bộ `pokedex` trên container `pokedex-db`. Backup và fingerprint trực tiếp dùng kết nối chỉ đọc. Đích ghi là bản phục hồi tại container PostgreSQL 15 `pokedex-batch8-rehearsal`, cổng loopback 32771 tại thời điểm diễn tập. Snapshot preview được phục hồi vào database riêng trong container đó. Hồ sơ và SQL có dữ liệu lưu ngoài Git tại `~/.local/state/pokedex-batch8-rehearsal`.

| Bảng hoặc quan hệ | Ứng dụng trước | Preview | Bản diễn tập sau |
| --- | ---: | ---: | ---: |
| Pokémon | 1.352 | 1.354 | 1.354 |
| Pokémon Variety | 327 | 329 | 329 |
| Type | 18 | 18 | 18 |
| Ability | 284 | 314 | 314 |
| Move | 798 | 834 | 834 |
| Item | 2.000 | 2.221 | 2.221 |
| DexEntry | 6.995 | 6.985 | 6.995 |
| Evolution legacy | 485 | 484 | 485 |
| Encounter và PokemonMove legacy | 39.067 / 80.194 | 39.067 / 80.194 | 39.067 / 80.194 |
| Liên kết Ability và Type | 2.411 / 2.119 | 2.938 / 2.122 | 2.938 / 2.122 |
| CMS | 795 | 1.296 | 795 |

2.308 cập nhật gồm 284 hàng metadata Ability, 2.000 Item pocket, 10 mảng membership Kalos Central, 12 số Pokédex Kalos Central và 2 cha của Variety bị trùng ID lịch sử. Cặp form mới giữ public ID, artwork theo source ID và slug đã xác minh. Command sinh plan ánh xạ Pokémon bằng public ID cùng slug, các catalog Ability/Move/Item bằng slug, và xác minh cặp ID cùng tên của Type. Các bảng lịch sử được so sánh giá trị sau khi ánh xạ khóa nội bộ.

| Bảng bổ sung | Hàng đã nhập |
| --- | ---: |
| PokemonSourceIdentity / PokemonLegacyAlias | 10 / 3 |
| PokemonAbilityAssignment | 21.512 |
| PokemonVersionedMove | 665.810 |
| VersionedEncounter | 117.579 |
| PokemonEvolutionCondition | 702 |
| MoveVersionProperties | 10.015 |
| ItemVersionPrice / ItemVersionHeldEvidence | 291 / 1.611 |
| SpecialMoveReference | 104 |

Repo có Prisma schema và SQL đề xuất, chưa có thư mục `prisma/migrations`. `_prisma_migrations` ở ứng dụng có 0 hàng. Cột role đã có. Diễn tập tái sử dụng SQL Batch 2 theo thứ tự identity → ability assignment → versioned learnset và enhancement → encounter/view → evolution condition → move history → item history → special move reference. Lớp staging FDW chỉ chạy trong clone. Không chạy seed, reset hoặc `prisma db push`. Bảng biên nhận CMS là phụ thuộc riêng nếu dùng quy trình apply chính thức. Tên hiển thị và Nature thuộc mã frontend, Location được đọc từ dữ liệu encounter và nhãn frontend. Giữ slug API, public ID và URL.

## Phê duyệt cần có trước ghi ứng dụng

1. Xác nhận chính xác đích ghi, người vận hành và cửa sổ bảo trì. Tạo backup mới, thử phục hồi, xác nhận quyền và vị trí phục hồi.
2. Duyệt SQL additive và plan catalog mới khóa theo SHA, fingerprint nguồn, ánh xạ ID, số hàng dự kiến, thứ tự bật cờ đọc và tiêu chí dừng. Plan FDW diễn tập cần được đóng gói lại cho đích thật và rà soát quyền ghi riêng.
3. Quyết định riêng cho 10 DexEntry sai phạm vi X/Y và cạnh 489 → 490. Rà khóa phụ thuộc rồi duyệt cách xử lý hoặc chấp nhận chênh lệch khi phát hành.
4. Duyệt rollback và cách xử lý dữ liệu phát sinh trong cửa sổ ghi. Cấp quyền ghi catalog bằng phê duyệt rõ ràng sau khi các bước trên đạt.
5. Nếu xuất bản CMS, duyệt plan CMS riêng theo SHA, ID/position và nội dung từng nhóm. Giữ đầy đủ các vị trí khóa biên tập. Phê duyệt catalog không bao gồm CMS.

[Rollback và backup](BATCH_8_BACKUP_ROLLBACK.md) · [CMS](BATCH_8_CMS_SYNC_REPORT.md)
