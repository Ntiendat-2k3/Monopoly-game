# CN-20 · Phòng chờ: Plan

> Spec: spec.md · Branch: feature/CN-20-phong-cho · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Người chơi vào phòng chờ, chọn nhân vật, bấm Sẵn sàng thì ván tự bắt đầu; ván xong thì quay về phòng chờ của cùng phòng.

**Architecture:** Luật chọn nhân vật và điều kiện bắt đầu là hàm thuần ở `packages/rules/src/lobby.ts`. `GamePhase` thêm `lobby` đứng trước `order`; `GameRoom` xử lý ba lệnh mới và dựng lại state bằng `apps/server/src/lobby.ts`. Web thêm `Lobby.tsx` và `characters.tsx`; màu và hình quân đọc theo nhân vật.

**Tech Stack:** Colyseus 0.18 (`schema()` + `t.*`), React 19, R3F 9, Vitest, Playwright. Không thêm thư viện.

## Global Constraints
- `PROTOCOL_VERSION = 12`, `SAVE_VERSION = 3`, `MIN_PLAYERS = 2`, tối đa 4 ghế.
- Nhân vật theo thứ tự: `kinh` Kính (thoi `#10F5FF`), `muc` Mực (vuông `#FF177F`), `song` Sóng (tròn `#FFCA34`), `lua` Lụa (tam giác `#E3EFF9`).
- `reason`: `character-taken`, `bad-character`, `already-ready`, `wrong-phase`, `no-seat`.
- Chữ: "Phòng chờ", "Ghế trống", "Sẵn sàng", "Bỏ sẵn sàng", "Chưa sẵn sàng", "Mất kết nối", "Chờ thêm người (cần ít nhất 2)", "Nhân vật này đã có người chọn", "Chơi ván mới".
- Ba lệnh mới không kiểm `stateVersion`. `lobby`, `order` không ghi PostgreSQL.

## Review Focus
Chế độ Demo: các mục dưới có AC `Không (Demo)`; kiểm bằng lần chạy thử hai client ở P2.2 và P3.2.
1. Ván mới trong cùng phòng, ghi lỗi hay khởi động lại: không được quay về ván cũ (AC-14).
2. Ghế đã rời hẳn khi bấm Chơi ván mới: không được chặn ván (AC-13).
3. Người chưa sẵn sàng rời phòng chờ: những người còn lại bắt đầu được (AC-10).
4. Mất mạng khi đã sẵn sàng: ván không bắt đầu với ghế vắng (AC-11).
5. Bước tung chỉ còn một người: về phòng chờ, không treo (AC-12).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/lobby.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/lobby.test.ts |
| AC-03 | E2E | P3.1 | apps/web/e2e/lobby.spec.ts |
| AC-16 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-17 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-04 | Unit | P2.1 | apps/server/src/seats.test.ts |
| AC-05 | Unit | P2.1 | apps/server/src/lobby.test.ts |
| AC-18 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |
| AC-19 | E2E | P4.1 | apps/web/e2e/lobby.spec.ts |

## Phase 1 · Luật phòng chờ

### Task P1.1: Nhân vật, chọn nhân vật, điều kiện bắt đầu
**Phủ:** AC-01, AC-02

**Files:**
- Mới: `packages/rules/src/lobby.ts`; Sửa: `packages/rules/src/index.ts`
- Test: `packages/rules/src/lobby.test.ts`

**Interfaces:**
- Tạo ra: `CharacterId`, `CHARACTERS: readonly { id: CharacterId; name: string }[]`, `MIN_PLAYERS = 2`, `firstFree(taken: Iterable<string>): CharacterId | null`, `checkPick(input: { character: string; taken: Iterable<string>; ready: boolean }): PickResult` (thứ tự kiểm: `bad-character`, `already-ready`, `character-taken`), `canStart(seats: readonly { ready: boolean; connected: boolean }[]): boolean`.

- [x] **Bước 1: Viết code** theo Interfaces.
- [x] **Bước 2: Viết test** AC-01, AC-02 với giá trị ở cột Then.
- [x] **Bước 3: Chạy.** `pnpm --filter @benden/rules exec vitest run src/lobby.test.ts` → PASS.
- [x] **Bước 4: Commit.** `CN-20 P1.1: luật phòng chờ`, thân `Phủ: AC-01, AC-02`.

## Phase 2 · Máy chủ

### Task P2.1: Giao thức 12, state, dựng lại phòng chờ, nhận ghế
**Phủ:** AC-04, AC-05

**Files:**
- Sửa: `packages/protocol/src/index.ts`, `apps/server/src/state.ts`, `apps/server/src/save.ts`, `apps/server/src/seats.ts`
- Mới: `apps/server/src/lobby.ts`
- Test: `apps/server/src/lobby.test.ts`, `apps/server/src/seats.test.ts`; sửa `save.test.ts`, `env.test.ts`
- Sửa: spec CN-11 (Given AC-02: phòng `lobby`), spec CN-21 (AC-02: số phiên bản hiện hành), mỗi spec một dòng mục 9

**Interfaces:**
- Dùng: `CharacterId`, `START_CREDITS` từ `@benden/rules`; `applySnapshot` từ `./save`.
- Tạo ra: lệnh `pickCharacter { character: string }`, `setReady { ready: boolean }`, `newGame`; `GamePhase = 'lobby' | 'order' | 'playing' | 'ended'`; `newPlayer(p: { name: string; character: string; connected: boolean }): PlayerState`; `resetToLobby(state: GameState): void`.

- [x] **Bước 1: Viết code** theo Interfaces; `decideJoin` chỉ trả `new` khi `phase === 'lobby'`.
- [x] **Bước 2: Viết test** AC-04 (bốn giai đoạn), AC-05 (ván `ended` có đủ thứ ở Given).
- [x] **Bước 3: Chạy.** `pnpm --filter @benden/server exec vitest run` → PASS.
- [x] **Bước 4: Commit.** `CN-20 P2.1: giao thức 12, dựng lại phòng chờ`, thân `Phủ: AC-04, AC-05`.

### Task P2.2: `GameRoom` ở phòng chờ
**Phủ:** —

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `firstFree`, `checkPick`, `canStart`, `MIN_PLAYERS`, `newPlayer`, `resetToLobby`.

- [x] **Bước 1: Viết code.** Ba lệnh; `tryStart()` sau `setReady` và sau khi ghế rời; `onDrop` bỏ sẵn sàng; `onLeave` ở `order` còn dưới 2 ghế thì về phòng chờ; `newGame` bỏ ghế đã rời hẳn, xoá `lastSaved`, `afterDebt`, `bids`, bật lại `autoDispose`; `commit` không ghi khi `lobby`.
- [x] **Bước 2: Chạy thử hai client với PostgreSQL**: script tạm đi qua AC-06 → AC-14, in từng kết quả; không commit script.
- [x] **Bước 3: Commit.** `CN-20 P2.2: phòng chờ trong GameRoom`.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm build`.

## Phase 3 · Giao diện

### Task P3.1: Màn phòng chờ, huy hiệu, quân theo nhân vật
**Phủ:** AC-03

**Files:**
- Mới: `apps/web/src/characters.tsx`, `apps/web/src/Lobby.tsx`
- Sửa: `apps/web/src/App.tsx`, `apps/web/src/board/Tokens.tsx`, `apps/web/src/board/Owners.tsx`, `apps/web/src/net/useGame.ts`, `apps/web/src/index.css`
- Test: `apps/web/e2e/lobby.spec.ts`; sửa `apps/web/e2e/helpers.ts` (`chooseOrder` bấm Sẵn sàng trước)

**Interfaces:**
- Tạo ra: `characterStyle(id: string): { color: string; shape: 'diamond' | 'square' | 'circle' | 'triangle' }`, `<Badge character size? />`, `<Lobby snapshot me online onPick onReady />`; `data-testid`: `empty-seat`, `pick-<id>`, `ready`, `lobby-hint`, `new-game`.
- Skill: `threejs-scene-setup` không cần; chỉ đổi hình học có sẵn của quân.

- [x] **Bước 1: Viết code** theo Interfaces và mục 5 của spec.
- [x] **Bước 2: Viết test** AC-03.
- [x] **Bước 3: Chạy.** `pnpm --filter @benden/web e2e` → tất cả PASS.
- [x] **Bước 4: Commit.** `CN-20 P3.1: màn phòng chờ, quân theo nhân vật`, thân `Phủ: AC-03`.

### Task P3.2: Đi tay luồng chính, cập nhật tài liệu
**Phủ:** —

**Files:**
- Sửa: `docs/code.md`, `spec.md` (cột Kết quả), `plan.md`

- [x] **Bước 1: Chạy app hai trình duyệt**, đi luồng chính, chụp phòng chờ và bàn (AC-15).
- [x] **Bước 2: Ghi kết quả AC đã thấy; sửa `docs/code.md`** (module, giao thức 12, `reason`, state, `data-testid`).
- [x] **Bước 3: Commit.** `CN-20: hoàn tất`.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm test`, `pnpm build`, `node scripts/quy-trinh/soat-ac.mjs CN-20`.

## Phase 4 · Chủ phòng (DY-22)

### Task P4.1: Chủ phòng bấm Vào game
**Phủ:** AC-01, AC-03, AC-16, AC-17

**Files:**
- Sửa: `packages/rules/src/lobby.ts`, `packages/protocol/src/index.ts`, `apps/server/src/GameRoom.ts`, `apps/web/src/Lobby.tsx`, `Game.tsx`, `net/useGame.ts`, `index.css`
- Test: `packages/rules/src/lobby.test.ts`, `apps/server/src/GameRoom.test.ts`, `apps/web/e2e/lobby.spec.ts`, `helpers.ts`

**Interfaces:**
- Tạo ra: `hostOf(ids)`, `canStart(seats)` (ghế đầu là chủ phòng), lệnh `startGame`, `data-testid` `start-game`.

- [x] **Bước 1:** Viết code; `pnpm typecheck`.
- [x] **Bước 2:** Viết test theo Then của spec; `pnpm test`, e2e.
- [x] **Bước 3:** Chụp phòng chờ dọc và ngang; sửa `docs/code.md`; commit.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/protocol/src/index.ts, apps/server/src/{GameRoom,state,seats,save}.ts, apps/web/src/{App.tsx,net/useGame.ts,board/Tokens.tsx,board/Owners.tsx}
- Vùng ảnh hưởng: 14 file, 8 module (protocol, GameRoom, state, save/store, seats, App, useGame, board)
- CN bị ảnh hưởng: CN-02, CN-03, CN-08, CN-10, CN-11, CN-21
- Vùng dùng chung: GameSnapshot, PROTOCOL_VERSION, PlayerState, SaveData, data-testid
- Contract: đổi giao thức (12), state công khai, SaveData (3)
- Test sẽ chạy: apps/server/src/*.test.ts, apps/web/e2e/*.spec.ts, packages/rules
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Triển khai lại làm trang đang mở dùng giao thức cũ | Bản thật chưa có ván nào được lưu; tải lại trang là xong |
| e2e cũ hỏng vì thêm phòng chờ | Chỉ sửa `helpers.ts`, chạy cả bộ |
