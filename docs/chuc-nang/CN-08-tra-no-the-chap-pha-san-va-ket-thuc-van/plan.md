# CN-08 · Trả nợ, thế chấp, phá sản và kết thúc ván: Plan

> Spec: spec.md · Branch: feature/CN-08-tra-no-the-chap-pha-san-va-ket-thuc · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Bán nhà, thế chấp, chuộc trong lượt mình; thiếu CR thì vào bảng trả nợ, đủ thì máy chủ tự trả; không thể đủ thì phá sản ngay; còn một người thì ván kết thúc.

**Architecture:** Giá thế chấp, kiểm bán, thế chấp, chuộc, giá trị bán hết, phá sản là hàm thuần trong `packages/rules/src/debt.ts`; `rentOf` và `checkBuild` thêm tham số `mortgaged`. Máy chủ gom bốn chỗ trả thiếu vào một hàm `charge` mở nợ (bước `debt`) hay cho phá sản, xử lý ba lệnh `mortgage`, `unmortgage`, `sellBuilding`, bỏ người phá sản khỏi thứ tự lượt, chuyển giai đoạn `ended`. Web có mục "Tài sản", dòng nợ, phá sản, người thắng.

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18 (@colyseus/schema 5 `schema()` + `t.*`), React 19.

## Global Constraints
- Thế chấp lô hay phà: nửa giá mua; chuộc: giá thế chấp + 10%, làm tròn lên (BR-CN08-01). Bảng ở mục 4 của spec (ví dụ ô 08: 60 / 66; phà: 100 / 110).
- Bán công trình: nửa phí xây của khu mỗi cấp; chỉ bán ở lô cấp cao nhất khu. Khách sạn → cấp 4, lấy 4 nhà từ kho, khách sạn +1; kho dưới 4 nhà thì lô về cấp 0, nhận nửa phí 5 cấp, nhà trong kho không đổi (BR-CN08-02).
- Thế chấp khi cả khu không có công trình; phà lúc nào cũng được. Lô thế chấp không sinh thuê; khu có lô thế chấp không xây được (`mortgaged`); vẫn gấp đôi đủ khu, vẫn đếm phà (BR-CN08-03).
- Thế chấp, chuộc, bán: lượt mình, bước `roll`, `end`, `debt`; chuộc không làm được khi nợ (BR-CN08-04).
- Thiếu CR: CR + nửa phí mọi cấp + giá thế chấp các lô, phà chưa thế chấp ≥ nợ thì mở nợ, không trả từng phần, đủ thì tự trả hết; không thì phá sản ngay (BR-CN08-05).
- Phá sản vì nợ người chơi: chủ nợ nhận CR + nửa phí mọi công trình + mọi lô, phà (thế chấp giữ nguyên). Nợ ngân hàng: lô, phà vô chủ, xoá thế chấp, công trình về kho. Thẻ thông hành về cuối bộ. Người phá sản ra khỏi `order` (BR-CN08-06).
- Còn một người: `phase` = `ended`, `winner`, mọi lệnh `game-over` (BR-CN08-07).
- `reason` mới: `in-debt`, `game-over`, `has-buildings`, `already-mortgaged`, `not-mortgaged`, `mortgaged`, `no-building`.
- Chữ: nút `sell-building` "Bán nhà (+25 CR)" / "Bán khách sạn (+75 CR)", `mortgage` "Thế chấp (+60 CR)", `unmortgage` "Chuộc (66 CR)"; `debt` "Kính đang trả nợ Mực 44 CR" / "Kính đang trả nợ ngân hàng 100 CR", người nợ thêm " · đang có 30 CR"; `last-bankrupt` "Kính phá sản, tài sản về Mực" / "… về ngân hàng"; `winner` "Mực thắng ván"; dòng người chơi " · phá sản"; danh sách lô " (thế chấp)".
- `PROTOCOL_VERSION = 8`; `GamePhase` + `'ended'`; `TurnStep` + `'debt'`; `GameSnapshot` + `mortgaged`, `debt { debtor, creditor, amount, reason }`, `lastBankrupt { player, creditor }`, `winner`; `PlayerSnapshot.bankrupt`.

## Review Focus
Chế độ Demo: các mục dưới đây có AC `Không (Demo)`; kiểm ở P1 (kiểm nhanh bằng `tsx`) và P2.3 (client thật).
1. Phá sản trong lượt mình khi ba người: lượt sang người kế, bước `roll`, đấu giá không mời người phá sản (AC-25).
2. Nợ phí Mất tín hiệu lần ba: quân đã đi, trả xong mới xử lý ô đứng (AC-23).
3. Ra đôi rồi nợ, trả xong vẫn tung tiếp (AC-24).
4. Bán khách sạn khi kho thiếu nhà (AC-29).
5. Lô thế chấp không thu thuê, khu có lô thế chấp không xây (AC-15, AC-16).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/debt.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/debt.test.ts |
| AC-03 | Unit | P1.1 | packages/rules/src/debt.test.ts |
| AC-04 | Unit | P1.1 | packages/rules/src/debt.test.ts |
| AC-05 | Unit | P1.2 | packages/rules/src/debt.test.ts |
| AC-06 | Unit | P1.2 | packages/rules/src/debt.test.ts |
| AC-07 | Unit | P1.2 | packages/rules/src/debt.test.ts |
| AC-08 | Unit | P1.2 | packages/rules/src/debt.test.ts |
| AC-09 | Unit | P1.2 | packages/rules/src/debt.test.ts |
| AC-10 | Tay | P3.2 | kiểm tay cuối CN |

## Phase 1 · Luật thế chấp, bán, nợ và phá sản

### Task P1.1: Thế chấp, chuộc, bán công trình
**Phủ:** AC-01, AC-02, AC-03, AC-04

**Files:**
- Mới: `packages/rules/src/debt.ts`
- Sửa: `packages/rules/src/rent.ts` (`rentOf`), `packages/rules/src/build.ts` (`checkBuild`), `packages/rules/src/index.ts`
- Test: `packages/rules/src/debt.test.ts`

**Interfaces:**
- Dùng: `BOARD`, `BUILD_COST`, `lotsIn`, `priceOf` (`board.ts`); `Levels`, `Bank`, `levelOf` (`build.ts`); `Owners` (`rent.ts`).
- Tạo ra: `type Mortgaged = Readonly<Record<string, boolean>>`; `mortgageValue(tileId: number): number` (0 với ô không mua được); `redeemCost(tileId: number): number`; `checkMortgage(tileId, player: string, owners: Owners, levels: Levels, mortgaged: Mortgaged): { ok: true; value: number } | { ok: false; reason: 'not-a-lot' | 'not-owner' | 'already-mortgaged' | 'has-buildings' }`; `checkUnmortgage(tileId, player, credits: number, owners, mortgaged): { ok: true; cost: number } | { ok: false; reason: 'not-a-lot' | 'not-owner' | 'not-mortgaged' | 'not-enough-credits' }`; `checkSell(tileId, player, owners, levels, bank: Bank): { ok: true; refund: number; level: number; bank: Bank } | { ok: false; reason: 'not-a-lot' | 'not-owner' | 'no-building' | 'uneven' }`. `rentOf(tileId, owners, levels = {}, mortgaged = {})` trả `null` khi ô thế chấp. `checkBuild(…, bank, mortgaged = {})` thêm lý do `mortgaged` ngay sau `need-district`.

- [x] **Bước 1: Viết code.** Theo Global Constraints. "Không mua được" (lô, phà) thì `not-a-lot`. `checkSell` chỉ cho lô; kho thiếu nhà khi bán khách sạn thì bỏ qua luật bán đều.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi (máy chủ, web gọi `rentOf`, `checkBuild` không đổi nhờ tham số mặc định).
- [x] **Bước 3: Viết test luồng chính.**

```ts
const pho = { '5': 'kinh', '7': 'kinh', '8': 'kinh' }
it('CN-08/AC-01: thế chấp ô 08 (giá 120) thì 100 thành 160', () => {
  const r = checkMortgage(8, 'kinh', pho, {}, {})
  expect(r).toEqual({ ok: true, value: 60 })
  expect(100 + (r.ok ? r.value : 0)).toBe(160)
})
it('CN-08/AC-02: chuộc ô 08 trả 66, 160 còn 94', () => {
  expect(checkUnmortgage(8, 'kinh', 160, pho, { '8': true })).toEqual({ ok: true, cost: 66 })
})
it('CN-08/AC-03: bán nhà ô 05 (cấp 2, 2, 2) nhận 25, cấp 1, kho 26 → 27', () => {
  expect(checkSell(5, 'kinh', pho, { '5': 2, '7': 2, '8': 2 }, { houses: 26, hotels: 12 }))
    .toEqual({ ok: true, refund: 25, level: 1, bank: { houses: 27, hotels: 12 } })
})
it('CN-08/AC-04: bán khách sạn ô 23 nhận 75, cấp 4, kho 10 → 6 nhà, 11 → 12 khách sạn', () => {
  const tt = { '19': 'kinh', '21': 'kinh', '23': 'kinh' }
  expect(checkSell(23, 'kinh', tt, { '19': 4, '21': 4, '23': 5 }, { houses: 10, hotels: 11 }))
    .toEqual({ ok: true, refund: 75, level: 4, bank: { houses: 6, hotels: 12 } })
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS, test cũ CN-04, CN-05 vẫn xanh.
- [x] **Bước 5: Kiểm nhanh Review Focus 4, 5** bằng `tsx` (Demo, không viết test): `checkMortgage(7, …, { '5': 1 })` → `has-buildings`; `checkSell(8, …, { '5': 2, '7': 2, '8': 1 })` → `uneven`; `checkSell(1, …, {})` → `no-building`; bán khách sạn ô 23 khi kho 2 nhà → `refund` 375, cấp 0, kho `{ houses: 2, hotels: +1 }`; `rentOf(8, pho, {}, { '8': true })` → `null`; `rentOf(5, pho, {}, { '8': true })` vẫn gấp đôi; `checkBuild(5, …, { '8': true })` → `mortgaged`; `checkUnmortgage(8, 'kinh', 50, …)` → `not-enough-credits`.
- [x] **Bước 6: Commit.** `CN-08 P1.1: thế chấp, chuộc, bán công trình`, thân `Phủ: AC-01, AC-02, AC-03, AC-04`.

### Task P1.2: Mở nợ, phá sản, người thắng
**Phủ:** AC-05, AC-06, AC-07, AC-08, AC-09

**Files:**
- Sửa: `packages/rules/src/debt.ts`
- Test: `packages/rules/src/debt.test.ts`

**Interfaces:**
- Tạo ra: `liquidationValue(player: string, credits: number, owners: Owners, levels: Levels, mortgaged: Mortgaged): number`; `settleCharge(credits: number, amount: number, liquidation: number): 'pay' | 'debt' | 'bankrupt'`; `type Holdings = { owners: Record<string, string>; levels: Record<string, number>; mortgaged: Record<string, boolean>; bank: Bank }`; `bankrupt(player: string, creditor: string /* '' là ngân hàng */, credits: number, h: Holdings): { holdings: Holdings; toCreditor: number }`; `winnerOf(remaining: readonly string[]): string | null`.

- [x] **Bước 1: Viết code.** `liquidationValue` = CR + Σ cấp × nửa phí xây khu + Σ giá thế chấp các lô, phà chưa thế chấp của người đó. `settleCharge`: CR ≥ nợ → `pay`; liquidation ≥ nợ → `debt`; còn lại `bankrupt`. `bankrupt`: công trình về kho (khách sạn: 1 khách sạn; nhà: số cấp), cấp 0; chủ nợ là người chơi thì lô, phà sang chủ nợ (thế chấp giữ), `toCreditor` = CR + nửa phí mọi cấp; ngân hàng thì xoá chủ, xoá thế chấp, `toCreditor` 0. `winnerOf`: đúng một người thì trả người đó.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.**

```ts
it('CN-08/AC-05: Kính 30 CR, có ô 08, nợ thuê 44 thì mở nợ (tổng 90 ≥ 44)', () => {
  const v = liquidationValue('kinh', 30, { '8': 'kinh' }, {}, {})
  expect(v).toBe(90)
  expect(settleCharge(30, 44, v)).toBe('debt')
})
it('CN-08/AC-06: thế chấp ô 08 khi nợ 44 thì đủ, tự trả: còn 46', () => {
  const r = checkMortgage(8, 'kinh', { '8': 'kinh' }, {}, {})
  const credits = 30 + (r.ok ? r.value : 0)
  expect(settleCharge(credits, 44, credits)).toBe('pay')
  expect(credits - 44).toBe(46)
})
it('CN-08/AC-07: Kính 10 CR, có ô 01, nợ Mực 44 thì phá sản; Mực nhận 10 CR và ô 01', () => {
  const owners = { '1': 'kinh', '23': 'muc' }
  expect(settleCharge(10, 44, liquidationValue('kinh', 10, owners, {}, {}))).toBe('bankrupt')
  const r = bankrupt('kinh', 'muc', 10, { owners, levels: {}, mortgaged: {}, bank: { houses: 32, hotels: 12 } })
  expect(r.toCreditor).toBe(10)
  expect(r.holdings.owners).toEqual({ '1': 'muc', '23': 'muc' })
})
it('CN-08/AC-08: Kính nợ ngân hàng 200 (tổng 195) thì phá sản; lô vô chủ, hết thế chấp, kho 32 nhà', () => {
  const owners = { '1': 'kinh', '2': 'kinh', '4': 'kinh', '6': 'kinh' }
  const levels = { '1': 1, '2': 1, '4': 1 }
  const mortgaged = { '6': true }
  expect(liquidationValue('kinh', 20, owners, levels, mortgaged)).toBe(195)
  const r = bankrupt('kinh', '', 20, { owners, levels, mortgaged, bank: { houses: 29, hotels: 12 } })
  expect(r.holdings).toEqual({ owners: {}, levels: {}, mortgaged: {}, bank: { houses: 32, hotels: 12 } })
  expect(r.toCreditor).toBe(0)
})
it('CN-08/AC-09: hai người, Kính phá sản thì Mực thắng', () => {
  expect(winnerOf(['muc'])).toBe('muc')
  expect(winnerOf(['muc', 'song'])).toBeNull()
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS.
- [x] **Bước 5: Kiểm nhanh** bằng `tsx`: phá sản vì nợ Mực khi có ô 23 khách sạn và ô 08 thế chấp → Mực nhận ô 08 vẫn thế chấp, `toCreditor` gồm 375, kho +1 khách sạn.
- [x] **Bước 6: Commit.** `CN-08 P1.2: mở nợ, phá sản, người thắng`, thân `Phủ: AC-05, AC-06, AC-07, AC-08, AC-09`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 2 · Giao thức và máy chủ

### Task P2.1: Giao thức bản 8
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: theo dòng cuối Global Constraints; `DebtSnapshot = { debtor: string; creditor: string; amount: number; reason: '' | 'rent' | 'fee' | 'card' | 'signal' }`; `BankruptSnapshot = { player: string; creditor: string }`.

- [x] **Bước 1: Viết code.**
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm --filter @benden/protocol typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-08 P2.1: giao thức bản 8 (nợ, thế chấp, phá sản, người thắng)`.

### Task P2.2: Lệnh thế chấp, chuộc, bán công trình
**Phủ:** — (AC-11 → AC-20, AC-28 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `checkMortgage`, `checkUnmortgage`, `checkSell` (P1.1).
- Tạo ra: schema `GameState.mortgaged = t.map('boolean')`; message `mortgage`, `unmortgage`, `sellBuilding` (validator chung `isTileCommand`, `tile` số nguyên 0–23); `collectRent` và `build` truyền `mortgaged`.

- [x] **Bước 1: Viết code.** Mỗi lệnh: `checkTurn` → `pendingDecision` (bước `buy`, `auction`) → kiểm luật → đổi CR, `mortgaged`, `levels`, `bank`, `stateVersion++`. Bước khác `roll`, `end` (và `debt` ở P2.3) thì `must-end-turn`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-08 P2.2: lệnh thế chấp, chuộc, bán công trình`.

### Task P2.3: Nợ, phá sản, kết thúc ván ở máy chủ
**Phủ:** — (AC-05 → AC-09, AC-17, AC-21 → AC-27 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `liquidationValue`, `settleCharge`, `bankrupt`, `winnerOf` (P1.2); `returnCard` (`cards.ts`).
- Tạo ra: schema `DebtState { debtor, creditor, amount, reason }`, `BankruptState { player, creditor }`, `GameState.debt`, `GameState.lastBankrupt`, `GameState.winner`, `PlayerState.bankrupt`; hàm riêng `charge(debtor, creditor, amount, reason, next: 'finish' | { tile: number })` (`pay` thì trả rồi chạy `next`; `debt` thì `turnStep = 'debt'` và nhớ `next`; `bankrupt` thì `declareBankrupt`); `trySettleDebt()` gọi sau mỗi `mortgage`, `sellBuilding` khi đang nợ; `declareBankrupt(player, creditor)`.

- [x] **Bước 1: Viết code.** Thay trả thiếu ở `collectRent` (chủ nợ là chủ lô; `lastRent.paid` ghi khi trả), `chargeFee`, `drawCard` (lá Bảo trì), `rollWhileLost` (trượt lần ba: hoàn phần đã trừ, mở nợ 50, `next` là xử lý ô đứng). `pendingDecision` trả `in-debt` khi bước `debt` cho mọi lệnh trừ `mortgage`, `sellBuilding`. `declareBankrupt`: áp `bankrupt`, cộng `toCreditor`, trả Thẻ thông hành về bộ, `bankrupt` true, ghi `lastBankrupt`; chuyển lượt sang người kế, bỏ khỏi `order`; `winnerOf(order)` có người thì `phase = 'ended'`, `winner`. `handle` trả `game-over` khi `ended`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Chạy thử hai và ba client.** Script tạm trong `apps/web`, chạy bằng `../server/node_modules/.bin/tsx` (xoá sau khi chạy), máy chủ `pnpm --filter @benden/server start` (khởi động lại trước mỗi lượt chạy): mua mọi thứ, xây khi được, thế chấp hay bán khi đang nợ tới khi tự trả, chơi tới khi kết thúc ván. Kiểm: CR mỗi lần thế chấp, chuộc, bán đúng hàm luật; nợ mở đúng `settleCharge`, đủ thì tự trả, chủ nợ nhận đúng; `roll`/`endTurn` khi nợ → `in-debt`; phá sản đúng `bankrupt`; ba người thì ván tiếp, người phá sản không còn tới lượt; còn một người thì `ended`, mọi lệnh `game-over`; lô thế chấp không thu thuê; tổng nhà, khách sạn trên bàn + kho luôn 32 và 12. Mong đợi: 0 lỗi.
- [x] **Bước 4: Commit.** `CN-08 P2.3: nợ, phá sản, kết thúc ván ở máy chủ`.

Cuối phase: `pnpm typecheck` và `pnpm build`; `pnpm --filter @benden/web e2e`.

## Phase 3 · Giao diện và kiểm tay

### Task P3.1: Mục Tài sản, dòng nợ, phá sản, người thắng
**Phủ:** AC-10 (kiểm tay cuối CN)

**Files:**
- Sửa: `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`, `apps/web/src/index.css`

**Interfaces:**
- Dùng: `snapshot.mortgaged`, `debt`, `lastBankrupt`, `winner`, `players[id].bankrupt` (P2.1); `checkMortgage`, `checkUnmortgage`, `checkSell`, `mortgageValue`, `redeemCost` (P1.1).
- Tạo ra: `useGame()` trả thêm `mortgage(tile)`, `unmortgage(tile)`, `sellBuilding(tile)`; component `AssetPanel` trong `App.tsx`.

- [ ] **Bước 1: Viết code.** Chữ và `data-testid` theo Global Constraints và mục 5 của spec. `AssetPanel` hiện khi tới lượt mình, bước `roll`, `end`, `debt`; nút tắt khi hàm luật trả `ok: false`. Khi `ended`: ẩn nút tung, Kết thúc lượt, hiện `winner`.
- [ ] **Bước 2: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [ ] **Bước 3: Commit.** `CN-08 P3.1: mục Tài sản, dòng nợ, phá sản, người thắng`.

### Task P3.2: Kiểm tay luồng chính
**Phủ:** AC-10

**Files:** không đổi code.

- [ ] **Bước 1: Kiểm tay AC-10** theo bước dưới bảng AC của spec: hai trang Edge (Playwright, `--use-angle=swiftshader`, script tạm trong `apps/web/e2e/`, xoá sau khi chạy), bấm nút thật: mua, xây, thế chấp, chuộc, bán; chơi tới khi có nợ, trả bằng thế chấp, rồi tới khi phá sản và có người thắng; chụp hai trang ở từng lúc; ảnh ở scratchpad.
- [ ] **Bước 2: Chạy cuối CN.** Lệnh: `pnpm test`, `pnpm --filter @benden/web e2e`, `node scripts/quy-trinh/soat-ac.mjs CN-08`. Mong đợi: xanh, soát đạt.

Cuối phase (cuối CN): ghi kết quả vào spec, sửa `docs/code.md` (`debt.ts`, giao thức bản 8, ba lệnh, bước `debt`, giai đoạn `ended`, `reason` và `data-testid` mới), commit `CN-08: hoàn tất`.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/debt.ts (mới), packages/rules/src/rent.ts (rentOf), packages/rules/src/build.ts (checkBuild), packages/rules/src/index.ts, packages/protocol/src/index.ts, apps/server/src/GameRoom.ts (resolveLanding, collectRent, chargeFee, drawCard, rollWhileLost, finishLanding, endTurn, messages), apps/web/src/net/useGame.ts, apps/web/src/App.tsx, apps/web/src/index.css
- Vùng ảnh hưởng: 13 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-04, CN-05, CN-06, CN-07, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; data-testid; hàm luật rentOf, checkBuild
- Contract: xử lý sellBuilding, mortgage, unmortgage; reason mới; GamePhase 'ended', TurnStep 'debt'; GameSnapshot thêm mortgaged, debt, lastBankrupt, winner; PlayerSnapshot.bankrupt; PROTOCOL_VERSION 7 → 8
- Test sẽ chạy: packages/rules/src/*.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Bỏ sót một chỗ trả thiếu, người chơi âm CR hay trả từng phần | Một hàm `charge` chung; script kiểm CR không âm và đúng hàm luật |
| Bỏ người phá sản khỏi `order` làm lượt nhảy sai | Chuyển lượt trước khi bỏ; chạy thử ba client |
| Ván treo ở bước `debt` khi không bán được gì | `settleCharge` chỉ mở nợ khi bán hết đủ trả; kho thiếu nhà vẫn bán được khách sạn (BR-CN08-02) |
| Tổng nhà, khách sạn lệch sau phá sản | Script kiểm tổng trên bàn + kho = 32 và 12 |
| Ván dài mới tới phá sản khi kiểm tay | Bot mua và xây mọi thứ; có thể cần chạy lâu |
