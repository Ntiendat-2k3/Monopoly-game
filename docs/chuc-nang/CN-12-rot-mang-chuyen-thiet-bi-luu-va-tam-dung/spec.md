# CN-12 · Rớt mạng, chuyển thiết bị, Lưu và tạm dừng: Spec

> Wiki: ../../wiki.md › CN-12 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức, state công khai, `SaveData`; chạm rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, một người rớt mạng không làm ván treo mà không ai hiểu vì sao: quá 90 giây thì ván tạm dừng, ghi rõ đang chờ ai, người đó vào lại là chơi tiếp. Mở ván ở máy khác thì lấy được ghế ngay, tab cũ mất quyền. Cả nhóm có thể Lưu và tạm dừng để nghỉ, và người không muốn chơi nữa có nút Bỏ cuộc.
- **Nguồn:** YC-23, YC-24, YC-47 (DY-03); BR-01, BR-02, BR-06; Q-11 (trả lời: A), Q-15 (trả lời: A)
- **Phụ thuộc:** CN-10 (lưu ván), CN-11 (ghế theo tài khoản, Chơi tiếp); dùng lại CN-08 (phá sản), CN-03 và CN-09 (đồng hồ đấu giá, giao dịch)
- **Không làm:**
  - Bot đánh thay người vắng: CN-13.
  - Tự loại người vắng theo thời gian: trái BR-06.
  - Dọn ván bỏ hoang: ván dở giữ trong bộ nhớ và PostgreSQL cho tới khi kết thúc. Đề nghị thêm câu hỏi khi có nhiều người chơi.
  - Báo cho người vắng (email, thông báo đẩy).

## 2. Luồng chính
```mermaid
stateDiagram-v2
  chay: đang chạy
  vang: tạm dừng vì vắng (absent)
  luu: lưu và tạm dừng (saved)
  [*] --> chay
  chay --> vang: một ghế mất kết nối quá 90 giây
  vang --> chay: mọi ghế vắng đã vào lại, hoặc bị cho rời ván
  chay --> luu: mọi người đang kết nối đồng ý
  vang --> luu: mọi người đang kết nối đồng ý
  luu --> chay: đủ mặt, một người bấm Chơi tiếp
```
Trong lúc tạm dừng, lượt và bước giữ nguyên, đồng hồ đấu giá và giao dịch đứng lại.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-12/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Ván đang chạy, hoặc `absent`, hoặc `saved` | `pauseAfter(reason, absent)` với danh sách ghế vắng | Đang chạy, vắng `[s2]`: `absent`. `absent`, vắng `[]`: đang chạy (rỗng). `absent`, vắng `[s3]`: `absent`. `saved`, vắng `[]` hay `[s2]`: vẫn `saved` | YC-23, YC-24 | Unit | Pass (22-12-2026) |
| AC-02 | Chính | Phiếu có người đồng ý `agreed` và người được bỏ phiếu `voters` | `voteResult(agreed, voters)` | `[a]` trên `[a, b]`: `open`. `[a, b]` trên `[a, b]`: `passed`. `[a, b]` trên `[a]` (b vừa rớt): `passed`. `[a]` trên `[]`: `cancelled` | YC-24, Q-11 | Unit | Pass (22-12-2026) |
| AC-03 | Chính | Ghế `s1` của `u-kinh` đang kết nối | `u-kinh` vào từ kết nối mới; `u-tom` vào | `decideJoin` trả ghế `s1` cho `u-kinh`; `u-tom` nhận `no-seat` khi ván đang chơi | YC-23, YC-26 | Unit | Pass (22-12-2026) |
| AC-04 | Chính | Kinh và Muc đang chơi | Kinh mở ván ở trình duyệt khác | Trang mới thấy "Đã kết nối" và "Kinh (bạn)"; trang cũ thấy "Ghế của bạn đang được dùng ở nơi khác" và nút "Chơi ở đây"; vẫn 2 người trong ván | YC-23 | E2E | Pass (22-12-2026) |
| AC-05 | Chính | Kinh và Muc đang chơi | Kinh bấm "Lưu và tạm dừng"; Muc bấm "Đồng ý"; rồi Muc bấm "Chơi tiếp" | Muc thấy phiếu của Kinh; sau khi đồng ý, cả hai trang thấy "Ván đã lưu và tạm dừng", nút tung không bấm được; sau Chơi tiếp, cả hai thấy "Đang chơi" và lượt vẫn của người cũ | YC-24, Q-11 | E2E | Pass (22-12-2026) |
| AC-06 | Chính | Kinh và Muc đang chơi | Kinh bấm "Bỏ cuộc", rồi bấm "Bỏ cuộc thật" | Cả hai trang thấy "Ván đã kết thúc"; Kinh thấy "Muc thắng!", Muc thấy "Bạn thắng!" | YC-47, Q-15 | E2E | Pass (22-12-2026) |
| AC-07 | Trạng thái | Đang chơi, Muc mất kết nối | Sau 90 giây | `pause.reason` `absent`; trang ghi "Tạm dừng: chờ Muc vào lại"; lượt, bước, CR không đổi; mọi lệnh chơi nhận `paused` | YC-23, BR-06 | Không (Demo) | Pass (22-12-2026) |
| AC-08 | Trạng thái | Muc mất kết nối 20 giây | Muc vào lại | Ván không tạm dừng; hẹn 90 giây cũ không dừng ván về sau | YC-23 | Không (Demo) | Pass (22-12-2026) |
| AC-09 | Trạng thái | Đang `absent` vì Muc và Tom | Muc vào lại, rồi Tom vào lại | Sau Muc: vẫn chờ Tom. Sau Tom: ván tự chạy tiếp đúng bước cũ | YC-23 | Không (Demo) | Pass (22-12-2026) |
| AC-10 | Trạng thái | Đề nghị giao dịch đang chờ | Ván tạm dừng rồi chạy tiếp | Đồng hồ đứng khi tạm dừng, chạy tiếp với đúng thời gian còn lại (ít nhất 5 giây) | YC-23, YC-24 | Không (Demo) | |
| AC-11 | Trạng thái | Ván `saved`, mọi người đóng trang | Vào lại bằng link hay "Chơi tiếp" ở trang chủ, kể cả sau khi máy chủ khởi động lại | Phòng còn, vẫn `saved`, đúng ghế; đủ mặt rồi bấm "Chơi tiếp" thì chạy | YC-24 | Không (Demo) | Pass (22-12-2026) |
| AC-12 | Ngoại lệ | Ván `saved`, Tom chưa vào lại | Bấm "Chơi tiếp" | Nút tắt, ghi "Chờ đủ người: Tom"; gửi lệnh thì nhận `seat-absent` | YC-24 | Không (Demo) | Pass (22-12-2026) |
| AC-13 | Ngoại lệ | Phiếu tạm dừng đang mở | Một người bấm "Không" | Phiếu đóng, ván chạy tiếp; ai cũng mở phiếu mới được | YC-24 | Không (Demo) | Pass (22-12-2026) |
| AC-14 | Ngoại lệ | Ba người chơi, phiếu tạm dừng còn chờ Tom | Tom rớt mạng | Phiếu tính lại trên người đang kết nối, đủ thì tạm dừng ngay | Q-11 | Không (Demo) | Pass (22-12-2026) |
| AC-15 | Chính | Ghế `s2` vắng quá 90 giây, ghế `s3` còn trong 90 giây, ghế `s4` phá sản | `canRemove(seat)` của từng ghế | `s2`: ok. `s3`: `not-absent`. `s4`: `bankrupt` | YC-47 | Unit | Pass (22-12-2026) |
| AC-16 | Trạng thái | Kinh, Muc, Tom chơi; ván `absent` vì Tom | Kinh bấm "Cho rời ván", Muc đồng ý | Tom bị loại, lô về vô chủ, ván tự chạy tiếp giữa Kinh và Muc. Tom vào lại trước khi đủ phiếu thì phiếu đóng, ván chạy tiếp đủ ba người | YC-47, BR-06 | Không (Demo) | Pass (22-12-2026) |
| AC-17 | Trạng thái | Muc đang ở lượt của mình hoặc đang trả nợ | Kinh (không tới lượt) bỏ cuộc, còn từ 2 người | Lượt, nợ và quyền tung tiếp của Muc không đổi; nợ Muc đang nợ Kinh chuyển thành nợ ngân hàng | YC-47 | Không (Demo) | |
| AC-18 | Trạng thái | Kinh đang tới lượt, ở bước mua, xây, mua lại, chọn hội chợ hay nợ Muc | Kinh bỏ cuộc, còn từ 2 người | Đang ở bước nào thì bỏ bước đó, ô giữ như cũ, lượt sang người kế. Nợ Muc: tài sản về Muc như CN-08 | YC-47, YC-78 | Không (Demo) | |
| AC-19 | Quyền | Người đã phá sản, hoặc ván chưa vào `playing` | Gửi `requestPause`, `requestRemove`, `answerVote`, `resume`, `surrender` | `bankrupt`, hoặc `wrong-phase`; ván không đổi. Người phá sản đóng trang thì ván không tạm dừng | BR-01 | Không (Demo) | Pass (22-12-2026) |
| AC-20 | Trạng thái | Kinh vừa chơi ở máy mới | Kết nối của tab cũ rớt hẳn sau đó; tab cũ bấm "Chơi ở đây" | Ghế ở máy mới vẫn kết nối, không bị đánh dấu vắng; bấm thì ghế về tab cũ, máy mới bị ngắt | YC-23 | Không (Demo) | Pass (22-12-2026) |
| AC-21 | Trạng thái | Ván đang chơi lưu bằng bản 3 (trước CN-12) | Máy chủ mới khởi động | Ván khôi phục được; ai không vào lại trong 90 giây thì ván tạm dừng chờ | YC-22, YC-23 | Không (bỏ, DY-18) | |

## 4. Quy tắc riêng
- **BR-CN12-01**: Mất kết nối vì bất cứ lý do gì đều có 90 giây để vào lại. Hết giờ mà ván đang chơi và người đó chưa phá sản thì ghế là "vắng", ván tạm dừng. (nguồn: YC-23)
- **BR-CN12-02**: Phiếu chỉ cần người chưa phá sản, đang kết nối; phiếu cho rời ván không tính người bị bỏ phiếu. Người mở phiếu là đồng ý. Một người từ chối là đóng phiếu. Mỗi lúc một phiếu. (nguồn: Q-11, YC-47)
- **BR-CN12-03**: Khi tạm dừng chỉ nhận lệnh phiếu, Chơi tiếp và Bỏ cuộc. (nguồn: YC-23)
- **BR-CN12-04**: Bỏ cuộc và cho rời ván xử lý như phá sản với ngân hàng; riêng người đang nợ một người chơi thì tài sản về chủ nợ đó, để không trốn nợ bằng cách bỏ cuộc. (nguồn: Q-15, YC-46)
- **BR-CN12-05**: Một ghế chỉ một kết nối điều khiển, kết nối vào sau cùng của đúng tài khoản thắng. (nguồn: YC-23)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN12-L1**: Không còn đấu giá nên bỏ `auctionLeft`. (nguồn: YC-68)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Dải tạm dừng (đầu cột bên) | Người có ghế | Lý do, đang chờ ai | Chơi tiếp, Cho rời ván | AC-05, 07, 09, 12, 16 |
| Phiếu | Người có ghế | Ai đề nghị gì, đã đồng ý mấy trên mấy | Đồng ý, Không | AC-05, 13, 16 |
| Cuối cột bên khi đang chơi | Người chưa phá sản | | Lưu và tạm dừng, Bỏ cuộc (bấm hai bước) | AC-05, 06 |
| Tab mất quyền | Tab cũ | "Ghế của bạn đang được dùng ở nơi khác" | Chơi ở đây | AC-04, 20 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-11 | Tạm dừng cần ai đồng ý | A: mọi người đang kết nối (người dùng chọn 22-12-2026) |
| Q-15 | Có nút Bỏ cuộc không | A: có, tính như phá sản (người dùng chọn) |
| YC-47, BR-06 | Người vắng không bao giờ quay lại | Những người có mặt cùng đồng ý thì cho rời ván; không ai bị loại tự động (người dùng chọn, DY-03) |
| AC-16 | Ván chỉ có hai người mà một người vắng | Người còn lại là toàn bộ người có mặt nên cho rời ván được ngay và thắng; sớm nhất là 90 giây sau khi người kia rớt (hệ quả của lựa chọn trên; quyết định của Claude) |
| BR-CN12-04 | Bỏ cuộc khi đang nợ một người chơi | Tài sản về chủ nợ (quyết định của Claude) |
| AC-05, AC-11 | Ván `saved` chạy lại thế nào | Đủ mặt người chưa phá sản rồi một người bấm Chơi tiếp; không tự chạy, vì ngay sau khi tạm dừng mọi người vẫn đang có mặt (quyết định của Claude) |
| AC-10 | Đồng hồ còn quá ít khi chạy lại | Cho ít nhất 5 giây (quyết định của Claude) |
| AC-02 | Phiếu có hết hạn không | Không; người mở phiếu rút lại bằng nút "Rút lại" (quyết định của Claude) |
| AC-04 | Tab cũ có tự giành lại ghế không | Không, phải bấm; nếu tự nối lại thì hai tab giành nhau mãi (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Người dùng chốt ba quyết định khi lập spec (22-12-2026): Q-11 A, Q-15 A, và cho rời ván khi mọi người có mặt đồng ý. Không chọn chờ mãi: một người bỏ đi là ván kẹt vĩnh viễn. Không còn quyết định thiết kế để mở.

### 7.1 Gói, tầng, chiều phụ thuộc
- `packages/rules/src/pause.ts` (mới).
- `packages/protocol/src/index.ts`: 5 lệnh, `PauseSnapshot`, `VoteSnapshot`, `PlayerSnapshot.absent`, mã đóng `SEAT_MOVED_CODE`; bỏ `seat-taken`; `PROTOCOL_VERSION = 13`.
- `apps/server/src/state.ts`, `save.ts`, `store.ts`, `seats.ts`, `lobby.ts`, `GameRoom.ts`.
- `apps/web/src/Pause.tsx` (mới): dải tạm dừng, phiếu, nút Lưu và tạm dừng, Bỏ cuộc. Sửa `App.tsx`, `Home.tsx`, `net/useGame.ts`, `index.css`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `requestPause` | — | ok; `wrong-phase`, `no-seat`, `bankrupt`, `already-paused` (đang `saved`), `vote-pending` | AC-05, 19 |
| `requestRemove` | `{ seat }` | ok; như trên, thêm `not-absent` | AC-15, 16 |
| `answerVote` | `{ voteId, agree }` | ok (đồng ý lần nữa cũng ok); `no-vote` | AC-05, 13, 16 |
| `resume` | — | ok; `not-paused` (không ở `saved`), `seat-absent` | AC-05, 12 |
| `surrender` | — | ok; `wrong-phase`, `no-seat`, `bankrupt` | AC-06, 17, 18 |
| Đóng kết nối mã 4409 | — | Ghế đã sang kết nối khác | AC-04, 20 |

Năm lệnh không kiểm `stateVersion`. Lệnh chơi khi tạm dừng: `paused`.

### 7.3 Luật (`packages/rules`)
- `type PauseReason = '' | 'absent' | 'saved'`
- `pauseAfter(reason: PauseReason, absent: readonly string[]): PauseReason`
- `voteResult(agreed: readonly string[], voters: readonly string[]): 'open' | 'passed' | 'cancelled'`
- `canRemove(seat: { absent: boolean; bankrupt: boolean }): { ok: true } | { ok: false; reason: 'not-absent' | 'bankrupt' }`

### 7.4 State và lưu trữ
- `PlayerState.absent: boolean`. `GameState.pause: { reason, auctionLeft, tradeLeft }` (mili giây còn lại lúc dừng). `GameState.vote: { id, kind: '' | 'pause' | 'remove', by, target, agreed[] }`.
- `SAVE_VERSION = 4`. Đọc được cả bản 3: trường thiếu lấy giá trị ban đầu.
- Phiếu không giữ qua lần khởi động lại; `pause` và `absent` thì giữ.

### 7.5 Quyền và chống trùng
Mọi lệnh qua `handle`. Chặn `paused` ở `handle`, một chỗ cho mọi lệnh chơi. Hẹn giờ vắng ghi như lệnh `timer:absent:<ghế>:<phiên bản>`.

### 7.6 Giao diện và 3D
`data-testid`: `pause-banner`, `resume`, `remove-<ghế>`, `vote`, `vote-yes`, `vote-no`, `request-pause`, `surrender`, `surrender-confirm`, `seat-moved`, `take-back`. Không đổi phần 3D.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- Phòng đang chơi phải `autoDispose = false`. Hiện mọi người rời là phòng tự huỷ, link báo "Không tìm thấy phòng" cho tới lần máy chủ khởi động lại.
- `maxClients = 4` làm Colyseus khoá phòng đủ người trước khi xét ghế, nên người thứ tư không chuyển được thiết bị. Nâng lên; giới hạn 4 ghế vẫn ở `decideJoin`.
- Ngắt tab cũ gọi `onDrop`: phải kiểm phiên còn giữ ghế không trước khi `allowReconnection`, nếu không ghế ở máy mới bị đánh dấu mất kết nối.
- `declareBankrupt` hiện xoá nợ và quyền tung tiếp vô điều kiện; người ngoài lượt bỏ cuộc sẽ xoá nợ của người đang tới lượt, bước `debt` kẹt mãi.
- Ghi lỗi khi hẹn giờ vắng nổ: ván quay về bản cũ, phải hẹn lại.
- Đề nghị giao dịch có người vừa rời ván: đóng lại.
- Ván `ended` và Chơi ván mới: xoá `pause`, `vote`, `absent`.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: `declareBankrupt`, `runTimer`, `takeSeat`, `restoreFrom` (`apps/server/src/GameRoom.ts`), `decideJoin`, `applySnapshot`, `PlayersPanel` (`apps/web/src/App.tsx`).

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/protocol/src/index.ts, apps/server/src/{GameRoom,state,save,store,seats,lobby}.ts, apps/web/src/{App,Home}.tsx, net/useGame.ts
- Vùng ảnh hưởng: 12 file, 8 module (protocol, GameRoom, state, save/store, seats, lobby, App/Home, useGame)
- CN bị ảnh hưởng: CN-03, CN-08, CN-09, CN-10, CN-11, CN-20
- Vùng dùng chung: GameSnapshot, PROTOCOL_VERSION, PlayerState, SaveData, data-testid
- Contract: đổi giao thức (13), state công khai, SaveData (4, đọc được 3)
- Test sẽ chạy: apps/server/src/{seats,save,store,lobby,env}.test.ts, apps/web/e2e/*.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Ghế đang kết nối trả về cho kết nối mới thay vì `seat-taken` | `seats.ts:29`, `seats.test.ts:16`, `:46`; AC-02, AC-03 của CN-11, AC-12 của CN-10 | Vừa | Sửa Then của các AC đó trong nhánh code |
| `declareBankrupt` cho người ngoài lượt | `GameRoom.ts:703` | Cao | AC-17, AC-18: chạy thử từng bước với client thật |
| Đứng và chạy lại đồng hồ | `GameRoom.ts:310`, `:349`, `:353` | Cao | AC-10 |
| Phòng không tự huỷ khi đang chơi | `GameRoom.ts:478`, `:521` | Vừa | Trả lại tự huỷ khi `ended` và ở phòng chờ |
| `SAVE_VERSION = 4` | `save.ts:7`, `store.ts` `loadUnfinished` | Vừa | AC-21 |

## 9. Lịch sử thay đổi
- 22-12-2026: Tạo spec. Người dùng chốt Q-11 A, Q-15 A, cho rời ván khi mọi người có mặt đồng ý (DY-03: thêm YC-47, sửa BR-06).
- 22-12-2026: Pass AC-01 → 21: Unit, e2e, và chạy thử 2–4 client với PostgreSQL (thời gian vắng rút xuống dưới 1 giây để thử; chưa chờ đủ 90 giây thật). Chữ trên dải "chờ <tên> vào lại" và nút "Cho rời ván" kiểm ở máy chủ, chưa chụp màn hình.
- 24-12-2026 · DY-17, DY-19: sửa AC-10, AC-17, AC-18. Thêm mục 4.1.
- 24-12-2026 · bỏ AC-21: bản lưu của bàn 24 ô không dựng lại được nữa (CN-26/AC-24, DY-18).
- 25-12-2026 · DY-29: sửa AC-06 (chữ ở màn kết thúc, CN-28/AC-22).
