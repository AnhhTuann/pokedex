# Ability Dex và quy trình bổ sung dữ liệu

## Phạm vi đã xác nhận

Snapshot PostgreSQL cục bộ có **284 Ability**. Cả 284 bản ghi đều thiếu `generation`, `shortEffect`, `effect` và `flavorText`. Phạm vi ảnh hưởng là toàn bộ bảng `Ability` trong snapshot này, gồm các bản ghi như `adaptability`, `blaze`, `chlorophyll`, `overgrow`, `torrent` và `zero-to-hero`. Những liên kết Pokémon hiện có vẫn dùng được.

GraphQL khai báo và trả về cả bốn trường. Query frontend cũng đã yêu cầu đủ các trường. Trước đây, thẻ chỉ đọc `shortEffect`. Thẻ mới ưu tiên `shortEffect`, rồi `flavorText` và `effect`. Khi cả ba trường trống, thẻ hiển thị trạng thái thiếu dữ liệu. Bộ lọc thế hệ tiếp tục khớp với giá trị đã lưu, nên chưa có kết quả theo thế hệ trên snapshot này.

Seed Pokémon và bộ đồng bộ có đường tạo Ability chỉ với tên. Script riêng `scripts/seed-abilities.ts` chọn nội dung tiếng Anh từ PokéAPI nhưng cần chạy độc lập, và có thể ghi đè dữ liệu hiện có bằng `null`. Snapshot cho thấy bước làm giàu chưa bổ sung các trường này. Lịch sử chạy seed chưa được xác minh. Đối chiếu nguồn theo slug xác nhận Overgrow, Chlorophyll và Zero to Hero đều có generation, effect tiếng Anh và ít nhất một flavor text tiếng Anh. [Dịch vụ Ability](../pokedex-backend/src/services/ability.service.ts) · [Script làm giàu hiện có](../pokedex-backend/scripts/seed-abilities.ts) · [PokéAPI Ability](https://pokeapi.co/v2/openapi/operations/ability_retrieve)

## Trích danh sách bị ảnh hưởng

Chạy truy vấn chỉ đọc trên môi trường cần kiểm tra. Kết quả gồm khóa Prisma và slug để đối chiếu từng bản ghi.

```sql
SELECT id, name, generation,
       NULLIF(BTRIM("shortEffect"), '') IS NULL AS missing_summary,
       NULLIF(BTRIM(effect), '') IS NULL AS missing_effect,
       NULLIF(BTRIM("flavorText"), '') IS NULL AS missing_flavor
FROM "Ability"
WHERE generation IS NULL
   OR NULLIF(BTRIM("shortEffect"), '') IS NULL
   OR NULLIF(BTRIM(effect), '') IS NULL
   OR NULLIF(BTRIM("flavorText"), '') IS NULL
ORDER BY name;
```

## Quy trình bổ sung có dry-run

1. Xuất các bản ghi bị ảnh hưởng và snapshot bốn trường mục tiêu. Giữ snapshot và bản sao lưu trong môi trường vận hành đã được cấp quyền.
2. Dùng slug `name` để đọc `GET /api/v2/ability/{slug}/`. Xác nhận `name` trả về khớp slug. Dùng số lượng yêu cầu đồng thời nhỏ, timeout và retry có giới hạn. Ghi danh sách slug lỗi hoặc nguồn thiếu nội dung để chạy lại riêng.
3. Lập kế hoạch chênh lệch theo `id` và `name`. Chọn `effect_entries` và `flavor_text_entries` tiếng Anh, kiểm tra nội dung rỗng sau khi chuẩn hóa khoảng trắng, và chuyển `generation.name` sang số hợp lệ. Chỉ đưa vào kế hoạch các trường đang thiếu ở DB và có giá trị nguồn hợp lệ. Giữ phiên bản game của flavor text trong báo cáo dry-run để người duyệt biết provenance.
4. Duyệt số bản ghi sẽ thay đổi, số trường được điền và các bản ghi bị bỏ qua. Chạy kế hoạch trên bản sao dùng thử. Mỗi thay đổi phải kiểm tra lại đúng `id` và `name` và điều kiện trường vẫn thiếu tại thời điểm cập nhật. Giữ cập nhật theo lô nhỏ trong transaction và lưu giá trị trước/sau để phục hồi có điều kiện.
5. Sau khi áp dụng kế hoạch đã duyệt, kiểm tra lại truy vấn chỉ đọc và GraphQL, gồm một Ability có đủ nội dung, một Ability nguồn còn thiếu trường, một bộ lọc thế hệ và số liên kết Pokémon. Chạy lại dry-run để xác nhận các trường đã điền được bỏ qua. Quy trình này chỉ cập nhật bốn trường metadata của `Ability`.

Lần triển khai giao diện này không chạy seed, sync hoặc cập nhật dữ liệu.
