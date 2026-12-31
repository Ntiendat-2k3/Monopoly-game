# Cấu trúc code: Bến Đèn 3D · Cypherpunk

> Cập nhật: 24-12-2026 (CN-26, đợt E). Ai thêm module thì sửa file này trong cùng nhánh.

<!--
`/qt-code-md` viết lại phần ngoài khối tay khi làm mới.
Khối tay nằm giữa hai dòng chú thích HTML "tay" và "/tay" (mục 7): phần người dùng viết tay, skill giữ nguyên, không ghi đè.
Yêu cầu, chức năng, lộ trình nằm ở docs/wiki.md, không ở đây.
-->

## 1. Cây thư mục
```
.
├── apps/
│   ├── web/                       @benden/web: Vite, React 19, R3F 9, three r187
│   │   ├── src/App.tsx            chọn màn (đăng nhập, màn đầu, phòng); load.ts (gói nào tải lúc nào)
│   │   ├── src/Game.tsx           mọi thứ trong phòng: ghép màn trong ván, diễn lại lần tung (`usePlayback`), khi nào camera phóng vào ô, nút của từng bước
│   │   ├── src/BoardFrame.tsx     nạp gói 3D (`load.ts` chọn `board/Scene.tsx` hay `board-v2/Scene.tsx`), thông báo ở chỗ bàn, dựng lại khi mất ngữ cảnh WebGL
│   │   ├── src/perf.ts            số đo tải và khung hình; MeterPanel.tsx là bảng đo, hiện khi mở `?do=1`
│   │   ├── src/board/             cảnh 3D: Frame.tsx (Canvas, camera, quân, cốc, chủ ô; dùng chung cho v1 và v2), Scene.tsx (phần nhìn v1), growing.ts (nhà mọc, thu, dịch chỗ), ambient.ts (nhịp nền 30 khung), Meter.tsx (đếm khung), pose.ts (chỗ đứng khi đi, hướng xúc xắc), layout.ts (toạ độ ô, nhãn, quân, màu khu, huy hiệu chủ ô), placement.ts (cấp lô → chỗ đứng công trình), Buildings.tsx (dãy nhà con, khách sạn, hiệu ứng), Scenery.tsx (mô hình ô, bến cảng), fade.ts (làm mờ khi che quân), Fallback.tsx (khối thay khi tải lỗi), Board.tsx (ô, dải màu, viền chọn), Labels.tsx (nhãn ô HTML), LabelTracker.tsx (đặt nhãn theo góc nhìn), View.tsx (góc nhìn, vừa khung), Tokens.tsx (quân cờ, đi từng ô), Dice.tsx (cốc xóc và xúc xắc), Cup.tsx (hình cốc, đĩa), motion.ts (so hai trạng thái ra lần tung, đường đi, tiếng cần phát), omens.ts (chuyện lớn trong ván cho cảnh nền hưởng ứng, chỉ v2 nghe), Owners.tsx (vạch và huy hiệu chủ lô)
│   │   ├── src/board-v2/          phần nhìn v2, mặc định từ CN-33; `?v2=0` hay Tuỳ chọn › Hình ảnh thì dùng `board/` (CN-29): Scene.tsx (`prepare` tải chất liệu), shore.ts (bờ, cao độ, sóng: TypeScript và GLSL), rings.ts (lưới vòng), Ground.tsx, Water.tsx, Stage.tsx (nắng, phản chiếu), shared.ts (uniform, ảnh chung), pack.ts (đọc gói `.bin`), models.ts (đọc và gộp mô hình), materials.ts (vật liệu theo tên trong mô hình), townLayout.ts (chỗ đứng), Town.tsx, crown.ts (tán lá), contact.ts (bóng tiếp đất), Buildings.tsx và homes.ts (nhà, khách sạn), tileLayout.ts (mô hình ở ô), PoliceCar.tsx; rồng (CN-32): dragonPose.ts (chỗ ngủ, dựng cổ, trườn khỏi mỏm cát), dragonSwim.ts (ngủ, gầm, lặn, lên hồ, quấn hải đăng), dragonShape.ts (dựng hình), dragonSkin.ts (vật liệu, uốn thân), dragonSpray.ts (bọt, sương, ngọc, tiền), dragonBreath.ts (hơi thở), Dragon.tsx
│   │   ├── src/board-sky/         cảnh đảo bay (CN-41), gói riêng tải từ vòng 20 (`board-v2/skyPack.ts`): pack.ts (cửa vào), SkyShow.tsx (nghe `omens`, dựng từng phần), direct.ts (nhịp các cảnh), show.ts (số đang diễn), SkyView.tsx (máy quay phối cảnh), Beasts.tsx (rồng mẹ, chín rồng trụ, xích), legs.ts, flight.ts, wings.ts, kid.ts và Kids.tsx (rồng con, rồng cai ngục), Garden.tsx, brook.ts, Sky.tsx, Air.tsx, Burst.tsx, Coins.tsx
│   │   ├── src/board-tet/         cảnh map Tết (CN-42), gói riêng tải từ vòng 20: pack.ts (cửa vào), TetShow.tsx (nghe `omens`, đổi cảnh theo ngày), build.ts (dựng cả làng, mỗi nhịp một phần), days.ts (vật của từng ngày), show.ts (cảnh đang diễn), Film.tsx (máy quay), Mood.tsx (trời, nắng, đèn), kit.ts (lớp cảnh, bóng), matter.ts (vật liệu chung), models.ts (đọc `tet.bin`, ba bản chi tiết), ground.ts, yard.ts, homes.ts, lamps.ts (nền, sân hội, phố, đèn), lions.ts, parade.ts (lân, sư tử, rồng, kiệu), money.ts, fireworks.ts, air.ts
│   │   ├── src/Home.tsx           màn đăng nhập, màn đầu (Chơi tiếp, Tạo phòng mới), chữ lỗi vào phòng
│   │   ├── src/TilePanel.tsx      thông tin ô đang chọn, danh sách chọn ô
│   │   ├── src/LogPanel.tsx       nhật ký tiền
│   │   ├── src/settings.ts        tùy chọn trên máy này (giảm chuyển động, âm thanh)
│   │   ├── src/Hud.tsx            thẻ đối thủ, thẻ của mình, nhân vật nói, thẻ báo việc vừa xảy ra; Decide.tsx (thẻ mua, xây, mua lại), Overlays.tsx (cai ngục, bốn lá úp), Bag.tsx (balo), Land.tsx (Đất của tôi, chọn chỗ hội chợ, bán để trả nợ), Trade.tsx (màn giao dịch), text.ts (câu ghi thẳng việc), voice.ts (chọn lời hài hước), lines.ts (mọi lời thoại kèm câu đọc), talk.ts (phát giọng nói)
│   │   ├── src/Portrait.tsx       chân dung, hình lớn, hình tách lớp từ `assets/nhan-vat`; moods.ts (việc trong ván → nét mặt, tiền bay)
│   │   ├── src/sound.ts           tiếng hiệu ứng tổng hợp bằng Web Audio; riêng tiếng rồng gầm và pháo hoa là tệp ghi âm ở `assets/am-thanh/`
│   │   ├── src/Pause.tsx          dải tạm dừng, phiếu, Lưu và tạm dừng, Bỏ cuộc
│   │   ├── src/Lobby.tsx          phòng chờ: ghế, chọn nhân vật, Sẵn sàng; Rules.tsx (màn Luật chơi, mọi con số đọc từ `packages/rules`)
│   │   ├── src/characters.tsx     màu, hình, huy hiệu của bốn nhân vật
│   │   ├── src/net/auth.ts        phiên Supabase, chế độ thử theo `?name=`
│   │   ├── src/net/useGame.ts     kết nối Colyseus, tạo / vào phòng theo mã, nối lại, gửi lệnh
│   │   ├── src/assets/models/     GLB dùng trong game, nạp bằng `?url` (nha/con-<khu>.glb, nha/<số ô>-5.glb)
│   │   ├── src/assets/v2/         gói ảnh của v2, sinh bằng `node art/source/v2/goi.mjs`
│   │   ├── e2e/                   Playwright, 2 người chơi
│   │   └── playwright.config.ts   tự bật server và web, dùng Edge
│   └── server/                    @benden/server: Colyseus 0.18
│       ├── src/index.ts           tạo kho lưu, defineServer + listen, `GET /games/mine`, dựng lại ván chưa kết thúc
│       ├── src/e2e.ts             máy chủ cho Playwright: như index.ts, thêm cổng 2568 để dựng sẵn tình huống
│       ├── src/env.ts             kiểm biến khi chạy thật, thân của `GET /health`
│       ├── src/auth.ts            xác minh token Supabase (`jose`), chế độ thử `dev:<tên>`
│       ├── src/lobby.ts           ghế đầu ván `newPlayer`, về phòng chờ `resetToLobby`
│       ├── src/seats.ts           luật nhận ghế `decideJoin`
│       ├── src/GameRoom.ts        xử lý lệnh, hàng đợi lệnh, ghi rồi mới phát, giữ ghế, khôi phục ván
│       ├── src/state.ts           state schema Colyseus, `newGameState()`
│       ├── src/save.ts            bản lưu cả ván (`encodeSave`, `decodeSave`, `applySnapshot`)
│       ├── src/economy.ts         chỉ số kinh tế của ván (`trackEconomy`), nằm trong bản lưu
│       ├── src/sim/               mô phỏng cân bằng (`pnpm mo-phong`): game.ts (một ván máy chơi), board.ts (thử mức giá), report.ts, run.ts
│       ├── src/store.ts           lưu PostgreSQL (`PgStore`) hoặc không lưu (`MemoryStore`)
│       └── src/schema.sql         bảng `games`, `commands`
├── packages/
│   ├── rules/                     @benden/rules: luật thuần TS (BOARD, giá, lượt, thuê, xây, mua lại, hội chợ, thẻ, nợ, giao dịch), Vitest
│   └── protocol/                  @benden/protocol: Command, CommandResult, GameSnapshot, PROTOCOL_VERSION
├── art/
│   ├── source/font/               Fredoka.ttf gốc, giấy phép, build.py thêm chữ tiếng Việt và xuất `apps/web/src/assets/fonts/fredoka-vi.woff2`
│   ├── source/modelkit.py         bộ dựng khối, vật liệu, xuất GLB dùng chung cho các script mô hình
│   ├── source/{buildings,scenery}/  build.py và file .blend nó sinh ra; GLB ở export/ cùng tên
│   ├── source/cypherpunk/         Cypherpunk.blend, ảnh render, README mô hình (không ghi đè)
│   └── export/cypherpunk/         GLB xuất từ Blender
├── docs/
│   ├── wiki.md                    yêu cầu: YC, CN, BR, Q-xx, lộ trình
│   ├── code.md                    file này
│   └── chuc-nang/CN-xx-<slug>/    spec.md, plan.md của từng chức năng
├── scripts/quy-trinh/             soat-ac.mjs (soát AC), ten-branch.mjs (tên branch)
├── .claude/
│   ├── quy-trinh.json             cấu hình quy trình: nhánh gốc, loại kiểm tự động, mẫu todo, lệnh
│   ├── quy-trinh/                 quy-tac-chung.md, mau/ (khuôn wiki, spec, plan, code.md, tóm tắt nhánh)
│   ├── skills/qt-*/               skill quy trình: qt-wiki, qt-code-md, qt-spec, qt-plan, qt-code
│   └── settings.json              plugin skill: web-engines, router
├── .github/workflows/kiem-tra.yml CI: typecheck, test, build, soát AC (có PostgreSQL service)
├── docker-compose.yml             PostgreSQL 17 cho máy phát triển (`docker compose up -d db`)
├── .env.example                   `DATABASE_URL`
├── railway.json                   máy chủ trên Railway: lệnh chạy, `/health`, file nào đổi thì triển khai lại
├── vercel.json                    web trên Vercel: lệnh build, thư mục ra, cache `/assets/*`
└── .mcp.json                      MCP dùng chung: blender, playwright
```

## 2. Module ↔ chức năng
| Module / thư mục | Chức năng (CN) | Ghi chú |
| --- | --- | --- |
| `packages/rules/src/board.ts` | CN-26, CN-02, CN-03, CN-05 | Bản đồ 40 ô (`pathOf(broken)` là đường 48 ô khi đảo đã vỡ, CN-39; tên, câu đùa, giá, sáu mức thuê), khu, phí xây, `advance()`, `purchase()` |
| `packages/rules/src/takeover.ts` | CN-27 | Giá mua lại, khi nào được mua lại |
| `packages/rules/src/clock.ts`, `apps/web/src/turnClock.ts`, `says.ts`, `Tip.tsx` | CN-28 | Thời gian nghĩ mỗi việc; đồng hồ, báo lượt; câu trêu (thêm câu thì sửa cả `SAY_LINES`); mẹo ván đầu. Máy chủ ở `GameRoom.ts` mục "Đồng hồ lượt". E2E đặt giờ 10 phút, tắt tự kết thúc lượt và mẹo |
| `packages/rules/src/ending.ts`, `apps/web/src/EndScreen.tsx`, `shareEnd.ts` | CN-28 | Tổng tài sản, xếp hạng, danh hiệu (lời ở `voice.ts`); màn kết thúc, ảnh khoe vẽ bằng canvas: đổi hình màn thì sửa cả ảnh. Số liệu cả ván cộng ở `apps/server/src/log.ts` |
| `packages/rules/src/festival.ts` | CN-26 | Hội Chợ Quẩy: được chọn ô nào, hội chợ còn hay hết khi ô đổi chủ |
| `packages/rules/src/rent.ts` | CN-04, CN-24, CN-26 | Tính thuê (đất, bến xe, công ty theo điểm tung, hội chợ, hệ số theo vòng), trả thuê không âm |
| `packages/rules/src/signal.ts` | CN-06 | Ra khỏi Mất tín hiệu: trả phí, tung tìm đôi tối đa 3 lần, trượt lần ba trả phí rồi đi |
| `packages/rules/src/cards.ts` | CN-07 | Hai bộ thẻ Hên Xui, Trời Ơi, mỗi bộ 16 lá: xáo, chọn 1 trong 4 lá trên cùng, xáo lại, tác dụng, Thẻ thông hành |
| `packages/rules/src/debt.ts` | CN-08 | Bán nhà và đất (giá theo vòng: 2/3, từ lúc thuê tăng thì đủ giá), giá trị thanh lý, trả ngay / mở nợ / phá sản, chia tài sản khi phá sản, người thắng |
| `packages/rules/src/dragon.ts` | CN-37, CN-38 | Rồng tặng tiền mỗi 5 vòng, đòi cống mỗi 6 vòng, số tiền nhân theo `rentFactor`, cống bằng `TRIBUTE_CUT` lần mức tặng; đổi số thì chạy `pnpm mo-phong`; máy chủ gọi trong `newRound` |
| `packages/rules/src/happenings.ts` | CN-38 | Tên trộm, vali dạt bờ, bão, bà con thương: vòng nào có gì, ai được mất |
| `packages/rules/src/rift.ts` | CN-39 | Đảo vỡ bốn: vòng nào chìm, tám ô khe (mã 40–47) và luật của chúng. Hỏi tên ô thì dùng `tileAt()`, `BOARD` chỉ có 40 ô đất liền |
| `packages/rules/src/gift.ts` | CN-36 | Mức lì xì và điều kiện được lì xì |
| `packages/rules/src/loan.ts` | CN-35 | Vay nợ: lãi, hạn, mức ngân hàng cho vay, ô làm tin (`pledgedTiles`, `freeHoldings`), khoản tới hạn, nợ khi có người ra khỏi ván; web dùng lại để tính trước số phải trả |
| `packages/rules/src/trade.ts` | CN-09, CN-23, CN-34 | Kiểm và áp đề nghị giao dịch (đất kèm nhà, bến xe, công ty, CR, Thẻ thông hành), thời gian chờ 30 giây; giá từng ô và khoản bù trừ (`tradeNet`); `suggestTrades` gợi ý giao dịch để đủ khu (web và mô phỏng dùng chung) |
| `packages/rules/src/build.ts` | CN-05 | Luật xây: chỉ ở ô mình đang đứng, tối đa 2 cấp mỗi lần, `Levels` |
| `packages/rules/src/info.ts`, `apps/web/src/TilePanel.tsx`, `board/View.tsx`, `board/Labels.tsx`, `settings.ts` | CN-15 | `tileInfo`; bảng thông tin ô, góc nhìn, nhãn ô, giảm chuyển động (CN-19 đọc cùng `useReduceMotion`) |
| `apps/server/src/log.ts`, `apps/web/src/LogPanel.tsx` | CN-15 | `addLog`, `LOG_LIMIT`; câu chữ của nhật ký |
| `packages/rules/src/pause.ts`, `apps/web/src/Pause.tsx` | CN-12 | Lý do tạm dừng, kết quả phiếu, ai được cho rời ván; giao diện. Phần máy chủ ở `GameRoom.ts` mục "Vắng, tạm dừng, rời ván" |
| `packages/rules/src/bot.ts` | CN-13 | Bot chọn việc gì (`botMove`), ai được bật bot (`canUseBot`). Phần máy chủ ở `GameRoom.ts` mục "Bot thay tạm" |
| `apps/server/src/sim/` | CN-22 | Máy tự chơi để đo cân bằng; dùng hàm luật chung nhưng viết lại thứ tự bước của `GameRoom`, đổi thứ tự bước thì sửa cả hai. Kết quả: `docs/can-bang-kinh-te.md` |
| `packages/rules/src/lobby.ts`, `apps/server/src/lobby.ts`, `apps/web/src/Lobby.tsx`, `characters.tsx` | CN-20 | Nhân vật, điều kiện bắt đầu, dựng lại phòng chờ, màn phòng chờ, màu và hình huy hiệu (CN-14 thêm tranh) |
| `packages/rules/src/turn.ts` | CN-02 | Tiền đầu, lương, chọn người đi trước, một lần tung trong lượt |
| `packages/protocol/src/index.ts` | CN-01, CN-02, CN-03, CN-04 | Mọi CN có lệnh mới đều sửa file này |
| `apps/server/src/GameRoom.ts` | CN-01 … CN-12, CN-20 | Lệnh, hẹn giờ, vào ra phòng chạy lần lượt (`enqueue`), ghi rồi mới phát (`commit`), mã ghế `seatOf(client)`, nhận ghế theo tài khoản (`onAuth`, `onJoin`, `accounts`), trả ghế đang giữ cho kết nối mới (`holds`); Lệnh `orderRoll`, `roll`, `buy`, `decline`, `build`, `skipBuild`, `takeOver`, `declineTakeOver`, `pickFestival`, `payDebt`, `payJail`, `useCard`, `endTurn`, `proposeTrade`, `acceptTrade`, `declineTrade`, `cancelTrade`, nợ và phá sản, tự thu thuê, chống trùng, giữ ghế 90 giây |
| `apps/web/src/net/useGame.ts` | CN-01, CN-02, CN-03, CN-10, CN-11 | Tạo phòng hay vào theo mã (`GameTarget`) kèm token; nối lại bằng token theo phòng trong `sessionStorage`; mã ghế theo tin `seat`; lỗi vào phòng `joinError` |
| `apps/server/src/auth.ts`, `seats.ts`, `roomCode.ts`, `apps/web/src/net/auth.ts`, `apps/web/src/Home.tsx` | CN-11 | Đăng nhập Supabase, luật nhận ghế, màn đăng nhập và màn đầu |
| `apps/server/src/state.ts` | CN-01 … CN-10 | State schema Colyseus (tách khỏi `GameRoom.ts` ở CN-10) |
| `apps/server/src/save.ts`, `store.ts`, `schema.sql` | CN-10 | Bản lưu cả ván, kho PostgreSQL, bảng `games`, `commands` |
| `apps/web/src/App.tsx`, `load.ts`, `index.html` | CN-11, CN-17 | Chọn màn và thứ tự tải các gói. `App.tsx`, `Home.tsx`, `net/auth.ts` nằm trong gói đầu: không import `Game.tsx`, SDK Colyseus hay three từ đây |
| `apps/web/src/Game.tsx`, `Hud.tsx`, `index.css` | CN-01, CN-02, CN-03, CN-04, CN-11, CN-25 | px trong `index.css` là px của bản mẫu (dọc 390 × 844, ngang 1440 × 900), cả khung phóng theo `--k` do `useScreen` đặt |
| `apps/web/src/Tribute.tsx`, `board/acts.ts`, `board/Happenings.tsx` | CN-38 | Bảng góp cống; hàng đợi cảnh lúc sang vòng (thêm chuyện mới thì thêm vào `actsOf`); trộm, vali, bão trên bàn |
| `packages/rules/src/ghost.ts`, `apps/web/src/Haunt.tsx`, `board/Ghosts.tsx` | CN-40 | Ma cháy túi: vùng ám, ai mất tiền cho ai, khả năng trúng; bảng Đi ám; ma, khói và cảnh hù. Ai là ma: `isGhost` ở `board/acts.ts`, `GameRoom.ghosts()` |
| `packages/rules/src/sky.ts`, `apps/web/src/Sky.tsx`, `board/SkyTiles.tsx`, `board/skyShow.ts` | CN-41 | Đảo bay: ô mây 48–55, ô sen 56–67, trứng, rồng con, Chúc Phúc, khóa, Nguyệt Thực; bảng chọn; mặt ô; độ dài các cảnh. Đổi độ dài lúc bay lên hay trứng nở thì sửa cả `LIFT_MS`, `HATCH_MS` ở `GameRoom.ts` |
| `apps/web/src/board-sky/`, `board-v2/holy.ts`, `board-v2/Sinking.tsx` | CN-41 | Cảnh trên trời. `holy.ts` sửa `ShaderLib` của three: vật liệu muốn đổi theo thánh quang thì khai `defines` `HOLY` (kèm `RIENG` giữ màu, `MATO` mặt ô, `DAT` đất, `TROI`; `VO` 1 hay 2: rơi theo góc đảo; `KHE`: khoét khe suối). Không thêm đèn hay sương vào cảnh giữa ván: mọi vật liệu phải biên dịch lại, trang đứng vài giây; sương đã gắn sẵn ở `board-v2/Stage.tsx`, chỉ đổi số |
| `packages/rules/src/tet.ts` | CN-42 | Map Tết: ngày của từng vòng (`tetDay`), tiền góp đèn, giao thừa, dâng lễ, mừng lân, lì xì; đổi số thì chạy `pnpm mo-phong --dao tet` |
| `apps/web/src/board-tet/`, `board/fold.ts`, `board/lens.ts` | CN-42 | Cảnh Tết; các ô bay từ bàn vuông sang chữ U (`fold.ts`, phép dời chung ở `board-v2/split.ts`); máy quay phối cảnh dùng chung với đảo bay (`lens.ts`). Vật liệu mới của cảnh phải qua `matter()` (có `FIXED`), không thì bị kéo theo lúc ô bay. Nhìn cả bàn thì mọi vật đổi sang bản nhẹ hơn một bậc (`thinner`); trần: 400.000 tam giác, mức Thấp 250.000 |
| `apps/web/src/stage.ts` | CN-19 | Ván đang cho người chơi thấy: đi sau máy chủ tới khi quân dừng (`stagedOf`), tiền theo từng cảnh (`purseAfter`). Trong `Game.tsx` đọc `snapshot`; chỉ quân, xúc xắc, đồng hồ, lá vừa lật đọc `live` |
| `apps/server/src/limits.ts`, `random.ts` | CN-21 | Giới hạn số lần gọi theo địa chỉ mạng, cửa vào phòng; số ngẫu nhiên an toàn (luật nhận qua `GameRoom.random`, test thay ở đó) |
| `apps/web/src/Social.tsx` | CN-36 | Bảng chỉ mặt (lá mới), bảng Lì xì; câu lì xì ở `says.ts` |
| `apps/web/src/Loans.tsx` | CN-35 | Bảng Vay nợ (sổ nợ, hỏi vay), thẻ trả lời lời hỏi vay, xin khất, năn nỉ |
| `apps/web/src/voice.ts`, `text.ts`, `Trade.tsx` | CN-25, CN-09, CN-23 | Lời đùa chỉ ở `lines.ts`, sửa lời thì chạy lại `pnpm thu-giong` (cần `uv`, đọc bằng VieNeu-TTS ngay trên máy, lần đầu tải chừng 1 GB; giọng từng người ở `scripts/giong-noi/giong.ts`; thêm `--kiem` để chỉ kể câu thiếu); nút, số tiền, lý do ghi thẳng ở `text.ts` (BR-CN25-01) |
| `apps/server/src/env.ts`, `railway.json`, `vercel.json` | CN-21 | Kiểm biến bản thật, cấu hình triển khai |
| `apps/web/src/BoardFrame.tsx`, `perf.ts`, `MeterPanel.tsx`, `board/Frame.tsx`, `board/Meter.tsx`, `apps/server/src/economy.ts` | CN-17 | File ngoài `board/` không import three, kể cả gián tiếp, để màn đầu nhẹ |
| `apps/web/src/sound.ts` | CN-19 | Thêm tiếng mới: thêm vào `Sound` ở `motion.ts`, rồi vào `schedule` |
| `apps/web/src/board/surf.ts` | CN-19 | Giờ của con sóng to vỗ bờ: tiếng và bọt (`uSwell`) cùng đọc; hẹn giờ ở `useSurf` trong `Game.tsx` |
| `apps/web/src/board/lake.ts`, `board-v2/dragonRise.ts` | CN-37 | Màn rồng giữa hồ: đổi nhịp thì sửa các mốc giây ở `lake.ts`, đường đi (`dragonSwim.ts`), hiệu ứng, tiếng, thẻ báo, camera cùng theo; bot chờ hết cảnh nhờ `DRAGON_EXTRA_MS` ở `GameRoom.ts`, giờ góp cống cộng thêm `RISE_MS`; đổi độ dài thì sửa cả hai nơi. Omen `demand` giữ rồng đứng chờ tới khi có `snatch` hay `calm`. Rồng ghi `lake.clear`, `Dice` đọc để chìm và nổi |
| `apps/web/src/Portrait.tsx`, `moods.ts`, `art/source/nhan-vat/`, `art/source/cai-nguc/` | CN-06, CN-14, CN-25 | Việc mới cần nét mặt: thêm vào `PAYER_MOOD` ở `moods.ts`. Tài nguyên mới: ghi vào `docs/tai-nguyen.md` |
| `apps/web/src/board/` | CN-26, CN-14, CN-16, CN-19, CN-25 | `look.ts` (mức hình, màu chung), `Stage.tsx` (ánh sáng), `Board.tsx` và `TileFaces.tsx` (bàn, chữ in trên ô), `Island.tsx` cùng `islandShape.ts` (hòn đảo, biển, cảnh chuyển động; đường bờ là một hàm dùng chung cho lưới và shader, sửa thì sửa cả hai), `Town.tsx` cùng `townShape.ts` (thị trấn quanh hồ) và `propsShape.ts` (mô hình ở 18 ô không phải đất), `ride.ts` cùng `PoliceCar.tsx`, `PoliceChopper.tsx`, `chopper.ts` (đường nhựa, xe chở ra tù; đảo vỡ thì trực thăng, dựng bằng số, v2 dùng chung; `ride.ts` không được import three vì `motion.ts` dùng), `Festival.tsx` (dấu hội chợ), `Cup.tsx` và `Dice.tsx`, `Watchdog.tsx` cùng `pace.ts` (tự hạ mức hình), `View.tsx` (camera). Chỗ đứng và GLB công trình thuộc CN-16; `Owners.tsx` thuộc CN-03 và CN-14 |
| `apps/web/src/board/sinking.ts`, `board-v2/split.ts`, `board-v2/sink.ts` | CN-39 | Màn đảo chìm: mốc giây ở `sinking.ts`, đổi độ dài thì sửa cả `SINK_MS` ở `GameRoom.ts`. `split.ts` sửa `ShaderLib` của three, nên mọi vật liệu dựng sẵn tự chìm và dạt theo mảnh; vật đặt theo chỗ thật (`placeNow`, `onTileNow`: quân, trộm, vali, xúc xắc) phải `pinned` hình hoặc khai báo `FIXED`, không thì bị dời hai lần. Lưới gộp nhiều món thì qua `anchored`, mặt đất thì qua `cutApart`. Chạm ô khi đã vỡ nghe ở `Taps` trong `board/Board.tsx`. Đường nứt có hai bản, TypeScript và GLSL, ở `seam.ts` |
| `apps/web/src/board-v2/`, `apps/web/src/assets/v2/`, `art/source/v2/` | CN-29 → CN-33 | Import từ `board/`, không có chiều ngược lại. v2 vẽ qua phim ACES: vật liệu tự sáng dùng chung phải đặt `toneMapped={false}`. Sóng và đường bờ có bản TypeScript lẫn GLSL sinh từ cùng bảng số ở `shore.ts`; đảo lớn vẫn theo `board/islandShape.ts` |
| `apps/web/e2e/` | nhiều CN | `helpers.ts` (mở hai trang, chọn thứ tự, `openGame` dựng sẵn tình huống); `buy.spec.ts` (thẻ mua, xây, mua lại), `land.spec.ts` (Đất của tôi, trả nợ, giao dịch), `festival.spec.ts`, `mobile.spec.ts` (bố cục), `performance.spec.ts`; `buildings.spec.ts`, `motion.spec.ts`, `voice.spec.ts` và phần lớn `portraits.spec.ts` không mở trình duyệt |
| `art/`, `apps/web/src/assets/models/` | CN-16 | |
| `scripts/quy-trinh/`, `.claude/quy-trinh/`, `.claude/skills/qt-*` | (chưa có CN) | Công cụ quy trình, không phải tính năng game |

## 3. Quy ước đặt file
| Loại | Đặt ở | Ví dụ |
| --- | --- | --- |
| Luật | `packages/rules/src/<chủ đề>.ts`, xuất lại ở `src/index.ts` | `board.ts` |
| Test luật | Cạnh file luật, `<chủ đề>.test.ts`, Vitest `describe` / `it` | `packages/rules/src/board.test.ts` |
| Test phần thuần của web | `pnpm --filter @benden/web test` (Vitest, `apps/web/src/**/*.test.ts`) |
| Test máy chủ | `apps/server/src/GameRoom.test.ts`: dựng thẳng tình huống hai người rồi gửi lệnh qua `messages`, không mở cổng; tên test mang `CN-xx/AC-yy` | `CN-08/AC-21` |
| Kiểu lệnh, sự kiện, state công khai | `packages/protocol/src/index.ts` | `Command`, `GameSnapshot` |
| Xử lý lệnh | `apps/server/src/GameRoom.ts`, trong `messages = { <type>: … }` | `roll` |
| Cảnh 3D | `apps/web/src/board/*.tsx` | `Board.tsx`, `Tokens.tsx` |
| Hằng số bố cục bàn | `apps/web/src/board/layout.ts` | `OWNER_BADGE_RADIUS` |
| Kết nối mạng phía web | `apps/web/src/net/` | `useGame.ts` |
| E2E | `apps/web/e2e/<luồng>.spec.ts`, Playwright | `two-players.spec.ts` |
| GLB | `apps/web/src/assets/models/<bộ>/<tên>.glb` | `nha/14-5.glb` |
| Spec, plan | `docs/chuc-nang/CN-xx-<slug>/` | |
| Tên test làn Vừa, Lớn | Chứa `CN-xx/AC-yy` | `it('CN-02/AC-01: qua ô 00 nhận 200 CR', …)` |

## 4. Helper dùng lại được
| Helper | File | Dùng khi |
| --- | --- | --- |
| `BOARD`, `DISTRICTS`, `lotsIn()` | `packages/rules/src/board.ts` | Cần danh sách ô, khu, lô trong khu |
| `advance(position, steps)` | `packages/rules/src/board.ts` | Đi quân, biết có qua ô nhận lương không |
| `MAX_HOUSES_PER_LOT`, `HOTEL_LEVEL`, `MAX_BUILD_PER_VISIT` | `packages/rules/src/board.ts`, `build.ts` | Giới hạn công trình |
| `START_CREDITS`, `SALARY`, `MAX_DOUBLES`, `SIGNAL_LOST_TILE` | `packages/rules/src/turn.ts` | Tiền đầu, lương, luật đôi |
| `resolveOrder()`, `turnOrder()`, `takeRoll(p, dice)` | `packages/rules/src/turn.ts` | Chọn người đi trước, xếp lượt, xử lý một lần tung |
| `priceOf(tileId)`, `purchase(credits, tileId)` | `packages/rules/src/board.ts` | Giá mua đất, bến xe, công ty; mua không cho âm |
| `investedIn()`, `takeOverPrice()`, `canTakeOver()` | `packages/rules/src/takeover.ts` | Tiền đã bỏ vào ô; giá mua lại |
| `canPickFestival()`, `festivalChoices()`, `festivalAfter()` | `packages/rules/src/festival.ts` | Chọn chỗ mở hội chợ |
| `rentOf({ tile, owners, levels, round, diceTotal, festival })`, `rentFactor(round)`, `RENT_STEPS` | `packages/rules/src/rent.ts` | Thuê phải trả khi đứng ô có chủ, `null` khi ô vô chủ; web dùng lại để ghi tiền khách trả |
| `payToLeave(credits)`, `rollWhileLost(p, dice)`, `refuseFine(credits)`, `SIGNAL_FEE`, `REFUSE_FINE`, `MAX_SIGNAL_TRIES`, `TRANSFER_TILE` | `packages/rules/src/signal.ts`, `turn.ts` | Ra khỏi Mất tín hiệu; `takeRoll` đưa ô 30 ra ô 10 và trả `reason` |
| `CARDS`, `newDecks`, `pickCard`, `CARD_CHOICES`, `returnCard`, `shuffle`, `cardAmount`, `cardMove`, `cardLot`, `isPass`, `usePass`, `deckOf`, `DECK_NAMES` | `packages/rules/src/cards.ts` | Hai bộ thẻ; `random` do máy chủ truyền vào |
| `checkSales`, `saleValue`, `houseSaleValue`, `landSaleValue`, `liquidationValue`, `settleCharge`, `bankrupt`, `winnerOf`, `Holdings`, `Sale` | `packages/rules/src/debt.ts` | Bán để trả nợ (CN-08); máy chủ gọi khi thu tiền, web dùng lại để tính còn thiếu bao nhiêu |
| `checkTrade`, `applyTrade`, `TradeOffer`, `TradeSide`, `TradeAssets`, `tradeNet`, `TRADE_COUNTERS`, `TRADE_TIMEOUT_MS` | `packages/rules/src/trade.ts` | Giao dịch (CN-09); server kiểm khi gửi và khi đồng ý, web dùng lại để tắt nút Gửi đề nghị |
| `checkBuild({…})`, `levelOf(levels, tileId)`, `buildCostOf(tileId)`, `BUILD_COST` | `packages/rules/src/build.ts`, `board.ts` | Xây 1 hoặc 2 cấp ở ô đang đứng: trả cấp mới và phí, hoặc `reason` |
| `tilePlacement(id)`, `onTile(id, along, out)` | `apps/web/src/board/layout.ts` | Tâm, hướng, kích thước của ô; điểm bất kỳ trên ô (dọc cạnh bàn, ra mép ngoài) |
| `tokenPlacement(tile, slot, count)`, `ownerBadgePlacement(id)` | `apps/web/src/board/layout.ts` | Chỗ đứng của quân; chỗ huy hiệu của chủ |
| `DISTRICT_COLOR`, `DISTRICT_NAME`, `tileGroup()`, `STRIP_DEPTH` | `apps/web/src/board/layout.ts` | Tên và màu khu, đầu thẻ của mọi loại ô, dải nhà |
| `cr(n)` | `apps/web/src/text.ts` | Mọi số tiền hiện ra: "1.120 CR" |
| `characterStyle(id)` | `apps/web/src/characters.tsx` | Màu, hình huy hiệu, biệt danh, lời giới thiệu của nhân vật |
| `useScreen()` | `apps/web/src/settings.ts` | Màn dọc hay ngang, đặt tỷ lệ phóng `--k` |
| `encodeSave`, `decodeSave`, `stateFromSnapshot`, `applySnapshot`, `SaveData`, `SAVE_VERSION` | `apps/server/src/save.ts` | Ghi cả ván kèm phần chỉ máy chủ giữ; dựng lại hay đè state tại chỗ |
| `createStore()`, `GameStore`, `PgStore`, `MemoryStore` | `apps/server/src/store.ts` | Lưu lệnh và ảnh chụp trong một giao dịch; nạp ván chưa kết thúc |
| `createVerifier(env)` | `apps/server/src/auth.ts` | Xác minh token Supabase hay tài khoản thử |
| `decideJoin(input)` | `apps/server/src/seats.ts` | Ghế mới, ghế cũ, hay từ chối (`no-seat`, `room-full`) |
| `useSession()`, `getToken()`, `displayName()` | `apps/web/src/net/auth.ts` | Phiên đăng nhập và token gửi máy chủ |
| `useGame(target, name)` | `apps/web/src/net/useGame.ts` | Lấy snapshot, trạng thái kết nối, lỗi vào phòng, hàm gửi lệnh |
| `openTwoPlayers()`, `chooseOrder()`, `clickIfEnabled()` | `apps/web/e2e/helpers.ts` | E2E: mở hai trang, tung chọn thứ tự, bấm nút nếu đang bật |
| `openGame(browser, state)`, `stage(page, state)` | `apps/web/e2e/helpers.ts` | E2E: vào thẳng một tình huống (vị trí, chủ đất, số nhà, bước, nợ), ghi người chơi bằng tên |

## 5. Vùng dùng chung
Sửa một thứ ở đây thì nhiều module bị ảnh hưởng: việc chạm mục này ít nhất là làn Vừa.
| Thứ dùng chung | File | Vì sao chung |
| --- | --- | --- |
| `Command`, `CommandResult`, `GameSnapshot`, `PROTOCOL_VERSION`, `ROOM_NAME` | `packages/protocol/src/index.ts` | contract: server, `useGame.ts`, `Game.tsx`, `Tokens.tsx` |
| State schema `PlayerState`, `RentState`, `SignalState`, `CardState`, `FeeState`, `GameState` | `apps/server/src/state.ts` | contract: web đọc qua đồng bộ Colyseus |
| `BOARD`, hằng số công trình, luật lượt, thuê, xây, mua lại, hội chợ | `packages/rules/src/board.ts`, `turn.ts`, `rent.ts`, `build.ts`, `takeover.ts`, `festival.ts` | máy chủ, mô phỏng, `Decide.tsx`, `Land.tsx`, `layout.ts` |
| `tilePlacement`, `onTile` | `apps/web/src/board/layout.ts` | mọi thứ đặt trên ô: `Board.tsx`, `Tokens.tsx`, `Owners.tsx`, `placement.ts`, `View.tsx` |
| Quy ước mô hình (đế, gốc, trục, 3 vật liệu) | `art/`, `apps/web/src/assets/models/` | contract: `art/source/modelkit.py` xuất, `Buildings.tsx` nạp, `placement.ts` thu theo hệ số |
| `data-testid` | `apps/web/src/Game.tsx`, `Hud.tsx`, `Home.tsx`, `Lobby.tsx` | contract: e2e đọc |
| `SaveData`, bảng `games`, `commands` | `apps/server/src/save.ts`, `schema.sql` | contract: ván đã lưu; đổi cấu trúc thì tăng `SAVE_VERSION`; bản cũ đọc được hay không do `readableSave` (hiện nhận 9 và 10: bàn 24 ô không dựng lại được) |

Lập bằng graphify 0.9.130 (God Nodes trong code: `GameRoom`) cộng Grep nơi import.

## 6. Lệnh chạy và test
| Việc | Lệnh |
| --- | --- |
| Cài | `pnpm install` |
| Chạy server | `pnpm dev:server` (Colyseus, ws://localhost:2567) |
| Chạy web | `pnpm dev:web` (Vite, http://localhost:5173); mở hai tab `/?name=Kinh` và `/?name=Muc` |
| Typecheck | `pnpm typecheck` |
| Supabase | Dự án trên supabase.com (bật Google, Email; thêm `http://localhost:5173` vào Redirect URLs); đặt `SUPABASE_URL` cho máy chủ, `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY` cho web. Không đặt thì chế độ thử: tài khoản là `?name=` |
| PostgreSQL | `docker compose up -d db`, đặt `DATABASE_URL` (xem `.env.example`); không đặt thì máy chủ chạy không lưu |
| Test luật | `pnpm test` (Vitest); một file: `pnpm --filter @benden/rules exec vitest run src/<file>.test.ts` |
| E2E | `pnpm e2e` (Playwright, tự bật server và web; chạy tuần tự vì mọi người vào chung phòng đang mở; mặc định bằng hình cũ, `E2E_LOOK=v2` thì bằng hình mới) |
| Build | `pnpm build` |
| Mô phỏng cân bằng | `pnpm mo-phong --nguoi 4 --van 4000 --hat 1 [--khong-giao-dich] [--khong-vay] [--khong rong\|cong\|trom\|cua-troi\|bao\|ba-con\|…\|tat-ca] [--dao vo\|bay\|tet] [--sua dinh-xa-hoi.xay=0.8]` |
| Mô hình map Tết | Blender chạy `art/source/tet/xuat.py`, rồi `node art/source/tet/goi.mjs` ra `apps/web/src/assets/tet/tet.bin` (xem `art/source/tet/README.md`) |
| Đo hiệu năng trên máy thật | Mở `/?do=1` (cửa sổ ẩn danh để không dùng bộ nhớ đệm), tạo phòng, bấm Đo 10 giây hoặc Đo 30 phút, bấm Chép số đo |
| Xem chỉ số kinh tế | `select id, phase, data->'economy' from games where save_version >= 6 order by updated_at desc limit 20` trong PostgreSQL |
| Soát AC | `node scripts/quy-trinh/soat-ac.mjs [--plan \| --ma-tran] [CN-xx]` |
| Đồ thị code | `graphify update .` (không commit `graphify-out/`) |

| Biến môi trường | Mặc định | Dùng ở |
| --- | --- | --- |
| `PORT` | `2567` | `apps/server` |
| `DATABASE_URL` | trống (không lưu) | `apps/server`; test `store.test.ts` bỏ qua khi trống |
| `SUPABASE_URL` | trống (chế độ thử) | `apps/server`; xác minh token bằng `<url>/auth/v1/.well-known/jwks.json` |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | trống (chế độ thử) | `apps/web` |
| `VITE_SERVER_URL` | `http://<hostname>:2567` | `apps/web`; `pnpm build` bắt buộc có, thiếu thì dừng |
| `NODE_ENV` | trống | `apps/server`; `production` thì bắt buộc có `SUPABASE_URL` và `DATABASE_URL`, thiếu thì thoát |
| `PW_CHANNEL` | `msedge` | Playwright (`chrome` nếu muốn) |

Cần có: Node.js ≥ 22, pnpm 10, Edge hoặc Chrome cho e2e. Làm mô hình thì thêm Blender 5.3 và uv.

## 7. Ghi chú kỹ thuật
<!-- tay -->
### Kiến trúc

```
Trình duyệt (apps/web)                      Máy chủ (apps/server)
┌──────────────────────────┐   WebSocket   ┌──────────────────────────┐
│ React UI (HTML: tiền, nút)│ ───lệnh────▶ │ GameRoom (Colyseus 0.18)  │
│ R3F Canvas: bàn, nhà, quân│ ◀──state──── │ kiểm tra lượt, xúc xắc,   │
│ net/useGame.ts            │  + kết quả   │ chống lệnh trùng          │
└───────────┬──────────────┘              └───────────┬──────────────┘
            └──────── packages/rules ─────────────────┘   luật thuần TS
            └──────── packages/protocol ──────────────┘   kiểu lệnh, sự kiện
```

1. **Máy chủ giữ quyền.** Trình duyệt chỉ gửi lựa chọn. Không bao giờ gửi kết quả xúc xắc, số dư hay vị trí mới.
2. **Luật tách khỏi mạng và đồ hoạ.** Luật là hàm thuần trong `packages/rules`: nhận trạng thái và lệnh, trả trạng thái mới và sự kiện. Không dùng `Math.random` trong luật: server truyền kết quả ngẫu nhiên vào.
3. **Chữ và số ở lớp HTML**, không vẽ trong WebGL.
4. **Bàn yên thì không vẽ lại.** Canvas dùng `frameloop="demand"`, gọi `invalidate()` khi trạng thái đổi.
5. Các gói trong workspace import thẳng mã nguồn TS (`exports: ./src/index.ts`), không build trước.

| Phần | Công nghệ | Phiên bản |
|---|---|---|
| Web | Vite, React, TypeScript | 8.4 / 19.3 / 7.0 |
| 3D | three.js, @react-three/fiber, @react-three/drei | r187 / 9.8 / 10.7 |
| Mạng | colyseus, @colyseus/sdk, @colyseus/schema | 0.18 / 0.18 / 5.0 |
| Kiểm thử | Vitest, @playwright/test | 5.1 / 1.66 |
| Lưu ván | PostgreSQL (Docker), pg | 17 / 8.23 |
| Đăng nhập | @supabase/auth-js (web), jose (server) | 2.121 / 6.3 |
| Dự kiến | gltf-transform | chưa tích hợp |

### Giao thức (`packages/protocol`)
`PROTOCOL_VERSION = 34`. Phòng Colyseus tên `game` (`ROOM_NAME`). Đổi dạng lệnh hoặc state công khai thì tăng `PROTOCOL_VERSION`.

**Lệnh** (client → server), tên message trùng `type`: `{ type, gameId, commandId, stateVersion }`. Không thêm gì: `orderRoll`, `roll`, `decline`, `skipBuild`, `takeOver`, `declineTakeOver`, `goJail`, `refuseJail`, `endTurn`. `pickCard` thêm `{ index: 0–3 }`, `buy` thêm `{ build: 0 | 1 }`, `build` thêm `{ tile, levels: 1 | 2 }`, `pickFestival` thêm `{ tile }`, `payDebt` thêm `{ sales: { tile, levels, land }[] }` (bán hết một lượt rồi trả). `requestPause`, `resume`, `surrender` không thêm gì, `requestRemove`, `requestBot` (CN-13) thêm `{ seat }`, `answerVote` thêm `{ voteId, agree }` (CN-12; không kiểm `stateVersion`). `pickCharacter` thêm `{ character }`, `setReady` thêm `{ ready }`, `startGame` và `newGame` không thêm gì (CN-20; bốn lệnh này không kiểm `stateVersion`). `gameId` là `roomId`; `commandId` là UUID mỗi lần bấm; `stateVersion` là phiên bản client đang thấy. `payJail` (trả 50 CR ra khỏi Mất tín hiệu, chỉ ở bước `roll`). `useCard` thêm `{ cardId }` (mã lá đang giữ, 1–32 ký tự; dùng Thẻ thông hành ra khỏi Mất tín hiệu, chỉ ở bước `roll`). Ô mất tiền (04, 38) áp ngay trong lệnh đưa quân tới ô; bộ thẻ là trường riêng của phòng, không vào state. Khi `phase` là `ended`, mọi lệnh nhận `game-over`. `proposeTrade` thêm `{ to, give, get }` (mỗi bên `{ tiles, credits, cards, prices? }`, `prices` xếp theo `tiles`; lượt mình, bước `roll`, `end`, `debt`); `acceptTrade`, `declineTrade`, `cancelTrade` thêm `{ tradeId }` (`acceptTrade` cho lời năn nỉ thêm `how: 'half' | 'owe'`), `counterTrade` (người được đề nghị trả giá, CN-34) thêm `{ tradeId, give, get }` nhìn từ phía người gửi lệnh; bốn lệnh này không kiểm `stateVersion`, không cần tới lượt. Có đề nghị chờ thì mọi lệnh của người đang tới lượt (trừ `cancelTrade`) nhận `trade-pending`. Vay nợ (CN-35): `askLoan` thêm `{ to, amount, rate, term, tile }` (`to` rỗng là ngân hàng, nhận tiền ngay; `tile` −1 là không làm tin), `repayLoan`, `askExtend` thêm `{ loanId }`, `begRent` không thêm gì; bốn lệnh này gửi trong lượt mình, `askLoan`, `askExtend`, `begRent` đặt một đề nghị vào `state.trade`. CN-36: `pointAt` thêm `{ to }` (bước `point`, chọn người cho lá chỉ mặt); `giveGift` thêm `{ to, amount: 20 | 50 | 100 | 200, line: 0–3 }`, không cần tới lượt, không kiểm `stateVersion`. `counterLoan` thêm `{ tradeId, amount, rate, term, tile }`, như `counterTrade`. `orderRoll` không kiểm `stateVersion` (nhiều người gửi cùng lúc). `say` thêm `{ line: 0–7 }` (CN-28): không trả `commandResult`, không đổi state; máy chủ phát tin `said` `{ seat, line }` cho cả phòng. `haunt` thêm `{ tile }`: ma dời chỗ, gửi được cả khi không tới lượt (CN-40). CN-41: `pickIsle` thêm `{ isle: 'broken' | 'sky' | 'tet' }` (chủ phòng, bước `isle`, không cần tới lượt), `pickTile` thêm `{ tile }` (bước `lock`, `ladder`), `steer` thêm `{ steps: 2–12 }`, `climb` thêm `{ up }`; bước `comet` dùng `pointAt`.

**Kết quả** (message `commandResult`, chỉ gửi người gửi lệnh): `{ commandId, ok, reason?, duplicate? }`.

| `reason` | Khi nào |
|---|---|
| `bad-command` | Payload sai dạng |
| `not-your-turn` | Không phải lượt người gửi |
| `stale-state` | `stateVersion` khác server |
| `no-seat` | Không có ghế trong phòng |
| `wrong-phase` | `orderRoll` khi đang chơi, `roll`/`endTurn` khi đang chọn thứ tự, `pickCharacter`/`setReady` ngoài phòng chờ, `newGame` khi ván chưa kết thúc |
| `bad-character` / `character-taken` / `already-ready` | `pickCharacter` với mã lạ / nhân vật ghế khác đang giữ / khi đã sẵn sàng |
| `not-host` / `is-host` / `not-ready` | `startGame` không phải chủ phòng / `setReady` của chủ phòng / `startGame` khi còn người chưa sẵn sàng, mất kết nối hay chưa đủ 2 ghế |
| `not-enough-players` | `orderRoll` khi phòng dưới 2 người |
| `already-rolled` | `orderRoll` khi đã có kết quả, hoặc không thuộc nhóm bằng tổng phải tung lại |
| `must-roll` | `endTurn` khi chưa tung xong |
| `must-end-turn` | `roll`, `payJail` hoặc `useCard` khi đã tung xong, phải Kết thúc lượt |
| `must-decide` | `roll`, `endTurn`, `payJail`, `useCard`… khi đang ở bước mua, xây hay mua lại |
| `must-pick-card` / `must-go-jail` | Lệnh khác khi đang chọn lá / khi cai ngục đang chờ |
| `no-card-offer` / `not-arrested` | `pickCard` / `goJail`, `refuseJail` ngoài bước đó |
| `must-pick-festival` | Lệnh khác khi đang chọn chỗ mở hội chợ |
| `no-offer` / `no-build` / `no-takeover` / `no-festival` / `no-debt` | Trả lời một bước không mở |
| `not-enough-credits` | `buy`, `build`, `takeOver` hoặc `payJail` vượt số CR đang có |
| `not-a-lot` | `build`, `pickFestival` ở ô không phải đất |
| `not-owner` | `build`, `pickFestival`, bán ở ô không phải của mình (kể cả vô chủ) |
| `not-standing` | `build` ở ô mình không đứng |
| `max-level` | `build` ở lô đã là khách sạn |
| `not-signal-lost` | `payJail` hoặc `useCard` khi không ở trạng thái Mất tín hiệu |
| `no-card` | `useCard` với mã lá không phải Thẻ thông hành đang giữ |
| `in-debt` | Lệnh khác `payDebt` khi đang trả nợ (`turnStep` `debt`) |
| `paused` | Lệnh chơi khi ván đang tạm dừng (chặn ở `handle`) |
| `already-paused` / `not-paused` / `seat-absent` | `requestPause` khi đã lưu; `resume` khi không ở trạng thái đã lưu / còn người chưa kết nối |
| `vote-pending` / `no-vote` / `not-absent` | Mở phiếu khi đang có phiếu; trả lời phiếu đã đóng; cho rời ván người không vắng |
| `already-bot` / `seat-is-bot` | Bật bot cho ghế đã có bot; đề nghị giao dịch với ghế có bot (CN-13) |
| `bankrupt` | Người đã bị loại gửi lệnh của CN-12 |
| `game-over` | Mọi lệnh sau khi ván kết thúc, trừ `newGame` |
| `has-buildings` | `payDebt` bán đất mà chưa bán hết nhà trên đó |
| `no-building` / `not-for-sale` | `payDebt` bán quá số nhà đang có / ô không bán được |
| `trade-pending` | Lệnh của người đang tới lượt khi đề nghị giao dịch của họ đang chờ |
| `bad-trade` | Đề nghị sai dạng: rỗng, gửi cho mình hay người đã phá sản, ô trùng, CR âm hay lẻ, thẻ không phải Thẻ thông hành |
| `no-trade` / `not-trade-target` / `not-trade-owner` | `tradeId` không phải đề nghị đang chờ / người trả lời không phải người được đề nghị / người huỷ không phải người đề nghị |
| `counter-limit` | Đề nghị đã được trả giá qua lại đủ 3 lần (CN-34) |
| `bad-loan` / `bank-limit` / `tile-pledged` | Số tiền, lãi, hạn hay người cho vay sai / quá mức ngân hàng cho vay hoặc đang nợ ngân hàng / ô đang làm tin nên không bán, không đổi, không làm tin lần nữa (CN-35) |
| `bank-loan` / `already-extended` / `already-begged` | Ngân hàng không cho khất / khoản này khất rồi / khoản thuê này năn nỉ rồi (CN-35) |
| `must-point` / `no-point` / `bad-target` | Đang chờ chỉ mặt một người / không ở bước đó / người được chọn là mình hay không còn trong ván (CN-36) |
| `not-ghost` / `already-haunted` | Người gửi `haunt` chưa phá sản hay đã bỏ cuộc / vòng này dời rồi; ô ma không tới được thì `bad-target` (CN-40) |
| `no-isle` / `not-host` / `must-wait-isle` | Không ở bước chọn kiểu đảo / không phải chủ phòng / cả bàn đang chờ chủ phòng chọn (CN-41) |
| `must-steer`, `must-pick-tile`, `must-decide` / `no-steer`, `no-pick`, `no-climb` | Đang chờ chọn số ô, chọn ô, trả lời lên vòng sen / không ở bước đó; ô chọn sai thì `bad-target` (CN-41) |
| `bad-gift` | Lì xì sai mức, sai câu, cho mình hay người không còn trong ván (CN-36) |
| `trade-invalid` | Đồng ý mà đề nghị không còn hợp lệ với tài sản hiện tại; đề nghị bị bỏ |
| `save-failed` | Máy chủ chưa ghi được ván (PostgreSQL lỗi); ván quay về bản đã lưu, gửi lại lệnh mới |

Gửi lại cùng `commandId` thì nhận kết quả cũ kèm `duplicate: true`. Server nhớ 500 mã gần nhất, và PostgreSQL giữ mọi lệnh đã đổi ván với khoá duy nhất `(game_id, command_id)`, nên gửi lại sau khi máy chủ bật lại cũng nhận kết quả cũ.

**Tin `seat`** (server → một trang, `SEAT`): `{ seat }` là mã ghế của trang, gửi khi vào phòng và khi nối lại. Ván khôi phục, hay ghế trả lại cho kết nối mới, thì mã ghế khác mã phiên.

**Vào phòng** (CN-11): `client.create(ROOM_NAME, { name })` hay `client.joinById(mã, { name })`, token Supabase ở `client.auth.token` (chế độ thử không có, tài khoản là `dev:<name>`). Link mời là `/?room=<mã>`, mã là 5 chữ số do `newRoomCode` tạo (BR-CN11-07); ván cũ còn mã dài. Bị từ chối: `auth-failed` 4401, `no-seat` 4404 (ván đã bắt đầu, tài khoản không có ghế), `room-full` 4410; phòng đủ 4 người Colyseus tự khoá và trả "is locked" (trang hiểu là `room-full`); mã sai là "not found" (`not-found`). `GET /games/mine` (`Authorization: Bearer`, chế độ thử `?name=`) trả `{ games: [{ gameId, phase }] }` ván chưa kết thúc của tài khoản, ván có lệnh gần nhất trước; sai token 401 `{ "error": "auth-failed" }`.

**State công khai** (`GameSnapshot`): `{ protocolVersion, stateVersion, phase: 'lobby' | 'order' | 'playing' | 'ended', turn, turnStep: 'roll' | 'buy' | 'build' | 'takeover' | 'festival' | 'card' | 'point' | 'arrest' | 'end' | 'debt', arrest: '' | 'transfer' | 'triple-double' | 'lost-card', round, order: string[], lastRoll: number[], turnDeadline (mili giây theo giờ máy chủ, 0 là không tính giờ), turnMs, players: { [sessionId]: { name, character, ready, position, credits, connected, orderRoll, mustReroll, doubles, signalLost, signalTries, cards, bankrupt, absent, bot, idle, rentIn, rentOut, jailed, built, taken, lent, borrowed, kind, haggled, place, outRound, outBy } }, owners: { [tileId]: sessionId }, lastRent: { tile, payer, owner, rent, paid, doubled, stations, utilities, level, festival, late }, levels: { [tileId]: 1–5 }, festival, lastSignal: { player, reason, tries, paid, fee }, lastCard: { seq, player, card, amount, paid, offer: string[], index, tile, target }, lastGift: { seq, from, to, amount, line }, lastFee, debt: { debtor, creditor, amount, reason, loan, begged, broke }, loans: { id, lender, borrower, amount, due, tile, extended }[], lastBankrupt: { player, creditor }, winner, trade: { id, from, to, giveTiles, giveCredits, giveCards, givePrices, getTiles, getCredits, getCards, getPrices, counters, kind: '' | 'loan' | 'extend' | 'rent', borrower, amount, rate, term, tile, loan, deadline }, lastTrade: { id, from, to, result, kind }, pause: { reason: '' | 'absent' | 'saved', tradeLeft }, vote: { id, kind: '' | 'pause' | 'remove', by, target, agreed }, log: { seq, from, to, amount, reason, tile }[] }`. `log` là 100 dòng nhật ký gần nhất, mới nhất ở cuối, `from` hay `to` rỗng là ngân hàng, `tile` −1 là không gắn ô, `reason` theo `LogReason`. `trade.id` rỗng là không có đề nghị chờ; `lastTrade.result` là `accepted`, `declined`, `cancelled`, `expired`, `invalid`. `debt.debtor` rỗng là không có nợ, `creditor` rỗng là ngân hàng; `debt.broke` là bán hết cũng không đủ, đang chờ năn nỉ, vay hay chịu thua; `loans[].lender` rỗng là ngân hàng, `amount` đã gồm lãi, `due` là vòng phải trả; `paid < rent/fee/amount` trong các dòng gần nhất nghĩa là khoản đó đang nợ hoặc đã phá sản. `lastSignal.player` rỗng là chưa có; `reason` là `transfer`, `triple-double`, `paid`, `double`, `failed`, `forced`. `levels` thiếu khoá là cấp 0, cấp 5 là khách sạn; `festival` là ô đang có hội chợ, −1 là chưa có; `lastRent.tile` −1 là chưa có (schema Colyseus không giữ `null` cho schema con). Mỗi thay đổi tăng `stateVersion`. Từ CN-10 server tắt phát theo chu kỳ (`patchRate = null`): ghi xong mới `broadcastPatch()`, rồi mới gửi `commandResult`, nên gói state tới trước kết quả. Thứ tự hai bộ thẻ chỉ ở server. CN-41: `isle: '' | 'broken' | 'sky' | 'tet'` thay cho `broken` (`tet`: giao thức 34, CN-42); `flood`: mảnh đảo đang ngập, 0–3 hay -1 (giao thức 33, CN-39); `turnStep` thêm `isle`, `steer`, `lock`, `comet`, `ladder`, `climb`; `sky: { cracks, hatched, side, home, eclipse, last, locks }`; người chơi thêm `half`, `pardon`, `rainbow`, `ringFrom`, `ringLeft`; `lastRent` thêm `cut` (vì sao được giảm).

### Máy chủ
- Schema 5: `schema({...}, 'Name')` với `t.string()`, `t.uint8()`, `t.map(X)`, `t.array('uint8')`. Không dùng decorator.
- Handler trong `messages = { roll: (client, payload) => ... }`; luôn kiểm dạng payload trước khi dùng.
- Vòng đời: `onAuth` xác minh token và `decideJoin`; `onJoin` chốt lại trong hàng đợi, tạo ghế hay trả ghế cũ của tài khoản (huỷ lượt giữ 90 giây của kết nối cũ, `onLeave` của kết nối cũ không đổi gì); `onDrop` đánh dấu mất kết nối và `allowReconnection(client, 90)`; `onReconnect` bật lại; `onLeave` khi ở phòng chờ hay đang chọn thứ tự thì bỏ ghế (chọn thứ tự mà còn dưới 2 ghế thì về phòng chờ), khi đang chơi chỉ đánh dấu, không tự phá sản.
- Ván: `phase` `lobby` (chọn nhân vật, Sẵn sàng; chủ phòng là ghế đầu của `players` (`hostOf`), gửi `startGame` khi mọi ghế khác sẵn sàng; chỉ lúc này nhận người mới) → `order` (mọi ghế tung chọn thứ tự, bằng tổng thì nhóm đó tung lại) → `playing` (không khoá phòng: `decideJoin` chặn người mới); lượt có `turnStep` `roll` → (`buy`, `build`, `takeover` hay `festival`) → `end` → `endTurn` sang người kế trong `order`. Ô vô chủ thì `buy`, ô của mình thì `build`, vừa trả thuê đất chưa có khách sạn và đủ tiền thì `takeover`, ô 20 thì `festival`, ô thẻ thì `card` (bốn lá chỉ máy chủ biết tới khi chọn; lá đưa quân đi thì xử lý ô mới), lá chỉ mặt mà bàn còn từ hai đối thủ thì `point` tới khi `pointAt`; bị đưa ra ô 10 thì `arrest` tới khi `goJail`; ra đôi thì xong bước đó quay về `roll`.
- Thuê: thu ngay trong `roll()` sau lương, khi ô có chủ khác người đứng (`collectRent`); chủ không cần đang kết nối; không có lệnh riêng.
- Vòng (CN-24): `state.round` là 1 khi vào ván; mọi chỗ chuyển lượt đi qua `passTurn`, quay về đầu thứ tự thì tăng (`startsNewRound`, `economy.ts` dùng chung). `rentOf` nhân thuê theo `RENT_STEPS` (vòng 20, 30, 40).
- Thu tiền (thuê, ô 04 và 38, lá đòi tiền, phí Mất tín hiệu lần ba) đi qua `charge`: đủ CR thì trả; bán hết mới đủ thì `turnStep` `debt` và `state.debt`, `payDebt` bán theo danh sách, trả một lần rồi đi tiếp bước đã dừng (nợ thuê thì còn xét `takeover`); không đủ thì `declareBankrupt` (chia tài sản, bỏ khỏi `order`, chuyển lượt, còn một người thì `phase` `ended`).
- Giao dịch: một đề nghị trong `state.trade`, hẹn 30 giây bằng `clock.setTimeout` (chỉ chốt đúng `trade.id`); `checkTurn` trả `trade-pending` khi có đề nghị chờ; đồng ý thì `checkTrade` lại, áp `applyTrade`, rồi `trySettleDebt`. Trả giá (`counterTrade`, CN-34) đặt đề nghị mới có mã mới, đổi vai, đủ 30 giây; `openTrade` dùng chung cho cả hai. Tiền luôn lấy từ `tradeNet`: giá từng ô và tiền mặt bù trừ còn một khoản, một dòng nhật ký.
- Vay nợ (CN-35): `startTurn` chạy sau mọi lần chuyển lượt, thu khoản tới hạn (`dueLoan`) qua `charge` với lý do `repay`; không trả nổi mà có ô làm tin thì `seize`. Thiếu tiền thuê hay khoản vay mà chủ nợ là người chơi, hay khoản vay ngân hàng mà còn ai để hỏi vay (`canBeg`), thì `markBroke` thay cho `declareBankrupt`; `payDebt` không bán gì lúc `broke` là chịu thua. Phần bán được lấy từ `freeHoldings`, đừng đọc thẳng `owners`. Giá bán, trần ngân hàng đổi theo vòng nên mọi hàm ở `debt.ts`, `loan.ts` đều nhận `round`. Đề nghị có `trade.kind` khác rỗng đi qua `grant` thay cho `applyTrade`.
- Nhật ký (CN-15): mọi chỗ đổi `credits` trong `GameRoom.ts` phải gọi `this.log(from, to, amount, reason, tile)` trong cùng lệnh; tổng nhật ký cộng tiền đầu ván của người đó (`startCredits`, theo thứ tự đi, đặt ở `settleOrder`) phải bằng CR từng người. Dòng 0 CR chỉ cho đổi vị trí và rời ván.
- Vắng và tạm dừng (CN-12): `connectionLost`, `connectionBack` gọi `reconcile`, hàm duy nhất đưa cờ `absent`, hẹn giờ 90 giây (`GameRoom.absentMs`) và `pause.reason` về khớp kết nối thật; nó cũng chạy khi bật máy chủ, khi vào ván và 5 giây sau mỗi lần ghi lỗi. `setPause` dừng và chạy lại đồng hồ (`pause.tradeLeft`). Phiếu: `openVote`, `settleVote` tính trên người đang kết nối. Rời ván: `leaveGame` gọi `declareBankrupt`, dùng được cho người ngoài lượt. Phòng đang chơi có `autoDispose = false`: ván bỏ dở ở trong bộ nhớ tới khi kết thúc.
- Bot thay tạm (CN-13): `armBot` gọi sau mỗi lần phát state, hẹn `GameRoom.botMs` (2 giây) rồi `playBot` xét lại `nextBotMove` và gọi đúng hàm xử lý lệnh với `Actor` mang mã ghế; ghi như lệnh `timer:bot:<mã>`. Ghế có `bot` vẫn `absent`, chỉ không làm ván tạm dừng. Không còn ai kết nối thì bot chờ. `reconcile` tắt `bot` khi người đó vào lại.
- Chuyển thiết bị (CN-12): `takeSeat` bỏ phiên cũ khỏi `seats` trước rồi mới ngắt bằng mã 4409; `maxClients = 8` để đủ 4 người vẫn có chỗ cho kết nối mới, giới hạn 4 ghế ở `decideJoin`.
- Lưu ván (CN-10): mọi lệnh, hẹn giờ (`timer:trade:<id>`) và vào ra phòng chạy lần lượt qua `enqueue`. Lệnh làm đổi `stateVersion` thì `commit` ghi ảnh chụp cả ván (kèm hai bộ thẻ, `afterDebt`, thứ tự ghế, ghế → tài khoản; `SAVE_VERSION = 10`) và kết quả lệnh trong một giao dịch, rồi mới phát. Ghi lỗi thì `restoreFrom(lastSaved)` và trả `save-failed`. Phòng chờ và ván đang chọn thứ tự không lưu. `newGame` xoá `lastSaved`, nếu không lần ghi lỗi đầu của ván mới đưa phòng về ván cũ. Bật máy chủ: `index.ts` gọi `loadUnfinished()` và `matchMaker.createRoom(ROOM_NAME, { restore })`; phòng đặt `roomId` = mã ván cũ, mọi ghế mất kết nối, giao dịch được đủ 30 giây, `autoDispose = false`.

### Web
- `useGame(name)` mở một kết nối dùng chung; StrictMode chạy effect hai lần nhưng không vào phòng hai lần.
- Màn: chưa đăng nhập → `Login`; không có `?room=` → `Home` (Chơi tiếp theo `/games/mine`, Tạo phòng mới); có `?room=` → bàn. Tạo phòng xong địa chỉ thành `?room=<mã>` (chế độ thử giữ `name`). Đăng nhập quay về đúng địa chỉ hiện tại để giữ `?room=`.
- Token nối lại ở `sessionStorage['benden.reconnectionToken']` dạng `{ roomId, token }`: tải lại trang cùng phòng dùng `client.reconnect(token)`; lỗi thì vào lại bằng tài khoản. "Mình" là mã ghế từ tin `seat`.
- Trạng thái kết nối: `connecting`, `online`, `reconnecting`, `offline`.
- Bàn: 12 × 12, góc 1,5 × 1,5, mỗi cạnh chín ô 1 × 1,5; camera trực giao, `View.tsx` tự tính độ phóng vừa khung. Chữ in trên ô ở `TileFaces.tsx`: toàn bàn trên điện thoại thì chỉ in số ô. Nhãn HTML `Labels.tsx` trong suốt, cho trình đọc màn hình và để chạm.
- Bước đang chờ quyết định ở `Decide.tsx` (mua, xây, mua lại) và `Land.tsx` (hội chợ, trả nợ); nút chính và nút bỏ qua dựng ở `Game.tsx`, luôn nằm ở hàng cuối.
- Bố cục (CN-15): PC là bàn và cột bên hiện mọi phần; màn hình dọc rộng tối đa 720 thì bàn ở trên, ba thẻ (`data-tab`: `play`, `assets`, `log`). Thứ đang chờ người chơi bấm phải đặt trong `.actions`, không đặt trong thẻ.
- Nhà: cấp 1–4 là một dãy nhà con của khu, vẽ gộp (`Row`), cấp 5 là khách sạn của ô (`Hotel`); cả hai đứng trên dải màu (`HOUSE_GAP`, `placeBuildings` ở `placement.ts`).
- `data-testid` không liệt kê ở đây, tìm bằng Grep. Nút của lượt: `order-roll`, `roll`, `buy`, `build`, `takeover`, `pick-festival`, `pay-debt`, `end-turn`, `new-game`; nút bỏ qua: `decline`, `skip-build`, `decline-takeover`, `reset-debt`. Câu ghi thẳng việc cho trình đọc màn hình và e2e: `last-rent`, `last-card`, `last-fee`, `last-signal`, `last-bankrupt`, `last-trade`.
- Chủ lô: huy hiệu tròn in mặt nhân vật cạnh dòng giá (`Owners.tsx`, hai lệnh vẽ cho cả bàn), vành theo màu nhân vật (`characterStyle`).

### Bản chạy trên mạng (CN-21)
| Phần | Nơi chạy | Biến môi trường (đặt trên trang quản trị) |
| --- | --- | --- |
| Web | Vercel, https://monopoly-game-indol.vercel.app | `VITE_SERVER_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
| Máy chủ | Railway (Singapore), https://monopoly-game-production-5e398eca.up.railway.app | `NODE_ENV=production`, `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `SUPABASE_URL` |
| PostgreSQL | Railway, cùng dự án, mạng nội bộ | — |
| Đăng nhập | Supabase (Google, Email) | Site URL là địa chỉ Vercel; Redirect URLs có `<địa chỉ Vercel>/**` và `http://localhost:5173/**` |
| Thư đăng nhập | Supabase, Authentication → Emails | Mẫu "Magic Link" và "Confirm signup" dán cùng nội dung `supabase/templates/dang-nhap.html`, tiêu đề "Vào chơi Cháy Túi". Phải bật Custom SMTP: dịch vụ có sẵn chỉ gửi cho thành viên dự án và chèn link "Opt out" ở cuối thư |
| Trang quyền riêng tư | `apps/web/public/quyen-rieng-tu.html` | Trang tĩnh, khai ở Google Auth Platform → Branding. Đổi dữ liệu lưu, dịch vụ ngoài, hay quyền xin từ Google thì sửa trang này và ngày cập nhật |
| Logo, ảnh chia sẻ | `art/source/logo/ve.mjs` | Chạy `node ve.mjs` trong thư mục đó là vẽ lại mọi biểu tượng ở `apps/web/public`. Thẻ `og:image` lấy tên miền từ biến `VERCEL_PROJECT_PRODUCTION_URL` lúc build trên Vercel |

- Merge vào `main` thì Vercel build lại web. Railway chỉ triển khai lại máy chủ khi có file khớp `watchPatterns` trong `railway.json` thay đổi (`apps/server`, `packages`, khoá pnpm): merge chỉ sửa tài liệu hay web không khởi động lại máy chủ.
- `GET /health` trả `{ ok, protocolVersion }`, không cần token. `railway.json` khai đường này làm healthcheck cho bản mới.
- Biến `VITE_*` nằm trong bundle từ lúc build: đổi biến trên Vercel thì phải triển khai lại web. Không đặt bí mật vào biến `VITE_*`.
- Địa chỉ dùng khi triển khai ghi ở `.env.deploy` trên máy (không commit).

### Mô hình 3D
- Gốc giữa đáy, Y lên, mặt tiền +Z (−Y trong Blender). Nhà con rộng tối đa 2,04, thu theo 0,1; khách sạn rộng 2,4–2,45, thu theo 0,24 (`placement.ts`).
- Ba vật liệu chung `Palette` (màu đỉnh), `Signal` (xanh, phát sáng), `Pulse` (hồng, phát sáng). Không texture ngoài.
- v2: mô hình dựng bằng `art/source/v2/dung/*.py`, xuất ra `art/export/v2/*.glb`, đóng gói bằng `goi.mjs`. Ảnh nguồn CC0 ghi ở `art/source/v2/README.md`; thêm ảnh thì thêm tên vào `PACKS` của `goi.mjs` rồi chạy lại. Xem v2: mở `?v2` (máy nhớ), về hình cũ: `?v2=0`.
- Ngân sách: nhà con ≤ 200 tam giác, khách sạn ≤ 1.600; nhà con mỗi khu một lệnh vẽ, mỗi khách sạn một lệnh vẽ. Thị trấn ≤ 13.000 tam giác, 4 lệnh vẽ (đang 11.999), dựng bằng code ở `townShape.ts`. Mô hình của 18 ô không phải đất gộp thành một lệnh vẽ, dựng ở `propsShape.ts` (YC-87). Đảo ≤ 16.000 tam giác, một lệnh vẽ; vật chuyển động quanh đảo chạy ở nhịp nền 30 khung mỗi giây, đánh dấu bằng `idle.tick` (`rest.ts`) để không dựng lại bóng và không bị `Watchdog` coi là máy chậm.
- Sửa nhà: `art/source/buildings/nha_viet.py` (8 kiểu nhà con, 22 khách sạn). Chạy `blender -b --factory-startup -P art/source/buildings/nha_viet.py`, rồi chép `art/export/nha-viet/*.glb` sang `apps/web/src/assets/models/nha/`. Script ghi đè `nha-viet.blend`, nên đừng sửa tay file đó. `nha.py`, `nha_con.py`, `scenery/` là bộ của bàn 24 ô, bàn không còn dùng. Sửa `modelkit.py` thì chạy lại script với `-- --out <thư mục tạm>` rồi so GLB.
- Không ghi đè file trong `art/source/cypherpunk` (bộ mẫu gốc, bàn không còn dùng).
- Vật liệu `Palette` để kim loại 0: cảnh không có môi trường phản chiếu nên kim loại sẽ gần như đen.
- Khách sạn che quân hay tên ô thì phần trên sảnh (`UPPER.from`) bị đục xen kẽ trong shader (`fade.ts`); thêm mẫu mới thì giữ sảnh cao khoảng 1,0.
- Mô hình GLB vẽ qua `useModel` và `SOLID` (`board/parts.ts`): mỗi mẫu một lệnh vẽ. `InstancedMesh` dùng `SOLID_ROW` và `customDepthMaterial={ROW_SHADOW}`, không dùng chung vật liệu với `Mesh` thường: dùng chung thì three chọn lại chương trình vẽ ở mỗi lần đổi kiểu (CN-17/AC-20). Vật chuyển động trên bàn gọi `moved()` (`board/rest.ts`) ở mỗi khung để bóng đi theo.

### Công cụ AI
| Loại | Tên | Ghi chú |
|---|---|---|
| MCP | `blender` (`uvx mcp-for-blender`) | Blender 5.3 → N → BlenderMCP → Start MCP Server. Cổng 9876 |
| MCP | `playwright` | Lái trình duyệt, chụp màn hình |
| Skill | `router`, `threejs-*`, `web-game-playtest` | Plugin `web-engines`, `router` |
| Skill | `qt-wiki`, `qt-code-md`, `qt-spec`, `qt-plan`, `qt-code` | Quy trình làm việc, xem `CLAUDE.md` |
| Skill | superpowers | Được các skill `qt-*` gọi ở đúng bước |
| CLI | graphify | Đo phạm vi ảnh hưởng |

Lần đầu mở `claude` trong thư mục cần duyệt các MCP trong `.mcp.json`; kiểm bằng `/mcp`.

### Xử lý sự cố
| Hiện tượng | Nguyên nhân / cách xử lý |
|---|---|
| `seat reservation expired` (524) ngay khi vào phòng | Hai bản `@colyseus/core` trong `node_modules/.pnpm`. `pnpm install --force`, kiểm chỉ còn một thư mục `@colyseus+core@*` |
| `EADDRINUSE :::2567` hoặc `:5173` | Server hay Vite cũ còn chạy. Trên Windows, dừng `pnpm` bằng `timeout` không dừng tiến trình con `tsx`: dừng tiến trình giữ cổng |
| Web báo "Không kết nối được máy chủ" | Chưa chạy `pnpm dev:server`, hoặc `VITE_SERVER_URL` sai |
| "THREE.Clock … deprecated" | R3F 9 dùng `Clock` với three r187. Vô hại |
| Không xoá được `node_modules/.pnpm` (busy) | Shell hay tiến trình đang đứng trong đó. Dùng `pnpm install --force` |
| Vercel báo `STATIC_BUILD_NO_OUT_DIR` | Dự án Vercel không nhận `vercel.json`. Đặt trong cài đặt dự án: Root Directory là gốc repo, build `pnpm --filter @benden/web build`, thư mục ra `apps/web/dist`, rồi triển khai lại |
| Đăng nhập trên bản thật quay về `localhost` | Thiếu địa chỉ Vercel ở Site URL / Redirect URLs của Supabase |
| Log Railway "Thiếu … khi chạy thật" | Thiếu biến đó ở dịch vụ máy chủ |
| Blender MCP không phản hồi | Chưa Start MCP Server, hoặc addon chưa bật |
| Máy chủ sập khi PostgreSQL khởi động lại | Pool `pg` phát `error` cho kết nối rảnh; `PgStore` đã nghe sự kiện này. Thêm pool mới thì nhớ `pool.on('error', …)` |
| "Ghế của bạn đang được dùng ở nơi khác" | Tài khoản vừa vào ván từ tab hay máy khác. Bấm "Chơi ở đây" để lấy lại; hai trang không tự giành nhau |
| e2e chạy song song lẫn ván | Các test dùng chung tài khoản thử `dev:Kinh`, `dev:Muc`; giữ `workers: 1` |
| E2E chạy hai nhóm cùng lúc thì nhóm sau báo `Process from config.webServer was not able to start` | Bật sẵn `pnpm --filter @benden/server e2e` và `pnpm dev:web`, hai nhóm sẽ dùng chung |
| `Found another Vite dev process` | Vite 8 không cho hai dev server cùng dự án; muốn trỏ web tới server khác thì `vite build --outDir <thư mục khác>` với `VITE_SERVER_URL` rồi `vite preview` |

### Quy ước code
- TypeScript `strict` và `noUncheckedIndexedAccess`. Không `any` ở ranh giới giao thức.
- Tên ô, chữ hiển thị, comment bằng tiếng Việt; định danh code bằng tiếng Anh.
- GLB và ảnh lưu dạng nhị phân (`.gitattributes`). Không commit `.env`, `*.blend1`, `graphify-out/`.
<!-- /tay -->
