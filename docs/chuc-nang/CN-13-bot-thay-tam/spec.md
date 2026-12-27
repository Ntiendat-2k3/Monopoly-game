# CN-13 · Bot thay tạm: Spec

> Wiki: ../../wiki.md › CN-13 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức, state công khai, `SaveData`; chạm rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, một người vắng quá 90 giây không còn làm cả nhóm phải chờ hay phải loại người đó: những người có mặt cùng đồng ý thì bot đánh thay. Bot chỉ giữ cho ván chạy, không tiêu tiền thay người vắng. Người đó vào lại là tự chơi tiếp.
- **Nguồn:** YC-48 (DY-04, thay YC-25); BR-01, BR-06; Q-12 (trả lời: A)
- **Phụ thuộc:** CN-12 (vắng, tạm dừng, phiếu); dùng lại CN-02, CN-03, CN-06, CN-08, CN-09
- **Không làm:**
  - Bot mua lô, đấu giá, xây, chuộc, giao dịch, trả phí hay dùng thẻ để ra khỏi Mất tín hiệu.
  - Thêm bot làm người chơi từ đầu ván; chọn bot trước khi mở phòng.
  - Bot tự bật khi hết 90 giây.

## 2. Luồng chính
1. Muc mất kết nối quá 90 giây, ván tạm dừng (CN-12).
2. Kinh bấm "Cho bot đánh thay: Muc". Mọi người đang kết nối đồng ý thì phiếu đủ.
3. Ván chạy tiếp. Tới lượt Muc, cứ 2 giây máy chủ làm một việc: tung, từ chối mua, thế chấp hay bán để trả nợ, kết thúc lượt. Có đấu giá thì bot bỏ qua.
4. Muc vào lại: bot dừng ngay, Muc chơi tiếp từ đúng bước đang dở.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-13/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Tới lượt ghế `m` do bot đánh; bước lần lượt là `roll`, `buy`, `build`, `takeover`, `card`, `arrest`, `end` | `botMove` | `roll`: tung. `buy`: bỏ qua. `build`: để sau. `takeover`: thôi. `card`: chọn lá thứ nhất. `arrest`: đi theo cai ngục ngay. `end`: kết thúc lượt. Lượt người khác: không làm gì | YC-48, Q-12 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Bot nợ thiếu 50 CR; có ô 01 (bán được 40), 09 (80), 21 (145), đất trống | `botMove` ở bước `debt` | Bán ô 09: món rẻ nhất mà một mình đủ bù. Thiếu 150 CR: bán ô 21 trước, vì không món nào đủ | YC-48, YC-169 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Bot nợ; mọi ô đất đều có nhà | `botMove` lặp tới khi đủ tiền | Một lệnh `payDebt` bán nhà trước, còn thiếu mới bán đất; luôn đủ trả khi giá trị thanh lý đủ | YC-48, YC-169 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Ghế `s2` vắng quá 90 giây, `s3` còn trong 90 giây, `s4` phá sản, `s5` đã có bot | `canUseBot(seat)` | `s2`: ok. `s3`: `not-absent`. `s4`: `bankrupt`. `s5`: `already-bot` | YC-48 | Unit | Pass (23-12-2026) |
| AC-05 | Trạng thái | Kinh, Muc, Tom chơi; ván `absent` vì Muc | Kinh bấm "Cho bot đánh thay: Muc", Tom đồng ý | Ván tự chạy tiếp, ghi "Bot đang đánh thay Muc"; tới lượt Muc thì bot tung và kết thúc lượt | YC-48 | Không (Demo) | Pass (23-12-2026) |
| AC-06 | Ngoại lệ | Phiếu bot đang mở | Một người bấm "Không", hoặc Muc vào lại | Phiếu đóng; Muc vào lại thì ván chạy tiếp, không có bot | YC-48 | Không (Demo) | Pass (23-12-2026) |
| AC-07 | Trạng thái | Bot đang đánh thay Muc, đang giữa lượt | Muc vào lại | Bot dừng ngay, Muc chơi tiếp đúng bước đang dở; CR và lô giữ nguyên | YC-48 | Không (Demo) | Pass (23-12-2026) |
| AC-08 | Trạng thái | Có bot đánh thay Muc, đang đấu giá | Hết 2 giây | Bot bỏ qua; mọi người khác đã gửi giá thì chốt ngay. Giá Muc gửi trước khi rớt vẫn giữ | YC-48 | Không (bỏ, DY-17) | |
| AC-09 | Trạng thái | Bot đánh thay Muc, tiền thuê lớn hơn giá trị thanh lý | Bot đứng vào ô đó | Muc phá sản như luật thường; bot tắt | YC-48, YC-78, BR-06 | Không (Demo) | Pass (23-12-2026) |
| AC-10 | Ngoại lệ | Muc đang có bot, hoặc có giao dịch đang chờ với Muc lúc bật bot | Đề nghị giao dịch với Muc | `seat-is-bot`; trang không cho chọn Muc. Giao dịch đang chờ thì đóng, tài sản không đổi | YC-48 | Không (Demo) | Pass (23-12-2026) |
| AC-11 | Trạng thái | Muc có bot; mọi người thật đều mất kết nối | Chờ, kể cả máy chủ khởi động lại | Bot không tự đánh khi không ai xem; có người vào lại thì đánh tiếp. Bản lưu giữ việc Muc có bot; bản lưu 6 vẫn đọc được | YC-48, YC-22 | Không (Demo) | Pass (23-12-2026) |
| AC-12 | Trạng thái | Muc có bot | Người có mặt đề nghị Lưu và tạm dừng, rồi Chơi tiếp; hoặc cho Muc rời ván | Tạm dừng thì bot dừng; Chơi tiếp không cần chờ Muc. Vẫn cho Muc rời ván được bằng phiếu như CN-12 | YC-48, YC-24, YC-47 | Không (Demo) | Pass (23-12-2026) |
| AC-13 | Quyền | Người đã phá sản, hoặc ván chưa vào `playing` | Gửi `requestBot` | `bankrupt`, hoặc `wrong-phase`; ván không đổi | BR-01 | Unit | Pass (23-12-2026) |

## 4. Quy tắc riêng
- **BR-CN13-01**: Chỉ bật bot cho người đã vắng quá 90 giây và chưa phá sản, khi mọi người đang kết nối đồng ý. Phiếu theo BR-CN12-02. (nguồn: YC-48)
- **BR-CN13-02**: Bot chỉ tung, từ chối mua, bỏ qua đấu giá, trả nợ, kết thúc lượt. Khoản máy chủ tự thu (thuê, phí, thẻ) vẫn trừ như thường. (nguồn: Q-12)
- **BR-CN13-03**: Trả nợ: thế chấp trước, vì chuộc lại được; không còn gì thế chấp được mới bán công trình. Chọn món rẻ nhất đủ bù phần thiếu, không có thì món nhiều tiền nhất. ([Suy luận] từ "trả nợ tối thiểu")
- **BR-CN13-04**: Người đó vào lại thì bot tắt ngay, không cần phiếu. (nguồn: YC-48)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN13-L1**: Trả nợ: bán nhà trước vì còn giữ được đất, thay BR-CN13-03. (quyết định của Claude)
- **BR-CN13-L2**: Bot không mua, không xây, không mua lại. Riêng Hội Chợ Quẩy thì bắt buộc chọn: CN-26/AC-18. (nguồn: YC-48)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Dải tạm dừng | Người có ghế | Đang chờ ai | Cho bot đánh thay, Cho rời ván | AC-05 |
| Phiếu | Người có ghế | "Kinh đề nghị cho bot đánh thay Muc" | Đồng ý, Không | AC-05, 06 |
| Dòng bot | Mọi người | "Bot đang đánh thay Muc: chỉ tung và trả nợ" | Cho rời ván | AC-05, 12 |
| Bảng người chơi | Mọi người | "· bot đánh thay" cạnh tên | | AC-05 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-12 | Bot làm gì, ai bật | A: chỉ tung, trả nợ tối thiểu; mọi người đang kết nối bỏ phiếu (người dùng duyệt 23-12-2026) |
| YC-25, YC-48 | Thiết kế gốc cho chọn bot trước khi mở phòng | Bật trong ván, lúc có người vắng (DY-04) |
| BR-06 | Bot có thể làm người vắng phá sản không | Có, khi khoản phải trả vượt giá trị thanh lý. Nhóm đã đồng ý cho đánh thay, nên không trái BR-06 (quyết định của Claude) |
| AC-01 | Mất tín hiệu | Bot tung tìm đôi; không trả 50 CR sớm, không dùng Thẻ thông hành (quyết định của Claude) |
| AC-05 | Nhịp của bot | 2 giây một việc, để mọi người kịp xem (quyết định của Claude) |
| AC-11 | Không còn ai xem | Bot không đánh (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Người dùng chốt Q-12 khi duyệt đề xuất (23-12-2026). Không chọn B (bot chơi đủ): bot sẽ tiêu tiền thay người vắng. Không còn quyết định thiết kế để mở.

### 7.1 Gói, tầng, chiều phụ thuộc
- `packages/rules/src/bot.ts` (mới): bot chọn việc gì. Máy chủ chạy việc đó qua đúng hàm xử lý lệnh của người chơi.
- `packages/protocol/src/index.ts`, `apps/server/src/{state,lobby,save,GameRoom}.ts`, `apps/web/src/{Pause,App}.tsx`, `net/useGame.ts`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION = 15`.
| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `requestBot` | `{ seat }` | ok; `wrong-phase`, `no-seat`, `bankrupt`, `not-absent`, `already-bot`, `vote-pending` | AC-04, 05, 13 |
| `proposeTrade` | như cũ | thêm `seat-is-bot` | AC-10 |

`VoteSnapshot.kind` thêm `bot`. `requestBot` nhận cả khi tạm dừng, không kiểm `stateVersion`.

### 7.3 Luật (`packages/rules`)
- `botMove(input: { seat, turn, step, bidding, shortfall, holdings }): BotMove | null`
- `canUseBot(seat: { absent, bankrupt, bot }): { ok: true } | { ok: false; reason }`

### 7.4 State và lưu trữ
`PlayerState.bot: boolean`; `absent` vẫn đúng khi bot đánh thay. `SAVE_VERSION = 7`, đọc được 3 đến 7; bản thiếu `bot` thì là `false`.

### 7.5 Quyền và chống trùng
Trình duyệt không gửi lệnh nào thay bot. Việc của bot chạy trong hàng đợi, ghi như lệnh `timer:bot:<mã>`; tới lúc chạy thì xét lại trạng thái.

### 7.6 Giao diện và 3D
`data-testid`: `bot-<ghế>`, `bot-banner`. Không đổi phần 3D.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- Người vào lại đúng lúc hẹn giờ của bot đã nổ và đang xếp hàng: phải xét lại cờ `bot` khi chạy.
- `refreshPause` phải bỏ ghế có bot ra khỏi danh sách chờ; `resume` cũng vậy.
- Ghi lỗi thì ván quay về bản cũ: hẹn lại bot.
- Bot phá sản giữa chừng: tắt cờ `bot`, `absent`.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: `openVote`, `settleVote`, `reconcile`, `refreshPause`, `runTimer`, các hàm `roll`, `decline`, `submitBid`, `mortgage`, `sellBuilding`, `endTurn` (`apps/server/src/GameRoom.ts`); `checkMortgage`, `checkSell` (`packages/rules/src/debt.ts`).

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/protocol/src/index.ts, packages/rules/src/bot.ts (mới), apps/server/src/{state,lobby,save,GameRoom}.ts, apps/web/src/{Pause,App}.tsx, net/useGame.ts
- Vùng ảnh hưởng: 10 file phải sửa; mọi file đọc GameSnapshot chỉ thêm trường nên không phải sửa
- CN bị ảnh hưởng: CN-09, CN-10, CN-12
- Vùng dùng chung: GameSnapshot, PROTOCOL_VERSION, PlayerState, SaveData, data-testid
- Contract: đổi giao thức (15), state công khai, SaveData (7, đọc được 3 đến 6)
- Test sẽ chạy: apps/server/src/*.test.ts, packages/rules/src/*.test.ts, apps/web/e2e/*.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Ghế vắng có bot không làm ván dừng | `GameRoom.ts` `refreshPause`, `resume` | Vừa | AC-05, AC-12 |
| Các hàm xử lý lệnh nhận người gửi là bot | `GameRoom.ts` `checkTurn`, `seatOf` | Vừa | Chỉ đổi kiểu tham số; chạy lại toàn bộ e2e |
| `SAVE_VERSION = 7` | `save.ts` | Vừa | AC-11, chạy lại AC-21 của CN-12 |

## 9. Lịch sử thay đổi
- 23-12-2026: Tạo spec. Q-12 A; DY-04 thay YC-25 bằng YC-48.
- 23-12-2026: Pass AC-01 → 12: Unit; chạy thử 2–3 client với PostgreSQL (thời gian vắng và nhịp bot rút xuống dưới 1 giây, chưa chờ đủ 90 giây thật). AC-13 chưa chạy riêng: `requestBot` dùng chung `checkMember` đã thử ở AC-19 của CN-12. Nút, phiếu, dòng bot xem trên trình duyệt ở PC và 390×844.
- 23-12-2026: Kiểm nốt case còn trống. AC-13 bằng Unit (`apps/server/src/GameRoom.test.ts`).
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-02, AC-03; bỏ AC-08. Thêm mục 4.1.
- 24-12-2026 · DY-21: sửa AC-01 (bước chọn lá, cai ngục).
- 24-12-2026 · DY-26: giá bán lại 2/3; sửa AC-02.
