# CN-08 · Trả nợ, thế chấp, phá sản và kết thúc ván: Spec

> Wiki: ../../wiki.md › CN-08 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (xử lý ba lệnh đã khai báo `sellBuilding`, `mortgage`, `unmortgage`; thêm bước `debt`, giai đoạn `ended` và trường state công khai; chạm 4 module: rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, người chơi bán được nhà nửa giá, thế chấp và chuộc lô trong lượt mình. Ai phải trả mà thiếu CR thì vào bảng trả nợ: lượt dừng tới khi bán, thế chấp đủ để trả; không thể đủ thì phá sản ngay, tài sản về chủ nợ hoặc về ngân hàng. Còn một người thì ván kết thúc và mọi người thấy người thắng.
- **Nguồn:** YC-01, YC-19, YC-46 (thay YC-20, DY-02); BR-01, BR-02, BR-03, BR-05, BR-06, BR-08, BR-09; Q-01 (giá thế chấp), Q-08
- **Phụ thuộc:** CN-03 (giá lô), CN-04 (thuê), CN-05 (công trình, kho), CN-06 (phí Mất tín hiệu), CN-07 (phí ô 15, lá Bảo trì, Thẻ thông hành)
- **Không làm:**
  - Nút Bỏ cuộc: Q-15 chưa trả lời. CN-08 không có cách tự xin phá sản.
  - Giao dịch giữa người chơi để lấy tiền trả nợ: CN-09.
  - Ván mới sau khi kết thúc, phòng chờ: CN-20. CN-08 chỉ khoá ván ở giai đoạn `ended`.
  - Nhật ký tiền đầy đủ, hoạt ảnh phá sản, âm thanh: CN-15, CN-19. CN-08 hiện một dòng cho lần phá sản gần nhất.
  - Mất kết nối giữa lúc trả nợ: ghế vẫn giữ, nợ vẫn chờ (BR-06); tạm dừng ván là CN-12.

## 2. Luồng chính
1. Trong lượt mình (bước `roll` hay `end`), Kính mở mục "Tài sản": mỗi lô, phà Kính có một dòng với nút "Bán nhà (+25 CR)", "Thế chấp (+60 CR)" hay "Chuộc (66 CR)".
2. Kính đứng Bến Bình Minh của Mực (thuê 44 CR) khi chỉ có 30 CR. Máy chủ tính: 30 CR cộng nửa giá công trình, cộng giá thế chấp các lô chưa thế chấp của Kính, đủ 44, nên mở bảng trả nợ: bước `debt`, mọi người thấy "Kính đang trả nợ Mực 44 CR".
3. Kính thế chấp Phòng Thư (+60 CR). Vừa đủ thì máy chủ tự trả: Kính còn 46, Mực +44, hết nợ, lượt đi tiếp (Kết thúc lượt, hoặc tung tiếp nếu vừa ra đôi).
4. Lần khác Kính thiếu mà bán hết cũng không đủ: máy chủ cho Kính phá sản ngay. Nợ Mực: Mực nhận hết CR, nửa giá công trình và các lô của Kính. Nợ ngân hàng: lô của Kính về vô chủ, xoá thế chấp, công trình về kho.
5. Còn một người chưa phá sản: ván kết thúc, mọi người thấy "Mực thắng ván".

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-08/AC-yy`. Test Unit gọi hàm luật thuần (BR-04).

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính 100 CR, có cả khu Phố Bí Danh (05, 07, 08) chưa có nhà | Kính thế chấp ô 08 (giá 120) | Kính 160 CR; ô 08 thế chấp | YC-19, Q-01 | Không (bỏ, DY-17) | |
| AC-02 | Chính | Kính 160 CR, ô 08 đang thế chấp | Kính chuộc ô 08 | Trả 66 (60 + 10%): còn 94 CR; ô 08 hết thế chấp | YC-19 | Không (bỏ, DY-17) | |
| AC-03 | Chính | Kính nợ, có ô 06 cấp 2 | Kính bán 1 nhà ở ô 06 | Nhận 35 (2/3 phí xây 50): ô 06 cấp 1 | YC-169 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Kính nợ, có ô 39 khách sạn | Kính bán 1 cấp ở ô 39 | Nhận 135 (2/3 phí xây 200): ô 39 cấp 4 | YC-169 | Unit | Pass (24-12-2026) |
| AC-05 | Chính | Mực có đủ 37 và 39, đất trống, vòng 1; Kính 30 CR, có ô 14 đất trống | Kính đứng ô 39 (thuê 100) | Mở nợ: Kính nợ Mực 100, lý do thuê; Kính vẫn 30, Mực chưa nhận gì (bán hết được 105, tổng 135 ≥ 100) | YC-169, BR-05 | Unit | Pass (24-12-2026) |
| AC-06 | Chính | Kính đang nợ Mực 100, có 30 CR và ô 14 đất trống | Kính gửi `payDebt` kèm bán ô 14 | Bán và trả trong một lần: Kính 35 CR, Mực +100; ô 14 vô chủ; hết nợ | YC-169 | Unit | Pass (24-12-2026) |
| AC-07 | Chính | Kính 10 CR, có ô 01 đất trống (bán được 40); Mực đòi thuê 100 | Kính đứng ô của Mực | Phá sản (10 + 40 < 100): Mực +10 CR và nhận ô 01; Kính bị loại | YC-78 | Unit | Pass (24-12-2026) |
| AC-08 | Chính | Kính 20 CR, có bến xe 05 và ô 01 cấp 1 | Lá trên cùng của bộ Trời Ơi là "Chốt đơn lúc 2 giờ sáng", Kính lật lá đó (trả 240) | Phá sản (20 + 135 + 40 + 35 = 230 < 240): ô 01, 05 vô chủ, cấp 0 | YC-78 | Unit | Pass (24-12-2026) |
| AC-09 | Chính | Hai người, Kính phá sản | Máy chủ xử lý phá sản | Giai đoạn `ended`, người thắng là Mực; mọi lệnh sau đó nhận `reason` = `game-over` | YC-01, YC-78 | Unit | Pass (21-12-2026) |
| AC-10 | Chính | Hai trình duyệt, chơi tới khi có người nợ rồi phá sản | Nợ, bán, trả; phá sản | Cả hai tab: người khác thấy Kính đang trả nợ ai, bao nhiêu; trả xong ván đi tiếp; phá sản thì thấy tài sản về ai và người thắng | YC-01, YC-169, YC-78 | Tay | Pass (24-12-2026) |
| AC-11 | Ngoại lệ | Kính có 05 cấp 1, 07 cấp 0, 08 cấp 0 | Kính thế chấp ô 07 | `reason` = `has-buildings` | YC-19 | Không (bỏ, DY-17) | |
| AC-12 | Ngoại lệ | Kính có 05, 07, 08 cấp 2, 2, 1 | Kính bán nhà ở ô 08 | `reason` = `uneven` | YC-19 | Không (bỏ, DY-17) | |
| AC-13 | Ngoại lệ | Kính nợ; ô 01 cấp 0 | Kính gửi bán 1 nhà ở ô 01 | `reason` = `no-building`; không bán gì | YC-169 | Unit | Pass (24-12-2026) |
| AC-14 | Ngoại lệ | Ô 08 đã thế chấp / chưa thế chấp / Kính 50 CR mà chuộc cần 66 | Kính thế chấp / chuộc / chuộc | `already-mortgaged` / `not-mortgaged` / `not-enough-credits` | YC-19 | Không (bỏ, DY-17) | |
| AC-15 | Ngoại lệ | Ô 08 thế chấp, Kính có 05 và 07 | Kính xây ở ô 05 | `reason` = `mortgaged` | BR-09 | Không (bỏ, DY-17) | |
| AC-16 | Trạng thái | Ô 08 của Mực đang thế chấp | Kính đứng ô 08 | Không trả thuê; CR hai người không đổi | BR-09 | Không (bỏ, DY-17) | |
| AC-17 | Trạng thái | Kính đang nợ | Kính gửi `roll`, `endTurn`, `buy`, `build`, `useCard`, `payJail` | `reason` = `in-debt` | BR-05, YC-169 | Không (Demo) | |
| AC-18 | Quyền | Kính đang nợ | Mực gửi `payDebt` | `reason` = `not-your-turn` | Wiki mục Vai trò | Unit | Pass (24-12-2026) |
| AC-19 | Ngoại lệ | Kính nợ, gửi bán ô của Mực | — | `reason` = `not-owner` | BR-01 | Unit | Pass (24-12-2026) |
| AC-20 | Trạng thái | Kính không nợ | Kính gửi `payDebt` | `reason` = `no-debt`; ngoài lúc nợ không bán được nhà đất | YC-169 | Unit | Pass (24-12-2026) |
| AC-21 | Trạng thái | Kính 40 CR, có ô 09 đất trống | Kính đứng ô 38 (trả 50), rồi bán ô 09 và trả | Nợ ngân hàng 50, lý do phí; bán được 80: còn 70 CR, hết nợ | YC-169 | Unit | Pass (24-12-2026) |
| AC-22 | Trạng thái | Kính 30 CR, có 2 ô cấp 1; lá trên cùng là "Nhà dột đúng mùa mưa" (đòi 80) | Kính rút | Nợ ngân hàng 80, lý do thẻ | YC-169 | Không (Demo) | |
| AC-23 | Trạng thái | Kính Mất tín hiệu, đã thử 2 lần, 30 CR, có ô 09 | Trượt lần ba | Nợ ngân hàng 50, lý do Mất tín hiệu; quân đã đi; trả xong mới xử lý ô đứng | YC-169 | Unit | Pass (24-12-2026) |
| AC-24 | Trạng thái | Kính ra đôi rồi đứng ô phí, thiếu tiền | Kính trả xong nợ | Vẫn được tung tiếp (bước `roll`) | YC-169 | Unit | Pass (23-12-2026) |
| AC-25 | Trạng thái | Ba người; Kính phá sản trong lượt mình | Máy chủ xử lý phá sản | Ván tiếp tục; lượt sang người sau Kính, bước `roll`; dòng Kính có " · phá sản", không còn tới lượt | YC-78 | Không (Demo) | Pass (21-12-2026) |
| AC-26 | Trạng thái | Kính 10 CR phá sản vì nợ Mực, có ô 14 cấp 1 và giữ Thẻ thông hành | Kính bán hết vẫn thiếu, bấm Chịu thua (CN-35) | Mực nhận ô 14 đất trống và 75 CR (10 + 2/3 phí xây 100); Thẻ thông hành về cuối bộ của nó | YC-78 | Unit | Pass (24-12-2026) |
| AC-27 | Trạng thái | Kính đang nợ | Kính đóng tab rồi mở lại | Không phá sản; vẫn nợ như cũ; bảng trả nợ hiện lại | BR-06 | Không (Demo) | Pass (23-12-2026) |
| AC-28 | Ngoại lệ | Kính gửi `payDebt` | Gửi lại cùng `commandId` | Lần hai nhận kết quả cũ, `duplicate: true`; chỉ bán và trả một lần | BR-02 | Unit | Pass (24-12-2026) |
| AC-29 | Trạng thái | Kính có khách sạn ô 23, 19 và 21 cấp 4; kho 2 nhà | Kính bán ở ô 23 | Kho không đủ 4 nhà: ô 23 về cấp 0, nhận 300 (nửa giá 5 cấp); kho 2 nhà, khách sạn +1 | YC-19 | Không (bỏ, DY-17) | |
| AC-30 | Chính | Kính có 90 CR, nợ Mực 450 CR tiền thuê; có ô 06 cấp 2, 08, 14 cấp 1, 39, công ty 12; 390 × 844 | Bấm bán ở vài dòng, bấm "Làm lại", bấm bán tới khi đủ rồi bấm trả | Đầu bảng ghi "Bạn còn thiếu 360 CR", giảm dần theo từng lần bấm; nút chính ghi "Thiếu … CR" và tắt; đủ thì ghi "Trả Mực 450 CR". "Làm lại" bỏ hết phần đã chọn. Chưa bấm trả thì trang kia không thấy gì đổi | YC-169, YC-84 | E2E | Pass (24-12-2026) |
| AC-31 | Ngoại lệ | Kính nợ 100, có 30 CR, ô 01 cấp 1 | Gửi `payDebt` chỉ bán 1 nhà ô 01; gửi bán đất ô 01 mà chưa bán nhà | `not-enough-credits`; `has-buildings`; cả hai lần không bán gì, vẫn nợ | YC-169 | Không (Demo) | |
| AC-32 | Trạng thái | Kính đang nợ | Kính mở "Tuỳ chọn", chọn "Giao dịch" | Đề nghị được như CN-09; đủ CR thì tự trả nợ | YC-169, YC-80 | Không (Demo) | |
| AC-33 | Chính | Kính có ô 39 cấp 1 (đất 400, nhà 200) | Bán hết ở vòng 29, 30, 40, 90; phá sản vì nợ Mực ở vòng 29, 30 lúc còn 10 CR | Nhận 400, 600, 600, 600; Mực nhận 145 và 210 | YC-169 | Unit | Pass (27-12-2026) |

**Kiểm tay AC-10** (nợ và phá sản phụ thuộc xúc xắc): chạy `pnpm dev:server`, `pnpm dev:web`, mở hai tab `?name=Kinh` và `?name=Muc`, mua và xây nhiều, chơi tới khi một người nợ rồi phá sản (có thể dùng script bấm nút tự động). Trên cả hai tab: mục "Tài sản" có đủ ba loại nút và đổi CR đúng số ghi trên nút; khi nợ, dòng `debt` hiện và nút tung, Kết thúc lượt bị khoá; thế chấp đủ thì nợ tự trả; khi phá sản, dòng `last-bankrupt` và `winner` đúng chữ.

## 4. Quy tắc riêng
- **BR-CN08-01**: Giá thế chấp lô hay phà bằng nửa giá mua; chuộc bằng giá thế chấp cộng 10%, làm tròn lên. (nguồn: Q-01 A cho giá thế chấp, chốt 21-12-2026; YC-19 cho 10%)
- **BR-CN08-02**: Bán công trình trả lại nửa phí xây của khu cho mỗi cấp bỏ đi, bán đều: chỉ bán ở lô có cấp cao nhất trong khu. Bán khách sạn thì lô về cấp 4, lấy 4 nhà từ kho, trả khách sạn về kho; kho thiếu 4 nhà thì lô về cấp 0, nhận nửa phí xây cho cả 5 cấp. (nguồn: YC-19; phần kho thiếu nhà là quyết định của Claude)
- **BR-CN08-03**: Thế chấp được khi cả khu không còn công trình; phà thế chấp lúc nào cũng được. Lô thế chấp không sinh thuê; khu có lô thế chấp không xây được (BR-09); vẫn tính đủ khu để gấp đôi thuê các lô khác, vẫn tính số phà. (nguồn: YC-19, BR-09; phần tính đủ khu là quyết định của Claude)
- **BR-CN08-04**: Thế chấp, chuộc, bán công trình chỉ trong lượt mình ở bước `roll`, `end`, hoặc `debt` (chuộc không làm được khi đang nợ). (nguồn: Q-08 A)
- **BR-CN08-05**: Phải trả mà thiếu CR (thuê, phí ô 15, lá Bảo trì, phí Mất tín hiệu lần ba): nếu CR + nửa phí xây của mọi cấp công trình + giá thế chấp mọi lô, phà chưa thế chấp ≥ số nợ thì mở nợ (bước `debt`), không trả từng phần; mỗi lần bán hay thế chấp mà CR đủ thì máy chủ tự trả hết và đi tiếp. Không đủ thì phá sản ngay. (nguồn: YC-19, BR-05; người dùng chốt "tự động khi bán hết vẫn không đủ" 21-12-2026)
- **BR-CN08-06**: Phá sản vì nợ người chơi: chủ nợ nhận hết CR, nửa phí xây của mọi công trình (công trình về kho), mọi lô, phà (lô đang thế chấp vẫn thế chấp). Vì nợ ngân hàng: lô, phà về vô chủ, xoá thế chấp, công trình về kho, CR mất. Thẻ thông hành đang giữ về cuối bộ. Người phá sản ra khỏi thứ tự lượt. (nguồn: YC-46, DY-02; thẻ về bộ là quyết định của Claude)
- **BR-CN08-07**: Còn đúng một người chưa phá sản: giai đoạn `ended`, ghi người thắng, mọi lệnh trả `game-over`. Ván kết thúc đúng một lần. (nguồn: YC-01)

Bảng giá thế chấp / chuộc (CR):

| Ô | 01 | 02 | 04 | 05 | 06 | 07 | 08 | 10 | 11 | 13 | 14 | 16 | 17 | 18 | 19 | 21 | 23 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Thế chấp | 30 | 30 | 40 | 50 | 100 | 50 | 60 | 70 | 70 | 80 | 90 | 90 | 100 | 100 | 110 | 110 | 130 |
| Chuộc | 33 | 33 | 44 | 55 | 110 | 55 | 66 | 77 | 77 | 88 | 99 | 99 | 110 | 110 | 121 | 121 | 143 |

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN08-L1**: Bỏ thế chấp và chuộc: BR-CN08-01 đến BR-CN08-04 cùng bảng giá thế chấp hết hiệu lực; bỏ lệnh `mortgage`, `unmortgage`, `sellBuilding`, state `mortgaged`. (nguồn: YC-169)
- **BR-CN08-L2**: Bán nhà được 2/3 phí xây mỗi cấp; bán đất, bến xe, công ty được 2/3 giá mua, làm tròn tới 5 CR. Từ vòng 30 (lúc tiền thuê bắt đầu tăng, BR-CN24-L1) được đủ tiền đã bỏ ra. Ô về vô chủ. Đất còn nhà thì bán hết nhà trước. (nguồn: YC-169)
- **BR-CN08-L3**: `payDebt` là `{ sales: [{ tile, levels, land }] }`: máy chủ kiểm cả danh sách, bán và trả nợ trong một lần; thiếu thì không làm gì. Phần đang chọn chỉ nằm ở máy người nợ. (nguồn: YC-84, mẫu "Bấm Trả thì mới bán thật")
- **BR-CN08-L4**: Giá trị thanh lý = CR + giá bán lại mọi cấp nhà và mọi ô (BR-CN08-L2). Nhỏ hơn số nợ thì phá sản ngay; chủ nợ là người chơi hay khoản vay ngân hàng tới hạn thì còn một nhịp năn nỉ, khất, vay (CN-35/BR-CN35-06). (nguồn: YC-78)
- **BR-CN08-L5**: Phá sản vì nợ người chơi: nhà bán theo BR-CN08-L2, chủ nợ nhận tiền và đất trống. Vì nợ ngân hàng: ô về vô chủ. (nguồn: YC-78, Q-20)
- **BR-CN08-L6**: Mẫu màn "Thiếu tiền" không có nút Giao dịch, nên để trong "Tuỳ chọn". (quyết định của Claude)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Mục "Cần tiền gấp?" trong bảng Xây nhà (`asset-list`, mỗi dòng `asset-row`) | Người tới lượt, bước `roll`, `end`, `debt` | Đóng sẵn; đang nợ thì mở sẵn và tên là "Kiếm tiền trả nợ". Câu giải thích thế chấp; mỗi lô, phà của mình kèm số nhà, tiền chuộc lại hoặc "Đang thế chấp" | `sell-building` "Bán nhà, nhận 25 CR" (khách sạn: "Bán khách sạn, nhận …"), `mortgage` "Nhận 60 CR", `unmortgage` "Chuộc 66 CR"; không làm được thì thay nút bằng lý do | AC-01 → AC-04, AC-10, AC-30 |
| Dòng `debt` | Mọi người khi có nợ | "Kính đang trả nợ Mực 44 CR" (ngân hàng: "… nợ ngân hàng 100 CR"); người nợ thấy thêm " · đang có 30 CR" | — | AC-05, AC-10 |
| Dòng `last-bankrupt` | Mọi người | "Kính phá sản, tài sản về Mực" / "Kính phá sản, tài sản về ngân hàng" | — | AC-07, AC-08, AC-10 |
| Dòng `winner` | Mọi người khi `ended` | "Mực thắng ván"; nút tung, Kết thúc lượt ẩn | — | AC-09, AC-10 |
| Dòng người chơi | Mọi người | Thêm " · phá sản" | — | AC-25 |
| Danh sách lô sở hữu (`owned`) | Mọi người | Lô thế chấp có " (thế chấp)" | — | AC-01 |

`data-testid` mới: `asset-list`, `asset-row`, `sell-building`, `mortgage`, `unmortgage`, `debt`, `last-bankrupt`, `winner`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-01 | Giá thế chấp | Nửa giá mua, người dùng chốt 21-12-2026 (BR-CN08-01) |
| YC-19 | Lúc nào phá sản | Tự động khi bán hết vẫn không đủ, người dùng chốt 21-12-2026 (BR-CN08-05) |
| YC-20 → YC-46 | Nợ ngân hàng thì tài sản đi đâu | Về ngân hàng vô chủ, không đấu giá, người dùng chốt 21-12-2026 (DY-02) |
| YC-19 | Trả nợ từng phần hay một lần | Một lần khi đủ, máy chủ tự trả ngay sau lần bán hay thế chấp làm đủ CR; không có nút "Trả nợ" (quyết định của Claude) |
| — | Kho thiếu 4 nhà khi bán khách sạn | Lô về cấp 0, nhận nửa phí 5 cấp (BR-CN08-02) (quyết định của Claude) |
| — | Lô thế chấp có làm mất "đủ khu" | Không: vẫn gấp đôi các lô khác, vẫn tính số phà, như bản cờ gốc (quyết định của Claude) |
| — | Thẻ thông hành của người phá sản | Về cuối bộ (quyết định của Claude) |
| — | Chủ nợ nhận lô thế chấp | Vẫn thế chấp, chuộc sau theo giá thường; không trả phí ngay (quyết định của Claude) |
| — | Nợ phí Mất tín hiệu lần ba | Quân đi ngay; xử lý ô đứng sau khi trả xong nợ (quyết định của Claude) |
| — | Tên `reason` mới | `in-debt`, `game-over`, `has-buildings`, `already-mortgaged`, `not-mortgaged`, `mortgaged`, `no-building`; dùng lại `uneven`, `not-owner`, `not-a-lot`, `not-enough-credits` (quyết định của Claude) |
| CN-04 AC-05, CN-06 AC-13, CN-07 AC-08, AC-09 | Cách tạm "trả hết số đang có" | CN-08 thay bằng bảng trả nợ; các AC đó ghi `Không (bỏ, CN-08)` và một dòng ở mục 9 của spec mỗi CN (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. Ba quyết định để mở, người dùng chốt 21-12-2026 khi lập spec:

**Quyết định 1: giá thế chấp (Q-01, phần còn chờ).**
- Đã chọn: nửa giá mua, chuộc +10%.
- Không chọn: bảng riêng từng lô (thêm một bảng số phải duyệt, không thêm gì cho bản thử).

**Quyết định 2: lúc phá sản.**
- Đã chọn: máy chủ tự cho phá sản khi bán hết vẫn không đủ; đủ thì mở bảng trả nợ.
- Không chọn: người chơi tự bấm "Phá sản" (thành nút bỏ cuộc trá hình, Q-15 chưa chốt).

**Quyết định 3: tài sản khi phá sản vì nợ ngân hàng.**
- Đã chọn: về ngân hàng vô chủ, xoá thế chấp; người sau đứng lên thì mua như thường. Lệch chữ thiết kế "đấu giá tài sản", nên ghi DY-02 (YC-20 → YC-46).
- Không chọn: đấu giá kín lần lượt từng lô (đúng thiết kế nhưng kéo dài mỗi lô 20 giây).

### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules` (giá thế chấp, kiểm bán, thế chấp, chuộc, giá trị bán hết, phá sản) ← `apps/server` (bước `debt`, lệnh, phá sản, kết thúc) → đồng bộ → `apps/web` (mục Tài sản, dòng nợ, phá sản, người thắng). Không có chiều phụ thuộc mới.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` tăng lên **8**. Ba lệnh đã khai báo, nay xử lý:

| Lệnh | Payload | `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `mortgage` | `CommandBase & { tile }` | `bad-command`, `wrong-phase`, `game-over`, `not-your-turn`, `stale-state`, `must-decide`, `auction-running`, `not-a-lot`, `not-owner`, `already-mortgaged`, `has-buildings` | AC-01, AC-11, AC-14, AC-18 → AC-20 |
| `unmortgage` | `CommandBase & { tile }` | như trên, thêm `in-debt`, `not-mortgaged`, `not-enough-credits` | AC-02, AC-14, AC-17 |
| `sellBuilding` | `CommandBase & { tile }` | như `mortgage`, thay hai lý do cuối bằng `no-building`, `uneven` | AC-03, AC-04, AC-12, AC-13, AC-29 |

`roll`, `endTurn`, `build`, `payJail`, `useCard`, `unmortgage` khi đang nợ: `in-debt`. Mọi lệnh khi `ended`: `game-over`. `build` thêm `mortgaged`.

State công khai: `GamePhase` thêm `'ended'`; `TurnStep` thêm `'debt'`; `GameSnapshot` thêm `mortgaged: Record<string, boolean>`, `debt: { debtor, creditor, amount, reason: '' | 'rent' | 'fee' | 'card' | 'signal' }` (`debtor` rỗng là không nợ, `creditor` rỗng là ngân hàng), `lastBankrupt: { player, creditor }`, `winner: string`; `PlayerSnapshot.bankrupt: boolean`.

### 7.3 Luật (`packages/rules`)
File mới `src/debt.ts`:
- `MORTGAGE_INTEREST = 0.1`; `mortgageValue(tile)`, `redeemCost(tile)` (BR-CN08-01).
- `type Mortgaged = Record<string, boolean>`.
- `checkMortgage(tile, player, owners, levels, mortgaged)`, `checkUnmortgage(tile, player, credits, owners, mortgaged)`, `checkSell(tile, player, owners, levels, bank)` trả `{ ok: true, … } | { ok: false, reason }`.
- `liquidationValue(player, credits, owners, levels, mortgaged)` (BR-CN08-05).
- `bankrupt(player, creditor, state)` trả owners, levels, mortgaged, bank, CR chủ nợ nhận (BR-CN08-06).
- Sửa `rentOf` (thêm `mortgaged`, lô thế chấp trả `null`), `checkBuild` (thêm `mortgaged`, lý do `mortgaged`).

### 7.4 State và lưu trữ
Schema `GameState` thêm `mortgaged: t.map('boolean')`, `debt: DebtState`, `lastBankrupt: BankruptState`, `winner: t.string()`; `PlayerState.bankrupt: t.boolean()`. Trường riêng của phòng: việc còn lại sau khi trả nợ (`finish` hay xử lý ô `tile`). Chưa lưu PostgreSQL (CN-10).

### 7.5 Quyền và chống trùng
Ba lệnh mới đi qua `handle` (bảng `handled`, BR-02), `checkTurn`, `pendingDecision`, rồi kiểm theo bảng 7.2. Đang nợ thì `pendingDecision` trả `in-debt` cho mọi lệnh trừ `mortgage`, `sellBuilding`. Phá sản chỉ xảy ra trong lượt người nợ, do máy chủ tự làm.

### 7.6 Giao diện và 3D
- `useGame`: thêm `mortgage(tile)`, `unmortgage(tile)`, `sellBuilding(tile)`.
- `App.tsx`: mục "Tài sản" thay chỗ mục "Xây" hay đặt ngay dưới; dòng `debt`, `last-bankrupt`, `winner`; " · phá sản"; " (thế chấp)" trong danh sách lô.
- Bàn 3D: không đổi (công trình theo `levels` đã có). Skill chuyên môn: không cần.

### 7.7 Thư viện mới
Không.

### 7.8 Chỗ dễ sai
- Mọi chỗ đang dùng `payRent` để trả thiếu ở máy chủ (thuê, phí ô 15, lá Bảo trì, phí Mất tín hiệu) chuyển sang một hàm `charge(debtor, creditor, amount, reason, next)` chung.
- Phí Mất tín hiệu lần ba: hàm luật `rollWhileLost` vẫn trả `paid`; máy chủ thấy `paid < fee` thì hoàn lại phần đã trừ và mở nợ đủ 50.
- Phá sản trong lượt mình: chuyển lượt sang người kế trước khi bỏ người phá sản khỏi `order`.
- Đấu giá và chọn thứ tự chỉ tính người chưa phá sản.
- Giá trị bán hết tính khách sạn là 5 cấp.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại: `checkBuild` ở `packages/rules/src/build.ts` (gọi từ `apps/server/src/GameRoom.ts:552`, `apps/web/src/App.tsx:240`, `:281`, `:79`); `rentOf`, `payRent` ở `packages/rules/src/rent.ts` (gọi từ `apps/server/src/GameRoom.ts:503`, `packages/rules/src/cards.ts:73`, `:93`, `packages/rules/src/signal.ts:41`); `collectRent`, `drawCard`, `chargeFee` gọi từ `resolveLanding` (`apps/server/src/GameRoom.ts:386`, `:387`, `:388`); `finishLanding` gọi từ `:389`, `buy` `:582`, `closeAuction` `:683`; `rollWhileLost` gọi từ `roll` `:361`; ba lệnh đã khai báo ở `packages/protocol/src/index.ts:24`–`26`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/debt.ts (mới), packages/rules/src/rent.ts (rentOf), packages/rules/src/build.ts (checkBuild), packages/rules/src/index.ts, packages/protocol/src/index.ts, apps/server/src/GameRoom.ts (resolveLanding, collectRent, chargeFee, drawCard, rollWhileLost, finishLanding, endTurn, messages), apps/web/src/net/useGame.ts, apps/web/src/App.tsx
- Vùng ảnh hưởng: 12 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-04, CN-05, CN-06, CN-07, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; data-testid; hàm luật rentOf, checkBuild
- Contract: xử lý sellBuilding, mortgage, unmortgage; reason mới; GamePhase 'ended', TurnStep 'debt'; GameSnapshot thêm mortgaged, debt, lastBankrupt, winner; PlayerSnapshot.bankrupt; PROTOCOL_VERSION 7 → 8
- Test sẽ chạy: packages/rules/src/*.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thay trả thiếu bằng nợ ở 4 chỗ | `apps/server/src/GameRoom.ts:386`–`:389`, `:361` | Cao | Một hàm `charge` chung; chạy thử hai client nhiều lượt như CN-06, CN-07 |
| `rentOf`, `checkBuild` thêm tham số | `apps/server/src/GameRoom.ts:503`, `:552`; `apps/web/src/App.tsx:79`, `:240`, `:281` | Vừa | Tham số mặc định `{}`; test cũ của CN-04, CN-05 phải còn xanh |
| Phá sản bỏ người khỏi thứ tự lượt | `endTurn`, đấu giá, `checkTurn` trong `apps/server/src/GameRoom.ts` | Cao | AC-25; chạy thử ba client |
| Thêm bước, giai đoạn, trường state | `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx` | Vừa | `PROTOCOL_VERSION` 8; `pnpm typecheck`; e2e cũ |

## 9. Lịch sử thay đổi
- 24-12-2026 (DY-16): mục Tài sản thành "Cần tiền gấp?", đóng sẵn, có giải thích. Sửa chữ ở AC-10, thêm AC-30.
- 21-12-2026: Tạo spec. Ba quyết định để mở (giá thế chấp Q-01, lúc phá sản, tài sản khi nợ ngân hàng) chốt với người dùng; quyết định 3 lệch thiết kế nên ghi DY-02 (YC-20 → YC-46).
- 21-12-2026: Hoàn tất CN-08. AC-01..09 qua test Unit; AC-16, 17, 22, 25 thấy khi chạy thử bằng client thật; AC-10 kiểm tay trên hai trang Edge (nợ ngân hàng tự trả sau khi bán nhà, phá sản về người chơi, người thắng). Dòng thuê/phí/thẻ/phí Mất tín hiệu chưa trả đổi chữ "thiếu" thành "nợ".
- 23-12-2026 · DY-06: sửa AC-04 (bán công trình ở Thượng Tầng nhận 60 thay vì 75).
- 23-12-2026: Kiểm nốt case còn trống. AC-11, AC-12, AC-13, AC-14, AC-15, AC-18, AC-19, AC-20, AC-21, AC-23, AC-24, AC-26, AC-28, AC-29 bằng Unit (`apps/server/src/GameRoom.test.ts`). AC-27 trên trang thật với máy chủ thật. Sửa AC-29 từ 375 xuống 300 CR (sót khi làm DY-06, code đã đúng).
- 24-12-2026 · DY-17, DY-19: thêm AC-31, AC-32; sửa AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-10, AC-13, AC-17, AC-18, AC-19, AC-20, AC-21, AC-22, AC-23, AC-26, AC-28, AC-30; bỏ AC-01, AC-02, AC-11, AC-12, AC-14, AC-15, AC-16, AC-29. Thêm mục 4.1.
- 24-12-2026 · DY-25: sửa AC-24: ra đôi không còn trả thuê nên dùng ô phí.
- 24-12-2026 · DY-26: bán lại được 2/3 thay cho nửa giá; sửa AC-03 đến AC-08, AC-21 đến AC-23, AC-26, AC-30, BR-CN08-L2, L4, L5.
- 25-12-2026 · DY-29: dòng "Mực thắng ván" thay bằng màn kết thúc ván (CN-28/AC-22).
- 26-12-2026 · DY-33: thiếu tiền thuê của người chơi thì chưa phá sản ngay mà chờ năn nỉ, vay hay chịu thua (CN-35/BR-CN35-06); sửa AC-26.
- 27-12-2026 · DY-52: từ vòng 30 bán lại được đủ giá; thêm AC-33, sửa BR-CN08-L2, L4, L5.
