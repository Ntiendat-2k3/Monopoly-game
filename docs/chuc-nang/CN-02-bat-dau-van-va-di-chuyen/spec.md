# CN-02 · Bắt đầu ván và di chuyển: Spec

> Wiki: ../../wiki.md › CN-02 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức và state công khai; chạm 4 module: rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, 2–4 người trong phòng tung chọn người đi trước, rồi chơi theo lượt: tung, đi quân, nhận lương khi tới hoặc qua ô 00, ra đôi thì tung tiếp, đôi lần ba thì vào ô 09 ở trạng thái Mất tín hiệu, và tự bấm Kết thúc lượt.
- **Nguồn:** YC-51 (DY-07, thay YC-05), YC-06; BR-01, BR-02, BR-04, BR-06
- **Phụ thuộc:** CN-01 (phòng, lệnh `roll`, chống trùng `commandId`, giữ ghế, `advance()`)
- **Không làm:**
  - Thoát trạng thái Mất tín hiệu (trả 50, dùng thẻ, tung đôi): CN-06. Trong lúc chờ CN-06, người đang Mất tín hiệu tới lượt thì tung như thường và trạng thái được xoá `(quyết định của Claude)`.
  - Ô 22 Điều chuyển: CN-06. Xử lý ô đứng (mua, thuê, thẻ, phí): CN-03, CN-04, CN-07; ở CN-02 đứng ô nào cũng không có gì xảy ra.
  - Phòng chờ có nút Bắt đầu: CN-20 sẽ thay việc "tung xong là khoá phòng" ở mục 7.
  - Hoạt ảnh xúc xắc và quân đi: CN-19. Nhật ký hiển thị: CN-15.

## 2. Luồng chính
```mermaid
stateDiagram-v2
  [*] --> ChonThuTu: người đầu vào phòng
  ChonThuTu --> ChonThuTu: tung chọn thứ tự / bằng tổng cao nhất thì tung lại
  ChonThuTu --> DangChoi: ≥2 người và mọi người đã có kết quả\n(khoá phòng)
  state DangChoi {
    [*] --> ChoTung
    ChoTung --> ChoTung: ra đôi lần 1, 2 (đi quân, tung tiếp)
    ChoTung --> ChoKetThuc: không đôi (đi quân)
    ChoTung --> ChoKetThuc: đôi lần 3 (về ô 09, Mất tín hiệu)
    ChoKetThuc --> ChoTung: Kết thúc lượt → người kế
  }
```

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-02/AC-yy`. Test Unit gọi hàm luật với xúc xắc truyền vào (BR-04), nên kết quả tung trong Given/When là cố định.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Phòng có Kính (vào trước) và Mực, đang chọn thứ tự | Kính tung 2+3, Mực tung 6+3 | Thứ tự chốt: Mực đi trước, rồi Kính; `phase` = `playing`; lượt là Mực ở bước `roll`; cả hai ở ô 00 (tiền đầu ván: AC-17) | YC-96 | Unit | Pass (24-12-2026) |
| AC-02 | Ngoại lệ | Ba người đang chọn thứ tự | Tung ra tổng 8, 8, 4 | Chỉ hai người tổng 8 được tung lại; người tổng 4 gửi `orderRoll` nhận `reason` = `already-rolled`; ván chưa bắt đầu tới khi phân định được người cao nhất | YC-96, Q-07 | Không (Demo) | Pass (21-12-2026) |
| AC-03 | Chính | Tới lượt Mực ở ô 36, 2.000 CR | Tung 3+2 | Mực ở ô 01, 2.250 CR (qua ô 00 nhận 250); lượt đi tiếp theo ô 01 | YC-96 | Unit | Pass (24-12-2026) |
| AC-04 | Ngoại lệ | Tới lượt Mực ở ô 35, 2.000 CR | Tung 2+3 (dừng đúng ô 00) | Mực ở ô 00, 2.250 CR | YC-96 | Không (Demo) | |
| AC-05 | Chính | Tới lượt Mực ở ô 00, chưa ra đôi lần nào | Tung 4+4 | Mực ở ô 08; vẫn lượt Mực ở bước `roll`, đếm đôi = 1; gửi `endTurn` nhận `reason` = `must-roll` | YC-06 | Unit | Pass (21-12-2026) |
| AC-06 | Chính | Tới lượt Mực ở ô 35, 2.000 CR, đã ra đôi 2 lần trong lượt này | Tung 5+5 | Mực ở ô 10, `signalLost` = true, 2.000 CR (không nhận lương dù 35 + 10 qua ô 00); bước `end`; tung tiếp nhận `reason` = `must-end-turn` | YC-06, YC-74 | Unit | Pass (24-12-2026) |
| AC-07 | Chính | Hai trình duyệt Kính và Mực, đã chọn thứ tự, tới lượt Mực | Mực tung (không đôi) rồi bấm "Kết thúc lượt" | Cả hai thấy cùng `last-roll` và vị trí của Mực; nút `roll` của Kính bật, của Mực tắt với chữ "Chờ lượt" | YC-96, YC-06 | E2E | Pass (21-12-2026) |
| AC-08 | Quyền | Đang lượt Mực | Kính gửi `roll` hoặc `endTurn` | `reason` = `not-your-turn`; `stateVersion` không đổi | Wiki mục Vai trò, BR-01 | Không (Demo) | Pass (21-12-2026) |
| AC-09 | Quyền | Phòng chỉ có Kính | Kính gửi `orderRoll` | `reason` = `not-enough-players`; không có kết quả tung | Wiki mục Vai trò | Không (Demo) | Pass (21-12-2026) |
| AC-10 | Quyền | Ván trong phòng đã bắt đầu | Người thứ ba mở trang | Người đó vào một phòng mới (không thấy Kính và Mực), đang chọn thứ tự | YC-02 | Không (Demo) | Pass (21-12-2026) |
| AC-11 | Ngoại lệ | Đang chọn thứ tự / đang chơi | Gửi `roll` khi đang chọn thứ tự, hoặc `orderRoll` khi đang chơi | `reason` = `wrong-phase` | BR-01 | Không (Demo) | Pass (21-12-2026) |
| AC-12 | Ngoại lệ | Tới lượt Mực ở bước `roll` | Gửi hai lần cùng `commandId` cho `roll` | Lần hai nhận kết quả cũ kèm `duplicate: true`; quân chỉ đi một lần, `lastRoll` không đổi | BR-02 | Không (Demo) | Pass (21-12-2026) |
| AC-13 | Trạng thái | Ba người đang chọn thứ tự, hai người đã tung | Người thứ tư vào phòng | Người thứ tư cũng phải tung; ván bắt đầu khi cả bốn có kết quả | YC-96 | Không (Demo) | Pass (21-12-2026) |
| AC-14 | Trạng thái | Tới lượt Mực, Mực mất kết nối | Kính gửi `roll` | `reason` = `not-your-turn`; Mực nối lại trong 90 giây thì vẫn đúng bước đang dở | BR-06 | Unit | Pass (23-12-2026) |
| AC-15 | Trạng thái | Mực đã tung, đang ở bước `end` | Mực tải lại trang | Vẫn thấy nút "Kết thúc lượt", không thấy nút tung | YC-06 | Không (Demo) | Pass (21-12-2026) |
| AC-16 | Trạng thái | Phòng đang chọn thứ tự | Một người mất kết nối quá 90 giây | Ghế đó bị bỏ; nếu những người còn lại (≥2) đã tung đủ thì ván bắt đầu | [Suy luận] | Không (Demo) | Pass (21-12-2026) |
| AC-17 | Chính | Bốn người vừa chốt thứ tự đi | Ván bắt đầu | Tiền đầu ván theo thứ tự đi: 2.500, 2.560, 2.620, 2.680 CR | YC-96 | Unit | Pass (24-12-2026) |
| AC-18 | Chính | Hai trình duyệt đang chọn thứ tự | Chọn xong thứ tự | Lúc chọn thấy "Đi sau thì được bù: mỗi bậc thêm 60 CR đầu ván."; chọn xong cả hai trang thấy người đi trước 2.550 CR, người đi sau 2.610 CR (đã gồm 50 CR rồng tặng ở vòng 1, CN-37), đều ở ô 00 | YC-96 | E2E | Pass (26-12-2026) |

## 4. Quy tắc riêng
- **BR-CN02-01**: Tiền đầu 1.500 CR, lương 200 CR, số đôi tối đa 3, ô Mất tín hiệu là 09. Các hằng này nằm trong `packages/rules`. (nguồn: YC-05, YC-06)
- **BR-CN02-02**: Chọn thứ tự chỉ quyết định người đi trước; các lượt sau đi vòng theo thứ tự vào phòng, bắt đầu từ người đi trước. (nguồn: [Suy luận] từ luật C1009 "chọn người đi trước", rồi đi vòng quanh bàn)
- **BR-CN02-03**: Đếm đôi về 0 khi lượt chuyển sang người khác. Lần tung đưa vào ô 09 không di chuyển quân theo số tung và không nhận lương. (nguồn: YC-06)
- **BR-CN02-04**: Người đứng thứ n trong thứ tự đi (người đi trước là 0) có 1.500 + 60 × n CR đầu ván. Đặt một lần khi chốt thứ tự; là tiền đầu ván nên không có dòng nhật ký. Ở phòng chờ và khi đang chọn thứ tự ai cũng 1.500. Người bị loại không làm đổi mức của người khác. (nguồn: YC-51, DY-07)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN02-L1**: `START_CREDITS` = 2.500, `LATER_SEAT_BONUS` = 60, `SALARY` = 250. (nguồn: YC-96)
- **BR-CN02-L2**: Ô Đảo Mất Sóng là 10, ô Bị Tóm là 30; đi vòng 39 → 00. (nguồn: YC-67, YC-74)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bảng bên, đang chọn thứ tự | Mọi người có ghế | Chữ "Đang chọn người đi trước"; câu báo người đi sau được bù 60 CR mỗi bậc (`order-bonus`); mỗi người: tổng đã tung hoặc "chưa tung"; người phải tung lại có chữ "tung lại" | Nút `order-roll` "Tung chọn thứ tự" (tắt nếu đã tung hoặc chưa đủ 2 người, kèm chữ "Chờ thêm người") | AC-01, AC-02, AC-09, AC-13 |
| Bảng bên, đang chơi | Mọi người có ghế | Danh sách người theo thứ tự lượt; người Mất tín hiệu có chữ "· mất tín hiệu" | Người tới lượt: `roll` "Tung xúc xắc" ở bước `roll`, `end-turn` "Kết thúc lượt" ở bước `end`; người khác: `roll` tắt "Chờ lượt" | AC-03, AC-05, AC-06, AC-07, AC-15 |

`data-testid` mới: `phase`, `order-roll`, `end-turn`. Giữ `status`, `players`, `player`, `position`, `roll`, `last-roll`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-07 | Bằng tổng khi chọn thứ tự | Chỉ những người cùng tổng cao nhất tung lại, lặp tới khi có một người cao nhất. [Giả định] (chờ Q-07) |
| YC-02 | Khi nào ván bắt đầu, chưa có phòng chờ | Chốt với người dùng 21-12-2026: mọi người có ghế (≥2) tung xong là bắt đầu và khoá phòng. CN-20 thay bằng nút Bắt đầu |
| YC-06 | Lượt kết thúc thế nào | Chốt với người dùng 21-12-2026: nút Kết thúc lượt |
| — | Người vào phòng đã khoá | Colyseus `lock()`; `joinOrCreate` đưa người đó sang phòng mới, không báo lỗi (quyết định của Claude) |
| — | Người Mất tín hiệu khi chưa có CN-06 | Lượt sau tung như thường, trạng thái được xoá (quyết định của Claude) |
| — | Ghế mất kết nối quá 90 giây lúc chọn thứ tự | Bỏ ghế đó để ván không treo (quyết định của Claude). Khi đang chơi giữ như CN-01 (không phá sản) |
| — | Tên `reason` mới | `wrong-phase`, `not-enough-players`, `already-rolled`, `must-roll`, `must-end-turn`, theo kiểu chữ thường gạch nối đang dùng (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. Hai quyết định để mở đã chốt với người dùng qua brainstorming ngày 21-12-2026:

**Quyết định 1: tung chọn người đi trước khi chưa có phòng chờ.**
- Đã chọn: làm ngay trong CN-02. Ván có bước `order`: khi phòng có ≥2 người, mỗi người tung một lần; người cao nhất đi trước (bằng tổng thì những người đó tung lại); mọi người có ghế đều có kết quả thì sang `playing` và khoá phòng.
- Không chọn: giữ "người vào đầu đi trước" và để việc tung thứ tự cho CN-20. Gọn hơn và không làm lại, nhưng phải chờ tới đợt B mới chơi đúng luật mở đầu.
- Hệ quả đã biết: hai người tung xong ngay thì người thứ ba tới sau vào phòng khác. CN-20 sửa bằng nút Bắt đầu.

**Quyết định 2: kết thúc lượt.**
- Đã chọn: nút Kết thúc lượt (lệnh `endTurn`). Không đôi, hoặc đôi lần ba, thì lượt sang bước `end`, chờ người chơi bấm.
- Không chọn: tự chuyển lượt ngay sau khi tung. Nhanh hơn bây giờ, nhưng CN-03 (quyết định mua) và việc xây trong lượt mình (Q-08) đều cần bước này, nên sẽ phải đổi lại.

### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules` (hàm thuần, hằng số) ← `apps/server` (gọi luật, tạo xúc xắc ngẫu nhiên, lưu state) → đồng bộ → `apps/web`. Kiểu dùng chung ở `packages/protocol`. Không có chiều phụ thuộc mới.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` tăng lên **2**.

| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `orderRoll` (mới) | `CommandBase` | `not-enough-players`, `already-rolled`, `wrong-phase`, `no-seat` | AC-01, AC-02, AC-09, AC-11, AC-13 |
| `roll` | `CommandBase` | thêm `wrong-phase`, `must-end-turn` | AC-03 → AC-06, AC-11, AC-12 |
| `endTurn` (đã khai báo, nay xử lý) | `CommandBase` | `not-your-turn`, `must-roll`, `stale-state` | AC-05, AC-07, AC-08 |

`GameSnapshot` thêm: `phase: 'order' | 'playing'`, `turnStep: 'roll' | 'end'`, `order: string[]` (sessionId theo thứ tự lượt), và mỗi người `orderRoll: number` (0 = chưa tung), `mustReroll: boolean`, `doubles: number`, `signalLost: boolean`.

### 7.3 Luật (`packages/rules`)
File mới `src/turn.ts`, xuất lại ở `src/index.ts`:
- Hằng: `START_CREDITS = 1500`, `SALARY = 200`, `MAX_DOUBLES = 3`, `SIGNAL_LOST_TILE = 9`.
- `type Dice = readonly [number, number]`.
- `resolveOrder(totals: Record<string, number>): { first: string } | { reroll: string[] }`: người duy nhất cao nhất, hoặc danh sách người cùng cao nhất phải tung lại.
- `turnOrder(seats: string[], first: string): string[]`: xoay danh sách ghế (theo thứ tự vào phòng) để `first` đứng đầu.
- `takeRoll(p: { position; credits; doubles }, dice: Dice): { position; credits; doubles; signalLost; rollAgain; passedSalary }`: đôi lần thứ `MAX_DOUBLES` thì về `SIGNAL_LOST_TILE`, không lương, `rollAgain = false`; đôi lần 1–2 thì đi và `rollAgain = true`; không đôi thì đi, `rollAgain = false`. Dùng `advance()` có sẵn.
- Không có `Math.random` trong gói này (BR-04).

### 7.4 State và lưu trữ
`GameRoom` schema thêm các trường ở 7.2. Thứ tự vào phòng lấy theo thứ tự khoá của `players` (MapSchema giữ thứ tự chèn). Chưa lưu PostgreSQL (CN-10).

### 7.5 Quyền và chống trùng
- `orderRoll`: có ghế, `phase = order`, ≥2 ghế, chưa có kết quả hoặc đang `mustReroll`.
- `roll`: người tới lượt, `phase = playing`, `turnStep = roll`, `stateVersion` khớp.
- `endTurn`: người tới lượt, `turnStep = end`, `stateVersion` khớp.
- `orderRoll` không kiểm `stateVersion`, vì nhiều người tung cùng lúc là hợp lệ `(quyết định của Claude)`; các lệnh khác giữ kiểm như CN-01.
- Mọi lệnh đi qua bảng `handled` sẵn có (BR-02).

### 7.6 Giao diện và 3D
`App.tsx`: bảng bên theo mục 5; `useGame` thêm `orderRoll()` và `endTurn()` gửi lệnh như `roll()`. Quân trên bàn không đổi (`Tokens.tsx` đọc `position` như cũ). E2E `two-players.spec.ts` sửa theo luồng mới: chọn thứ tự trước, rồi tung và Kết thúc lượt (AC-07).

### 7.7 Thư viện mới
Không.

### 7.8 Chỗ dễ sai
- Đếm đôi phải theo lượt, về 0 khi `endTurn`; không về 0 khi tung lại trong cùng lượt.
- Đôi lần ba: quân không đi theo số tung (20 + 10 không được tính qua ô 00).
- Người rời phòng lúc đang chọn thứ tự làm thay đổi điều kiện "mọi người đã tung": kiểm lại sau mỗi lần bỏ ghế.
- `stateVersion` tăng ở mọi thay đổi, kể cả mỗi lần `orderRoll`.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại: `advance()` ở `packages/rules/src/board.ts:56`; bảng `handled` và `remember()` ở `apps/server/src/GameRoom.ts:68,100`; `useGame.roll()` ở `apps/web/src/net/useGame.ts:67`; `PlayersPanel` ở `apps/web/src/App.tsx:31`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/turn.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts (Command, GameSnapshot, PROTOCOL_VERSION), apps/server/src/GameRoom.ts (roll(), onJoin, nextTurn, messages), apps/web/src/net/useGame.ts, apps/web/src/App.tsx
- Vùng ảnh hưởng: 8 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; data-testid
- Contract: đổi lệnh (orderRoll, endTurn), reason mới, GameSnapshot thêm trường; PROTOCOL_VERSION 1 → 2
- Test sẽ chạy: packages/rules/src/board.test.ts, apps/web/e2e/two-players.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Lệnh và snapshot mới, tăng `PROTOCOL_VERSION` | `apps/server/src/GameRoom.ts:4`, `apps/web/src/net/useGame.ts:3`, `apps/web/src/App.tsx:5`, `apps/web/src/board/Tokens.tsx:1` | Vừa | Sửa protocol trước, `pnpm typecheck` bắt mọi chỗ dùng |
| `roll()` đổi luồng lượt, thêm `endTurn` | `apps/server/src/GameRoom.ts:81`, `apps/web/e2e/two-players.spec.ts:17-29` | Vừa | Sửa e2e cùng nhánh (AC-07); test Unit cho `takeRoll` |
| Khoá phòng khi bắt đầu | `apps/server/src/GameRoom.ts` `onJoin`; `apps/web/src/net/useGame.ts:40,44` | Thấp | `joinOrCreate` tự sang phòng mới; e2e tải lại trang vẫn dùng `reconnect` |
| Chuyển tiền đầu và lương vào rules | `apps/server/src/GameRoom.ts:89,128` | Thấp | Dùng hằng `START_CREDITS`, `SALARY` |

## 9. Lịch sử thay đổi
- 21-12-2026: Tạo spec. Hai quyết định để mở (thời điểm chọn thứ tự, nút Kết thúc lượt) chốt với người dùng.
- 21-12-2026: ghi kết quả kiểm cuối CN (AC-14 chưa kiểm riêng).
- 23-12-2026 · DY-07: người đi sau thêm 60 CR mỗi bậc đầu ván. Sửa AC-01; thêm AC-17, AC-18, BR-CN02-04. Giao thức không đổi. Ván đang dở giữ nguyên số tiền đã có.
- 23-12-2026: Kiểm nốt case còn trống. AC-14 bằng Unit (`apps/server/src/GameRoom.test.ts`).
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-03, AC-04, AC-06, AC-17, AC-18. Thêm mục 4.1.
- 24-12-2026 · DY-26: vốn 2.500, lương 250; sửa AC-03, AC-04, AC-06, AC-17, AC-18, BR-CN02-L1.
- 26-12-2026 · DY-34: rồng tặng 50 CR ở vòng 1 (CN-37); sửa AC-18.
