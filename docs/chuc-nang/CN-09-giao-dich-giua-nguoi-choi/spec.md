# CN-09 · Giao dịch giữa người chơi: Spec

> Wiki: ../../wiki.md › CN-09 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (thêm bốn lệnh, trường state công khai `trade`, `lastTrade`, hẹn giờ ở máy chủ; chạm 4 module: rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, trong lượt mình người chơi gửi được một đề nghị đổi lô, phà, CR và Thẻ thông hành với một người khác. Người được đề nghị đồng ý thì mọi thứ chuyển ngay một lần; từ chối, người đề nghị huỷ, hay hết 30 giây thì không có gì đổi. Lô trong khu còn công trình không đưa vào giao dịch được.
- **Nguồn:** YC-18; BR-01, BR-02, BR-03, BR-05, BR-06, BR-09; Q-08 (chỉ trong lượt mình, cả khi đang trả nợ), Q-14 (gồm lô, phà, CR, Thẻ thông hành; không hứa trả sau)
- **Phụ thuộc:** CN-03 (chủ lô), CN-05 (công trình, khu), CN-07 (Thẻ thông hành), CN-08 (thế chấp, nợ, phá sản)
- **Không làm:**
  - Hứa trả sau, trả góp, chia thuê: Q-14 chốt không có.
  - Chuyển riêng một căn nhà: YC-18 cấm; muốn đổi lô thì bán hết công trình trong khu trước (CN-08).
  - Đề nghị giữa hai người mà không ai đang tới lượt, hay nhiều đề nghị cùng lúc.
  - Nhật ký giao dịch đầy đủ, âm thanh: CN-15, CN-19. CN-09 hiện một dòng cho lần giao dịch gần nhất.
  - Bot trả lời đề nghị: CN-13.

## 2. Luồng chính
1. Trong lượt mình (bước `roll`, `end` hoặc `debt`), Kính mở mục "Giao dịch": chọn Mực, tích "Phòng Thư" bên đưa, nhập 50 CR bên đưa, tích "Phà Đông" bên lấy, bấm "Gửi đề nghị".
2. Máy chủ kiểm đề nghị, ghi `trade` vào state và hẹn 30 giây. Mọi người thấy "Kinh đề nghị Muc: đưa Phòng Thư, 50 CR · lấy Phà Đông · còn 30 giây". Trong lúc chờ Kính không tung, không kết thúc lượt, không đổi tài sản; Kính có nút "Huỷ đề nghị".
3. Mực bấm "Đồng ý": Phòng Thư về Mực (nếu đang thế chấp thì vẫn thế chấp), Phà Đông về Kính, Kính −50 CR, Mực +50 CR. Mọi người thấy "Muc đồng ý giao dịch với Kinh". Kính đi tiếp bước đang dở.
4. Mực bấm "Từ chối", Kính huỷ, hoặc hết 30 giây: không có gì đổi; dòng gần nhất ghi lý do; Kính đi tiếp.
5. Kính đang trả nợ: đề nghị lấy CR của Mực được đồng ý mà đủ trả thì máy chủ tự trả nợ như CN-08.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-09/AC-yy`. Test Unit gọi hàm luật thuần (BR-04).

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính 200 CR có ô 09; Mực 100 CR có bến xe 05 | Kính đưa 09 và 50 CR, lấy 05; Mực đồng ý | `checkTrade` hợp lệ; sau `applyTrade`: ô 09 của Mực, ô 05 của Kính, Kính 150, Mực 150 | YC-80, Q-14 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Kính có ô 14 cấp 1 | Kính đưa ô 14, Mực đồng ý | Ô 14 của Mực, vẫn cấp 1; không ai trả thêm phí | YC-80, Q-20 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Ô 08 của Kính đang thế chấp | Kính đưa 08 cho Mực, Mực đồng ý | Ô 08 của Mực, vẫn thế chấp; không ai trả phí | Q-14, BR-09 | Không (bỏ, DY-17) | |
| AC-04 | Chính | Kính giữ một Thẻ thông hành | Kính đưa thẻ đó lấy 20 CR, Mực đồng ý | Thẻ chuyển sang Mực, Kính +20, Mực −20 | Q-14 | Unit | Pass (21-12-2026) |
| AC-05 | Chính | Kính 30 CR; ô 06 vô chủ; Kính không giữ thẻ | Kính đưa 50 CR / đưa ô 06 / đưa thẻ `pass-1`; hoặc lấy 500 CR khi Mực có 100 | `not-enough-credits` / `not-owner` / `no-card` / `not-enough-credits` | BR-03, Q-14 | Unit | Pass (21-12-2026) |
| AC-06 | Chính | Hai bên | Đề nghị không có gì cả hai bên; gửi cho chính mình; gửi cho người đã phá sản; một ô ghi hai lần; CR âm hoặc lẻ | `reason` = `bad-trade` | BR-01 | Unit | Pass (21-12-2026) |
| AC-07 | Chính | Hai trình duyệt, đang chơi | Kính gửi đề nghị, Mực đồng ý; lần sau Mực từ chối; lần sau nữa để hết 30 giây | Hai trang cùng thấy dòng đề nghị, rồi dòng kết quả; tài sản và CR đổi đúng một lần | YC-80, Q-08 | Tay | Pass (21-12-2026) |
| AC-08 | Quyền | Tới lượt Kính | Mực gửi đề nghị | `reason` = `not-your-turn` | Q-08 | Không (Demo) | Pass (21-12-2026) |
| AC-09 | Trạng thái | Bước `buy`, `build`, `takeover` hoặc `festival` | Kính gửi đề nghị | `must-decide`; riêng bước `festival` là `must-pick-festival` | Q-08 | Unit | Pass (24-12-2026) |
| AC-10 | Trạng thái | Đề nghị của Kính đang chờ | Kính gửi `roll`, `endTurn`, `payDebt`, `payJail`, `useCard`, hay đề nghị thứ hai | `reason` = `trade-pending` | [Suy luận] | Không (Demo) | |
| AC-11 | Trạng thái | Đề nghị đang chờ | Hết 30 giây | Đề nghị bỏ, không gì đổi; "Đề nghị của Kinh hết giờ"; Kính làm tiếp được | Q-14 | Không (Demo) | Pass (21-12-2026) |
| AC-12 | Trạng thái | Đề nghị đang chờ | Kính huỷ | Không gì đổi; "Kinh huỷ đề nghị" | [Suy luận] | Không (Demo) | Pass (21-12-2026) |
| AC-13 | Trạng thái | Đề nghị đang chờ | Mực từ chối | Không gì đổi; "Muc từ chối giao dịch với Kinh" | YC-80 | Không (Demo) | Pass (21-12-2026) |
| AC-14 | Quyền | Ba người, đề nghị Kính → Mực đang chờ | Song đồng ý / từ chối; Mực huỷ; ai đó gửi `tradeId` cũ | `not-trade-target` / `not-trade-target` / `not-trade-owner` / `no-trade` | Wiki mục Vai trò | Không (Demo) | Pass (21-12-2026) |
| AC-15 | Trạng thái | Kính đang nợ Mực 100, có 80 CR và bến xe 05 | Kính đưa ô 05 lấy 30 CR của Mực, Mực đồng ý | Kính có 110 CR, máy chủ tự trả nợ: Kính còn 10, Mực −30 +100; hết nợ | Q-08, BR-05 | Unit | Pass (24-12-2026) |
| AC-16 | Trạng thái | Đề nghị đang chờ, Mực mất kết nối | Mực mở lại trang trong 30 giây | Mực thấy đề nghị và trả lời được; không mở lại thì hết giờ như AC-11; không ai phá sản | BR-06 | Không (Demo) | Pass (23-12-2026) |
| AC-17 | Ngoại lệ | Mực gửi `acceptTrade` | Gửi lại cùng `commandId` | Lần hai nhận kết quả cũ, `duplicate: true`; tài sản và CR chuyển một lần | BR-02 | Không (Demo) | Pass (21-12-2026) |
| AC-18 | Ngoại lệ | Đề nghị đang chờ | Tài sản đổi trước lúc đồng ý (không xảy ra trong luồng thường vì Kính bị khoá) | Máy chủ kiểm lại khi đồng ý; không hợp lệ thì `reason` = `trade-invalid`, đề nghị bỏ, không gì đổi | BR-01 | Unit | Pass (23-12-2026) |
| AC-19 | Chính | Kính đưa ô 14 cấp 1 và 600 CR, lấy ô 27 cấp 2 và ô 26 của Mực | Nhìn màn Giao dịch, 390 × 844 | Mỗi dòng ghi số nhà và tiền đã bỏ ra: Phố Tan Ca "1 nhà, 260 CR", Phố Bóc Phốt "2 nhà, 560 CR"; có câu "Nhà đi theo đất." | YC-80, YC-85 | E2E | Pass (24-12-2026) |

**Kiểm tay** (chỉ AC có "Kiểm bằng" là `Tay`):
- AC-07: hai trang Edge `?name=Kinh`, `?name=Muc`, chơi tới khi Kính có lô và Mực có lô hay phà. 1. Trong lượt Kính, mục "Giao dịch" chọn Mực, đưa một lô và 50 CR, lấy một ô của Mực, gửi; hai trang thấy `trade-offer`. 2. Mực bấm Đồng ý; dòng người chơi hai bên đổi ô và CR. 3. Gửi đề nghị khác, Mực Từ chối. 4. Gửi đề nghị khác, chờ 30 giây. Bằng chứng: ảnh chụp hai trang ở mỗi bước.

## 4. Quy tắc riêng
- **BR-CN09-01**: Một đề nghị gồm hai bên đưa và lấy, mỗi bên là danh sách ô (lô, phà), số CR (số nguyên ≥ 0) và danh sách Thẻ thông hành. Mọi thứ chuyển ngay khi đồng ý, không hứa trả sau. (nguồn: Q-14 A)
- **BR-CN09-02**: Lô thuộc khu còn công trình không đưa vào được, ở cả hai bên. Phà luôn đưa được. (nguồn: YC-18)
- **BR-CN09-03**: Lô, phà đang thế chấp chuyển nguyên trạng, không phí; người nhận muốn thu thuê thì tự chuộc. (nguồn: quyết định thiết kế 21-12-2026, mục 7)
- **BR-CN09-04**: Chỉ người đang tới lượt gửi đề nghị, ở bước `roll`, `end` hoặc `debt`; cho một người khác chưa phá sản. Mỗi lúc một đề nghị. (nguồn: Q-08 A)
- **BR-CN09-05**: Đề nghị chờ tối đa 30 giây. Trong lúc chờ người đề nghị chỉ huỷ được, mọi lệnh khác của họ nhận `trade-pending`. Hết giờ tính là từ chối. (nguồn: quyết định thiết kế 21-12-2026, mục 7)
- **BR-CN09-06**: Đồng ý thì máy chủ kiểm lại cả đề nghị với tài sản hiện tại rồi mới chuyển, trong một lần. Người đề nghị đang nợ mà đủ CR sau giao dịch thì tự trả nợ (CN-08). (nguồn: BR-01, BR-05)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN09-L1**: Đất có nhà chuyển kèm nhà, thay BR-CN09-02; BR-CN09-03 (thế chấp) hết hiệu lực. (nguồn: YC-80, Q-20)
- **BR-CN09-L2**: Hội chợ ở lại ô đất khi ô đổi chủ. (nguồn: BR-CN26-04)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Mục "Giao dịch" (`trade-panel`) | Người đang tới lượt, bước `roll`/`end`/`debt`, không có đề nghị chờ | Chọn người (`trade-to`); hai cột "Đưa" / "Lấy": mỗi lô, phà, thẻ một ô tích (`trade-give`, `trade-get`), ô nhập CR (`trade-give-credits`, `trade-get-credits`); ô thuộc khu còn công trình bị tắt kèm "Khu còn nhà" | "Gửi đề nghị" (`propose-trade`) | AC-01–06 |
| Dòng đề nghị (`trade-offer`) | Mọi người | "Kinh đề nghị Muc: đưa Phòng Thư, 50 CR · lấy Phà Đông · còn 30 giây" | Người được đề nghị: "Đồng ý" (`accept-trade`), "Từ chối" (`decline-trade`); người đề nghị: "Huỷ đề nghị" (`cancel-trade`) | AC-07, 11–14 |
| Dòng giao dịch gần nhất (`last-trade`) | Mọi người | "Muc đồng ý giao dịch với Kinh" / "Muc từ chối giao dịch với Kinh" / "Kinh huỷ đề nghị" / "Đề nghị của Kinh hết giờ" / "Giao dịch của Kinh không còn hợp lệ" | — | AC-07, 11–13, 18 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-14 | Giao dịch gồm gì, có hứa trả sau không | A (21-12-2026): lô, phà, CR, Thẻ thông hành; không hứa trả sau |
| Q-08 | Khi nào được đề nghị | Đã chốt A: trong lượt mình, cả khi đang trả nợ |
| YC-18 | "Muốn giao dịch một đường phố, bán hết công trình trong nhóm" | Áp cho lô ở cả hai bên đề nghị |
| [Suy luận] | Đề nghị không có gì ở bên lấy (tặng) | Cho phép, miễn tổng hai bên không rỗng (quyết định của Claude) |
| [Suy luận] | Đổi khoá lượt sang người được đề nghị | Không: người được đề nghị chỉ gửi `acceptTrade`/`declineTrade`; lượt vẫn của người đề nghị (quyết định của Claude) |
| [Suy luận] | Lệnh, `reason`, tên trường state | Như mục 7.2, 7.4 (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Ba quyết định để mở chốt với người dùng ngày 21-12-2026:
1. **Gồm gì (Q-14):** lô, phà, CR, Thẻ thông hành. Không chọn "chỉ lô, phà, CR" vì thẻ có giá trị, cho đổi thì giao dịch linh hoạt hơn mà chi phí thêm nhỏ (thẻ đã là danh sách mã trong `players[].cards`).
2. **Lô thế chấp:** chuyển nguyên trạng, không phí. Không chọn "phí 10% ngay" vì thêm một khoản phải tính và hiện; không chọn "cấm" vì làm người đang kẹt tiền khó thoát. Cách này khớp CN-08 (phá sản về người chơi cũng chuyển lô vẫn thế chấp).
3. **Vòng đời:** một đề nghị, chờ 30 giây, khoá lượt người đề nghị. Không chọn "không khoá, huỷ khi hết lượt" vì tài sản có thể đổi giữa lúc chờ, và không có đồng hồ thì người được đề nghị làm treo được đề nghị.

### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules/src/trade.ts` (mới, hàm thuần) ← `apps/server/src/GameRoom.ts` (lệnh, hẹn giờ) → state Colyseus → `apps/web` (`useGame`, `App.tsx`). Web dùng lại `checkTrade` để tắt nút và hiện lý do.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` 8 → 9.

| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `proposeTrade` | `{ to, give: { tiles, credits, cards }, get: { tiles, credits, cards } }` (`tiles` số nguyên 0–23, tối đa 24; `credits` số nguyên ≥ 0; `cards` mã 1–32 ký tự) | ok / `not-your-turn`, `must-decide`, `auction-running`, `must-roll`… như CN-08 / `trade-pending` / `bad-trade` / `not-owner` / `has-buildings` / `not-enough-credits` / `no-card` | AC-01–06, 08–10 |
| `acceptTrade` | `{ tradeId }` | ok / `no-trade` / `not-trade-target` / `trade-invalid` | AC-01, 14, 15, 17, 18 |
| `declineTrade` | `{ tradeId }` | ok / `no-trade` / `not-trade-target` | AC-13, 14 |
| `cancelTrade` | `{ tradeId }` | ok / `no-trade` / `not-trade-owner` | AC-12, 14 |

`acceptTrade`, `declineTrade` không kiểm `stateVersion` và không cần tới lượt (người được đề nghị không phải người đang tới lượt), như `bid`.

### 7.3 Luật (`packages/rules`)
```ts
type TradeSide = { tiles: number[]; credits: number; cards: string[] }
type TradeOffer = { from: string; to: string; give: TradeSide; get: TradeSide }
type TradeAssets = { owners; levels; mortgaged; credits: Record<string, number>; cards: Record<string, string[]>; active: string[] }
checkTrade(offer, assets) → { ok: true } | { ok: false; reason: 'bad-trade' | 'not-owner' | 'has-buildings' | 'not-enough-credits' | 'no-card' }
applyTrade(offer, assets) → { owners, credits, cards }   // mortgaged, levels không đổi
```
`bad-trade`: `from === to`, `to` không trong `active`, cả hai bên rỗng, ô trùng, CR không phải số nguyên ≥ 0, thẻ không phải Thẻ thông hành. Thứ tự kiểm: `bad-trade` → `not-owner` → `has-buildings` → `no-card` → `not-enough-credits`.

### 7.4 State và lưu trữ
- `trade: { id, from, to, giveTiles, giveCredits, giveCards, getTiles, getCredits, getCards, deadline }`; `id` rỗng là không có đề nghị.
- `lastTrade: { id, from, to, result: '' | 'accepted' | 'declined' | 'cancelled' | 'expired' | 'invalid' }`.
- Hẹn giờ `clock.setTimeout` 30 giây, chỉ chốt theo `trade.id` (như đấu giá). Chưa lưu PostgreSQL (CN-10).

### 7.5 Quyền và chống trùng
- `proposeTrade`: `checkTurn` rồi `pendingDecision(true)` như lệnh tài sản; thêm `trade-pending` khi đã có đề nghị.
- Khi `trade.id` khác rỗng: mọi lệnh của người đang tới lượt trừ `cancelTrade` nhận `trade-pending` (kiểm ngay sau `checkTurn`).
- Chống trùng dùng `handled` sẵn có (BR-02).

### 7.6 Giao diện và 3D
`TradePanel` và dòng `trade-offer`, `last-trade` trong `App.tsx`; `useGame` thêm `proposeTrade`, `acceptTrade`, `declineTrade`, `cancelTrade`. Đồng hồ đếm theo `trade.deadline`. Không có phần 3D (vạch chủ lô tự đổi theo `owners`).

### 7.7 Thư viện mới
Không.

### 7.8 Chỗ dễ sai
- Hẹn giờ chạy sau khi đề nghị đã chốt: so `trade.id` trước khi chốt.
- Đồng ý khi người đề nghị đang nợ: sau `applyTrade` gọi `trySettleDebt`.
- Hai lệnh `acceptTrade` và `cancelTrade` tới gần nhau: lệnh tới sau nhận `no-trade`.
- Thẻ chuyển người giữ: `players[].cards` là `ArraySchema`, phải xoá và thêm đúng mã.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: `checkTurn`, `pendingDecision(true)`, `checkAssetTurn` (`apps/server/src/GameRoom.ts:394`, `:564`), `trySettleDebt` (`:506`), mẫu hẹn giờ đấu giá; `holdings()`/`applyHoldings()`; `AssetPanel` (`apps/web/src/App.tsx:347`) làm mẫu cho `TradePanel`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/trade.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts, apps/server/src/GameRoom.ts (messages :274, pendingDecision :394, checkAssetTurn :564), apps/web/src/net/useGame.ts, apps/web/src/App.tsx
- Vùng ảnh hưởng: 9 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-02 … CN-08 (GameRoom, App, giao thức)
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; data-testid
- Contract: đổi: lệnh proposeTrade, acceptTrade, declineTrade, cancelTrade; reason trade-pending, bad-trade, no-trade, not-trade-target, not-trade-owner, trade-invalid; trade, lastTrade; PROTOCOL_VERSION 8 → 9
- Test sẽ chạy: packages/rules/src/*.test.ts, apps/web/e2e/*.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Khoá lệnh khi có đề nghị chờ | `apps/server/src/GameRoom.ts:274` (mọi handler) | Vừa | Kiểm một chỗ ngay sau `checkTurn`; chạy thử bằng client thật |
| Chuyển lô, CR, thẻ một lần | `GameRoom.ts` `applyHoldings`, `players[].cards` | Cao (tiền, chủ lô) | Hàm thuần `applyTrade` có test Unit; chạy thử kiểm CR không âm, tổng CR không đổi |
| Giao thức bản 9 | `packages/protocol/src/index.ts`, `useGame.ts`, `App.tsx` | Vừa | Typecheck cả repo; e2e cũ phải xanh |

## 9. Lịch sử thay đổi
- 21-12-2026: Tạo spec. Ba quyết định để mở (gồm gì Q-14, lô thế chấp, vòng đời đề nghị) chốt với người dùng, đều theo phương án đề xuất.
- 21-12-2026: Hoàn tất CN-09. AC-01..06 qua test Unit; AC-07 kiểm tay trên hai trang Edge (đồng ý, từ chối, hết giờ); AC-08, 10–14, 17 thấy khi chạy thử ba client thật. AC-15 (đổi để trả nợ) chưa gặp khi chạy thử.
- 23-12-2026: Kiểm nốt case còn trống. AC-09, AC-15, AC-18 bằng Unit (`apps/server/src/GameRoom.test.ts`). AC-16 trên trang thật với máy chủ thật.
- 24-12-2026 · DY-17, DY-19: thêm AC-19; sửa AC-01, AC-02, AC-09, AC-10, AC-15; bỏ AC-03. Thêm mục 4.1.
