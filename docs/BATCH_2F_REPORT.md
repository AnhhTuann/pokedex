# Báo cáo tiến độ Batch 2F

**Mốc ghi nhận 2026-12-01.** Batch 2F đã bổ sung encounter chi tiết và dữ liệu lịch sử cho PostgreSQL preview, nối dữ liệu đó vào GraphQL và giao diện. Số lần ghi vào cơ sở dữ liệu ứng dụng trong Batch 2F là **0**. Mốc tiếp tục của walkthrough là **FireRed/LeafGreen chương 7**, ở cả tiếng Việt và tiếng Anh.

- Nhánh `feature/backend-security`, nền `202ac0e`. Thay đổi Batch 2F được ghi nhận trong cây làm việc.
- PostgreSQL 15 preview dùng container `pokedex-batch2d-preview` tại `127.0.0.1:55439/pokedex_security_test`, backend cổng 3002 và frontend cổng 5174.
- Snapshot PokéAPI ghim tại `de6760be38b60a3024f1d9054330ff265f0dc619`. Số liệu theo từng phiên bản, nhóm và SHA-256 nằm trong [manifest Batch 2](batch-2-progress.json), mục `batch2f`.
- Báo cáo tổng hợp manifest, diff và bằng chứng lưu cục bộ. Các lượt import, test và duyệt nội dung đã hoàn tất được ghi lại theo kết quả tại thời điểm chạy.

## Thay đổi đã triển khai

| Hạng mục | Kết quả và tệp chính |
| --- | --- |
| Encounter | Thêm `data:encounters` trong `pokedex-backend/package.json`, importer `scripts/sync-encounters.ts` và SQL encounter/rollback. Lưu ID nguồn, slot, cấp, độ hiếm, phương thức, khu vực và điều kiện đồng thời. Apply giao dịch theo phiên bản, tiếp tục theo khóa nguồn và hoàn tác theo SHA. View ưu tiên slot chi tiết theo Pokémon, bản game và area, có đường đọc legacy. |
| Evolution | `scripts/sync-evolution-conditions.ts` mở rộng đối chiếu species, Pokémon và form ở hai đầu cạnh, kể cả form cosmetic dùng chung Pokémon ID. `src/services/evolution-condition.service.ts` trả tên hai đầu cạnh. Các tiêu chí cùng dòng áp dụng đồng thời, các dòng riêng là phương án thay thế có nhóm phiên bản nguồn riêng. |
| Learnset | `scripts/sync-classic-learnset.ts`, `src/lib/classic-version-groups.ts` và `src/services/learnset.service.ts` mở rộng phạm vi và danh sách bản game có dữ liệu. Giữ cấp, thứ tự nguồn, cấp nâng cao, phương thức đặc biệt và phân biệt TM/HM/TR theo item máy nguồn. |
| Lịch sử Move, Ability và Item | `scripts/fetch-reference.sh` mở rộng bộ CSV. Các script `sync-move-history.ts`, `sync-ability-history.ts`, `sync-item-history.ts` và `sync-special-move-references.ts` thêm plan theo snapshot. Move tái dựng thông số từ changelog và ghi phạm vi mô tả/hiệu ứng. Gen I–III phân loại chiêu gây sát thương theo hệ. Ability tái dựng slot theo generation, gồm slot ẩn hoặc rỗng, trên form có bằng chứng learnset. Giá Item theo nhóm game và tiền tệ, phân biệt ô mua trống trong dòng giá với thiếu hẳn dòng giá. Pokémon hoang dã cầm item cung cấp bằng chứng theo bản game. |
| API | `src/graphql/typeDefs.ts`, `src/graphql/resolvers.ts`, `src/services/location.service.ts`, `src/services/game-data.service.ts` và `src/lib/game-mechanics.ts` cung cấp `getEncounterVersions`, `PokemonDetail.encounters`, `pokemonLearnsetVersions`, `moveVersionProperties`, `itemVersionPrices`, `teamGameEvidence` và `specialMoveReferences`. Payload learnset có cấp nâng cao và thông số lịch sử. |
| Pokémon Detail và Location Dex | `pokedex-frontend/src/features/pokemon-detail/` cập nhật `EvolutionChain`, `LocationList`, `MoveList`, `PokemonDetailDialog` và `detailData`. `LocationDex.tsx`, `GameVersionSelector.tsx`, `Encyclopedia.tsx` và `pokemon.queries.ts` nối bộ chọn, dữ liệu theo game và liên kết cũ. UI hiển thị xác suất theo slot, nhóm điều kiện và trạng thái thiếu dữ liệu. Swarm có thể là điều kiện của slot walking. |
| Move Dex, Item Dex và Team Builder | `MoveDex.tsx` hiển thị thông số lịch sử và catalog chiêu tham khảo. `ItemDex.tsx` hiển thị giá và trạng thái mua theo phạm vi. `TeamBuilder.tsx` dùng encounter theo bản game cho Pokémon/form, learnset và ability theo nhóm game, cùng bằng chứng held item. UI dùng Supported, Unsupported và Unknown. Đổi phiên bản chỉ đổi kết quả kiểm chứng, bản nháp vẫn được giữ. Catalog tham khảo nằm ngoài danh sách chọn chiêu. |
| Walkthrough và hồi quy | `scripts/walkthrough-entities.ts` kiểm location theo đúng bản game qua `EncounterCatalog` khi cờ đọc bật, có nhánh legacy. `tests/canonical-read.integration.ts` kiểm alias, learnset, encounter, tiến hóa và lịch sử. Hồ sơ đồng bộ và cấu hình preview được cập nhật trong [Data Sync](DATA_SYNC.md) và [Local Data Preview](LOCAL_DATA_PREVIEW.md). |

Đường dẫn backend trong bảng tính từ `pokedex-backend/`, đường dẫn giao diện tính từ `pokedex-frontend/src/` cho các trang và thành phần.

## Kết quả SQL và thống kê preview

| SQL hoặc bảng đích | Kết quả ghi nhận |
| --- | --- |
| `batch-2-encounter.sql` → `VersionedEncounter`, `EncounterCatalog` | **117.579** slot từ **117.585** dòng nguồn. Có **64** phương thức và **431** slot có điều kiện swarm. Cả **39.067** hàng legacy được giữ và đều có đối chiếu theo Pokémon, phiên bản và area. Yellow nhập 871/877 dòng. |
| Cơ chế rollback encounter theo SHA | Diễn tập trong giao dịch gỡ 871 slot Yellow. Sau rollback giao dịch, Yellow trở lại 871 slot và legacy còn 39.067 hàng. Đây là số liệu diễn tập Yellow. |
| Bảng điều kiện tiến hóa từ SQL Batch 2E | Giữ **506**, thêm **196**, tổng **702** dòng, còn **0** dòng snapshot chờ nhập. Chạy lại thêm **0**. |
| `batch-2-learnset-enhancement.sql` → `PokemonVersionedMove` | Thêm cột `enhancementLevel` và index nhóm. Có **9.174** hàng có cấp nâng cao, **566.907** hàng theo phiên bản mới và **98.903** hàng theo phiên bản có sẵn, tổng **665.810** hàng trong 27 nhóm có dữ liệu. Giữ **80.194** hàng legacy. Các nhóm đã duyệt ghi **0** hàng nguồn chưa khớp. Champions có **19.810** hàng phương thức `train`. |
| `batch-2-move-history.sql` → `MoveVersionProperties` | Nhập **10.015** hàng. Hoãn **1.012** hàng, gồm Champions **496**, Legends: Arceus **176**, Legends: Z-A **340**. Chạy lại ghi **0**. |
| Bảng Ability assignment có sẵn | Thêm **20.985** assignment lịch sử ở 17 nhóm nguồn, hoãn **0** trong plan, chạy lại thêm **0**. |
| `batch-2-item-history.sql` → `ItemVersionPrice`, `ItemVersionHeldEvidence` | **291** dòng giá cho **24** item, gồm **98** dòng ghi nhận không bán trong phạm vi nguồn. **1.611** cặp item–phiên bản có bằng chứng held item. Chạy lại ghi **0**. |
| `batch-2-special-move-reference.sql` → `SpecialMoveReference` | **104** tham chiếu, **0** trùng catalog chọn được, chạy lại thêm **0**. |

SQL nằm tại [prisma/sql/proposals](../pokedex-backend/prisma/sql/proposals/). Các kết quả trên thuộc preview, với cờ `POKEDEX_VERSIONED_ENCOUNTER_READS=1` và `POKEDEX_GAME_DATA_READS=1` sau khi có đủ bảng phụ thuộc. [Cấu hình preview và các cờ đọc nền](LOCAL_DATA_PREVIEW.md#batch-2f)

## Walkthrough

Mốc bàn giao kế thừa từ Batch 2C–2E là **24 bản thảo đã đối chiếu** cho chương 1–6 của FireRed và LeafGreen ở vi/en. Chương 1–3 chiếm 12 bản thảo. Preview hiện được ghi nhận có 12 bản chương 4–6, lần nhập lại tạo 0. Chromium đã kiểm 12 bản đó về thứ tự, đổi ngôn ngữ, ảnh và liên kết. Batch 2F kiểm lại đường mở location từ walkthrough theo đúng game và giữ liên kết cũ hoạt động.

| Chương | Nội dung đã đối chiếu | FireRed vi | FireRed en | LeafGreen vi | LeafGreen en |
| --- | --- | ---: | ---: | ---: | ---: |
| 4 | Route 5–6, Vermilion, S.S. Anne, Cut, Lt. Surge | 204 | 203 | 296 | 295 |
| 5 | Rock Tunnel, Celadon, Rocket Hideout, Erika | 205 | 206 | 298 | 297 |
| 6 | Pokémon Tower, Marowak, Mr. Fuji, Poké Flute | 207 | 208 | 300 | 299 |

Các số trong bảng là ID bài CMS. Hồ sơ `walkthrough.continuationBatch.reports` lưu từng file bản thảo, nguồn, SHA nội dung trước/sau và SHA của plan duyệt/preview. Ghi nhận **12** đề xuất chương 4–6, **0** xung đột khi lập đề xuất, **12** chờ duyệt theo ID và **0** cập nhật CMS ứng dụng. CMS hiện có **795** bài ở mốc kiểm kê, gồm **413 vi** và **382 en**. Sáu game cổ điển có **169** bài ở mốc kiểm kê, gồm **89 vi** và **80 en**. Số bài hiện có là số liệu kiểm kê. Trạng thái thẩm định của từng bản thảo được ghi riêng. [Manifest](batch-2-progress.json) · [Ma trận walkthrough](WALKTHROUGH_COVERAGE.md)

## Kết quả xác minh đã ghi nhận

| Phạm vi | Lệnh hoặc bằng chứng | Kết quả |
| --- | --- | --- |
| Backend | `npm ci`, `npx prisma generate`, `npm run build`, `npm test` | Cài, phát sinh Prisma Client và build thành công theo manifest. Unit **30/30** theo `backend-unit.log`. |
| Frontend | `npm ci`, `npm run lint`, `npm run build`, `npm test` | Cài, lint và build thành công theo manifest. Build và unit có log cục bộ, unit **13/13**. |
| HTTP tích hợp | Backend `npm run test:integration` | **1/1** với PostgreSQL 15 loopback dùng một lần, schema-only từ preview. Suite kiểm HTTP và phân quyền tài khoản. Nhật ký `http-integration-2f.log`. |
| Hồi quy preview | Backend `node --import tsx --test tests/canonical-read.integration.ts` | **6/6**. Kiểm alias/ảnh, TM/HM FireRed–LeafGreen, form trùng ID, learnset và nhánh tiến hóa, metadata encounter, luật damage lịch sử và Unknown. Nhật ký `canonical-regression-2f.log`. |
| Chromium | `check-2f-browser.cjs`, `browser-2f.log`, ảnh `2f-location-*.png` | Location Dex ở **1440, 820, 390 px**, cả tối và sáng, có deep link, drawer và Escape. Smoke test Pokémon Detail, lọc encounter/learnset, Evolution Chain, URL Pokémon cũ, Move Dex, Ability Dex, Item Dex, Team Builder giữ bản nháp và liên kết Walkthrough. |
| Tính lặp lại và diff | Dry-run encounter lần hai và `git diff --check` | Hai plan encounter trùng từng byte theo manifest. Diff check đạt. Kết quả ghi 0 khi chạy lại của các importer được nêu ở bảng SQL. |

Bằng chứng cục bộ nằm ở `~/.local/state/pokedex-batch2d-preview/`. Phạm vi Chromium theo kích thước và theme được ghi cho Location Dex. Các màn hình khác có kết quả smoke test. HTTP được xác minh trên PostgreSQL cô lập, còn trạng thái triển khai ứng dụng nằm ngoài phạm vi xác minh này.

## Điểm tiếp tục chính xác

1. **Walkthrough.** Bắt đầu FireRed/LeafGreen chương **7**, từ lối đi Fuchsia qua Route 12–15 hoặc Route 16–18, Safari Zone và Koga. So ID và SHA của bài hiện tại, lập bản vi/en cho từng game và giữ khác biệt theo bản. Tiếp tục vị trí **8–15**, gồm Pokémon League, Sevii Islands, Pokémon huyền thoại và hậu truyện. Sau FireRed/LeafGreen, bù **Emerald en 3–11** theo vi và so nội dung vị trí **12–13**. Sau đó tiếp tục thẩm định Platinum và HeartGold/SoulSilver theo [ma trận](WALKTHROUGH_COVERAGE.md).
2. **Duyệt CMS.** Quyết định riêng theo 12 ID chương 4–6 ở bảng trên. Dùng hồ sơ before/after và SHA từng đề xuất. Nếu bài đã thay đổi, lập lại đề xuất từ trạng thái hiện tại. Importer review hiện giới hạn đích loopback cô lập. Ghi vào CMS ứng dụng cần phê duyệt theo ID và quy trình ghi đã duyệt. [Quy trình review](DATA_SYNC.md)
3. **Encounter Yellow.** Đối chiếu độc lập các source ID **62320–62325** bị `slot-version-group-conflict`, gồm Pokémon nguồn **100** ở 62320–62324 và **101** ở 62325. Kiểm mapping slot, area và version group trước khi lập plan bổ sung. Sau đó xác minh từng phạm vi có 0 dòng nguồn trong phụ lục. Giữ các hàng legacy và chỉ thêm dữ liệu có bằng chứng.
4. **Evolution.** Các hàng snapshot đã được nhập đủ. Việc tiếp theo là đối chiếu bằng chứng cho từng bản game trước khi biến điều kiện nguồn cấp version group thành điều kiện áp dụng ở cấp phiên bản.
5. **Learnset.** Bổ sung nguồn riêng cho `mega-dimension`, `the-crown-tundra`, `the-indigo-disk`, `the-isle-of-armor`, `the-teal-mask`. Cả năm chưa có dòng `pokemon_moves` riêng trong snapshot. Dữ liệu gộp hiện có thể thuộc nhóm game chính. Giữ nguyên scope của Champions `train` và các phương thức đặc biệt như `stadium-surfing-pikachu`, `light-ball-egg`, `form-change`, `zygarde-cube` và `xd-purification`.
6. **Move history.** Xử lý **496** hàng Champions, **176** Legends: Arceus và **340** Legends: Z-A khi có nguồn đủ cho thông số, luật và hiệu ứng riêng. Damage Calculator cần bộ kiểm thử lịch sử riêng trước khi đổi công thức.
7. **Ability, Item và Team Builder.** Xác minh slot Ability cho các form thiếu bằng chứng và các khác biệt giữa bản game trong cùng nhóm, đồng thời giữ mô tả biên tập. Bổ sung cửa hàng, khả dụng, giá mua/bán và tiền tệ ngoài 24 item hiện có. Bổ sung bằng chứng chuyển Pokémon, dạng không xuất hiện trong encounter và vật phẩm ngoài held item hoang dã. Giữ Unknown khi thiếu bằng chứng và giữ nguyên bản nháp người dùng.
8. **Môi trường.** Nếu tiếp tục trên preview hiện tại, dùng hướng dẫn khởi động và kiểm đích loopback trong [Local Data Preview](LOCAL_DATA_PREVIEW.md). Các plan đã duyệt gắn với đích cụ thể. Nếu phải dựng preview mới, lập plan cho đích mới và đối chiếu SHA trước khi ghi. Các bước ghi ứng dụng, bật cờ ứng dụng và triển khai cần quy trình phát hành riêng. [Release checklist](RELEASE_CHECKLIST.md)

## Hồ sơ để tiếp tục

Đường dẫn dưới đây tính từ `~/.local/state/pokedex-batch2d-preview/`. Snapshot CSV nằm ở `reference/`. Giữ hồ sơ review và thông tin cấu hình ngoài Git.

| Hạng mục | Plan đã duyệt | SHA-256 |
| --- | --- | --- |
| Encounter | `encounters.json` | `36b12badcba54da49b7ae521259a7f6d9195a3ce89dc3ab30c4f37b6cc816d8f` |
| Evolution bổ sung | `evolution-remaining.json` | `68e244f74a12b3ebf6871ddbd84ccc2da7abdf65a6631eb9c73809a7da987646` |
| Move history kèm văn bản | `move-history-with-text.json` | `d4b519b2cc5b9743ff6649aa129e0c0768ba7318a08d31338bfae4fda46cc218` |
| Ability history | `ability-history.json` | `29f5fa1f0c5ca60ba637de37403e6c865604736dfbd94abb9ad8841aaadc0369` |
| Item history | `item-history.json` | `e61056d341bd96a007711f67477f383a7d40989e5ba1e728cd1e82955d1a317b` |
| Move tham khảo | `special-move-references.json` | `1d06029a7421b3ccd2eb2dc951ed9feae78c8b987d34370eb91da5908dc47e8d` |

Bản kiểm tra encounter là `encounters-2f-verified.json`, nhật ký apply là `encounters-apply.jsonl`. Learnset có plan theo nhóm ở `learnsets-2f/`, danh sách đã duyệt `learnsets-2f.reviewed` và nhật ký `learnsets-2f.apply.jsonl`. SHA từng nhóm và số liệu Ability theo ID nhóm nguồn có trong [manifest](batch-2-progress.json).

## Phụ lục số liệu theo game

### Encounter theo phiên bản

| Phiên bản | Dòng nguồn | Đủ điều kiện nhập |
| --- | ---: | ---: |
| `red` | 891 | 891 |
| `blue` | 891 | 891 |
| `yellow` | 877 | 871 |
| `gold` | 2.820 | 2.820 |
| `silver` | 2.820 | 2.820 |
| `crystal` | 3.183 | 3.183 |
| `ruby` | 1.530 | 1.530 |
| `sapphire` | 1.527 | 1.527 |
| `emerald` | 1.647 | 1.647 |
| `firered` | 2.117 | 2.117 |
| `leafgreen` | 2.117 | 2.117 |
| `diamond` | 4.392 | 4.392 |
| `pearl` | 4.392 | 4.392 |
| `platinum` | 4.231 | 4.231 |
| `heartgold` | 6.215 | 6.215 |
| `soulsilver` | 6.215 | 6.215 |
| `black` | 2.696 | 2.696 |
| `white` | 2.696 | 2.696 |
| `colosseum` | 83 | 83 |
| `xd` | 104 | 104 |
| `black-2` | 3.850 | 3.850 |
| `white-2` | 3.850 | 3.850 |
| `x` | 1.470 | 1.470 |
| `y` | 1.470 | 1.470 |
| `omega-ruby` | 526 | 526 |
| `alpha-sapphire` | 526 | 526 |
| `sun` | 891 | 891 |
| `moon` | 890 | 890 |
| `ultra-sun` | 1.216 | 1.216 |
| `ultra-moon` | 1.216 | 1.216 |
| `lets-go-pikachu` | 693 | 693 |
| `lets-go-eevee` | 693 | 693 |
| `sword` | 10.796 | 10.796 |
| `shield` | 10.797 | 10.797 |
| `the-isle-of-armor-sword` | 7.150 | 7.150 |
| `the-crown-tundra-sword` | 5.618 | 5.618 |
| `brilliant-diamond` | 0 | 0 |
| `shining-pearl` | 0 | 0 |
| `legends-arceus` | 0 | 0 |
| `scarlet` | 0 | 0 |
| `violet` | 0 | 0 |
| `the-teal-mask-scarlet` | 0 | 0 |
| `the-indigo-disk-scarlet` | 0 | 0 |
| `red-japan` | 882 | 882 |
| `green-japan` | 882 | 882 |
| `blue-japan` | 6 | 6 |
| `legends-za` | 0 | 0 |
| `mega-dimension` | 0 | 0 |
| `champions` | 0 | 0 |
| `the-isle-of-armor-shield` | 7.148 | 7.148 |
| `the-crown-tundra-shield` | 5.571 | 5.571 |
| `the-teal-mask-violet` | 0 | 0 |
| `the-indigo-disk-violet` | 0 | 0 |

### Learnset theo nhóm phiên bản

| Nhóm | Hàng preview | Thêm trong 2F |
| --- | ---: | ---: |
| `black-2-white-2` | 41.544 | 41.544 |
| `black-white` | 33.756 | 33.756 |
| `blue-japan` | 4.128 | 4.128 |
| `brilliant-diamond-shining-pearl` | 25.678 | 25.678 |
| `champions` | 19.810 | 19.810 |
| `colosseum` | 12.976 | 12.976 |
| `crystal` | 9.286 | 9.286 |
| `diamond-pearl` | 26.301 | 26.301 |
| `emerald` | 19.304 | 0 |
| `firered-leafgreen` | 16.486 | 0 |
| `gold-silver` | 9.056 | 9.056 |
| `heartgold-soulsilver` | 32.216 | 0 |
| `legends-arceus` | 5.449 | 5.449 |
| `legends-za` | 23.776 | 23.776 |
| `lets-go-pikachu-lets-go-eevee` | 5.776 | 5.776 |
| `mega-dimension` | 0 | 0 |
| `omega-ruby-alpha-sapphire` | 54.392 | 54.392 |
| `platinum` | 30.897 | 0 |
| `red-blue` | 4.128 | 4.128 |
| `red-green-japan` | 4.128 | 4.128 |
| `ruby-sapphire` | 13.955 | 13.955 |
| `scarlet-violet` | 54.266 | 54.266 |
| `sun-moon` | 49.542 | 49.542 |
| `sword-shield` | 44.207 | 44.207 |
| `the-crown-tundra` | 0 | 0 |
| `the-indigo-disk` | 0 | 0 |
| `the-isle-of-armor` | 0 | 0 |
| `the-teal-mask` | 0 | 0 |
| `ultra-sun-ultra-moon` | 62.021 | 62.021 |
| `x-y` | 42.886 | 42.886 |
| `xd` | 15.694 | 15.694 |
| `yellow` | 4.152 | 4.152 |
