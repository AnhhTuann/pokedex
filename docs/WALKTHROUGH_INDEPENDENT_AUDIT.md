# Đối chiếu dữ kiện độc lập của walkthrough

## Đối chiếu dữ kiện theo nhóm game

Ba tác nhân rà các nhóm Gen I–III, IV–VII và VIII–IX/DLC. Điều phối viên rà Mega Dimension và hợp nhất đối chiếu preview. Ma trận `main-story-inventory.json` tại `~/.local/state/pokedex-batch2d-preview/bulk-acceptance` chỉ vị trí văn bản cho 810 mốc trên 92 cặp phạm vi/ngôn ngữ. Dữ kiện trên đường tiến trình dùng chung cho các bản liên quan khi cơ chế trùng, đối chiếu riêng điều kiện phiên bản.

- Gen I–III ghi 278 vị trí tuyến chính song ngữ trong 13 game. Sửa Devon Goods, Stern, Devon Scope, trận Wally bắt buộc và điều kiện Route 32/Chuck.
- Gen IV–VII lập chỉ mục 17 phạm vi. Khôi phục thử thách Mina/Hapu và đội League Ultra, các tuyến cuối Alola, Unova, Kalos và điều kiện theo bản ở ORAS.
- Gen VIII–IX đối chiếu tuyến Galar, BDSP, Hisui, Paldea, Lumiose và Let’s Go. Sửa cửa vào DLC, Chuỗi Đỏ, Galactic HQ, mốc kết thúc và điều kiện bắt buộc. Mega Dimension thêm mốc điểm khảo sát, donut và điều kiện bắt Pokémon sau trận Rogue Mega.

Ledger ghi 242 vị trí có bằng chứng ở lượt này. Các mục còn lại giữ trạng thái checkpoint hoặc chờ rà. Xem `maintenance-backlog.json` và các tệp bằng chứng tại `~/.local/state/pokedex-batch2d-preview/bulk-acceptance`.

## Nghiệm thu fast-track

Khôi phục hồ sơ tạm dừng `fast-acceptance` và tiếp tục với ba tác nhân làm việc trên các phạm vi riêng. Điều phối viên duyệt các bản Switch, tổng hợp và nhập preview. `~/.local/state/pokedex-batch2d-preview/fast-acceptance/per-chapter-final.json` liên kết kết quả của từng tác nhân với bản biên dịch HTML hiện tại. Các bài chờ xem lại hoặc có điểm mở giữ trạng thái riêng.

- HeartGold/SoulSilver chương 1 và 15 sửa hướng về New Bark và điều kiện hẹn tái đấu Gym. [Kịch bản Pokégear](https://github.com/pret/pokeheartgold/blob/1bb969ba758933a0bc319bbf4017ea0a2ffda588/src/application/pokegear/phone/scripts/phone_scripts_gym_leader.c#L10-L53)
- Legends: Arceus chương 13–15 bổ sung điều kiện lên đỉnh Coronet, Origin Ball, trình tự Volo và Request 94. BDSP chương 16 bổ sung điều kiện Arceus, các Slate và giới hạn các đợt Mystery Gift đã qua. [Hỗ trợ chính thức về Arceus và Darkrai](https://www.pokemon.com/us/pokemon-news/get-arceus-and-darkrai-in-pokemon-brilliant-diamond-and-pokemon-shining-pearl)
- Black 2/White 2 chương 11 sửa trình tự hợp thể Kyurem và Ghetsis. Ultra Sun/Ultra Moon chương 1 sửa tuyến gặp Hau và Nebby. Ultra Moon chương 3, 4, 8 sửa Hala, Mantine Surf, Araquanid và Acerola. [Bản ghi mở đầu Ultra Sun](https://www.youtube.com/watch?v=8-pxJ5JqBqw)
- Isle of Armor chương 4 có thêm mốc đi dạo và League Card hiếm của Honey. Vẫn còn các chi tiết Diglett theo vùng và phần thưởng phụ cần đối chiếu. [Bản ghi mốc cuối của Honey](https://www.youtube.com/watch?v=j7vRGfYQQ5A)

Những hồ sơ chờ lâu nhất gồm các phần chưa đủ nguồn ở Green/Blue Nhật, Ultra Necrozma và vật cưỡi theo bản, điều kiện các Plate và Daybreak, tuyến Cresselia–Darkrai và mốc mở Slate.

Phiên 2026-12-03 tiếp tục từ HEAD `04610cc`. Cây làm việc ban đầu sạch. Bộ hồ sơ ngày 2026-12-02 được giữ nguyên ngoài Git và được dùng để đối chiếu định danh, hash cũ, biên nhận và các plan đã duyệt. Phiên này sử dụng ba tác nhân nghiên cứu cùng một điều phối viên.

## Dữ kiện đã đối chiếu

- **Let’s Go Pikachu và Eevee**. Chương 3 sửa *Cascading Badge* thành *Cascade Badge* và đặt Brock trước Route 3 và Mt. Moon. Chương 2, 4 sửa các đoạn giao Parcel, Viridian Forest, Bill, Route 5 và Underground Path. Hậu truyện bổ sung giới hạn trận Mewtwo, màn bắt riêng, ngoại lệ của Master Trainer và điều kiện thách đấu Red. [Bản ghi chơi Let’s Go Eevee](https://www.youtube.com/watch?v=yuohU0Aixtg) · [Kanto chính thức](https://pokemonletsgo.pokemon.com/en-us/kanto-region/)
- **Hoenn và Kalos**. Kiểm lại Ruby, Sapphire, Alpha Sapphire và các đoạn trọng yếu X/Y. Sửa luồng Cave of Origin, Sootopolis, Elite Four, Battle Tower, vị trí các sự kiện của Sapphire và những điều kiện dùng HM. Dữ kiện hai bản Ruby/Sapphire được nghiên cứu chung khi cùng cơ chế, sau đó áp vào từng bản phù hợp. [Bản ghi chơi Ruby](https://www.youtube.com/watch?v=QMIyD-rN1gs)
- **Sinnoh gốc và Galar**. Sửa đội hình và phần thưởng, luồng truyện, điều kiện dùng HM, các mốc hậu truyện Diamond/Pearl và những đoạn có chứng cứ trong Sword/Shield. DLC Galar có thêm nhánh tùy chọn đã đối chiếu trong Isle of Armor và Crown Tundra. Các phép hoán vị Sword 6–9 thuộc hồ sơ biên tập riêng.
- **Green và Blue Nhật**. Mỗi bản có 15 chương vi và 15 chương en. Chứng cứ ghim theo bản game, gồm Cerulean Cave, Safari Zone, trao đổi NPC và Game Corner. Bộ chọn walkthrough thêm hai phạm vi riêng và giữ định danh `blue` cho bản quốc tế. [Green](https://github.com/Narishma-gb/pokegreen) · [Blue Nhật](https://github.com/Narishma-gb/pokeblue)
- **DLC Paldea và Lumiose**. Bổ sung Perrin và Bloodmoon Ursaluna, Ogre Clan, Pokémon Paradox theo bản và Meloetta. Mega Dimension chương 4 thêm các nhiệm vụ phụ 191–196 và EX3. [Bản ghi Perrin](https://www.youtube.com/watch?v=vyx6fj50ytU) · [Meloetta](https://www.youtube.com/watch?v=9GoR13kevT8) · [Mega Dimension](https://www.youtube.com/watch?v=KfPPmPZe2lQ) · [EX3](https://www.youtube.com/watch?v=OyLnnOwKKdU)

## Phạm vi bằng chứng

Hồ sơ `~/.local/state/pokedex-batch2d-preview/resume-20261203/per-chapter.json` ghi từng game, ngôn ngữ, vị trí, tựa, nguồn, ID CMS và preview, trạng thái và hash. Trạng thái sửa dữ kiện theo mục tiêu chỉ áp dụng cho những chi tiết đã rà. Kết quả ở hồ sơ cũ được giữ theo hash riêng. Độ phủ đội hình huấn luyện viên, hệ vật phẩm, hoạt động tùy chọn và khác biệt phiên bản theo từng chương vẫn cần hoàn tất.

Hồ sơ tác nhân ở `~/.local/state/pokedex-batch2d-preview/independent/hoenn-kalos`, `independent/japan` và `independent-sinnoh-galar`. Các bảng kiểm và plan trong thư mục `resume-20261203` là bằng chứng chạy thực tế.

Lượt bổ sung kiểm thêm Red/Blue/Yellow quốc tế, Emerald, Omega Ruby và Platinum. Sửa 52 vị trí vi/en, gồm đối thủ trên S.S. Anne và tại Silph Co., Lift Key, trao đổi NPC, Old Sea Map, League và Delta Episode, các câu đố Regi, trận Barry cuối và điều kiện theo tuyến Heatran. `per-chapter.json` ghi nguồn cho từng bản; báo cáo Kanto ở `independent/kanto`. [Tổng hợp số lượng và giới hạn](WALKTHROUGH_ACCEPTANCE_REPORT.md)
