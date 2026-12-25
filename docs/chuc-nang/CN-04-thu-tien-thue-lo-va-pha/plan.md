# CN-04 · Thu tiền thuê lô và phà: Plan

> Spec: spec.md · Branch: feature/CN-04-thu-tien-thue-lo-va-pha · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Đứng ở lô hay phà của người khác thì máy chủ tự trừ thuê của người đứng, cộng cho chủ, và mọi người thấy dòng "Kính trả Mực 4 CR thuê Hẻm Ăng-ten".

**Architecture:** Bảng thuê và hai hàm thuần `rentOf`, `payRent` trong `packages/rules/src/rent.ts`. `GameRoom.roll()` gọi chúng ngay sau `takeRoll`, khi ô có chủ khác người đứng, rồi ghi schema con `lastRent` và gọi `finishLanding()`. Web đọc `lastRent` để hiện một dòng `last-rent`. Không có lệnh mới; `PROTOCOL_VERSION` 3 → 4.

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18 (@colyseus/schema 5 `schema()` + `t.*`), React 19, Playwright (Edge).

## Global Constraints
- Thuê lô chưa có nhà (CR, BR-CN04-01): 01 = 2, 02 = 4, 04 = 6; 05 = 6, 07 = 6, 08 = 8; 10 = 10, 11 = 10, 13 = 12; 14 = 14, 16 = 14, 17 = 16; 19 = 18, 21 = 18, 23 = 22.
- Chủ có mọi lô của khu thì thuê lô trong khu gấp đôi (BR-CN04-02).
- Thuê phà: 50 CR khi chủ có 1 phà, 100 CR khi có 2 (BR-CN04-03).
- Thiếu CR: trả hết số đang có (còn 0), chủ nhận phần trả được, phần thiếu bỏ qua, lượt đi tiếp (BR-CN04-04). CR không âm (BR-03).
- Đứng lô của mình hay ô không bán: không thu. Chủ mất kết nối hay Mất tín hiệu vẫn được thu (BR-CN04-05).
- Lương nhận trước, rồi mới trả thuê.
- Chữ dòng `last-rent`: "<người đứng> trả <chủ> <N> CR thuê <tên ô>"; đủ khu thêm " · đủ khu, gấp đôi"; phà thêm " · chủ có 2 phà" khi chủ có 2; thiếu thêm " · thiếu <số> CR". Chưa ai trả thuê thì không có dòng.
- `GameSnapshot.lastRent = { tile, payer, owner, rent, paid, doubled, ferries }`, `tile` −1 là chưa có; `PROTOCOL_VERSION = 4`.

## Review Focus
Chế độ Demo: các mục dưới đây đều đã có AC `Không (Demo)`; kiểm tay ở P3.2 bằng client thật với máy chủ.
1. Không đủ CR: người đứng còn 0, không âm, chủ nhận đúng phần trả được, dòng có " · thiếu N CR", lượt không treo (AC-05).
2. Ra đôi rồi đứng lô có chủ: trả thuê xong vẫn tung tiếp, không bị chuyển sang `end` (AC-10).
3. Qua ô 00 rồi đứng lô có chủ: nhận 200 trước, rồi trả thuê (AC-11).
4. Đứng lô của mình: không đổi CR, `last-rent` giữ nguyên (AC-08).
5. Chủ đang mất kết nối vẫn được cộng thuê; gửi lại cùng `commandId` của `roll` không trừ thuê lần hai (AC-09, AC-12).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/rent.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/rent.test.ts |
| AC-03 | Unit | P1.1 | packages/rules/src/rent.test.ts |
| AC-04 | E2E | P3.2 | apps/web/e2e/rent.spec.ts |
| AC-10 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-13 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |

## Phase 1 · Luật thuê

### Task P1.1: Bảng thuê, tính thuê, trả thuê
**Phủ:** AC-01, AC-02, AC-03

**Files:**
- Sửa: `packages/rules/src/board.ts` (lô thêm `rent`), `packages/rules/src/index.ts` (xuất `rent.ts`)
- Mới: `packages/rules/src/rent.ts`
- Test: `packages/rules/src/rent.test.ts`

**Interfaces:**
- Dùng: `BOARD`, `lotsIn(district)` ở `board.ts`.
- Tạo ra: kiểu `Tile` lô thêm `rent: number`; `FERRY_RENT = [0, 50, 100] as const`; `type Owners = Readonly<Record<string, string>>` (mã ô dạng chuỗi → sessionId); `rentOf(tileId: number, owners: Owners): { owner: string; rent: number; doubled: boolean; ferries: number } | null` (null khi ô không bán hoặc vô chủ; `ferries` = 0 với lô); `payRent(credits: number, rent: number): { credits: number; paid: number }`.

- [x] **Bước 1: Viết code.** Thuê theo Global Constraints; đủ khu xét mọi lô trong `lotsIn(district)` có cùng chủ; phà đếm ô `ferry` có cùng chủ. `payRent`: `paid = min(credits, rent)`. `rentOf` không biết ai đang đứng: bỏ qua "đứng lô của mình" là việc của máy chủ (P2.2).
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay ba dòng todo:

```ts
it('CN-04/AC-01: Mực chỉ có ô 02, Kính 1.500 đứng ô 02 thì trả 4, còn 1.496', () => {
  expect(rentOf(2, { '2': 'Muc' })).toEqual({ owner: 'Muc', rent: 4, doubled: false, ferries: 0 })
  expect(payRent(1500, 4)).toEqual({ credits: 1496, paid: 4 })
})
it('CN-04/AC-02: Mực đủ 01, 02, 04 thì thuê ô 01 là 4 (2 × 2)', () => {
  expect(rentOf(1, { '1': 'Muc', '2': 'Muc', '4': 'Muc' })).toEqual({ owner: 'Muc', rent: 4, doubled: true, ferries: 0 })
})
it('CN-04/AC-03: thuê phà 50 khi chủ có 1 phà, 100 khi có 2', () => {
  expect(rentOf(6, { '6': 'Muc' })).toEqual({ owner: 'Muc', rent: 50, doubled: false, ferries: 1 })
  expect(rentOf(6, { '6': 'Muc', '18': 'Muc' })).toEqual({ owner: 'Muc', rent: 100, doubled: false, ferries: 2 })
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS, gồm `board.test.ts`, `turn.test.ts`, `auction.test.ts`.
- [x] **Bước 5: Commit.** `CN-04 P1.1: bảng thuê, tính thuê, trả thuê`, thân `Phủ: AC-01, AC-02, AC-03`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 2 · Giao thức và máy chủ

### Task P2.1: Giao thức bản 4
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: `PROTOCOL_VERSION = 4`; `RentSnapshot = { tile: number; payer: string; owner: string; rent: number; paid: number; doubled: boolean; ferries: number }` (`tile` −1 = chưa có); `GameSnapshot` thêm `lastRent: RentSnapshot`.

- [x] **Bước 1: Viết code.** Các kiểu trên.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi (server chưa có `lastRent` thì báo ở chỗ ép kiểu snapshot nếu có; sửa ở P2.2).
- [x] **Bước 3: Commit.** `CN-04 P2.1: giao thức bản 4 (lastRent)`.

### Task P2.2: Thu thuê trong lượt
**Phủ:** — (AC-01 → 03, 05 → 12 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `rentOf`, `payRent` (P1.1); `RentSnapshot` (P2.1); `finishLanding()` có sẵn.
- Tạo ra: schema con `RentState` (`tile` `t.int16()`, `payer`, `owner` `t.string()`, `rent`, `paid` `t.uint32()`, `doubled` `t.boolean()`, `ferries` `t.uint8()`), khởi tạo `tile = -1`; `GameState.lastRent = t.ref(RentState)`; hàm riêng `collectRent(payerId: string, tile: number): void`.

- [x] **Bước 1: Viết code.** Trong `roll()` sau `takeRoll` (lương đã cộng): nếu không `signalLost`, `rentOf(position, owners)` khác null và `owner !== người đứng` thì `collectRent` (trừ người đứng bằng `payRent`, cộng chủ `paid`, ghi `lastRent`) rồi `finishLanding()`. Thứ tự nhánh: vô chủ bán được → `buy`; có chủ khác → thu rồi `finishLanding()`; còn lại → `finishLanding()`. Chủ không cần đang kết nối.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Chạy thử với hai client.** Script tạm trong `apps/web` (như CN-03, xoá sau khi chạy) với máy chủ `pnpm --filter @benden/server start`: hai người mua mọi lô gặp được, chơi tới khi có `lastRent.tile ≥ 0`; kiểm CR của người đứng giảm đúng `paid`, chủ tăng đúng `paid`, `paid = rent` khi đủ tiền. Mong đợi: đạt; chờ ~150 ms sau mỗi `commandResult` trước khi đọc state.
- [x] **Bước 4: Commit.** `CN-04 P2.2: thu thuê trong lượt`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 3 · Giao diện, E2E và kiểm tay

### Task P3.1: Dòng thu thuê
**Phủ:** —

**Files:**
- Sửa: `apps/web/src/App.tsx`

**Interfaces:**
- Dùng: `snapshot.lastRent` (P2.1); `tileName`, `playerName` có sẵn trong `App.tsx`.
- Tạo ra: `rentText(snapshot: GameSnapshot): string`; `<p data-testid="last-rent">` hiện khi `lastRent.tile >= 0`, đặt cạnh `auction-result`.

- [x] **Bước 1: Viết code.** Chữ theo Global Constraints.
- [x] **Bước 2: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-04 P3.1: dòng thu thuê`.

### Task P3.2: E2E thu thuê hai người và kiểm tay
**Phủ:** AC-04

**Files:**
- Mới: `apps/web/e2e/rent.spec.ts`

**Interfaces:**
- Dùng: `openTwoPlayers`, `chooseOrder`, `clickIfEnabled` ở `apps/web/e2e/helpers.ts`.

- [x] **Bước 1: Viết test luồng chính.** Thay dòng `test.fixme('CN-04/AC-04: …')` bằng test thật, `test.setTimeout(120_000)`:
  - mở hai trang, chọn thứ tự;
  - `expect.poll` (thời hạn 90 giây): trên mỗi trang lần lượt `clickIfEnabled` `buy`, `pass-bid`, `end-turn`, `roll`; dừng khi một trang có `last-rent`;
  - đọc chữ `last-rent` ở trang A, khớp `/^(Kinh|Muc) trả (Kinh|Muc) (\d+) CR thuê (.+?)( · .*)?$/`, người đứng khác chủ;
  - trang B thấy `last-rent` cùng chữ;
  - dòng của chủ (lọc `player` theo tên chủ) có `owned` chứa tên ô.
- [x] **Bước 2: Chạy, thấy pass.** Lệnh: `pnpm e2e`. Mong đợi: 4 passed; chạy lại 2 lần vẫn xanh.
- [x] **Bước 3: Kiểm tay** năm mục Review Focus bằng script client tạm (xoá sau khi chạy) với máy chủ; ghi kết quả vào bản tóm tắt nhánh.
- [x] **Bước 4: Commit.** `CN-04 P3.2: e2e thu thuê hai người`, thân `Phủ: AC-04`.

Cuối phase (cuối CN): `pnpm test`, `pnpm e2e`, `node scripts/quy-trinh/soat-ac.mjs CN-04`, ghi kết quả vào spec, sửa `docs/code.md` (`rent.ts`, giao thức bản 4, `last-rent`).

## Phase 4 · Ra đôi khỏi trả thuê (DY-25)

### Task P4.1: Luật, lời chủ nhà, phòng chờ
**Phủ:** AC-10, AC-13

Làm chung nhánh với phần sửa của CN-08, CN-20, CN-25, CN-27.
- [x] **Bước 1:** `GameRoom.ts`, `sim/game.ts`, `lobby.ts` (rules và server), `packages/protocol` (bản 20), `voice.ts`, `Hud.tsx`, `Lobby.tsx`.
- [x] **Bước 2:** Test theo Then của spec, mô phỏng lại cân bằng, chụp màn hình.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/board.ts (Tile, BOARD), packages/rules/src/rent.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts:2 (PROTOCOL_VERSION), :96 (GameSnapshot), apps/server/src/GameRoom.ts:260 (roll()), apps/web/src/App.tsx:261, apps/web/e2e/rent.spec.ts (mới)
- Vùng ảnh hưởng: 10 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-16
- Vùng dùng chung: GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; BOARD; data-testid
- Contract: GameSnapshot thêm lastRent; PROTOCOL_VERSION 3 → 4; không đổi lệnh
- Test sẽ chạy: packages/rules/src/board.test.ts, packages/rules/src/turn.test.ts, packages/rules/src/auction.test.ts, packages/rules/src/rent.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Thu thuê lọt vào nhánh đi lần đôi thứ ba (vào ô 09) | Kiểm `signalLost` trước khi xét thuê, như nhánh `forSale` |
| Đứng lô có chủ khác mà vẫn mở bước `buy` | Nhánh `forSale` giữ điều kiện "chưa có trong `owners`"; kiểm ở P2.2 bước 3 |
| E2E chậm vì phải mua đủ lô rồi mới gặp thuê | Mua mọi lô gặp được, thời hạn 90 giây; chạy lại 3 lần |
| E2E cũ đổi hành vi vì thuê | `two-players` và `auction` không đọc CR sau khi thuê; chạy cả bộ |
