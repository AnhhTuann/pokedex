# Tiêu chuẩn nội dung hướng dẫn

Tổ chức bản thảo đã rà soát theo `pokedex-backend/prisma/seeds/guides/<game>/<vi|en>.json`. Mỗi file nhập một game và một ngôn ngữ. Duy trì danh mục chung cho từng cặp phiên bản, xác nhận khác biệt và nhập riêng từng bản. Mỗi dòng JSON chứa `gameVersion`, `language`, `order`, `chapterTitle`, `description`, `sections` (mảng đối tượng `heading`, `text`) và `references` (URL HTTPS). Trường văn bản được escape để tạo HTML tương thích Tiptap. DOMPurify ở reader tiếp tục là lớp lọc khi hiển thị. Các block tùy chỉnh và tham chiếu thực thể phải có bộ chuyển đổi, kiểm tra ID và thử vòng lưu/hiển thị trước khi mở rộng định dạng.

Một chương nên có mục tiêu, các bước, địa điểm, Pokémon, vật phẩm, trận quan trọng, lưu ý, nhánh tùy chọn, checklist, chương tiếp theo và nguồn. Chỉ điền mục phù hợp. Mỗi thông tin đội hình, cấp, move, điều kiện nhiệm vụ, TM/HM và Pokémon độc quyền phải ghi rõ phiên bản để đối chiếu. Dựa trên nguồn chính thức về cơ chế và dùng nguồn độc lập như Pokémon Database, Bulbapedia, Serebii cho chi tiết còn thiếu, kèm ngày đối chiếu và phần còn mâu thuẫn. Viết lời hướng dẫn nguyên bản. Giữ tên chính thức của Pokémon, move, item và địa điểm.

Dùng chương riêng cho main story, post-game và DLC. Tách Red/Green Nhật khỏi bộ Red/Blue quốc tế, và không đưa cơ chế remake vào bản gốc. Với game mở, ghi rõ tuyến đường đề xuất. Legends: Arceus dùng nhiệm vụ, research, requests và Noble Pokémon. Legends: Z-A dùng main mission, Z-A Royale, Wild Zones, Rogue Mega Evolution và side missions. Xác minh điều kiện mở DLC theo từng game.

Quy trình duyệt: lập outline theo game, đối chiếu fact theo nguồn, xác nhận mục tiêu bắt buộc/không bắt buộc, biên tập vi, đối chiếu thứ tự en, xác nhận link và thực thể, kiểm HTML trên giao diện, rồi dry-run và rà soát xung đột. Chỉ tính hoàn tất khi tất cả chương bắt buộc, hậu truyện và DLC trong phạm vi đã duyệt. Giữ chương CMS đã chỉnh sửa; xem [quy trình import](DATA_SYNC.md).

### Trạng thái rà soát theo chương

Dùng ID CMS và SHA nội dung trong manifest để ghi nhận chương đã đọc. Chỉ chuyển `unverified` sang `verified` khi duyệt đủ các dữ kiện chính theo phiên bản. Dùng `needs-correction` khi có sai lệch kèm nguồn, `incomplete` cho phần tiến trình bị thiếu, và `ready-for-import` khi bản thảo xác minh được liên kết, HTML và dry-run. Bản dịch khuyết vị trí cần đối chiếu bằng mốc tiến trình trước khi dùng số thứ tự làm ánh xạ. Khi có chương CMS tại vị trí được sửa, ghi đề xuất đối chiếu thủ công thay vì tạo một chương song song cùng vị trí.
