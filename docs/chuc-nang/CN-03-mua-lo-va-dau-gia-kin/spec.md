# CN-03 · Mua lô và đấu giá kín: Spec

> Wiki: ../../wiki.md › CN-03 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức và state công khai; chạm 4 module: rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, ai đứng ở lô hay phà vô chủ thì mua theo giá niêm yết hoặc từ chối. Từ chối thì mọi người, kể cả người vừa từ chối, bỏ giá kín trong 20 giây; giá cao nhất thắng, không ai trả thì lô vẫn vô chủ. Chủ lô hiện bằng vạch màu trên ô và trong danh sách người chơi.
- **Nguồn:** YC-07, YC-08; BR-01, BR-02, BR-03, BR-04, BR-07; Q-01 (phần giá mua), Q-06
- **Phụ thuộc:** CN-02 (lượt, `turnStep`, `takeRoll`, `order`)
- **Không làm:**
  - Thu tiền thuê khi đứng ở lô có chủ: CN-04. Ở CN-03 đứng lô có chủ không có gì xảy ra.
  - Giá thuê, phí xây, giá thế chấp của bảng giá (phần còn lại của Q-01): CN-04, CN-05, CN-08.
  - Bán, thế chấp để có tiền mua: CN-08. Thiếu CR thì chỉ từ chối được.
  - Huy hiệu chủ đất trên mép ô (YC-44): CN-14 thay vạch màu của CN-03.
  - Nhật ký biến động tiền (BR-08): CN-15. CN-03 chỉ hiện dòng kết quả đấu giá gần nhất.
  - Đấu giá tài sản thu hồi khi phá sản: CN-08 dùng lại phần đấu giá của CN-03.

## 2. Luồng chính
```mermaid
stateDiagram-v2
  [*] --> ChoTung
  ChoTung --> ChoMua: đứng lô/phà vô chủ
  ChoTung --> SauTung: đứng ô khác
  ChoMua --> SauTung: Mua (trừ giá, thành chủ)
  ChoMua --> DauGia: Không mua
  state DauGia {
    [*] --> Vong1: mọi ghế, 20 giây
    Vong1 --> Vong2: bằng giá cao nhất (nhóm hoà, 20 giây)
  }
  DauGia --> SauTung: chốt (người thắng trả giá / không ai trả: vẫn vô chủ)
  SauTung --> ChoTung: ra đôi (tung tiếp)
  SauTung --> KetThuc: không đôi
```

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-03/AC-yy`. Test Unit gọi hàm luật thuần (BR-04), giá đấu truyền vào.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính 2.000 CR đứng ô 01 Xóm Mì Gói vô chủ, bước `buy` | Kính mua đất, không xây | Kính 1.940 CR (giá 60), chủ ô 01 là Kính, đất trống, bước `end` | YC-68 | Unit | Pass (24-12-2026) |
| AC-02 | Ngoại lệ | Kính 50 CR đứng ô 39 Lâu Đài Tỷ Phú Hụt (giá 400) | Kính gửi `buy` | `reason` = `not-enough-credits`; vẫn ở bước `buy`; nút mua tắt, "Bỏ qua" vẫn bấm được | YC-68, BR-03 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Hai trình duyệt, tới lượt Kính, Kính đứng một ô vô chủ | Kính bấm "Bỏ qua" | Ô vẫn vô chủ, không ai mất CR, không mở đấu giá; hai trang cùng thấy Kính sang bước kế tiếp | YC-68 | E2E | Pass (24-12-2026) |
| AC-04 | Chính | Đấu giá vòng 1, Kính bỏ 70, Mực bỏ 90 | Chốt | Mực thắng, trả 90 | YC-08 | Không (bỏ, DY-17) | |
| AC-05 | Chính | Đấu giá vòng 1, Kính và Mực đều bỏ qua | Chốt | Không ai thắng; lô vẫn vô chủ, không ai mất CR | YC-07 | Không (bỏ, DY-17) | |
| AC-06 | Chính | Đấu giá vòng 1, Kính 80, Mực 80, Sóng 50 | Chốt vòng 1 | Mở vòng 2 chỉ cho Kính và Mực | YC-08 | Không (bỏ, DY-17) | |
| AC-07 | Chính | Đấu giá vòng 2, Kính 100, Mực 100; thứ tự ưu tiên Mực → Sóng → Kính | Chốt vòng 2 | Mực thắng, trả 100 | YC-08 | Không (bỏ, DY-17) | |
| AC-08 | Ngoại lệ | Đấu giá đang chạy, Mực chưa gửi gì | Hết 20 giây | Mực tính là bỏ qua; đấu giá chốt với các giá đã có | YC-08, Q-06 | Không (bỏ, DY-17) | |
| AC-09 | Ngoại lệ | Đấu giá đang chạy, Mực 300 CR | Mực bỏ 9, hoặc bỏ 301 | `reason` = `bid-too-low` / `not-enough-credits`; Mực vẫn gửi lại được | Q-06, BR-03 | Không (bỏ, DY-17) | |
| AC-10 | Ngoại lệ | Mực đã gửi giá trong vòng này | Mực gửi `bid` hoặc `passBid` lần nữa | `reason` = `already-bid`; giá cũ giữ nguyên | YC-08 | Không (bỏ, DY-17) | |
| AC-11 | Quyền | Tới lượt Kính, bước `buy` | Mực gửi `buy` hoặc `decline` | `reason` = `not-your-turn` | Wiki mục Vai trò | Không (Demo) | Pass (21-12-2026) |
| AC-12 | Quyền | Đấu giá vòng 2 giữa Kính và Mực | Sóng gửi `bid` | `reason` = `not-in-auction` | YC-08 | Không (bỏ, DY-17) | |
| AC-13 | Ngoại lệ | Đấu giá đã chốt | Gửi `bid` với `auctionId` cũ | `reason` = `no-auction` | YC-08 | Không (bỏ, DY-17) | |
| AC-14 | Trạng thái | Bước `buy` | Người tới lượt gửi `roll` hoặc `endTurn` | `reason` = `must-decide` | YC-68 | Không (Demo) | |
| AC-15 | Trạng thái | Đấu giá đang chạy, Kính đã bỏ giá | Mực xem state công khai | Chỉ thấy Kính "đã gửi", không thấy số tiền; số tiền mọi người hiện ở `auction-result` sau khi chốt | YC-08, BR-07 | Không (bỏ, DY-17) | |
| AC-16 | Trạng thái | Đấu giá đang chạy | Mực rớt mạng rồi nối lại trong 20 giây | Mực thấy đúng đấu giá đang chạy và giờ còn lại, vẫn gửi giá được; nối lại sau khi chốt thì thấy kết quả | BR-06 | Không (bỏ, DY-17) | |
| AC-17 | Trạng thái | Tới lượt Kính | Kính đứng ô có chủ, hoặc ô không bán (00, 02, 04, 10, 30) | Không mở mua | YC-68 | Không (Demo) | |
| AC-18 | Trạng thái | Kính ra đôi rồi đứng ô vô chủ | Kính mua hoặc bỏ qua | Kính tung tiếp (bước `roll`) | YC-06, YC-68 | Không (Demo) | |
| AC-19 | Ngoại lệ | Bước `buy` | Gửi hai lần cùng `commandId` cho `buy` | Lần hai nhận kết quả cũ kèm `duplicate: true`; chỉ trừ tiền một lần | BR-02 | Không (Demo) | Pass (21-12-2026) |
| AC-20 | Chính | Mực vừa mua ô 01 | Xem bàn 3D | Ô 01 có huy hiệu mặt nhân vật của Mực | YC-64, YC-68 | Tay | Pass (24-12-2026) |
| AC-21 | Chính | Kính 2.000 CR đứng ô 16 Hồ Sống Ảo vô chủ | Kính mua và xây 1 nhà | Kính 1.720 CR (180 + 100), ô 16 cấp 1, trong một lệnh | YC-68, YC-69 | Unit | Pass (24-12-2026) |
| AC-22 | Chính | Kính đứng ô 16 vô chủ, 390 × 844 | Nhìn thẻ mua, chọn từng cách | Thẻ có "Khu Sống Ảo", "Hồ Sống Ảo", "Chưa ai mua"; hai lựa chọn "Chỉ mua đất" 180 CR, khách trả 14 CR và "Mua, xây 1 nhà" 280 CR, khách trả 70 CR; nút "Mua đất 180 CR" hoặc "Mua và xây 280 CR", cạnh nút "Bỏ qua" | YC-68, YC-85 | E2E | Pass (24-12-2026) |
| AC-23 | Ngoại lệ | Kính 200 CR đứng ô 16 | Nhìn thẻ mua; gửi lệnh mua kèm xây | Chỉ chọn được "Chỉ mua đất"; lệnh kèm xây nhận `not-enough-credits`, không mua gì | YC-68, BR-03 | Không (Demo) | |
| AC-24 | Ngoại lệ | Kính đứng bến xe 05 hoặc công ty 12 vô chủ | Nhìn thẻ mua; gửi mua kèm xây | Thẻ chỉ có một cách "Mua"; lệnh kèm xây nhận `not-a-lot` | YC-68, YC-69 | Không (Demo) | |

**Kiểm tay AC-20** (chưa có công cụ test cảnh 3D): chạy `pnpm dev:server`, `pnpm dev:web`, mở hai tab `?name=Kinh` và `?name=Muc`, chơi tới khi một người mua hoặc trúng một lô; trên cả hai tab, ô đó có vạch mảnh cùng màu với chấm của chủ trong bảng `players`, nằm ở mép ngoài ô, không che tên ô; xoay bàn bốn hướng vẫn thấy.

## 4. Quy tắc riêng
- **BR-CN03-01**: Giá mua (CR): khu Chợ Tín Hiệu 01 = 60, 02 = 60, 04 = 80; Phố Bí Danh 05 = 100, 07 = 100, 08 = 120; Bến Cáp 10 = 140, 11 = 140, 13 = 160; Khu Chuyển Tiếp 14 = 180, 16 = 180, 17 = 200; Thượng Tầng 19 = 220, 21 = 220, 23 = 260; phà 06, 18 = 200. (nguồn: Q-01, chốt 21-12-2026)
- **BR-CN03-02**: Đấu giá: giá tối thiểu 10 CR, mỗi vòng 20 giây, hết giờ người chưa gửi tính là bỏ qua; giá phải là số nguyên, không quá CR đang có. (nguồn: Q-06, chốt 21-12-2026; BR-03)
- **BR-CN03-03**: Thứ tự ưu tiên khi hoà vòng 2: thứ tự lượt, bắt đầu từ người ngồi sau người đang tới lượt; công bố trong khung đấu giá ngay từ vòng 1. (nguồn: YC-08 "thứ tự ưu tiên luân phiên được công bố trước"; cách xoay là [Suy luận])
- **BR-CN03-04**: Người được đấu là mọi người có ghế trong ván (kể cả người vừa từ chối, kể cả người đang mất kết nối: hết giờ thì tính bỏ qua). (nguồn: YC-07)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN03-L1**: Bỏ đấu giá: bỏ `auction.ts`, lệnh `bid`, `passBid`, bước `auction`, state `auction`, `auctionResult` và mọi chữ đấu giá trên màn hình. BR-CN03-02 đến BR-CN03-04 hết hiệu lực.
- **BR-CN03-L2**: Giá mua theo bảng "Bàn 40 ô" của wiki, thay BR-CN03-01. (nguồn: YC-67)
- **BR-CN03-L3**: `buy` thêm `{ build: 0 | 1 }`. Mua và xây tính một lần: thiếu tiền cho cả hai thì không làm gì. (nguồn: YC-69)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bảng bên, bước `buy` | Người tới lượt | "Mua <tên lô> · <giá> CR" | `buy` "Mua" (tắt, chữ "Không đủ CR" khi thiếu), `decline` "Không mua" | AC-01, AC-02 |
| Bảng bên, bước `buy` | Người khác | "<tên> đang quyết định mua <tên lô>" | — | AC-11 |
| Khung `auction` | Mọi người có ghế | "Đấu giá <tên lô> · vòng 1/2"; `auction-timer` "còn N giây"; "Ưu tiên khi hoà: A → B → C"; mỗi người "đã gửi" / "chưa gửi" | Ô số `bid-amount` (mặc định 10), `bid` "Bỏ giá kín", `pass-bid` "Bỏ qua"; đã gửi thì chữ "Đã gửi, chờ người khác"; vòng 2 mà không trong nhóm hoà thì chữ "Chỉ nhóm bằng giá đấu lại" | AC-03, AC-08 → AC-10, AC-12, AC-15, AC-16 |
| Dòng `auction-result` | Mọi người | "Mực trúng <tên lô> với 20 CR · Kính 10, Mực 20" hoặc "Không ai trả giá, <tên lô> vẫn vô chủ" | — | AC-03, AC-05, AC-15 |
| Dòng người chơi trong `players` | Mọi người | Thêm tên các lô, phà đang sở hữu (`owned`) | — | AC-03 |
| Bàn 3D | Mọi người | Vạch mảnh màu quân của chủ ở mép ngoài ô có chủ | — | AC-20 |

`data-testid` mới: `buy`, `decline`, `auction`, `auction-timer`, `bid-amount`, `bid`, `pass-bid`, `auction-result`, `owned`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-01 | Giá mua | Bảng ở BR-CN03-01, người dùng duyệt 21-12-2026. Phần thuê, phí xây, thế chấp vẫn chờ Q-01 |
| Q-03 | Giá mua phà | 200 CR (phần giá mua của phương án A); giá thuê phà vẫn chờ Q-03 |
| Q-06 | Giá tối thiểu, thời gian | Phương án A, người dùng chốt 21-12-2026: 10 CR, 20 giây, hết giờ tính bỏ qua |
| YC-08 | "Ưu tiên luân phiên" xoay thế nào | BR-CN03-03 (quyết định của Claude) |
| — | Thiếu CR khi mua | Chỉ từ chối được, `not-enough-credits` (quyết định của Claude); bán, thế chấp để có tiền là CN-08 |
| — | Công bố giá sau khi chốt | Hiện giá của mọi người trong `auction-result` (quyết định của Claude); trước khi chốt chỉ biết ai đã gửi |
| — | Đã gửi giá thì đổi được không | Không, mỗi người một lần mỗi vòng, `already-bid` (quyết định của Claude, theo "một lượt bỏ giá kín") |
| — | Tên `reason` mới | `not-enough-credits`, `no-offer`, `must-decide`, `auction-running`, `no-auction`, `not-in-auction`, `already-bid`, `bid-too-low` (quyết định của Claude) |
| — | Kiểm vạch chủ lô | `Tay`: web chưa có công cụ test cảnh 3D, thêm Vitest cho web là thư viện mới không cần cho CN này (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. Ba quyết định để mở đã chốt với người dùng qua brainstorming ngày 21-12-2026:

**Quyết định 1: giờ và giá tối thiểu của đấu giá (Q-06).**
- Đã chọn: 20 giây mỗi vòng, tối thiểu 10 CR, hết giờ tính bỏ qua. Máy chủ hẹn giờ bằng `this.clock`, state công khai có `deadline` để web đếm ngược.
- Không chọn: không giới hạn giờ (một người im lặng hay rớt mạng làm treo ván); 30 giây và tối thiểu 1 CR (chậm hơn, giá sàn vô nghĩa).

**Quyết định 2: bảng giá mua (Q-01).**
- Đã chọn: tỷ lệ bản C1009 rút về 5 khu, khu 1 rẻ nhất (BR-CN03-01), phà 200.
- Không chọn: đắt hơn 1,5 lần. Có thể cân lại sau khi chơi thử: giá nằm trong một bảng ở `packages/rules`.

**Quyết định 3: hiện chủ lô khi chưa có huy hiệu (YC-44 ở CN-14).**
- Đã chọn: vạch mảnh màu quân của chủ ở mép ngoài ô, dựng bằng code, cộng danh sách lô trong dòng người chơi. CN-14 thay vạch bằng huy hiệu.
- Không chọn: chỉ danh sách ở bảng bên (nhìn bàn không biết ô nào có chủ).

### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules` (giá, hàm chốt đấu giá) ← `apps/server` (bước lượt, hẹn giờ, giữ giá kín) → đồng bộ → `apps/web`. Không có chiều phụ thuộc mới.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` tăng lên **3**. `buy`, `decline`, `bid`, `passBid` đã khai báo, nay xử lý.

| Lệnh | Payload | `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `buy` | `CommandBase` | `not-your-turn`, `stale-state`, `no-offer`, `not-enough-credits` | AC-01, AC-02, AC-11, AC-19 |
| `decline` | `CommandBase` | `not-your-turn`, `stale-state`, `no-offer` | AC-03, AC-11 |
| `bid` | `CommandBase & { auctionId, amount }` | `no-auction`, `not-in-auction`, `already-bid`, `bid-too-low`, `not-enough-credits`, `bad-command` (không phải số nguyên) | AC-03, AC-09, AC-10, AC-12, AC-13 |
| `passBid` | `CommandBase & { auctionId }` | `no-auction`, `not-in-auction`, `already-bid` | AC-05, AC-10 |
| `roll`, `endTurn` | như CN-02 | thêm `must-decide`, `auction-running` | AC-14 |

`GameSnapshot` thêm: `turnStep` có thêm `'buy' | 'auction'`; `owners: Record<string, string>` (mã ô → sessionId); `auction: { id, tile, round: 1 | 2, deadline: number, bidders: string[], submitted: string[], priority: string[] } | null` (rỗng `id` = không có); `lastAuction: { tile, winner, price, bids: Record<string, number> } | null` (0 = bỏ qua).

### 7.3 Luật (`packages/rules`)
- `board.ts`: lô và phà thêm trường `price` theo BR-CN03-01; `priceOf(tileId): number | null` (null với ô không bán).
- File mới `src/auction.ts`: `MIN_BID = 10`, `AUCTION_SECONDS = 20`; `type Bids = Record<string, number>` (0 = bỏ qua); `resolveAuction(bids: Bids, round: 1 | 2, priority: readonly string[]): { winner: string; price: number } | { none: true } | { rebid: string[] }`; `auctionPriority(order: readonly string[], turn: string): string[]` (bắt đầu từ người sau `turn`).
- Không có `Math.random`, không hẹn giờ trong gói này.

### 7.4 State và lưu trữ
`GameRoom` schema thêm `owners` (`t.map('string')`), `auction` và `lastAuction` (schema con), theo 7.2. Giá kín giữ ở trường riêng của phòng (`private bids`), không trong schema (BR-07). Còn nhớ "ra đôi thì tung tiếp" qua bước `buy`/`auction` bằng trường riêng `rollAgainAfterDecision`. Chưa lưu PostgreSQL (CN-10).

### 7.5 Quyền và chống trùng
- `buy`, `decline`: người tới lượt, `turnStep = buy`, `stateVersion` khớp.
- `bid`, `passBid`: có trong `auction.bidders`, `auctionId` khớp, chưa gửi trong vòng này; **không kiểm `stateVersion`** (nhiều người gửi cùng lúc, thiết kế mục 3 bước 2: kiểm riêng mã phiên đấu).
- Mọi lệnh đi qua bảng `handled` (BR-02). Đủ mọi người đã gửi thì chốt ngay, không chờ hết giờ.

### 7.6 Giao diện và 3D
- `App.tsx`: bảng bên và khung đấu giá theo mục 5; đồng hồ đếm từ `auction.deadline` (giờ máy chủ gửi kèm, lệch giờ máy chỉ ảnh hưởng số hiển thị).
- `useGame`: thêm `buy()`, `decline()`, `bid(amount)`, `passBid()`.
- File mới `apps/web/src/board/Owners.tsx`: vạch chủ lô, vị trí từ `ownerStripPlacement(tileId)` mới trong `layout.ts`, màu `TOKEN_COLORS` theo thứ tự ghế. Dựng bằng mesh đơn giản, `frameloop="demand"` như cũ. Skill chuyên môn: `router` → three.js / R3F khi làm task này.
- E2E mới `apps/web/e2e/auction.spec.ts` (AC-03).

### 7.7 Thư viện mới
Không.

### 7.8 Chỗ dễ sai
- Hẹn giờ phải huỷ khi chốt sớm (đủ người gửi), không chốt hai lần; vòng 2 hẹn giờ mới.
- Giá kín không được lọt vào schema, kể cả khi phòng gửi toàn bộ state lúc nối lại.
- Người thắng có thể đã tiêu bớt CR? Không: trong lúc đấu giá không ai đổi được CR; vẫn kiểm lại `credits ≥ price` lúc chốt cho chắc.
- Ra đôi rồi mua/đấu giá: phải quay về bước `roll`, không phải `end` (AC-18).
- E2E chọn lô: lượt đầu có thể đứng ô không bán; test tung tiếp qua các lượt tới khi gặp bước `buy`.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại: `takeRoll()` ở `packages/rules/src/turn.ts:36`; `handle()` và bảng `handled` ở `apps/server/src/GameRoom.ts`; `useGame.send()` ở `apps/web/src/net/useGame.ts`; `tilePlacement` và `TOKEN_COLORS` ở `apps/web/src/board/`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/board.ts (BOARD, priceOf), packages/rules/src/auction.ts (mới), packages/protocol/src/index.ts (GameSnapshot, PROTOCOL_VERSION), apps/server/src/GameRoom.ts (roll(), endTurn(), messages), apps/web/src/net/useGame.ts, apps/web/src/App.tsx, apps/web/src/board/layout.ts, apps/web/src/board/Owners.tsx (mới)
- Vùng ảnh hưởng: 12 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; BOARD; tilePlacement/layout.ts; data-testid
- Contract: xử lý buy/decline/bid/passBid, reason mới, GameSnapshot thêm owners/auction/lastAuction, turnStep thêm buy/auction; PROTOCOL_VERSION 2 → 3
- Test sẽ chạy: packages/rules/src/board.test.ts, packages/rules/src/turn.test.ts, apps/web/e2e/two-players.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thêm `price` vào `BOARD` | `packages/rules/src/turn.ts:1`, `apps/web/src/App.tsx:4`, `apps/web/src/board/Board.tsx:2`, `apps/web/src/board/layout.ts:1`, `apps/web/src/board/Tokens.tsx:2` | Vừa | Trường thêm vào kiểu `Tile`, không đổi trường cũ; `pnpm typecheck` |
| Bước `buy`/`auction` chen vào lượt | `apps/server/src/GameRoom.ts:177` (`roll()`), `apps/web/e2e/two-players.spec.ts` (AC-07 của CN-02 bấm Kết thúc lượt) | Vừa | e2e CN-02 phải xử lý bước `buy` (bấm "Không mua" rồi bỏ qua đấu giá) khi đứng lô vô chủ; sửa cùng nhánh |
| Hẹn giờ đấu giá phía máy chủ | `apps/server/src/GameRoom.ts` | Vừa | Một hàm chốt duy nhất, huỷ hẹn giờ khi chốt; kiểm tay hết giờ và rớt mạng (AC-08, AC-16) |
| Vạch chủ lô trong cảnh 3D | `apps/web/src/App.tsx:93` (Canvas) | Thấp | File riêng `Owners.tsx`; `invalidate()` khi `owners` đổi |

## 9. Lịch sử thay đổi
- 21-12-2026: Tạo spec. Ba quyết định để mở (giờ và giá sàn đấu giá Q-06, bảng giá mua Q-01, vạch chủ lô) chốt với người dùng.
- 21-12-2026: Ghi kết quả. AC-02 để trống: luật từ chối đúng (`not-enough-credits`), nút "Không đủ CR" chưa xem trên trình duyệt. AC-20 xem ở góc camera mặc định.
- 23-12-2026: Kiểm nốt case còn trống. AC-02 bằng Unit (`apps/server/src/GameRoom.test.ts`).
- 24-12-2026 · DY-17, DY-19: thêm AC-21, AC-22, AC-23, AC-24; sửa AC-01, AC-02, AC-03, AC-14, AC-17, AC-18, AC-20; bỏ AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-12, AC-13, AC-15, AC-16. Thêm mục 4.1.
