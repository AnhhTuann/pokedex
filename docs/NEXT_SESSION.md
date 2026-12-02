# Tiếp tục Batch 3A

Checkpoint 2026-12-02. Generation IV, **HeartGold và SoulSilver chương 3**. Bắt đầu sau Violet Gym, đi Route 32, Union Cave và Route 33 để tới Azalea. CMS đặt trọng tâm ở Slowpoke Well và Bugsy, vì vậy tiếp tục qua hai mốc đó để lấy Hive Badge. [Tuyến Route 32–33](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_HeartGold_and_SoulSilver/Part_4) · [Manifest](batch-2-progress.json)

| Game | VI | EN | Đã xác minh |
| --- | ---: | ---: | ---: |
| FireRed | 15 | 15 | 30/30 |
| LeafGreen | 15 | 15 | 30/30 |
| Emerald | 13 | 13 | 26/26 |
| Platinum | 16 | 16 | 32/32 |
| HeartGold | 2 | 2 | 4/30 |
| SoulSilver | 2 | 2 | 4/30 |
| **Tổng** | **63** | **63** | **126/178** |

CMS tiếp theo: HeartGold vi **263**, en **264**. SoulSilver vi **559**, en **560**. Còn 52 bản Johto và toàn bộ Batch 3B–4. Chưa ghi nhận blocker. Bản thảo nằm dưới `pokedex-backend/prisma/seeds/guides/{platinum,heartgold,soulsilver}/`. Plan, SHA nguồn, SHA sau sửa, sources và log nằm trong manifest và thư mục ngoài Git `~/.local/state/pokedex-batch2d-preview/batch3a/`.

| Plan | CMS ID | SHA-256 |
| --- | ---: | --- |
| platinum-12/vi-update.json | 446 | 81d46f6ba9871d9ad0b03830e66ec2cecf81b3bf76ee29dfb479e2be3721e4db |
| platinum-12/en-update.json | 445 | 22392e497db4b03ca6d922b2d792b441584f0049d5c0dad8260904f6d54045ea |
| platinum-13/vi-update.json | 447 | dc7c31e97cf5dd59c18a2802896886d208844000a413ef4b6c6f1f8132f8295e |
| platinum-13/en-update.json | 448 | 9e25e6a30a82f7127be2f5752cb42d469e438bec61e77cc64d8b61979d31415d |
| platinum-14/vi-update.json | 450 | 036e28d75a77b2a6efa1788b73aea886ae5a56320b4adace857de81038333beb |
| platinum-14/en-update.json | 449 | 903d81079d6d85f4bce2959e1225f794cba539461d3f0828d87f831623129e02 |
| platinum-15/vi-update.json | 451 | 343bc192c42f75728029219a7f4f5d6d47e43319682ea955ac1a709ab6f64d43 |
| platinum-15/en-update.json | 452 | 27b2abccb45d46cfc1f0d508af3d6525b6fe10f48664cae1bb82dd0021d338e9 |
| platinum-16/vi-update.json | 453 | 5122ae4bd5c5014e37a037c04fbc7d6843223ec2e0c6626c7b952877b8bdc389 |
| platinum-16/en-update.json | 454 | 68fa96e7c4191c06db538409c048ebfb9b1d11fd36da2c481a1fd3403328b5ed |
| heartgold-1/vi-update.json | 260 | 35fb6f288a9e5491b7758bc3ab154329c6415c919b42804141efb4377365270e |
| heartgold-1/en-update.json | 259 | 223294fbf842a6ed3269b946c43c5366d0b0286bb0b86b2442505c1810c41935 |
| heartgold-2/vi-update.json | 261 | 4a2ab46ff11857c8be14e6517b062cf811e36d02a073002126c701037781a399 |
| heartgold-2/en-update.json | 262 | a54789fd43a857a2ef1c7d12ebc5f7aab5cc2540cfa6b45cb7c6629d8a1f188b |
| soulsilver-1/vi-update.json | 556 | 6c6e6f08227204c5e8e680e1e6cc5f380159cc90b4b74b4d278fbdd904477e8d |
| soulsilver-1/en-update.json | 555 | 85117d8501ac75ab21b5f5a88afbb8eea62543676f97e4d9b9b48eadfe76abaa |
| soulsilver-2/vi-update.json | 557 | cbaf1732caf4e802132e3e04257b0ccced179e1859ed5da24549ae95618eea4c |
| soulsilver-2/en-update.json | 558 | eb511ce6bea0182e93be86efce07b33437804306d75bad0812781560c88a1219 |

## Preview và lệnh tiếp tục

Preview `127.0.0.1:55439/pokedex_security_test` có Platinum 1–16 và hai bản Johto 1–2. Dùng giao diện `http://127.0.0.1:5174/walkthrough`. Bản xuất CMS Johto được tạo với kết nối chỉ đọc tại `$state/johto-audit/cms-before.csv`. Script kiểm khớp hash manifest và đích trước khi sao các hàng gốc còn thiếu, lập plan và cập nhật. [Khôi phục preview](LOCAL_DATA_PREVIEW.md)

Từ gốc repo, đặt draft chương 3 ở `$state/<game>-3/{vi,en}-draft.json`.

```sh
state="$HOME/.local/state/pokedex-batch2d-preview/batch3a"
bash "$state/johto-preview-import.sh" heartgold 3
bash "$state/johto-preview-import.sh" soulsilver 3
```

Dùng script Chromium chương 2 làm mẫu, đổi tiêu đề, số chương, liên kết và đường dẫn screenshot. Sau 12 lượt đạt mỗi game, chạy `python "$state/johto-checkpoint.py" 3` và cập nhật báo cáo.

Kiểm tra mới: Chromium **108/108**, 18 cập nhật, 18 lượt apply lại ghi 0 và `git diff --check` đạt. HTTP integration 1/1 là kết quả phiên trước.

Kiểm tra mới tại mốc Platinum: Prisma generate, backend build, backend unit **30/30**, frontend lint, frontend build và frontend unit **13/13** đều đạt. Log ngoài Git: `platinum-final-backend.log` và `platinum-final-frontend.log` trong thư mục Batch 3A.
