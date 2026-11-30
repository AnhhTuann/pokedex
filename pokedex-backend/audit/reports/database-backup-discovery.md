# Elite PokéDex — Database Backup Discovery & Worktree Recovery

- Ngày kiểm tra: 2026-11-26.
- Phạm vi: inspection-only/read-only.
- Không thực hiện: khởi động PostgreSQL, `docker compose up/down`, connect DB, SQL, Neon, tạo/xóa/restore DB, migrate, `db push`, seed, sync, deploy, merge, reset, clean, stash, prune, commit/push.
- Không đọc nội dung database; không mount volume lạ; không in password, JWT secret, token hay connection string đầy đủ.
- File tạo mới duy nhất: báo cáo này. Các báo cáo untracked hiện có được giữ nguyên.

## 1. Executive summary

- Full Data Audit **đã có sẵn** tại `/tmp/opencode/full-data-verification-restored`, worktree detached, HEAD `8990cc66ce9099af945f4d36f9ba8963e7baacbf`, sạch, khớp remote tip. Không tạo worktree mới do đường dẫn đích đã tồn tại và đã được đăng ký.
- **Không tìm thấy backup PostgreSQL gốc của PokéDex** trong repository, thư mục backup/Downloads/Documents liên quan, `/var/backups`, `/var/lib/postgresql`, hay Git history. Không có file `.sql.gz`, `.dump`, `.backup`, `.pgdump` hoặc tệp có magic header `PGDMP`.
- **Không có container `pokedex-db` và không có volume `pokedex-pgdata`.** Các volume Postgres hiện có thuộc GenshinHub, Vietlabel hoặc các container restore/test khác; không có bằng chứng là dữ liệu PokéDex.
- Có `schema.prisma` (15 model), 1 file SQL schema migration, script seed và `walkthroughs.json` (795 bản ghi/32 game version). Đây là nền tảng để **dựng DB mới**, không phải snapshot dữ liệu gốc.
- Không có `.env` thật, không có `AUDIT_DATABASE_URL`; shell kiểm tra không có biến DB/auth liên quan. Neon chỉ xuất hiện trong documentation như tùy chọn production, không phải cấu hình runtime hiện tại.
- Phân loại cuối: **SCHEMA_AND_SEED_ONLY**. Điều này **không** có nghĩa là khôi phục được record có user/curation gốc.

## 2. Git and worktree status

- Repository: `/home/tuan/Documents/pokedex`.
- Branch hiện tại: `main`, HEAD `c6a55b5ca0f5af3af042de6e12af42caa18205e4`.
- Trạng thái: `## main...origin/main [ahead 7]`; `?? pokedex-backend/`. Không reset/clean/stash/switch/commit/push.
- Worktree đã đăng ký:
  - `/home/tuan/Documents/pokedex` — branch `main`.
  - `/home/tuan/.local/share/opencode/worktree/71a2d8/audit-hardening` — `audit/elite-pokedex-hardening`.
  - `/tmp/opencode/data-audit` — `audit/data-integrity`, gitdir prunable (không prune).
  - `/tmp/opencode/full-data-verification` — `audit/full-data-verification`, gitdir prunable (không prune).
  - `/tmp/opencode/full-data-verification-restored` — detached tại `8990cc6`.
  - `/tmp/opencode/integration` — `integration/audit-into-local-main`, gitdir prunable (không prune).
  - `/tmp/opencode/phase8-validation` — `audit/phase8-validation`, gitdir prunable (không prune).
- Các audit report untracked được giữ: `pokedex-backend/audit/reports/database-backup-discovery-report.md`, `pokedex-backend/audit/reports/local-environment-report.md`.
- Lệnh `git fetch origin audit/full-data-verification` đã chạy; remote tip xác nhận `8990cc6`; không merge vào `main`.

## 3. Full Data Audit recovery status

- `git ls-remote origin refs/heads/audit/full-data-verification` → `8990cc66ce9099af945f4d36f9ba8963e7baacbf`.
- `git cat-file -t 8990cc66...` → `commit`.
- Lịch sử liên quan: `8990cc6` ← `d6ba4a4` ← `4799fc1` ← `b5a1f79` ← `1e106ec` ← `d042fb5`.
- Worktree đích `/tmp/opencode/full-data-verification-restored` **đã tồn tại từ trước** với HEAD detached đúng `8990cc6`, `git status --porcelain` trống. Do quy tắc không ghi đè worktree hiện có, không tạo worktree mới và không xóa metadata.
- `pokedex-backend/audit/reports/full-data/`: đầy đủ 11 artifact dự kiến, không thiếu file:
  - `audit.json` (3,130,794 bytes)
  - `coverage.json` (1,591 bytes)
  - `findings.csv` (17,171 bytes)
  - `species-coverage.csv` (321,899 bytes)
  - `game-coverage.csv` (19,292 bytes)
  - `evidence.csv` (25,526 bytes)
  - `manual-review.csv` (11,327 bytes)
  - `unverified.csv` (6,309 bytes)
  - `fix-plan.json` (14,767 bytes)
  - `full-catalog.json` (1,184,308 bytes)
  - `report.md` (136,639 bytes)
- `pokedex-backend/audit/src/`: có `checkpoint.ts`, `cli.ts`, `dbAudit.ts`, `pokeApiClient.ts`, `referenceAudit.ts`, `report.ts`, `schemaAudit.ts`, `sourceAudit.ts`, `types.ts`.
- `pokedex-backend/audit/tests/audit.test.ts`: có.
- `pokedex-backend/audit/docs/full-data-audit.md`: có (8,617 bytes).
- Không sửa source/file artifact trong worktree restored.

## 4. Backup inventory

Phạm vi tìm kiếm: repository hiện tại và worktree PokeDex, `/tmp/opencode`, `/home/tuan/Backups`, `/home/tuan/Downloads`, `/var/backups`, `/var/lib/postgresql`, Git history. Bỏ qua `.git`, `node_modules`; không quét thư mục cá nhân không liên quan.

| Filename | Đường dẫn chính xác | Kích thước | Sửa đổi lần cuối | Format | Thuộc PokéDex? | Đánh giá backup hoàn chỉnh? |
|---|---|---:|---|---|---|---|
| `2026-11-23_add_user_role.sql` | `/home/tuan/Documents/pokedex/pokedex-backend/prisma/sql/2026-11-23_add_user_role.sql` | 588 bytes | 2026-11-23 15:18:20 +07 | ASCII text | Có | **Không**. Chỉ `CREATE TYPE "UserRole"` và `ALTER TABLE "User" ADD COLUMN "role"`; schema migration, không có snapshot dữ liệu. |
| `2026-11-23_add_user_role.sql` (bản restored) | `/tmp/opencode/full-data-verification-restored/pokedex-backend/prisma/sql/2026-11-23_add_user_role.sql` | 588 bytes | 2026-11-26 10:42:45 +07 | ASCII text | Có, bản copy worktree | **Không**. Nội dung migration tương tự, không phải backup. |
| `walkthroughs.json` | `/home/tuan/Documents/pokedex/pokedex-backend/prisma/seeds/walkthroughs.json` | 5,502,012 bytes | 2026-11-23 14:57:32 +07 | JSON text | Có | **Không**. Là seed content: 795 entries, 32 giá trị `gameVersion`; không phải dump DB. |
| `database-backup-discovery-report.md` | `/home/tuan/Documents/pokedex/pokedex-backend/audit/reports/database-backup-discovery-report.md` | 12,353 bytes | 2026-11-26 10:44:22 +07 | UTF-8 Markdown | Có | **Không**. Chỉ trùng từ khóa “backup” trong tên file; là báo cáo audit cũ, đã giữ nguyên. |

Kết quả tìm kiếm âm:

- Không có `.sql` khác, `.sql.gz`, `.dump`, `.backup`, `.pgdump`, `*.dump.gz` trong phạm vi trên.
- Không có tệp nào có header `PGDMP` (PostgreSQL custom-format dump) trong repository, `/home/tuan/Backups` hoặc `/home/tuan/Downloads`.
- `/home/tuan/Backups`, `/home/tuan/Downloads`, `/var/backups`, `/var/lib/postgresql`: không có candidate backup PokéDex.
- Git history (`git log --all --name-only`) chỉ thấy file SQL migration nêu trên.
- Không có manifest/checksum/snapshot dữ liệu kèm theo; không có cơ sở để xác nhận backup hợp lệ.

## 5. Docker volume inventory

`docker-compose.yml` định nghĩa duy nhất service `db`: image `postgres:15-alpine`, `container_name: pokedex-db`, publish `5432:5432`, DB `pokedex`, volume `pokedex-pgdata:/var/lib/postgresql/data`. Credential được định nghĩa literal trong compose (đã redact, không trình bày ở đây). Compose có cảnh báo `version` obsolete; không ảnh hưởng kết luận.

- `docker ps -a`: **không có container `pokedex-db`**.
- `docker container inspect pokedex-db`: `No such container`.
- `docker volume inspect pokedex-pgdata`: `no such volume`.
- `docker compose ps -a`: không có service đang chạy cho project này.

| Volume | Nhãn/project | Container liên quan | Trạng thái/tạo | Kích thước | Liên quan PokéDex? |
|---|---|---|---|---:|---|
| `backend_postgres_data` | `com.docker.compose.project=backend`, cấu hình tại `/home/tuan/Documents/GenshinHub/backend/docker-compose.yml` | `backend-postgres-1` | `Created`, 2026-11-19 16:57:45 +07 | 0B | Không; project khác, chưa từng start. |
| `genshinhub-postgres-data` | Không có nhãn compose | `genshinhub-postgres` | Running, tạo 2026-11-17 13:01:28 +07 | 655.7MB | Không; tên/container GenshinHub. |
| `vietlabel_pgdata` | `com.docker.compose.project=vietlabel` | `vietlabel_postgres` | Running, tạo 2026-10-26 21:03:38 +07 | 66.18MB | Không; project khác. |
| `vietlabel_uploads` | `com.docker.compose.project=vietlabel`, volume `uploads` | `vietlabel_app` | Running | 0B | Không; upload storage, không phải Postgres. |
| `1ee47bf2...` | anonymous | `gh-main-restore-20261123` (`postgres:16`) | Exited, tạo 2026-11-23 12:25:27 +07 | 49.7MB | Không có bằng chứng PokéDex; tên gợi ý restore GenshinHub. |
| `abd0deef...` | anonymous | `genshinhub-auth-restore-20261123` (`postgres:16`) | Exited, tạo 2026-11-23 11:26:34 +07 | 49.7MB | Không; tên GenshinHub auth restore. |
| `a0fe9ddc...` | anonymous | `genshinhub-codex-sync-test` | Exited, tạo 2026-11-19 11:02:33 +07 | 85.92MB | Không; test GenshinHub. |
| `682ce8c5...` | anonymous | `belleza-pg` | Exited, tạo 2026-11-16 19:04:54 +07 | 48.58MB | Không; project khác. |
| `e57e2bbd...` | anonymous | `portfolio-pg` | Exited, tạo 2026-11-16 15:31:27 +07 | không hiển thị trong `docker system df` | Không; project khác. |
| `0f1a5c06...`, `4a51fda4...`, `04f8f9a5...`, `79b77abd...`, `679985e8...` | anonymous, không có container mapping hiện tại | không xác định | tạo 2026-11-21 | 45.42–55.23MB mỗi volume | **Không xác định**; không có nhãn PokeDex, không mount, không đọc nội dung. |

Không volume nào có tên `pokedex*`, nhãn PokeDex, hoặc mapping tới `pokedex-db`. Các volume anonymous có kích thước và mount destination Postgres nhưng chỉ có thể kết luận “có storage Postgres của dự án khác/nguồn gốc chưa xác định”, không thể kết luận là dữ liệu PokéDex.

## 6. PostgreSQL storage recovery assessment

- Intended local target: Docker service `pokedex-db` với persistent volume `pokedex-pgdata`.
- Thực tế: container và volume này đều **không tồn tại** → không có evidence từng initialize theo compose này, hoặc đã bị xóa trước đó; không có metadata để phân biệt hai khả năng.
- Không có data directory local PostgreSQL được xác nhận thuộc PokéDex; `/var/lib/postgresql` không có candidate file trong phạm vi kiểm tra.
- Có thể có dữ liệu Postgres hồi phục được cho dự án khác trong volume hiện hữu, nhưng điều đó nằm ngoài phạm vi và không được mount/kiểm tra.
- Kết luận: **không có recoverable PokeDex PostgreSQL storage**.

## 7. Prisma schema and migration readiness

- `pokedex-backend/prisma/schema.prisma`: datasource `postgresql`, URL từ `env("DATABASE_URL")`; generator `prisma-client-js`; 15 model: `Pokemon`, `Type`, `Ability`, `Evolution`, `User`, `UserPokemon`, `Team`, `TeamSlot`, `Move`, `PokemonMove`, `PokemonVariety`, `Encounter`, `DexEntry`, `Item`, `Walkthrough`.
- Không có thư mục `pokedex-backend/prisma/migrations`.
- Chỉ có 1 file SQL migration: `2026-11-23_add_user_role.sql` (`CREATE TYPE` + `ALTER TABLE`), không phải baseline migration đầy đủ.
- README hướng dẫn `npm run db:push` cho DB mới và áp dụng file SQL cho DB đã có dữ liệu; đây là hướng dẫn, không phải lệnh đã chạy trong đợt này.
- Schema sẵn sàng để tạo DB mới sau quyết định của operator, nhưng **không có lịch sử migration đầy đủ** để tái dựng chính xác trạng thái production cũ.

## 8. Existing seed-data assessment

- `scripts/seed.ts`: hằng số `POKEMON_COUNT = 1025`, nguồn PokeAPI; chứa các thao tác `deleteMany` và `upsert` trên nhiều model, bao gồm `user`, `team`, `teamSlot`; không an toàn chạy trên DB có dữ liệu thật.
- `scripts/seed-abilities.ts`, `seed-items.ts`, `seed-encounters.ts`: bổ sung ability/item/encounter từ PokeAPI; `seed-encounters.ts` có `deleteMany()` trên `encounter`.
- `scripts/seed-walkthrough.ts` đọc `prisma/seeds/walkthroughs.json`: 795 bản ghi, 32 game version; dùng `create()` sau kiểm tra trùng.
- `scripts/grant-admin.ts`: dùng cho operator grant role với xác nhận riêng; không phải seed dữ liệu PokéDex.
- Seed có thể tạo **master data mới** từ PokeAPI và nội dung walkthrough có trong repo. Không thể khôi phục:
  - user accounts/password hash/session thực tế,
  - favorites (`UserPokemon`), teams/teamSlots thực tế,
  - CMS edits đã thực hiện trực tiếp trên DB nhưng không commit vào JSON,
  - ID/autoincrement và lịch sử thay đổi của DB gốc,
  - các corrective record thủ công không có trong PokeAPI/file seed.
- Do đó seed là nguồn để **build lại từ đầu**, không phải restore dữ liệu gốc.

## 9. Environment configuration

- `.env` thật: **không tồn tại** ở root, backend, frontend hoặc worktree restored. Chỉ có `.env.example`.
- Tên biến trong `.env.example`:
  - root: `GEMINI_API_KEY`, `APP_URL`.
  - backend: `JWT_SECRET`, `DATABASE_URL`, `CORS_ORIGIN`, `PORT`, `NODE_ENV`.
  - frontend: `VITE_GRAPHQL_API_URL`, `VITE_API_BASE_URL`.
- Shell inspection: không có tên biến `DATABASE_URL`, `AUDIT_DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `PORT`, `NODE_ENV`, `VITE_*`, `GEMINI_API_KEY`, `APP_URL` được export.
- `AUDIT_DATABASE_URL`: **không configured**; chỉ xuất hiện trong audit docs/reports như yêu cầu cho DB audit read-only. Không fallback sang `DATABASE_URL`.
- `DATABASE_URL target classification`: **no active effective value**. Documentation/example mô tả target local/placeholder; README có ví dụ Neon.tech cho production nhưng không có connection string thật nào được cấu hình và không có kết nối tới Neon.
- Docker DB configuration: service `db`, image `postgres:15-alpine`, port `5432:5432`, DB `pokedex`, volume `pokedex-pgdata`; credential literal trong compose đã được redact. Container/volume hiện không tồn tại.
- Production URLs: chỉ dạng documentation trong `README.md` và `pokedex-backend/README.md`; không phải runtime config hiện tại.

## 10. Database recovery feasibility

| Mục | Kết luận | Bằng chứng |
|---|---|---|
| A. Existing database backup available | **Không** | Không có dump/archive/PGDMP; file SQL duy nhất là migration schema. |
| B. Existing PostgreSQL storage available | **Không cho PokéDex** | `pokedex-db`/`pokedex-pgdata` absent; volume khác thuộc dự án khác. |
| C. Only schema and migration files available | **Gần đúng nhưng chưa đủ gọi là migration history** | Có `schema.prisma` + 1 SQL file; không có `prisma/migrations`. |
| D. Seed data capable of reconstructing a database | **Có thể dựng DB mới, không phải DB gốc** | PokeAPI seed scripts + 795 walkthrough records. |
| E. No recoverable database data source | **Đúng với dữ liệu gốc/curated/user** | Không snapshot user, favorites, teams, CMS edits hoặc DB IDs. |

Không thể khôi phục original curated records từ các nguồn hiện có trong máy/repository. Không có cơ sở để khôi phục DB cũ; nếu cần local development thì phải build DB mới từ schema/seed sau khi operator đồng ý.

## 11. Risks and unresolved questions

- Worktree prunable (`/tmp/opencode/data-audit`, `/tmp/opencode/full-data-verification`, `/tmp/opencode/integration`, `/tmp/opencode/phase8-validation`) phải giữ nguyên; không `git worktree prune`.
- `/tmp/opencode/full-data-verification` (không phải `-restored`) là worktree prunable khác; không nhầm khi thao tác sau này.
- `docker-compose.yml` chứa credential literal; nên chuyển sang env/secret khi tạo DB local thật. Không commit giá trị thật.
- Năm volume anonymous không có container mapping hiện tại: nguồn gốc chưa xác định; không mount để “thử” vì có thể là dữ liệu dự án khác.
- Seed scripts có `deleteMany`; chạy nhầm sẽ phá dữ liệu. `seed.ts` còn upsert user/team demo → không chạy trên DB có user thật.
- `AUDIT_DATABASE_URL` thiếu nên DB coverage trong Full Data Audit vẫn `BLOCKED`; artifact `full-data/` chỉ phản ánh nguồn/schema/PokeAPI, không phải row-level DB audit.
- README có hướng dẫn Neon production; nguy cơ dán URL production vào local env. Không dùng Neon trong task này.
- Không có Prisma migration baseline/lịch sử → khó tái tạo schema version cũ chính xác.
- Câu hỏi chưa trả lời: liệu DB gốc từng tồn tại ở máy khác/backup ngoài phạm vi hay không; chỉ có operator mới có thể cung cấp thông tin này.

## 12. Recommended next steps

1. Giữ nguyên trạng thái Git/worktree/audit reports hiện tại; không prune, reset, clean hay merge.
2. Nếu mục tiêu là **audit dữ liệu gốc**: operator cung cấp một bản backup được phê duyệt, phục hồi sang DB disposable riêng, rồi cấp `AUDIT_DATABASE_URL` read-only; chạy audit vào output mới (ví dụ `full-data-db`) để không ghi đè artifact cũ.
3. Nếu mục tiêu là **development/local**: sau khi operator đồng ý, tạo DB local mới theo compose (và chuyển credential sang env), xác nhận DB trống, sau đó mới áp dụng schema/seed có kiểm soát. Đây không phải khôi phục dữ liệu gốc.
4. Trước khi seed bất kỳ DB nào: review `deleteMany`/`upsert`, thêm baseline migration nếu cần, chuẩn bị backup/rollback cho mọi DB có dữ liệu.
5. Không tìm/restore thêm volume lạ; nếu muốn điều tra volume anonymous, cần xác nhận chủ sở hữu dự án và snapshot riêng trước khi mount read-only.

### Verification commands and results (đã chạy)

- `git status --short --branch`, `git worktree list --porcelain`, `git log --oneline --decorate`: xác nhận `main ahead 7`, untracked audit, worktree metadata unchanged.
- `git fetch origin audit/full-data-verification`, `git ls-remote`, `git rev-parse`, `git cat-file -t`, `git log FETCH_HEAD`: remote tip và object `8990cc6` hợp lệ.
- `git status --porcelain` trong restored worktree: sạch.
- `find .../audit -type f`, `stat`-style `-printf`: đầy đủ artifact và metadata kích thước/thời gian.
- `find` trên repo/worktrees/Backups/Downloads/`var` với pattern backup/export; header `PGDMP`: không có backup thật.
- `docker ps -a`, `docker volume ls`, `docker volume inspect`, `docker inspect --format`, `docker compose ps -a`, `docker system df -v`: không có `pokedex-db`/`pokedex-pgdata`; các volume khác thuộc dự án khác/không xác định. Không container/volume nào bị start/stop/mount/xóa.
- `grep`/`find` env files và tên biến: không có `.env` thật, không có `AUDIT_DATABASE_URL`, không lộ secret.
- `jq 'length'`, `jq '[.[].gameVersion] | unique | length'`: `795`, `32`.

## Final classification

**SCHEMA_AND_SEED_ONLY**

Evidence: có schema Prisma đầy đủ, một SQL schema migration và seed scripts/JSON để dựng hệ thống mới; nhưng không có backup file, không có PGDMP/archive, không có volume/container PokeDex, không có `AUDIT_DATABASE_URL`, và không có snapshot nào chứa user/favorites/teams/CMS edits hay curated DB records gốc. Do đó có thể build DB local mới, nhưng **không thể khôi phục dữ liệu gốc PokéDex** từ nguồn hiện có.
