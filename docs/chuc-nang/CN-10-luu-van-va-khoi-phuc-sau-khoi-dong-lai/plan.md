# CN-10 · Lưu ván và khôi phục sau khởi động lại: Plan

> Spec: spec.md · Branch: feature/CN-10-luu-van-va-khoi-phuc-sau-khoi-dong-l · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Mỗi lệnh làm đổi ván được ghi vào PostgreSQL trước khi người chơi thấy kết quả; máy chủ bật lại thì ván chưa kết thúc hiện lại đúng như trước và người chơi mở lại `?name=…` là về đúng ghế.

**Architecture:** Schema Colyseus tách sang `apps/server/src/state.ts`; `save.ts` mã hoá và dựng lại cả ván (state công khai + phần chỉ máy chủ) bằng hàm thuần. `store.ts` có `PgStore` (giao dịch `commands` + `games`) và `MemoryStore` (không `DATABASE_URL`). `GameRoom` chạy mỗi lệnh và mỗi hẹn giờ trong một hàng đợi tuần tự, ghi rồi mới `broadcastPatch()` và trả `commandResult`; ghi lỗi thì dựng lại từ bản đã lưu. `index.ts` nạp ván chưa kết thúc và tạo lại phòng với đúng mã ván; phòng khôi phục nhận người vào theo tên và gửi tin `seat`.

**Tech Stack:** TypeScript, Colyseus 0.18 (@colyseus/schema 5), `pg` 8.23.1, Vitest 5.1.2, PostgreSQL 17 (Docker), React 19.

## Global Constraints
- `PROTOCOL_VERSION = 10`; tin máy chủ → một trang `SEAT = 'seat'`, payload `{ seat: string }`.
- `reason` mới: `save-failed` (ghi lỗi), `seat-taken` (lỗi vào phòng khôi phục khi ghế đã có người); dùng lại `no-seat` (tên không có ghế).
- `SAVE_VERSION = 1`; bản lưu `SaveData = { saveVersion, gameId, state: GameSnapshot, deck: Deck, bids: Record<string, number>, afterDebt: AfterDebt | null, rollAgainAfterDecision: boolean }`; không bao giờ gửi cho trình duyệt (BR-07).
- Bảng `games(id text pk, save_version int, state_version int, phase text, data jsonb, updated_at timestamptz)`, `commands(game_id text references games(id), command_id text, state_version int, result jsonb, created_at timestamptz, primary key (game_id, command_id))`; tạo bằng `create table if not exists` lúc bật máy chủ.
- Ghi ảnh chụp và kết quả lệnh trong một giao dịch; ghi xong mới gửi kết quả và thay đổi state; lệnh `ok: false` không ghi (BR-CN10-01). Lưu trùng `(game_id, command_id)` trả kết quả cũ (BR-CN10-02). Ghi lỗi: về bản đã lưu, `save-failed` (BR-CN10-03).
- Lưu từ lúc chọn xong người đi trước tới khi kết thúc; chỉ khôi phục ván có `phase` ≠ `ended` và `save_version` = 1; bản lưu khác thì log "Bỏ qua ván <id>: bản lưu <n>, cần 1" (BR-CN10-04, AC-04).
- Khôi phục: đấu giá đủ 20 giây, giao dịch đủ 30 giây từ lúc khôi phục; giữ giá kín (BR-CN10-05). Mọi ghế `connected = false`.
- Lấy ghế theo tên của ghế đang mất kết nối; không có: `no-seat`; ghế đang có người: `seat-taken` (BR-CN10-06).
- Không `DATABASE_URL`: chạy như trước, không lưu, log "Không lưu ván: thiếu DATABASE_URL" (AC-15).
- Hẹn giờ dùng mã lệnh `timer:auction:<id>`, `timer:trade:<id>`. Nạp lại tối đa 500 kết quả lệnh gần nhất vào `handled` (`COMMAND_MEMORY`).
- Docker `postgres:17`, cổng 5432; `.env.example` ghi `DATABASE_URL=postgres://benden:benden@localhost:5432/benden`; `.env` không commit.

## Review Focus
Chế độ Demo: các mục dưới đây có AC `Không (Demo)`; kiểm khi chạy thử bằng client thật ở P2.3 và P3.2.
1. Không còn chỗ nào phát state trước khi ghi: hẹn giờ đấu giá, giao dịch, `onJoin`, `onLeave` đều đi qua `commit()` (AC-10).
2. Ghi lỗi giữa ván (tắt container PostgreSQL): trả `save-failed`, state quay về, bật lại PostgreSQL thì chơi tiếp được (AC-06).
3. Sau khôi phục, mọi lệnh của người vào lại dùng mã ghế cũ: tung, mua, đấu giá, xây, giao dịch, trả nợ (AC-13).
4. Gửi lại một `commandId` đã lưu sau khi máy chủ bật lại: `duplicate: true`, CR không đổi (AC-07).
5. Giá kín và bộ thẻ không lộ trong state đồng bộ sau khôi phục (AC-18).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | apps/server/src/save.test.ts |
| AC-02 | Unit | P1.2 | apps/server/src/store.test.ts |
| AC-03 | Unit | P1.2 | apps/server/src/store.test.ts |
| AC-04 | Unit | P1.2 | apps/server/src/store.test.ts |
| AC-05 | Tay | P3.2 | kiểm tay cuối CN |

## Phase 1 · Bản lưu và kho PostgreSQL

### Task P1.1: Tách schema, mã hoá và dựng lại bản lưu
**Phủ:** AC-01

**Files:**
- Mới: `apps/server/src/state.ts` (chuyển nguyên các `schema()` `PlayerState` … `GameState` và kiểu `AfterDebt` từ `GameRoom.ts`, thêm hàm `newGameState()` trả state ban đầu đang viết trong `GameRoom.state`)
- Mới: `apps/server/src/save.ts`
- Sửa: `apps/server/src/GameRoom.ts` (import từ `state.ts`, `state = newGameState()`)
- (Đã làm khi lập plan: `apps/server/package.json` có script `test: vitest run --passWithNoTests`, devDependency `vitest` ^5.1.2)
- Test: `apps/server/src/save.test.ts`

**Interfaces:**
- Tạo ra: `SAVE_VERSION = 1`; `type SaveData` (Global Constraints); `encodeSave(input: { gameId: string; state: GameState; deck: Deck; bids: Map<string, number>; afterDebt: AfterDebt | null; rollAgainAfterDecision: boolean }): SaveData`; `stateFromSnapshot(s: GameSnapshot): GameState` (dựng schema mới, mọi ghế `connected = false`); `decodeSave(data: SaveData): { state: GameState; deck: Deck; bids: Map<string, number>; afterDebt: AfterDebt | null; rollAgainAfterDecision: boolean }`.

- [x] **Bước 1: Viết code.** Chuyển schema sang `state.ts`; viết `save.ts`. `encodeSave` dùng `state.toJSON()` cho phần công khai; `stateFromSnapshot` dựng từng `MapSchema`/`ArraySchema`/`t.ref` theo `GameSnapshot`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay todo AC-01: dựng ván theo Given của AC-01 (Kính 1250 CR ô 08, Mực 1410; ô 08 cấp 2; ô 11 thế chấp; bộ thẻ 4 lá; Kính giữ `pass-1`; đấu giá ô 06, giá kín Mực 120; đề nghị đang chờ; nợ 60 CR; `afterDebt` = `'finish'`; tung tiếp `true`), `decodeSave(JSON.parse(JSON.stringify(encodeSave(…))))`, so `state.toJSON()` (trừ `connected`), `deck`, `bids`, `afterDebt`, `rollAgainAfterDecision` với ban đầu.
- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm --filter @benden/server test`. Mong đợi: PASS.
- [x] **Bước 5: Commit.** `CN-10 P1.1: tách schema, mã hoá và dựng lại bản lưu`, thân `Phủ: AC-01`.

### Task P1.2: Kho PostgreSQL, Docker và CI
**Phủ:** AC-02, AC-03, AC-04

**Files:**
- Mới: `apps/server/src/store.ts`, `apps/server/src/schema.sql`
- Mới: `docker-compose.yml` (dịch vụ `db`: `postgres:17`, user/mật khẩu/db `benden`, cổng 5432, healthcheck `pg_isready`), `.env.example`
- Sửa: `apps/server/package.json` (dependency `pg` 8.23.1, devDependency `@types/pg` 8.23.1)
- Sửa: `.github/workflows/kiem-tra.yml` (service `postgres:17` có healthcheck, `env: DATABASE_URL` cho bước Test)
- Test: `apps/server/src/store.test.ts` (`describe.skipIf(!process.env.DATABASE_URL)`, mỗi test dùng mã ván ngẫu nhiên)

**Interfaces:**
- Dùng: `SaveData`, `SAVE_VERSION` (P1.1).
- Tạo ra:
  - `interface GameStore { ensureSchema(): Promise<void>; saveCommand(gameId: string, commandId: string, stateVersion: number, result: CommandResult, save: SaveData): Promise<{ saved: true } | { saved: false; result: CommandResult }>; loadUnfinished(): Promise<SaveData[]>; loadRecentCommands(gameId: string, limit: number): Promise<CommandResult[]>; close(): Promise<void> }`
  - `class PgStore implements GameStore` (constructor nhận `connectionString`), `class MemoryStore implements GameStore` (ghi luôn `{ saved: true }`, nạp trả `[]`), `createStore(env = process.env): GameStore` (không `DATABASE_URL` thì log "Không lưu ván: thiếu DATABASE_URL" và trả `MemoryStore`).

- [x] **Bước 1: Viết code.** `saveCommand`: `BEGIN`; `INSERT INTO games … ON CONFLICT (id) DO NOTHING` cho lần đầu để khoá ngoại có dòng; `INSERT INTO commands … ON CONFLICT DO NOTHING RETURNING command_id`; không trả dòng thì `SELECT result`, `ROLLBACK`, trả `{ saved: false, result }`; có thì `UPDATE games SET data, state_version, phase, save_version, updated_at`; `COMMIT`. `loadUnfinished`: `phase <> 'ended'`, bỏ dòng có `save_version` ≠ `SAVE_VERSION` kèm log đúng chữ ở Global Constraints. `ensureSchema` chạy `schema.sql`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay todo AC-02, AC-03, AC-04 theo Then: AC-02 lưu `c1` ở 12 rồi `c2` ở 13 → một dòng `games` `state_version` 13, `data` là bản của `c2`, hai dòng `commands`; AC-03 lưu lại `c1` với bản khác → `{ saved: false, result: { ok: true } }`, `state_version` vẫn 12; AC-04 `g1` đang chơi, `g2` `ended`, `g3` `save_version` 0 → `loadUnfinished()` chỉ có `g1`.
- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `docker compose up -d db`, rồi `DATABASE_URL=postgres://benden:benden@localhost:5432/benden pnpm --filter @benden/server test`. Mong đợi: PASS 4 test; không `DATABASE_URL` thì 3 test DB bị bỏ qua, AC-01 vẫn PASS.
- [x] **Bước 5: Kiểm cuối phase.** Lệnh: `pnpm typecheck`, `pnpm build`, `pnpm test`. Mong đợi: không lỗi, rules 46 PASS.
- [x] **Bước 6: Commit.** `CN-10 P1.2: kho PostgreSQL, Docker và CI`, thân `Phủ: AC-02, AC-03, AC-04`.

## Phase 2 · Máy chủ ghi trước khi phát, khôi phục ván

### Task P2.1: Giao thức bản 10
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: `PROTOCOL_VERSION = 10`; `export const SEAT = 'seat'`; `export type SeatMessage = { seat: string }`.

- [ ] **Bước 1: Viết code.** Thêm hằng, kiểu; ghi chú `reason` `save-failed`, `seat-taken` cạnh `CommandResult`.
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [ ] **Bước 3: Commit.** `CN-10 P2.1: giao thức bản 10 (tin seat)`.

### Task P2.2: Mã ghế, hàng đợi, ghi rồi mới phát
**Phủ:** —

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `GameStore` (P1.2), `encodeSave`, `decodeSave` (P1.1).
- Tạo ra (trong `GameRoom`): `private seats = new Map<string, string>()`; `private seatOf(client: Client): string`; `private queue: Promise<void>`; `private enqueue(job: () => Promise<void>): void`; `private async commit(commandId: string, result: CommandResult): Promise<CommandResult>` (lưu nếu đang chơi hoặc vừa kết thúc và `result.ok`; lỗi thì `restoreFrom(lastSaved)` và trả `{ ok: false, reason: 'save-failed' }`; xong gọi `broadcastPatch()`); `private lastSaved: SaveData | null`; room nhận store qua `onCreate(options: { store: GameStore; restore?: SaveData })` (store đặt ở `index.ts` qua `defineRoom(GameRoom, { store })`).

- [ ] **Bước 1: Viết code.** Thay 36 chỗ `client.sessionId` làm khoá ghế bằng `seatOf(client)`; `onJoin` gán `seats.set(client.sessionId, client.sessionId)` cho ván mới. `setPatchRate(null)` trong `onCreate`. `handle()` chạy trong `enqueue`: chạy lệnh → `commit` → `reply`. Hẹn giờ đấu giá (`closeAuction`) và giao dịch (hết giờ) chạy trong `enqueue` và `commit('timer:auction:<id>' | 'timer:trade:<id>', …)`. `onJoin`, `onLeave`, `onDrop`, `onReconnect` gọi `broadcastPatch()` sau khi đổi state.
- [ ] **Bước 2: Typecheck, Grep.** Lệnh: `pnpm typecheck`; Grep `client.sessionId` trong `GameRoom.ts` chỉ còn ở `seatOf`, `onJoin`, `onAuth`. Mong đợi: không lỗi.
- [ ] **Bước 3: Chạy e2e không có PostgreSQL.** Lệnh: `pnpm --filter @benden/web e2e`. Mong đợi: 4 PASS (AC-15: `MemoryStore`).
- [ ] **Bước 4: Commit.** `CN-10 P2.2: mã ghế, hàng đợi lệnh, ghi rồi mới phát`.

### Task P2.3: Khôi phục khi bật máy chủ, vào lại theo tên
**Phủ:** —

**Files:**
- Sửa: `apps/server/src/index.ts`, `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `createStore`, `GameStore.loadUnfinished`, `loadRecentCommands` (P1.2); `decodeSave` (P1.1); `SEAT` (P2.1).
- Tạo ra: `onAuth(client, options: { name?: string })` của phòng khôi phục: ném `ServerError` với message `no-seat` / `seat-taken`; `private restoreFrom(save: SaveData): void` (dựng state, `deck`, `bids`, `afterDebt`, tung tiếp; hẹn lại đấu giá `AUCTION_SECONDS` và giao dịch `TRADE_TIMEOUT_MS` từ `Date.now()`, cập nhật `deadline`).

- [ ] **Bước 1: Viết code.** `index.ts`: `const store = createStore()`, `await store.ensureSchema()`, `listen`, rồi với mỗi bản trong `loadUnfinished()` gọi `matchMaker.createRoom(ROOM_NAME, { restore })`. `onCreate` có `restore`: `this.roomId = restore.gameId`, `restoreFrom(restore)`, `lastSaved = restore`, nạp `loadRecentCommands(gameId, COMMAND_MEMORY)` vào `handled`, `seats` trống, phòng không khoá. `onAuth`: chỉ khi phòng khôi phục, tìm ghế theo tên. `onJoin` của phòng khôi phục: `seats.set(client.sessionId, seatId)`, `connected = true`, `client.send(SEAT, { seat: seatId })`; ván thường cũng gửi `SEAT` với mã phiên.
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [ ] **Bước 3: Chạy thử bằng client thật.** Script `.mts` tạm (như CN-09) với PostgreSQL Docker: 2 client chơi vài lượt (mua, đấu giá đang chạy, đề nghị đang chờ), dừng server, bật lại, 2 client vào lại theo tên: so CR, chủ lô, `stateVersion`; gửi lại một `commandId` cũ → `duplicate`; tên lạ → `no-seat`; tên đã vào → `seat-taken`; tắt container giữa ván → `save-failed`. Xoá script sau khi chạy.
- [ ] **Bước 4: Kiểm cuối phase.** Lệnh: `pnpm typecheck`, `pnpm build`, `pnpm test`. Mong đợi: không lỗi.
- [ ] **Bước 5: Commit.** `CN-10 P2.3: khôi phục ván khi bật máy chủ, vào lại theo tên`.

## Phase 3 · Trang web và kiểm tay

### Task P3.1: Trang nhận ghế, vào phòng mới khi bị từ chối
**Phủ:** —

**Files:**
- Sửa: `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx` (chữ cho `save-failed`: "Máy chủ chưa lưu được, thử lại")

**Interfaces:**
- Dùng: `SEAT`, `SeatMessage` (P2.1).
- Tạo ra: `useGame` trả `sessionId` = mã ghế từ tin `SEAT` (mặc định `room.sessionId`).

- [ ] **Bước 1: Viết code.** `connect()`: `reconnect` lỗi → `joinOrCreate`; `joinOrCreate` lỗi `no-seat`/`seat-taken` → `create(ROOM_NAME, { name })`. Nghe `SEAT` trước `onStateChange`.
- [ ] **Bước 2: Kiểm cuối phase.** Lệnh: `pnpm typecheck`, `pnpm build`, `pnpm --filter @benden/web e2e`. Mong đợi: không lỗi, e2e 4 PASS.
- [ ] **Bước 3: Commit.** `CN-10 P3.1: trang nhận ghế, vào phòng mới khi bị từ chối`.

### Task P3.2: Kiểm tay khôi phục, cập nhật code.md
**Phủ:** AC-05

**Files:**
- Sửa: `docs/code.md` (module `state.ts`, `save.ts`, `store.ts`; lệnh Docker; biến `DATABASE_URL`; giao thức bản 10; ghi chú hàng đợi và phát bằng tay), `docs/chuc-nang/CN-10-luu-van-va-khoi-phuc-sau-khoi-dong-lai/spec.md` (Kết quả)

- [ ] **Bước 1: Kiểm tay AC-05** theo bước kiểm tay trong spec: Edge, hai trang `?name=Kinh`, `?name=Muc`, chụp trước và sau khi tắt bật máy chủ.
- [ ] **Bước 2: Ghi kết quả.** `Pass (<ngày>)` cho các AC đã thấy; sửa `docs/code.md`.
- [ ] **Bước 3: Commit.** `CN-10 P3.2: kiểm tay khôi phục, cập nhật code.md`, thân `Phủ: AC-05`.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/server/src/GameRoom.ts (schema chuyển sang state.ts; handle:372, onJoin:1141, onDrop:1163, onLeave:1174, hẹn giờ :916, :1045, 36 chỗ client.sessionId), apps/server/src/index.ts, packages/protocol/src/index.ts (PROTOCOL_VERSION, SEAT), apps/web/src/net/useGame.ts (connect:38), apps/web/src/App.tsx (chữ save-failed); mới: state.ts, save.ts, store.ts, schema.sql, docker-compose.yml, CI
- Vùng ảnh hưởng: 6 file có sẵn, 4 module (server room, server index, protocol, web net/App)
- CN bị ảnh hưởng: CN-01 → CN-09 (mọi lệnh đi qua handle)
- Vùng dùng chung: Command/CommandResult/PROTOCOL_VERSION (protocol); state schema GameState (chuyển file, không đổi trường)
- Contract: đổi: tin seat, reason save-failed/seat-taken, PROTOCOL_VERSION 10; schema DB games, commands
- Test sẽ chạy: packages/rules (46), apps/server/src/save.test.ts, store.test.ts, apps/web/e2e (4 spec)
- Đo bằng: graphify (affected depth 2) cộng Grep client.sessionId
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| `handle()` bất đồng bộ làm lệch thứ tự lệnh của CN-02 → CN-09 | Hàng đợi tuần tự; e2e 4 spec sau P2.2; chạy thử client thật ở P2.3 |
| Quên `broadcastPatch()` ở một chỗ đổi state | Mọi đổi state đi qua `commit()` hoặc hàm vào/ra phòng có gọi phát; e2e bắt chỗ trang không cập nhật |
| Sót `client.sessionId` sau khi đổi sang mã ghế | Grep cuối P2.2; chạy thử vào lại rồi làm đủ loại lệnh ở P2.3 |
| CI chưa có PostgreSQL thì test DB không chạy | Service container trong P1.2; xem log CI có 4 test server PASS, không phải skipped |
| `matchMaker.createRoom` với `roomId` cũ trùng phòng đang mở | Chỉ gọi lúc bật máy chủ, trước khi có người vào |
