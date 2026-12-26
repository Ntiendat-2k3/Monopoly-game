# CN-37 · Rồng giữa hồ phun nước, quắp tiền: Spec

> Wiki: ../../wiki.md › CN-37 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi luật tiền và giao thức)

## 1. Mục tiêu và phạm vi
Cứ vài vòng thì cả bàn cùng có chuyện: rồng trồi lên giữa hồ phun nước tặng tiền, hoặc quắp tiền một nhà. Bỏ dòng tiền mặt ở màn Giao dịch vì đã có vay nợ và lì xì.
- **Nguồn:** YC-133, YC-163, YC-143, YC-148; BR-01, BR-02, BR-03, BR-07, BR-08
- **Phụ thuộc:** CN-24 (vòng), CN-32 (rồng v2), CN-34 (giá từng ô), CN-35, CN-36
- **Không làm:** rồng ở bộ hình cũ (chỉ có thẻ báo); câu đọc thành tiếng cho rồng.

## 2. Luồng chính
1. Chọn xong thứ tự, vào vòng 1: rồng tặng mỗi nhà 50 CR.
2. Hết vòng 9, sang vòng 10: rồng trồi lên giữa hồ, phun nước; mỗi nhà thêm 100 CR, thẻ báo "Rồng phun nước tặng cả bàn".
3. Vòng 30 thuê ×2 thì tặng 200, vòng 35 thuê ×3 thì 300, từ vòng 40 thuê ×5 thì 500. Rồng đòi cống ở CN-38.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-37/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Các vòng 1 đến 60 | Tính tiền tặng | Vòng 1 và 5: 50; 10 đến 25: 100; 30: 200; 35: 300; từ 40: 500; vòng không chia hết cho 5: 0 | YC-163 | Unit | Pass (26-12-2026) |
| AC-02 | Chính | Kính 500, Mực 60, Song 0 | Tới vòng 5 | Lấy 100 của Kính, hoặc 60 của Mực, hoặc 0 của Song, tuỳ số ngẫu nhiên; vòng khác không lấy | YC-163 | Không (bỏ, DY-36) | |
| AC-03 | Chính | Hai người 2.000 CR, vòng 9 | Người cuối hết lượt | Vòng 10, mỗi người 2.100, một dòng nhật ký `spray` 100; sang vòng 11 thì không có gì | YC-163 | Unit | Pass (26-12-2026) |
| AC-04 | Ngoại lệ | Mực 40 CR, vòng 4 | Sang vòng 5, trúng Mực | Mực còn 0, không mang nợ, không phá sản; nhật ký `snatch` 40 | YC-163 | Không (bỏ, DY-36) | |
| AC-05 | Chính | Vòng 14 | Sang vòng 15, trúng Kính | Cả hai +100 rồi Kính −100; nhật ký `spray` rồi `snatch` | YC-163 | Không (bỏ, DY-36) | |
| AC-06 | Chính | Kính 200 CR nợ Mực 240, hạn vòng 10 | Sang vòng 10 | Được tặng 100 trước, trả nợ sau: Kính còn 60, bước `roll` | YC-163 | Unit | Pass (26-12-2026) |
| AC-07 | Chính | Mực có Thẻ thông hành | Kính mở Giao dịch, chọn thẻ, để giá 80; Mực trả giá 90; Kính nhận | Màn không có dòng tiền mặt; bên chưa có gì thì "Chưa có gì để đổi"; Kính −90, Mực +90 | YC-133 | E2E | Pass (26-12-2026) |
| AC-08 | Chính | Rồng đang nằm hay còn đang ẩn; hay lần trước còn chưa xong | Phun nước, thu tiền | Trước giây 3,8 rồng cao hơn 4 đơn vị giữa hồ; chỗ sát mặt nước nằm gọn trong lòng hồ (bán kính 2,3); đường đi liền mạch; lần nào cũng phun nước, chỉ lúc tặng mới có mưa tiền; hết màn (9,6 và 8,9 giây) thì rời hồ. Gọi lần nữa khi chưa xong thì diễn lại từ đầu | YC-163, YC-143, YC-148 | Unit | Pass (26-12-2026) |
| AC-09 | Chính | Hai trang, vòng 9 | Người cuối hết lượt | Cả hai trang thấy thẻ báo rồng phun nước, mỗi nhà thêm 100, có dòng nhật ký | YC-163 | E2E | Pass (26-12-2026) |
| AC-10 | Chính | Hai trạng thái liền nhau | Có `spray`, `snatch`, `tribute` (đủ cống), hai thứ một lúc, hay cùng lúc có người cháy túi | Cảnh phun nước; cảnh thu; cảnh thu; phun nước; rồng lặn | YC-163, YC-148 | Unit | Pass (26-12-2026) |
| AC-11 | Chính | Đĩa đang nằm giữa hồ | Rồng trồi lên giữa hồ | Đĩa, cốc, xúc xắc khuất hẳn trước khi rồng lên; suốt lúc rồng ở hồ không thấy đĩa; hết màn thì đĩa nằm lại đúng chỗ, giữ nguyên mặt xúc xắc | YC-143 | Unit | Pass (26-12-2026) |
| AC-12 | Ngoại lệ | Rồng đang lặn hay đang ở giữa hồ | Có người xóc (bot, hay người dùng hình cũ không có rồng) | Rồng rời hồ ngay, đĩa về chỗ trong 0,6 giây, xóc như thường; rồng về nằm quanh đảo, không quay lại hồ | YC-143 | Unit | Pass (26-12-2026) |
| AC-13 | Trạng thái | Tới lượt mình, rồng đang phun nước | Nhìn nút Tung | Nút ghi "Chờ chút", hết màn mới tung được. Hình cũ, giảm chuyển động hay máy không có GPU thì không có rồng nên tung được ngay | YC-143 | Không (Demo) | |
| AC-14 | Trạng thái | Điện thoại dọc và máy tính | Rồng trồi lên | Máy hạ thấp lại gần, thấy trọn con rồng, không bị thẻ báo che; sấm chớp không quá ba lần cả màn; hết màn máy về chỗ cũ | YC-143 | Không (Demo) | |
| AC-15 | Chính | Rồng đang nằm quanh đảo | Rồng tặng hay thu tiền | Đầu lặn trước, đuôi lặn sau, 2 giây thì khuất hẳn; đảo rung mỗi lúc một mạnh, sóng vỗ quanh bờ; rồi mới phá nước lên giữa hồ, gầm một tiếng; xong màn thì trồi lên nằm lại chỗ cũ | YC-148 | Unit | Pass (26-12-2026) |
| AC-16 | Chính | Tới lượt bot, rồng vừa tặng tiền | Chờ | 10 giây đầu bot chưa tung, không cắt ngang cảnh rồng; sau 11,2 giây thì tung | YC-148 | Unit | Pass (26-12-2026) |
| AC-17 | Chính | Rồng vừa gầm xong giữa hồ | Lao xuống | Vọt cao hơn lúc gầm, 1,35 giây thì đầu bổ xuống nước trong lòng hồ; sau đó chỗ cao nhất của thân thấp dần, đuôi khuất sau cùng ở giây thứ 3 | YC-150 | Unit | Pass (26-12-2026) |
| AC-18 | Trạng thái | Vừa vào ván, rồng còn đang tải; hoặc đang ở tab khác lúc rồng tặng | Rồng tải xong trong 8 giây; hoặc mở lại tab trong 20 giây mà chưa ai tung | Chưa thấy rồng thì tiền và nút Tung chờ; rồng tới là diễn đủ màn. Mở lại tab thì màn tặng diễn lại từ đầu | YC-162 | Không (Demo) | Pass (27-12-2026) |

## 4. Quy tắc riêng
- **BR-CN37-01**: Vòng 1 và 5 mỗi nhà 50 CR. Từ vòng 10, vòng chia hết cho 5: mỗi nhà 100 CR nhân mức thuê của vòng (×1, ×2 từ vòng 30, ×3 từ 35, ×5 từ 40). (nguồn: YC-163)
- **BR-CN37-02**: Bỏ theo DY-36: rồng quắp tiền thay bằng đòi cống (BR-CN38-01 → 03).
- **BR-CN37-03**: Cả hai tính lúc sang vòng, tặng trước, quắp sau, rồi mới thu nợ tới hạn của người mở vòng. "Nhà" là người chơi còn trong ván, kể cả đang có bot đánh thay.
- **BR-CN37-04**: Giao dịch không có tiền mặt riêng. Ô và thẻ đều có giá ngay trên dòng; cho tiền thì dùng Lì xì, thiếu tiền thì dùng Vay nợ. (nguồn: YC-133)
- **BR-CN37-05**: Đĩa nhường chỗ cho rồng thì chưa ai xóc được trên máy đó: nút Tung chờ hết màn phun nước. Đây là ngoại lệ của BR-CN32-01. Máy chủ không chờ rồng: lệnh tung của người khác tới thì rồng lặn ngay. (nguồn: YC-143; quyết định của Claude)

## 5. Màn hình
- Thẻ báo ghi phần mình được; vòng 30, 60 vừa tặng vừa đòi cống.
- v2: nước hồ xoáy lên, đĩa chìm xuống; rồng phá nước phóng lên cuộn một vòng, gầm về phía người chơi, ngửa đầu phun; rồi lộn một vòng trên cao, lao thẳng xuống giữa vòng thân của mình; đĩa nổi lại. Trời tối, sấm chớp, sóng xung kích, rung màn hình. Trước đó máy đứng xa cho thấy rồng đang nằm quanh đảo lặn xuống, đảo rung, rồi mới bay lại gần hồ. Phun nước 9,3 giây, thu tiền 8,6 giây. Giảm chuyển động hay mức hình thấp nhất thì chỉ có thẻ báo.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-163 | "Mỗi nhà" là người chơi hay căn nhà đã xây | Người chơi, vì vế sau nói "lấy tiền ngẫu nhiên của 1 nhà" [Giả định] |
| YC-163 | Bao nhiêu là hợp lý | Gần bằng tiền thuê trung bình một người trả trong một lượt ở vòng đó: 93 ở vòng 29, 211 ở vòng 30, 340 ở vòng 35, 550 từ vòng 40 (bốn người). Tặng mỗi 4 vòng thì ván bốn người dài thêm 8 đến 15 vòng nên chọn mỗi 5 vòng (quyết định của Claude, theo mô phỏng) |
| YC-163 | Vòng 1 tặng bao nhiêu | 50 (người dùng để Claude chọn) |
| YC-133 | Bỏ tiền mặt thì mua Thẻ thông hành bằng gì | Thẻ có giá riêng như ô đất, sẵn 50 CR (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `packages/rules/src/dragon.ts`: `sprayAt`, `snatchAt`; máy chủ và mô phỏng dùng chung.
- `LogReason` thêm `spray`, `snatch`; `PROTOCOL_VERSION` 26, `SAVE_VERSION` giữ 10. Lệnh giao dịch không đổi: giá của thẻ đi bằng `credits` của bên nhận thẻ.
- `board/lake.ts`: các mốc giây của màn diễn (thẻ báo, tiếng, camera cùng đọc) và ba số mà rồng ghi, đĩa và camera đọc: `clear`, `wanted`, `quake`. `dragonRise.ts`: nước xoáy, nước nổ, sóng xung kích, sét (DY-37).
- `dragonSwim.ts` thêm kiểu bơi `lake`; `dragonSpray.ts` thêm cột nước xoè và mưa.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
| Thay đổi | Nơi bị ảnh hưởng | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Bơm tiền vào ván | Độ dài ván | Cao | Mô phỏng 1.500 ván mỗi cột, đặt trần |
| Tiền đổi lúc sang vòng | `passTurn`, thu nợ tới hạn | Vừa | AC-03 → AC-06 |
| Bỏ tiền mặt | Gợi ý đủ khu, trả giá, CN-34/AC-14 | Vừa | Phần chênh dồn vào giá ô; AC-07 |

Mô phỏng 1.500 ván mỗi cột, số vòng 10% / giữa / 90%:

| Số người | Không có rồng | × 10 không trần | × 10 trần 100 |
| --- | --- | --- | --- |
| 2 | 38 / 48 / 66 | 42 / 58 / 113 | 39 / 49 / 68 |
| 3 | 43 / 53 / 73 | 55 / 86 / 150 | 45 / 58 / 83 |
| 4 | 47 / 61 / 84 | 69 / 105 / 189, 30% không dứt | 54 / 72 / 107 |

## 9. Lịch sử thay đổi
- 26-12-2026: Tạo spec (DY-34).
- 26-12-2026 · DY-36: sửa AC-01, AC-09, bỏ AC-02, AC-04, AC-05 (rồng đòi cống ở CN-38; trần tặng còn 80).
- 26-12-2026 · DY-37: sửa AC-08, thêm AC-11 → AC-14, BR-CN37-05 (đĩa nhường chỗ, màn trồi lên mới).
- 26-12-2026 · DY-40: sửa AC-08, AC-10, AC-12, thêm AC-15, AC-16 (rồng lặn, đảo rung rồi mới chui lên hồ; đủ cống cũng có cảnh; quắp tiền cũng phun nước; bot chờ hết cảnh).
- 26-12-2026 · DY-41: sửa AC-08, thêm AC-17 (lao xuống nước cho thật, màn dài thêm 0,3 giây; máy lùi ra rồi rồng mới trồi lên quanh đảo).
- 26-12-2026 · DY-48: sửa AC-01, AC-03, AC-06, AC-08, AC-09, AC-10, BR-CN37-01 (tặng mỗi 5 vòng, tiền theo mức thuê; `PROTOCOL_VERSION` 28).
- 27-12-2026 · DY-49: thêm AC-18 (đợi rồng tải xong, diễn lại khi mở lại tab); nguồn YC-159 đổi thành YC-160.
