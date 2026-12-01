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
