# CN-05 · Xây nhà và khách sạn: Plan

> Spec: spec.md · Branch: feature/CN-05-xay-nha-va-khach-san · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Ai đủ cả khu thì xây nhà trong lượt mình (xây đều, tối đa 4 nhà, rồi khách sạn), kho chung 32 nhà và 12 khách sạn, thuê tăng theo cấp, và mọi người thấy nhà thật trên bàn 3D.

**Architecture:** Bảng phí xây và thuê theo cấp nằm trong `board.ts`; luật xây là hàm thuần `checkBuild` trong `packages/rules/src/build.ts` trả cấp mới, phí và kho sau khi xây; `rentOf` thêm `levels`. Máy chủ xử lý lệnh `build` đã khai báo, giữ `levels` và `bank` trong schema. Web có mục "Xây" ở bảng bên (lý do tắt nút tính bằng chính `checkBuild`), dòng kho, và đưa `levels` của máy chủ vào `<Board>` khi đang chơi.

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18 (@colyseus/schema 5 `schema()` + `t.*`), React 19, R3F 9.

## Global Constraints
- Phí mỗi lần xây (nhà hay khách sạn), CR: Chợ Tín Hiệu 50, Phố Bí Danh 50, Bến Cáp 100, Khu Chuyển Tiếp 100, Thượng Tầng 150 (BR-CN05-01).
- Thuê theo cấp 1 / 2 / 3 / 4 / 5, CR (BR-CN05-02): 01 = 10/30/90/160/250; 02 = 20/60/180/320/450; 04, 05, 07 = 30/90/270/400/550; 08 = 40/100/300/450/600; 10, 11 = 50/150/450/625/750; 13 = 60/180/500/700/900; 14, 16 = 70/200/550/750/950; 17 = 80/220/600/800/1000; 19, 21 = 90/250/700/875/1050; 23 = 110/330/800/975/1150. Gấp đôi khi đủ khu chỉ áp cho lô cấp 0.
- Xây được khi: là lô; người xây có mọi lô trong khu; lô đang ở cấp thấp nhất của khu; cấp < 5; đủ CR; kho còn nhà (cấp 0–3) hoặc còn khách sạn (cấp 4 → 5, trả 4 nhà về kho) (BR-CN05-03).
- Chỉ người tới lượt, khi `turnStep` là `roll` hoặc `end`; mỗi lệnh một cấp; không đổi `turnStep` (BR-CN05-04).
- `reason`: `not-a-lot`, `not-owner`, `need-district`, `max-level`, `uneven`, `no-houses`, `no-hotels`, `not-enough-credits` (thứ tự kiểm như liệt kê); cùng `bad-command`, `not-your-turn`, `stale-state`, `must-decide`, `auction-running`.
- Chữ: nút `build` "Xây (<phí> CR)"; lý do tắt "Chờ lượt", "Đang mua hoặc đấu giá", "Xây đều: xây <lô> trước", "Không đủ CR", "Hết nhà trong kho", "Hết khách sạn trong kho"; dòng `build-row` "<tên lô> · <N> nhà" hoặc "· Khách sạn"; `bank` "Kho: <N> nhà · <M> khách sạn"; `owned` "Chợ Đêm (2 nhà)", "Sạp Linh Kiện (khách sạn)"; `last-rent` thêm " · <N> nhà" / " · khách sạn".
- `PROTOCOL_VERSION = 5`; `GameSnapshot` thêm `levels: Record<string, number>`, `bank: { houses, hotels }`; `RentSnapshot` thêm `level`.

## Review Focus
Chế độ Demo: các mục dưới đây đều đã có AC `Không (Demo)`; kiểm ở P2.2 (client thật) và P1.1 (hàm luật).
1. Xây không đều, kể cả khi có lô đã là khách sạn: chỉ lô cấp thấp nhất được xây, `uneven` (AC-05).
2. Chưa đủ khu, lô của người khác, phà: `need-district`, `not-owner`, `not-a-lot` (AC-06, AC-11).
3. Kho hết nhà / hết khách sạn: `no-houses` / `no-hotels`, kho không âm (AC-08).
4. Gửi trùng `build`: chỉ trừ tiền và lấy nhà một lần (AC-14).
5. Lô có nhà trong khu đủ: thuê theo bảng nhà, không gấp đôi (AC-15).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/build.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/build.test.ts |
| AC-03 | Unit | P1.2 | packages/rules/src/rent.test.ts |
| AC-04 | Tay | P3.1 | kiểm tay cuối CN |

## Phase 1 · Luật xây và thuê theo cấp

### Task P1.1: Bảng phí, bảng thuê nhà, luật xây
**Phủ:** AC-01, AC-02

**Files:**
- Sửa: `packages/rules/src/board.ts` (lô thêm `houseRent`; `BUILD_COST`), `packages/rules/src/index.ts`
- Mới: `packages/rules/src/build.ts`
- Test: `packages/rules/src/build.test.ts`

**Interfaces:**
- Dùng: `BOARD`, `lotsIn`, `HOTEL_LEVEL`, `MAX_HOUSES_PER_LOT`; `Owners` ở `rent.ts`.
- Tạo ra: lô thêm `houseRent: readonly [number, number, number, number, number]`; `BUILD_COST: Record<DistrictId, number>`; trong `build.ts`: `type Levels = Readonly<Record<string, number>>`, `type Bank = { houses: number; hotels: number }`, `type BuildReason = 'not-a-lot' | 'not-owner' | 'need-district' | 'max-level' | 'uneven' | 'no-houses' | 'no-hotels' | 'not-enough-credits'`, `checkBuild(tileId: number, builder: string, credits: number, owners: Owners, levels: Levels, bank: Bank): { ok: true; cost: number; level: number; bank: Bank } | { ok: false; reason: BuildReason }`.

- [x] **Bước 1: Viết code.** Bảng theo Global Constraints. `checkBuild` kiểm đúng thứ tự `reason` ở Global Constraints; cấp thiếu khoá là 0; "xây đều" so với cấp nhỏ nhất của mọi lô trong khu; cấp 4 → 5 dùng kho khách sạn và trả 4 nhà.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay hai dòng todo:

```ts
const KINH_DU_KHU = { '1': 'Kinh', '2': 'Kinh', '4': 'Kinh' }
it('CN-05/AC-01: Kính đủ khu xây ô 01 thì cấp 1, trả 50 (1.500 còn 1.450), kho 31 nhà', () => {
  const r = checkBuild(1, 'Kinh', 1500, KINH_DU_KHU, {}, { houses: 32, hotels: 12 })
  expect(r).toEqual({ ok: true, cost: 50, level: 1, bank: { houses: 31, hotels: 12 } })
  expect(1500 - (r.ok ? r.cost : 0)).toBe(1450)
})
it('CN-05/AC-02: cả khu cấp 4, xây ô 01 thì khách sạn, trả 50, kho 24 nhà 11 khách sạn', () => {
  const r = checkBuild(1, 'Kinh', 1500, KINH_DU_KHU, { '1': 4, '2': 4, '4': 4 }, { houses: 20, hotels: 12 })
  expect(r).toEqual({ ok: true, cost: 50, level: 5, bank: { houses: 24, hotels: 11 } })
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS.
- [x] **Bước 5: Kiểm nhanh Review Focus 1–3** bằng `tsx` gọi `checkBuild` (không viết test, Demo): `{1:1}` xây 01 → `uneven`; `{1:5,2:4,4:4}` xây 02 → ok cấp 5; thiếu 04 → `need-district`; lô của Mực → `not-owner`; ô 06 → `not-a-lot`; kho `{0,12}` → `no-houses`; cả khu cấp 4, kho `{20,0}` → `no-hotels`; 40 CR → `not-enough-credits`.
- [x] **Bước 6: Commit.** `CN-05 P1.1: bảng phí, bảng thuê nhà, luật xây`, thân `Phủ: AC-01, AC-02`.

### Task P1.2: Thuê theo cấp
**Phủ:** AC-03

**Files:**
- Sửa: `packages/rules/src/rent.ts`
- Test: `packages/rules/src/rent.test.ts`

**Interfaces:**
- Dùng: `houseRent` (P1.1), `Levels` (P1.1).
- Tạo ra: `rentOf(tileId: number, owners: Owners, levels: Levels = {}): Rent | null`; `Rent` thêm `level: number` (0 với phà và lô trống).

- [x] **Bước 1: Viết code.** Lô cấp > 0: `houseRent[cấp − 1]`, `doubled = false`; cấp 0 giữ cách tính của CN-04.
- [x] **Bước 2: Sửa ba test CN-04** cho khớp kiểu mới: thêm `level: 0` vào kết quả mong đợi (Then của CN-04 không đổi).
- [x] **Bước 3: Viết test luồng chính.** Thay dòng todo:

```ts
it('CN-05/AC-03: ô 04 có 2 nhà thuê 90; ô 23 khách sạn thuê 1.150', () => {
  expect(rentOf(4, { '4': 'Muc' }, { '4': 2 })?.rent).toBe(90)
  expect(rentOf(23, { '23': 'Muc' }, { '23': 5 })?.rent).toBe(1150)
})
```

- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm test`. Mong đợi: PASS, gồm test CN-04.
- [x] **Bước 5: Commit.** `CN-05 P1.2: thuê theo cấp`, thân `Phủ: AC-03`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 2 · Giao thức và máy chủ

### Task P2.1: Giao thức bản 5
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: `PROTOCOL_VERSION = 5`; `BankSnapshot = { houses: number; hotels: number }`; `GameSnapshot` thêm `levels: Record<string, number>`, `bank: BankSnapshot`; `RentSnapshot` thêm `level: number`.

- [x] **Bước 1: Viết code.** Các kiểu trên; lệnh `build { tile }` đã có.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm --filter @benden/protocol typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-05 P2.1: giao thức bản 5 (levels, bank)`.

### Task P2.2: Lệnh xây ở máy chủ
**Phủ:** — (AC-01, 02, 05 → 16 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `checkBuild` (P1.1), `rentOf(tile, owners, levels)` (P1.2), kiểu P2.1, `BANK_HOUSES`, `BANK_HOTELS`.
- Tạo ra: schema `GameState.levels = t.map('uint8')`, schema con `BankState { houses: t.uint8(), hotels: t.uint8() }` khởi tạo 32 / 12, `RentState.level = t.uint8()`; message `build`; validator `isBuild(payload)` (`tile` số nguyên 0–23).

- [x] **Bước 1: Viết code.** `build`: `checkTurn` → `pendingDecision` → `checkBuild(tile, sessionId, credits, owners, levels, bank)`; đạt thì trừ CR, ghi `levels[tile]`, ghi kho, `stateVersion++`. `collectRent` truyền `levels` và ghi `lastRent.level`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Chạy thử với hai client.** Script tạm trong `apps/web`, chạy bằng `apps/server/node_modules/.bin/tsx` (như CN-04, xoá sau khi chạy), máy chủ `pnpm --filter @benden/server start`: hai người mua mọi lô tới khi một người đủ khu (không có thì mở ván mới); người đó xây lần lượt tới khách sạn ở một lô qua cả bước `roll` và `end`; kiểm CR, `levels`, `bank` sau mỗi lần; kiểm `uneven`, `not-owner`, `not-a-lot`, `not-your-turn`, gửi trùng `build`; cho người kia đứng lô có nhà thì `lastRent.rent` theo bảng nhà và `level` đúng. Mong đợi: mọi mục đạt; chờ ~150 ms sau mỗi `commandResult` trước khi đọc state.
- [x] **Bước 4: Commit.** `CN-05 P2.2: lệnh xây ở máy chủ`.

Cuối phase: `pnpm typecheck` và `pnpm build`; `pnpm e2e` (thuê và đấu giá vẫn xanh sau khi đổi `rentOf`).

## Phase 3 · Giao diện và kiểm tay

### Task P3.1: Mục Xây, kho, bàn 3D theo máy chủ
**Phủ:** AC-04 (kiểm tay cuối CN)

**Files:**
- Sửa: `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`, `apps/web/src/index.css`

**Interfaces:**
- Dùng: `checkBuild`, `BUILD_COST`, `lotsIn` (P1.1); `snapshot.levels`, `snapshot.bank`, `lastRent.level` (P2.1); `Board` và `Levels` ở `apps/web/src/board/Board.tsx` (khoá số).
- Tạo ra: `useGame()` trả thêm `build(tile: number): void`; component `BuildPanel({ snapshot, me, online, onBuild })` trong `App.tsx`.

- [x] **Bước 1: Viết code.** Chữ theo Global Constraints. `BuildPanel` chỉ hiện khi mình có ít nhất một khu đủ; lý do tắt: không tới lượt → "Chờ lượt"; bước `buy`/`auction` → "Đang mua hoặc đấu giá"; còn lại đổi `reason` của `checkBuild` sang chữ (`uneven` → "Xây đều: xây <lô cấp thấp nhất> trước"). Khi `phase` là `playing`, `<Board levels>` lấy từ `snapshot.levels` (đổi khoá chuỗi sang số); "Xem thử nhà" chỉ hiện khi chưa vào ván. Không đổi cảnh 3D nên không cần skill chuyên môn.
- [x] **Bước 2: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-05 P3.1: mục Xây, kho, bàn 3D theo máy chủ`.

### Task P3.2: Kiểm tay luồng chính
**Phủ:** AC-04

**Files:** không đổi code.

- [ ] **Bước 1: Kiểm tay AC-04** theo bước dưới bảng AC của spec: hai trang Edge (Playwright, `--use-angle=swiftshader`), mua mọi lô tới khi một người đủ khu, xây tới khách sạn ở một lô; chụp bàn ở cấp 1, 4, 5 trên cả hai trang; ảnh lưu ở scratchpad, ghi vào bản tóm tắt nhánh.
- [ ] **Bước 2: Chạy cuối CN.** Lệnh: `pnpm test`, `pnpm e2e`, `node scripts/quy-trinh/soat-ac.mjs CN-05`. Mong đợi: xanh, soát đạt.

Cuối phase (cuối CN): ghi kết quả vào spec, sửa `docs/code.md` (`build.ts`, giao thức bản 5, `reason` và `data-testid` mới), commit `CN-05: hoàn tất`.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/board.ts (Tile, BOARD, BUILD_COST), packages/rules/src/build.ts (mới), packages/rules/src/rent.ts (rentOf), packages/rules/src/index.ts, packages/protocol/src/index.ts (GameSnapshot, RentSnapshot, PROTOCOL_VERSION), apps/server/src/GameRoom.ts (messages, collectRent :310), apps/web/src/net/useGame.ts, apps/web/src/App.tsx:199, :219, :286, apps/web/src/index.css
- Vùng ảnh hưởng: 11 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-04, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; BOARD và hằng số công trình; data-testid
- Contract: xử lý lệnh build, reason mới; GameSnapshot thêm levels, bank; RentSnapshot thêm level; PROTOCOL_VERSION 4 → 5
- Test sẽ chạy: packages/rules/src/board.test.ts, packages/rules/src/rent.test.ts, packages/rules/src/build.test.ts, packages/rules/src/turn.test.ts, packages/rules/src/auction.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Test CN-04 vỡ vì `Rent` thêm `level` | Sửa kết quả mong đợi ở P1.2 bước 2, không đổi Then |
| Đủ khu hiếm khi chơi thử | Hai người mua hết; không đủ thì mở ván mới (≈ 3/4 ván có) |
| Lý do tắt nút phía web lệch máy chủ | Web dùng chính `checkBuild`; máy chủ vẫn kiểm lại |
| Bàn 3D khoá chuỗi / số | Đổi một chỗ trong `App.tsx`; kiểm tay AC-04 |
