# Pokédex Wiki v2.0.0-rc.1

**Bản đề xuất cho staging sau khi GitHub CI đạt.** Chưa tạo tag hoặc deploy.

- Giao diện sáng/tối và điều hướng responsive cho 15 route. Team Builder phân biệt bản nháp trên thiết bị và đội đã lưu vào tài khoản.
- Vá CVE-2026-114604 bằng override chỉ trong cây Apollo Server 5.5.2. Backend yêu cầu Node.js 22.15.0 trở lên. Các kiểm tra npm audit hiện báo 0 ở cả hai gói.
- Thêm `GET /api/ready` để kiểm tra kết nối DB. `GET /api/ping` tiếp tục là liveness. Giữ contracts GraphQL, schema Prisma, UI và dữ liệu lưu trên thiết bị.
- Bổ sung kiểm tra engine trong CI, hướng dẫn staging, kế hoạch phục hồi PostgreSQL, deploy và rollback.

Trước khi phát hành công khai, xác minh GitHub CI, staging HTTPS trên Vercel/Render, proxy và IP khách, giới hạn pool thực tế cùng khả năng phục hồi bằng backup của môi trường đích. Chi tiết ở [release checklist](RELEASE_CHECKLIST.md) và [runbook](DEPLOYMENT.md).

Xem [changelog](../CHANGELOG.md) và [lệnh bàn giao RC](RELEASE_CHECKLIST.md#bàn-giao-v200-rc1).
