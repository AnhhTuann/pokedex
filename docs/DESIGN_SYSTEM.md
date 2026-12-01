# Elite Pokédex Design System

Nguồn token là [`_variables.scss`](../pokedex-frontend/src/styles/_variables.scss). `index.scss` áp dụng token cho toàn ứng dụng. SCSS Modules dùng mixin trong `_surfaces.scss` cho tiêu đề trang, panel, thẻ danh mục và trường tìm kiếm.

| Vai trò | Token | Light | Dark |
| --- | --- | --- | --- |
| Nền trang | `--bg-default` | `#F1F5F9` | `#090D16` |
| Panel và sidebar | `--bg-paper`, `--bg-sidebar` | `#FFFFFF` | `#111827` |
| Nền nâng | `--bg-paper-glow` | `#F8FAFC` | `#1E293B` |
| Viền | `--border-main` | `#E2E8F0` | `#334155` |
| Chữ chính | `--text-primary` | `#0F172A` | `#F8FAFC` |
| Chữ phụ | `--text-secondary` | `#475569` | `#CBD5E1` |
| Chữ metadata | `--text-muted` | `#64748B` | `#94A3B8` |
| Nhận diện | `--brand` | `#DC2626` | `#EF4444` |

Dùng Inter cho UI, Plus Jakarta Sans cho tiêu đề và font monospace hệ thống khi cần. Cỡ chữ thân bài 15px, nhãn 13px, chú thích 12px, tên thẻ 16px, tiêu đề mục 20px, tiêu đề trang 26–36px. Dùng số tabular cho số thứ tự và giá trị cần so hàng.

Khoảng cách chuẩn là 4, 8, 12, 16, 20, 24, 32, 40 và 48px. Radius giao diện chung là 6, 8, 10, 14, 16, 20 và 24px. Dùng radius tròn cho badge, switch và vùng artwork. Chọn lớp bóng `--shadow-sm` cho panel cần tách nhẹ và `--shadow-lg` cho dialog. Màu trạng thái dùng `--status-*` và đi kèm nhãn hoặc ký hiệu.

Màu hệ Pokémon và màu chữ đi kèm nằm trong `lib/utils.ts`. Màu phiên bản và quy tắc hiển thị nằm trong `App.tsx`. Dùng màu phiên bản cho chấm nhận diện, dùng chữ có tương phản ổn định trên nền panel.

Các breakpoint Sass là 480, 640, 768, 1024 và 1280px. App shell dùng sidebar 256px hoặc 72px trên màn hình rộng hơn 768px và drawer ở 768px trở xuống. Thử tại 320px và kiểm tra các tên dài. Vùng có bảng hoặc nội dung dài cần cuộn trong panel.

## Trainer Tools

Ba trang /tracker, /teambuilder và /calculator dùng lại hero, toolbar, huy hiệu hệ và ngăn chọn của Encyclopedia. Màu nhận diện theo ngữ cảnh là emerald/gold cho bộ sưu tập, blue/indigo cho đội hình và red/cyan cho hai phía trận đấu. Trạng thái luôn có nhãn, giá trị hoặc biểu tượng đi kèm màu.

- **Living Dex Tracker.** [CollectionMeter](../pokedex-frontend/src/features/trainer-tools/TrainerTools.tsx) hiển thị số lượng và tỷ lệ với tối đa hai chữ số thập phân. National Dex gom các dạng theo mã loài, còn số mục và thao tác Caught/Shiny sử dụng ID từng dạng. Tiến độ theo game gom theo số Dex vùng khi API cung cấp. Thao tác theo lô áp dụng toàn bộ kết quả lọc và có xác nhận.
- **Team Builder.** Sáu vị trí dùng cùng kích thước và một trình chỉnh sửa đang hoạt động. Ngăn chọn chỉ tải danh mục khi mở. Số điểm yếu, kháng và miễn nhiễm tính theo hệ của đội. Phủ tấn công tính từ chiêu gây sát thương đã chọn. AI Coach trình bày gợi ý theo quy tắc. Bản nháp giữ khóa thiết bị `pokedex-team-builder`.
- **Damage Calculator.** Hai hồ sơ đối xứng dẫn vào kết quả và bảng điều kiện trận đấu. Thanh HP chia lượng còn lại chắc chắn, khoảng phụ thuộc damage roll và sát thương chắc chắn. Thông báo hạ gục dựa trên các roll hiện có và giả định đối thủ đầy HP. Phần EV và IV thu gọn giữ các giá trị và công thức hiện có.
- **Chuyển động.** Chuyển trang, chuyển vị trí và artwork dùng opacity hoặc scale ngắn. Thanh tiến độ và HP cập nhật bằng transform. Tùy chọn giảm chuyển động đưa thời lượng về 0.

## Cẩm nang phiêu lưu và CMS

- **Hero phiên bản.** Hai trang dùng chung `GuideHero` và `GuideScope`. Màu phiên bản nhuộm nền radial và dấu Pokéball. Reader lấy ID artwork đại diện từ catalog GraphQL, ưu tiên WebP cục bộ và dùng icon la bàn khi ảnh không khả dụng. Nhãn và dữ liệu dùng token màu chữ theo theme.
- **Không gian đọc.** Reader có ba cột ở desktop và mục lục thu gọn khi giảm độ rộng. Mobile mở danh sách chương trong native dialog, sau đó chuyển focus vào bài. Chiều rộng bài tối đa 800px. Tiến độ đọc, mục đang xem, lịch sử gần đây và cỡ chữ thuộc thiết bị. Lịch sử được phân theo phiên bản và ngôn ngữ.
- **Nội dung.** `GuideContent` chuẩn hóa tiêu đề, ảnh, bảng có vùng cuộn lấy focus, trích dẫn, danh sách và code. Reader và preview dùng cùng pipeline DOMPurify, kiểm URL và xử lý thực thể HTML dưới dạng văn bản. Mẹo, lưu ý, cảnh báo, trận đấu và phần thưởng có thể dùng blockquote với nhãn văn bản tương ứng. Ảnh và bảng có thể tái sử dụng nội dung đã lưu mà không đổi định dạng.
- **CMS.** Danh sách chương và tài liệu soạn thảo có vùng thao tác riêng. Toolbar dùng biểu tượng có nhãn truy cập và hộp chọn artwork Pokémon/vật phẩm từ catalog, phản hồi trạng thái lưu từ API và hộp thoại xác nhận khi bỏ bản nháp hoặc xóa. Preview dùng đúng kiểu chữ và quy tắc hiển thị của Reader. Tùy chọn giảm chuyển động áp dụng cho hero, bài và ngăn chương.
