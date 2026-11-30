# Elite PokéDex — Local Environment Discovery Report

- Ngày: 2026-11-26
- Skill sử dụng: `pokedex-quality-release`
- Phạm vi: discovery/read-only. **Không** kết nối DB, không SQL, không migrate/seed/sync, không đụng Neon/production, không commit/push/merge/deploy.
- Báo cáo này được ghi tại main worktree `/home/tuan/Documents/pokedex` theo lựa chọn của người dùng, vì worktree được yêu cầu `/tmp/opencode/full-data-verification` đã biến mất khỏi filesystem.
- Không ghi lại giá trị secret hay connection string đầy đủ. Với DB URL chỉ ghi scheme/host/port đã redact credential.

---

## 1. Git / worktree status

| Mục | Giá trị quan sát được |
|---|---|
| Actual session cwd | `/home/tuan/Documents/pokedex` |
| Branch hiện tại | `main`, ahead `origin/main` 7 commit |
| Working tree | Sạch (`git status --short` không có entry) |
| HEAD | `c6a55b5 docs: document secure env, admin bootstrap and deploy constraints` |
| Worktree được yêu cầu | `/tmp/opencode/full-data-verification` — **không tồn tại trên disk**; Git vẫn lưu metadata: branch `audit/full-data-verification`, commit `8990cc6`, trạng thái `prunable` |
| Worktree khác | `audit/elite-pokedex-hardening`, `audit/data-integrity`, `integration/audit-into-local-main`, `audit/phase8-validation` (một số `prunable`) |
| Thay đổi trong lần này | Chỉ tạo file báo cáo này; không commit/push |

Kết luận: mọi phát hiện bên dưới mô tả main worktree đang chạy, không phải branch audit đã biến mất.

---

## 2. Project architecture

Repo gồm **hai project npm độc lập**, không phải npm workspace.

| Project | Scripts chính | Ghi chú |
|---|---|---|
| `pokedex-backend/` | `dev = tsx watch src/index.ts`, `build = tsc`, `start = node dist/src/index.js`, `test`, `seed`, `seed:walkthrough`, `db:push`, `db:studio`, `postinstall = prisma generate` | Express 4 + Apollo Server 4 + Prisma 5 |
| `pokedex-frontend/` | `dev = vite`, `build = vite build`, `preview`, `lint = tsc --noEmit`, `test` | React 19 + Vite 6; không dùng Tailwind/MUI theo code thực tế |

Runtime path:

1. `pokedex-backend/src/index.ts` import `dotenv/config` ở dòng đầu.
2. `assertServerConfig()` trong `src/lib/security.ts` yêu cầu `JWT_SECRET` ≥ 32 ký tự và `DATABASE_URL` phải có mặt; **không có fallback secret**.
3. `src/db/prisma.ts` tạo `new PrismaClient()` **không truyền `datasources` override**.
4. `prisma/schema.prisma` khai báo `datasource db { provider = "postgresql"; url = env("DATABASE_URL") }`. Không có `DIRECT_URL`.
5. Prisma Client kết nối lazy: server có thể start và trả lời request không đụng DB.
6. `pokedex-frontend/src/lib/apiConfig.ts`: `VITE_GRAPHQL_API_URL` > fallback `http://localhost:3000/graphql` khi DEV > `/graphql` khi production. `VITE_API_BASE_URL` hoặc origin của GraphQL URL được dùng cho asset.
7. `vite.config.ts` proxy `/graphql`, `/api`, `/images` tới `http://localhost:3000`.

Docker Compose ở root định nghĩa **duy nhất service `db`**: image `postgres:15-alpine`, `container_name: pokedex-db`, publish `5432:5432`, volume `pokedex-pgdata`. Compose **không định nghĩa service backend**, nên backend không bao giờ dùng hostname nội bộ `db` theo cấu hình hiện tại.

---

## 3. Environment variable inventory (chỉ tên biến / trạng thái)

### File cấu hình tồn tại

| File | Loại | Biến | Trạng thái |
|---|---|---|---|
| `/.env.example` | example | `GEMINI_API_KEY`, `APP_URL` | placeholder; **không phải file được load** |
| `/pokedex-backend/.env.example` | example | `JWT_SECRET`, `DATABASE_URL`, `CORS_ORIGIN`, `PORT`, `NODE_ENV` | placeholder; host DB dạng `HOST:5432` |
| `/pokedex-frontend/.env.example` | example | `VITE_GRAPHQL_API_URL`, `VITE_API_BASE_URL` | placeholder |

### File env thật

- **Không có** `.env`, `.env.local`, `.env.development`, `.env.production` nào trong repo hoặc hai package.
- `.gitignore` có `.env*` và `!.env.example` → file env thật bị ignore, không nằm trong Git.

### Biến được code sử dụng

| Phía | Biến | Vị trí |
|---|---|---|
| Backend | `PORT`, `NODE_ENV` | `src/index.ts` |
| Backend | `JWT_SECRET`, `DATABASE_URL`, `CORS_ORIGIN` | `src/lib/security.ts` |
| Backend script | `CONFIRM_ADMIN_GRANT` | `scripts/grant-admin.ts` |
| Frontend | `VITE_GRAPHQL_API_URL`, `VITE_API_BASE_URL`, `DEV` | `src/lib/apiConfig.ts` |

### Biến được tìm kiếm nhưng không thấy

- `DIRECT_URL`: **không có** trong worktree này.
- `AUDIT_DATABASE_URL`: **không có** trong worktree này (không tìm thấy reference nào ngoài node_modules/dist).

---

## 4. Database configuration precedence

Thứ tự hiệu lực thực tế cho backend:

1. **Biến đã có trong process/shell** — `dotenv/config` mặc định **không ghi đè** key đã tồn tại. Đây là nguồn đang thắng trong lần chạy hiện tại.
2. **`.env` tại `process.cwd()` của backend** — hiện **không tồn tại** (`cwd = /home/tuan/Documents/pokedex/pokedex-backend`).
3. **`.env.example`** — chỉ là tài liệu, không bao giờ được `dotenv` load.
4. **Docker Compose environment** — chỉ áp dụng nếu chạy service trong container; compose này không có service backend nên không áp dụng cho process hiện tại.
5. **Prisma schema `env("DATABASE_URL")`** — đọc từ `process.env` sau các bước trên; không có override trong `new PrismaClient()`.

Frontend tách biệt: giá trị Vite được đọc lúc dev/build; `VITE_GRAPHQL_API_URL` có precedence cao hơn fallback localhost.

Mặc định local theo code/docs: backend `PORT=3000`, CORS cho phép `http://localhost:5173`, frontend fallback `http://localhost:3000/graphql`, compose publish `5432`. Do cổng 3000 đang bị app khác chiếm, backend hiện chạy ở **3001** và frontend được set `VITE_GRAPHQL_API_URL` tới 3001 trong phiên trước.

---

## 5. Effective configured database target

Phân biệt ba lớp (không giả định chúng giống nhau):

| Lớp | Kết quả | Classification |
|---|---|---|
| **Configured trong file repo** | Không có file env thật; chỉ placeholder trong `.env.example` và README (localhost hoặc Neon dạng placeholder) | `UNKNOWN` (không có giá trị hiệu lực) |
| **Configured trong process backend đang chạy** | `DATABASE_URL` = scheme `postgresql`, host `127.0.0.1`, port `5432`; credential/db name đã redact, không báo cáo | `LOCALHOST` |
| **Service DB đang chạy** | Không có listener nào trên cổng 5432; không có container `pokedex-db`; container `backend-postgres-1` thuộc compose project khác (`backend`) và ở trạng thái `Created` | `UNKNOWN` / không có service PokeDex |
| **DB thực sự được backend dùng** | Prisma lazy-connect; backend trả lời `/api/ping` và GraphQL `{__typename}` dù không có DB trên 5432 → **không có kết nối DB thành công nào được quan sát** | `UNKNOWN` / `NONE` |

Kết luận phân loại bắt buộc:

- **Effective configured target: `LOCALHOST`** (loopback `127.0.0.1:5432`), nhưng chỉ là giá trị placeholder trong process, không phải DB thật.
- **Intended local dev target: `LOCAL_DOCKER`** (`pokedex-db` từ `docker-compose.yml`), hiện **không chạy**.
- **Runtime DB actually used: `UNKNOWN`/không kết nối.**
- **`REMOTE_NEON`/`OTHER_REMOTE`: không cấu hình trong local runtime.**

---

## 6. Running infrastructure

### Process ứng dụng (đọc `/proc/<pid>/cmdline`, `/proc/<pid>/cwd` và chỉ tên biến môi trường; không đọc giá trị secret)

| Role | PID | CWD | Env quan sát được (đã redact) |
|---|---:|---|---|
| Backend | 46523 / 46540 | `/home/tuan/Documents/pokedex/pokedex-backend` | `DATABASE_URL` = `configured host=127.0.0.1 port=5432 scheme=postgresql`; `PORT` = set; `JWT_SECRET` = set |
| Frontend | 46714 | `/home/tuan/Documents/pokedex/pokedex-frontend` | `VITE_GRAPHQL_API_URL` = set |

Không có process backend/frontend nào khác thuộc các worktree audit.

### Listening ports

| Port | Owner | Đánh giá |
|---:|---|---|
| 3000 | Không hiển thị PID trong `ss` (thuộc container `vietlabel_app`) | **Không phải PokeDex**; giải thích lỗi `EADDRINUSE` khi backend dùng port mặc định |
| 3001 | `node` PID 46540 | Backend PokeDex hiện tại |
| 5173 | `node` PID 46714 | Frontend PokeDex, chỉ bind `[::1]` |
| 5432 | **Không có listener** | Không có PostgreSQL local nào accepting TCP trên port mặc định |

### Docker

| Container | Image | Trạng thái | Publish | Liên quan? |
|---|---|---|---|---|
| `vietlabel_app` | `vietlabel-app` | Up | `0.0.0.0:3000->3000/tcp` | Chiếm port 3000, không liên quan |
| `vietlabel_postgres` | `postgres:16-alpine` | Up (healthy) | `127.0.0.1:5433->5432/tcp` | Không liên quan |
| `genshinhub-postgres` | `postgres:15-alpine` | Up | `127.0.0.1:5434->5432/tcp` | Không liên quan |
| `backend-postgres-1` | `postgres:15-alpine` | `Created` | none | Compose project `backend`, **không phải PokeDex** |
| `pokedex-db` | — | **Không tồn tại** | — | Service được định nghĩa trong compose nhưng chưa được tạo/chạy |

`docker compose ps` trong repo này không trả service nào đang chạy (chỉ cảnh báo `version` obsolete).

---

## 7. Local vs remote classification

| Câu hỏi | Trả lời |
|---|---|
| Local development có mặc định localhost không? | Có: backend port 3000, CORS `localhost:5173`, frontend fallback `localhost:3000/graphql`, compose `5432:5432`. |
| Docker có dùng internal service hostname không? | Không. Compose chỉ có service `db`; không có service backend để dùng `db:5432`. |
| Neon có được cấu hình làm DB local không? | Không. Neon chỉ xuất hiện dưới dạng placeholder trong README (`pokedex-backend/README.md` options B, root README phần deploy) và root README dòng "Database: Neon.tech" cho production. |
| Có remote target nào trong env không? | Không quan sát thấy host remote nào; `AUDIT_DATABASE_URL` và `DIRECT_URL` vắng mặt. |
| Phân loại tổng | Configured = `LOCALHOST` (placeholder); intended dev = `LOCAL_DOCKER` (not running); runtime = `UNKNOWN`/no connection; Neon = docs-only. |

---

## 8. Runtime verification status

Đã chạy trong lần discovery này (read-only):

- `git status --short --branch`, `git worktree list`, `git log -1`.
- Liệt kê file `.env*` và parse **tên biến**; parse DB URL chỉ lấy scheme/host/port.
- `docker ps -a`, `docker compose ps`, `docker inspect` nhãn compose project (không inspect env).
- `ps` cho process Postgres, `ss -ltnp` cho các port liên quan.
- Đọc `/proc` của process app: cmdline, cwd, và **chỉ tên/env key được phép**; DB URL chỉ redact host/port.
- HTTP tới backend: `GET /api/ping` → `pong from Prisma backend!`; GraphQL `{__typename}` → `{"data":{"__typename":"Query"}}`. **Không truy vấn DB.**

Không chạy (theo restriction):

- Kết nối PostgreSQL, SQL, `prisma db push`, migrate, seed, sync, truncate/delete.
- Truy cập Neon/production.
- Sửa code, upgrade dependency, commit/push/merge/deploy.

Kết quả: backend **có thể start mà không có DB**; các endpoint không cần DB vẫn hoạt động. DB-backed query chưa được verify và sẽ thất bại nếu gọi, vì không có service trên `127.0.0.1:5432`.

---

## 9. Security risks

1. **Không có file `.env` thật trong repo** — điểm tích cực; `.gitignore` đã chặn `.env*`.
2. **DB URL trong process hiện tại là placeholder loopback**; không có service thật trên 5432. Nếu operator chạy seed/sync nhầm, lỗi sẽ xảy ra ngay thay vì ghi nhầm DB — nhưng vẫn không nên coi đây là DB hợp lệ.
3. **JWT_SECRET tồn tại trong process nhưng được tạo ngẫu nhiên theo phiên**; token cũ mất hiệu lực khi restart. Không ghi giá trị vào file/report.
4. **README có placeholder Neon và hướng dẫn production dùng Neon**; nguy cơ operator dán URL production vào `DATABASE_URL` rồi chạy audit/sync. Không có `AUDIT_DATABASE_URL` trong worktree này để tách biệt mục đích audit.
5. **Port ambiguity**: docs/proxy/Vite mặc định 3000, nhưng 3000 bị app lạ chiếm; frontend hiện chạy nhờ env override 3001. Ai đó khởi động lại không truyền env sẽ gặp `EADDRINUSE` hoặc trỏ sai backend.
6. **Root `.env.example` có key `GEMINI_API_KEY`**; nếu operator điền giá trị thật và vô tình commit thì bị ignore, nhưng vẫn cần cảnh giác khi chia sẻ file.
7. CORS mặc định chỉ `http://localhost:5173`; nếu đổi origin frontend cần set `CORS_ORIGIN`, tránh lỗi hoặc mở rộng sai.

---

## 10. Recommended next steps

Cho development bình thường (chỉ khi người dùng muốn):

1. Tạo `pokedex-backend/.env` từ example với credential local tự đặt; tạo `pokedex-frontend/.env` nếu không dùng cổng 3000 mặc định. Không commit.
2. Nếu muốn DB local theo compose: `docker compose up -d db` (service `pokedex-db`, DB `pokedex`). Đây là **hành động khởi tạo hạ tầng**, không làm trong discovery này.
3. Giải quyết xung đột port 3000 hoặc tiếp tục dùng 3001 + `VITE_GRAPHQL_API_URL` tương ứng.

Cho audit dữ liệu (an toàn nhất):

1. **Không dùng** `DATABASE_URL` hiện tại (placeholder, không có DB) và **không dùng** Neon production.
2. Cung cấp `AUDIT_DATABASE_URL` read-only trỏ tới staging hoặc restored backup **disposable** của DB `pokedex` (LOCAL_DOCKER sau khi khởi tạo, hoặc bản dump phục hồi riêng).
3. Chỉ sau đó mới chạy audit chế độ DB read-only; mọi finding row-level trước đó vẫn phải giữ nhãn `BLOCKED`/`RUNTIME_UNVERIFIED`.
4. Giữ nguyên các PR hiện có; không merge/migrate/seed/sync/deploy trong đợt này.

---

## Final answers

1. **Local PokéDex hiện dùng DB nào?** Không có DB nào được dùng thực tế. Process backend đang **configured** tới `127.0.0.1:5432` (placeholder, credential redacted), nhưng không có service nào nghe cổng đó. DB local dự định là `pokedex-db` từ Docker Compose, hiện **không chạy**.
2. **PostgreSQL có chạy local không?** **Không có service nào trên cổng 5432.** Có vài container Postgres của dự án khác trên 5433/5434, và một container `postgres:15-alpine` ở trạng thái `Created` thuộc compose project khác — đều không phải PokeDex.
3. **DB được cấu hình là local hay remote?** Configured target: **`LOCALHOST`**. Intended dev target: **`LOCAL_DOCKER`** (chưa chạy). Runtime target thực tế: **`UNKNOWN`/không kết nối**. Không có remote target nào được cấu hình.
4. **Có dính Neon không?** **Không** trong runtime/config local. Neon chỉ là placeholder/tài liệu hướng dẫn deploy production.
5. **Nên audit DB nào tiếp theo?** Một `AUDIT_DATABASE_URL` **read-only** tới staging hoặc restored backup disposable của DB `pokedex` (LOCAL_DOCKER sau khi khởi tạo). Không audit placeholder hiện tại và không đụng Neon production.
6. **Thao tác an toàn nhất tiếp theo?** **Không thao tác DB.** Chỉ cung cấp biến môi trường read-only tách biệt rồi chạy audit read-only; hoặc nếu mục đích là dev, khởi tạo riêng `docker compose up -d db` và cấu hình `.env` local, không migrate/seed/sync tự động.
