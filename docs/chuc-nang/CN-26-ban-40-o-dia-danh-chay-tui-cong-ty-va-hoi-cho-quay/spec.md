# CN-26 · Bàn 40 ô, địa danh Cháy Túi, công ty và Hội Chợ Quẩy: Spec

> Wiki: ../../wiki.md › CN-26 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức, state công khai, bản lưu; chạm `BOARD` và `tilePlacement` là vùng dùng chung)

## 1. Mục tiêu và phạm vi
Xong chức năng này, người chơi đi trên bàn 40 ô có địa danh Cháy Túi, mua và thu thuê hai công ty theo điểm tung, dừng ở Hội Chợ Quẩy thì chọn một ô đất của mình để thu gấp đôi, và thấy thị trấn quanh hồ ở giữa bàn.
- **Nguồn:** YC-67, YC-72, YC-76, YC-83, YC-102; BR-01, BR-02, BR-04, BR-08, BR-10, BR-12, BR-13
- **Phụ thuộc:** CN-02 (đi quân), CN-04 (thu thuê), CN-07 (xử lý ô vừa dừng), CN-10 (bản lưu), CN-15 (thông tin ô), CN-16 (công trình), CN-18 (mô hình ô), CN-25 (giao diện, chữ trên ô)
- **Không làm** (sửa ở spec của CN đó, cùng đợt E):
  - Tiền đầu ván 2.500 CR: CN-02. Bốn bến xe 25/50/100/200 CR: CN-04. Luật Đảo Mất Sóng và Bị Tóm: CN-06. Thẻ, Phạt Nguội, Mùa Cưới: CN-07.
  - Mẫu bến xe, công ty, ô thẻ, ô mất tiền, bốn góc: CN-18. 22 khách sạn, 8 kiểu nhà con: CN-16. Động tác của cốc xóc: CN-19.
  - Mua, xây, mua lại, bán theo luật mới: CN-03, CN-05, CN-27, CN-08. Thuê ×2, ×3, ×5 theo vòng: CN-24.
  - Phát hành riêng: chỉ đưa lên bản thật cùng cả đợt E.

## 2. Luồng chính
1. Vào ván: 40 ô, quân ở ô 00 Lãnh Lương. Thị trấn hiện sau cùng.
2. Dừng ở ô 12 Điện Chập Chờn chưa có chủ: mua 150 CR hoặc bỏ qua. Người khác dừng ở đó thì trả thuê bằng 4 lần điểm vừa tung, chủ có cả hai công ty thì 10 lần.
3. Dừng ở ô 20 Hội Chợ Quẩy: có ô đất thì lượt chờ ở bước `festival` tới khi chọn một ô. Không có ô đất nào thì đi tiếp.
4. Ô được chọn thu thuê gấp đôi, có dấu hội chợ trên bàn, tới khi có người chọn ô khác hoặc ô đó về vô chủ.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-26/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Bàn mới | Đọc `BOARD` | 40 ô, mã 0–39 liên tục: 22 đất trong 8 khu, 4 bến xe (05, 15, 25, 35), 2 công ty (12, 28), 6 ô thẻ (Hên Xui 02, 17, 33; Trời Ơi 07, 22, 36), 2 ô mất tiền (04, 38), 4 góc (00, 10, 20, 30). Tên, giá mua, thuê 6 mức, phí xây đúng bảng "Bàn 40 ô" của wiki; mỗi ô đất có một câu đùa | YC-67, YC-99 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Quân ở ô 38 | Đi 5 bước | Tới ô 03, có qua ô 00 | YC-67 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Mực có ô 12, không có ô 28, vòng 1 | Kính tung 3+4 và dừng ở ô 12 | Kính trả Mực 28 CR (7 × 4) | YC-72 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Mực có cả ô 12 và 28, vòng 1 | Kính tung 3+4 và dừng ở ô 28 | Kính trả Mực 70 CR (7 × 10) | YC-72 | Unit | Pass (24-12-2026) |
| AC-05 | Chính | Tới lượt Kính, có ô 01 và ô 39 | Kính dừng ở ô 20 rồi gửi `pickFestival` ô 39 | Bước `festival`, rồi hội chợ ở ô 39; xong thì sang bước `end`, hoặc `roll` nếu vừa ra đôi | YC-76 | Unit | Pass (24-12-2026) |
| AC-06 | Chính | Hội chợ ở ô 39 của Kính, chưa có nhà, Kính không có ô 37, vòng 1 | Mực dừng ở ô 39 | Mực trả 100 CR (50 × 2) | YC-76 | Unit | Pass (24-12-2026) |
| AC-07 | Chính | Khung ảnh toàn bàn | Xếp 40 ô bằng `tilePlacement` | Bàn 12 × 12: góc 1,5 × 1,5, ô cạnh 1 × 1,5; không ô nào chồng nhau; ô 00 ở góc dưới phải, đi theo chiều kim đồng hồ | YC-67 | Unit | Pass (24-12-2026) |
| AC-08 | Chính | Hai trình duyệt, tới lượt Kính, Kính có ô 01 và đứng ở ô 20 | Kính chọn ô 01 | Trước khi chọn, trang Kính có `festival-pick`; trang Mực thấy "Kính đang chọn chỗ mở hội chợ". Sau khi chọn, hai trang cùng thấy "Hội chợ ở Xóm Mì Gói: thuê gấp đôi" | YC-76 | E2E | Pass (24-12-2026) |
| AC-09 | Ngoại lệ | Kính chưa có ô đất nào, có hoặc không có bến xe, công ty | Kính dừng ở ô 20 | Không vào bước `festival`; hội chợ cũ giữ nguyên; lượt đi tiếp | YC-76, Q-21 | Không (Demo) | |
| AC-10 | Ngoại lệ | Kính ở bước `festival` | Gửi `pickFestival` ô 05 của mình, ô 03 của Mực, ô 06 vô chủ, ô 40 | `reason` = `not-a-lot`, `not-owner`, `not-owner`, `bad-command`; hội chợ không đổi | YC-76, BR-01 | Không (Demo) | |
| AC-11 | Quyền | Kính ở bước `festival` | Mực gửi `pickFestival`; người không có ghế gửi | `reason` = `not-your-turn`; `no-seat` | Wiki mục Vai trò | Không (Demo) | |
| AC-12 | Ngoại lệ | Kính ở bước `festival` | Kính gửi `roll` hoặc `endTurn` | `reason` = `must-pick-festival` | YC-76 | Không (Demo) | |
| AC-13 | Ngoại lệ | Kính không ở bước `festival` | Kính gửi `pickFestival` | `reason` = `no-festival` | YC-76 | Không (Demo) | |
| AC-14 | Ngoại lệ | Kính vừa chọn ô 39 | Gửi lại cùng `commandId` | Kết quả cũ kèm `duplicate: true`; `stateVersion` không đổi | BR-02 | Không (Demo) | |
| AC-15 | Trạng thái | Hội chợ ở ô 39 của Kính | Mực dừng ở ô 20 rồi chọn ô 01 của Mực | Hội chợ sang ô 01; ô 39 thu thuê thường | YC-76, Q-21 | Không (Demo) | |
| AC-16 | Trạng thái | Hội chợ ở ô 39 của Kính | Ô 39 sang chủ khác; lần khác ô 39 về vô chủ | Sang chủ khác thì hội chợ ở lại ô 39. Về vô chủ thì hết hội chợ | YC-76, Q-21 | Không (Demo) | |
| AC-17 | Trạng thái | Kính ở bước `festival` | Kính tải lại trang; hoặc máy chủ khởi động lại | Vẫn ở bước `festival`, chọn được như cũ; hội chợ đang có giữ nguyên | YC-76, BR-06 | Không (Demo) | |
| AC-18 | Trạng thái | Bot đánh thay Kính ở bước `festival` | Tới việc của bot | Bot chọn ô đất đang có thuê cao nhất; bằng nhau thì mã ô nhỏ hơn | YC-76 | Không (Demo) | |
| AC-19 | Trạng thái | Ô 12 chưa có chủ, hoặc của Mực | Mở thông tin ô | Giá 150 CR; thuê ghi "4 lần điểm tung" và "10 lần nếu có cả hai công ty", không ghi số CR đoán trước | YC-72 | Không (Demo) | |
| AC-20 | Trạng thái | Điện thoại dọc 390 × 844, toàn bàn; rồi phóng vào một ô | Nhìn bàn | Toàn bàn: thấy đủ 40 ô, không ô nào bị cắt, nhãn là số ô. Phóng vào: đọc được tên và giá. Cỡ chữ nút, thẻ không đổi | YC-67 | Không (Demo) | |
| AC-21 | Trạng thái | Đã tải đủ bàn | Nhìn giữa bàn | Có hồ tròn, hội chợ, phố nhà ống, làng quê, chợ như mẫu đã duyệt; cảnh không chồng ô nào; cốc xúc xắc nằm trong hồ | YC-83 | Không (Demo) | |
| AC-22 | Trạng thái | Đã tải đủ bàn | Đếm tam giác và lệnh vẽ của thị trấn | Tối đa 13.000 tam giác, 4 lệnh vẽ (chưa kể bóng) | YC-83 | Không (Demo) | |
| AC-23 | Ngoại lệ | Thị trấn chưa dựng xong hoặc lỗi | Mở bàn | Bàn, quân, nút vẫn dùng được; giữa bàn là nền cỏ và mặt hồ phẳng | YC-83, BR-12 | Không (Demo) | |
| AC-24 | Ngoại lệ | Bản lưu 8 trở về trước (bàn 24 ô) | Máy chủ mới khởi động | Không dựng lại ván đó, không hiện ở "Chơi tiếp"; dòng lưu vẫn còn trong PostgreSQL | YC-67 | Không (Demo) | |
| AC-25 | Trạng thái | Đã tải đủ bàn | Nhìn quanh bàn | Không còn khung gỗ: cả 40 ô nằm trên đảo, cách mép nước ít nhất 1 đơn vị; cây và đồ trên bãi không lấn lên ô; đảo tối đa 16.000 tam giác | YC-102 | Unit | Pass (25-12-2026) |
| AC-26 | Trạng thái | Đã tải đủ bàn, không ai làm gì | Nhìn bàn | Sóng, thuyền, mây, vòng quay, xe con chuyển động liên tục, chừng 30 khung mỗi giây, và nhịp này không bị tính là máy chậm. Giảm chuyển động hoặc mức hình thấp nhất thì cảnh đứng yên (trừ lúc rồng có việc, CN-32/AC-13). Xe cảnh sát đang chở người thì xe con ẩn đi | YC-102 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN26-01**: Bảng "Bàn 40 ô" của wiki là nguồn của tên, giá, thuê, phí xây. Đổi giá thì chạy `pnpm mo-phong` trước. (nguồn: YC-67)
- **BR-CN26-02**: Thuê công ty dùng tổng hai xúc xắc của lần tung đưa quân tới ô, kể cả lần tung ra khỏi Đảo Mất Sóng. Thẻ đưa quân tới công ty thì dùng lần tung gần nhất. (nguồn: YC-72, [Suy luận])
- **BR-CN26-03**: Thứ tự nhân thuê: đủ khu ×2 khi đất trống, rồi hội chợ ×2, rồi hệ số theo vòng; làm tròn lên một lần ở cuối. (nguồn: YC-76, YC-98)
- **BR-CN26-04**: Cả bàn có tối đa một hội chợ. Hội chợ gắn với ô đất, không gắn với người. Đang ở ô 20 mà có đất thì phải chọn, được chọn lại đúng ô cũ. (nguồn: Q-21 A)
- **BR-CN26-05**: Chọn chỗ mở hội chợ ghi một dòng nhật ký 0 CR. (nguồn: BR-08)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bàn 3D | Mọi người trong phòng | 40 ô, tên, giá, dấu hội chợ, thị trấn quanh hồ | Chạm ô để xem | AC-07, AC-20 … AC-23 |
| Chọn chỗ mở hội chợ | Người tới lượt | Danh sách ô đất của mình, thuê hiện tại và thuê sau khi gấp đôi | Chạm ô trên bàn hoặc trong danh sách, bấm "Mở hội chợ ở đây" | AC-05, AC-08 |
| Dòng chờ | Người khác | "<tên> đang chọn chỗ mở hội chợ" | Không | AC-08 |
| Thông tin ô | Mọi người | Câu đùa của ô đất; cách tính thuê công ty; "Đang có hội chợ" | Đóng | AC-19 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-21 | Hội chợ kéo dài bao lâu | Phương án A (chủ dự án, 24-12-2026): cả bàn một hội chợ, giữ tới khi có người chọn ô khác. Đây là cách đã dùng khi mô phỏng |
| YC-76 | Ô có hội chợ đổi chủ hoặc về vô chủ | Đổi chủ thì ở lại, về vô chủ thì hết (quyết định của Claude) |
| YC-76 | Bến xe, công ty có mở hội chợ được không | Không: YC-76 ghi "ô đất" (quyết định của Claude) |
| YC-67 | Giá chốt | Dùng đúng bảng của wiki; mô phỏng bằng luật thật ở phần CN-22 cuối đợt E rồi mới chỉnh (quyết định của Claude) |
| YC-67 | Ván 24 ô đang chơi dở | Không chuyển sang bàn mới: vị trí, chủ ô và giá không khớp. Dòng lưu không bị xoá (quyết định của Claude) |
| YC-76 | Màn chọn chỗ mở hội chợ chưa có trong bảng thiết kế đã duyệt | Dùng lại khung danh sách của màn "Đất của tôi" (quyết định của Claude) |
| YC-83 | "Phải nhẹ" là bao nhiêu | Mẫu dựng khoảng 11.800 tam giác, chốt trần 13.000. Đo trên điện thoại, chậm thì bớt cây (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở: bàn, thị trấn và cách chơi đã duyệt ở bảng thiết kế; thời hạn hội chợ theo Q-21.

### 7.1 Gói, tầng, chiều phụ thuộc
- `packages/rules`: `board.ts` thay dữ liệu bàn; `festival.ts` (mới) giữ luật hội chợ; `rent.ts` nhận thêm điểm tung và ô hội chợ.
- `apps/server`: `GameRoom.ts` thêm lệnh và bước; `state.ts`, `save.ts` thêm trường.
- `apps/web`: `board/layout.ts` đổi bố cục; `board/town.ts` (mới) dựng hình thị trấn, `board/Town.tsx` (mới) vẽ, thay phần `Harbor` của `Scenery.tsx`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` 16 → 17. Các CN khác của đợt E dùng chung bản 17, vì cả đợt lên cùng lúc.

| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `pickFestival` | `{ tile }`, số nguyên 0–39 | `not-your-turn`, `no-seat`, `no-festival`, `not-a-lot`, `not-owner`, `bad-command` | AC-05, 10, 11, 13, 14 |
| `roll`, `endTurn` ở bước `festival` | như cũ | `must-pick-festival` | AC-12 |
| Nhật ký `festival` | `from` là người chọn, `tile`, 0 CR | | BR-CN26-05 |

`TurnStep` thêm `festival`. Kiểm mã ô ở các lệnh khác đổi từ `< 24` sang `< BOARD.length`.

### 7.3 Luật (`packages/rules`)
- `DistrictId` gồm 8 khu: `xom-cuoi-thang`, `pho-an-vat`, `khu-cong-so`, `khu-song-ao`, `mien-tinh-truong`, `lang-thi-phi`, `khu-dai-gia`, `dinh-xa-hoi`.
- `Tile.kind`: `lot` (thêm `joke`), `station`, `utility`, `event` (thêm `deck: 'hen-xui' | 'troi-oi'`), `fee` (thêm `amount`), và bốn góc `salary`, `signalLost`, `festival`, `transfer`. `station` thay `ferry`.
- `SIGNAL_LOST_TILE` = 10, `TRANSFER_TILE` = 30, `FESTIVAL_TILE` = 20. Từ ô 10 tung tối đa 12 bước chỉ tới ô 22, nên `rollWhileLost` vẫn không chạm ô 30.
- `rentOf(input)` đổi sang một tham số dạng đối tượng, thêm `diceTotal` và `festival`; trả thêm `festival: boolean`. Danh sách tham số hiện đã có năm mục.
- `canPickFestival(tile, player, owners)` → `{ ok: true }` hoặc `{ ok: false, reason }`; `festivalChoices(player, owners)` trả các ô đất của người đó; `festivalAfter(festival, owners)` trả -1 khi ô đã về vô chủ.

### 7.4 State và lưu trữ
- State công khai thêm `festival` (mã ô, -1 là chưa có). `RentState` thêm `festival`.
- `SAVE_VERSION` 8 → 9; `readableSave` chỉ nhận từ 9. Không sửa schema SQL, không xoá dòng cũ.
- Hoàn tác: quay về bản máy chủ trước thì các ván bàn 24 ô lại đọc được; ván bản 9 thì không.

### 7.5 Quyền và chống trùng
`pickFestival` đi qua `checkTurn` như `buy`: đúng `gameId`, `commandId` chưa dùng, `stateVersion` khớp, đúng người tới lượt.

### 7.6 Giao diện và 3D
- `tilePlacement` trả thêm bề ngang và bề sâu của ô. Góc 1,5 × 1,5; ô cạnh 1 × 1,5; nửa bàn 6. Những chỗ đang coi ô là 1 × 1 phải đọc số này: `Board.tsx`, `TileText.tsx`, `Owners.tsx`, `placement.ts`, `tokenPlacement`.
- `Stage.tsx`: đế, cầu, đèn, khung bóng đổ nới theo bàn 12 × 12. `View.tsx`: tính lại độ phóng toàn bàn và phóng vào hồ.
- Thị trấn chuyển từ mẫu dựng đã duyệt: hình dựng bằng code, gộp một lưới, màu theo đỉnh. Mặt hồ là lưới riêng. Dựng sau khi mô hình ô đã xong, như bến cảng hiện nay.
- Dấu hội chợ trên ô: cờ dây và chữ "×2". `data-testid` mới: `festival-pick`, `festival-option-<ô>`, `festival-now`.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- Mã ô 9, 15, 18, 22, 24 còn viết thẳng trong code và test sẽ trỏ sang ô khác mà không báo lỗi kiểu. Tìm hết trước khi đổi dữ liệu.
- Bước `festival` chen giữa lần tung đôi và lần tung tiếp: dùng lại `rollAgainAfterDecision` như bước `buy`.
- Thuê công ty đọc `lastRoll` đã ghi trước khi xét ô; không đọc lại ở trình duyệt để đoán tiền (BR-13).
- 40 mặt ô dùng chung một ảnh chữ: giữ cỡ ảnh trong mức điện thoại chịu được.
- Dựng 11.800 tam giác bằng code chạy trên luồng chính: làm lúc trình duyệt rảnh để không khựng (YC-56).

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: `advance` (`packages/rules/src/board.ts:76`), `resolveLanding` và `finishLanding` (`apps/server/src/GameRoom.ts:719`, `:862`), `Fallback` và cách tải sau cùng của `Harbor` (`apps/web/src/board/Scenery.tsx`).

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/{board,rent,turn,cards,signal,info}.ts; packages/protocol/src/index.ts; apps/server/src/{GameRoom,state,save}.ts; apps/web/src/board/{layout,placement,Board,TileText,Owners,Stage,View,Scenery}
- Vùng ảnh hưởng: gần như toàn bộ packages/rules, apps/server (kể cả sim/) và apps/web, hơn 3 module
- CN bị ảnh hưởng: CN-01 … CN-10, CN-13 … CN-19, CN-22 … CN-25
- Vùng dùng chung: BOARD, giao thức, state schema, SaveData, tilePlacement, quy ước mô hình, data-testid
- Contract: đổi lệnh, state công khai, bản lưu; PROTOCOL_VERSION 17, SAVE_VERSION 9
- Test sẽ chạy: toàn bộ Vitest và Playwright
- Đo bằng: graphify, cộng Grep cho các mã ô viết thẳng
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thay `BOARD` | mọi nơi import `BOARD`; test luật, e2e dùng mã ô cũ | Cao | Làm trên một nhánh chung của đợt E; đổi dữ liệu cùng test của từng CN |
| Giới hạn mã ô `< 24` | `apps/server/src/GameRoom.ts:154`, `:159`, `:167`, `:168` | Cao | Đổi sang `BOARD.length` ngay ở task đầu |
| Đổi chữ ký `rentOf` | `packages/rules/src/info.ts`, `apps/server/src/GameRoom.ts`, `apps/server/src/sim/game.ts:269` | Vừa | TypeScript báo mọi chỗ gọi |
| Ô không còn vuông | `apps/web/src/board/layout.ts:11`, `placement.ts:34`, `:83` | Vừa | AC-07 kiểm không chồng ô |
| Bàn to hơn trên điện thoại | `apps/web/src/board/View.tsx:22` | Vừa | AC-20; so với bản mẫu 390 × 844 |
| Bỏ đọc bản lưu cũ | `apps/server/src/save.ts:11`, `store.ts:97` | Vừa | Dòng lưu giữ nguyên; báo chủ dự án trước khi lên bản thật |

## 9. Lịch sử thay đổi
- 24-12-2026: làm xong cả đợt E. Đo thị trấn: 11.755 tam giác
- 24-12-2026 · DY-17, DY-18: Tạo spec.
- 24-12-2026 · DY-26: bảng thuê ở mục 6 của wiki giảm 25% từ 3 nhà trở lên; AC-01 so theo bảng mới.
- 25-12-2026 · DY-31: AC-26 lên 30 khung mỗi giây, đều nhịp (CN-17/AC-21).
- 25-12-2026 · DY-27: thêm AC-25, AC-26. Đo trên Intel HD 530, khung 390 × 844 nét gấp đôi, một khung tính cả chờ GPU lúc xoay bàn: không có đảo 16,6 ms, đảo đứng yên 21,6 ms, đảo chuyển động 21,6 ms; lệnh vẽ 19 → 32; để yên thì CPU khoảng 4%. Chưa đo trên điện thoại thật. Chủ dự án chọn chuyển động liên tục, không tự dừng khi vắng người chơi.
