# Batch 9 — Hồi quy chức năng

Chromium đã duyệt đủ 15 route ở 1.440, 820 và 390 px, cả hai theme. Kết quả là 90/90 lượt mở trang, 0 lỗi trang hoặc GraphQL, 0 lỗi mạng ngoài các fixture lỗi có chủ đích, 0 ảnh lỗi trong tập ảnh đã tải xong tại thời điểm lấy mẫu, và 0 tràn ngang cấp tài liệu. Kết quả đo áp dụng cho trình duyệt và viewport đã kiểm.

| Phạm vi | Luồng đã chạy |
| --- | --- |
| Homepage và Pokémon Dex | Hiển thị, tìm Alolan Raticate, kết quả rỗng, mở và đóng chi tiết. Canonical-read kiểm alias, artwork và phiên bản. |
| Move, Ability, Item, Location, Type và Nature | Tải các Dex. Move kiểm sort theo power, lọc hệ, tìm kiếm, ngăn chi tiết, loading và lỗi HTTP giả lập. Ability kiểm tải trang kế tiếp. Dùng lại QA Batch 8 cho ngăn Item/Location và nội dung encounter Yellow. |
| Catch Tracker | Đánh dấu Bulbasaur và kiểm dữ liệu local sau reload. |
| Team Builder | Mở route và kiểm layout. Tái sử dụng QA Batch 7 cho draft, chiêu trùng và bằng chứng theo version. |
| Damage Calculator | Autocomplete, đổi Pokémon, tính hiện đại và Gen IV/V qua Platinum/Black ở ba độ rộng và hai theme. Bản build xác minh tải engine lịch sử khi chọn game. |
| Walkthrough | Mở reader hiện có trên clone. Không rà nội dung chương hay xuất bản. |
| Tài khoản và Admin CMS | Redirect khi ẩn danh hoặc thiếu quyền. Đăng ký, lỗi đăng nhập, đăng nhập thành công, dashboard, mở editor và preview draft chưa lưu trên fixture. |

Quét nhãn từ dữ liệu clone qua formatter hiện hành cho 1.354 Pokémon, 329 Variety, 834 Move, 314 Ability, 2.221 Item, 25 Nature và 1.434 tên Location. Có 0 nhãn rỗng hoặc nhãn thô dạng slug có gạch ngang. Assert giữ Ho-Oh và Porygon-Z. Bốn form thiếu bộ ảnh vẫn theo backlog Batch 7. Quét nhãn kiểm formatter và Chromium kiểm các điểm hiển thị đại diện. Coverage dữ liệu theo game và cơ chế vẫn theo phạm vi đã nghiệm thu.

Log nằm tại `~/.local/state/pokedex-batch9`. Các trường hợp tương tác kiểm đại diện, chưa chạy mọi tổ hợp bộ lọc, lịch sử lưu trữ trình duyệt hay liên kết ngoài.
