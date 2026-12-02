# Preview dữ liệu Batch 2D

Preview dùng container PostgreSQL 15 `pokedex-batch2d-preview`, nhãn `org.pokedex.purpose=batch2d-preview`, địa chỉ `127.0.0.1:55439/pokedex_security_test`. Backend dùng cổng 3002 và frontend dùng cổng 5174. Bí mật cục bộ ở `~/.local/state/pokedex-batch2d-preview/profile.env` với quyền 0600. Cấu hình môi trường ứng dụng hiện có giữ nguyên.

Bản xuất `catalog.dump` trong cùng thư mục được tạo qua kết nối PostgreSQL chỉ đọc. Danh sách cho phép gồm Pokemon, Type, Ability, Evolution, Move, PokemonMove, PokemonVariety, Encounter, DexEntry, Item, _AbilityToPokemon và _PokemonToType. Preview có 0 user, 0 favorite, 0 team và 0 bài CMS. Bản xuất cùng plan và nhật ký apply lưu ngoài Git.

## Kiểm đích và khởi động

Dùng Node.js 22 trong cả hai terminal. Từ thư mục repository, chạy terminal backend.

```sh
docker start pokedex-batch2d-preview
test "$(docker port pokedex-batch2d-preview 5432/tcp)" = "127.0.0.1:55439"
test "$(docker inspect -f '{{index .Config.Labels "org.pokedex.purpose"}}' pokedex-batch2d-preview)" = "batch2d-preview"
cd pokedex-backend
source "$HOME/.local/state/pokedex-batch2d-preview/profile.env"
node --input-type=module -e 'import assert from "node:assert/strict"; import {requireDisposableDatabase} from "./scripts/data-safety.ts"; assert.equal(requireDisposableDatabase(),"127.0.0.1:55439/pokedex_security_test")'
export POKEDEX_CANONICAL_READS=1 POKEDEX_ABILITY_ASSIGNMENT_READS=1 POKEDEX_VERSIONED_LEARNSET_READS=1 POKEDEX_EVOLUTION_CONDITION_READS=1
npm run dev
```

Terminal frontend, từ thư mục repository.

```sh
cd pokedex-frontend
VITE_API_BASE_URL=http://127.0.0.1:3002 VITE_GRAPHQL_API_URL=/graphql npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Mở [Item Dex](http://127.0.0.1:5174/items?q=hopo-berry), [Move Dex](http://127.0.0.1:5174/moves?q=freeze-shock), [Ability Dex](http://127.0.0.1:5174/abilities?q=mega-sol), hoặc [URL cũ của Mega Meganium](http://127.0.0.1:5174/?pokemon=10154). Xem learnset tại [Bulbasaur](http://127.0.0.1:5174/?pokemon=1), tab Moves và chọn FireRed hoặc LeafGreen. Các cờ đọc chỉ bật với database đã chuẩn bị các bảng SQL tương ứng. Learnset scope này hiển thị phương thức, cấp và thứ tự theo snapshot. Thông số chiến đấu theo phiên bản cần backfill riêng.

## Dừng và khôi phục

Dừng hai tiến trình dev rồi chạy `docker stop pokedex-batch2d-preview`. Chạy lại các lệnh khởi động để dùng tiếp dữ liệu. Nếu cần khôi phục từ đầu, tạo **container PostgreSQL 15 mới trên một cổng loopback trống**, dùng một profile riêng và database tên `pokedex_security_test`. Kiểm nhãn, port và tên đích. Chạy `DATABASE_URL="$PREVIEW_DATABASE_URL" npx prisma db push --skip-generate` từ backend rồi khôi phục catalog sạch vào container mới.

```sh
docker exec -i "$PREVIEW_CONTAINER" pg_restore --data-only --disable-triggers --exit-on-error --single-transaction \
  -U postgres -d pokedex_security_test < "$HOME/.local/state/pokedex-batch2d-preview/catalog.dump"
```

Tạo dry-run mới trỏ đích mới, kiểm SHA-256 và áp dụng theo thứ tự Item, Move, Ability, định danh. Tạo các bảng SQL trong `prisma/sql/proposals` cho định danh, Ability assignment và versioned learnset. Với plan định danh và Ability cùng đích, chạy `node --import tsx scripts/backfill-preview-canonical.ts <identity-plan> <identity-sha> <ability-plan> <ability-sha>`. Sau đó lập và áp dụng plan `data:learnsets`. Các plan được khóa theo đích; bản sao giữ ngoài Git.

Chạy `node --import tsx --test tests/canonical-read.integration.ts` trong backend để kiểm ba alias và learnset nhóm FireRed/LeafGreen. Đối với walkthrough, dùng hồ sơ before/after để duyệt từng ID. Preview catalog hiện có 12 bản thảo chương 4–6 của FireRed và LeafGreen bằng vi/en. Mở [Walkthrough Preview](http://127.0.0.1:5174/walkthrough) rồi chọn game và ngôn ngữ. Bản cập nhật cho CMS ứng dụng vẫn chờ phê duyệt theo từng ID. [Quy trình đồng bộ và duyệt chương](DATA_SYNC.md)

Batch 2E bổ sung hai URL [Togedemaru Totem](http://127.0.0.1:5174/?pokemon=20010154) và [Pikachu World Cap](http://127.0.0.1:5174/?pokemon=20010160), cùng dữ liệu điều kiện tiến hóa cho [Eevee](http://127.0.0.1:5174/?pokemon=133). Tab Moves của Bulbasaur hỗ trợ thêm Emerald, Platinum, HeartGold và SoulSilver. Khi dựng lại preview, áp dụng bảng evolution condition rồi nhập plan `data:evolutions`, áp dụng plan form sau khi tạo bảng crosswalk và nhập thêm ba group learnset theo [quy trình đồng bộ](DATA_SYNC.md). Cờ `POKEDEX_EVOLUTION_CONDITION_READS` chỉ bật khi bảng đã được tạo.

## Batch 2F

Preview hiện có các bảng encounter, điều kiện tiến hóa, lịch sử Move, giá Item và catalog Move tham khảo. Bật thêm `POKEDEX_VERSIONED_ENCOUNTER_READS=1 POKEDEX_GAME_DATA_READS=1` trên backend khi các SQL proposal tương ứng đã được áp dụng. `POKEDEX_GAME_DATA_READS` cần bảng identity, ability assignment, versioned learnset, move history, item history và special move reference. SQL `batch-2-learnset-enhancement.sql` thêm cấp nâng cao và index cho preview đã có learnset.

Mở [encounter quà tặng Pokémon Yellow](http://127.0.0.1:5174/locations?version=yellow&q=pallet-town-area), [tiến hóa của Cubone](http://127.0.0.1:5174/?pokemon=104), [Bite trong Move Dex](http://127.0.0.1:5174/moves?q=bite), [Master Ball](http://127.0.0.1:5174/items?q=master-ball) hoặc [Team Builder](http://127.0.0.1:5174/teambuilder). Walkthrough vẫn dùng liên kết location cũ và mở drawer theo đúng game từ URL. Các tệp plan và số liệu từng nhóm được ghi ở [manifest](batch-2-progress.json).
