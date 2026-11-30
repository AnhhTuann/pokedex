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
