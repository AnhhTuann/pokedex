# Danh sách kiểm tra phát hành

- [x] Local Node 22.23.5 chạy cài phụ thuộc, lint frontend, test và build hai gói, Prisma generate và test HTTP trên PostgreSQL cô lập.
- [ ] Chạy các job tương ứng trên GitHub Actions.
- [x] Audit đầy đủ và production của hai gói báo 0 ở local. [Chi tiết](SECURITY.md)
- [ ] Audit gate đạt trên GitHub Actions.
- [ ] Kiểm TLS, CORS, đường dẫn proxy, trusted hops và rate limit ở staging. Kiểm asset thực, deep link SPA và liveness.
- [ ] Kiểm danh mục, bản game, JWT hết hạn, dữ liệu riêng của hai tài khoản, và ranh giới quyền CMS trên staging.
- [x] Diễn tập khôi phục local với PostgreSQL tạm, một WebP mẫu và artifact frontend/backend.
- [ ] Diễn tập backup toàn bộ asset và rollback ở staging. Ghi revision rollback và người duyệt.
- [ ] Đo LCP, CLS, INP và độ trễ GraphQL với cache, mạng và dữ liệu đại diện cho người dùng.

## Regression RC trên production build cục bộ

Chromium kiểm refresh trực tiếp 15 route trên desktop ở hai theme, và 5 route đại diện ở 320px và 768px. Đăng ký, tách yêu thích hai tài khoản, CMS, bản nháp đội, đội tài khoản, tracker, WebP và chọn game hoạt động với GraphQL thật. Thử ngắt GraphQL trên trình duyệt rồi bật lại và reload, cùng JWT hết hạn và đăng nhập lại. Tiến trình mới đạt readiness trong khoảng 1 giây trên lab, đo bằng đồng hồ độ phân giải một giây.

## Đồng bộ đội tùy chọn

Team Builder giữ bản nháp trong trình duyệt. `myTeam` đọc đội của tài khoản và `saveTeam` lưu danh sách Pokémon theo thứ tự tối đa sáu vị trí. API hiện tại chỉ lưu roster. Các cấu hình chiêu, vật phẩm, nature và khả năng nằm trong bản nháp.

Thiết kế đề xuất bắt đầu bằng thao tác **Xem đội tài khoản** để so với bản nháp, giữ nguyên hai bản cho tới khi người dùng xác nhận **Nạp đội** hoặc **Lưu lên tài khoản**. Cho phép xuất JSON dự phòng và nhập JSON vào bản nháp trước khi lưu. Trước khi cho phép ghi từ UI, bổ sung điều kiện phiên bản phía máy chủ để phát hiện cập nhật từ tab hoặc thiết bị khác. Khi có xung đột, hiển thị hai phiên bản và cho người dùng chọn. Đợt hiện tại giữ UI và các khóa localStorage hiện có.

## Số đo đợt hardening

Chromium desktop 1440×900, production build qua proxy loopback và PostgreSQL mẫu cô lập. Ba lần tải tài liệu dùng chung cache trình duyệt, không throttle mạng. Font ngoài được chặn trong phép đo để giảm sai lệch do mạng.

- LCP 384–416 ms. CLS 0,0096. Tương tác mẫu đổi theme và tìm kiếm có độ trễ quan sát tối đa 32 ms qua Event Timing. Đây là số đo lab, chưa phải INP thực địa.
- JS entry 485,40 kB trước gzip, 150,20 kB gzip. CMS 488,10 kB trước gzip, 154,64 kB gzip, tải theo route. WebP được giải mã thành công trong Chromium.
- 20 request GraphQL đã làm nóng qua proxy, danh mục Kanto cho bản Red trên dữ liệu mẫu. Median 9,64 ms, p95 10,87 ms.
- PostgreSQL `EXPLAIN ANALYZE` trên mẫu dùng index của `DexEntry.regionName` và khóa chính `TeamSlot`. Hai truy vấn mẫu thực thi lần lượt 0,111 ms và 0,115 ms. Số đo không dự báo tải production. Danh mục Pokémon vẫn đọc các hàng khớp để giữ thứ tự và cách đếm species hiện tại trước khi phân trang. Cần đo với dữ liệu đại diện trước khi thay đổi cách phân trang hoặc thêm index.

## Bàn giao v2.0.0-rc.1

Branch nguồn local là `feature/backend-security` tại `502a0d3`, có 9 commit so với `origin/main` tại `a060077` khi rà soát. Hai tên branch `feature/backend-security` và `release/v2.0.0-rc.1` chưa thấy trên remote. Review PR sẽ bao gồm các commit đã có lẫn các tệp RC dưới đây.

**Trước khi push** xác nhận trong dashboard rằng Vercel Production Branch vẫn là branch đã duyệt và chặn Preview tự động cho `release/v2.0.0-rc.1` trong mọi project production kết nối repo. `vercel.json` hiện chỉ cấu hình SPA fallback. Vercel có thể tạo Preview khi push branch hoặc mở PR. Kiểm tra branch liên kết và Auto-Deploy của từng service Render, gồm staging, rồi đặt Off cho luồng duyệt tay. Nếu chưa xác nhận hai dashboard, hoãn push. GitHub có bản ghi deployment Preview và Production trước đây. Các bản ghi đó chưa xác nhận cấu hình hiện tại. [Vercel Git deployments](https://vercel.com/docs/git) · [Vercel Git configuration](https://vercel.com/docs/project-configuration/git-configuration) · [Render Auto-Deploy](https://render.com/docs/deploys)

### Tệp và commit đề xuất

| Commit | Tệp stage |
| --- | --- |
| `fix(deps): patch Apollo GraphQL Tools for Node 22` | `pokedex-backend/package.json`, `pokedex-backend/package-lock.json`, `.github/workflows/verify.yml` |
| `fix(backend): expose PostgreSQL readiness probe` | `pokedex-backend/src/index.ts`, `pokedex-backend/tests/http.integration.ts` |
| `docs(release): prepare Pokédex v2.0.0-rc.1 handoff` | `AGENTS.md`, `README.md`, `CHANGELOG.md`, `docs/DEPLOYMENT.md`, `docs/RELEASE_CHECKLIST.md`, `docs/RELEASE_NOTES.md`, `docs/SECURITY.md` |

### Lệnh thủ công

Chạy từ thư mục gốc sau khi xác nhận cổng auto-deploy và xem lại trạng thái branch. Nếu `origin/main` đã tiến lên hoặc branch RC đã tồn tại, dừng để đối chiếu.

```sh
git status --short --branch
git fetch origin main
git rev-list --left-right --count origin/main...HEAD
git diff --check
git diff --cached --check
git switch -c release/v2.0.0-rc.1

git add -- pokedex-backend/package.json pokedex-backend/package-lock.json .github/workflows/verify.yml
git diff --cached --name-status
git commit -m "fix(deps): patch Apollo GraphQL Tools for Node 22"

git add -- pokedex-backend/src/index.ts pokedex-backend/tests/http.integration.ts
git diff --cached --name-status
git commit -m "fix(backend): expose PostgreSQL readiness probe"

git add -- AGENTS.md README.md CHANGELOG.md docs/DEPLOYMENT.md docs/RELEASE_CHECKLIST.md docs/RELEASE_NOTES.md docs/SECURITY.md
git diff --cached --name-status
git commit -m "docs(release): prepare Pokédex v2.0.0-rc.1 handoff"

git status --short --branch
git diff --name-status origin/main...HEAD
git diff --check origin/main...HEAD
git push --set-upstream origin release/v2.0.0-rc.1
```

Push branch RC không khớp trigger `push: main`; mở draft PR để kích hoạt `pull_request`. `workflow_dispatch` chưa dùng làm đường chính vì workflow chưa có trên `origin/main` lúc rà soát.

```sh
gh auth status --hostname github.com
RC_PR="$(gh pr create --repo AnhhTuann/pokedex --base main --head release/v2.0.0-rc.1 --draft --title 'release: Pokédex v2.0.0-rc.1' --body-file docs/RELEASE_NOTES.md)"
gh pr checks "$RC_PR" --repo AnhhTuann/pokedex --watch --fail-fast
gh run list --repo AnhhTuann/pokedex --branch release/v2.0.0-rc.1 --event pull_request --limit 10
```

Nếu checks chưa xuất hiện, đợi lịch chạy rồi gọi lại `gh pr checks`. Đối chiếu run **Verify Pokédex** của PR và revision hiện tại. Yêu cầu frontend, backend và cả hai job ma trận audit đều xanh. Dùng `gh run view RUN_ID --repo AnhhTuann/pokedex --log-failed` nếu có lỗi. Giữ PR ở trạng thái draft trong khi xác minh staging. [GitHub CLI PR checks](https://cli.github.com/manual/gh_pr_checks)
