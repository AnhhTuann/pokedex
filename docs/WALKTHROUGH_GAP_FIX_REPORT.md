# Sửa thiếu sót walkthrough và đối soát preview

## Phạm vi đã xử lý

- Giữ nguyên mười seed có sửa dữ kiện ở checkpoint và thu các chênh lệch thực tế từ nội dung PostgreSQL preview. Chỉnh từng chương ở các seed liên quan, giữ vị trí trừ đề xuất biên tập Sword.
- Thêm các bài Green và Blue Nhật theo hai phạm vi walkthrough `green` và `blue-japan`. Bộ chọn sử dụng artwork Kanto hiện có. Kho game/catalog dùng các định danh đang áp dụng.
- Thêm các nhánh DLC đã có chứng cứ và sửa các tham chiếu trả 404 khi tìm được nguồn thay thế hoặc chương có nguồn liên quan khác. Kết quả probe có giới hạn do HTTP 403, 429 và timeout.
- Kiểm tra hai ngôn ngữ theo vị trí. Các cập nhật cùng ID phải khớp bản ghi gốc và SHA nội dung, các chèn mới phải có vị trí và tiêu đề chưa tồn tại. Kiểm tra entity và artwork trước khi nhập. Giao dịch ghi sử dụng đích loopback `127.0.0.1:55439/pokedex_security_test` đã xác minh.

## Đối chiếu trước và sau

Đối chiếu 795 ánh xạ ID CMS → preview từ hồ sơ crosswalk cũ. Hồ sơ ngoài Git giữ bản chụp đầy đủ, SHA và kết quả từng plan. Sáu vị trí trùng của Gold/Silver/Crystal và phép hoán vị Sword được xử lý theo báo cáo CMS. [Đề xuất biên tập](WALKTHROUGH_CMS_CONFLICTS.md)

Đối chiếu byte của bản xuất CMS ứng dụng bằng giao dịch PostgreSQL chỉ đọc trước và sau. SHA-256 ở định dạng xuất lượt này là `4ce72039dbb0c4221cf7bec5476131f4ed7eca9506a314ce23e2753556fc69cb`.

Hai đợt nhập gồm 64 plan. Đợt đầu cập nhật 238 hàng, chèn 60. Đợt bổ sung cập nhật 52 hàng của Kanto quốc tế, Emerald, Omega Ruby và Platinum. Lặp lại sau commit giữ nguyên toàn bộ 350 vị trí. Các cập nhật được thử hoàn tác và áp lại trong giao dịch, còn bài chèn được kiểm bảo vệ hoàn tác trên PostgreSQL fixture riêng. [Kết quả đầy đủ](WALKTHROUGH_FINAL_QA.md)
