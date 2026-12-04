# Batch 9 — Hiệu năng

Giảm tải JavaScript cho chế độ Calculator hiện đại bằng cách chỉ import engine lịch sử khi chọn game lịch sử. Giữ trang, các giá trị mặc định và quy tắc tính hiện có.

| Chunk Vite | Trước | Sau |
| --- | ---: | ---: |
| Calculator, thô / gzip | 505,68 / 124,86 kB | 25,09 / 9,38 kB |
| Engine lịch sử, thô / gzip | Gộp trong Calculator | 482,17 / 116,55 kB |
| Entry chính, thô / gzip | 611,57 / 181,42 kB | 611,55 / 181,44 kB |

Chế độ hiện đại giảm khoảng 92,5% gzip ở chunk Calculator. Chromium production xác nhận không request engine lịch sử ở lượt đầu và bắt đầu tải khi chọn Platinum. Build dùng proxy cùng origin khi xác minh. Tổng tải khi chọn lịch sử vẫn tương đương trước. Cảnh báo entry chính vượt 500 kB còn tồn tại.

## API và PostgreSQL

Mỗi phép đo HTTP có 12 mẫu sau warm-up, cùng query và đích clone. Số dưới đây là p50/p95 tính bằng ms. Các lượt có tải QA đồng thời khác nhau, vì vậy chỉ dùng làm mốc quan sát. Batch 9 không đổi backend.

| Query | Lượt đầu | Lượt lặp |
| --- | ---: | ---: |
| Pokémon list 24 hàng | 29,08 / 41,33 | 84,45 / 100,50 |
| Tìm Alolan Raticate | 4,22 / 5,15 | 11,98 / 19,18 |
| Pokémon detail | 14,94 / 22,48 | 14,81 / 20,39 |
| Learnset Scarlet | 6,71 / 7,91 | 7,70 / 8,93 |

`EXPLAIN (ANALYZE, BUFFERS)` dùng bitmap index cho learnset và encounter theo Pokémon/version, 0,182 ms và 0,121 ms. Tìm chứa chuỗi trên catalog nhỏ dùng seq scan, 0,652 ms. Truy cập ảnh mẫu trả HTTP 200, ETag và `Cache-Control: public, max-age=0`. Chưa có bằng chứng đủ để đổi index, policy cache hoặc pagination server.

Trong lượt Chromium dev mẫu desktop/dark, homepage có 4 request GraphQL và DOMContentLoaded khoảng 251 ms. Calculator có 3 request và khoảng 66 ms. 90 lượt route ghi 96 request GraphQL, tối đa 4 mỗi lượt. RSS backend clone quan sát khoảng 201.832–208.872 KiB. Đây là phép lấy mẫu cục bộ, chưa đo production load, React commit profile, peak heap hoặc rò rỉ bộ nhớ dài hạn. Các mục này vào backlog bảo trì.
