# CN-07 · Thẻ sự kiện và phí hạ tầng: Plan

> Spec: spec.md · Branch: feature/CN-07-the-su-kien-va-phi-ha-tang · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Đứng ô 03, 12, 20 thì rút một lá từ bộ 6 lá máy chủ xáo và áp ngay; đứng ô 15 thì trả 100 CR; Thẻ thông hành giữ lại để ra khỏi Mất tín hiệu; mọi người thấy lá và phí vừa có.

**Architecture:** Bộ thẻ, xáo, rút, hiệu ứng lá, dùng Thẻ thông hành và phí là hàm thuần trong `packages/rules/src/cards.ts`, nhận `random` từ máy chủ. Máy chủ giữ bộ thẻ trong trường riêng (không vào schema), áp lá và phí trong `resolveLanding`, xử lý `useCard`. Web hiện dòng lá, dòng phí, thẻ đang giữ và nút dùng thẻ.

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18 (@colyseus/schema 5 `schema()` + `t.*`), React 19.

## Global Constraints
- Ô 15 Phí hạ tầng: 100 CR cho ngân hàng (BR-CN07-01).
- Bộ 6 lá: `courier-1`, `courier-2` (Thư chuyển phát nhanh: +80 CR); `maintenance-1`, `maintenance-2` (Bảo trì máy phát: 20 CR mỗi lô cấp 1–4, 50 CR mỗi lô cấp 5 của người rút); `pass-1`, `pass-2` (Thẻ thông hành: giữ) (BR-CN07-02).
- Bộ gồm `pile` (chưa rút, lá trên cùng là phần tử đầu) và `used` (đã áp, theo thứ tự về). Rút lá đầu `pile`; lá áp xong vào cuối `used`; Thẻ thông hành ở với người giữ, dùng xong vào cuối `used`. `pile` rỗng thì xáo `used` thành `pile` mới (BR-CN07-03). Thứ tự bộ không vào state công khai (BR-07).
- Dùng Thẻ thông hành: người tới lượt, Mất tín hiệu, bước `roll`; hết Mất tín hiệu, số lần thử 0, rồi tung như thường (BR-CN07-04).
- Thiếu tiền khi trả phí hay bảo trì: trả hết số đang có (BR-CN07-05).
- `useCard` `reason`: `bad-command`, `wrong-phase`, `not-your-turn`, `stale-state`, `must-decide`, `auction-running`, `must-end-turn`, `not-signal-lost`, `no-card`.
- Chữ: `last-card` "Kính rút Thư chuyển phát nhanh: nhận 80 CR", "Kính rút Bảo trì máy phát: trả 70 CR" (+ " · thiếu N CR"), "Kính rút Thẻ thông hành: giữ để ra khỏi Mất tín hiệu"; `last-fee` "Mực trả 100 CR Phí hạ tầng" (+ " · thiếu N CR"); dòng người chơi " · giữ Thẻ thông hành" / " · giữ 2 Thẻ thông hành"; nút `use-card` "Dùng Thẻ thông hành"; `last-signal` "Kính dùng Thẻ thông hành, ra khỏi Mất tín hiệu".
- `PROTOCOL_VERSION = 7`; người chơi thêm `cards: string[]`; `GameSnapshot` thêm `lastCard { player, card, amount, paid }`, `lastFee { player, fee, paid }`; `SignalSnapshot.reason` thêm `'card'`.

## Review Focus
Chế độ Demo: các mục dưới đây đều có AC `Không (Demo)`; kiểm ở P1.1 (hàm luật) và P2.2 (client thật).
1. Hai Thẻ thông hành đều đang bị giữ: bộ xáo lại chỉ gồm 4 lá đã dùng (AC-17).
2. Bảo trì khi thiếu CR hay không có công trình: trả hết số đang có / trả 0 (AC-09, AC-10).
3. Rút thẻ bằng lần tung đôi: vẫn được tung tiếp (AC-18).
4. State công khai không có thứ tự bộ (AC-16).
5. Ra khỏi Mất tín hiệu rồi đứng ô sự kiện hay ô 15: vẫn rút hay trả phí (spec mục 6).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/cards.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/cards.test.ts |
| AC-03 | Unit | P1.1 | packages/rules/src/cards.test.ts |
| AC-04 | Unit | P1.1 | packages/rules/src/cards.test.ts |
| AC-05 | Unit | P1.1 | packages/rules/src/cards.test.ts |
| AC-06 | Unit | P1.1 | packages/rules/src/cards.test.ts |
| AC-07 | Tay | P3.2 | kiểm tay cuối CN |
| AC-17 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-20 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-21 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-22 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-23 | Unit | P4.1 | packages/rules/src/cards.test.ts |
| AC-24 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-25 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-26 | Unit | P4.1 | packages/rules/src/cards.test.ts |
| AC-28 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-27 | E2E | P5.1 | apps/web/e2e/cards.spec.ts |

## Phase 1 · Luật bộ thẻ và phí

### Task P1.1: Bộ thẻ, hiệu ứng lá, Thẻ thông hành, phí hạ tầng
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06

**Files:**
- Mới: `packages/rules/src/cards.ts`
- Sửa: `packages/rules/src/index.ts`
- Test: `packages/rules/src/cards.test.ts`

**Interfaces:**
- Dùng: `payRent` (`rent.ts`).
- Tạo ra: `INFRA_TILE = 15`, `INFRA_FEE = 100`, `EVENT_TILES = [3, 12, 20]`; `type CardKind = 'courier' | 'maintenance' | 'pass'`; `CARD_NAMES: Record<CardKind, string>`; `DECK_IDS: readonly string[]` (6 mã); `cardKind(id: string): CardKind`; `type Deck = { pile: string[]; used: string[] }`; `shuffle<T>(items: readonly T[], random: () => number): T[]`; `newDeck(random: () => number): Deck`; `draw(deck: Deck, random: () => number): { card: string; deck: Deck }`; `returnCard(deck: Deck, card: string): Deck`; `cardEffect(id: string, credits: number, ownedLevels: readonly number[]): { credits: number; amount: number; paid: number; keep: boolean }`; `usePass(held: readonly string[], cardId: string, deck: Deck): { ok: true; held: string[]; deck: Deck } | { ok: false; reason: 'no-card' }`; `payFee(credits: number): { credits: number; paid: number }`.

- [x] **Bước 1: Viết code.** Theo Global Constraints. `shuffle` là Fisher–Yates dùng `random()` trong [0, 1). `draw` lấy `pile[0]`; `pile` rỗng thì `pile = shuffle(used)`, `used = []` trước khi lấy. `cardEffect`: courier `amount` 80 `paid` 0; maintenance `amount` = 20 × số lô cấp 1–4 + 50 × số lô cấp 5, trả bằng `payRent`; pass `keep` true, CR không đổi. `usePass`: `cardId` không có trong `held` hoặc không phải lá `pass` thì `no-card`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay sáu dòng todo:

```ts
const identity = () => 0.999 // giữ nguyên thứ tự khi xáo
it('CN-07/AC-01: đứng ô 15 thì trả 100, 1.500 còn 1.400', () => {
  expect(payFee(1500)).toEqual({ credits: 1400, paid: 100 })
})
it('CN-07/AC-02: Thư chuyển phát nhanh nhận 80, 1.500 thành 1.580, lá về cuối bộ', () => {
  const { card, deck } = draw({ pile: ['courier-1', 'pass-1'], used: [] }, identity)
  expect(card).toBe('courier-1')
  expect(cardEffect(card, 1500, [])).toMatchObject({ credits: 1580, amount: 80, keep: false })
  expect(returnCard(deck, card)).toEqual({ pile: ['pass-1'], used: ['courier-1'] })
})
it('CN-07/AC-03: Bảo trì máy phát với ô cấp 2 và ô cấp 5 thì trả 70, còn 1.430', () => {
  expect(cardEffect('maintenance-1', 1500, [2, 5, 0])).toMatchObject({ credits: 1430, amount: 70, paid: 70 })
})
it('CN-07/AC-04: rút Thẻ thông hành thì giữ, CR không đổi, bộ còn 5 lá', () => {
  const pile = ['pass-1', 'courier-1', 'courier-2', 'maintenance-1', 'maintenance-2', 'pass-2']
  const { card, deck } = draw({ pile, used: [] }, identity)
  expect(card).toBe('pass-1')
  expect(cardEffect(card, 1500, [])).toMatchObject({ credits: 1500, keep: true })
  expect(deck.pile).toHaveLength(5)
  expect(deck.pile).not.toContain('pass-1')
})
it('CN-07/AC-05: dùng Thẻ thông hành thì không còn giữ, lá về cuối bộ (6 lá)', () => {
  const deck = { pile: ['courier-1', 'courier-2', 'maintenance-1', 'maintenance-2', 'pass-2'], used: [] }
  const r = usePass(['pass-1'], 'pass-1', deck)
  expect(r).toEqual({ ok: true, held: [], deck: { pile: deck.pile, used: ['pass-1'] } })
})
it('CN-07/AC-06: bộ mới 6 lá, mỗi lá mẫu 2 bản; rút lần 7 lấy từ lá đã dùng xáo lại', () => {
  let deck = newDeck(Math.random)
  expect([...deck.pile].sort()).toEqual([...DECK_IDS].sort())
  expect(new Set(deck.pile.map(cardKind))).toEqual(new Set(['courier', 'maintenance', 'pass']))
  for (let i = 0; i < 6; i++) {
    const r = draw(deck, Math.random)
    deck = returnCard(r.deck, r.card)
  }
  expect(deck.pile).toHaveLength(0)
  const seventh = draw(deck, Math.random)
  expect(DECK_IDS).toContain(seventh.card)
  expect(seventh.deck.pile).toHaveLength(5)
  expect(seventh.deck.used).toHaveLength(0)
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS.
- [x] **Bước 5: Kiểm nhanh Review Focus 1, 2** bằng `tsx` (không viết test, Demo): bộ `{ pile: [], used: 4 lá không phải pass }` rút được và `pile` mới 3 lá; `cardEffect('maintenance-1', 30, [5])` → `credits` 0, `paid` 30, `amount` 50; `cardEffect('maintenance-2', 1500, [])` → `amount` 0; `usePass(['pass-1'], 'pass-2', …)` → `no-card`; `payFee(60)` → `paid` 60.
- [x] **Bước 6: Commit.** `CN-07 P1.1: bộ thẻ, hiệu ứng lá, Thẻ thông hành, phí hạ tầng`, thân `Phủ: AC-01, AC-02, AC-03, AC-04, AC-05, AC-06`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 2 · Giao thức và máy chủ

### Task P2.1: Giao thức bản 7
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: `PROTOCOL_VERSION = 7`; `PlayerSnapshot.cards: string[]`; `CardSnapshot = { player: string; card: string; amount: number; paid: number }`; `FeeSnapshot = { player: string; fee: number; paid: number }`; `GameSnapshot.lastCard`, `GameSnapshot.lastFee`; `SignalSnapshot.reason` thêm `'card'`.

- [x] **Bước 1: Viết code.** Các kiểu trên; lệnh `useCard { cardId }` đã có.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm --filter @benden/protocol typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-07 P2.1: giao thức bản 7 (cards, lastCard, lastFee)`.

### Task P2.2: Rút thẻ, phí và dùng thẻ ở máy chủ
**Phủ:** — (AC-01 → 06, 08 → 19 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: hàm P1.1; kiểu P2.1; `resolveLanding`, `setLastSignal`.
- Tạo ra: `PlayerState.cards = t.array('string')`; schema con `CardState { player: t.string(), card: t.string(), amount: t.uint32(), paid: t.uint32() }`, `FeeState { player: t.string(), fee: t.uint32(), paid: t.uint32() }`; `GameState.lastCard`, `GameState.lastFee`; trường riêng `private deck: Deck` (xáo bằng `newDeck(Math.random)` khi vào ván); message `useCard` với validator `isUseCard` (`cardId` chuỗi 1–32 ký tự).

- [x] **Bước 1: Viết code.** `resolveLanding`: ô trong `EVENT_TILES` thì rút, áp `cardEffect` với cấp các lô người đứng sở hữu, `keep` thì thêm vào `player.cards` còn không thì `returnCard`, ghi `lastCard`, rồi `finishLanding`; ô `INFRA_TILE` thì `payFee`, ghi `lastFee`, `finishLanding`. `useCard`: `checkTurn` → `pendingDecision` → bước khác `roll` thì `must-end-turn` → không Mất tín hiệu thì `not-signal-lost` → `usePass`; đạt thì cập nhật `cards`, `deck`, bỏ Mất tín hiệu, `signalTries` 0, `lastSignal` 'card', `stateVersion++`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Chạy thử với hai client.** Script tạm trong `apps/web`, chạy bằng `../server/node_modules/.bin/tsx` (xoá sau khi chạy), máy chủ `pnpm --filter @benden/server start`: chơi nhiều lượt (mua mọi thứ, bỏ qua đấu giá, đang Mất tín hiệu mà giữ thẻ thì dùng thẻ). Kiểm mỗi lần đứng ô sự kiện: `lastCard` mới, CR đổi đúng `cardEffect`, lá `pass` vào `cards`; mỗi lần đứng ô 15: CR −100 (hay hết số đang có), `lastFee`; tổng số lá (bộ ẩn không đọc được, nên đếm: 6 − số lá đang giữ ≥ 4); state JSON không có `deck`/`pile`/`used`; `useCard` khi không Mất tín hiệu → `not-signal-lost`, mã lá không giữ → `no-card`, người khác gửi → `not-your-turn`; dùng thẻ xong hết Mất tín hiệu, `cards` bớt lá, `turnStep` vẫn `roll`; rút thẻ bằng đôi vẫn được tung tiếp. Mong đợi: mọi mục đạt; chờ ~150 ms sau mỗi `commandResult`.
- [x] **Bước 4: Commit.** `CN-07 P2.2: rút thẻ, phí và dùng thẻ ở máy chủ`.

Cuối phase: `pnpm typecheck` và `pnpm build`; `pnpm --filter @benden/web e2e`.

## Phase 3 · Giao diện và kiểm tay

### Task P3.1: Dòng lá, dòng phí, thẻ đang giữ, nút dùng thẻ
**Phủ:** AC-07 (kiểm tay cuối CN)

**Files:**
- Sửa: `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`

**Interfaces:**
- Dùng: `snapshot.players[id].cards`, `snapshot.lastCard`, `snapshot.lastFee` (P2.1); `CARD_NAMES`, `cardKind`, `INFRA_TILE` (P1.1).
- Tạo ra: `useGame()` trả thêm `useCard(cardId: string): void` (đặt tên biến khác `use…` trong component nếu lint hook phàn nàn, ví dụ `playCard`); hàm `cardText(snapshot)`, `feeText(snapshot)` trong `App.tsx`.

- [x] **Bước 1: Viết code.** Chữ theo Global Constraints. Nút `use-card` hiện khi tới lượt mình, Mất tín hiệu, bước `roll`, có lá `pass` trong `cards`; gửi mã lá `pass` đầu tiên. `signalText` thêm nhánh `card`. Dòng `last-card`, `last-fee` hiện sau `last-signal` khi `player` khác rỗng.
- [x] **Bước 2: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-07 P3.1: dòng lá, dòng phí, thẻ đang giữ, nút dùng thẻ`.

### Task P3.2: Kiểm tay luồng chính
**Phủ:** AC-07

**Files:** không đổi code.

- [x] **Bước 1: Kiểm tay AC-07** theo bước dưới bảng AC của spec: hai trang Edge (Playwright, `--use-angle=swiftshader`, script tạm trong `apps/web/e2e/`, xoá sau khi chạy), chơi bằng nút thật tới khi gặp ba lá, ô 15, và một người giữ Thẻ thông hành bị Mất tín hiệu rồi bấm "Dùng Thẻ thông hành"; chụp hai trang ở từng lần; ảnh lưu ở scratchpad.
- [x] **Bước 2: Chạy cuối CN.** Lệnh: `pnpm test`, `pnpm --filter @benden/web e2e`, `node scripts/quy-trinh/soat-ac.mjs CN-07`. Mong đợi: xanh, soát đạt.

Cuối phase (cuối CN): ghi kết quả vào spec, sửa `docs/code.md` (`cards.ts`, giao thức bản 7, `useCard`, `reason` và `data-testid` mới), commit `CN-07: hoàn tất`.

## Phase 4 · Luật, máy chủ (DY-21)

### Task P4.1: 28 lá, chọn 1 trong 4, cai ngục
**Phủ:** AC-02, AC-04, AC-05, AC-06, AC-17, AC-20, AC-21, AC-22, AC-23, AC-24, AC-25, AC-26, AC-28 (và CN-06/AC-19, 20, 21, 23; CN-13/AC-01)

**Files:**
- Sửa: `packages/rules/src/cards.ts`, `signal.ts`, `bot.ts`, `packages/protocol/src/index.ts`, `apps/server/src/GameRoom.ts`, `state.ts`, `save.ts`, `sim/game.ts`
- Test: `packages/rules/src/cards.test.ts`, `bot.test.ts`, `apps/server/src/GameRoom.test.ts`

**Interfaces:**
- Tạo ra: `pickCard(decks, id, index, random)`, `cardMove(card, position)`, `cardLot(kind, player, holdings)`, `cardAmount(card, levels, credits)`, `refuseFine(credits)`; lệnh `pickCard {index}`, `goJail`, `refuseJail`; bước `card`, `arrest`; `GameSnapshot.arrest`, `CardSnapshot.{seq, offer, index, tile}`; giao thức 18, bản lưu 10.

- [x] **Bước 1:** Viết luật, máy chủ, mô phỏng; `pnpm typecheck`.
- [x] **Bước 2:** Viết test theo Then của spec, chạy `pnpm test`.
- [x] **Bước 3:** `pnpm mo-phong` với 2, 3, 4 người, ghi vào `docs/can-bang-kinh-te.md`.
- [x] **Bước 4:** Commit.

## Phase 5 · Màn hình (DY-21)

### Task P5.1: Cai ngục, bàn chọn lá, mô hình ô
**Phủ:** AC-27 (và CN-06/AC-22, CN-19/AC-02, CN-18/AC-11)

**Files:**
- Mới: `apps/web/src/Overlays.tsx`, `apps/web/src/board/propsShape.ts`, `apps/web/src/assets/nhan-vat/cai-nguc.svg`
- Sửa: `Game.tsx`, `Hud.tsx`, `voice.ts`, `text.ts`, `LogPanel.tsx`, `moods.ts`, `index.css`, `net/useGame.ts`, `board/motion.ts`, `board/Dice.tsx`, `board/Town.tsx`, `board/townShape.ts`, `board/TileFaces.tsx`
- Test: `apps/web/e2e/cards.spec.ts`, `apps/web/e2e/jail.spec.ts`, `apps/web/e2e/motion.spec.ts`

- [x] **Bước 1:** Viết code; `pnpm typecheck`, `pnpm build`.
- [x] **Bước 2:** Chụp 390 × 844 và 1440 × 900, so với mẫu cai ngục đã gửi.
- [x] **Bước 3:** Viết test, chạy cả bộ e2e.
- [x] **Bước 4:** Commit.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/cards.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts (GameSnapshot, SignalSnapshot, PROTOCOL_VERSION), apps/server/src/GameRoom.ts (PlayerState, resolveLanding :343, messages, bộ thẻ), apps/web/src/net/useGame.ts, apps/web/src/App.tsx
- Vùng ảnh hưởng: 8 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-04, CN-05, CN-06, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; data-testid
- Contract: xử lý lệnh useCard, reason mới no-card; người chơi thêm cards; GameSnapshot thêm lastCard, lastFee; SignalSnapshot.reason thêm card; PROTOCOL_VERSION 6 → 7
- Test sẽ chạy: packages/rules/src/cards.test.ts, packages/rules/src/turn.test.ts, packages/rules/src/signal.test.ts, packages/rules/src/rent.test.ts, packages/rules/src/build.test.ts, packages/rules/src/auction.test.ts, packages/rules/src/board.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Lộ thứ tự bộ thẻ qua state | Bộ là trường riêng của phòng, không trong schema; kiểm JSON ở P2.2 |
| Áp lá hai lần khi gửi lại lệnh | Áp trong lệnh đưa quân tới ô, đã đi qua bảng `handled` |
| `random` trong test làm test chập chờn | Test AC-02 → 05 truyền `random` cố định; AC-06 chỉ kiểm số lá và tập mã |
| Gặp đủ ba lá và Thẻ thông hành lúc Mất tín hiệu hiếm khi chơi thử | Script chơi nhiều lượt; kiểm tay có thể cần vài ván |
