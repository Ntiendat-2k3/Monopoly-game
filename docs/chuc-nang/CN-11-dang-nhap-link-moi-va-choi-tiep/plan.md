# CN-11 · Đăng nhập, link mời và Chơi tiếp: Plan

> Spec: spec.md · Branch: feature/CN-11-dang-nhap-link-moi-va-choi-tiep · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Người chơi đăng nhập Supabase (Google hoặc link email), tạo phòng riêng có link mời, vào phòng của bạn bằng link, nhận lại ghế theo tài khoản và thấy nút Chơi tiếp; thiếu Supabase thì chạy chế độ thử theo `?name=`.

**Architecture:** Máy chủ xác minh token bằng `jose` (`auth.ts`) và quyết định ghế bằng hàm thuần `decideJoin` (`seats.ts`); `GameRoom.onAuth` gọi hai hàm này cho mọi phòng, giữ `accounts: Map<seat, uid>` chỉ ở máy chủ và lưu vào `SaveData` bản 2. `index.ts` thêm `GET /games/mine` qua tuỳ chọn `express` của `defineServer`. Web có `net/auth.ts` (client Supabase hoặc chế độ thử), `useGame` vào phòng bằng `create` / `joinById` kèm token, và màn đăng nhập, màn đầu, dòng lỗi, dòng link mời trong HTML.

**Tech Stack:** TypeScript, Colyseus 0.18 (`onAuth(client, options, context)`, `context.token`; SDK `client.auth.token`, `joinById`), `jose` 6.3.1, `@supabase/supabase-js` 2.121.0, React 19, Vitest 5.1, Playwright.

## Global Constraints
- `PROTOCOL_VERSION = 11`. `JoinOptions { name: string }`; `JoinError = 'auth-failed' | 'no-seat' | 'seat-taken' | 'room-full' | 'not-found'`; mã đóng: `auth-failed` 4401, `no-seat` 4404, `seat-taken` 4409, `room-full` 4410. `MyGamesResponse { games: { gameId: string; phase: 'order' | 'playing' }[] }`.
- Chữ lỗi: `not-found` "Không tìm thấy phòng"; `room-full` "Phòng đã đủ 4 người"; `no-seat` "Ván đã bắt đầu, bạn không có ghế trong phòng này"; `seat-taken` "Bạn đang chơi phòng này ở một tab khác"; `auth-failed` về màn đăng nhập, không hiện dòng lỗi.
- Token: `iss` = `<SUPABASE_URL>/auth/v1`, `aud` = `authenticated`, JWKS `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`; `uid` = `sub`.
- Chế độ thử (server thiếu `SUPABASE_URL`): `uid` = `dev:<name>` (name cắt 24 ký tự); log một lần "Đăng nhập thử theo tên: thiếu SUPABASE_URL". Có `SUPABASE_URL` thì không token là `auth-failed`, kể cả có `name` (BR-CN11-06).
- Web: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; trống thì không hiện màn đăng nhập, dùng `?name=`.
- Một tài khoản tối đa một ghế mỗi phòng; `order` còn dưới 4 ghế thì ghế mới; đang chơi chỉ ghế cũ đang mất kết nối (BR-CN11-02). Không `lock()` phòng khi vào ván.
- Link mời `/?room=<mã phòng>`; không có `?room=` thì không tự ghép vào phòng người khác (BR-CN11-03, BR-CN11-04).
- `SAVE_VERSION = 2`, `SaveData.accounts: Record<seat, uid>`; bản 1 log "Bỏ qua ván <mã>: bản lưu 1, cần 2".
- State công khai không chứa uid hay email (AC-18).
- `GET /games/mine`: `Authorization: Bearer <token>` (chế độ thử `?name=`); 200 `{ games }` ván `phase` ≠ `ended`, ván có lệnh gần nhất trước; sai token 401 `{ "error": "auth-failed" }`.
- `data-testid` mới: `login`, `home`, `continue`, `create-room`, `display-name`, `join-error`, `invite-link`, `copy-invite`, `logout`. Nút Chơi tiếp chữ "Chơi tiếp", đứng trên "Tạo phòng mới".
- Tên hiển thị mặc định: `user_metadata.full_name`, không có thì phần trước `@` của email, cắt 24; nhớ ở `localStorage['benden.displayName']`.

## Review Focus
Chế độ Demo: các mục dưới đây có AC `Không (Demo)`; kiểm khi chạy thử ở P2.2 và P4.1.
1. Tài khoản vào lại khi ghế còn trong 90 giây giữ: kết nối cũ bị huỷ giữ, `onLeave` của nó chạy sau không đánh dấu mất kết nối hay xoá ghế đã có chủ mới (spec 7.8).
2. Hai trang cùng lúc vào phòng còn đúng một ghế trống: chỉ một trang nhận ghế, trang kia `room-full` (`onAuth` chạy trong hàng đợi).
3. Người rời phòng lúc chọn người đi trước: ghế và dòng `accounts` cùng bị xoá; vào lại được ghế mới (AC-02).
4. Trang quay về từ Google hay link email: chờ phiên Supabase sẵn sàng rồi mới đọc `?room=` và vào phòng (AC-06).
5. Ván khôi phục: tài khoản đúng nhận lại ghế, tài khoản khác cùng tên nhận `no-seat` (AC-12, AC-13).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | apps/server/src/auth.test.ts |
| AC-02 | Unit | P1.2 | apps/server/src/seats.test.ts |
| AC-03 | Unit | P1.2 | apps/server/src/seats.test.ts |
| AC-04 | E2E | P3.3 | apps/web/e2e/invite.spec.ts |
| AC-05 | E2E | P3.3 | apps/web/e2e/invite.spec.ts |
| AC-06 | Tay | P4.1 | kiểm tay cuối CN |
| AC-22 | Unit | P5.1 | apps/server/src/roomCode.test.ts |
| AC-23 | E2E | P5.1 | apps/web/e2e/invite.spec.ts |
| AC-24 | E2E | P5.1 | apps/web/e2e/invite.spec.ts |

## Phase 1 · Xác minh tài khoản và luật nhận ghế

### Task P1.1: Xác minh token Supabase, chế độ thử
**Phủ:** AC-01

**Files:**
- Mới: `apps/server/src/auth.ts`
- Sửa: `apps/server/package.json` (dependency `jose` 6.3.1)
- Test: `apps/server/src/auth.test.ts`

**Interfaces:**
- Tạo ra: `class AuthError extends Error` (message `'auth-failed'`); `type Identity = { uid: string }`; `createVerifier(env: { SUPABASE_URL?: string }, jwks?: JWTVerifyGetKey): { dev: boolean; verify(token: string | undefined, name?: string): Promise<Identity> }`. `jwks` mặc định `createRemoteJWKSet(new URL('<url>/auth/v1/.well-known/jwks.json'))`; test truyền `createLocalJWKSet`. Chế độ thử: `verify(undefined, 'Kinh')` → `{ uid: 'dev:Kinh' }`, thiếu name → `AuthError`.

- [x] **Bước 1: Viết code.** `auth.ts` theo Interfaces; `jwtVerify(token, jwks, { issuer, audience: 'authenticated' })`, mọi lỗi đổi thành `AuthError`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** Thay todo AC-01: tạo cặp khoá ES256 bằng `generateKeyPair`, ký token `sub: 'u-kinh'`, `iss: 'https://thu.supabase.co/auth/v1'`, `aud: 'authenticated'`, hạn 1 giờ; `verify` trả `{ uid: 'u-kinh' }`. Các ca ném `AuthError` (message `auth-failed`): token hết hạn (`exp` đã qua), `iss` `https://khac.supabase.co/auth/v1`, ký bằng khoá khác, `undefined`. Thêm ca chế độ thử `createVerifier({})`: `verify(undefined, 'Kinh')` → `dev:Kinh`.
- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm --filter @benden/server test`. Mong đợi: PASS.
- [x] **Bước 5: Commit.** `CN-11 P1.1: xác minh token Supabase, chế độ thử theo tên`, thân `Phủ: AC-01`.

### Task P1.2: Luật nhận ghế `decideJoin`
**Phủ:** AC-02, AC-03

**Files:**
- Mới: `apps/server/src/seats.ts`
- Test: `apps/server/src/seats.test.ts`

**Interfaces:**
- Tạo ra: `type JoinDecision = { kind: 'new' } | { kind: 'seat'; seat: string } | { kind: 'reject'; reason: 'no-seat' | 'seat-taken' | 'room-full' }`; `decideJoin(input: { phase: 'order' | 'playing' | 'ended'; accounts: ReadonlyMap<string, string>; connected: ReadonlySet<string>; seatCount: number; uid: string }): JoinDecision`; `MAX_SEATS = 4`. Thứ tự xét: tài khoản đã có ghế → ghế đang kết nối thì `seat-taken`, không thì `{ seat }`; chưa có ghế → `phase` ≠ `order` thì `no-seat`, `seatCount >= 4` thì `room-full`, còn lại `new`.

- [x] **Bước 1: Viết code.** `seats.ts` theo Interfaces.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** AC-02: phòng `order` rỗng → `u-kinh` `new`; có ghế Kính → `u-muc` `new`; `u-kinh` khi ghế Kính đang kết nối → `seat-taken`; 4 ghế → tài khoản thứ năm `room-full`. AC-03: `playing`, `s1`→`u-kinh` mất kết nối, `s2`→`u-muc` đang kết nối → `u-kinh` `{ seat: 's1' }`, `u-tom` `no-seat`, `u-muc` `seat-taken`; không ca nào `new`.
- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm --filter @benden/server test`. Mong đợi: PASS.
- [x] **Bước 5: Commit.** `CN-11 P1.2: luật nhận ghế theo tài khoản`, thân `Phủ: AC-02, AC-03`.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm build`.

## Phase 2 · Phòng nhận ghế theo tài khoản

### Task P2.1: Giao thức bản 11
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: `PROTOCOL_VERSION = 11`, `JoinOptions`, `JoinError`, `JOIN_ERROR_CODES: Record<Exclude<JoinError, 'not-found'>, number>` (4401, 4404, 4409, 4410), `MyGamesResponse` (Global Constraints), `MY_GAMES_PATH = '/games/mine'`.

- [x] **Bước 1: Viết code.** Thêm các kiểu, hằng; comment tiếng Việt cho từng mã lỗi.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-11 P2.1: giao thức bản 11 (vào phòng theo tài khoản)`.

### Task P2.2: `GameRoom` nhận ghế theo tài khoản, bản lưu 2
**Phủ:** —

**Files:**
- Sửa: `apps/server/src/GameRoom.ts` (`onCreate` :180, `onAuth` :195, `lock()` :432, `onJoin` :1122, `onDrop` :1158, `onLeave` :1177, `snapshotSave`, `restoreFrom`)
- Sửa: `apps/server/src/save.ts` (`SAVE_VERSION = 2`, `SaveData.accounts`, `encodeSave`/`decodeSave` nhận và trả `accounts: Map<string, string>`)
- Sửa: `apps/server/src/save.test.ts`, `apps/server/src/store.test.ts` (dữ liệu mẫu thêm `accounts`, bản lưu 1 trong ca bỏ qua của AC-04 CN-10 đổi thành "cần 2")
- Sửa: `apps/server/src/store.ts` (đọc `SAVE_VERSION` mới, log "Bỏ qua ván <mã>: bản lưu <n>, cần 2")

**Interfaces:**
- Dùng: `createVerifier`, `AuthError` (P1.1); `decideJoin`, `MAX_SEATS` (P1.2); `JOIN_ERROR_CODES`, `JoinOptions` (P2.1).
- Tạo ra: `static verifier` trên `GameRoom` (đặt từ `index.ts`, mặc định `createVerifier(process.env)`); `private accounts = new Map<string, string>()`; `private holds = new Map<string, Deferred>()` (seat → lượt giữ của kết nối cũ); `gameOf(uid: string): { gameId: string; phase: 'order' | 'playing'; updatedAt: number } | undefined` (P2.3 dùng).

- [x] **Bước 1: Viết code.** `onAuth(client, options, context)`: chạy trong `enqueue`; `verify(context.token, options?.name)`, `AuthError` → `ServerError(4401, 'auth-failed')`; `decideJoin` với `connected` = ghế có trong `seats.values()`; `reject` → `ServerError(code, reason)`; trả `{ uid, seat? }`. Bỏ nhánh theo tên của ván khôi phục (BR-CN11-05). `onJoin`: có `seat` thì dùng ghế đó, huỷ `holds.get(seat)?.reject()`, chuyển `seats` sang phiên mới; không thì tạo ghế như cũ và `accounts.set(sessionId, uid)`. `onDrop`: lưu deferred vào `holds`. `onLeave`: chỉ đổi ghế khi `seats.get(client.sessionId)` còn trỏ tới ghế đó và không phiên nào khác giữ ghế; xoá ghế lúc `order` thì xoá cả `accounts`. Bỏ `void this.lock()`. `snapshotSave`/`restoreFrom` mang `accounts`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Chạy test máy chủ.** Lệnh: `pnpm --filter @benden/server test` (có `DATABASE_URL` thì chạy cả `store.test.ts`). Mong đợi: PASS.
- [x] **Bước 4: Chạy thử hai client chế độ thử** trên cổng riêng (`PORT=2600`): Kinh `create`, Muc `joinById` → 2 ghế; ván vào `playing`; Tom `joinById` → `no-seat`; Kinh trang thứ hai → `seat-taken`; Kinh rớt mạng rồi vào lại bằng `joinById` trong 90 giây → đúng ghế cũ, không có ghế mới. Có PostgreSQL: tắt bật máy chủ, Kinh vào lại đúng ghế, `dev:Tom` đặt tên Kinh → `no-seat`.
- [x] **Bước 5: Commit.** `CN-11 P2.2: phòng nhận ghế theo tài khoản, bản lưu 2`.

### Task P2.3: `GET /games/mine`
**Phủ:** —

**Files:**
- Sửa: `apps/server/src/index.ts`

**Interfaces:**
- Dùng: `GameRoom.verifier`, `gameOf(uid)` (P2.2), `MY_GAMES_PATH`, `MyGamesResponse` (P2.1).
- Tạo ra: đường `GET /games/mine` qua `defineServer({ express: (app) => … })`: đọc `Authorization: Bearer`, chế độ thử đọc `?name=`; duyệt các phòng `ROOM_NAME` đang chạy (`matchMaker.query` + `matchMaker.getLocalRoomById`), gộp `gameOf(uid)`, bỏ `ended`, xếp `updatedAt` giảm dần. CORS cho mọi origin (web chạy cổng khác).

- [x] **Bước 1: Viết code.** Như Interfaces; sai token trả 401 `{ "error": "auth-failed" }`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Chạy thử.** `curl "http://localhost:2600/games/mine?name=Kinh"` khi Kinh đang có ghế → `{"games":[{"gameId":"…","phase":"playing"}]}`; `?name=Tom` → `{"games":[]}`. Bật `SUPABASE_URL` giả: không header → 401.
- [x] **Bước 4: Commit.** `CN-11 P2.3: đường HTTP ván của tôi`.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm build`.

## Phase 3 · Web: đăng nhập, màn đầu, link mời

### Task P3.1: Phiên đăng nhập và vào phòng bằng token
**Phủ:** —

**Files:**
- Mới: `apps/web/src/net/auth.ts`
- Sửa: `apps/web/src/net/useGame.ts` (`connect` :43)
- Sửa: `apps/web/package.json` (dependency `@supabase/supabase-js` 2.121.0)
- Sửa: `apps/web/src/vite-env.d.ts` (khai báo hai biến `VITE_SUPABASE_*`), `.env.example`

**Interfaces:**
- Tạo ra (`auth.ts`): `AUTH_DEV: boolean` (thiếu `VITE_SUPABASE_URL`); `useSession(): { ready: boolean; user: { uid: string; defaultName: string } | null }`; `getToken(): Promise<string | undefined>`; `signInWithGoogle(): Promise<void>` và `sendEmailLink(email: string): Promise<void>` với `redirectTo` = `location.href`; `signOut(): Promise<void>`. Chế độ thử: `user` lấy từ `?name=` (`uid` `dev:<name>`), không có `?name=` thì `defaultName` "Kính".
- Tạo ra (`useGame.ts`): `GameConnection.start(target: { kind: 'create' } | { kind: 'join'; roomId: string }, name: string)`; trường `joinError: JoinError | null`; `leave()` (rời phòng, xoá token nối lại); `useGame(target | null, name)` trả thêm `joinError`, `roomId`, `leave`. Vào phòng: `client.auth.token = await getToken()`, rồi `reconnect` (token nối lại còn và cùng `roomId`) → `create` / `joinById`; lỗi lấy `code` 4401/4404/4409/4410 thành `JoinError`, lỗi không tìm thấy phòng thành `not-found`. Bỏ nhánh tự `create` khi `no-seat`/`seat-taken` của CN-10.

- [x] **Bước 1: Viết code.** Theo Interfaces.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-11 P3.1: phiên đăng nhập, vào phòng bằng token`.

### Task P3.2: Màn đăng nhập, màn đầu, dòng lỗi, link mời
**Phủ:** —

**Files:**
- Mới: `apps/web/src/Home.tsx` (màn đăng nhập và màn đầu)
- Sửa: `apps/web/src/App.tsx` (`myName` :42, chỗ gọi `useGame` :663, bảng bên cạnh bàn)

**Interfaces:**
- Dùng: `useSession`, `signInWithGoogle`, `sendEmailLink`, `signOut`, `getToken` (P3.1); `MY_GAMES_PATH`, `MyGamesResponse` (P2.1).
- Tạo ra: `App` chọn màn: chưa `ready` → "Đang tải…"; chưa đăng nhập → `<Login>` (`login`); có `?room=` → bàn với `useGame({ kind: 'join', roomId })`; không có → `<Home>` (`home`). Bấm `create-room` thì vào bàn với `{ kind: 'create' }` và `history.replaceState` thêm `?room=<roomId>` (giữ `name` ở chế độ thử). `continue` gọi `GET /games/mine` khi vào màn đầu, có ván thì hiện nút, bấm thì `?room=<gameId>`. `join-error` hiện chữ theo Global Constraints kèm `create-room`. Bảng bên cạnh bàn: `invite-link` là `location.origin + '/?room=' + roomId`, `copy-invite` chép bằng `navigator.clipboard`; `logout` gọi `leave()` rồi `signOut()` và về `/`.

- [x] **Bước 1: Viết code.** Theo Interfaces; chữ và nút trong HTML, không vẽ trong Canvas; màn đầu không nạp bàn 3D.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Commit.** `CN-11 P3.2: màn đăng nhập, màn đầu, link mời`.

### Task P3.3: e2e vào phòng bằng link mời và Chơi tiếp
**Phủ:** AC-04, AC-05

**Files:**
- Sửa: `apps/web/e2e/helpers.ts` (`openTwoPlayers`: trang A `/?name=Kinh` bấm `create-room`, trang B mở `invite-link` thêm `&name=Muc`)
- Sửa: `apps/web/e2e/two-players.spec.ts` (test "tải lại trang giữ ghế cũ" :38 tạo phòng trước khi tải lại)
- Sửa: `apps/web/playwright.config.ts` (bỏ comment về ghép chung phòng nếu không còn đúng; giữ `workers: 1`)
- Test: `apps/web/e2e/invite.spec.ts`

**Interfaces:**
- Dùng: `openTwoPlayers`, `chooseOrder` (helpers).

- [x] **Bước 1: Sửa helpers và test cũ.** Theo Files.
- [x] **Bước 2: Viết test luồng chính.** AC-04: trang A `/?name=Kinh` bấm `create-room`; `expect(a).toHaveURL(/\?room=[^&]+/)`; `invite-link` chứa `/?room=<mã>` trùng mã trong URL; trang B mở link đó `&name=Muc`; cả hai có 2 dòng `player`, A thấy "Kinh (bạn)", B thấy "Muc (bạn)". AC-05: sau `chooseOrder`, ghi lại chữ các dòng `player`; đóng context của A; trang mới `/?name=Kinh`: `continue` hiện chữ "Chơi tiếp" và đứng trên `create-room` (so `boundingBox().y`); bấm → "Kinh (bạn)", 2 dòng `player`, chữ các dòng `player` (bỏ dấu "(bạn)") như trước khi đóng.
- [x] **Bước 3: Chạy, thấy pass.** Lệnh: `pnpm --filter @benden/web e2e`. Mong đợi: 6 test PASS (4 cũ + 2 mới).
- [x] **Bước 4: Commit.** `CN-11 P3.3: e2e link mời và Chơi tiếp`, thân `Phủ: AC-04, AC-05`.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm build`.

## Phase 4 · Kiểm tay với Supabase thật, tài liệu

### Task P4.1: Kiểm tay AC-06, cập nhật `docs/code.md`
**Phủ:** AC-06

**Files:**
- Sửa: `docs/code.md` (module `auth.ts`, `seats.ts`, `Home.tsx`, `net/auth.ts`; biến môi trường; giao thức bản 11, mã lỗi vào phòng, `/games/mine`; `SaveData` bản 2; bảng Module ↔ CN; xử lý sự cố Supabase)
- Sửa: `docs/chuc-nang/CN-11-dang-nhap-link-moi-va-choi-tiep/spec.md` (cột Kết quả)

- [ ] **Bước 1: Chuẩn bị.** (hoãn: người dùng chọn đóng CN-11 ở chế độ thử ngày 22-12-2026) Người dùng tạo dự án Supabase, bật Google và Email, thêm `http://localhost:5173` vào Redirect URLs, đưa URL và publishable key vào `.env` của web và server (không commit).
- [ ] **Bước 2: Kiểm tay AC-06** theo các bước dưới bảng AC của spec; chụp ảnh hai trang.
- [x] **Bước 3: Đi tay luồng chính chế độ thử** (hai trang Edge): tạo phòng, mời, chơi, đóng tab, Chơi tiếp; ghi `Pass (<ngày>)` cho các AC đã thấy.
- [x] **Bước 4: Cập nhật `docs/code.md`.**
- [x] **Bước 5: Commit.** `CN-11 P4.1: kiểm tay đăng nhập Supabase, cập nhật code.md`, thân `Phủ: AC-06`.

## Phase 5 · Mã phòng 5 số (DY-14)

### Task P5.1: Tạo mã, nhập mã, hiện mã
**Phủ:** AC-22, AC-23, AC-24
- [x] **Bước 1:** `apps/server/src/roomCode.ts`, `store.hasGame`, `GameRoom.onCreate`; test Unit.
- [x] **Bước 2:** `JoinByCode` ở `Home.tsx` (màn đầu, màn báo lỗi vào phòng); mã ở phòng chờ.
- [x] **Bước 3:** e2e ở `invite.spec.ts`.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/server/src/GameRoom.ts (onCreate :180, onAuth :195, lock :432, onJoin :1122, onDrop :1158, onLeave :1177), apps/server/src/save.ts, apps/server/src/store.ts, apps/server/src/index.ts, packages/protocol/src/index.ts, apps/web/src/net/useGame.ts (connect :43), apps/web/src/App.tsx (myName :42, :663), apps/web/e2e/helpers.ts, apps/web/e2e/two-players.spec.ts; mới: auth.ts, seats.ts, net/auth.ts, Home.tsx
- Vùng ảnh hưởng: 10 file có sẵn, 5 module (server room, server lưu ván, protocol, web net/App, e2e)
- CN bị ảnh hưởng: CN-01, CN-02 (vào và rời phòng khi chọn thứ tự), CN-10 (khôi phục, nhận ghế); mọi e2e qua openTwoPlayers (CN-02 → CN-04)
- Vùng dùng chung: PROTOCOL_VERSION và kiểu trong packages/protocol; SaveData (SAVE_VERSION); data-testid
- Contract: đổi: tuỳ chọn và mã lỗi vào phòng, GET /games/mine, PROTOCOL_VERSION 11, SaveData bản 2; state công khai không đổi
- Test sẽ chạy: apps/server/src/auth.test.ts, seats.test.ts, save.test.ts, store.test.ts; apps/web/e2e (auction, rent, two-players, invite); packages/rules (hồi quy)
- Đo bằng: graphify cộng Grep
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Trả ghế đang giữ làm `onLeave` cũ xoá nhầm ghế | So phiên trong `seats` trước khi đổi ghế; chạy thử ở P2.2 bước 4; e2e AC-05 |
| Bỏ `lock()` làm người lạ vào ván đang chơi | `decideJoin` trả `no-seat` (AC-03); chạy thử Tom ở P2.2 |
| `express` của `defineServer` hay CORS khác mong đợi trên Colyseus 0.18 | Kiểm bằng `curl` ở P2.3 trước khi web dùng |
| Đổi `openTwoPlayers` làm hỏng e2e cũ | Sửa cùng task P3.3, chạy cả bộ e2e |
| Chưa có dự án Supabase lúc kiểm tay | AC-06 đứng cuối, mọi phần khác chạy chế độ thử |
