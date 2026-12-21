# CN-06 · Mất tín hiệu (tạm giam): Plan

> Spec: spec.md · Branch: feature/CN-06-mat-tin-hieu-tam-giam · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Đứng ô 22 hay đôi lần thứ ba thì vào ô 09 ở trạng thái Mất tín hiệu; lượt sau trả 50 CR hoặc tung tìm đôi tối đa 3 lần để ra; mọi người thấy trạng thái và lý do.

**Architecture:** Luật vào (ô 22 trong `takeRoll`) và ra (`payToLeave`, `rollWhileLost`) là hàm thuần trong `packages/rules`. Máy chủ xử lý `payJail` đã khai báo, rẽ nhánh `roll` khi Mất tín hiệu, giữ `signalTries` và `lastSignal`. Web có nút trả phí, chữ nút tung theo số lần thử, dòng lý do.

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18 (@colyseus/schema 5 `schema()` + `t.*`), React 19.

## Global Constraints
- Phí ra 50 CR; tối đa 3 lần thử tung đôi (BR-CN06-01). Ô Điều chuyển 22, ô Mất tín hiệu 09.
- Đứng ô 22 hoặc đôi lần thứ ba: tới ô 09, Mất tín hiệu, số lần thử 0, không lương, lượt sang Kết thúc lượt dù vừa ra đôi. Đi tới ô 09 bằng bước thường thì không bị gì (BR-CN06-02).
- Đang Mất tín hiệu, bước `roll` lượt mình: trả phí (≥ 50 CR) thì hết Mất tín hiệu rồi tung như thường; tung ra đôi thì ra, đi, xử lý ô, không tung tiếp, chuỗi đôi về 0; trượt lần 1, 2 thì ở lại, số lần thử tăng, sang Kết thúc lượt; trượt lần 3 thì trả 50, ra, đi, xử lý ô (BR-CN06-03).
- Trượt lần 3 mà dưới 50 CR: trả hết số đang có, phần thiếu bỏ qua (BR-CN06-04).
- `payJail` `reason`: `bad-command`, `wrong-phase`, `not-your-turn`, `stale-state`, `must-decide`, `auction-running`, `must-end-turn`, `not-signal-lost`, `not-enough-credits`.
- Chữ: `pay-signal` "Trả 50 CR" (tắt: "Không đủ CR"); `roll` khi Mất tín hiệu "Tung tìm đôi (lần N/3)"; dòng người chơi " · mất tín hiệu" và " · đã thử N/3" khi N > 0; `last-signal`: "Kính vào Mất tín hiệu: đứng ô Điều chuyển", "Kính vào Mất tín hiệu: đôi lần thứ ba", "Kính trả 50 CR, ra khỏi Mất tín hiệu", "Kính tung đôi, ra khỏi Mất tín hiệu", "Kính chưa ra được (đã thử 1/3)", "Kính trượt lần thứ ba, trả 50 CR và đi tiếp" (+ " · thiếu N CR").
- `PROTOCOL_VERSION = 6`; người chơi thêm `signalTries`; `GameSnapshot.lastSignal = { player, reason, tries, paid, fee }`.

## Review Focus
Chế độ Demo: các mục dưới đây đều có AC `Không (Demo)`; kiểm ở P1.1 (hàm luật) và P2.2 (client thật).
1. Đứng ô 22 bằng đôi: vào ô 09 và hết lượt, không tung tiếp (AC-08).
2. Tới ô 09 bằng bước thường: không bị Mất tín hiệu (AC-07).
3. Ra bằng đôi rồi đứng lô vô chủ: sau khi mua hay đấu giá xong thì sang Kết thúc lượt, không tung tiếp (BR-CN06-03).
4. Trượt lần 3 khi thiếu CR: trả hết số đang có, không âm (AC-13).
5. Trượt lần 3 rồi đi tới ô 22: vào lại ô 09, số lần thử 0 (spec 7.8).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/signal.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/signal.test.ts |
| AC-03 | Unit | P1.1 | packages/rules/src/signal.test.ts |
| AC-04 | Unit | P1.1 | packages/rules/src/signal.test.ts |
| AC-05 | Unit | P1.1 | packages/rules/src/signal.test.ts |
| AC-06 | Tay | P3.2 | kiểm tay cuối CN |

## Phase 1 · Luật vào và ra Mất tín hiệu

### Task P1.1: Ô Điều chuyển, trả phí, tung tìm đôi
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05

**Files:**
- Sửa: `packages/rules/src/turn.ts` (`takeRoll`, `TurnRoll`), `packages/rules/src/index.ts`
- Mới: `packages/rules/src/signal.ts`
- Test: `packages/rules/src/signal.test.ts`

**Interfaces:**
- Dùng: `advance`, `SIGNAL_LOST_TILE`, `Dice` (`turn.ts`); `payRent` (`rent.ts`).
- Tạo ra: trong `signal.ts`: `SIGNAL_FEE = 50`, `MAX_SIGNAL_TRIES = 3`, `TRANSFER_TILE = 22`; `payToLeave(credits: number): { ok: true; credits: number } | { ok: false; reason: 'not-enough-credits' }`; `type SignalRoll = { released: boolean; reason: 'double' | 'failed' | 'forced'; position: number; credits: number; tries: number; paid: number; passedSalary: boolean }`; `rollWhileLost(p: { position: number; credits: number; tries: number }, dice: Dice): SignalRoll`. `TurnRoll` thêm `reason?: 'transfer' | 'triple-double'` (chỉ có khi bị đưa vào ô 09).

- [ ] **Bước 1: Viết code.** `takeRoll`: sau khi đi, đứng `TRANSFER_TILE` thì `position` 9, `signalLost` true, `rollAgain` false, `reason` 'transfer', lương chỉ cộng nếu thật sự qua ô 00 trên đường tới 22 (không xảy ra trên bàn 24 ô); đôi lần ba thêm `reason` 'triple-double'. `rollWhileLost`: theo Global Constraints; đi bằng `advance`; trượt lần 3 dùng `payRent(credits, SIGNAL_FEE)`. `TRANSFER_TILE` khai báo ở `turn.ts` hay `signal.ts` miễn không vòng import (`signal.ts` import `turn.ts`, không ngược lại: hằng số ô 22 đặt ở `turn.ts`, `signal.ts` xuất lại).
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [ ] **Bước 3: Viết test luồng chính.** Thay năm dòng todo:

```ts
it('CN-06/AC-01: ô 17 tung 2+3 tới ô 22 thì vào ô 09 Mất tín hiệu, 1.500 CR, không tung tiếp', () => {
  expect(takeRoll({ position: 17, credits: 1500, doubles: 0 }, [2, 3])).toMatchObject({
    position: 9, credits: 1500, signalLost: true, rollAgain: false, reason: 'transfer',
  })
})
it('CN-06/AC-02: trả phí ra thì 1.500 còn 1.450', () => {
  expect(payToLeave(1500)).toEqual({ ok: true, credits: 1450 })
})
it('CN-06/AC-03: tung 3+3 thì ra, tới ô 15, 1.500 CR, không tung tiếp', () => {
  expect(rollWhileLost({ position: 9, credits: 1500, tries: 0 }, [3, 3])).toMatchObject({
    released: true, reason: 'double', position: 15, credits: 1500, tries: 0, paid: 0,
  })
})
it('CN-06/AC-04: tung 1+2 thì ở lại ô 09, đã thử 1, 1.500 CR', () => {
  expect(rollWhileLost({ position: 9, credits: 1500, tries: 0 }, [1, 2])).toMatchObject({
    released: false, reason: 'failed', position: 9, credits: 1500, tries: 1, paid: 0,
  })
})
it('CN-06/AC-05: đã thử 2 lần, tung 2+5 thì trả 50 (1.450), ra, tới ô 16', () => {
  expect(rollWhileLost({ position: 9, credits: 1500, tries: 2 }, [2, 5])).toMatchObject({
    released: true, reason: 'forced', position: 16, credits: 1450, tries: 0, paid: 50,
  })
})
```

- [ ] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS, gồm test CN-02 không sửa.
- [ ] **Bước 5: Kiểm nhanh Review Focus 1, 2, 4, 5** bằng `tsx` gọi hàm (không viết test, Demo): ô 16 đôi 3+3 (đã 1 đôi) → ô 09, `rollAgain` false; ô 03 tung 3+3 → ô 09, `signalLost` false, `rollAgain` true; đã thử 2 lần, 30 CR, tung 2+5 → `credits` 0, `paid` 30; `payToLeave(40)` → `not-enough-credits`.
- [ ] **Bước 6: Commit.** `CN-06 P1.1: ô Điều chuyển, trả phí, tung tìm đôi`, thân `Phủ: AC-01, AC-02, AC-03, AC-04, AC-05`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 2 · Giao thức và máy chủ

### Task P2.1: Giao thức bản 6
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: `PROTOCOL_VERSION = 6`; người chơi trong `GameSnapshot` thêm `signalTries: number`; `SignalSnapshot = { player: string; reason: 'transfer' | 'triple-double' | 'paid' | 'double' | 'failed' | 'forced'; tries: number; paid: number; fee: number }`; `GameSnapshot.lastSignal: SignalSnapshot`.

- [ ] **Bước 1: Viết code.** Các kiểu trên; lệnh `payJail` đã có.
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm --filter @benden/protocol typecheck`. Mong đợi: không lỗi.
- [ ] **Bước 3: Commit.** `CN-06 P2.1: giao thức bản 6 (signalTries, lastSignal)`.

### Task P2.2: Trả phí và tung khi Mất tín hiệu ở máy chủ
**Phủ:** — (AC-01 → 05, 07 → 18 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `takeRoll` có `reason` và `payToLeave`, `rollWhileLost`, `SIGNAL_FEE` (P1.1); kiểu P2.1.
- Tạo ra: `PlayerState.signalTries = t.uint8()`; schema con `SignalState { player: t.string(), reason: t.string(), tries: t.uint8(), paid: t.uint32(), fee: t.uint32() }`, `GameState.lastSignal` khởi tạo `player` rỗng; message `payJail` (`hasBase(payload, 'payJail')`).

- [ ] **Bước 1: Viết code.** Bỏ dòng tạm xoá `signalLost` ở `roll`. `roll`: đang Mất tín hiệu thì `rollWhileLost`; chưa ra thì ghi `lastSignal` 'failed', `signalTries`, sang `end`; ra thì ghi `lastSignal` ('double' / 'forced'), `doubles` 0, `rollAgainAfterDecision` false, rồi xử lý ô như lần tung thường (bước mua, thu thuê, ô 22 qua cùng nhánh). Lần tung thường có `reason` từ `takeRoll` thì ghi `lastSignal` ('transfer' / 'triple-double'), `signalTries` 0. `payJail`: `checkTurn` → `pendingDecision` → bước khác `roll` thì `must-end-turn` → không Mất tín hiệu thì `not-signal-lost` → `payToLeave`; đạt thì trừ CR, bỏ Mất tín hiệu, `signalTries` 0, `lastSignal` 'paid', `stateVersion++`. Nên tách phần "xử lý ô sau khi đi" của `roll` thành một hàm dùng chung cho cả hai nhánh.
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [ ] **Bước 3: Chạy thử với hai client.** Script tạm trong `apps/web`, chạy bằng `../server/node_modules/.bin/tsx` (xoá sau khi chạy), máy chủ `pnpm --filter @benden/server start`: chơi nhiều lượt (mua mọi thứ, bỏ qua đấu giá) tới khi gặp đủ các lần vào ô 09 (ô 22, đôi lần ba); ở các lần Mất tín hiệu, xen kẽ trả phí và tung. Kiểm mỗi lần: vị trí, CR, `signalLost`, `signalTries`, `lastSignal`, `turnStep` theo Global Constraints; `payJail` khi không Mất tín hiệu → `not-signal-lost`, sau khi tung trượt → `must-end-turn`, người khác gửi → `not-your-turn`, gửi trùng chỉ trừ một lần; người Mất tín hiệu vẫn được thu thuê và xây (nếu đủ khu). Mong đợi: mọi mục đạt; chờ ~150 ms sau mỗi `commandResult` trước khi đọc state.
- [ ] **Bước 4: Commit.** `CN-06 P2.2: trả phí và tung khi Mất tín hiệu ở máy chủ`.

Cuối phase: `pnpm typecheck` và `pnpm build`; `pnpm --filter @benden/web e2e` (e2e cũ vẫn xanh khi có người Mất tín hiệu).

## Phase 3 · Giao diện và kiểm tay

### Task P3.1: Nút trả phí, chữ nút tung, dòng lý do
**Phủ:** AC-06 (kiểm tay cuối CN)

**Files:**
- Sửa: `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`

**Interfaces:**
- Dùng: `snapshot.players[id].signalTries`, `snapshot.lastSignal` (P2.1); `SIGNAL_FEE`, `MAX_SIGNAL_TRIES` (P1.1).
- Tạo ra: `useGame()` trả thêm `payJail(): void`; hàm `signalText(snapshot): string` trong `App.tsx`.

- [ ] **Bước 1: Viết code.** Chữ theo Global Constraints. Nút `pay-signal` chỉ hiện khi tới lượt mình, đang Mất tín hiệu, bước `roll`; đặt trước nút `roll`. Dòng `last-signal` hiện khi `lastSignal.player` khác rỗng, sau dòng `last-rent`.
- [ ] **Bước 2: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [ ] **Bước 3: Commit.** `CN-06 P3.1: nút trả phí, chữ nút tung, dòng lý do`.

### Task P3.2: Kiểm tay luồng chính
**Phủ:** AC-06

**Files:** không đổi code.

- [ ] **Bước 1: Kiểm tay AC-06** theo bước dưới bảng AC của spec: hai trang Edge (Playwright, `--use-angle=swiftshader`, script tạm trong `apps/web/e2e/`, xoá sau khi chạy), chơi bằng nút thật tới khi có người vào ô 09; chụp hai trang lúc vào, lúc tới lượt người đó (thấy "Trả 50 CR", "Tung tìm đôi (lần 1/3)"), và sau khi ra (một lần trả phí, một lần tung); ảnh lưu ở scratchpad, ghi vào bản tóm tắt nhánh.
- [ ] **Bước 2: Chạy cuối CN.** Lệnh: `pnpm test`, `pnpm --filter @benden/web e2e`, `node scripts/quy-trinh/soat-ac.mjs CN-06`. Mong đợi: xanh, soát đạt.

Cuối phase (cuối CN): ghi kết quả vào spec, sửa `docs/code.md` (`signal.ts`, giao thức bản 6, `payJail`, `reason` và `data-testid` mới), commit `CN-06: hoàn tất`.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/turn.ts (takeRoll, TurnRoll), packages/rules/src/signal.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts (GameSnapshot, PROTOCOL_VERSION), apps/server/src/GameRoom.ts (PlayerState, roll :300, messages), apps/web/src/net/useGame.ts, apps/web/src/App.tsx
- Vùng ảnh hưởng: 9 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-04, CN-05, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; luật lượt (turn.ts); data-testid
- Contract: xử lý lệnh payJail, reason mới not-signal-lost; người chơi thêm signalTries; GameSnapshot thêm lastSignal; PROTOCOL_VERSION 5 → 6
- Test sẽ chạy: packages/rules/src/turn.test.ts, packages/rules/src/signal.test.ts, packages/rules/src/board.test.ts, packages/rules/src/rent.test.ts, packages/rules/src/build.test.ts, packages/rules/src/auction.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Test CN-02 vỡ vì `TurnRoll` thêm `reason` | `reason` chỉ có khi bị đưa vào ô 09; `toEqual` của CN-02/AC-03 không gặp trường này |
| `roll` máy chủ thành hai nhánh lặp code | Tách phần xử lý ô sau khi đi thành hàm dùng chung (P2.2) |
| Ra bằng đôi rồi đứng lô vô chủ vẫn được tung tiếp | `rollAgainAfterDecision` false; kiểm ở P2.2 bước 3 |
| Vào ô 09 hiếm khi chơi thử | Script chơi nhiều lượt; mỗi lượt ~1/10 khả năng đứng ô 22 |
