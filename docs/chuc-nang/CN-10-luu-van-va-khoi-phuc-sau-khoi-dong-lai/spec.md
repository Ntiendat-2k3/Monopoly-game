# CN-10 · Lưu ván và khôi phục sau khởi động lại: Spec

> Wiki: ../../wiki.md › CN-10 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (thêm PostgreSQL, bảng `games` và `commands`, tin `seat` mới ở giao thức bản 10, đổi cách phát state của phòng; chạm server, protocol, web, CI)

## 1. Mục tiêu và phạm vi
Xong chức năng này, mỗi lệnh làm đổi ván được ghi vào PostgreSQL trước khi người chơi thấy kết quả. Máy chủ tắt rồi bật lại thì ván đang chơi hiện lại đúng như trước: tiền, chủ lô, cấp nhà, lượt, bộ thẻ, nợ, đấu giá và đề nghị giao dịch đang chờ. Người chơi mở lại link cũ (`?name=…`) là về đúng ghế của mình.
- **Nguồn:** YC-22; BR-01, BR-02, BR-06, BR-07
- **Phụ thuộc:** CN-08 (ván kết thúc, nợ); dùng lại state của CN-02 → CN-09
- **Không làm:**
  - Đăng nhập, gắn ghế với tài khoản, link mời: CN-11. Lấy lại ghế theo tên chỉ là cách tạm (mục 7).
  - Giữ ghế 90 giây rồi tạm dừng, chuyển thiết bị, Lưu và tạm dừng: CN-12. CN-10 khôi phục ghế ở trạng thái mất kết nối và chờ người đó vào lại, không đếm giờ.
  - Xem lại cả ván, nhật ký lệnh đầy đủ: CN-15.
  - Nhiều tiến trình máy chủ, Redis: thiết kế mục 3 nói chưa cần.
  - Đưa PostgreSQL lên mạng: theo Q-17 (CN-21). CN-10 chỉ đọc `DATABASE_URL`.
  - Ván chưa xong bước chọn người đi trước: không lưu (mục 4).

## 2. Luồng chính
1. Kính và Mực chọn xong thứ tự: máy chủ tạo dòng ván trong bảng `games` (mã ván = `roomId`).
2. Mỗi lệnh (và mỗi lần hẹn giờ đấu giá, giao dịch chạy) xử lý xong thì máy chủ ghi ảnh chụp ván mới và kết quả lệnh trong một giao dịch PostgreSQL. Ghi xong mới gửi `commandResult` và đẩy thay đổi state cho mọi người.
3. Máy chủ tắt (sập, deploy). Trang của Kính, Mực báo mất kết nối, nối lại thất bại.
4. Máy chủ bật lại: đọc mọi ván chưa kết thúc trong `games`, tạo lại mỗi ván một phòng với đúng mã ván cũ, mọi ghế ở trạng thái mất kết nối. Đấu giá đang chạy được thêm đủ 20 giây, đề nghị giao dịch đang chờ được thêm đủ 30 giây.
5. Kính mở lại `?name=Kinh`: trang vào phòng đã khôi phục, máy chủ gắn vào ghế tên Kinh và gửi tin `seat` để trang biết ghế mình. Mực vào lại như vậy. Ván chơi tiếp từ đúng bước dở.

```mermaid
sequenceDiagram
  participant W as Trình duyệt
  participant R as GameRoom
  participant DB as PostgreSQL
  W->>R: lệnh (commandId, stateVersion)
  R->>R: chạy luật, đổi state
  R->>DB: BEGIN; UPSERT games; INSERT commands; COMMIT
  alt ghi xong
    R-->>W: commandResult + patch state
  else ghi lỗi
    R->>R: trả state về ảnh chụp đã lưu gần nhất
    R-->>W: commandResult { ok: false, reason: 'save-failed' }
  end
```

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-10/AC-yy`. Test Unit của AC-02 → AC-04 cần PostgreSQL thật (`DATABASE_URL`); CI bật PostgreSQL bằng service container, máy không có `DATABASE_URL` thì các test đó bỏ qua.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Ván đang chơi: Kính 1.250 CR ở ô 08; ô 08 của Kính cấp 2; hội chợ ở ô 08; hai bộ thẻ đã xáo; Kính giữ một Thẻ thông hành; đề nghị giao dịch đang chờ; Kính nợ Mực 60 CR; vòng 21 | `encodeSave` rồi `decodeSave` | Ván giải mã bằng đúng ván ban đầu ở mọi trường, gồm phần chỉ máy chủ giữ | YC-22 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Bảng trống | Lưu lệnh `c1` của ván `g1` ở `stateVersion` 12, rồi `c2` ở 13 | `games` có một dòng `g1`, `state_version` = 13, ảnh chụp là bản của `c2`; `commands` có hai dòng `(g1, c1)`, `(g1, c2)` | YC-22 | Unit | Pass (22-12-2026) |
| AC-03 | Chính | Đã lưu `(g1, c1)` với kết quả `{ ok: true }` ở `stateVersion` 12 | Lưu lại `(g1, c1)` với ảnh chụp khác | Không ghi gì; trả kết quả cũ `{ ok: true }`; `games.state_version` vẫn 12 | YC-22, BR-02 | Unit | Pass (22-12-2026) |
| AC-04 | Chính | `games` có `g1` đang chơi, `g2` đã kết thúc (`phase` = `ended`), `g3` lưu bằng `save_version` cũ | Máy chủ bật lại, gọi `loadUnfinished()` | Trả đúng `g1`; `g2` không khôi phục; `g3` bỏ qua, log "Bỏ qua ván g3: bản lưu 0, cần 1" | YC-22 | Unit | Pass (22-12-2026) |
| AC-05 | Chính | Hai trình duyệt, PostgreSQL bằng Docker, ván đang chơi vài vòng (có nhà, thẻ, hội chợ) | Tắt máy chủ, bật lại, mở lại `?name=Kinh` và `?name=Muc` | Hai trang thấy đúng CR, chủ lô, cấp nhà, lượt, `stateVersion` như trước khi tắt; người tới lượt tung tiếp được | YC-22 | Chờ (Tay) | |
| AC-06 | Trạng thái | PostgreSQL ngừng giữa ván | Kính gửi `roll` | `reason` = `save-failed`; state về đúng ảnh chụp đã lưu gần nhất; không ai thấy xúc xắc của lần tung đó | YC-22 | Không (Demo) | Pass (22-12-2026) |
| AC-07 | Trạng thái | Lệnh `c1` đã lưu, máy chủ bật lại | Trang gửi lại `c1` | Trả kết quả cũ kèm `duplicate: true`; CR không đổi | BR-02 | Không (Demo) | Pass (22-12-2026) |
| AC-08 | Trạng thái | Tắt máy chủ khi đấu giá ô 06 đang chạy, Mực đã bỏ giá kín 120 | Bật lại | Đấu giá còn đủ 20 giây kể từ lúc khôi phục; giá 120 của Mực vẫn tính, không lộ ra state công khai | YC-22, BR-07 | Không (bỏ, DY-17) | |
| AC-09 | Trạng thái | Tắt máy chủ khi đề nghị giao dịch đang chờ | Bật lại | Đề nghị còn đủ 30 giây kể từ lúc khôi phục; người được đề nghị đồng ý được | YC-22 | Unit | Pass (23-12-2026) |
| AC-10 | Trạng thái | Đề nghị giao dịch hết giờ | Hẹn giờ chạy | Kết quả chốt cũng được lưu như một lệnh trước khi phát | YC-22 | Unit | Pass (24-12-2026) |
| AC-11 | Quyền | Ván `g1` đã khôi phục, ghế Kinh và Muc đang mất kết nối | Trang `?name=Tom` vào | Bị từ chối `no-seat`; trang tự tạo phòng mới, không chiếm ghế nào của `g1` | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-12 | Quyền | Ván `g1` đã khôi phục, Kinh đã vào lại | Trang thứ hai `?name=Kinh` vào | Trang thứ hai nhận ghế, trang cũ mất quyền điều khiển (CN-12) | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-13 | Trạng thái | Kinh vào lại ghế đã khôi phục | Trang nhận tin `seat` | Trang dùng mã ghế cũ làm "mình": bảng người chơi đánh dấu đúng Kinh, nút tung bật khi tới lượt Kinh | YC-22 | Không (Demo) | Pass (22-12-2026) |
| AC-14 | Trạng thái | Ván đã khôi phục, mới Kinh vào lại | Tới lượt Mực | Lượt chờ Mực vào lại; không ai bị phá sản, không tự bỏ lượt | BR-06 | Không (Demo) | Pass (22-12-2026) |
| AC-15 | Trạng thái | Không đặt `DATABASE_URL` | Bật máy chủ, chơi một ván | Chạy như trước CN-10, không lưu; log "Không lưu ván: thiếu DATABASE_URL"; e2e vẫn qua | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-16 | Trạng thái | Phòng đang chọn người đi trước | Máy chủ tắt rồi bật | Phòng đó không khôi phục; người chơi vào phòng mới | [Suy luận] | Unit | Pass (23-12-2026) |
| AC-17 | Trạng thái | Ván kết thúc (`winner` có giá trị) | Lưu lệnh cuối | `games.phase` = `ended`; lần bật sau không khôi phục ván này | YC-22, YC-01 | Unit | Pass (23-12-2026) |
| AC-18 | Ngoại lệ | Đã khôi phục | Đọc state công khai trên trình duyệt | Không có thứ tự bộ thẻ, giá kín, `afterDebt`; bản lưu không bao giờ gửi cho trình duyệt | BR-07 | Không (Demo) | Pass (22-12-2026) |

**Kiểm tay** (chỉ AC có "Kiểm bằng" là `Tay`):
- AC-05: 2 người, Edge; `docker compose up -d db`, đặt `DATABASE_URL`; các bước 1. `pnpm dev:server`, `pnpm dev:web`, mở `?name=Kinh` và `?name=Muc`, chơi tới khi có lô, nhà, thế chấp, thẻ. 2. Chụp hai trang. 3. Dừng máy chủ (Ctrl+C), bật lại. 4. Tải lại hai trang. 5. So với ảnh trước khi tắt; người tới lượt tung một lần. Bằng chứng: hai cặp ảnh trước/sau và `stateVersion` trên trang.

## 4. Quy tắc riêng
- **BR-CN10-01**: Mỗi lệnh làm đổi ván ghi ảnh chụp ván và kết quả lệnh trong cùng một giao dịch; ghi xong mới gửi kết quả và thay đổi state. Lệnh bị từ chối (`ok: false`) không đổi ván nên chỉ trả kết quả, không ghi. (nguồn: YC-22)
- **BR-CN10-02**: Khoá duy nhất `(game_id, command_id)`; lưu trùng thì trả kết quả cũ, không ghi đè ảnh chụp. (nguồn: YC-22, BR-02)
- **BR-CN10-03**: Ghi lỗi thì ván quay về ảnh chụp đã lưu gần nhất và trả `save-failed`; người chơi gửi lại lệnh mới. (nguồn: [Suy luận] từ YC-22 "Chỉ phát kết quả sau khi ghi thành công")
- **BR-CN10-04**: Ván được lưu từ lúc chọn xong người đi trước tới khi kết thúc. Chỉ ván chưa kết thúc mới được khôi phục. (nguồn: [Suy luận])
- **BR-CN10-05**: Khôi phục thì đấu giá đang chạy được đủ 20 giây, đề nghị giao dịch đang chờ được đủ 30 giây, tính từ lúc khôi phục; giá kín đã bỏ vẫn giữ. (nguồn: quyết định của người dùng, mục 7)
- **BR-CN10-06**: Sau khôi phục, một trang lấy ghế bằng tên đúng của ghế đang mất kết nối. Tên không có ghế: `no-seat`; ghế đang có người: `seat-taken`. Cách tạm tới CN-11. (nguồn: quyết định của người dùng, mục 7)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN10-L1**: `SAVE_VERSION` = 9; bản 8 trở về trước không dựng lại (bàn 24 ô, CN-26/AC-24). Bản lưu bỏ `bids`, `mortgaged`, `bank`, `auction`; thêm `festival` và hai bộ thẻ. (nguồn: YC-67)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Toàn trang sau khôi phục | Người vào lại ghế | Như trước khi máy chủ tắt; "mình" theo tin `seat` | Chơi tiếp | AC-05, AC-13 |
| Dòng kết quả lệnh | Người gửi | `save-failed`: "Máy chủ chưa lưu được, thử lại" | Gửi lại | AC-06 |
| Bảng người chơi | Mọi người | Ghế chưa vào lại hiện như mất kết nối (đã có từ CN-01) | — | AC-14 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-22 | PostgreSQL ở đâu khi phát triển | Docker cục bộ (`docker-compose.yml`, `postgres:17`), CI dùng service container; máy chủ đọc `DATABASE_URL` (người dùng chốt, mục 7) |
| YC-22 | Lưu gì, lưu thế nào | Ảnh chụp cả ván mỗi lệnh, ghi đè một dòng mỗi ván; bảng lệnh giữ kết quả (người dùng chốt, mục 7) |
| YC-22 | Đồng hồ sau khôi phục | Đếm lại đủ giờ (người dùng chốt, mục 7) |
| YC-22 | Lấy lại ghế khi chưa có đăng nhập | Theo tên, tạm tới CN-11 (người dùng chốt, mục 7) |
| Wiki mục 6 "Lưu tới khi ván kết thúc [Giả định]" | Xoá bản lưu khi nào | Không xoá trong CN-10; ván kết thúc giữ `phase` = `ended`, không khôi phục (quyết định của Claude) |
| BR-CN10-03 | Ghi lỗi thì sao | Quay về ảnh chụp đã lưu, `reason` = `save-failed` (quyết định của Claude) |
| AC-15 | Không có PostgreSQL | Chạy như trước, không lưu, log cảnh báo; e2e và `pnpm dev` không cần Docker (quyết định của Claude) |
| AC-11, AC-12 | Tên `reason` khi không lấy được ghế | `no-seat` (đã dùng từ CN-02), `seat-taken` (quyết định của Claude) |
| Mục 7.4 | Mã ván sau khôi phục | Phòng khôi phục đặt `roomId` = mã ván cũ, nên `gameId` trang gửi vẫn khớp (quyết định của Claude) |
| Mục 7.4 | Mã ghế | Mã ghế giữ nguyên mã phiên lúc vào ván; phòng nhớ phiên mới ↔ ghế (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Đã chốt với người dùng ngày 22-12-2026:

| Quyết định | Chọn | Không chọn, vì sao |
| --- | --- | --- |
| PostgreSQL khi phát triển, CI | **Docker cục bộ** (`postgres:17` qua `docker compose`), CI dùng service container; lên mạng chỉ đổi `DATABASE_URL` (Supabase hay Railway theo Q-17) | Supabase ngay: cần tài khoản, mạng và secret cho CI, trong khi Q-10, Q-17 chưa chốt. PGlite nhúng: khác máy chủ Postgres thật khi lên mạng |
| Cách lưu | **Ảnh chụp cả ván mỗi lệnh** (JSON, ghi đè một dòng mỗi ván) cộng bảng lệnh có kết quả | Nhật ký lệnh phát lại: mọi luật phải tất định tuyệt đối, sửa luật là hỏng ván cũ; xem lại cả ván để CN-15 |
| Đồng hồ sau khôi phục | **Đếm lại đủ giờ**: đấu giá 20 giây, giao dịch 30 giây, giữ giá kín | Đếm tiếp phần còn lại: máy chủ tắt lâu là chốt ngay khi bật, người chơi mất quyền bỏ giá vì lỗi máy chủ. Huỷ: mất giá kín đã bỏ |
| Lấy lại ghế trước CN-11 | **Theo tên** trong link (`?name=`), chỉ vào ghế đang mất kết nối | Mã ghế bí mật trong máy: đổi máy hay xoá dữ liệu là mất ghế, CN-11 vẫn phải làm lại |

### 7.1 Gói, tầng, chiều phụ thuộc
- `apps/server/src/save.ts` (mới): `encodeSave`, `decodeSave`, `SAVE_VERSION`: hàm thuần, không đụng PostgreSQL. Dùng `@benden/protocol` (`GameSnapshot`) và kiểu state của `GameRoom`.
- `apps/server/src/store.ts` (mới): `GameStore` gồm `saveCommand`, `loadUnfinished`, `ensureSchema`; `PgStore` (dùng `pg`) và `MemoryStore` (không `DATABASE_URL`: ghi luôn thành công, không đọc lại gì).
- `apps/server/src/GameRoom.ts`: gọi store sau mỗi lệnh, phát state bằng tay, khôi phục từ bản lưu, gắn ghế theo tên.
- `apps/server/src/index.ts`: tạo store, `ensureSchema`, rồi tạo lại phòng cho mỗi ván chưa kết thúc (`matchMaker.createRoom(ROOM_NAME, { restore })`) trước khi `listen`.
- `packages/protocol`: tin `SEAT`, `reason` mới. `apps/web/src/net/useGame.ts`: nhận `seat`, vào phòng mới khi bị từ chối.
- Chiều phụ thuộc không đổi: rules ← protocol ← server/web; `pg` chỉ ở server.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` = 10.

| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| Tin `seat` (máy chủ → một trang, `SEAT = 'seat'`) | `{ seat: string }`: mã ghế của trang này | — | AC-13 |
| Mọi lệnh đang có | như cũ | thêm `save-failed` | AC-06 |
| Vào phòng (`joinOrCreate` với `{ name }`) | `{ name }` | phòng khôi phục từ chối bằng lỗi `no-seat` / `seat-taken` | AC-11, AC-12 |

Trang gọi `joinOrCreate`; bị phòng khôi phục từ chối thì gọi `create`.

### 7.3 Luật (`packages/rules`)
Không đổi luật. Lưu và khôi phục không phải luật chơi nên ở `apps/server/src/save.ts`, vẫn là hàm thuần để test Unit (AC-01).

### 7.4 State và lưu trữ
**State công khai:** không thêm trường. Mã ghế là khoá của `players` như cũ.

**Bản lưu** (`SaveData`, chỉ máy chủ, BR-07):
```ts
type SaveData = {
  saveVersion: 1
  gameId: string
  state: GameSnapshot                 // toàn bộ state công khai
  seatOrder: string[]                 // thứ tự ghế; jsonb không giữ thứ tự khoá
  deck: Deck                          // thứ tự bộ thẻ còn lại
  bids: Record<string, number>        // giá kín vòng đấu giá đang chạy
  afterDebt: AfterDebt | null
  rollAgainAfterDecision: boolean
}
```
`decodeSave` dựng lại `GameState` (schema Colyseus) từ `GameSnapshot`; ghế đặt `connected = false`.

**Bảng PostgreSQL** (`apps/server/src/schema.sql`, chạy `CREATE TABLE IF NOT EXISTS` lúc bật máy chủ, chưa dùng công cụ migration):
```sql
create table if not exists games (
  id text primary key,
  save_version int not null,
  state_version int not null,
  phase text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists commands (
  game_id text not null references games(id),
  command_id text not null,
  state_version int not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (game_id, command_id)
);
```
`saveCommand(gameId, commandId, result, save)`: `BEGIN` → `INSERT INTO commands … ON CONFLICT DO NOTHING RETURNING` → trùng thì `ROLLBACK`, trả kết quả cũ → không thì `INSERT INTO games … ON CONFLICT (id) DO UPDATE` → `COMMIT`. Hẹn giờ dùng mã lệnh `timer:<auction|trade>:<id>`.

**Phòng:**
- Hàng đợi tuần tự: mỗi lệnh, mỗi hẹn giờ chạy trong `this.queue = this.queue.then(…)` để không có hai lần ghi chồng nhau.
- Tắt phát tự động (`setPatchRate(null)`), gọi `broadcastPatch()` sau khi ghi xong; vào phòng vẫn nhận đủ state.
- Giữ `lastSaved` (bản lưu đã ghi gần nhất). Ghi lỗi: `decodeSave(lastSaved)` đè lên state, trả `save-failed`.
- Khôi phục: `onCreate({ restore })` đặt `roomId` = mã ván, nạp bản lưu, nạp tối đa 500 kết quả lệnh gần nhất vào `handled`, hẹn lại giờ đấu giá, giao dịch theo BR-CN10-05, mở khoá phòng để người cũ vào được.
- `seats: Map<sessionId, seatId>`; `seatOf(client)` thay mọi chỗ dùng `client.sessionId` làm khoá ghế.

### 7.5 Quyền và chống trùng
- `onAuth` của phòng khôi phục: tên phải trùng một ghế đang `connected = false`, không thì lỗi `no-seat` / `seat-taken`. Ván mới vẫn như cũ.
- Chống trùng hai lớp: `handled` trong bộ nhớ như cũ; khoá `(game_id, command_id)` trong PostgreSQL cho lệnh gửi lại sau khởi động lại.
- Lệnh `ok: false` không ghi (BR-CN10-01) nên không tốn một lần ghi khi lệnh bị từ chối.

### 7.6 Giao diện và 3D
- `useGame.ts`: nghe `SEAT`, trả `sessionId` = mã ghế nhận được (mặc định `room.sessionId`) nên `App.tsx` không đổi. `reconnect` thất bại hoặc `joinOrCreate` bị từ chối thì `create`.
- `App.tsx`: chữ cho `save-failed` ở dòng kết quả lệnh nếu có bảng chữ `reason`. Không đổi Canvas.

### 7.7 Thư viện mới
- `pg` 8.23.1 và `@types/pg` 8.23.1 (server): driver PostgreSQL phổ biến nhất cho Node, có giao dịch và pool, không cần ORM cho hai bảng.
- `vitest` 5.1.2 (devDependency server, cùng bản với `packages/rules`): test `save.ts`, `store.ts`; thêm script `test` cho server.
- Docker image `postgres:17` (`docker-compose.yml` ở gốc, cổng 5432, mật khẩu chỉ cho máy phát triển; `.env.example` ghi `DATABASE_URL`, `.env` không commit).

### 7.8 Chỗ dễ sai
- **Phát trước khi ghi:** Colyseus tự đẩy patch theo chu kỳ, nên phải tắt và tự gọi `broadcastPatch()`. Quên ở một chỗ (hẹn giờ, `onJoin`) là trình duyệt thấy kết quả chưa lưu.
- **Ghi chồng:** hai lệnh tới cùng lúc mà ghi song song thì bản cũ có thể đè bản mới. Hàng đợi tuần tự tránh việc này.
- **Hoàn tác khi ghi lỗi:** đè state bằng bản lưu phải đè cả phần chỉ máy chủ (`deck`, `bids`, `afterDebt`), không chỉ schema.
- **Mã ghế ≠ mã phiên** sau khôi phục: còn sót một chỗ `client.sessionId` là lệnh của người vào lại bị coi là người lạ (`no-seat`, `not-your-turn`).
- **Hẹn giờ:** `clock` của phòng mới không biết hẹn giờ cũ; phải hẹn lại sau khi nạp.
- **Lộ dữ liệu kín:** `SaveData` không bao giờ đi qua `client.send`; chỉ `state` (schema) được đồng bộ (AC-18).
- **Ván treo khi một người không vào lại:** CN-10 chấp nhận chờ mãi; CN-12 thêm giữ ghế 90 giây và tạm dừng.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại: `handle()` và `handled` (`apps/server/src/GameRoom.ts:372`, `:321`), hẹn giờ đấu giá (`:916`), hẹn giờ giao dịch (`:1045`), `onJoin`/`onDrop`/`onLeave` (`:1141`, `:1163`, `:1174`), `connect()` của `useGame.ts:38`.

```
Phạm vi ảnh hưởng
- Điểm sửa: apps/server/src/GameRoom.ts (handle, onCreate, onJoin, onAuth, hẹn giờ, 36 chỗ client.sessionId), apps/server/src/index.ts, packages/protocol/src/index.ts (SEAT, PROTOCOL_VERSION), apps/web/src/net/useGame.ts (connect, sessionId)
- Vùng ảnh hưởng: 6 file, 4 module (server GameRoom, server index, protocol, web net + App.tsx qua useGame) cộng 2 file mới (save.ts, store.ts) và CI
- CN bị ảnh hưởng: CN-01 → CN-09 (mọi lệnh đi qua handle)
- Vùng dùng chung: Command/CommandResult/PROTOCOL_VERSION (protocol); state schema GameState (server)
- Contract: đổi: thêm tin `seat`, `reason` `save-failed`, `no-seat`/`seat-taken` khi vào phòng; PROTOCOL_VERSION 9 → 10; thêm schema DB `games`, `commands`
- Test sẽ chạy: packages/rules (46 test), apps/web/e2e (4 spec), test mới apps/server/src/save.test.ts, store.test.ts
- Đo bằng: graphify (affected depth 2) cộng Grep `client.sessionId`
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| `handle()` thành bất đồng bộ qua hàng đợi, ghi rồi mới trả | `GameRoom.ts:372`, mọi lệnh CN-02 → CN-09 | Cao | Chạy lại e2e 4 spec và smoke 3 client của CN-09 với `MemoryStore` và với PostgreSQL |
| Tắt patch tự động, phát bằng tay | `GameRoom.ts` (mọi chỗ đổi state ngoài lệnh: `onJoin`, `onLeave`, hẹn giờ) | Vừa | Một hàm `commit()` duy nhất gọi `broadcastPatch()`; e2e bắt chỗ quên |
| Mã ghế tách khỏi mã phiên | 36 chỗ `client.sessionId` trong `GameRoom.ts` | Vừa | Thay hết bằng `seatOf(client)`; Grep lại cuối task |
| Tin `seat`, `PROTOCOL_VERSION` 10 | `packages/protocol/src/index.ts:2`, `useGame.ts` | Thấp | Typecheck cả repo |
| Thêm PostgreSQL vào CI | `.github/workflows/kiem-tra.yml` | Vừa | Service container `postgres:17` có healthcheck; test DB bỏ qua khi thiếu `DATABASE_URL` |

## 9. Lịch sử thay đổi
- 22-12-2026: Tạo spec. Người dùng chốt 4 quyết định ở mục 7 (Docker cục bộ, ảnh chụp mỗi lệnh, đếm lại đủ giờ, lấy ghế theo tên).
- 22-12-2026: Pass AC-01 → 08, 11 → 15, 18 (test Unit, chạy thử 2 client với PostgreSQL Docker: tắt bật máy chủ, tắt PostgreSQL giữa ván; kiểm tay AC-05 trên hai trang Edge). Chưa thấy khi chạy: AC-09 (khôi phục khi có đề nghị giao dịch chờ), AC-10 (hẹn giờ chốt rồi lưu), AC-16 (phòng đang chọn thứ tự không khôi phục), AC-17 (ván kết thúc không khôi phục; phần đọc có AC-04). Bản lưu thêm `seatOrder` vì PostgreSQL `jsonb` không giữ thứ tự khoá.
- 22-12-2026: CN-11 thay BR-CN10-06: ván khôi phục nhận ghế theo tài khoản Supabase (BR-CN11-05), `SaveData` lên bản 2. AC-11, AC-12 của CN-10 còn đúng ở chế độ thử (tài khoản `dev:<tên>`).
- 22-12-2026: CN-12 cho chuyển thiết bị: AC-12 sửa Then; bỏ `seat-taken`.
- 23-12-2026: Kiểm nốt case còn trống. AC-09, AC-10, AC-16, AC-17 bằng Unit (`apps/server/src/GameRoom.test.ts`).
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-05, AC-10; bỏ AC-08. Thêm mục 4.1.
