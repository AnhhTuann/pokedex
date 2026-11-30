# Quy ước UI và UX

- Giữ tiêu đề trang, mô tả và bộ lọc theo thứ tự đọc. Ghép trường tìm kiếm và bộ lọc liên quan ở cùng khu vực thao tác.
- Dùng `Button`, `InputField`, `CollectionState`, `CollectionSkeleton` và token trước khi tạo biến thể riêng. Cung cấp trạng thái tải, rỗng và lỗi cho danh mục. Viết nhãn riêng cho từng nút biểu tượng.
- Dùng `Dialog` cho overlay và `ConfirmDialog` cho thao tác cần xác nhận. Kiểm tra focus khi mở và đóng, Escape, cuộn nội dung, bấm ngoài và khóa cuộn nền. Dùng nút hoặc liên kết thật cho các phần tử tương tác.
- Giữ focus dễ thấy, dùng nhãn và trạng thái thông qua thuộc tính ARIA phù hợp. Kiểm tra tương phản chữ 4,5:1 trong cả hai theme và cho biết ý nghĩa của trạng thái qua chữ hoặc ký hiệu. Kiểm tra bàn phím và màn hình nhỏ ngoài quét tự động.
- Dùng thời lượng token 180ms cho phản hồi điều khiển và 280ms cho thay đổi bố cục. Ưu tiên opacity và transform cho chuyển động ngắn. Giữ hoạt ảnh theo `prefers-reduced-motion`.
- Giữ khung ảnh ổn định, dùng asset WebP hiện có qua `assetUrl` và tải trễ ảnh ngoài vùng quan sát. Bảo toàn fallback khi asset không có.
- Team Builder và Catch Tracker lưu trên trình duyệt. Dashboard hiển thị đội và yêu thích của tài khoản từ API. Gọi đúng nguồn dữ liệu trong nhãn và trạng thái rỗng. Thay đổi bản nháp chỉ ảnh hưởng thiết bị hiện tại.
