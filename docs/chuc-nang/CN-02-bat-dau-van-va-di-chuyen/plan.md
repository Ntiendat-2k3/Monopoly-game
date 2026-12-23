# CN-02 · Bắt đầu ván và di chuyển: Plan

> Spec: spec.md · Branch: feature/CN-02-bat-dau-van-va-di-chuyen · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** 2–4 người tung chọn người đi trước, rồi chơi theo lượt: tung, đi quân, nhận lương, ra đôi tung tiếp, đôi lần ba vào ô 09 Mất tín hiệu, bấm Kết thúc lượt.

**Architecture:** Luật lượt là hàm thuần mới trong `packages/rules/src/turn.ts`, nhận xúc xắc từ ngoài (spec 7.3). `GameRoom` thêm bước `order` / `playing` và `turnStep`, gọi luật, khoá phòng khi bắt đầu (spec 7.4, 7.5). Giao thức lên bản 2 với `orderRoll`, `endTurn` (spec 7.2). Web thêm hai nút và sửa e2e (spec 5, 7.6).

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18 + @colyseus/schema 5 (`schema()` + `t.*`), React 19, Playwright (Edge).

## Global Constraints
- Tiền đầu `START_CREDITS = 1500`, lương `SALARY = 200`, `MAX_DOUBLES = 3`, `SIGNAL_LOST_TILE = 9` (BR-CN02-01), đặt trong `packages/rules`.
- Không `Math.random` trong `packages/rules` (BR-04); máy chủ tạo xúc xắc rồi truyền vào.
- `PROTOCOL_VERSION = 2`.
- `reason` mới: `wrong-phase`, `not-enough-players`, `already-rolled`, `must-roll`, `must-end-turn`; giữ `bad-command`, `not-your-turn`, `stale-state`, `no-seat`.
- `orderRoll` không kiểm `stateVersion`; `roll`, `endTurn` có kiểm.
- Chữ hiển thị: "Đang chọn người đi trước", "Tung chọn thứ tự", "Chờ thêm người", "tung lại", "Tung xúc xắc", "Kết thúc lượt", "Chờ lượt", "· mất tín hiệu".
- `data-testid` mới: `phase`, `order-roll`, `end-turn`; giữ `status`, `players`, `player`, `position`, `roll`, `last-roll`.
- Schema 5 không dùng decorator; định danh code tiếng Anh, chữ hiển thị và comment tiếng Việt.

## Review Focus
Chế độ Demo: các tình huống dưới đây đều đã có AC loại `Không (Demo)` trong spec, nên không thêm test; kiểm tay ở Task P3.2.
1. Hai người bấm "Tung chọn thứ tự" gần như cùng lúc: cả hai được nhận, không ai bị `stale-state` (spec 7.5, AC-13).
2. Bằng tổng cao nhất: chỉ nhóm bằng nhau tung lại, người khác bị `already-rolled` (AC-02).
3. Bấm "Kết thúc lượt" hai lần khi mạng chậm: lượt chỉ chuyển một lần; lần hai bị `stale-state` hoặc `not-your-turn` (BR-02).
4. Tải lại trang ở bước `end`: vẫn thấy "Kết thúc lượt", không tung lại được (AC-15).
5. Một người mất kết nối quá 90 giây khi đang chọn thứ tự: ghế bị bỏ, ván không treo (AC-16).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/turn.test.ts |
| AC-03 | Unit | P1.2 | packages/rules/src/turn.test.ts |
| AC-05 | Unit | P1.2 | packages/rules/src/turn.test.ts |
| AC-06 | Unit | P1.2 | packages/rules/src/turn.test.ts |
| AC-07 | E2E | P3.2 | apps/web/e2e/two-players.spec.ts |

AC `Không (Demo)` (AC-02, 04, 08 → 16): làm trong code ở P1.1, P1.2, P2.2, không viết test; kiểm tay cuối CN các mục Review Focus.

## Phase 1 · Luật lượt

### Task P1.1: Chọn người đi trước và thứ tự lượt
**Phủ:** AC-01

**Files:**
- Mới: `packages/rules/src/turn.ts`
- Sửa: `packages/rules/src/index.ts` (thêm `export * from './turn'`)
- Test: `packages/rules/src/turn.test.ts`

**Interfaces:**
- Tạo ra: `START_CREDITS`, `SALARY`, `MAX_DOUBLES`, `SIGNAL_LOST_TILE`; `type Dice = readonly [number, number]`; `resolveOrder(totals: Record<string, number>): { first: string } | { reroll: string[] }`; `turnOrder(seats: readonly string[], first: string): string[]` (xoay mảng để `first` đứng đầu, giữ thứ tự vòng).

- [x] **Bước 1: Viết code.** Hằng số, `Dice`, `resolveOrder` (một người cao nhất → `first`; nhiều người cùng cao nhất → `reroll` là danh sách đó), `turnOrder`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay dòng todo của AC-01:

```ts
it('CN-02/AC-01: tổng cao nhất đi trước, rồi đi vòng; mỗi người 1.500 CR', () => {
  expect(resolveOrder({ Kinh: 5, Muc: 9 })).toEqual({ first: 'Muc' })
  expect(turnOrder(['Kinh', 'Muc'], 'Muc')).toEqual(['Muc', 'Kinh'])
  expect(START_CREDITS).toBe(1500)
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm --filter @benden/rules exec vitest run src/turn.test.ts`. Mong đợi: PASS.
- [x] **Bước 5: Commit.** `CN-02 P1.1: chọn người đi trước và thứ tự lượt`, thân `Phủ: AC-01`.

### Task P1.2: Một lần tung trong lượt
**Phủ:** AC-03, AC-05, AC-06

**Files:**
- Sửa: `packages/rules/src/turn.ts`
- Test: `packages/rules/src/turn.test.ts`

**Interfaces:**
- Dùng: `advance(position, steps)` ở `board.ts`; hằng số của P1.1.
- Tạo ra: `type TurnRoll = { position: number; credits: number; doubles: number; signalLost: boolean; rollAgain: boolean; passedSalary: boolean }`; `takeRoll(p: { position: number; credits: number; doubles: number }, dice: Dice): TurnRoll`.

- [x] **Bước 1: Viết code.** `takeRoll`: đôi thì `doubles + 1`; đạt `MAX_DOUBLES` thì về `SIGNAL_LOST_TILE`, `signalLost = true`, không đi theo số tung, không lương, `rollAgain = false`; đôi lần 1–2 thì đi, `rollAgain = true`; không đôi thì đi, `rollAgain = false`. Qua hoặc dừng ô 00 thì cộng `SALARY`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay ba dòng todo:

```ts
it('CN-02/AC-03: ô 20 tung 3+2 tới ô 01, nhận 200 thành 1.700 CR, hết lượt tung', () => {
  expect(takeRoll({ position: 20, credits: 1500, doubles: 0 }, [3, 2])).toEqual({
    position: 1, credits: 1700, doubles: 0, signalLost: false, rollAgain: false, passedSalary: true,
  })
})
it('CN-02/AC-05: ra đôi 4+4 lần đầu thì tới ô 08 và được tung tiếp', () => {
  expect(takeRoll({ position: 0, credits: 1500, doubles: 0 }, [4, 4])).toMatchObject({
    position: 8, credits: 1500, doubles: 1, rollAgain: true, signalLost: false,
  })
})
it('CN-02/AC-06: đôi lần ba vào ô 09 Mất tín hiệu, không nhận lương', () => {
  expect(takeRoll({ position: 20, credits: 1500, doubles: 2 }, [5, 5])).toMatchObject({
    position: 9, credits: 1500, signalLost: true, rollAgain: false, passedSalary: false,
  })
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS, gồm cả `board.test.ts`.
- [x] **Bước 5: Commit.** `CN-02 P1.2: một lần tung trong lượt`, thân `Phủ: AC-03, AC-05, AC-06`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 2 · Giao thức và máy chủ

### Task P2.1: Giao thức bản 2
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: `PROTOCOL_VERSION = 2`; `Command` thêm `(CommandBase & { type: 'orderRoll' })`; `type GamePhase = 'order' | 'playing'`; `type TurnStep = 'roll' | 'end'`; `PlayerSnapshot` thêm `orderRoll: number`, `mustReroll: boolean`, `doubles: number`, `signalLost: boolean`; `GameSnapshot` thêm `phase: GamePhase`, `turnStep: TurnStep`, `order: string[]`.

- [x] **Bước 1: Viết code.** Các kiểu trên.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: lỗi chỉ ở chỗ dùng `GameSnapshot` của web (sửa ở P3.1) hoặc không lỗi; ghi lại.
- [x] **Bước 3: Commit.** `CN-02 P2.1: giao thức bản 2 (orderRoll, endTurn, phase)`.

### Task P2.2: GameRoom chọn thứ tự, tung, kết thúc lượt
**Phủ:** — (làm AC-01 → AC-16 ở phía máy chủ; AC-07 kiểm ở P3.2)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `START_CREDITS`, `resolveOrder`, `turnOrder`, `takeRoll`, `type Dice` (P1); kiểu P2.1.
- Tạo ra: message `orderRoll`, `roll`, `endTurn`; state theo `GameSnapshot` bản 2.

- [x] **Bước 1: Schema.** `PlayerState` thêm `orderRoll: t.uint8()`, `mustReroll: t.boolean()`, `doubles: t.uint8()`, `signalLost: t.boolean()`; `GameState` thêm `phase: t.string()` (đầu là `'order'`), `turnStep: t.string()`, `order: t.array('string')`. `onJoin` dùng `START_CREDITS`, không đặt `turn` nữa.
- [x] **Bước 2: `orderRoll`.** Kiểm theo spec 7.5 (`wrong-phase`, `no-seat`, `not-enough-players`, `already-rolled`). Giữ riêng `orderGroup: string[]` (đầu là mọi ghế; sau khi hoà là nhóm hoà). Khi mọi người trong nhóm có kết quả: `resolveOrder` trên nhóm; `reroll` thì đặt `mustReroll` cho nhóm đó, xoá `orderRoll` của họ; `first` thì `order = turnOrder(<ghế theo thứ tự vào phòng>, first)`, `turn = first`, `phase = 'playing'`, `turnStep = 'roll'`, gọi `this.lock()`. Người vào khi đang `order` được thêm vào `orderGroup` nếu chưa ai phải tung lại.
- [x] **Bước 3: `roll`.** Thêm kiểm `wrong-phase`, `must-end-turn` (khi `turnStep = 'end'`). Nếu `signalLost` thì xoá trước khi tung (tạm đến CN-06). Gọi `takeRoll` với xúc xắc tạo bằng `Math.random` ở máy chủ; ghi kết quả; `rollAgain` thì giữ `turnStep = 'roll'`, không thì `'end'`.
- [x] **Bước 4: `endTurn`.** Kiểm `not-your-turn`, `stale-state`, `must-roll` (khi `turnStep = 'roll'`). Đặt `doubles = 0`, `turn` = người kế trong `order`, `turnStep = 'roll'`.
- [x] **Bước 5: Rời phòng lúc chọn thứ tự.** `onLeave` khi `phase = 'order'`: xoá ghế khỏi `players` và `orderGroup`, rồi kiểm lại điều kiện chốt như bước 2. Khi `playing` giữ như CN-01.
- [x] **Bước 6: Mọi lệnh đi qua `handled`; mọi thay đổi tăng `stateVersion`.**
- [x] **Bước 7: Typecheck.** Lệnh: `pnpm --filter @benden/server typecheck`. Mong đợi: không lỗi.
- [x] **Bước 8: Commit.** `CN-02 P2.2: chọn thứ tự, tung theo lượt, kết thúc lượt ở máy chủ`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 3 · Giao diện và e2e

### Task P3.1: Nút chọn thứ tự và Kết thúc lượt
**Phủ:** —

**Files:**
- Sửa: `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`, `apps/web/src/index.css` (nếu cần kiểu cho chữ "tung lại")

**Interfaces:**
- Dùng: `GameSnapshot` bản 2.
- Tạo ra: `useGame()` trả thêm `orderRoll(): void`, `endTurn(): void` (gửi lệnh như `roll()`).

- [x] **Bước 1: Viết code.** `GameConnection` thêm `orderRoll()`, `endTurn()` (gộp phần gửi lệnh chung thành một hàm riêng `send(type)`). `App.tsx` theo spec mục 5: `phase` hiện "Đang chọn người đi trước" khi `order`; danh sách người theo `order` khi `playing`; nút `order-roll`, `roll`, `end-turn` hiện, tắt theo `phase`, `turnStep`, lượt; chữ "· mất tín hiệu".
- [x] **Bước 2: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-02 P3.1: giao diện chọn thứ tự và Kết thúc lượt`.

### Task P3.2: E2E hai người và kiểm tay
**Phủ:** AC-07

**Files:**
- Sửa: `apps/web/e2e/two-players.spec.ts` (thay test đầu; giữ test "tải lại trang giữ ghế cũ")

- [x] **Bước 1: Viết test luồng chính.** Thay dòng `test.fixme('CN-02/AC-07: …')` và test đầu cũ bằng `test('CN-02/AC-07: tung rồi Kết thúc lượt, lượt sang người kia, hai bên thấy cùng kết quả', …)`:
  - hai trang `?name=Kinh`, `?name=Muc`, chờ `status` "Đã kết nối" và 2 `player`;
  - lặp: trang nào có `order-roll` bật thì bấm, tới khi cả hai trang thấy `roll` (hết `phase` "Đang chọn người đi trước"); xúc xắc ngẫu nhiên nên có thể hoà và phải tung lại;
  - người tới lượt (trang có `roll` bật) bấm `roll`; nếu `end-turn` chưa hiện (ra đôi) thì bấm `roll` tiếp; rồi bấm `end-turn`;
  - kiểm: `last-roll` hai trang giống nhau; `position` hai trang giống nhau; `roll` của trang kia bật; `roll` của trang vừa đi tắt và có chữ "Chờ lượt".
- [x] **Bước 2: Chạy, thấy pass.** Lệnh: `pnpm e2e`. Mong đợi: 2 passed.
- [x] **Bước 3: Kiểm tay** năm mục Review Focus với `pnpm dev:server`, `pnpm dev:web` và hai, ba tab; ghi kết quả vào bản tóm tắt nhánh.
- [x] **Bước 4: Commit.** `CN-02 P3.2: e2e hai người chọn thứ tự và kết thúc lượt`, thân `Phủ: AC-07`.

Cuối phase (cuối CN): `pnpm test`, `pnpm e2e`, `node scripts/quy-trinh/soat-ac.mjs CN-02`.

## Phase 4 · Bù tiền cho người đi sau (DY-07)

### Task P4.1: Tiền đầu ván theo thứ tự đi
**Phủ:** AC-01, AC-17, AC-18
- [x] **Bước 1:** `LATER_SEAT_BONUS`, `startCredits(index)` trong `packages/rules/src/turn.ts`; `settleOrder` của `GameRoom` đặt tiền; mô phỏng dùng cùng hàm.
- [x] **Bước 2:** Câu báo `order-bonus` khi đang chọn thứ tự; test Unit và E2E; sửa e2e CN-15/AC-05 theo người đi trước hay sau.
- [x] **Bước 3:** Chạy lại mô phỏng, cập nhật `docs/can-bang-kinh-te.md`.

Phạm vi: 4 file code, 3 module (rules, server, web); contract không đổi; vùng dùng chung: luật lượt trong `turn.ts`.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/turn.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts, apps/server/src/GameRoom.ts, apps/web/src/net/useGame.ts, apps/web/src/App.tsx, apps/web/e2e/two-players.spec.ts
- Vùng ảnh hưởng: 8 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; data-testid
- Contract: đổi lệnh (orderRoll, endTurn), reason mới, GameSnapshot thêm trường; PROTOCOL_VERSION 1 → 2
- Test sẽ chạy: packages/rules/src/board.test.ts, packages/rules/src/turn.test.ts, apps/web/e2e/two-players.spec.ts
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| E2E chập chờn vì xúc xắc ngẫu nhiên (hoà khi chọn thứ tự, ra đôi) | Test lặp theo nút đang bật, không giả định số tung |
| `lock()` làm test "tải lại trang" vào nhầm phòng | Test đó dùng `reconnect(token)`; phòng mới vẫn đúng hành vi vì nó chỉ cần giữ ghế |
| Bỏ ghế lúc chọn thứ tự làm sai điều kiện chốt | Một hàm kiểm chốt dùng chung cho `orderRoll` và `onLeave` |
| Web lệch kiểu khi đổi `GameSnapshot` | Làm P2.1 trước, `pnpm typecheck` bắt mọi chỗ |
