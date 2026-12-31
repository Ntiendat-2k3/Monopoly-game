# CN-42 · Map Tết: bàn chữ U, cảnh theo ngày và năm luật đầu xuân: Plan

> Spec: spec.md · Branch: feature/CN-42-map-tet-ban-chu-u-canh-theo-ngay-va · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Vòng 21 chọn được map Tết: bàn xếp thành chữ U trước đình, mỗi vòng một ngày với cảnh và luật khớp nhau, chơi trọn ván trên điện thoại.

**Architecture:** Luật thuần ở `packages/rules/src/tet.ts`, `GameRoom` và mô phỏng cùng gọi. Bàn đổi hình bằng cờ `split.tet` trong `layout.ts`: mọi thứ tính sẵn vị trí dựng lại khi hình bàn đổi. Cảnh 3D là gói riêng `board-tet/`, nghe hàng đợi cảnh như `board-sky/`. Phase 1–3 xong là chơi được trên nền trơn, Phase 4–6 thêm cảnh.

**Tech Stack:** TypeScript, Colyseus, React, R3F, three r187, Blender 5.3 (dựng mẫu), Vitest, Playwright.

## Global Constraints
- `PROTOCOL_VERSION` 34; `SAVE_VERSION` giữ 10; không thêm trường vào state.
- `isle: 'tet'`. Chọn ngẫu nhiên: số rút dưới 1/3 là `broken`, dưới 2/3 là `sky`, còn lại `tet`.
- Vòng 22 góp 50; vòng 23 được 500; từ vòng 24 mừng lân 20, lì xì 50; dâng lễ 50 sau lương 250. Góp nhiều nhất bằng số đang có, không mở nợ.
- Thứ tự lúc sang vòng: góp đèn, giao thừa, lân, lì xì, cành lộc nảy, bà con thương.
- Nhật ký mới: `tet`, `lanterns`, `new-year`, `offering`, `lion`, `lucky`.
- Người mở vòng 21 có 55 giây, vòng 23 có 53 giây.
- Thẻ báo: "Cả làng về ăn Tết"; "Bắc lồng đèn, mỗi nhà góp 50 CR"; "Giao thừa, mỗi nhà được 500 CR"; "Mùng Một, lân ra sân". Lựa chọn: "Về làng ăn Tết", `data-testid="isle-tet"`.
- Tọa độ bàn chữ U và cảnh giữ đúng bản mẫu (`apps/web/mau/tetviet/ban.js`, thư mục này không commit): bán kính trong 13,5/π, tâm đáy z = 5,2, đầu hai cánh z = −9,8, đường múa lân z từ −13,9 tới −10,2, mâm tung xúc xắc ở (0; −2,8).
- Ba map còn lại (chưa đổi hình, đảo vỡ, đảo bay) không đổi gì: test cũ giữ nguyên, trừ hai chỗ CN-41 đã ghi `Chờ`.
- Không ghi đè tệp có sẵn trong `art/source`; nguồn mới ở `art/source/tet/`.

## Review Focus
1. Mở lại ván đã lưu ở vòng 24 trên map Tết: vẫn là map Tết (AC-24, P1.3).
2. Vòng 25, 30 vốn là vòng rồng bay: không ai phải chờ rồng (AC-25, P1.3).
3. Người còn 0 CR lúc bắc đèn hay lân tới: không nợ, không cháy túi, ván chạy tiếp (AC-05, AC-09, P1.3).
4. Ô cong ở đáy chữ U: chạm trúng ô, nhà và huy hiệu không tràn sang ô bên (AC-14, P2.1; AC-17, P3.3).
5. Người chơi tung ngay khi cảnh ngày mới đang diễn: cảnh dừng gọn, bàn về đúng ngày (AC-16, P3.1).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01, AC-04 | Unit | P1.1 | packages/rules/src/tet.test.ts |
| AC-02 | Unit | P1.2 | apps/server/src/GameRoom.test.ts |
| AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-25 | Unit | P1.3 | apps/server/src/GameRoom.test.ts |
| AC-24 | Unit | P1.3 | apps/server/src/save.test.ts |
| AC-14 | Unit | P2.1 | apps/web/src/board/layout.test.ts |
| AC-15 | Unit | P2.2 | apps/web/src/board/motion.test.ts |
| AC-16 | Unit | P3.1 | apps/web/src/board/acts.test.ts |
| AC-13 | Unit | P3.2 | apps/web/src/tetText.test.ts |
| AC-17, AC-18 | E2E | P3.3 | apps/web/e2e/tet.spec.ts |
| CN-41/AC-03 | Unit | P1.2 | packages/rules/src/sky.test.ts (chạy lại) |
| CN-41/AC-04, CN-41/AC-05 | Unit | P1.2 | apps/server/src/GameRoom.test.ts (sửa) |
| CN-41/AC-19 | E2E | P3.3 | apps/web/e2e/sky.spec.ts (sửa) |

AC-03, AC-19 → AC-23 là `Không (Demo)`: xem bằng mắt ở P6.2.

## Phase 1 · Luật, máy chủ, mô phỏng

### Task P1.1: Luật của map Tết
**Phủ:** AC-01, AC-04

**Files:**
- Sửa: `packages/rules/src/board.ts` (`Isle`, `PATHS`), `packages/rules/src/sky.ts`, `packages/rules/src/index.ts`, `apps/web/package.json` (lệnh `test`)
- Mới: `packages/rules/src/tet.ts`
- Test: `packages/rules/src/tet.test.ts`

**Interfaces:**
- Dùng: `Holdings`, `levelOf`, `advance`, `pathOf`.
- Tạo ra:
  - `type Isle = '' | 'broken' | 'sky' | 'tet'`
  - `type TetKey = 'chap25' | 'chap28' | 'giao-thua' | 'mung1' | 'mung2' | 'mung3' | 'mung7' | 'hoi-xuan' | 'ram'`
  - `type TetDay = { key: TetKey; name: string; night: boolean; lions: boolean; pole: boolean }` (`pole`: cây nêu còn dựng)
  - `tetDay(round: number): TetDay`; vòng dưới 21 trả như vòng 21
  - `gives(amount: number, credits: number): number`
  - `lionLot(h: Holdings, playing: readonly string[], random: () => number): number` (−1 là không có)
  - `luckyOne(playing: readonly string[], random: () => number): string`
  - `LANTERN_ROUND = 22`, `LANTERN_GIFT = 50`, `NEW_YEAR_ROUND = 23`, `NEW_YEAR_GIFT = 500`, `LION_FROM = 24`, `LION_GIFT = 20`, `LUCKY_GIFT = 50`, `OFFERING = 50`
  - ở `sky.ts`: `type IslePick = Exclude<Isle, ''>`, `randomIsle(random: () => number): IslePick`

- [x] **Bước 1: Viết code** theo các chữ ký trên. `PATHS.tet` dùng lại đường 40 ô. Tên ngày: "25 tháng Chạp", "28 tháng Chạp", "30 Tết", "mùng Một", "mùng Hai", "mùng Ba", "mùng Bảy", "hội xuân", "rằm tháng Giêng". `lionLot`, `luckyOne` rút đúng một số ngẫu nhiên khi có gì để chọn.
- [x] **Bước 2: Viết test.**

```ts
it('CN-42/AC-01: bàn Tết đi 40 ô như bàn đầu, qua ô 00 có lương', () => {
  expect(pathOf('tet')).toEqual(BOARD.map((t) => t.id))
  expect(advance(38, 3, 'tet')).toEqual({ position: 1, passedSalary: true })
})
it('CN-42/AC-04: mỗi vòng một ngày; lân từ vòng 24, đêm ở vòng 23 và 30, nêu tới hết vòng 26', () => {
  const rounds = [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 40]
  expect(rounds.map((r) => tetDay(r).key)).toEqual(['chap25', 'chap28', 'giao-thua', 'mung1', 'mung2', 'mung3', 'mung7', 'hoi-xuan', 'hoi-xuan', 'ram', 'hoi-xuan', 'hoi-xuan'])
  expect(rounds.filter((r) => tetDay(r).night)).toEqual([23, 30])
  expect(rounds.filter((r) => !tetDay(r).lions)).toEqual([21, 22, 23])
  expect(rounds.filter((r) => tetDay(r).pole)).toEqual([21, 22, 23, 24, 25, 26])
})
```

- [x] **Bước 3: Chạy.** `pnpm --filter @benden/rules exec vitest run src/tet.test.ts src/sky.test.ts src/board.test.ts`. Mong đợi: PASS.
- [x] **Bước 4: Lệnh test của web.** Đổi `vitest run src` thành `vitest run --dir src`: lệnh cũ quét cả bản chép mã nguồn trong `apps/web/mau/` (git bỏ qua) nên `pnpm test` lỗi trên máy này. Chạy `pnpm test`: PASS.
- [x] **Bước 5: Commit** `CN-42 P1.1: luật map Tết`.

### Task P1.2: Giao thức 34, chọn một trong ba
**Phủ:** AC-02, CN-41/AC-03, CN-41/AC-04, CN-41/AC-05

**Files:**
- Sửa: `packages/protocol/src/index.ts` (`:2`, `:33`, `LogReason`, `GameSnapshot.isle`), `apps/server/src/GameRoom.ts` (`isPickIsle:312`, `log:1263`, `shapeIsle:2037`, `timeOut:3253`)
- Test: `apps/server/src/GameRoom.test.ts`

**Interfaces:**
- Dùng: `IslePick`, `randomIsle`.
- Tạo ra: `GameRoom.tetMs = 10_000`, `GameRoom.newYearMs = 8_000`; `private feast(): void` (đổi sang map Tết); sáu `LogReason` mới.

- [x] **Bước 1: Viết code.** `feast()` đặt `isle`, xóa trộm và tin bão như `lift()`, ghi `tet`. Thêm `tet`, `new-year` vào bảng `film` và sáu lý do vào `STAGED`, trừ `offering`. `timeOut` gọi `randomIsle(GameRoom.random)`.
- [x] **Bước 2: Viết test, sửa test CN-41/AC-05.**

```ts
it('CN-42/AC-02: chủ phòng chọn Tết: đất, nhà, quân, vali giữ nguyên, trộm và tin bão mất, 55 giây', async () => {
  const t = await toRound(20, { K: { position: 4 }, owners: { 1: 'K' }, levels: { 1: 5 } })
  t.state.thief.tile = 7
  t.state.storm = 2
  t.state.drift = 7
  expect(await t.send('K', 'pickIsle', { isle: 'tet' })).toEqual(ok)
  expect([t.state.isle, t.state.turnStep, t.K.position, t.state.levels.get('1'), t.state.owners.get('1')]).toEqual(['tet', 'roll', 4, 5, 'K'])
  expect([t.state.thief.tile, t.state.storm, t.state.drift]).toEqual([-1, -1, 7])
  expect(lines(t)).toEqual([['', '', 0, 'tet', -1]])
  expect(t.state.turnMs).toBe(55_000)
})
```

  Ở CN-41/AC-05 đổi bảng thành `[[0.2, 'broken'], [0.5, 'sky'], [0.8, 'tet']]`. CN-41/AC-03, AC-04 không đổi mong đợi, chỉ chạy lại.
- [x] **Bước 3: Chạy.** `pnpm --filter @benden/server exec vitest run src/GameRoom.test.ts` rồi `pnpm typecheck`. Mong đợi: PASS.
- [x] **Bước 4:** đổi "Kiểm bằng" của CN-41/AC-03, AC-04, AC-05 trong spec CN-41 từ `Chờ (Unit)` thành `Unit`, ghi Kết quả.
- [x] **Bước 5: Commit** `CN-42 P1.2: chọn một trong ba map, giao thức 34`, thân có `Theo: DY-61`.

### Task P1.3: Tiền của từng ngày, dâng lễ
**Phủ:** AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-24, AC-25

**Files:**
- Sửa: `apps/server/src/GameRoom.ts` (`newRound:1789`; sáu chỗ trả lương `:1049`, `:1173`, `:1450`, `:1657`, `:2138`, `:2232`)
- Test: `apps/server/src/GameRoom.test.ts`, `apps/server/src/save.test.ts`

**Interfaces:**
- Dùng: hằng số và hàm của P1.1.
- Tạo ra: `private passStart(seat: string, paid = false): void`: cộng lương (bỏ qua khi `paid`, vì `takeRoll` và `rollWhileLost` đã cộng), ghi `salary`, rồi dâng lễ khi `isle` là `tet`; `private tetRound(left): void`.

- [x] **Bước 1: Gom sáu chỗ trả lương** về `passStart`, chưa thêm dâng lễ. Chạy `GameRoom.test.ts`: PASS như cũ.
- [x] **Bước 2: Viết `tetRound`** theo thứ tự ở Global Constraints. Trong `newRound`, `isle === 'tet'` thì gọi nó rồi làm cành lộc, bà con thương; bỏ qua trộm, rồng, bão, cống. Thêm dâng lễ vào `passStart`.
- [x] **Bước 3: Viết test.** Mở rộng kiểu `isle` của `toRound` cho `'tet'`. `tet(round, setup)` là `toRound(round, setup, 'tet')`; `lines(t)` là các dòng nhật ký.

| Test | Dựng | Mong đợi |
| --- | --- | --- |
| AC-05 | `tet(21)`, Kính 1.000, Mực 30, Lửa cháy túi | 950, 0, Lửa giữ nguyên; hai dòng `lanterns` 50 và 30; `debt.debtor` rỗng; `tet(22)` không có `lanterns` |
| AC-06 | `tet(22)` rồi `tet(23)` | mỗi người +500, một dòng `['', '', 500, 'new-year', -1]`; vòng 24 không có |
| AC-07 | vòng 25, Kính ô 39 có 100, tung 1 và 2 | ô 02, 300 CR; `salary` 250 rồi `offering` 50 |
| AC-08 | lá tới ô 00; tung đúng tới ô 00; lá lùi qua ô 00; bàn `broken` qua ô 00 | hai cái đầu có `offering`, hai cái sau không |
| AC-09 | nhà của Mực ở ô 06, Mực 12 CR | `tet(22)` không có `lion`; `tet(23)`: `['M', '', 12, 'lion', 6]`, Mực không nợ; Kính vào ô 06 trả đúng `rentOf` |
| AC-10 | chưa có nhà; rồi nhà ở ô 01, 03 (Kính), 06 (Mực) | không có `lion`; có đúng một dòng `lion` 20, `from` là chủ của `tile` |
| AC-11 | Lửa cháy túi, `tet(22)`, `tet(23)`, `tet(24)` | số dòng `lucky` 50 là 0, 1, 1; `to` là Kính hay Mực |
| AC-12 | nhà khắp bàn, qua các vòng 22 tới 60 | không có `spray`, `tribute`, `thief`, `rob`, `storm-warn`, `storm`; bước không bao giờ là `tribute`; vòng 27, 37 có `kin`; ma ở ô 39 hù người dừng ô 00 |
| AC-25 | sang vòng 23; sang vòng 25, 30 | `turnMs` 53.000; 45.000 |
| AC-24 (`save.test.ts`) | ván vòng 24, `isle` là `tet` | `decodeSave(encodeSave(…))` giữ `isle`, `round` |

- [x] **Bước 4: Chạy.** `pnpm --filter @benden/server exec vitest run`. Mong đợi: PASS.
- [x] **Bước 5: Commit** `CN-42 P1.3: góp đèn, giao thừa, lân, lì xì, dâng lễ`.

### Task P1.4: Mô phỏng
**Phủ:** —

**Files:**
- Sửa: `apps/server/src/sim/game.ts` (`:146`, `:189`, `:314`, `newRound:342`, chỗ lương), `apps/server/src/sim/run.ts` (`isleOf`), `apps/server/src/sim/report.ts`, `apps/server/src/sim/sim.test.ts` (chỉ khi kiểu đổi)

- [x] **Bước 1: Viết code.** `--dao vo|bay|tet`; bỏ trống thì `randomIsle`. Dùng hàm của `tet.ts`, không chép số.
- [x] **Bước 2: Chạy song song** `pnpm mo-phong --nguoi 2|3|4 --van 1000 --hat 1 --dao tet`. So với bảng ở mục 8 của spec: số vòng giữa lệch quá 5 vòng thì tìm nguyên nhân trước khi đi tiếp. Thay bảng nháp bằng số mới.
- [x] **Bước 3: Kiểm cuối phase.** `pnpm typecheck`, `pnpm build`, `pnpm test`.
- [x] **Bước 4: Commit** `CN-42 P1.4: mô phỏng map Tết`.

## Phase 2 · Bàn chữ U

### Task P2.1: Chỗ đặt ô theo hình bàn
**Phủ:** AC-14

**Files:**
- Sửa: `apps/web/src/board/layout.ts`, `Board.tsx`, `TileFaces.tsx`, `Owners.tsx`, `Frame.tsx`, `Happenings.tsx`, `apps/web/src/board-v2/Town.tsx`, `apps/web/src/board-v2/Scene.tsx`, `apps/web/src/board/Scene.tsx`
- Test: `apps/web/src/board/layout.test.ts`

**Interfaces:**
- Tạo ra: `split.tet: boolean`; `TilePlacement` thêm `inner?: number`, `outer?: number` (bề rộng ở mép trong, mép ngoài của ô cong); `widthAt(p: TilePlacement, out: number): number`; `diceSpot(): Spot`; `shapeKey(isle: Isle): 'vuong' | 'u'`; `Town` nhận `tilesOnly?: boolean` (chỉ vẽ mô hình đứng trên ô).

- [ ] **Bước 1: `layout.ts`.** `tilePlacement` trả bảng chữ U khi `split.tet`. Ô 00–13 cánh phải, 14–26 đáy cong, 27–39 cánh trái, công thức như `moi` của bản mẫu. `width` của ô cong là bề rộng ở giữa ô. `isTurned` trên map Tết chỉ đúng với cánh trái (27–39, trừ góc). `shiftOf` trả 0.
- [ ] **Bước 2: Dựng lại khi đổi hình.** `BASES` thành hàm theo hình bàn; `Board`, `TileFaces`, `Owners`, mô hình ô nhận `key={shapeKey(isle)}`. Mặt ô, nền màu chủ, đế ô ở đáy là hình thang theo `widthAt`. Nhà không diễn lại cảnh mọc khi dựng lại.
- [ ] **Bước 3: Nền trơn.** Map Tết ẩn đảo, biển, phố, rồng, tàn tích; chỉ còn một mặt sân phẳng màu gạch, đủ cho cả bộ hình cũ. Đĩa xúc xắc nằm ở `diceSpot()`.
- [ ] **Bước 4: Viết test.** So chồng ô bằng trục tách trên bốn đỉnh thật của ô.

```ts
describe('CN-42/AC-14: bàn chữ U', () => {
  beforeEach(() => Object.assign(split, { tet: true }))
  afterEach(() => Object.assign(split, { tet: false }))
  it('CN-42/AC-14: 40 ô không đè nhau, hai đầu ở phía đình, giữa hai đầu trống', () => {
    // mọi cặp ô: không chồng; ô 0–13 có x > 0 và ô 27–39 có x < 0;
    // ô 0 và ô 39 có z nhỏ nhất của cánh mình; không ô nào có |x| < 4 và z < -2,8
  })
  it('CN-42/AC-14: quân, nhà, huy hiệu nằm trong đúng ô', () => {
    // tokenPlacement(id, 0..3, 4), placeBuildings({[id]: 4}) và mức 5, ownerBadgePlacement(id): tâm nằm trong đa giác của ô id
  })
  it('CN-42/AC-14: tắt Tết thì bàn vuông như cũ', () => {
    split.tet = false
    expect(tilePlacement(0)).toMatchObject({ x: 5.25, z: 5.25, width: 1.5 })
  })
})
```

- [ ] **Bước 5: Chạy.** `pnpm --filter @benden/web exec vitest run --dir src board`, `pnpm typecheck`. Mong đợi: PASS, test CN-26, 39, 41 không đổi.
- [ ] **Bước 6: Commit** `CN-42 P2.1: bàn chữ U`.

### Task P2.2: Đường trước đình, góc nhìn, ra Đảo Mất Sóng
**Phủ:** AC-15

**Files:**
- Sửa: `apps/web/src/board/motion.ts`, `pose.ts`, `Tokens.tsx`, `View.tsx`, `Dice.tsx`, `Festival.tsx`, `Ghosts.tsx`
- Test: `apps/web/src/board/motion.test.ts`

**Interfaces:**
- Tạo ra: `Move.cross?: number` (bước thứ mấy trong `walk` là từ ô 39 sang ô 00); `CROSS_MS = 2400`; `crossAt(from: Spot, to: Spot, f: number): Spot` ở `pose.ts`.

- [ ] **Bước 1: Viết code.** Bước `cross` dài `CROSS_MS` thay cho `STEP_MS`: từ ô 39 lên đường (z = −12), sang phải, xuống ô 00. `travelMs`, `arrivalMs`, `placeMoving` cùng tính theo đó. Ra ô 10 trên map Tết thì đi trực thăng như đảo vỡ, có tiếng.
- [ ] **Bước 2: `View.tsx`.** Khung toàn cảnh cho chữ U: dọc thì thấy trọn bàn và mái đình, ngang thì nhìn chếch; nhìn gần ở đáy cong thì theo hướng của ô.
- [ ] **Bước 3: Viết test.**

```ts
it('CN-42/AC-15: từ ô 39 sang ô 00 quân đi trên đường trước đình, mất 2,4 giây; bước khác đi từng ô', () => {
  // compare(): Kính ở 38 tung 3 trên map Tết → walk [39, 0, 1], cross 1
  // arrivalMs = DICE_MS + 2 * STEP_MS + CROSS_MS
  // placeMoving trong bước cross, f từ 0,25 tới 0,75: z trong khoảng -13,9 tới -10,2
  // bàn khác: không có cross
})
```

- [ ] **Bước 4: Chạy.** `pnpm --filter @benden/web exec vitest run --dir src board`. Mong đợi: PASS.
- [ ] **Bước 5: Xem.** Dựng ván bằng `stage()` của e2e ở `isle: 'tet'`, chụp dọc 390 × 844 và ngang 1440 × 900: đủ 40 ô trong màn, tên ô đọc được, nhà không lệch ô. Kiểm cuối phase: `pnpm typecheck`, `pnpm build`.
- [ ] **Bước 6: Commit** `CN-42 P2.2: đi qua đường trước đình, góc nhìn chữ U`.

## Phase 3 · Cảnh lần lượt, chữ, chơi thử

### Task P3.1: Hàng đợi cảnh của ngày Tết
**Phủ:** AC-16

**Files:**
- Sửa: `apps/web/src/board/acts.ts`, `omens.ts`, `apps/web/src/stage.ts`, `apps/web/src/Game.tsx` (`:402`, `:426`)
- Test: `apps/web/src/board/acts.test.ts`

**Interfaces:**
- Dùng: `tetDay`, sáu `LogReason`.
- Tạo ra: `Extras.day: number` (vòng của cảnh đang thấy, 0 khi không phải map Tết); `type TetOmen = { kind: 'feast' } | { kind: 'day'; round: number } | { kind: 'lanterns' } | { kind: 'new-year' } | { kind: 'lion'; tile: number }`; `SHOW_MS` của chúng: 9.000, 2.600, 6.000, 8.000, 5.000.

- [ ] **Bước 1: Viết code.**
  - `tet`: một cảnh `block`; bàn đổi hình ở giây 1,9 (`hit`).
  - `lanterns`: tiền đổi ở 1,2 giây, `day` lên 22 ở 2,6 giây.
  - `new-year`: `day` lên 23 đầu cảnh, tiền cộng ở 4,5 giây.
  - Vòng khác mà `tetDay` đổi `key`: chèn một cảnh `day` ở đầu, dòng tự tạo có `reason: 'tet'`, có thẻ báo.
  - `lion`: tiền đổi ở 2,5 giây. `lucky`: 3 giây, không cảnh lớn.
  - Lỡ trạng thái, tung sớm, giảm chuyển động hay không có gói cảnh: `extrasOf` cho thẳng bàn và ngày hiện tại.
- [ ] **Bước 2: Viết test.** Tên `CN-42/AC-16: …`, dùng `game`, `next`, `line` sẵn có:
  - nhật ký `[tet]` → `['tet']`, `block`; `actExtras` còn `isle: ''`.
  - vòng 22, `[lanterns a, lanterns b, drift-in]` → `['lanterns', 'drift-in']`; `actExtras(...).day` là 21.
  - vòng 23 `[new-year]` → `day` là 23, `hit` 4.500.
  - vòng 24 `[lion, lucky]` → `['tet', 'lion', 'lucky']`; cảnh `lion` có `hit` 2.500; vòng 29 không có cảnh `day`.
  - `extrasOf` ở vòng 24 → `day` 24.
- [ ] **Bước 3: Chạy.** `pnpm --filter @benden/web exec vitest run --dir src`. Mong đợi: PASS.
- [ ] **Bước 4: Commit** `CN-42 P3.1: hàng đợi cảnh ngày Tết`.

### Task P3.2: Bảng chọn, thẻ báo, nhật ký, Luật chơi
**Phủ:** AC-13

**Files:**
- Mới: `apps/web/src/tetText.ts`
- Sửa: `apps/web/src/Sky.tsx` (`IslePanel:39`), `Game.tsx` (`:689`, `:904`, `:1163`), `Hud.tsx` (`RoundPill:202`, `told`), `LogPanel.tsx`, `Rules.tsx`, `tips.ts`, `board/Happenings.tsx` (cành lộc thay vali), `net/useGame.ts:235`
- Test: `apps/web/src/tetText.test.ts`

**Interfaces:**
- Tạo ra: `driftTitle(isle: Isle, tile: string): string`; `driftGot(isle: Isle, name: string, what: string): string`; `driftLog(isle: Isle, name: string, tile: string, ants: boolean): string`; `dayTitle(round: number): string`; `roundName(round: number, isle: Isle): string`.

- [ ] **Bước 1: Viết code.** Vali: giữ nguyên câu cũ. Cành lộc: "Cành lộc nảy ở {ô}", "{tên} hái lộc được {món}", "{tên} hái được cành lộc ở {ô}", "{tên} hái lộc ở {ô}, trúng ổ kiến lửa". `dayTitle(24)` là "Mùng Một, lân ra sân". `roundName(24, 'tet')` là "Vòng 24, mùng Một". Bảng chọn: "Đảo đổi thành gì?", dòng ba "Về làng ăn Tết: nhà giữ nguyên, bàn thành chữ U trước đình. Giao thừa được 500 CR; không rồng, không trộm, không bão."; nút "Cho cả làng ăn Tết"; người khác thấy "{tên} đang chọn kiểu bàn". Luật chơi thêm mục Map Tết: lịch và năm luật, số đọc từ `packages/rules`.
- [ ] **Bước 2: Viết test.**

```ts
it('CN-42/AC-13: trên map Tết vali thành cành lộc, map khác vẫn là vali', () => {
  const tet = [driftTitle('tet', 'Ô A'), driftGot('tet', 'Kính', '100 CR'), driftLog('tet', 'Kính', 'Ô A', false), driftLog('tet', 'Kính', 'Ô A', true)]
  for (const s of tet) expect(s.toLowerCase()).not.toContain('vali')
  expect(tet[0]).toBe('Cành lộc nảy ở Ô A')
  expect(driftTitle('sky', 'Ô A')).toBe('Sóng đánh vali lên Ô A')
})
```

- [ ] **Bước 3: Chạy.** `pnpm --filter @benden/web exec vitest run --dir src tetText`, `pnpm typecheck`. Phần thưởng cùng bảng với vali: `arrive()` không đổi, test CN-38/AC-31 giữ.
- [ ] **Bước 4: Commit** `CN-42 P3.2: chữ, bảng chọn, luật chơi của map Tết`.

### Task P3.3: Chơi thử hai trang
**Phủ:** AC-17, AC-18, CN-41/AC-19

**Files:**
- Mới: `apps/web/e2e/tet.spec.ts`
- Sửa: `apps/web/e2e/sky.spec.ts`

- [ ] **Bước 1: Viết `tet.spec.ts`** ở khổ điện thoại dọc, theo `rift.spec.ts`.
  - AC-17: vòng 20, Mực kết thúc lượt; Kính bấm `isle-tet`, `pick-isle`; hai trang có `told` "Cả làng về ăn Tết"; nhãn 40 ô nằm trong khung nhìn; chạm nhãn ô 20 mở thẻ có tên ô 20.
  - AC-18: dựng `isle: 'tet'`, vòng 21; sang vòng 22, 23, 24; `told` lần lượt có ba câu ở Global Constraints; số dư của hai người giống nhau trên hai trang.
- [ ] **Bước 2: Sửa CN-41/AC-19:** bảng chọn có `isle-sky`, `isle-broken`, `isle-tet`. Đổi "Kiểm bằng" trong spec CN-41 thành `E2E`.
- [ ] **Bước 3: Chạy.** `pnpm e2e tet sky rift happenings` (một luồng). Mong đợi: PASS.
- [ ] **Bước 4: Kiểm cuối phase.** `pnpm typecheck`, `pnpm build`, `pnpm test`. Từ đây chơi trọn ván map Tết được trên nền trơn.
- [ ] **Bước 5: Commit** `CN-42 P3.3: chơi thử map Tết hai trang`.

## Phase 4 · Phố, đình, sân hội

### Task P4.1: Mẫu Tết vào kho của dự án
**Phủ:** —

**Files:**
- Mới: `art/source/tet/*.py` (chép từ `apps/web/mau/tet/`), `art/source/tet/goi.mjs`, `art/source/tet/README.md`, `apps/web/src/assets/tet/tet.bin`

- [ ] **Bước 1: Chép script Blender**, bỏ nhóm mẫu của v2 (game đã có), sửa đường dẫn. README ghi nguồn của từng thứ (BR-14).
- [ ] **Bước 2: Bản nhẹ.** Mỗi mẫu nặng có thêm bản ít tam giác cho vật ở xa. Gói `tet.bin` nén gzip, tối đa 2,6 MB.
- [ ] **Bước 3: Kiểm.** `blender -b -P art/source/tet/xuat.py -- <nhóm>` rồi `node art/source/tet/goi.mjs` ra đủ mẫu mà bản mẫu dùng. In số tam giác từng mẫu.
- [ ] **Bước 4: Commit** `CN-42 P4.1: mẫu 3D map Tết`.

### Task P4.2: Cảnh tĩnh và bảy ngày
**Phủ:** —

**Files:**
- Mới: `apps/web/src/board-tet/pack.ts`, `models.ts`, `matter.ts` (vật liệu, từ `vat.js`), `Village.tsx` (phố, đình, đường), `Yard.tsx` (sân hội), `Lights.tsx` (cây đèn, lồng đèn, cờ), `days.ts` (vật của từng ngày), `TetShow.tsx`; `apps/web/src/board-v2/tetPack.ts`
- Sửa: `apps/web/src/board-v2/Scene.tsx`, `Stage.tsx`

**Interfaces:**
- Dùng: `Extras.day`, `tetDay`, `openPack`, `gunzip`.
- Tạo ra: `TetShow({ isle, day, quality, still, view }: TetShowProps)`; `useTetPack(wanted: boolean)` cùng dạng `useSkyPack`.

- [ ] **Bước 1: Nạp skill** `web-engines:threejs-materials-lighting` qua `router`.
- [ ] **Bước 2: Viết code.** Tải khi `late` và chưa chọn map khác. Cảnh của ngày bật tắt theo `day`, vật gộp theo mẫu để ít lệnh vẽ. Đêm ở vòng 23 và 30: hạ nắng và ánh trời, đèn lồng sáng, mặt ô và nhãn vẫn đọc được. Không để vùng nào trắng lóa.
- [ ] **Bước 3: So hình.** Chụp bảy ngày ở 390 × 844 và 1440 × 900, đặt cạnh ảnh chụp bản mẫu cùng góc; khác chỗ nào sửa chỗ đó.
- [ ] **Bước 4: Kiểm cuối phase.** `pnpm typecheck`, `pnpm build`; gói màn đầu không to thêm vì `board-tet`.
- [ ] **Bước 5: Commit** `CN-42 P4.2: phố, đình, sân hội theo ngày`.

## Phase 5 · Cảnh diễn

### Task P5.1: Xếp lại bàn, bắc đèn, giao thừa
**Phủ:** AC-16

**Files:**
- Mới: `apps/web/src/board-tet/Fold.tsx`, `Fireworks.tsx`
- Sửa: `apps/web/src/board-tet/TetShow.tsx`, `Lights.tsx`, `apps/web/src/sound.ts`, `apps/web/src/Game.tsx` (góc máy theo cảnh)

- [ ] **Bước 1: Viết code.** `feast`: ô, nhà, quân bay từ bàn vuông sang chữ U theo nhịp của bản mẫu, đình và phố mọc lên, xong trong 9 giây. `lanterns`: tiền bay về đình rồi từng dãy đèn sáng. `new-year`: đếm ngược, pháo hoa, tiền rơi về từng người. Tiếng trống, pháo tự tổng hợp như `tieng.js`, theo cài đặt âm thanh.
- [ ] **Bước 2: Kiểm.** Chụp từng khung mỗi 0,5 giây; người chơi tung giữa cảnh thì bàn về đúng ngày. Chạy lại test AC-16.
- [ ] **Bước 3: Commit** `CN-42 P5.1: xếp bàn, bắc đèn, giao thừa`.

### Task P5.2: Lân, lì xì, cành lộc
**Phủ:** AC-16

**Files:**
- Mới: `apps/web/src/board-tet/Lions.tsx`, `Parade.tsx` (rồng trước đình, rước kiệu, lân rước quân)
- Sửa: `apps/web/src/board-tet/TetShow.tsx`, `apps/web/src/board/Happenings.tsx`

- [ ] **Bước 1: Viết code.** Từ vòng 24 lân và sư tử múa quanh mâm, rồng múa trên đường. Cảnh `lion`: lân đi tới trước ô `tile`, múa, tiền mừng bay ra, về sân. Quân qua đường trước đình thì có lân đi cùng. `lucky`: bao đỏ bay tới người nhận. Vòng 30 kiệu đi một vòng sân.
- [ ] **Bước 2: Kiểm.** Lân không đi xuyên nhà, không che nút; vòng 21, 22, 23 không có lân.
- [ ] **Bước 3: Kiểm cuối phase.** `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm e2e tet`.
- [ ] **Bước 4: Commit** `CN-42 P5.2: lân, lì xì, cành lộc`.

## Phase 6 · Làm nhẹ, soát lại

### Task P6.1: Làm nhẹ
**Phủ:** —

**Files:**
- Sửa: các tệp `apps/web/src/board-tet/`

- [ ] **Bước 1: Đo.** Mùng Một nhìn toàn cảnh, ba mức đồ họa: tam giác, lệnh vẽ, khung/giây ở `?do=1`, cạnh số đo của đảo bay trên cùng máy.
- [ ] **Bước 2: Giảm** tới khi mức thường tối đa 400.000 tam giác, mức thấp tối đa 250.000, và không chậm hơn đảo bay. Mức thấp chỉ dùng bản nhẹ, không bớt vật.
- [ ] **Bước 3: Ghi số đo** vào Kết quả của AC-23, kèm tên máy. Chưa đo được điện thoại thật thì ghi rõ là chưa.
- [ ] **Bước 4: Commit** `CN-42 P6.1: làm nhẹ cảnh Tết`.

### Task P6.2: Soát và tài liệu
**Phủ:** —

**Files:**
- Sửa: `docs/code.md`, `docs/chuc-nang/CN-42-…/spec.md`

- [ ] **Bước 1: Xem bằng mắt** AC-03, AC-19 → AC-22: ba mức, giảm chuyển động, `?v2=0`, tải lại trang ở vòng 24, chặn tệp `tet.bin`. Ghi kết quả kèm ngày.
- [ ] **Bước 2: Cập nhật `docs/code.md`:** `tet.ts`, `board-tet/`, `split.tet`, lệnh gói, `--dao tet`, giao thức 34.
- [ ] **Bước 3: Chạy hết.** `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm e2e` chia `--shard=n/12`, chạy lần lượt.
- [ ] **Bước 4: Soát.** `node scripts/quy-trinh/soat-ac.mjs CN-42` và `CN-41` thoát 0.
- [ ] **Bước 5: Commit** `CN-42 P6.2: soát map Tết`.

## Phạm vi ảnh hưởng
- Điểm sửa: board.ts (Isle, PATHS), sky.ts (chọn ngẫu nhiên), protocol/index.ts, GameRoom.ts (newRound:1789, shapeIsle:2037, timeOut:3253, sáu chỗ trả lương), layout.ts:86 (tilePlacement), Frame.tsx, Sky.tsx:39
- Vùng ảnh hưởng: 135 file, hơn 3 module (packages/rules 20, apps/server 16, apps/web 34, apps/web/src/board 33, apps/web/src/board-v2 20, apps/web/src/board-sky 11, packages/protocol 1)
- CN bị ảnh hưởng: CN-15, CN-16, CN-19, CN-22, CN-26, CN-32, CN-37, CN-38, CN-39, CN-40, CN-41
- Vùng dùng chung: protocol, BOARD và đường đi, tilePlacement và onTile, data-testid
- Contract: đổi giá trị isle, payload pickIsle, sáu lý do nhật ký; PROTOCOL_VERSION 34
- Test sẽ chạy: toàn bộ Vitest (40 file nằm trong vùng) và E2E rift, sky, happenings, buildings, motion, portraits, voice, lobby
- Đo bằng: graphify

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Vị trí ô tính sẵn lúc nạp tệp, sót một chỗ là nhà hay huy hiệu nằm sai ô | AC-14 kiểm quân, nhà, huy hiệu của cả 40 ô; chụp màn sau P2.2 trước khi làm cảnh |
| Đổi luật chung làm hỏng ba map cũ | P1.3 gom chỗ trả lương thành một bước riêng, chạy test cũ trước khi thêm dâng lễ |
| Cảnh nặng hơn đảo bay trên điện thoại | Phase 3 đã chơi được trên nền trơn; P6.1 đặt trần tam giác |
| Bàn 4 người có người thua sớm | P1.4 chạy lại mô phỏng trước khi làm hình; số lệch thì báo người dùng |
