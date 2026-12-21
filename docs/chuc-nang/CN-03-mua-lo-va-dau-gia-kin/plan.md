# CN-03 · Mua lô và đấu giá kín: Plan

> Spec: spec.md · Branch: feature/CN-03-mua-lo-va-dau-gia-kin · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Đứng lô hay phà vô chủ thì Mua hoặc Không mua; không mua thì mọi người bỏ giá kín 20 giây, giá cao nhất thắng, hoà thì đấu lại một lần rồi theo thứ tự ưu tiên; chủ lô hiện bằng vạch màu và danh sách.

**Architecture:** Giá và hàm chốt đấu giá là hàm thuần trong `packages/rules` (`board.ts`, `auction.ts` mới), giá kín truyền vào (spec 7.3). `GameRoom` thêm bước `buy` / `auction` vào lượt, giữ giá kín ở trường riêng, hẹn giờ bằng `this.clock` (spec 7.4, 7.5). Giao thức lên bản 3 (spec 7.2). Web thêm bảng mua, khung đấu giá, danh sách lô và `Owners.tsx` cho vạch chủ lô (spec 5, 7.6).

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18 + @colyseus/schema 5 (`schema()` + `t.*`), React 19, R3F 9 / three r187, Playwright (Edge).

## Global Constraints
- Giá mua (CR): 01 = 60, 02 = 60, 04 = 80; 05 = 100, 07 = 100, 08 = 120; 10 = 140, 11 = 140, 13 = 160; 14 = 180, 16 = 180, 17 = 200; 19 = 220, 21 = 220, 23 = 260; phà 06, 18 = 200 (BR-CN03-01).
- `MIN_BID = 10`, `AUCTION_SECONDS = 20`; hết giờ người chưa gửi tính bỏ qua; giá là số nguyên, không quá CR đang có (BR-CN03-02).
- Ưu tiên khi hoà vòng 2: thứ tự lượt, bắt đầu từ người ngồi sau người đang tới lượt (BR-CN03-03). Người được đấu: mọi ghế trong ván (BR-CN03-04).
- `PROTOCOL_VERSION = 3`. `bid`, `passBid` không kiểm `stateVersion`, kiểm `auctionId`.
- `reason` mới: `not-enough-credits`, `no-offer`, `must-decide`, `auction-running`, `no-auction`, `not-in-auction`, `already-bid`, `bid-too-low`.
- Giá kín không bao giờ nằm trong schema trước khi chốt (BR-07).
- Chữ hiển thị: "Mua", "Không mua", "Không đủ CR", "Mua <tên lô> · <giá> CR", "<tên> đang quyết định mua <tên lô>", "Đấu giá <tên lô> · vòng N", "còn N giây", "Ưu tiên khi hoà: A → B", "Bỏ giá kín", "Bỏ qua", "Đã gửi, chờ người khác", "Chỉ nhóm bằng giá đấu lại", "<tên> trúng <tên lô> với <giá> CR · <tên> <giá>, …", "Không ai trả giá, <tên lô> vẫn vô chủ".
- `data-testid` mới: `buy`, `decline`, `auction`, `auction-timer`, `bid-amount`, `bid`, `pass-bid`, `auction-result`, `owned`.

## Review Focus
Chế độ Demo: các mục dưới đây đều đã có AC `Không (Demo)`; kiểm tay ở P4.2 bằng client thật với máy chủ.
1. Hết 20 giây mà có người chưa gửi: đấu giá vẫn chốt đúng một lần, không treo, không chốt hai lần khi người cuối gửi sát giờ (AC-08).
2. Giá kín không lọt qua state công khai trước khi chốt, kể cả khi nối lại giữa đấu giá (AC-15, AC-16).
3. Ra đôi rồi mua hay đấu giá xong: quay về bước `roll`, không phải `end` (AC-18).
4. Bỏ giá sai: 9, 301 khi có 300, số lẻ, gửi hai lần; vòng 2 người ngoài nhóm hoà gửi (AC-09, AC-10, AC-12).
5. Đứng ô có chủ, ô không bán, đôi lần ba vào ô 09: không mở bước `buy` (AC-17).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/board.test.ts |
| AC-03 | E2E | P4.2 | apps/web/e2e/auction.spec.ts |
| AC-04 | Unit | P1.2 | packages/rules/src/auction.test.ts |
| AC-05 | Unit | P1.2 | packages/rules/src/auction.test.ts |
| AC-06 | Unit | P1.2 | packages/rules/src/auction.test.ts |
| AC-07 | Unit | P1.2 | packages/rules/src/auction.test.ts |
| AC-20 | Tay | P3.2 | kiểm tay cuối CN |

## Phase 1 · Luật giá và đấu giá

### Task P1.1: Giá mua và hàm mua
**Phủ:** AC-01

**Files:**
- Sửa: `packages/rules/src/board.ts`
- Test: `packages/rules/src/board.test.ts`

**Interfaces:**
- Tạo ra: kiểu `Tile` thêm `price: number` cho `lot` và `ferry`; `priceOf(tileId: number): number | null`; `purchase(credits: number, tileId: number): { ok: true; credits: number; price: number } | { ok: false; reason: 'not-for-sale' | 'not-enough-credits' }`.

- [x] **Bước 1: Viết code.** Giá theo Global Constraints; `purchase` không cho âm (BR-03).
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay dòng todo của AC-01:

```ts
it('CN-03/AC-01: mua ô 01 giá 60 thì 1.500 còn 1.440', () => {
  expect(priceOf(1)).toBe(60)
  expect(purchase(1500, 1)).toEqual({ ok: true, credits: 1440, price: 60 })
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm --filter @benden/rules exec vitest run src/board.test.ts`. Mong đợi: PASS.
- [x] **Bước 5: Commit.** `CN-03 P1.1: giá mua và hàm mua`, thân `Phủ: AC-01`.

### Task P1.2: Chốt đấu giá kín
**Phủ:** AC-04, AC-05, AC-06, AC-07

**Files:**
- Mới: `packages/rules/src/auction.ts` (xuất lại ở `src/index.ts`)
- Test: `packages/rules/src/auction.test.ts`

**Interfaces:**
- Tạo ra: `MIN_BID = 10`, `AUCTION_SECONDS = 20`; `type Bids = Record<string, number>` (0 = bỏ qua); `type AuctionOutcome = { winner: string; price: number } | { none: true } | { rebid: string[] }`; `resolveAuction(bids: Bids, round: 1 | 2, priority: readonly string[]): AuctionOutcome`; `auctionPriority(order: readonly string[], turn: string): string[]`.

- [x] **Bước 1: Viết code.** Mọi giá 0 → `none`; một người cao nhất → `winner`; nhiều người cùng cao nhất: vòng 1 → `rebid` (nhóm đó), vòng 2 → người đứng trước nhất trong `priority`. `auctionPriority(['A','B','C'], 'A')` → `['B','C','A']`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay bốn dòng todo:

```ts
it('CN-03/AC-04: Kính 70, Mực 90 thì Mực thắng, trả 90', () => {
  expect(resolveAuction({ Kinh: 70, Muc: 90 }, 1, ['Kinh', 'Muc'])).toEqual({ winner: 'Muc', price: 90 })
})
it('CN-03/AC-05: mọi người bỏ qua thì không ai thắng, lô vẫn vô chủ', () => {
  expect(resolveAuction({ Kinh: 0, Muc: 0 }, 1, ['Kinh', 'Muc'])).toEqual({ none: true })
})
it('CN-03/AC-06: Kính 80, Mực 80, Sóng 50 thì vòng 2 chỉ Kính và Mực', () => {
  const r = resolveAuction({ Kinh: 80, Muc: 80, Song: 50 }, 1, ['Muc', 'Song', 'Kinh'])
  expect('rebid' in r && [...r.rebid].sort()).toEqual(['Kinh', 'Muc'])
})
it('CN-03/AC-07: vòng 2 Kính 100, Mực 100, ưu tiên Mực → Sóng → Kính thì Mực thắng 100', () => {
  expect(resolveAuction({ Kinh: 100, Muc: 100 }, 2, ['Muc', 'Song', 'Kinh'])).toEqual({ winner: 'Muc', price: 100 })
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS, gồm `board.test.ts`, `turn.test.ts`.
- [x] **Bước 5: Commit.** `CN-03 P1.2: chốt đấu giá kín`, thân `Phủ: AC-04, AC-05, AC-06, AC-07`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 2 · Giao thức và máy chủ

### Task P2.1: Giao thức bản 3
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: `PROTOCOL_VERSION = 3`; `TurnStep = 'roll' | 'buy' | 'auction' | 'end'`; `AuctionSnapshot = { id: string; tile: number; round: number; deadline: number; bidders: string[]; submitted: string[]; priority: string[] }` (`id` rỗng = không có đấu giá); `AuctionResultSnapshot = { tile: number; winner: string; price: number; bids: Record<string, number> }` (`tile` = -1 = chưa có, `winner` rỗng = không ai); `GameSnapshot` thêm `owners: Record<string, string>`, `auction: AuctionSnapshot`, `lastAuction: AuctionResultSnapshot`. Spec 7.2 ghi `| null`; schema Colyseus không giữ được `null` cho schema con, nên dùng giá trị rỗng như trên (cùng nghĩa).

- [x] **Bước 1: Viết code.** Các kiểu trên; `bid`, `passBid` đã có trong `Command`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-03 P2.1: giao thức bản 3 (mua, đấu giá, chủ lô)`.

### Task P2.2: Bước mua trong lượt
**Phủ:** — (AC-01, 02, 11, 14, 17, 18, 19 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `priceOf`, `purchase` (P1.1); kiểu P2.1.
- Tạo ra: message `buy`, `decline`; schema `owners: t.map('string')`; trường riêng `rollAgainAfterDecision: boolean`; hàm riêng `finishLanding()` (về `roll` nếu ra đôi, không thì `end`) dùng chung cho mua, chốt đấu giá và đứng ô không bán.

- [x] **Bước 1: Viết code.** Sau `takeRoll`: không `signalLost`, ô có `priceOf` khác null và chưa có trong `owners` → `turnStep = 'buy'`, nhớ `rollAgain`; còn lại gọi `finishLanding()`. `buy`: kiểm `not-your-turn`, `stale-state`, `no-offer` (bước khác `buy`), rồi `purchase` (`not-enough-credits`); đạt thì ghi `owners`, trừ CR, `finishLanding()`. `decline`: kiểm như `buy`, rồi mở đấu giá (P2.3; tạm thời `finishLanding()` cho tới P2.3). `roll`, `endTurn` khi bước `buy` → `must-decide`, bước `auction` → `auction-running`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm --filter @benden/server typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-03 P2.2: bước mua trong lượt`.

### Task P2.3: Đấu giá kín ở máy chủ
**Phủ:** — (AC-03 → 10, 12, 13, 15, 16 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `MIN_BID`, `AUCTION_SECONDS`, `resolveAuction`, `auctionPriority` (P1.2).
- Tạo ra: message `bid`, `passBid`; schema con `AuctionState`, `AuctionResultState` (khai báo bằng `schema()` của @colyseus/schema 5, `bids` của kết quả là `t.map('uint32')`); trường riêng `bids: Map<string, number>` và `auctionTimer`; hàm riêng `openAuction(tile, bidders, round)` và `closeAuction()`.

- [x] **Bước 1: Viết code.** `decline` gọi `openAuction(tile, order, 1)`: `id` mới (UUID), `deadline = Date.now() + AUCTION_SECONDS * 1000`, `priority = auctionPriority(order, turn)`, `turnStep = 'auction'`, hẹn `this.clock.setTimeout(closeAuction, …)`. `bid`: kiểm dạng (`amount` số nguyên, `auctionId` chuỗi, sai thì `bad-command`), `no-auction`, `not-in-auction`, `already-bid`, `bid-too-low`, `not-enough-credits`; ghi vào `bids` riêng, thêm vào `submitted`. `passBid` ghi 0. Đủ mọi `bidders` đã gửi thì `closeAuction()` ngay. `closeAuction()`: huỷ hẹn giờ, người chưa gửi = 0, `resolveAuction`; `rebid` → `openAuction(tile, nhóm, 2)` (giữ `priority`); `winner` → kiểm lại `credits ≥ price`, trừ CR, ghi `owners`; ghi `lastAuction` (kể cả `none`), xoá `auction.id`, `finishLanding()`. Chỉ chốt khi `auction.id` còn khớp (chống chốt hai lần).
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm --filter @benden/server typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Chạy thử với hai client.** Script tạm trong `apps/web` (như CN-02, xoá sau khi chạy) với máy chủ `pnpm --filter @benden/server start`: mua, từ chối rồi đấu giá 10/20, bỏ qua cả hai, hết giờ, `bid-too-low`, `already-bid`, state không có giá trước khi chốt. Mong đợi: mọi mục đạt; chờ ~150 ms sau mỗi `commandResult` trước khi đọc state.
- [x] **Bước 4: Commit.** `CN-03 P2.3: đấu giá kín ở máy chủ`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 3 · Giao diện

### Task P3.1: Bảng mua, khung đấu giá, danh sách lô
**Phủ:** —

**Files:**
- Sửa: `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`, `apps/web/src/index.css`

**Interfaces:**
- Dùng: `GameSnapshot` bản 3; `BOARD` (tên, giá).
- Tạo ra: `useGame()` trả thêm `buy(): void`, `decline(): void`, `bid(amount: number): void`, `passBid(): void`. `bid`, `passBid` gửi `auctionId = snapshot.auction.id`.

- [x] **Bước 1: Viết code.** Theo spec mục 5 và chữ ở Global Constraints. Đồng hồ: một `useEffect` đếm lại mỗi giây từ `auction.deadline` khi có đấu giá (`frameloop="demand"` không liên quan, đây là HTML). Ô số `bid-amount` mặc định 10, `min` 10, `max` CR của mình. Dòng người chơi thêm `<span data-testid="owned">` liệt kê tên lô theo `owners`.
- [x] **Bước 2: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-03 P3.1: giao diện mua và đấu giá kín`.

### Task P3.2: Vạch chủ lô trên bàn 3D
**Phủ:** AC-20 (kiểm tay cuối CN)

**Files:**
- Mới: `apps/web/src/board/Owners.tsx`
- Sửa: `apps/web/src/board/layout.ts`, `apps/web/src/App.tsx` (đặt `<Owners>` trong Canvas)

**Interfaces:**
- Dùng: `tilePlacement`, `TOKEN_COLORS`, `snapshot.owners`.
- Tạo ra: `ownerStripPlacement(tileId: number): { x: number; z: number; rotationY: number }` trong `layout.ts` (mép ngoài ô, đối diện dải nhà: lùi `0.42` theo `-in`); `Owners({ snapshot })`.

- [x] **Bước 1: Nạp skill.** `router` → `web-engines:threejs-scene-setup` (R3F, mesh đơn giản, `invalidate`).
- [x] **Bước 2: Viết code.** Mỗi ô có chủ một hộp mảnh `0.9 × 0.02 × 0.06`, màu `TOKEN_COLORS[thứ tự ghế của chủ]`, `emissive` nhẹ; không che tên ô. `Invalidate` hiện có đã theo `snapshot` nên vẽ lại khi `owners` đổi.
- [x] **Bước 3: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [x] **Bước 4: Commit.** `CN-03 P3.2: vạch chủ lô trên bàn`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 4 · E2E và kiểm tay

### Task P4.1: Hàm dùng chung cho e2e, sửa e2e của CN-02
**Phủ:** — (giữ CN-02/AC-07 xanh)

**Files:**
- Mới: `apps/web/e2e/helpers.ts`
- Sửa: `apps/web/e2e/two-players.spec.ts`

**Interfaces:**
- Tạo ra: `clickIfEnabled(button: Locator): Promise<void>`; `openTwoPlayers(browser): Promise<{ a: Page; b: Page }>` (hai trang Kinh, Muc, đã kết nối, thấy 2 người); `chooseOrder(a: Page, b: Page): Promise<{ mover: Page; other: Page }>` (tung chọn thứ tự tới "Đang chơi", trả trang tới lượt).

- [x] **Bước 1: Viết code.** Chuyển `clickIfEnabled` và phần chọn thứ tự của `two-players.spec.ts` sang `helpers.ts`. Vòng tung của CN-02/AC-07 thêm: thấy `decline` thì bấm; thấy `pass-bid` bật ở trang nào thì bấm (đấu giá không ai trả); tới khi có `end-turn`.
- [x] **Bước 2: Chạy.** Lệnh: `pnpm e2e`. Mong đợi: 2 passed.
- [x] **Bước 3: Commit.** `CN-03 P4.1: e2e dùng chung, CN-02 qua được bước mua`.

### Task P4.2: E2E đấu giá hai người và kiểm tay
**Phủ:** AC-03

**Files:**
- Mới: `apps/web/e2e/auction.spec.ts`

**Interfaces:**
- Dùng: `openTwoPlayers`, `chooseOrder`, `clickIfEnabled` (P4.1).

- [x] **Bước 1: Viết test luồng chính.** Thay dòng `test.fixme('CN-03/AC-03: …')` bằng test thật:
  - mở hai trang, chọn thứ tự;
  - hai trang luân phiên: trang tới lượt bấm `roll`, gặp `end-turn` thì bấm, tới khi một trang có `decline` (người đó là `decider`, trang kia `rival`); đọc tên lô từ chữ "Mua <tên lô> · …";
  - `decider` bấm `decline`; cả hai thấy `auction` chứa `Đấu giá <tên lô>`;
  - `decider` điền `bid-amount` 10, bấm `bid`; `rival` điền 20, bấm `bid`;
  - cả hai thấy `auction-result` chứa `Mực trúng <tên lô> với 20 CR` hoặc `Kính trúng …` theo tên của `rival`; CR của `rival` trong `position` giảm đúng 20; dòng của `rival` có `owned` chứa tên lô.
- [x] **Bước 2: Chạy, thấy pass.** Lệnh: `pnpm e2e`. Mong đợi: 3 passed; chạy lại 2 lần vẫn xanh.
- [x] **Bước 3: Kiểm tay** năm mục Review Focus bằng script client tạm (xoá sau khi chạy) và AC-20 theo bước kiểm tay dưới bảng AC của spec (`pnpm dev:server`, `pnpm dev:web`, hai tab); ghi kết quả vào bản tóm tắt nhánh.
- [x] **Bước 4: Commit.** `CN-03 P4.2: e2e đấu giá hai người`, thân `Phủ: AC-03`.

Cuối phase (cuối CN): `pnpm test`, `pnpm e2e`, `node scripts/quy-trinh/soat-ac.mjs CN-03`.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/board.ts (Tile, BOARD, priceOf, purchase), packages/rules/src/auction.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts, apps/server/src/GameRoom.ts (roll(), endTurn(), messages), apps/web/src/net/useGame.ts, apps/web/src/App.tsx, apps/web/src/board/layout.ts, apps/web/src/board/Owners.tsx (mới), apps/web/e2e/helpers.ts (mới), apps/web/e2e/two-players.spec.ts
- Vùng ảnh hưởng: 12 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; BOARD; tilePlacement/layout.ts; data-testid
- Contract: xử lý buy/decline/bid/passBid, reason mới, GameSnapshot thêm owners/auction/lastAuction, turnStep thêm buy/auction; PROTOCOL_VERSION 2 → 3
- Test sẽ chạy: packages/rules/src/board.test.ts, packages/rules/src/turn.test.ts, packages/rules/src/auction.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Hẹn giờ chốt hai lần hoặc chốt nhầm đấu giá đã xong | Một hàm `closeAuction()`, huỷ hẹn giờ, chỉ chốt khi `auction.id` còn khớp |
| Giá kín lọt vào state | Giá chỉ ở `bids` riêng; schema chỉ có `submitted` tới khi chốt; kiểm ở P2.3 bước 3 |
| E2E chập chờn vì xúc xắc (lâu mới đứng lô vô chủ) | 15/24 ô bán được, vòng lặp có thời hạn 30 giây; chạy lại 3 lần |
| E2E CN-02 vỡ vì bước mua chen vào | Sửa ở P4.1 trước khi viết e2e mới |
| Schema con và `null` trong Colyseus | Dùng giá trị rỗng (`id` rỗng, `tile` -1) như P2.1 |
