# Changelog

## v2.0.0-rc.1 — Bản đề xuất

- Hoàn thiện giao diện Pokédex sáng/tối, điều hướng responsive, bộ lọc, thẻ và dialog trên 15 route.
- Làm rõ bản nháp Team Builder lưu trên thiết bị và đội tài khoản lưu trên máy chủ. Giữ khóa lưu trữ và dữ liệu người dùng hiện có.
- Nâng backend lên Apollo Server 5.5.2 với adapter Express 4. Bổ sung giới hạn GraphQL, rate limit, kiểm quyền CMS từ database và transaction cho yêu thích, đội tài khoản.
- Vá CVE-2026-114604 bằng override `@graphql-tools/utils@12.0.2` trong cây Apollo. Backend yêu cầu Node.js ≥22.15.0.
- Thêm `/api/ready` cho readiness PostgreSQL và giữ `/api/ping` cho liveness.
- Bổ sung CI, kiểm thử HTTP với PostgreSQL riêng và runbook staging, backup, khôi phục và rollback.

Xem [ghi chú RC](docs/RELEASE_NOTES.md) và [checklist bàn giao](docs/RELEASE_CHECKLIST.md) để biết phạm vi xác minh và các bước còn lại.
