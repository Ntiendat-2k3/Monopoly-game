# CN-04 · Thu tiền thuê lô và phà: Spec

> Wiki: ../../wiki.md › CN-04 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi state công khai và `PROTOCOL_VERSION`; chạm 4 module: rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, ai đứng ở lô hay phà của người khác thì máy chủ tự trừ tiền thuê của người đứng và cộng cho chủ, không ai phải bấm gì. Chủ đủ cả khu thì thuê lô gấp đôi; thuê phà tăng theo số phà cùng chủ. Mọi người thấy dòng "Kính trả Mực 4 CR thuê Hẻm Ăng-ten".
- **Nguồn:** YC-09, YC-10; BR-01, BR-02, BR-03, BR-04, BR-05 (tạm, xem BR-CN04-04); Q-01 (phần thuê đất trống), Q-02, Q-03
- **Phụ thuộc:** CN-03 (`owners`, giá mua, `finishLanding()`), CN-02 (lượt, `takeRoll`, lương)
- **Không làm:**
  - Thuê theo số nhà và khách sạn: CN-05 (bảng thuê có nhà đi cùng luật xây).
  - Lô thế chấp không sinh thuê (BR-09): CN-08, khi có thế chấp. Ở CN-04 chưa lô nào thế chấp được.
  - Bảng trả nợ, bán, thế chấp, phá sản khi thiếu tiền: CN-08. CN-04 dùng cách tạm ở BR-CN04-04.
  - Nhật ký biến động tiền (BR-08): CN-15. CN-04 chỉ hiện dòng thu thuê gần nhất.
  - Bảng thông tin ô (giá, thuê) khi chạm vào ô: CN-15.

## 2. Luồng chính
```mermaid
stateDiagram-v2
  [*] --> ChoTung
  ChoTung --> ChoMua: đứng lô/phà vô chủ (CN-03)
  ChoTung --> ThuThue: đứng lô/phà của người khác
  ChoTung --> SauTung: đứng lô/phà của mình, ô không bán
  ThuThue --> SauTung: máy chủ trừ người đứng, cộng chủ, ghi lastRent
  ChoMua --> SauTung: mua / đấu giá xong
  SauTung --> ChoTung: ra đôi (tung tiếp)
  SauTung --> KetThuc: không đôi
```
Thu thuê không phải một bước chờ ai bấm: xảy ra ngay trong lệnh `roll`, cùng một lần đổi state.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-04/AC-yy`. Test Unit gọi hàm luật thuần (BR-04), `owners` truyền vào.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Mực chỉ có ô 03 Hẻm Hết Tiền trong Xóm Cuối Tháng; Kính 2.000 CR | Kính đứng ô 03 | Thuê 4 CR: Kính còn 1.996, Mực được cộng 4 | YC-09, YC-67 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Mực có đủ 01 và 03 (cả Xóm Cuối Tháng), chưa có nhà | Kính đứng ô 01 | Thuê 8 CR (4 × 2) | YC-09, Q-02 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Mực có bến xe 05; rồi thêm 15; thêm 25; thêm 35 | Kính đứng ô 05 | Thuê 25, 50, 100, 200 CR | YC-71 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Hai trình duyệt Kính và Mực, mỗi bên mua mọi lô gặp được | Chơi tới khi một người đứng lô của người kia | Cả hai trang thấy `last-rent` cùng chữ "<người đứng> trả <chủ> <N> CR thuê <tên ô>"; dòng của chủ có tên ô đó trong `owned` | YC-09 | E2E | Pass (21-12-2026) |
| AC-05 | Ngoại lệ | Mực có đủ khu Thượng Tầng (19, 21, 23); Kính 30 CR | Kính đứng ô 23 Bến Bình Minh (thuê 44) | Kính còn 0, Mực được cộng 30; `last-rent` "Kính trả Mực 30 CR thuê Bến Bình Minh · thiếu 14 CR"; lượt đi tiếp như thường | BR-03, BR-CN04-04 | Không (bỏ, CN-08) | |
| AC-06 | Ngoại lệ | Mực có 06, 08, thiếu 09 | Kính đứng ô 06 | Thuê 6 CR (chưa đủ khu, không gấp đôi) | YC-09 | Không (Demo) | |
| AC-07 | Ngoại lệ | Mực có bến xe 05, Sóng có 15 | Kính đứng ô 05 | Thuê 25 CR (chỉ đếm bến cùng chủ) | YC-71 | Không (Demo) | |
| AC-08 | Trạng thái | Kính có ô 05 | Kính đứng ô 05 | Không ai mất hay được CR; `last-rent` giữ nguyên; sang bước `end` | [Suy luận] | Không (Demo) | Pass (21-12-2026) |
| AC-09 | Trạng thái | Mực có ô 03, Mực đang mất kết nối hoặc đang Mất tín hiệu | Kính đứng ô 03 | Vẫn thu: Kính −4, Mực +4; Mực không cần gửi lệnh gì | YC-09, YC-74 | Không (Demo) | |
| AC-10 | Chính | Mực có đất có nhà, hoặc bến xe; Kính vừa ra đôi, còn 2.000 hay chỉ 5 CR | Kính đứng ô đó | Không ai mất hay được tiền, không nợ, không hỏi mua lại; Kính sang bước `roll`; nhật ký có dòng `spared` 0 CR | YC-93 | Unit | |
| AC-11 | Trạng thái | Kính 10 CR ở ô 38, Mực có ô 01 | Kính tung 3 (qua ô 00, đứng ô 01) | Nhận lương trước rồi trả thuê: Kính 10 + 200 − 4 = 206, không thiếu | [Suy luận] | Không (Demo) | |
| AC-12 | Ngoại lệ | Kính đứng lô của Mực | Kính gửi lại lệnh `roll` cùng `commandId` | Lần hai nhận kết quả cũ kèm `duplicate: true`; thuê chỉ trừ một lần | BR-02 | Không (Demo) | Pass (21-12-2026) |
| AC-13 | Chính | Kính ra đôi vào ô của Mực rồi tung tiếp không đôi, lại vào ô của Mực; Kính ra đôi để rời Đảo Mất Sóng rồi vào ô của Mực | Kính đứng ô sau | Trả thuê như thường | YC-93, YC-74 | Unit | |

Không có lệnh mới: thu thuê do máy chủ tự làm (wiki mục Vai trò: "Máy chủ tự làm: … thu thuê"), nên không có case người không được phép gửi lệnh.

## 4. Quy tắc riêng
- **BR-CN04-01**: Thuê lô chưa có nhà (CR): khu Chợ Tín Hiệu 01 = 2, 02 = 4, 04 = 6; Phố Bí Danh 05 = 6, 07 = 6, 08 = 8; Bến Cáp 10 = 10, 11 = 10, 13 = 12; Khu Chuyển Tiếp 14 = 14, 16 = 14, 17 = 16; Thượng Tầng 19 = 18, 21 = 18, 23 = 22. (nguồn: Q-01, chốt 21-12-2026)
- **BR-CN04-02**: Chủ có mọi lô của một khu thì thuê lô trong khu đó gấp đôi khi lô chưa có nhà. (nguồn: Q-02 phương án A, chốt 21-12-2026)
- **BR-CN04-03**: Thuê phà: 50 CR khi chủ có 1 phà, 100 CR khi chủ có cả 2 phà. (nguồn: Q-03 phương án A, chốt 21-12-2026)
- **BR-CN04-04**: Tạm tới CN-08: người đứng không đủ CR thì trả hết số đang có (còn 0), chủ nhận đúng phần trả được, phần thiếu bỏ qua và ghi trên dòng `last-rent`; lượt đi tiếp. CN-08 thay bằng bảng trả nợ. (nguồn: người dùng chốt 21-12-2026; BR-03)
- **BR-CN04-05**: Đứng lô của mình, hay ô không bán, không thu gì. Chủ được thu kể cả khi đang mất kết nối hay Mất tín hiệu. (nguồn: YC-09 "tự thu", YC-14 "vẫn được thu thuê")

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN04-L1**: Thuê bến xe 25 / 50 / 100 / 200 CR theo số bến cùng chủ, thay BR-CN04-03. (nguồn: YC-71)
- **BR-CN04-L2**: Thuê đất trống theo bảng "Bàn 40 ô", thay BR-CN04-01. Đủ khu vẫn gấp đôi khi đất trống. (nguồn: YC-09, Q-02)
- **BR-CN04-L3**: Thuê công ty và hội chợ: spec CN-26. Hệ số theo vòng: CN-24.
- **BR-CN04-L4**: Trả thuê đất xong thì xét mua lại: CN-27.
- **BR-CN04-L5**: Vừa ra đôi mà còn được tung tiếp thì vào ô của người khác, kể cả do lá thẻ đưa tới, không trả thuê và không được hỏi mua lại. Ô phí, thẻ, mua, xây giữ như cũ. Đôi để rời Đảo Mất Sóng không được tung tiếp nên vẫn trả. (nguồn: YC-93; phần thẻ và mua lại là quyết định của Claude)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Dòng `last-rent` trong bảng bên | Mọi người | "Kính trả Mực 4 CR thuê Hẻm Ăng-ten"; đủ khu thêm " · đủ khu, gấp đôi"; phà thêm " · chủ có 2 phà" khi có 2; thiếu thêm " · thiếu 14 CR". Chưa ai trả thuê thì không có dòng | — | AC-01 → AC-07, AC-09 |
| Dòng người chơi trong `players` | Mọi người | CR đổi ngay sau khi thu | — | AC-01, AC-04 |

`data-testid` mới: `last-rent`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-01 | Thuê lô chưa có nhà | Bảng ở BR-CN04-01, người dùng duyệt 21-12-2026. Thuê theo nhà, phí xây, thế chấp vẫn chờ Q-01 (CN-05, CN-08) |
| Q-02 | Đủ khu tăng bao nhiêu | Gấp đôi (A), người dùng chốt 21-12-2026 |
| Q-03 | Thuê phà | 50 / 100 (A), người dùng chốt 21-12-2026 |
| YC-19, BR-05 | Thiếu tiền trả thuê khi chưa có bảng trả nợ | BR-CN04-04, người dùng chốt 21-12-2026. Tạm thời trái BR-05 (lượt vẫn chuyển vì không còn nợ để chờ) cho tới CN-08 |
| — | Nhận lương và trả thuê, cái nào trước | Lương trước (đi qua ô 00 rồi mới đứng ô) (quyết định của Claude) |
| — | Hiện thuê thế nào | Một dòng `last-rent` giữ tới lần thu sau, như `auction-result` của CN-03 (quyết định của Claude); nhật ký đầy đủ là CN-15 |
| — | Đủ khu gấp đôi khi chủ đang Mất tín hiệu | Vẫn gấp đôi; trạng thái của chủ không đổi thuê (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. Ba quyết định để mở đã chốt với người dùng qua brainstorming ngày 21-12-2026:

**Quyết định 1: bảng thuê lô chưa có nhà (Q-01, phần thuê).**
- Đã chọn: tỷ lệ bản C1009, khớp bảng giá mua của CN-03 (BR-CN04-01), khoảng 3–8% giá mua.
- Không chọn: thuê gấp đôi bảng này (tiền chảy mạnh ngay từ đầu, dễ phá sản sớm khi chưa có bảng trả nợ). Bảng nằm trong `packages/rules`, cân lại được sau khi chơi thử.

**Quyết định 2: đủ khu và thuê phà (Q-02, Q-03).**
- Đã chọn: đủ khu gấp đôi; phà 50 / 100 (phương án A của wiki).
- Không chọn: ×1,5 và phà 25 / 50 (ván dài, phà giá 200 hoàn vốn quá chậm).

**Quyết định 3: thiếu CR trả thuê khi chưa có CN-08.**
- Đã chọn: trả hết số đang có, phần thiếu bỏ qua, ghi rõ trên dòng thu thuê (BR-CN04-04). CR không âm, ván không treo.
- Không chọn: ghi nợ chờ CN-08 (thêm trạng thái nợ mà chưa có cách trả, trái BR-05); làm luôn bảng trả nợ (kéo thế chấp, bán công trình vào CN-04, CN to gấp mấy lần).

### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules` (bảng thuê, hàm tính thuê, hàm trả thuê) ← `apps/server` (gọi trong `roll()`, ghi `lastRent`) → đồng bộ → `apps/web` (dòng `last-rent`). Không có chiều phụ thuộc mới.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
Không có lệnh mới. `PROTOCOL_VERSION` tăng lên **4** vì state công khai đổi.

`GameSnapshot` thêm `lastRent: { tile: number; payer: string; owner: string; rent: number; paid: number; doubled: boolean; ferries: number }`. `tile` −1 là chưa có lần thu nào (schema Colyseus không giữ `null` cho schema con, như `lastAuction`); `rent` là số phải trả, `paid` là số đã trả (`rent − paid` là phần thiếu); `doubled` khi đủ khu; `ferries` là số phà của chủ (0 với lô).

### 7.3 Luật (`packages/rules`)
- `board.ts`: lô thêm trường `rent` theo BR-CN04-01; hằng số `FERRY_RENT = [0, 50, 100]`.
- File mới `src/rent.ts`:
  - `rentOf(tileId: number, owners: Readonly<Record<string, string>>): { owner: string; rent: number; doubled: boolean; ferries: number } | null`: null khi ô không bán hoặc vô chủ. Lô: `rent` của ô, gấp đôi khi chủ có mọi lô trong `lotsIn(district)`. Phà: `FERRY_RENT[số phà cùng chủ]`.
  - `payRent(credits: number, rent: number): { credits: number; paid: number }`: `paid = min(credits, rent)` (BR-CN04-04, BR-03).
- Không có ngẫu nhiên, không biết gì về người chơi ngoài mã chủ trong `owners`.

### 7.4 State và lưu trữ
`GameRoom` schema thêm `lastRent` (schema con `RentState`: `tile` `int16`, `payer`, `owner` `string`, `rent`, `paid` `uint32`, `doubled` `boolean`, `ferries` `uint8`). Không có trường riêng mới. Chưa lưu PostgreSQL (CN-10).

### 7.5 Quyền và chống trùng
Thu thuê chạy bên trong `roll()`, nên quyền và chống trùng là của `roll` (người tới lượt, `stateVersion` khớp, bảng `handled`, BR-02). Không chạy ở chỗ nào khác (không có hẹn giờ, không có lệnh riêng).

### 7.6 Giao diện và 3D
- `App.tsx`: dòng `last-rent` (chữ theo mục 5), đặt cạnh `auction-result`; hàm `rentText(snapshot)` như `auctionResultText`.
- Không đổi cảnh 3D.
- E2E mới `apps/web/e2e/rent.spec.ts` (AC-04), dùng `helpers.ts` của CN-03.

### 7.7 Thư viện mới
Không.

### 7.8 Chỗ dễ sai
- Thứ tự trong `roll()`: lương (trong `takeRoll`) → đứng ô → thu thuê → `finishLanding()`. Thu thuê không được chen vào lúc đi lần đôi thứ ba (vào ô 09, không đứng ô nào bán được).
- Đếm "đủ khu" theo `owners` lúc thu, không cache.
- E2E: lô có chủ chỉ xuất hiện khi có người mua; test phải mua mọi lô gặp được rồi chơi tiếp, có thời hạn; xúc xắc ngẫu nhiên nên chạy lại 3 lần.
- AC-12: duplicate trả kết quả cũ từ bảng `handled`, không chạy `roll()` lần hai (đã có từ CN-01).

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại: `lotsIn()` ở `packages/rules/src/board.ts:56`; `owners` và `finishLanding()` ở `apps/server/src/GameRoom.ts:278`, `:286`; `handle()` và bảng `handled` ở `apps/server/src/GameRoom.ts`; `openTwoPlayers`, `chooseOrder`, `clickIfEnabled` ở `apps/web/e2e/helpers.ts`; mẫu dòng kết quả `auctionResultText` ở `apps/web/src/App.tsx`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/board.ts (Tile, BOARD), packages/rules/src/rent.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts:2 (PROTOCOL_VERSION), :96 (GameSnapshot), apps/server/src/GameRoom.ts:260 (roll()), apps/web/src/App.tsx:261, apps/web/e2e/rent.spec.ts (mới)
- Vùng ảnh hưởng: 10 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-16
- Vùng dùng chung: GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; BOARD; data-testid
- Contract: GameSnapshot thêm lastRent; PROTOCOL_VERSION 3 → 4; không đổi lệnh
- Test sẽ chạy: packages/rules/src/board.test.ts, packages/rules/src/turn.test.ts, packages/rules/src/auction.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thêm `rent` vào kiểu `Tile` lô | `apps/server/src/GameRoom.ts:3`, `apps/web/src/App.tsx`, `apps/web/src/board/Owners.tsx:2`, `apps/web/src/board/Tokens.tsx:2`, `packages/rules/src/turn.test.ts:2` | Vừa | Trường thêm, không đổi trường cũ; `pnpm typecheck` |
| Thu thuê trong `roll()` | `apps/server/src/GameRoom.ts:278` (nhánh `forSale`), `apps/web/e2e/two-players.spec.ts`, `apps/web/e2e/auction.spec.ts` | Vừa | Hai e2e cũ không chạm lô có chủ của người khác lâu; chạy lại cả bộ e2e 3 lần |
| `PROTOCOL_VERSION` 3 → 4 | `apps/web/src/net/useGame.ts:110` | Thấp | Web và server cùng repo, cùng build |
| Trả thiếu khi không đủ CR | `apps/server/src/GameRoom.ts` | Vừa | Hàm thuần `payRent`, không bao giờ âm; CN-08 thay bằng bảng trả nợ |

## 9. Lịch sử thay đổi
- 21-12-2026: Tạo spec. Ba quyết định để mở (bảng thuê đất trống Q-01, đủ khu và thuê phà Q-02/Q-03, thiếu tiền khi chưa có CN-08) chốt với người dùng.
- 21-12-2026: Ghi kết quả. AC-05 để trống: `payRent(30, 44)` trả 30, còn 0 (hàm luật), nhưng chưa gặp trường hợp thiếu tiền qua máy chủ và chưa thấy chữ " · thiếu 14 CR" trên trình duyệt. AC-06, AC-07 kiểm ở hàm luật `rentOf` mà máy chủ dùng.
- 21-12-2026: CN-08 thay cách tạm "trả hết số đang có" bằng bảng trả nợ (BR-CN08-05): AC-05 ghi `Không (bỏ, CN-08)`.
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-02, AC-03, AC-06, AC-07, AC-09, AC-10, AC-11. Thêm mục 4.1.
- 24-12-2026 · DY-25: sửa AC-10, thêm AC-13, BR-CN04-L5 (ra đôi khỏi trả thuê).
