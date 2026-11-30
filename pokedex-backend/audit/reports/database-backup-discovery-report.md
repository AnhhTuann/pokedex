# Elite PokéDex — Database Backup Discovery Report

- Ngày: 2026-11-26
- Skill tham chiếu: `pokedex-quality-release`
- Phạm vi: discovery/read-only. **Không** khởi động PostgreSQL, không `docker compose up`, không connect DB, không Neon, không tạo DB, không migrate/seed/sync/restore/delete, không commit/push/merge/deploy.
- Báo cáo được ghi tại main worktree `/home/tuan/Documents/pokedex`, kế tiếp `local-environment-report.md`. Không đọc hoặc in nội dung dữ liệu/secret.

---

## 1. Worktree recovery status

### Trạng thái trước khi thao tác

| Mục | Giá trị |
|---|---|
| CWD | `/home/tuan/Documents/pokedex` |
| Branch | `main`, ahead `origin/main` 7 commit |
| HEAD | `c6a55b5` |
| Git status | `?? pokedex-backend/audit/` (file báo cáo discovery trước đó) |
| Checksum file cần bảo vệ | `local-environment-report.md` = `0d9d78f10c4175906805d45694d677db33cef5d20b7c5f105856254bbad474f6` |

### Khôi phục

| Bước | Kết quả |
|---|---|
| `git ls-remote --heads origin audit/full-data-verification` | `8990cc66ce9099af945f4d36f9ba8963e7baacbf` — khớp commit kỳ vọng `8990cc6` |
| `git fetch origin audit/full-data-verification` | Thành công; `origin/...` và `FETCH_HEAD` đều `8990cc6` |
| `git worktree add --detach /tmp/opencode/full-data-verification-restored 8990cc6...` | Thành công; HEAD detached tại `8990cc6` |
| `git -C ... status --short --branch` | `## HEAD (no branch)`, sạch |
| Prune | **Không chạy**; metadata worktree cũ vẫn giữ nguyên |
| PR branches | Không checkout/merge/sửa. `audit/phase8-validation`=`d6ba4a4`, `integration/audit-into-local-main`=`6591e6e`, `devin/1792393790-security-and-cleanup`=`a331a57` (origin) |

`git worktree list` sau khi khôi phục:

```text
/home/tuan/Documents/pokedex                                     c6a55b5 [main]
/home/tuan/.local/share/opencode/worktree/71a2d8/audit-hardening eff707e [audit/elite-pokedex-hardening]
/tmp/opencode/data-audit                                         1e106ec [audit/data-integrity] prunable
/tmp/opencode/full-data-verification                             8990cc6 [audit/full-data-verification] prunable
/tmp/opencode/full-data-verification-restored                    8990cc6 (detached HEAD)
/tmp/opencode/integration                                        6591e6e [integration/audit-into-local-main] prunable
/tmp/opencode/phase8-validation                                  d6ba4a4 [audit/phase8-validation] prunable
```

Sau fetch/add, main vẫn `## main...origin/main [ahead 7]` với `?? pokedex-backend/audit/`; checksum `local-environment-report.md` **không đổi**. Không commit nào được tạo.

---

## 2. Full Data Audit artifact availability

Tất cả artifact trong worktree khôi phục đều đọc được (mtime là thời điểm checkout worktree):

| Artifact | Kích thước | Ghi chú |
|---|---:|---|
| `full-data/audit.json` | 3.130.794 bytes | 1.025 species, 1.351 forms, 38 games |
| `full-data/full-catalog.json` | 1.184.308 bytes | Catalog đầy đủ |
| `full-data/report.md` | 136.639 bytes | Markdown tổng hợp |
| `full-data/species-coverage.csv` | 321.899 bytes | 1.026 dòng (header + 1.025 species) |
| `full-data/game-coverage.csv` | 19.292 bytes | 39 dòng (header + 38 game) |
| `full-data/evidence.csv` | 25.526 bytes | 97 dòng |
| `full-data/manual-review.csv` | 11.327 bytes | 26 dòng |
| `full-data/unverified.csv` | 6.309 bytes | 16 dòng |
| `full-data/findings.csv` | 17.171 bytes | 39 dòng (header + 38 finding) |
| `full-data/fix-plan.json` | 14.767 bytes | Kế hoạch 8 bucket |
| `full-data/coverage.json` | 1.591 bytes | Scope tách reference/DB |

Parse trực tiếp từ `audit.json`/`coverage.json`:

- `counts`: species `1025`, pokemonForms `1351`, varieties `1351`, versions `38`, dexes `35`, generations `9`, speciesAudited `1025`.
- `findings`: `38`; `speciesCoverage`: `1025` hàng; `gameAudit`: `38` hàng.
- Scope: `abilitiesResolved=374`, `itemsResolved=2223`, `learnsetMoveSlots=599264`, `formsChecked=1351`, `gamesSupported/gamesAudited=38/38`.
- Scope DB: `connection=BLOCKED`, `rowLevelCoverage=BLOCKED`, `tablesWithCounts=0`, `checksExecuted=0`, `note="No AUDIT_DATABASE_URL: no row-level claim..."`.
- Baseline Phase 7 (`audit.json`, `findings.csv`, `fix-plan.json`, `report.md`) và Phase 8 (`phase8-offline`, `phase8-sample`, `phase8-full-smoke`) vẫn có trong worktree khôi phục; tài liệu `audit/docs/full-data-audit.md` và các doc Phase 8 cũng đọc được.

Kết luận: **Full Data Audit workspace recovered = YES**.

---

## 3. Existing database backup inventory

Phạm vi tìm kiếm (chỉ các vị trí liên quan PokeDex):

- `/home/tuan/Documents/pokedex` (repo hiện tại, bỏ qua `node_modules`, `.git`, `dist`, `public` khi tìm archive/backup).
- `/tmp/opencode/full-data-verification-restored`, `/home/tuan/.local/share/opencode/worktree/71a2d8/audit-hardening`.
- Các worktree PokeDex cũ `/tmp/opencode/data-audit`, `/tmp/opencode/integration`, `/tmp/opencode/phase8-validation` — **đã biến mất khỏi filesystem**.
- Không quét `/tmp/opencode/ffbe-*`, thư mục user hay dự án khác.

### File tìm thấy

| Đường dẫn | Loại | Kích thước | Timestamp | Đánh giá |
|---|---|---:|---|---|
| `pokedex-backend/prisma/sql/2026-11-23_add_user_role.sql` | SQL migration | 588 bytes | 2026-11-23 15:18 | **Không phải backup dữ liệu**; chỉ 1 lệnh `ALTER TABLE` |

### Không tìm thấy

- `.sql` khác, `.dump`, `.backup`, `.pgdump`, `.sql.gz`, `.dump.gz`.
- File/archive có tên chứa `backup`, `dump`, `restore`, `export` (ngoài chính worktree restored khớp từ "restored").
- File `.tar`, `.tar.gz`, `.tgz`, `.gz`, `.zip`, `.zst` trong repo/worktree được tìm.
- Thư mục `backups/`, `dumps/`, `pgdata/` thuộc PokeDex.
- Backup log/manifest/checksum của database.

### Docker volumes (chỉ tên/label, không đọc nội dung)

| Volume | Compose project | Đánh giá |
|---|---|---|
| `backend_postgres_data` | `backend` | Không phải PokeDex |
| `genshinhub-postgres-data` | (không có label project) | Không phải PokeDex |
| `vietlabel_pgdata` | `vietlabel` | Không phải PokeDex |

Không có volume nào tên chứa `pokedex`; container `pokedex-db` từ `docker-compose.yml` không tồn tại; container `backend-postgres-1` thuộc project `backend`, ở trạng thái `Created`.

**Kết luận inventory: KHÔNG có backup PostgreSQL nào của PokeDex.**

---

## 4. Backup validity status (metadata only)

| Đối tượng | Trạng thái validity | Lý do (chỉ metadata) |
|---|---|---|
| Database data backup | `N/A — KHÔNG TỒN TẠI` | Không có file dump/custom-format/archive/volume của PokeDex |
| `2026-11-23_add_user_role.sql` | `NOT_A_BACKUP` | 588 bytes, một lệnh `ALTER TABLE`; là migration schema, không chứa snapshot dữ liệu |
| `prisma/seeds/walkthroughs.json` | `NOT_A_BACKUP` | 795 bản ghi, 32 giá trị `gameVersion`; là nội dung biên tập để seed, không phải snapshot DB |
| Docker volume restored | `UNKNOWN` | Volume PokeDex không tồn tại; các volume hiện có thuộc dự án khác |

Không có checksum/manifest để xác nhận khả năng phục hồi; không mở file dump vì không có file nào.

---

## 5. Database schema and initialization readiness

### Schema

- `pokedex-backend/prisma/schema.prisma`: 15 models (`Pokemon`, `Type`, `Ability`, `Evolution`, `User`, `UserPokemon`, `Team`, `TeamSlot`, `Move`, `PokemonMove`, `PokemonVariety`, `Encounter`, `DexEntry`, `Item`, `Walkthrough`).
- Datasource: `provider = "postgresql"`, `url = env("DATABASE_URL")`. Không có `DIRECT_URL`.
- `docker-compose.yml`: định nghĩa service `db` (`postgres:15-alpine`, `pokedex-db`, publish `5432:5432`, volume `pokedex-pgdata`) nhưng **không định nghĩa service backend**; service này hiện không chạy.

### Seed scripts (metadata + cấu trúc, không nội dung)

| Script | Kích thước | Model được dùng | Nguồn | Thao tác nguy hiểm |
|---|---:|---|---|---|
| `seed.ts` | 31.390 bytes | `dexEntry`, `encounter`, `evolution`, `move`, `pokemon`, `pokemonMove`, `pokemonVariety`, `team`, `teamSlot`, `user` | PokeAPI | `deleteMany` trên `encounter`, `move`, `pokemonMove`, `pokemonVariety`; `upsert` trên `user`/`team`/`teamSlot` |
| `seed-abilities.ts` | 2.753 bytes | `ability` | PokeAPI | Không phát hiện `deleteMany` |
| `seed-items.ts` | 3.833 bytes | `item` | PokeAPI | `upsert` item |
| `seed-encounters.ts` | 3.219 bytes | `encounter`, `pokemon` | PokeAPI | `deleteMany` encounter |
| `seed-walkthrough.ts` | 1.890 bytes | `walkthrough` | `prisma/seeds/walkthroughs.json` | Không phát hiện `deleteMany` |
| `grant-admin.ts` | 1.264 bytes | `user` | Operator confirmation (`CONFIRM_ADMIN_GRANT`) | Cấp quyền admin; không phải seed dữ liệu PokéDex |

### Đánh giá readiness

- **Có schema**: đầy đủ 15 model để tạo DB mới.
- **Có seed data một phần**: PokeAPI có thể tái tạo master data/forms/moves/abilities/items/encounters/dex; `walkthroughs.json` có 795 bản ghi cho 32 game.
- **Không có backup dữ liệu thật**: không có snapshot của accounts, favorites (`UserPokemon`), teams/teamSlots hiện có; `seed.ts` lại có `upsert` trên `user`/`team`/`teamSlot` và `deleteMany` trên một số model → **không an toàn chạy trên DB có dữ liệu người dùng**.
- **Không có initialization script tự động chạy sẵn**: chỉ các script trên, cần operator chạy tay sau khi đã có DB và phê duyệt.
- Không script nào được thực thi trong discovery này.

---

## 6. Whether real database audit is possible

**Hiện tại: KHÔNG.**

Lý do:

1. Không có `AUDIT_DATABASE_URL` trong main worktree lẫn worktree audit restored; audit docs yêu cầu biến này và từ chối fallback sang `DATABASE_URL`.
2. Không có PostgreSQL service nào nghe cổng 5432; backend đang chạy với `DATABASE_URL` placeholder host `127.0.0.1:5432` nhưng không có DB thật phía sau.
3. Không có backup/volume PokeDex để restore sang staging disposable.
4. Không có kết nối DB thành công nào được quan sát; `coverage.json` ghi rõ `BLOCKED`.

Điều **có thể** và **đã có**: source/reference audit full (1.025 species, 1.351 forms, 38 games, 599.264 move slots, 374 ability, 2.223 item). Mọi finding row-level vẫn phải giữ nhãn `BLOCKED` / `RUNTIME_UNVERIFIED`.

---

## 7. Recommended next operation

1. **Không chạy DB ngay.** Giữ worktree `full-data-verification-restored` ở detached HEAD để inspect; không prune metadata cũ, không commit trên `main`, không đụng PR branches.
2. Xin một `AUDIT_DATABASE_URL` **read-only** tới staging hoặc restored backup disposable của DB `pokedex`. Nếu chưa tồn tại, operator phải tạo từ nguồn được phê duyệt và có full backup trước — không dùng Neon production, không dùng placeholder `127.0.0.1:5432` hiện tại.
3. Trước bất kỳ schema/seed/sync nào: review kỹ các `deleteMany`/`upsert` trong `seed.ts`, `seed-encounters.ts`; đảm bảo full backup và rollback target là DB mới/chưa có user thật.
4. Sau khi có `AUDIT_DATABASE_URL`, chạy audit DB read-only trong worktree restored với output **mới** (ví dụ `audit/reports/full-data-db`) để không ghi đè artifacts `full-data/` hiện có.
5. Nếu mục đích chỉ là development (không phải audit): khởi tạo riêng local Docker DB theo `docker-compose.yml` và cấu hình `.env` local — nhưng chỉ khi operator chủ động; không làm trong đợt này.

---

## Final answer

- Worktree audit đã khôi phục đúng `8990cc6`, detached HEAD, artifacts đầy đủ.
- **Không có database backup nào của PokeDex** trong phạm vi đã kiểm tra; chỉ có 1 file SQL migration 588 bytes và seed scripts/JSON.
- DB thật hiện **không thể audit** vì thiếu `AUDIT_DATABASE_URL`, thiếu service/backup, và DB coverage đang `BLOCKED`.
- Thao tác an toàn nhất: **cung cấp read-only staging/backup rồi chạy audit read-only**, không khởi tạo/ghi dữ liệu thật.
