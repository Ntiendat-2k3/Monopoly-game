# CN-20 · Phòng chờ: tạo phòng, ghế, bắt đầu ván: Spec

> Wiki: ../../wiki.md › CN-20 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức, state công khai, `SaveData`; chạm rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, người chơi vào phòng thì tới phòng chờ: thấy ai đang ngồi ghế nào, chọn một trong bốn nhân vật, bấm Sẵn sàng. Mọi người sẵn sàng thì ván tự bắt đầu, người thứ ba không còn bị loại vì hai người đầu tung nhanh. Ván xong thì cả nhóm quay về phòng chờ của chính phòng đó để chơi tiếp.
- **Nguồn:** YC-39; YC-02; BR-01, BR-11; Q-16 (trả lời: B)
- **Phụ thuộc:** CN-11 (tạo phòng, link mời, ghế theo tài khoản); dùng lại CN-02 (tung chọn người đi trước), CN-08 (ván kết thúc), CN-10 (lưu ván)
- **Không làm:**
  - Tranh chân dung, biểu cảm, huy hiệu trên mép ô: CN-14.
  - Chủ phòng, mời ra khỏi phòng, khoá phòng: ngoài phạm vi.
  - Giữ phòng chờ qua lần máy chủ khởi động lại: như CN-10, chỉ ván đang chơi mới lưu.
  - Xem lại kết quả ván cũ sau khi chơi ván mới.
  - Bot (CN-13).

## 2. Luồng chính
```mermaid
stateDiagram-v2
  [*] --> lobby: tạo phòng
  lobby --> order: từ 2 ghế, mọi ghế sẵn sàng
  order --> lobby: chỉ còn 1 ghế
  order --> playing: chốt người đi trước (CN-02)
  playing --> ended: còn một người (CN-08)
  ended --> lobby: Chơi ván mới
```
1. Kính tạo phòng, vào phòng chờ, được gán nhân vật trống đầu tiên.
2. Mực vào bằng link mời, thấy ghế của Kính; đổi sang nhân vật khác còn trống.
3. Cả hai bấm Sẵn sàng: ván sang bước tung chọn người đi trước như CN-02.
4. Ván kết thúc, một người bấm "Chơi ván mới": cả nhóm về phòng chờ, giữ ghế và nhân vật.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-20/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Danh sách ghế theo thứ tự vào phòng (ghế đầu là chủ phòng) với `ready`, `connected` | `canStart(seats)` | 2 hoặc 4 ghế, mọi ghế trừ chủ phòng sẵn sàng: `true`, chủ phòng không cần sẵn sàng. Một ghế; có ghế khác chưa sẵn sàng; có ghế mất kết nối (kể cả chủ phòng): `false` | YC-39, YC-02, Q-16 , YC-90 | Unit | Pass (22-12-2026) |
| AC-02 | Chính | Kinh giữ `kinh`, Muc giữ `muc`, chưa ai sẵn sàng | `firstFree(taken)`; `checkPick` của Muc với từng nhân vật | Nhân vật trống đầu tiên là `song`. Chọn `song`: ok. Chọn `kinh`: `character-taken`. Chọn `abc`: `bad-character`. Muc đã sẵn sàng rồi mới chọn `song`: `already-ready`. Nhân vật giữ chắc khi đã tự chọn hoặc sẵn sàng, mới gán sẵn thì không | YC-39, YC-94, BR-11 | Unit | Pass (22-12-2026) |
| AC-03 | Chính | Kinh tạo phòng, Muc vào bằng link mời | Muc chọn Sóng, bấm Sẵn sàng; rồi Kinh bấm Vào game | Cả hai trang thấy `phase` "Phòng chờ", 2 người, 2 dòng "Ghế trống", dòng của Muc có "Sóng", dòng của Kinh có "chủ phòng". Trang Kinh có nút "Vào game", mờ tới khi Muc sẵn sàng, không có nút Sẵn sàng; trang Muc ngược lại. Muc sẵn sàng rồi vẫn "Phòng chờ", trang Muc ghi "Chờ Kinh vào game"; Kinh bấm Vào game thì cả hai trang thấy "Đang chọn người đi trước" | YC-39, YC-02 , YC-90 | E2E | Pass (22-12-2026) |
| AC-04 | Chính | Phòng có ghế của Kinh, Muc | Tài khoản Tom vào khi phòng ở `lobby`, `order`, `playing`, `ended` | `lobby`: ghế mới. Ba giai đoạn còn lại: `no-seat` | YC-39, Q-16 | Unit | Pass (22-12-2026) |
| AC-05 | Chính | Ván `ended`, Kinh thắng: có chủ ô, nhà, hội chợ, lần tung, `winner` | `resetToLobby(state)` | `phase` `lobby`; mỗi ghế 2.500 CR, ô 00, không thẻ, chưa phá sản, chưa sẵn sàng, giữ tên và nhân vật; không còn chủ ô, nhà, hội chợ, `winner`, dòng gần nhất nào; `stateVersion` tăng, không về 0 | YC-39, YC-96 | Unit | Pass (24-12-2026) |
| AC-06 | Ngoại lệ | Phòng chờ có một người | Nhìn nút Vào game | Nút mờ; trang ghi "Chờ thêm người (cần ít nhất 2)" | YC-02 , YC-90 | Không (Demo) | Pass (22-12-2026) |
| AC-07 | Ngoại lệ | Muc đã sẵn sàng | Muc bấm "Bỏ sẵn sàng" | Ghế về "Chưa sẵn sàng", chọn lại nhân vật được | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-08 | Ngoại lệ | Hai người chọn cùng một nhân vật cùng lúc | Lệnh tới sau được xử lý | `character-taken`; trang ghi "Nhân vật này đã có người chọn" | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-09 | Quyền | Ván đang `order` hay `playing` | Gửi `pickCharacter`, `setReady`; hoặc `newGame` khi chưa `ended` | `wrong-phase`, ván không đổi | BR-01 | Không (Demo) | Pass (22-12-2026) |
| AC-10 | Trạng thái | Phòng chờ 3 người: chủ phòng, Mực đã sẵn sàng, Sóng chưa | Sóng rời phòng | Ghế và nhân vật của Sóng trống lại; ván chưa bắt đầu, nút Vào game của chủ phòng sáng lên | [Suy luận] , YC-90 | Không (Demo) | Pass (22-12-2026) |
| AC-11 | Trạng thái | Phòng chờ, Muc đã sẵn sàng | Muc mất mạng | Ghế Muc "Mất kết nối" và thành chưa sẵn sàng; ván không bắt đầu; Muc nối lại trong 90 giây thì giữ ghế và nhân vật, quá 90 giây thì ghế trống | YC-39 | Không (Demo) | Pass (22-12-2026) |
| AC-12 | Trạng thái | Hai người đang tung chọn người đi trước | Một người rời hẳn | Phòng về `lobby`, người còn lại chưa sẵn sàng; người mới vào được | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-13 | Trạng thái | Ván `ended`, một người đã đóng tab hẳn | Người còn lại bấm "Chơi ván mới" | Ghế của người đã rời bị bỏ; link mời cũ vào được phòng chờ | YC-39 | Không (Demo) | Pass (22-12-2026) |
| AC-14 | Trạng thái | Ván mới bắt đầu trong cùng phòng, máy chủ khởi động lại | Người chơi mở lại link | Khôi phục đúng ván mới, không phải ván cũ | YC-22 | Không (Demo) | Pass (22-12-2026) |
| AC-15 | Trạng thái | Kinh chọn Lụa, Muc chọn Kính, ván đang chơi | Nhìn bàn và bảng người chơi | Quân, vạch chủ lô và huy hiệu theo nhân vật: Lụa tam giác trắng, Kính thoi xanh; không theo thứ tự ghế | YC-39 | Không (Demo) | Pass (22-12-2026) |
| AC-16 | Quyền | Phòng chờ có Kính (chủ phòng), Mực | Mực gửi `startGame`; Kính gửi `setReady`; Kính gửi `startGame` khi Mực chưa sẵn sàng, rồi khi Mực đã sẵn sàng | `not-host`; `is-host`; `not-ready`; rồi ok và `phase` `order` | YC-90, BR-01 | Unit | |
| AC-17 | Trạng thái | Phòng chờ có Kính (chủ phòng), Mực đã sẵn sàng, Sóng đã sẵn sàng | Kính rời phòng | Mực thành chủ phòng, không còn "sẵn sàng" nên đổi nhân vật được; ván chưa bắt đầu; Mực bấm Vào game được | YC-90, [Suy luận] | Unit | |
| AC-18 | Quyền | Phòng chờ, Kính (chủ phòng) giữ `kinh`, Mực giữ `muc`, đều mới gán sẵn | Kính chọn `muc`; Mực chọn lại `muc`; Mực sẵn sàng rồi bỏ, Kính chọn `kinh`; Kính chọn `lua` | Hai bên đổi nhân vật; `character-taken`; `character-taken`; ok | YC-94, BR-01 | Unit | |
| AC-19 | Chính | Hai trình duyệt ở phòng chờ, chưa ai chọn | Chủ phòng bấm Mực; khách sẵn sàng; chủ phòng bấm Lụa | Chủ phòng thành Mực, khách thành Kính, khách không bấm lại Mực được; khách sẵn sàng rồi chủ phòng vẫn đổi được sang nhân vật trống | YC-94 | E2E | |
| AC-20 | Chính | Khách đang ngồi phòng chờ, có phòng khác cũng đang chờ | Nhập mã phòng kia vào ô "Mã khác" trong thẻ Mã phòng, bấm mũi tên | Vào phòng kia, phòng cũ bớt một người; nhập đúng mã phòng đang ngồi thì nút tắt | YC-154 | E2E | Pass (26-12-2026) |
| AC-21 | Ngoại lệ | Đang ngồi phòng chờ | Nhập mã không có, phòng đã đủ người hay đã bắt đầu | Báo lỗi ngay dưới ô nhập, vẫn giữ ghế ở phòng cũ: vào được phòng mới rồi mới rời phòng cũ | YC-154 | E2E | Pass (26-12-2026) |

## 4. Quy tắc riêng
- **BR-CN20-01**: Ván bắt đầu ngay khi phòng có từ 2 ghế và mọi ghế đều sẵn sàng, đang kết nối. Không có chủ phòng. (nguồn: Q-16, YC-02)
- **BR-CN20-02**: Mỗi nhân vật chỉ một ghế giữ. Vào phòng thì được gán nhân vật trống đầu tiên theo thứ tự Kính, Mực, Sóng, Lụa. Đang sẵn sàng thì không đổi được. (nguồn: YC-39, [Suy luận])
- **BR-CN20-03**: Chỉ nhận người mới khi phòng ở `lobby`. (nguồn: Q-16)
- **BR-CN20-04**: Chơi ván mới: ai có ghế cũng bấm được; giữ mã phòng, ghế, tài khoản, nhân vật; mọi thứ khác về đầu ván. (nguồn: người dùng chọn khi lập spec, mục 7)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN20-L1**: Phòng chờ ghi "Mỗi người có 2.500 CR, ai đi sau được thêm 60 CR mỗi ghế." như bản mẫu. (nguồn: YC-96, YC-85)

### 4.2 Chủ phòng (DY-22)
Thay BR-CN20-01 và các chỗ nói "tự bắt đầu", "không có chủ phòng" ở mục 1, 2, 5, 6, 7.
- **BR-CN20-M1**: Chủ phòng là người vào phòng sớm nhất trong số ghế còn lại, tức người tạo phòng. Chủ phòng rời thì ghế kế tiếp lên thay. Chơi ván mới thì giữ chủ phòng cũ nếu còn ghế. (nguồn: YC-90; chuyển quyền là quyết định của Claude, để phòng không kẹt)
- **BR-CN20-M2**: Chủ phòng không bấm Sẵn sàng, đổi nhân vật được tới lúc vào. Từ 2 ghế, mọi ghế khác sẵn sàng và mọi ghế đang kết nối thì nút "Vào game" sáng; chỉ khi chủ phòng bấm ván mới bắt đầu. (nguồn: YC-90, YC-02)
- **BR-CN20-M3**: Nhân vật gán sẵn lúc vào phòng còn nhường được: người khác bấm vào thì hai bên đổi cho nhau. Tự chọn hoặc bấm Sẵn sàng thì giữ chắc. (nguồn: YC-94; cách đổi chỗ là quyết định của Claude)
- Lệnh mới `startGame` (không payload, không kiểm `stateVersion`): ok; `wrong-phase`, `no-seat`, `not-host`, `not-ready`. `setReady` của chủ phòng: `is-host`. Giao thức 19; state công khai và bản lưu không đổi, vì chủ phòng suy ra từ thứ tự ghế.

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Phòng chờ (cột bên) | Người có ghế | 4 ghế: huy hiệu, tên, nhân vật, trạng thái; ghế chưa có người ghi "Ghế trống"; dòng nhắc số người sẵn sàng; link mời (CN-11) | Chọn nhân vật, Sẵn sàng, Bỏ sẵn sàng | AC-03, 06, 07, 08, 11 |
| Ván đã kết thúc | Người có ghế | Dòng người thắng (CN-08) | Chơi ván mới | AC-05, 13 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-16 | Ai bắt đầu ván | B: mọi người bấm Sẵn sàng thì tự bắt đầu; đã bắt đầu thì không nhận người mới (người dùng chọn 22-12-2026) |
| YC-39 | "Nhân vật của từng người" tới mức nào khi CN-14 chưa làm | Chọn được bí danh kèm màu và huy hiệu, chưa có tranh (người dùng chọn) |
| CN-08 | Ván mới sau khi kết thúc | Về phòng chờ của cùng phòng (người dùng chọn) |
| AC-11 | Mất mạng khi đã sẵn sàng | Bỏ sẵn sàng, để ván không bắt đầu khi có người vắng (quyết định của Claude) |
| AC-12 | Đang tung chọn thứ tự mà chỉ còn một người | Về phòng chờ thay vì treo ở bước tung (quyết định của Claude) |
| BR-CN20-04 | Ai bấm được "Chơi ván mới" | Bất kỳ ai có ghế; người khác được đưa về phòng chờ theo (quyết định của Claude) |
| Màu, hình | Màu nào cho nhân vật nào | Kính thoi `#10F5FF`, Mực vuông `#FF177F`, Sóng tròn `#FFCA34`, Lụa tam giác `#E3EFF9`: bốn màu quân đang dùng, thứ tự hình theo YC-28 (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Người dùng chốt khi lập spec (22-12-2026):
- **Mọi người bấm Sẵn sàng** (Q-16 phương án B). Không chọn chủ phòng bấm Bắt đầu: phải thêm vai chủ phòng và chuyển quyền khi chủ phòng rời. Không chọn cả hai lớp: nhiều thao tác. Chỗ yếu đã biết: một người quên bấm thì cả phòng chờ.
- **Chọn bí danh, màu, huy hiệu ngay ở CN-20.** Không chọn tự gán theo ghế, không để hết cho CN-14: CN-14 chỉ còn việc thêm tranh.
- **Ván mới ở cùng phòng.** Không chọn tạo phòng mới: nhóm phải gửi lại link.

### 7.1 Gói, tầng, chiều phụ thuộc
- `packages/rules/src/lobby.ts` (mới): nhân vật, luật chọn, điều kiện bắt đầu.
- `packages/protocol/src/index.ts`: 3 lệnh, `GamePhase` thêm `lobby`, `PlayerSnapshot` thêm `character`, `ready`; `PROTOCOL_VERSION = 12`.
- `apps/server/src/lobby.ts` (mới): `newPlayer`, `resetToLobby` trên state.
- `apps/server/src/state.ts`, `save.ts`, `seats.ts`, `GameRoom.ts`.
- `apps/web/src/characters.tsx` (mới): màu, hình, thành phần `Badge`. `apps/web/src/Lobby.tsx` (mới). Sửa `App.tsx`, `board/Tokens.tsx`, `board/Owners.tsx`, `net/useGame.ts`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `pickCharacter` | `{ character }` | ok; `wrong-phase`, `no-seat`, `bad-character`, `already-ready`, `character-taken` | AC-02, 03, 08, 09 |
| `setReady` | `{ ready: boolean }` | ok (gửi lại giá trị cũ cũng ok); `wrong-phase`, `no-seat` | AC-03, 07, 09 |
| `newGame` | — | ok; `wrong-phase`, `no-seat` | AC-05, 09, 13 |

Ba lệnh không kiểm `stateVersion` (như `orderRoll`): người khác vào phòng không làm hỏng thao tác của mình.

### 7.3 Luật (`packages/rules`)
- `CHARACTERS: readonly { id: CharacterId; name: string }[]` theo thứ tự `kinh`, `muc`, `song`, `lua`.
- `firstFree(taken: Iterable<string>): CharacterId | null`
- `checkPick({ character, taken, ready }): { ok: true } | { ok: false; reason }`, `taken` là nhân vật của các ghế khác.
- `canStart(seats: readonly { ready: boolean; connected: boolean }[]): boolean`, `MIN_PLAYERS = 2`.

### 7.4 State và lưu trữ
- `PlayerState` thêm `character: string`, `ready: boolean`. `phase` ban đầu là `lobby`.
- `SaveData` chứa hai trường mới nên `SAVE_VERSION = 3`; ván lưu bản 2 không khôi phục (bản thật chưa có ván nào được lưu).
- `lobby` và `order` không ghi (BR-CN10-04). Bảng `games` giữ dòng `ended` của ván cũ tới lần ghi đầu của ván mới, cùng mã ván.

### 7.5 Quyền và chống trùng
Mọi lệnh đi qua `handle` (chống trùng `commandId`). `newGame` là lệnh duy nhất chạy được khi `ended`; lệnh khác vẫn `game-over`.

### 7.6 Giao diện và 3D
- `Lobby`: danh sách ghế (`players`, `player`, `empty-seat`), nút nhân vật `pick-<id>`, nút `ready`, dòng `lobby-hint`. Ván kết thúc: nút `new-game`.
- Quân cờ: hình theo nhân vật (bát diện, hộp, cầu, chóp ba cạnh); không thêm GLB.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- `rollback()` dùng `lastSaved`: ván mới phải xoá `lastSaved`, nếu không lần ghi lỗi đầu tiên đưa phòng về ván cũ.
- Phòng khôi phục có `autoDispose = false`: về phòng chờ thì bật lại, nếu không phòng trống không bao giờ đóng.
- Ghế mất kết nối lúc bấm Chơi ván mới: còn trong 90 giây giữ thì để lại, hết giữ thì bỏ; bỏ sót thì ghế đó chặn ván mãi mãi.
- Kết nối cũ rời sau khi ghế đã sang tab mới: không đổi gì (CN-11).

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: `decideJoin` (`apps/server/src/seats.ts`), `handle`, `commit`, `onLeave` (`apps/server/src/GameRoom.ts`), `applySnapshot` (`apps/server/src/save.ts`), `resolveOrder` (`packages/rules/src/turn.ts`), link mời (`apps/web/src/App.tsx`).

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/protocol/src/index.ts, apps/server/src/GameRoom.ts, state.ts, seats.ts, save.ts, apps/web/src/App.tsx, net/useGame.ts, board/Tokens.tsx, board/Owners.tsx
- Vùng ảnh hưởng: 14 file, 8 module (protocol, GameRoom, state, save/store, seats, App, useGame, board)
- CN bị ảnh hưởng: CN-02, CN-03, CN-08, CN-10, CN-11, CN-21 (số phiên bản ở /health)
- Vùng dùng chung: GameSnapshot, PROTOCOL_VERSION, PlayerState, SaveData, data-testid
- Contract: đổi giao thức (12), state công khai, SaveData (3)
- Test sẽ chạy: apps/server/src/{seats,save,store,env}.test.ts, apps/web/e2e/*.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thêm giai đoạn `lobby` trước `order` | `GameRoom.ts:267`, `:424`, `:1248`, `App.tsx:656`, `:695` | Vừa | e2e cũ chạy qua phòng chờ trong `helpers.ts` |
| Người mới chỉ vào được ở `lobby` | `seats.ts:30`; AC-02 của CN-11 | Vừa | Sửa Given của AC đó trong nhánh code |
| `SAVE_VERSION = 3` | `save.ts:7`, `store.test.ts` | Vừa | Test lưu và khôi phục chạy với PostgreSQL ở CI |
| Dùng lại phòng sau `ended` | `GameRoom.ts:405`, `rollback` | Cao | Mục 7.8; chạy thử hết vòng với PostgreSQL |
| Màu theo nhân vật thay cho thứ tự ghế | `Tokens.tsx`, `Owners.tsx`, `App.tsx` | Thấp | Soi bằng ảnh chụp |

## 9. Lịch sử thay đổi
- 26-12-2026 · DY-45: thêm AC-20, AC-21 (nhập mã sang phòng khác ngay ở phòng chờ).
- 22-12-2026: Tạo spec. Người dùng chốt 3 quyết định ở mục 7 (Q-16 phương án B; chọn bí danh, màu, huy hiệu; ván mới ở cùng phòng).
- 22-12-2026: Pass AC-01 → 14: Unit, e2e, và chạy thử hai, ba client với PostgreSQL (gồm ghi lỗi ngay lần đầu của ván mới và dựng lại ván từ bản lưu). AC-11: phần quá 90 giây chưa chờ thật, dùng chung đường `onLeave` với AC-10. AC-13: kiểm ở máy chủ, chưa xem nút trên trang vì cần chơi tới hết ván. AC-15: ảnh chụp cho thấy quân và huy hiệu đúng nhân vật; chưa xem vạch chủ lô nên chưa ghi Pass.
- 22-12-2026: Pass AC-15 và nút Chơi ván mới của AC-13: thấy trên trang khi làm CN-12.
- 24-12-2026 · DY-17, DY-19: sửa AC-05. Thêm mục 4.1.
- 24-12-2026 · DY-22: sửa AC-01, AC-03, AC-06, AC-10; thêm AC-16, AC-17 và mục 4.2 (chủ phòng bấm Vào game).
- 24-12-2026 · DY-25: sửa AC-02; thêm AC-18, AC-19, BR-CN20-M3 (nhân vật gán sẵn nhường được).
- 24-12-2026 · DY-26: vốn 2.500; sửa AC-05, BR-CN20-L1.
