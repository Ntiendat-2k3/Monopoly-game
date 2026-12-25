# CN-26 · Bàn 40 ô, địa danh Cháy Túi, công ty và Hội Chợ Quẩy: Plan (cả đợt E)

> Spec: spec.md, CN-27 spec.md, và mục 4.1 trong spec của CN-02 … CN-25 · Branch: feature/CN-26-ban-40-o · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Ván chơi theo luật kiểu Việt Nam trên bàn 40 ô, giao diện giống bản thiết kế 24-12-2026.

**Architecture:** Luật thuần ở `packages/rules` đổi trước, rồi giao thức và máy chủ, rồi trình duyệt. Các phần lệ thuộc nhau qua `BOARD`, `TurnStep` và state công khai, nên cả đợt nằm trên một nhánh và lên bản thật một lần.

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18, React 19, R3F 9, three r187, Playwright, Blender (Python) cho nhà.

## Global Constraints
- `PROTOCOL_VERSION` 17, `SAVE_VERSION` 9; bản lưu dưới 9 không dựng lại, không xoá.
- `START_CREDITS` 2.000, `LATER_SEAT_BONUS` 60, `SALARY` 200; Đảo Mất Sóng 10, Hội Chợ 20, Bị Tóm 30; Phạt Nguội 04 = 200, Mùa Cưới 38 = 100.
- Thuê: đủ khu ×2 khi đất trống, hội chợ ×2, vòng 20 ×1,5, vòng 30 ×2, vòng 40 ×3; làm tròn lên một lần ở cuối.
- Mỗi lần xây tối đa 1 cấp khi mua, 2 cấp khi dừng lại ở ô của mình. Giá mua lại = 2 × (đất + phí xây × số cấp).
- Bán được nửa phí xây mỗi cấp, nửa giá mua đất. Phá sản khi bán hết vẫn thiếu.
- Máy chủ giữ quyền: xúc xắc, tiền, thẻ do máy chủ tính (BR-01, BR-04, BR-07).
- Giao diện lấy số từ nguồn bản mẫu https://claude.ai/artifact/XxvCrM1CYkXYGmvrW2mVX8, lệch không quá 4 px; chụp so ở 390 × 844 và 1440 × 900 trước khi xong phase có giao diện.
- Thị trấn tối đa 13.000 tam giác, 4 lệnh vẽ. Ô không phải đất không có mô hình 3D (Q-23 A).
- Không ghi đè file nguồn trong `art/source`. Không merge vào `main` khi đợt chưa xong.

## Review Focus
1. Mua lại sau khi trả nợ tiền thuê: phải xét bước mua lại, không nhảy sang bước kế (CN-27/AC-10; test cùng P2.2 dưới mã CN-27/AC-01).
2. Bán ô đang có hội chợ: hội chợ mất, thuê ô đó về thường khi có chủ mới (CN-26/AC-16).
3. Thẻ đưa quân ra Đảo Mất Sóng khi vừa ra đôi: hết lượt, không tung tiếp (CN-07/AC-21).
4. `payDebt` bán hai dòng cùng một ô hoặc quá số cấp: từ chối cả lệnh, không bán gì (CN-08/AC-13).
5. Ra đôi rồi đứng ô của mình, ô người khác hay ô 20: quyết định xong vẫn được tung tiếp (CN-05/AC-01, CN-27/AC-02, CN-26/AC-05).

## Phủ AC
Chỉ case tự động của CN-26 được soát theo bảng này; case của CN khác ghi ở từng task.

| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01, AC-02 | Unit | P1.1 | packages/rules/src/board.test.ts |
| AC-03, AC-04, AC-06 | Unit | P1.2 | packages/rules/src/rent.test.ts |
| AC-05 | Unit | P2.2 | apps/server/src/GameRoom.test.ts |
| AC-07 | Unit | P4.1 | apps/web/src/board/layout.test.ts |
| AC-08 | E2E | P5.2 | apps/web/e2e/festival.spec.ts |
| AC-25 | Unit | P7.1 | apps/web/src/board/island.test.ts |

## Phase 1 · Luật

### Task P1.1: Bàn 40 ô, lượt đi, Đảo Mất Sóng
**Phủ:** AC-01, AC-02

CN khác: CN-02/AC-01, 03, 06, 17; CN-06/AC-01 … 05.

**Files:** Sửa `packages/rules/src/{board,turn,signal}.ts` và test cạnh chúng. Xoá `auction.ts`, `auction.test.ts`.

**Interfaces:** `BOARD`, `Tile` (`lot` có `joke`, `station`, `utility`, `event` có `deck`, `fee` có `amount`, bốn góc), `DistrictId` 8 khu, `BUILD_COST`, `HOTEL_LEVEL`, `MAX_HOUSES_PER_LOT`, `purchase(credits, tile, build = 0)`, `FESTIVAL_TILE`.

- [x] Bước 1: viết dữ liệu và hàm. Giá, thuê theo bảng "Bàn 40 ô" của wiki.
- [x] Bước 2: sửa test theo cột Then, chạy `pnpm --filter @benden/rules test`.

### Task P1.2: Thuê, xây, mua lại, hội chợ
**Phủ:** AC-03, AC-04, AC-06

CN khác: CN-03/AC-01, 21; CN-04/AC-01 … 03; CN-05/AC-01 … 03, 19; CN-24/AC-01; CN-27/AC-01, 03.

**Files:** Sửa `rent.ts`, `build.ts`. Mới `takeover.ts`, `festival.ts` và test.

**Interfaces:**
- `rentOf({ tile, owners, levels?, round?, diceTotal?, festival? }): Rent | null`, `Rent = { owner, rent, doubled, festival, stations, utilities, level }`; `rentFactor(round)` trả 1, 1,5, 2, 3.
- `checkBuild({ tile, levels, position, player, credits, owners, built })` → `{ ok, cost, level }` hoặc `not-standing`, `not-a-lot`, `not-owner`, `max-level`, `not-enough-credits`.
- `takeOverPrice(tile, level)`, `canTakeOver({ tile, player, credits, owners, levels }): number | null`.
- `canPickFestival(tile, player, owners)`, `festivalChoices(player, owners)`, `festivalAfter(festival, owners)`.

- [x] Bước 1: viết hàm. Bước 2: test theo cột Then.

### Task P1.3: Thẻ, nợ, phá sản, giao dịch, thông tin ô, bot
**Phủ:** —

CN khác: CN-07/AC-01 … 06; CN-08/AC-03 … 08; CN-09/AC-01, 02; CN-13/AC-01 … 03; CN-15/AC-01 … 03; CN-23/AC-01, 02, 08; CN-24/AC-03.

**Files:** Sửa `cards.ts`, `debt.ts`, `trade.ts`, `info.ts`, `bot.ts`, `index.ts` và test.

**Interfaces:**
- `CARDS[id] = { name, text, effect }`, `Decks = { henXui, troiOi }`, `newDecks`, `drawCard(decks, deck, random)`, `returnCard(decks, card)`, `usePass`, `cardAmount(id, levels)`.
- `Sale = { tile, levels, land }`, `checkSales(sales, player, owners, levels)`, `liquidationValue(player, credits, owners, levels)`, `Holdings = { owners, levels }`.
- `botMove` trả `payDebt` kèm `sales`, `pickFestival` kèm `tile`, `skipBuild`, `declineTakeOver`.
- `suggestTrades(player, owners, partners, levels = {})`.

- [x] Bước 1: viết hàm. Bước 2: test. Bước 3: `pnpm --filter @benden/rules test` và typecheck gói xanh.

## Phase 2 · Giao thức, máy chủ, mô phỏng

### Task P2.1: Giao thức 17, state, bản lưu 9
**Phủ:** —

CN khác: CN-10/AC-01; CN-20/AC-05; CN-24/AC-04.

**Files:** Sửa `packages/protocol/src/index.ts`, `apps/server/src/{state,save,lobby}.ts` và test.

- [x] Bước 1: bỏ `auction`, `lastAuction`, `bank`, `mortgaged`, `bids`, `auctionLeft`; thêm `festival`, các lệnh và bước mới. Bước 2: test.

### Task P2.2: GameRoom theo luật mới
**Phủ:** AC-05

CN khác: CN-03/AC-02; CN-05/AC-07, 11, 12, 15; CN-06/AC-07, 09, 16; CN-07/AC-13, 17, 20, 21; CN-08/AC-13, 18 … 21, 23, 26, 28; CN-09/AC-09, 15; CN-10/AC-10; CN-27/AC-01, 02.

**Files:** Sửa `apps/server/src/GameRoom.ts`, `GameRoom.test.ts`.

- [x] Bước 1: `resolveLanding` chọn một trong mua, xây, thuê rồi mua lại, thẻ, phí, hội chợ. Bước 2: test theo cột Then.

### Task P2.3: Mô phỏng cân bằng
**Phủ:** —

CN khác: CN-22/AC-02, 04, 08, 14; CN-24/AC-05.

**Files:** Sửa `apps/server/src/sim/{game,board,report,run,sim.test}.ts`, `docs/can-bang-kinh-te.md`.

- [x] Bước 1: máy chơi theo luật mới. Bước 2: test. Bước 3: `pnpm mo-phong` 2, 3, 4 người, ghi kết quả; ván chưa xong trên 5% hay chênh thắng trên 5 điểm thì nêu đề xuất, không tự sửa giá.

## Phase 3 · Mô hình nhà

### Task P3.1: 8 kiểu nhà con, 22 khách sạn
**Phủ:** —

CN khác: CN-16/AC-01.

**Files:** Mới script trong `art/source/buildings/` (không sửa file nguồn cũ), GLB ở `apps/web/src/assets/models/nha/`; sửa `apps/web/e2e/buildings.spec.ts`.

- [x] Bước 1: xếp 15 khách sạn cũ vào ô hợp chủ đề, dựng 7 mẫu mới và 3 mái nhà con mới bằng Blender nền. Bước 2: ảnh kiểm từng mẫu. Bước 3: test đọc GLB.

## Phase 4 · Bàn 3D

### Task P4.1: Bố cục 12 × 12, mặt ô
**Phủ:** AC-07

CN khác: CN-14/AC-05; CN-16/AC-02; CN-19/AC-01, 02; CN-25/AC-11.

**Files:** Sửa `apps/web/src/board/{layout,placement,Board,TileText,Owners,Tokens,Stage,View,motion,pose}`; mới `layout.test.ts`; xoá `Scenery.tsx`, GLB `scenery/` và test CN-18.

**Interfaces:** `tilePlacement(id)` trả `{ x, z, rotation, width, depth }`.

- [x] Bước 1: chuyển số từ `scene.html` của bản mẫu. Bước 2: test. Bước 3: chụp so với bản mẫu.

### Task P4.2: Thị trấn quanh hồ, cốc trên hồ
**Phủ:** —

**Files:** Mới `apps/web/src/board/town.ts`, `Town.tsx`; sửa `Dice.tsx`, `Cup.tsx`, `Scene.tsx`.

- [x] Bước 1: chuyển từ mẫu đã duyệt, gộp lưới, màu theo đỉnh, dựng lúc rảnh. Bước 2: đếm tam giác, lệnh vẽ. Bước 3: chụp so.

## Phase 5 · Giao diện trong ván

### Task P5.1: Khung màn, thẻ mua, xây, mua lại
**Phủ:** —

CN khác: CN-03/AC-22; CN-05/AC-18; CN-24/AC-06; CN-25/AC-03, 10, 13, 14, 15; CN-27/AC-04.

**Files:** Sửa `Game.tsx`, `Hud.tsx`, `text.ts`, `voice.ts`, `moods.ts`, `index.css`.

- [x] Bước 1: chuyển từ mẫu. Bước 2: chụp so hai cỡ màn.

### Task P5.2: Hội chợ, Đất của tôi, thiếu tiền, giao dịch, thông tin ô, nhật ký
**Phủ:** AC-08

CN khác: CN-05/AC-17; CN-08/AC-30; CN-09/AC-19; CN-14/AC-04; CN-15/AC-05; CN-25/AC-05, 07.

**Files:** Sửa như P5.1, `Trade.tsx`, `TilePanel.tsx`, `LogPanel.tsx`, `Lobby.tsx`; mới `Land.tsx`.

- [x] Bước 1: chuyển từ mẫu; màn chưa có mẫu dùng lại khối của mẫu gần nhất. Bước 2: chụp so.

## Phase 6 · E2E, hiệu năng, tài liệu

### Task P6.1: Sửa bộ e2e, đo tải
**Phủ:** AC-08

CN khác: mọi case `Chờ (E2E)` còn lại của đợt E.

- [x] Bước 1: sửa từng file trong `apps/web/e2e`, đổi `auction.spec.ts` thành `buy.spec.ts`. Bước 2: chạy trọn bộ. Bước 3: đo tải và khung hình.

### Task P6.2: Kết quả, code.md, PR
**Phủ:** —

- [x] Bước 1: điền "Kiểm bằng", "Kết quả" cho mọi spec; `docs/code.md`. Bước 2: soát AC, typecheck, test, build. Bước 3: PR, merge khi CI xanh.

## Phase 7 · Hòn đảo giữa biển (DY-27)

### Task P7.1: Đảo, biển, cảnh chuyển động
**Phủ:** AC-25

**Files:** mới `apps/web/src/board/Island.tsx`, `islandShape.ts`, `island.test.ts`; sửa `Stage.tsx` (bỏ khung gỗ), `townShape.ts` (tách phần quay của vòng quay), `rest.ts` và `Watchdog.tsx` (nhịp nền không dựng lại bóng, không tính là máy chậm), `ride.ts`, `look.ts`, `Scene.tsx`.

- [x] Bước 1: dựng bản mẫu trong game, chủ dự án duyệt 25-12-2026. Bước 2: đo tốc độ. Bước 3: test, chụp lại hai cỡ màn.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: BOARD, rentOf, checkBuild (packages/rules); Command, TurnStep, GameSnapshot (packages/protocol); GameRoom, state, save, sim (apps/server); board/, Game, Hud, Trade, TilePanel, LogPanel, text, voice (apps/web)
- Vùng ảnh hưởng: rules, protocol, server, web, art (hơn 3 module); graphify affected BOARD sâu 2 ra 64 file
- CN bị ảnh hưởng: CN-01 … CN-10, CN-12 … CN-20, CN-22 … CN-27
- Vùng dùng chung: BOARD, giao thức, state schema, SaveData, tilePlacement, quy ước mô hình, data-testid
- Contract: đổi lệnh, state công khai, bản lưu (không sửa schema SQL)
- Test sẽ chạy: toàn bộ Vitest và Playwright
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Mã ô viết thẳng trỏ nhầm ô khác | Grep số ô cũ trước mỗi phase, dùng hằng số có tên |
| Ván thật đang dở mất khi lên bản mới | Dòng lưu giữ nguyên; báo chủ dự án trước khi merge |
| Bàn to làm điện thoại chậm | Trần 13.000 tam giác, đo ở P6.1 |
| Lệch bản mẫu | So ảnh cuối mỗi phase giao diện |
