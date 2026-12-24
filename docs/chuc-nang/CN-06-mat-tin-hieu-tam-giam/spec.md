# CN-06 · Mất tín hiệu (tạm giam): Spec

> Wiki: ../../wiki.md › CN-06 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (xử lý lệnh `payJail` đã khai báo, đổi state công khai và `PROTOCOL_VERSION`; chạm 4 module: rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, người đứng ô 22 Điều chuyển hay tung đôi lần thứ ba bị đưa tới ô 09 ở trạng thái Mất tín hiệu, không nhận lương, lượt kết thúc. Ở các lượt sau, người đó trả 50 CR để ra, hoặc tung tìm đôi tối đa 3 lần; trượt lần ba thì trả 50 CR và đi theo lần tung đó. Đi tới ô 09 bằng bước thường thì nghỉ an toàn. Trong lúc Mất tín hiệu vẫn thu thuê và xây được.
- **Nguồn:** YC-14, YC-15; BR-01, BR-02, BR-03, BR-04, BR-06, BR-08
- **Phụ thuộc:** CN-02 (lượt, đôi lần thứ ba đưa vào ô 09, cờ `signalLost`), CN-04 (thu thuê, trả hết số đang có khi thiếu), CN-05 (xây trong lượt mình)
- **Không làm:**
  - Dùng Thẻ thông hành để ra (YC-14 "dùng thẻ"): CN-07, khi có bộ thẻ. Lệnh `useCard` để CN-07 xử lý.
  - Thiếu 50 CR ở lần trượt thứ ba thì vào bảng trả nợ: CN-08. Tạm tới đó: trả hết số đang có, phần thiếu bỏ qua (như CN-04).
  - Giao dịch trong lúc Mất tín hiệu: CN-09.
  - Nhật ký đầy đủ (BR-08): CN-15. CN-06 hiện một dòng lý do gần nhất, như dòng thuê của CN-04.
  - Hoạt ảnh quân bị kéo về ô 09: CN-19.

## 2. Luồng chính
1. Kính đứng ô 17, tung 2 + 3 tới ô 22 Điều chuyển. Máy chủ đưa quân Kính tới ô 09, bật Mất tín hiệu, không cộng lương, lượt chuyển sang bước Kết thúc lượt (kể cả khi vừa tung đôi).
2. Mọi người thấy quân Kính ở ô 09, dòng người chơi ghi "· mất tín hiệu", và dòng `last-signal` "Kính vào Mất tín hiệu: đứng ô Điều chuyển".
3. Lượt sau của Kính, bảng bên có nút "Trả 50 CR" và nút tung ghi "Tung tìm đôi (lần 1/3)".
4. Kính bấm "Trả 50 CR": còn 1.450 CR, hết Mất tín hiệu, rồi tung như thường.
5. Nếu Kính bấm tung: ra đôi (3 + 3) thì hết Mất tín hiệu, đi 6 ô tới ô 15, không tung thêm. Không ra đôi thì ở lại ô 09, lượt kết thúc, số lần thử tăng 1. Lần thử thứ ba vẫn trượt (2 + 5) thì trả 50 CR, hết Mất tín hiệu và đi 7 ô tới ô 16.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-06/AC-yy`. Test Unit gọi hàm luật thuần (BR-04), xúc xắc truyền vào.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính ở ô 25, 2.000 CR, không Mất tín hiệu | Tung 2 + 3 (tới ô 30) | Kính ở ô 10, Mất tín hiệu, 2.000 CR (không lương), không tung tiếp | YC-74 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Kính Mất tín hiệu ở ô 10, 2.000 CR | Kính trả phí ra | 1.950 CR; hết Mất tín hiệu, số lần thử 0; vẫn ở bước tung | YC-74 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Kính Mất tín hiệu ở ô 10, đã thử 0 lần, 2.000 CR | Tung 3 + 3 | Hết Mất tín hiệu; ở ô 16; 2.000 CR; không tung tiếp | YC-74 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Kính Mất tín hiệu ở ô 10, đã thử 0 lần, 2.000 CR | Tung 1 + 2 | Vẫn Mất tín hiệu ở ô 10; số lần thử 1; 2.000 CR; không tung tiếp | YC-74 | Unit | Pass (24-12-2026) |
| AC-05 | Chính | Kính Mất tín hiệu ở ô 10, đã thử 2 lần, 2.000 CR | Tung 2 + 5 | Trả 50: 1.950 CR; hết Mất tín hiệu; ở ô 17; không tung tiếp | YC-74 | Unit | Pass (24-12-2026) |
| AC-06 | Chính | Hai trình duyệt; Kính bị đưa ra Đảo Mất Sóng (ô 10) | Cả hai nhìn; tới lượt Kính, Kính trả phí hoặc tung | Cả hai tab: quân Kính ở ô 10, `last-signal` đúng lý do; tab Kính có `pay-signal` "Trả 50 CR" và `roll` "Tung tìm đôi (lần 1/3)"; sau khi ra thì hai tab cùng thấy hết Mất tín hiệu | YC-74 | Tay | Pass (24-12-2026) |
| AC-07 | Trạng thái | Kính ở ô 04 | Tung 3 + 3 (tới ô 10) | Kính ở ô 10, không Mất tín hiệu; được tung tiếp vì ra đôi | YC-74 | Unit | Pass (24-12-2026) |
| AC-08 | Trạng thái | Kính ở ô 24, đã ra đôi 1 lần trong lượt | Tung 3 + 3 (tới ô 30) | Kính ở ô 10, Mất tín hiệu; không tung tiếp | YC-74 | Không (Demo) | |
| AC-09 | Trạng thái | Kính vào ô 10 bằng đôi lần thứ ba (CN-02) | Tới lượt sau, Kính tung | Lần tung là lần thử tìm đôi (lần 1/3), không đi như thường | YC-74 | Unit | Pass (24-12-2026) |
| AC-10 | Ngoại lệ | Kính Mất tín hiệu, 40 CR | Kính trả phí ra | `reason` = `not-enough-credits`; nút `pay-signal` tắt, chữ "Không đủ CR" | YC-74, BR-03 | Unit | Pass (23-12-2026) |
| AC-11 | Ngoại lệ | Kính không Mất tín hiệu | Kính trả phí ra | `reason` = `not-signal-lost`; không có nút `pay-signal` | YC-74 | Unit | Pass (23-12-2026) |
| AC-12 | Ngoại lệ | Kính Mất tín hiệu, đã tung trượt trong lượt này (bước `end`) | Kính trả phí ra | `reason` = `must-end-turn` | YC-74 | Không (Demo) | Pass (21-12-2026) |
| AC-13 | Ngoại lệ | Kính Mất tín hiệu, đã thử 2 lần, 30 CR | Tung 2 + 5 | Trả 30, còn 0 CR; hết Mất tín hiệu; ở ô 16; `last-signal` "Kính trượt lần thứ ba, trả 30 CR và đi tiếp · thiếu 20 CR" | YC-74, BR-03 | Không (bỏ, CN-08) | |
| AC-14 | Quyền | Tới lượt Kính, Kính Mất tín hiệu | Mực gửi `payJail` | `reason` = `not-your-turn` | Wiki mục Vai trò | Không (Demo) | Pass (21-12-2026) |
| AC-15 | Ngoại lệ | Kính Mất tín hiệu | Gửi hai lần cùng `commandId` cho `payJail` | Lần hai nhận kết quả cũ kèm `duplicate: true`; chỉ trừ 50 một lần | BR-02 | Không (Demo) | Pass (21-12-2026) |
| AC-16 | Trạng thái | Kính Mất tín hiệu, có ô 03 | Mực đứng ô 03 | Mực trả Kính 4 CR thuê như thường | YC-74 | Unit | Pass (24-12-2026) |
| AC-17 | Trạng thái | Kính Mất tín hiệu, đủ khu Chợ Tín Hiệu, bước `roll` | Kính xây ở ô 01 | Xây được (CN-05); vẫn Mất tín hiệu | YC-14 | Không (bỏ, DY-17) | |
| AC-18 | Trạng thái | Kính Mất tín hiệu, đã thử 1 lần | Kính tải lại trang (nối lại) | Thấy đúng Mất tín hiệu, "đã thử 1/3", nút "Tung tìm đôi (lần 2/3)" khi tới lượt | BR-06 | Không (Demo) | Pass (23-12-2026) |
| AC-19 | Chính | Kính 2.000 CR: đi tới ô 30; ra đôi lần thứ ba ở ô 12; lật lá Quên đóng cước ở ô 36 | Kính bấm "Đi" | Trước khi bấm: quân còn ở ô 30, 12, 36, bước `arrest`, chưa Mất tín hiệu. Bấm xong: ô 10, Mất tín hiệu, 2.000 CR, bước `end` dù vừa ra đôi | YC-88 | Unit | |
| AC-20 | Chính | Kính 2.000 CR, đang bị cai ngục chờ | Bấm "Không đi" hai lần rồi "Đi" | Còn 1.950, 1.900 CR, cai ngục vẫn chờ, mỗi lần một dòng nhật ký 50 CR; sau "Đi" ở ô 10 với 1.900 CR | YC-88, BR-08 | Unit | |
| AC-21 | Ngoại lệ | Kính 30 CR, đang bị cai ngục chờ | Bấm "Không đi" hai lần | Còn 0 CR, không nợ, không phá sản; lần sau vẫn 0 CR, cai ngục vẫn chờ | YC-88, BR-03 | Unit | |
| AC-22 | Chính | Hai trang, Kính bị cai ngục chờ | Kính bấm "Không đi" rồi "Đi" | Trang Kính có cai ngục nói "Mày đi theo tao vào tù, nhanh!", hai nút, không chỗ nào nhắc 50 CR; bấm "Không đi" thì nhân vật nói một câu có "50 CR"; bấm "Đi" thì cai ngục biến mất, Kính mất sóng. Trang Mực ghi Kính đang cãi nhau với cai ngục | YC-88 | E2E | |
| AC-23 | Ngoại lệ | Kính đang bị cai ngục chờ; lần khác thì không | Kết thúc lượt, đề nghị giao dịch; lần khác gửi `goJail`, `refuseJail` | `reason` = `must-go-jail`; lần khác `not-arrested`; CR không đổi | YC-88, BR-05 | Unit | |

**Kiểm tay AC-06** (vào ô 09 phụ thuộc xúc xắc: đứng ô 22 hay đôi lần thứ ba): chạy `pnpm dev:server`, `pnpm dev:web`, mở hai tab `?name=Kinh` và `?name=Muc`, chơi tới khi một người bị đưa vào ô 09 (mỗi lượt khoảng 1/10 khả năng đứng ô 22). Trên cả hai tab: quân ở ô 09, dòng người chơi có "· mất tín hiệu", dòng `last-signal` đúng lý do. Tới lượt người đó: có nút "Trả 50 CR" và "Tung tìm đôi (lần 1/3)". Thử một lần trả phí và một lần tung (ván khác nếu cần), hai tab cùng thấy kết quả.

## 4. Quy tắc riêng
- **BR-CN06-01**: Phí ra khỏi Mất tín hiệu 50 CR; tối đa 3 lần thử tung đôi. (nguồn: YC-14)
- **BR-CN06-02**: Đứng ô 22 Điều chuyển, hoặc tung đôi lần thứ ba trong một lượt: quân tới ô 09, bật Mất tín hiệu, số lần thử 0, không nhận lương, lượt chuyển sang bước Kết thúc lượt dù vừa ra đôi. Đi tới ô 09 bằng bước thường thì không bị gì. (nguồn: YC-14, YC-15)
- **BR-CN06-03**: Đang Mất tín hiệu, ở bước `roll` của lượt mình: trả phí (cần ≥ 50 CR) thì hết Mất tín hiệu rồi tung như thường; hoặc tung tìm đôi: ra đôi thì hết Mất tín hiệu, đi theo tổng, xử lý ô, không tung tiếp; trượt lần 1, 2 thì ở lại, số lần thử tăng, lượt chuyển sang Kết thúc lượt; trượt lần 3 thì trả 50 CR, hết Mất tín hiệu, đi theo tổng và xử lý ô. (nguồn: YC-14)
- **BR-CN06-04**: Trượt lần 3 mà dưới 50 CR: trả hết số đang có, phần thiếu bỏ qua, tạm tới CN-08. (nguồn: BR-03; [Suy luận] theo cách CN-04 đã chốt cho thuê thiếu)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN06-L1**: Ô 09 và 22 trong BR-CN06-02 đổi thành ô 10 Đảo Mất Sóng và ô 30 Bị Tóm. Phí, số lần thử và cách ra giữ nguyên. (nguồn: YC-74)
- **BR-CN06-L2**: Đang Mất tín hiệu thì không đi nên không xây được; vẫn thu thuê và vẫn được đề nghị giao dịch. (nguồn: YC-69, YC-74)

### 4.2 Cai ngục (DY-21)
- **BR-CN06-M1**: Cả ba cách bị đưa ra ô 10 (ô 30, đôi lần thứ ba, lá Quên đóng cước) đều dừng ở bước `arrest`: quân còn ở chỗ bị bắt, chưa Mất tín hiệu. "Đi" thì làm như BR-CN06-02. (nguồn: YC-88)
- **BR-CN06-M2**: "Không đi" mất 50 CR cho ngân hàng, lần nào cũng vậy. Dưới 50 CR thì mất hết số đang có, không thành nợ; 0 CR thì không mất gì thêm. (nguồn: YC-88; phần thiếu tiền là quyết định của Claude, để trò đùa không làm ai phá sản)
- **BR-CN06-M3**: Màn hình không nói trước chuyện mất tiền. (nguồn: YC-88)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Dòng người chơi (`player`) | Mọi người | Thêm " · mất tín hiệu" và " · đã thử N/3" khi N > 0 | — | AC-06, AC-18 |
| Nút `pay-signal` | Người tới lượt đang Mất tín hiệu, bước `roll` | "Trả 50 CR"; dưới 50 CR thì tắt, chữ "Không đủ CR" | Gửi `payJail` | AC-02, AC-06, AC-10 |
| Nút `roll` | Người tới lượt | Đang Mất tín hiệu: "Tung tìm đôi (lần N/3)" với N = số lần thử + 1 | Gửi `roll` | AC-03 → AC-06, AC-18 |
| Màn cai ngục `arrest` | Người tới lượt, bước `arrest` | Cai ngục và câu nói; hai nút `refuse-jail` "Không đi", `go-jail` "Đi"; sau mỗi lần không đi, chân dung của mình nói một câu (`arrest-speech`) | Gửi `refuseJail`, `goJail` | AC-22 |
| Dòng `last-signal` | Mọi người | Lần vào hay ra gần nhất: "Kính vào Mất tín hiệu: đứng ô Điều chuyển", "Kính vào Mất tín hiệu: đôi lần thứ ba", "Kính trả 50 CR, ra khỏi Mất tín hiệu", "Kính tung đôi, ra khỏi Mất tín hiệu", "Kính chưa ra được (đã thử 1/3)", "Kính trượt lần thứ ba, trả 50 CR và đi tiếp" (thêm " · thiếu N CR" khi thiếu) | — | AC-06, AC-13 |
| Bàn 3D | Mọi người | Quân ở ô 09 (đã có từ CN-02) | — | AC-06 |

`data-testid` mới: `pay-signal`, `last-signal`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-14 | Trả phí lúc nào | Chỉ ở bước `roll` của lượt mình, trước khi tung (quyết định của Claude, theo C1009) |
| YC-14 | Ra bằng đôi có tính vào chuỗi đôi của lượt không | Không: ra bằng đôi thì đi rồi xử lý ô, không tung tiếp, chuỗi đôi về 0 (quyết định của Claude, theo C1009 "Đôi để ra tù cho phép đi ngay, không tung thêm") |
| YC-14 | Trả phí xong ra đôi | Tung như thường: ra đôi được tung tiếp (quyết định của Claude, theo C1009) |
| YC-15 | Đứng ô 22 bằng đôi | Vẫn bị đưa vào ô 09 và hết lượt (quyết định của Claude, theo C1009 "Vào thẳng tù thì kết thúc lượt") |
| BR-CN06-04 | Thiếu 50 CR ở lần trượt thứ ba | Trả hết số đang có, tạm tới CN-08 (quyết định của Claude, như BR-CN04-04) |
| BR-08 | Nhật ký lý do quân đổi vị trí | Một dòng `last-signal` cho lần vào hay ra gần nhất; nhật ký đầy đủ ở CN-15 (quyết định của Claude) |
| — | Tên `reason` mới | `not-signal-lost` (quyết định của Claude) |
| — | Kiểm luồng chính trên trình duyệt | `Tay` như AC-04 của CN-05: vào ô 09 phụ thuộc xúc xắc nên không viết E2E (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. Không có quyết định thiết kế để mở: phí 50 CR và 3 lần thử có trong YC-14; cách hiện theo mẫu đã dùng (nút ở bảng bên như mua lô, dòng lý do như `last-rent`); thiếu tiền theo cách CN-04 đã chốt.

### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules` (luật vào và ra Mất tín hiệu) ← `apps/server` (lệnh `payJail`, `roll` khi Mất tín hiệu, ô 22) → đồng bộ → `apps/web` (nút trả phí, chữ nút tung, dòng lý do). Không có chiều phụ thuộc mới.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` tăng lên **6**. `payJail` đã khai báo, nay xử lý.

| Lệnh | Payload | `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `payJail` | `CommandBase` | `bad-command`, `wrong-phase`, `not-your-turn`, `stale-state`, `must-decide`, `auction-running`, `must-end-turn`, `not-signal-lost`, `not-enough-credits` | AC-02, AC-10 → AC-12, AC-14, AC-15 |
| `roll` (đổi) | như cũ | như cũ | AC-01, AC-03 → AC-05, AC-07 → AC-09, AC-13 |

Người chơi trong `GameSnapshot` thêm `signalTries: number` (0–2). `GameSnapshot` thêm `lastSignal: { player: string; reason: 'transfer' | 'triple-double' | 'paid' | 'double' | 'failed' | 'forced'; tries: number; paid: number; fee: number }` (`player` rỗng là chưa có; `fee − paid` là phần thiếu).

### 7.3 Luật (`packages/rules`)
- File mới `src/signal.ts`: `SIGNAL_FEE = 50`, `MAX_SIGNAL_TRIES = 3`, `TRANSFER_TILE = 22`.
- `payToLeave(credits: number): { ok: true; credits: number } | { ok: false; reason: 'not-enough-credits' }`.
- `rollWhileLost(p: { position: number; credits: number; tries: number }, dice: Dice): { released: boolean; reason: 'double' | 'failed' | 'forced'; position: number; credits: number; tries: number; paid: number; passedSalary: boolean }`: ra đôi thì đi; trượt lần 1, 2 thì ở lại, `tries + 1`; trượt lần 3 thì trả (`payRent`-kiểu: trả hết số đang có), đi theo tổng.
- `turn.ts` `takeRoll`: đứng ô `TRANSFER_TILE` thì như đôi lần thứ ba: `position` 09, `signalLost` true, `rollAgain` false, không cộng lương; thêm `reason?: 'transfer' | 'triple-double'` vào `TurnRoll` khi bị đưa vào.

### 7.4 State và lưu trữ
Schema `PlayerState` thêm `signalTries: t.uint8()`. Schema con mới `SignalState { player: t.string(), reason: t.string(), tries: t.uint8(), paid: t.uint32(), fee: t.uint32() }`, `GameState.lastSignal` khởi tạo `player` rỗng. Bỏ dòng tạm "người Mất tín hiệu tung như thường" ở `GameRoom.roll`. Chưa lưu PostgreSQL (CN-10).

### 7.5 Quyền và chống trùng
`payJail`: `checkTurn` (`wrong-phase`, `not-your-turn`, `stale-state`), `pendingDecision` (`must-decide`, `auction-running`), bước khác `roll` thì `must-end-turn`, không Mất tín hiệu thì `not-signal-lost`, rồi `payToLeave`. Đi qua bảng `handled` (BR-02). `roll` khi Mất tín hiệu dùng `rollWhileLost`; ra được thì xử lý ô như lần tung thường (mua, đấu giá, thu thuê, ô 22).

### 7.6 Giao diện và 3D
- `useGame`: thêm `payJail()`.
- `App.tsx`: nút `pay-signal`, chữ nút `roll` khi Mất tín hiệu, dòng `last-signal`, " · đã thử N/3" ở dòng người chơi, theo mục 5.
- Bàn 3D: không đổi (quân đã đứng theo `position`). Skill chuyên môn: không cần.

### 7.7 Thư viện mới
Không.

### 7.8 Chỗ dễ sai
- Ra bằng đôi: không tung tiếp, và chuỗi đôi (`doubles`) về 0, không cộng vào đôi lần thứ ba.
- Trượt lần 3 rồi đi tới ô 22: không xảy ra, vì từ ô 09 tối đa 12 bước chỉ tới ô 21 (xem mục 9).
- Lương: đi từ ô 22 về 09 không qua ô 00, không cộng lương; đi từ ô 09 sau khi ra chỉ cộng lương nếu qua ô 00 thật.
- `rollAgainAfterDecision` của máy chủ phải là false sau khi ra bằng đôi, kể cả khi ô đứng mở bước mua hay đấu giá.
- `lastSignal` chỉ đổi khi có vào hay ra, không đổi ở lượt tung thường.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại: `takeRoll`, `SIGNAL_LOST_TILE`, `Dice` ở `packages/rules/src/turn.ts`; `payRent` ở `packages/rules/src/rent.ts`; cờ `signalLost` ở `apps/server/src/GameRoom.ts:47`; `roll` ở `apps/server/src/GameRoom.ts:300` (dòng tạm `:307–308`); `checkTurn`, `pendingDecision`, `finishLanding`; lệnh `payJail` đã khai báo ở `packages/protocol/src/index.ts:27`; chữ " · mất tín hiệu" ở `apps/web/src/App.tsx:273`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/turn.ts (takeRoll, TurnRoll), packages/rules/src/signal.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts (GameSnapshot, PROTOCOL_VERSION), apps/server/src/GameRoom.ts (PlayerState, roll :300, messages), apps/web/src/net/useGame.ts, apps/web/src/App.tsx
- Vùng ảnh hưởng: 9 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-04, CN-05, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; luật lượt (turn.ts); data-testid
- Contract: xử lý lệnh payJail, reason mới not-signal-lost; người chơi thêm signalTries; GameSnapshot thêm lastSignal; PROTOCOL_VERSION 5 → 6
- Test sẽ chạy: packages/rules/src/turn.test.ts, packages/rules/src/board.test.ts, packages/rules/src/rent.test.ts, packages/rules/src/build.test.ts, packages/rules/src/auction.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| `takeRoll` đưa ô 22 vào ô 09 | `apps/server/src/GameRoom.ts:310` (`roll`), `packages/rules/src/turn.test.ts` | Vừa | Test CN-02 chạy lại không sửa Then; AC-01, AC-08 |
| `roll` rẽ nhánh khi Mất tín hiệu | `apps/server/src/GameRoom.ts:300` | Vừa | Luật trong `rollWhileLost` thuần; chạy thử hai client như CN-05 |
| Thêm trường vào state công khai | `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`, `apps/web/src/main.tsx` | Vừa | `PROTOCOL_VERSION` 6; `pnpm typecheck` |
| e2e cũ có thể gặp Mất tín hiệu | `apps/web/e2e/rent.spec.ts`, `auction.spec.ts` | Thấp | Nút `roll` vẫn là nút tung khi Mất tín hiệu; chạy e2e cuối phase |

## 9. Lịch sử thay đổi
- 21-12-2026: Tạo spec. Không có quyết định thiết kế để mở.
- 21-12-2026: Lúc làm P1.1 thấy mục 7.8 "trượt lần 3 rồi đi tới ô 22" không xảy ra được (từ ô 09 tối đa 12 bước, tới ô 22 cần 13); không viết code cho trường hợp này.
- 21-12-2026: Kết quả lúc hoàn tất. AC-01 → 05 bằng Unit; AC-06 kiểm tay trên hai trang Edge (vào do ô 22, tới lượt có "Trả 50 CR" và "Tung tìm đôi (lần 1/3)", trả phí, trượt "đã thử 2/3", trượt lần ba trả 50 và đi). AC-08, 12, 14, 15 thấy qua hai client thật (đứng ô 22 bằng đôi 3 + 3 vẫn hết lượt; `must-end-turn`; `not-your-turn`; gửi trùng chỉ trừ 50 một lần). Chưa ghi: AC-07 (9 lần tới ô 09 bằng bước thường không bị Mất tín hiệu, nhưng chưa đối chiếu phần "được tung tiếp"), AC-09 (vào bằng đôi lần thứ ba đã gặp 1 lần, chưa ghi riêng lần tung sau đó), AC-10, AC-11 (`not-signal-lost` đúng ở máy chủ, chưa thấy chữ trên nút), AC-13 (chưa gặp trượt lần ba khi thiếu CR), AC-16 (chủ Mất tín hiệu được thu thuê 10 lần, chưa gặp đúng ô 02), AC-17, AC-18.
- 21-12-2026: CN-08 thay cách tạm "trả hết số đang có" bằng bảng trả nợ (BR-CN08-05): AC-13 ghi `Không (bỏ, CN-08)`.
- 23-12-2026: Kiểm nốt case còn trống. AC-07, AC-09, AC-10, AC-11, AC-16, AC-17 bằng Unit (`apps/server/src/GameRoom.test.ts`). AC-18 trên trang thật với máy chủ thật.
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-16; bỏ AC-17. Thêm mục 4.1.
- 24-12-2026 · DY-21: thêm AC-19 đến AC-23 và mục 4.2 (cai ngục).
