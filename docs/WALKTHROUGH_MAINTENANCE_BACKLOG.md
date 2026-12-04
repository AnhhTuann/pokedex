# Walkthrough Maintenance Backlog

Ngày lưu: 2026-12-03

## Trạng thái nghiệm thu

Walkthrough vẫn được chủ dự án chấp thuận để phát triển trên preview cô lập. Dữ liệu exhaustively factual và publication CMS vẫn chưa được nghiệm thu.

- 40 games.
- 6 DLC scopes.
- 1,284 synchronized seed drafts.
- 1,290 ledger positions.
- 156 accepted.
- 310 partially reviewed.
- 810 pending review.
- 0 confirmed outstanding factual corrections.
- 14 editorially blocked positions.
- 1,134 positions not fully accepted.

Ledger đầy đủ: `~/.local/state/pokedex-batch2d-preview/resume-20261203/per-chapter.json`

SHA-256 của ledger:
`6c906aeb25c76f86703eaff472379ae15a1465ad39c4c60630ba4c99b4157c2f`

Các hồ sơ source evidence, CMS IDs, draft hashes, preview IDs, application state và rollback proposals được giữ trong ledger, finalization và fast-acceptance state ngoài Git. Không sao chép những hồ sơ này vào Git.

## Công việc bị hoãn

- Sáu vị trí Vietnamese duplicate trong Gold, Silver và Crystal ngoài seed set hiện tại.
- Tám vị trí Sword VI/EN cần phê duyệt reorder chương.
- Rà post-game, optional paths và factual checks theo từng game/phiên bản.
- Chờ phê duyệt publication CMS ứng dụng.

## Quyết định triển khai

- Không tiếp tục exhaustive walkthrough audit trong Batch 7.
- Walkthrough readiness được owner accepted cho preview tiếp tục.
- Không claim exhaustive factual acceptance.
- Không publication CMS hoặc application database write.

Ngày 2026-12-04, checkpoint Batch 7 giữ nguyên các số liệu trên. Số hàng CMS preview vẫn là 1.296 tại thời điểm lập baseline. Backlog tiếp tục được giữ riêng khỏi công việc catalog và battle.
