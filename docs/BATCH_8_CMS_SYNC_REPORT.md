# Batch 8 — Chuẩn bị đồng bộ CMS

Dùng renderer hiện có để đối chiếu 92 file seed với bản thảo trong preview và ledger Batch 7, không rà lại nội dung. Cả 1.284 draft khớp preview, bao phủ 40 game và 6 DLC. 795 bài nguồn khớp từng trường với baseline CMS đã khóa trước đó. Plan lưu ID gốc, các trường trước/sau, cover được giữ khi cập nhật, cùng SHA-256 nội dung.

| Phân loại | Số vị trí |
| --- | ---: |
| Cập nhật đủ điều kiện diễn tập | 50 |
| Chèn đủ điều kiện diễn tập | 106 |
| Giữ trong backlog bảo trì | 1.120 |
| Seed khóa biên tập | 8 |
| Vị trí khóa GSC ngoài seed | 6 |

Giữ khóa `gold/vi/12–13`, `silver/vi/12–13`, `crystal/vi/12–13`, và Sword 6–9 ở cả EN và VI. Tổng 14 vị trí. Không sửa các mục trong [backlog Walkthrough](WALKTHROUGH_MAINTENANCE_BACKLOG.md).

Diễn tập tạo 901 bài trong giao dịch, gồm 50 cập nhật giữ ID và 106 bản chèn. Kiểm preimage toàn trường cùng xung đột tiêu đề/vị trí dưới khóa ghi. Thay đổi giả lập bị chặn. Chạy lần hai ghi 0. Rollback khôi phục 795 bài khớp bản chụp. Chưa có phê duyệt xuất bản. Plan SHA-256 `8f9000a1428fa907c776f0566111974641f48b10ae8785e8935950e41eeced0e` và dữ liệu CMS được giữ ngoài Git. Lần apply được phê duyệt trong tương lai cần dùng quy trình receipt và plan theo từng scope, khóa SHA cùng ID hoặc position.
