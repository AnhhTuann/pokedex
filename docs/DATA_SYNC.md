# Kiểm kê và đồng bộ dữ liệu

Chạy các lệnh trong `pokedex-backend` với Node.js ≥22.15. Đặt kết nối qua cấu hình cục bộ. Dùng tài khoản PostgreSQL chỉ đọc cho kiểm kê khi có thể.

## Kiểm kê và lập kế hoạch

```sh
bash scripts/fetch-reference.sh de6760be38b60a3024f1d9054330ff265f0dc619 /tmp/pokedex-reference
npm run data:audit -- /tmp/pokedex-reference ../docs/database-audit.json ../pokedex-frontend/src/pages/Walkthrough.tsx
npm run data:abilities -- --dry-run /tmp/ability-plan.json /tmp/pokedex-reference/abilities.csv
```

Audit dùng cùng một snapshot PostgreSQL với giao dịch chỉ đọc. SHA-256 từng CSV nằm trong JSON. Chỉ chạy audit sau khi lệnh lấy snapshot hoàn tất và tránh dùng chung thư mục snapshot cho các lượt tải đồng thời. Kiểm tra asset đọc và giải mã file ảnh tại chỗ, chạy tối đa bốn tác vụ. Phân tách URL đang lưu và file ứng viên theo slug. Audit tổng hợp thiếu ID, xung đột và giới hạn khóa; các ví dụ trong tập quan hệ lớn giới hạn ở 3.000 khóa mỗi chiều.

Ability dry-run đối chiếu slug chính xác lấy source ID từ snapshot, kiểm lại cả hai trên API trực tiếp, tối đa bốn yêu cầu đồng thời, timeout 10 giây và thử lại tối đa ba lần tính cả yêu cầu đầu tiên. File `.checkpoint` cho phép tiếp tục theo cùng cơ sở dữ liệu và SHA catalog. Chọn tên plan mới khi muốn bỏ cache và kiểm lại upstream. `fetchFailed` cần xử lý bằng cách chạy lại; `unavailable` thuộc nguồn thành công nhưng thiếu trường. Nội dung mới là tiếng Anh. Kế hoạch và checkpoint lưu ngoài Git.

| Dữ liệu | Tác vụ sẵn có |
| --- | --- |
| Pokémon, form, loại, move, item, evolution, learnset, encounter và regional Dex | `data:audit`, đọc `coverage`, `checks` và `assets` trong JSON |
| Asset thường, Shiny, item | `data:audit`, kiểm tra `assets` và danh sách lỗi cục bộ |
| Metadata Ability đã có bản ghi | `data:abilities -- --dry-run`, thử áp dụng trên PostgreSQL cô lập |
| Walkthrough | `data:audit` hoặc lập kế hoạch theo game/ngôn ngữ bằng importer bên dưới |

Các nhóm ngoài Ability và Walkthrough đang ở bước kiểm kê. Cần giải quyết xung đột ID form và mô hình version trước khi xây lệnh ghi Pokémon, learnset, evolution và encounter. Legacy `seed`, `seed-encounters.ts`, `seed-abilities.ts` và `seed-items.ts` bị chặn mặc định. Chúng yêu cầu cờ `--allow-legacy-reset` cùng kết nối loopback tới `pokedex_security_test` dành riêng cho kiểm thử.

## Thử ghi cô lập

Chuẩn bị một PostgreSQL dùng một lần, có tên `pokedex_security_test` và chỉ lắng nghe trên loopback. Xác minh nguồn gốc môi trường; tên database chỉ là một hàng rào bổ sung. Rà soát file plan, SHA-256 và đích trước khi thử. CLI đợt này chỉ hỗ trợ ghi vào database cô lập.

```sh
npm run data:abilities -- --apply /tmp/ability-plan.json <reviewed-sha256>
npm run seed:walkthrough -- --dry-run <reviewed-source.json> firered vi /tmp/walk-plan.json
npm run seed:walkthrough -- --apply /tmp/walk-plan.json <reviewed-sha256>
```

Ability cập nhật theo local ID + slug và điền ô trống trong giao dịch serializable, giữ giá trị đã có và không ghi null. Nếu API lỗi ở bất kỳ dòng nào, hoàn thiện dry-run trước khi áp dụng. Walkthrough chỉ tạo chương nối tiếp trong phạm vi game/ngôn ngữ, so sánh vị trí và tiêu đề, dùng khóa bảng giao dịch để tránh hai lượt nhập tranh cùng vị trí. Xung đột dừng toàn bộ lượt ghi. Import lần hai với nội dung giống hệt giữ nguyên bản ghi. Dữ liệu CMS đang có và JSON seed cũ là nguồn cần kiểm duyệt, không tự động xuất bản.

Mọi đề xuất áp dụng lên database đang dùng cần dry-run mới, bản sao lưu đã thử phục hồi, duyệt chênh lệch và phê duyệt độc lập của operator trước khi chuẩn bị chạy. Khi thêm bước ghi, giữ theo dõi số bản ghi mới/giữ nguyên/xung đột và dùng upsert theo khóa ổn định. Không dùng row count làm cursor.

## Batch 2 — catalog Ability và liên kết Pokémon

Để lập kế hoạch đầy đủ, chạy lệnh với thư mục snapshot làm đối số cuối. Lệnh tải snapshot ở trên hiện bao gồm `pokemon_abilities.csv`.

```sh
npm run data:abilities -- --dry-run /tmp/ability-batch2.json /tmp/pokedex-reference/abilities.csv /tmp/pokedex-reference
npm run data:abilities -- --apply /tmp/ability-batch2.json <reviewed-sha256>
```

Dùng tên plan mới so với Batch 1 để tạo checkpoint đúng phạm vi. Apply chỉ chạy trên PostgreSQL test đã xác minh. Xem `rows` (local ID, slug, source ID, giá trị cũ và giá trị dự kiến), `links` (Pokémon ID, slug, species, slot, hidden), `deferredLinks`, `excludedCatalog` và SHA của ba CSV trước khi duyệt. Plan ghi nhận lỗi fetch là trạng thái riêng và chặn apply. CLI chạy một giao dịch serializable. Nếu một quan hệ không rỗng xuất hiện sau dry-run, apply chỉ tiếp tục khi tập Ability đúng bằng tập đã duyệt, như khi chạy lại. Nếu khác, giao dịch dừng. Chuẩn bị plan cho từng đích; SHA plan hiện tại có trong [manifest](batch-2-progress.json).

**Hoàn tác sau một đợt apply đã được phê duyệt:** giữ backup có kiểm thử khôi phục, plan có SHA và bản chụp tập quan hệ trước khi chạy. Hoàn tác theo từng ID, chỉ trả field về `before` nếu giá trị hiện hành còn khớp giá trị run đã ghi. Gỡ tập liên kết đã thêm sau khi so đối chiếu dữ liệu phát sinh. Xét riêng dòng Ability mới và các quan hệ phụ thuộc trước khi hoàn tác. Giữ nội dung do quản trị viên sửa sau đợt chạy. Dùng giao dịch mới, báo cáo xung đột để duyệt và chạy lại kiểm tra API. Quy trình trước khi ghi môi trường đang dùng vẫn yêu cầu backup, xác nhận của operator và một workflow sản xuất được phê duyệt.

Test thực tế ở PostgreSQL dùng một lần đã điền 1.135 ô (giữ một hiệu ứng biên tập), tạo 30 Ability, nối 315 Pokémon và chạy lại với 0 thay đổi. Các trường phiên bản, slot và hidden cần bảng liên kết mới để API có thể phân biệt.

## Batch 2 — sửa đích danh form và cạnh tiến hóa

```sh
npm run data:identities -- --dry-run /tmp/identity-plan.json
npm run data:identities -- --apply /tmp/identity-plan.json <reviewed-sha256>
node --import tsx --test tests/identity-repair.integration.ts
```

Dry-run lưu ID, ảnh, số quan hệ và dữ liệu trước/sau trong giao dịch chỉ đọc. Apply kiểm đích loopback dùng một lần và SHA của tệp, đọc lại dữ liệu trong giao dịch serializable, dừng khi có sai lệch. Regression dùng POKEDEX_TEST_DATABASE_URL trỏ đến database thử riêng vừa tạo schema vì fixture có ID cố định.

Khi diễn tập hoàn tác, dùng một giao dịch. Đối chiếu cặp ID, tên, loài và cha hiện tại với plan đã lưu. Chuyển 10154 từ 154 về 777 và 10160 từ 160 về 25 chỉ khi trạng thái sau apply còn khớp. Khôi phục nguyên hàng Evolution (262,489,490) từ plan nếu cả khóa 262 và cặp 489→490 còn trống và hai Pokémon vẫn còn. Dừng khi có xung đột. Đối chiếu ảnh, favorite, team slot và các cạnh ngoài kế hoạch trước khi kết thúc. Giữ plan cùng backup ngoài Git.

Trước khi chuẩn bị ghi lên database ứng dụng, cần duyệt chính sách hiển thị canonical/legacy, ảnh legacy và public ID mới của Togedemaru Totem/Pikachu World Cap. [Đề xuất migration](DATA_COVERAGE.md)

## Batch 2B — nhập Move tăng dần

Dùng Node.js 22 và snapshot đã ghim. Tool đối chiếu SHA-256 của năm CSV, đọc danh mục ứng dụng trong giao dịch chỉ đọc, phân loại toàn bộ ứng viên Batch 1 và kiểm trường dữ liệu theo ID nguồn trực tiếp. Báo cáo giữ số liệu snapshot, khác biệt với API, nhóm learnset nguồn và version group của mô tả. Nhóm learnset nguồn là bằng chứng đối chiếu, chưa phải danh sách khả dụng trong các game. Khi dữ liệu nguồn không có hiệu ứng tiếng Anh, giữ null.

```sh
npm run data:moves -- --dry-run /tmp/moves-plan.json /tmp/pokedex-reference ../docs/database-audit.json
npm run data:moves -- --apply /tmp/moves-plan.json <reviewed-sha256>
```

Dry-run lưu checkpoint cùng thư mục, chạy tối đa tám truy vấn đồng thời, timeout 10 giây và thử tối đa ba lần. Dùng lại cùng đường dẫn để tiếp tục. Đổi tên plan để kiểm mới. Plan có lỗi truy vấn chưa giải quyết trên ứng viên đủ điều kiện sẽ chặn apply. Ứng viên có khác biệt được giữ để duyệt. Apply dành cho PostgreSQL loopback dùng một lần, xác nhận SHA và đích, rồi chỉ tạo slug còn thiếu trong giao dịch serializable. ID nội bộ do PostgreSQL cấp và ID nguồn giữ trong plan. Kết quả apply ghi ID mới để truy vết hoàn tác. Quan hệ Pokémon–Move chưa được backfill.

Test với bản sao 798 hàng Move đã tạo 36 hàng và áp dụng lại với 0 ghi. Test bổ sung mô phỏng lỗi sau khi tạo và trước commit, kiểm rollback toàn giao dịch, và kiểm rằng mục biên tập có sẵn được giữ. Để lặp lại regression, chạy `node --import tsx --test tests/move-sync.integration.ts` với `POKEDEX_TEST_DATABASE_URL`, `POKEDEX_TEST_MOVE_PLAN` và `POKEDEX_TEST_MOVE_PLAN_SHA256` trỏ đến fixture, plan và SHA đã duyệt.

Khi diễn tập hoàn tác sau commit, so danh sách ID từ kết quả apply với slug và nội dung plan, kiểm quan hệ phát sinh và dừng khi có xung đột. Khôi phục từ bản sao đã thử hoặc dùng giao dịch riêng giới hạn đúng các hàng được tạo bởi lượt đó và còn khớp plan. Mọi lượt ghi vào database ứng dụng cần duyệt riêng.

## Batch 2D — Item, learnset và duyệt cập nhật CMS

```sh
npm run data:items -- /tmp/items-plan.json /tmp/pokedex-reference
npm run data:items -- --apply /tmp/items-plan.json <sha256>
npm run data:learnsets -- --dry-run /tmp/learnset-plan.json /tmp/pokedex-reference
npm run data:learnsets -- --apply /tmp/learnset-plan.json <sha256>
```

Item mặc định lập plan chỉ đọc, lưu checkpoint theo đích, xác thực CSV SHA-256, đối chiếu API theo ID, retry tối đa ba lần và kiểm giải mã ảnh. Ưu tiên WebP cục bộ hợp lệ, rồi đến PNG API tại revision đã ghim. Cột cost chỉ nhận giá dương khi snapshot và API đồng ý. Snapshot có thể dùng 0 cho trường hợp thiếu giá mua, vật phẩm đổi bằng tiền tệ khác hoặc giá theo ngữ cảnh. Báo cáo giữ giá thô của cả hai nguồn. Ứng viên thiếu effect giữ null. Nhóm availability trong plan là phạm vi có bằng chứng, không dùng bản mô tả có ở group khác làm căn cứ suy ra nơi nhận.

Learnset hiện dùng group 7 của snapshot. Khớp ID Pokémon nguồn, slug, species và slug Move, rồi tách machine theo số TM/HM trong `machines.csv`. PostgreSQL 15 xử lý trùng slot có source order trống qua unique key. Mở cờ đọc learnset chỉ sau khi thử DDL và backfill ở preview. Learnset legacy vẫn phục vụ các consumer hiện có. [Môi trường preview](LOCAL_DATA_PREVIEW.md)

```sh
npm run data:walkthrough-review -- --dry-run <draft.json> <game> <vi-or-en> <review.json>
npm run data:walkthrough-review -- --apply <review.json> <sha256> <chapter-id[,chapter-id]>
npm run data:walkthrough-review -- --rollback <review.json> <sha256> <chapter-id[,chapter-id]>
```

Reviewer xem `proposals[].before` và `proposals[].after`, SHA nội dung và nguồn trong `source`. Duyệt theo ID rõ ràng. Giao dịch kiểm lại game, ngôn ngữ, vị trí, tựa, summary, cover và nội dung rồi cập nhật đúng ID. Nếu phát hiện chỉnh sửa hoặc xung đột trong lô, toàn lô rollback. Rollback chỉ phục hồi từ trạng thái đã duyệt; bài đã thay đổi sau apply chờ quyết định riêng. Apply/rollback hiện giới hạn database loopback cô lập. Giữ report và ảnh chụp trước/sau ngoài Git.

## Batch 2E — ID form, điều kiện tiến hóa và mở rộng learnset

Hai form có source ID đụng số Mega cũ dùng public ID riêng 20010154 và 20010160. Bảng crosswalk giữ namespace Pokémon và form nguồn, còn ID công khai cũ tiếp tục qua alias Mega. Plan form chỉ tạo dòng và liên kết còn thiếu, giữ nguyên ID Prisma và dữ liệu đang có. Artwork thường lấy từ sprite revision đã ghim. Shiny giữ null. Lập dry-run và apply theo SHA trên database preview đã có bảng crosswalk.

```sh
node --import tsx scripts/sync-colliding-forms.ts --dry-run /tmp/form-plan.json
node --import tsx scripts/sync-colliding-forms.ts --apply /tmp/form-plan.json <sha256>
npm run data:evolutions -- --dry-run /tmp/evolution-plan.json /tmp/pokedex-reference
npm run data:evolutions -- --apply /tmp/evolution-plan.json <sha256>
npm run data:learnsets -- --dry-run /tmp/emerald-learnset.json /tmp/pokedex-reference emerald
npm run data:learnsets -- --apply /tmp/emerald-learnset.json <sha256>
```

Bảng điều kiện lưu mỗi phương án thay thế theo ID nguồn, cặp Pokémon, chain, nhóm phiên bản nguồn, trigger và criteria. Cột nhóm phiên bản lưu bằng chứng từ nguồn. Phạm vi chơi được cần đối chiếu riêng trước khi gắn vào từng phiên bản. Hàng có form chỉ nhập khi form nguồn đã khớp form mặc định của đúng loài. Các cơ chế đặc biệt giữ trigger và dữ kiện gốc, kể cả biểu thức chưa diễn giải. Rollback thử trên fixture PostgreSQL bằng cặp [create](../pokedex-backend/prisma/sql/proposals/batch-2-evolution-condition.sql) và [rollback](../pokedex-backend/prisma/sql/proposals/batch-2-evolution-condition.rollback.sql).

Đối số group learnset nhận `firered-leafgreen`, `emerald`, `platinum` hoặc `heartgold-soulsilver`. Group machine dùng số máy trong snapshot để phân biệt TM và HM. API trả từng scope đã nhập; Power, Accuracy, PP và damage category lịch sử chưa ghép vào bảng. [Preview](LOCAL_DATA_PREVIEW.md)

## Batch 2F — encounter và dữ liệu lịch sử trên preview

Dùng revision đã ghim và lưu CSV, plan, SHA-256 cùng log ở `~/.local/state/pokedex-batch2d-preview`. [Manifest](batch-2-progress.json) ghi số dòng nguồn, số dòng đã ghi PostgreSQL theo từng version hoặc version group và những dòng chờ đối chiếu.

Encounter giữ ID dòng, ID slot và độ hiếm từ snapshot, điều kiện cộng dồn trong mỗi slot và quan hệ Pokémon nguồn. Giao dịch theo version cung cấp điểm tiếp tục sau lỗi. Lần chạy lại cùng SHA bỏ qua khóa nguồn đã ghi. Rollback theo SHA chỉ gỡ các dòng do plan đó tạo. View ưu tiên slot chi tiết khi cùng Pokémon, version và area đã có dữ liệu. Cả 39.067 dòng legacy vẫn ở bảng gốc. Nhãn xác suất trong UI áp dụng cho từng slot trong phạm vi phương thức và điều kiện. Swarm có thể xuất hiện dưới dạng điều kiện của một slot walking. Dòng trống được hiển thị dưới trạng thái thiếu dữ liệu nguồn.

```sh
npm run data:encounters -- --dry-run <plan.json> <snapshot-directory> [version]
npm run data:encounters -- --apply <plan.json> <sha256>
npm run data:encounters -- --rollback <plan.json> <sha256>
npm run data:evolutions -- --dry-run <remaining.json> <snapshot-directory> --remaining
npm run data:learnsets -- --dry-run <group.json> <snapshot-directory> <version-group>
```

Evolution dùng liên kết species, form và Pokémon nguồn để kiểm tra hai đầu cạnh. Cùng một dòng nguồn có nhiều tiêu chí đồng thời. Nhiều dòng cho cùng cặp Pokémon cung cấp các phương án riêng, mỗi phương án giữ version group nguồn. Form cosmetic có thể dùng chung Pokémon ID và vẫn giữ form nguồn trong tiêu chí. Learnset giữ cấp nâng cao, nhận dạng TM, HM và TR qua item máy nguồn, và giữ phương thức đặc biệt trong plan. Năm nhóm DLC thiếu dòng `pokemon_moves` riêng. Dữ liệu DLC gộp trong nhóm chính có thể xuất hiện dưới scope nhóm chính.

```sh
node --import tsx scripts/sync-move-history.ts --dry-run <plan.json> <snapshot-directory>
node --import tsx scripts/sync-ability-history.ts --dry-run <plan.json> <snapshot-directory>
node --import tsx scripts/sync-item-history.ts --dry-run <plan.json> <snapshot-directory>
node --import tsx scripts/sync-special-move-references.ts --dry-run <plan.json> ../docs/batch-2-progress.json
```

Các lệnh trên dùng cùng cú pháp `--apply <plan.json> <sha256>`. Move history tái dựng các giá trị thưa từ changelog theo thứ tự version group. Gen I–III dùng hệ của chiêu để phân loại chiêu gây sát thương. Legends: Arceus, Legends: Z-A và Champions cần nguồn luật riêng. Ability history đối chiếu slot theo generation, kể cả slot rỗng và hidden, với form có bằng chứng learnset trong nhóm. Giá dùng cặp nhóm game và tiền tệ. Ô mua null trong một dòng giá nguồn biểu thị vật phẩm không bán trong phạm vi dòng đó. Thiếu cả dòng giá biểu thị chưa biết. Vật phẩm hoang dã cầm được cung cấp bằng chứng dương theo từng bản game. [Tài liệu dữ liệu PokéAPI](https://pokeapi.co/docs/v2)

Team Builder kiểm tra bản nháp bằng dữ liệu nguồn và hiển thị Supported, Unsupported hoặc Unknown. Bằng chứng dương cho Pokémon và form đến từ encounter đúng bản game. Bằng chứng ability và move có phạm vi version group. Phương thức learn đặc biệt nằm trong catalog tra cứu. Thay đổi bộ lọc version chỉ đổi kết quả kiểm chứng.

## Batch 3A — chèn chương walkthrough vào vị trí trống

Trên preview loopback đã xác minh, áp dụng SQL `pokedex-backend/prisma/sql/proposals/batch-3a-walkthrough-insert.sql` để tạo bảng biên nhận. Sau đó chạy từ `pokedex-backend/`.

```sh
npm run data:walkthrough-review -- --dry-run-insert <draft.json> <game> <vi-or-en> <insert.json>
npm run data:walkthrough-review -- --insert <insert.json> <sha256> <position[,position]>
npm run data:walkthrough-review -- --dry-run-insert-rollback <insert.json> <sha256> <position[,position]> <rollback.json>
npm run data:walkthrough-review -- --rollback-insert <rollback.json> <rollback-sha256> <chapter-id[,chapter-id]>
```

Mỗi plan chèn ghi riêng đề xuất và xung đột. Cùng game/ngôn ngữ, vị trí hoặc tiêu đề trùng sau khi chuẩn hóa khoảng trắng ở hai đầu và chữ hoa/thường sẽ tạo xung đột. Chỉ chọn vị trí trong danh sách đề xuất. Apply kiểm SHA và đích, khóa bảng trước khi đọc ở mức Read Committed và xác minh lại vị trí. Biên nhận ghi SHA của plan, vị trí và ID vừa tạo trong cùng giao dịch. Apply lại cùng plan chỉ bỏ qua bài vẫn khớp toàn bộ nội dung đã ghi. Áp dụng plan khác vào vị trí đã có bài sẽ báo xung đột.

Rollback dùng plan riêng và ID từ biên nhận. Nếu ID, phạm vi, thứ tự, tiêu đề, tóm tắt, ảnh bìa hoặc nội dung khác bản đã chèn, giao dịch dừng. Biên nhận được đánh dấu đã rollback để lần chạy lại trả 0 và plan chèn đã thu hồi hết hiệu lực ở vị trí đó. Muốn chèn lại, lập plan mới. Hệ thống giữ nguyên các vị trí khác và dùng workflow cũ cho đề xuất sửa CMS theo ID. Không có ràng buộc unique toàn cục cho vị trí chương. Lưu plan và biên nhận xuất từ preview ngoài Git.
