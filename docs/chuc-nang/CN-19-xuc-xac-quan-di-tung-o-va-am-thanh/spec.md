# CN-19 · Xúc xắc, quân đi từng ô và âm thanh: Spec

> Wiki: ../../wiki.md › CN-19 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (chạm `App.tsx`, `Tokens.tsx` mà CN-15, CN-16, CN-18 dùng)

## 1. Mục tiêu và phạm vi
Xong chức năng này, mỗi lần tung thấy hai xúc xắc lăn giữa bến cảng, quân đi lần lượt từng ô tới đích, và nghe được các việc chính trong ván.
- **Nguồn:** YC-37, YC-38, YC-58; BR-08, BR-10, BR-12, BR-13, BR-14
- **Phụ thuộc:** CN-02; dùng lại CN-06 (Mất tín hiệu, Điều chuyển), CN-15 (nhật ký, giảm chuyển động), CN-16, CN-18 (làm mờ khi che quân)
- **Không làm:**
  - Nhạc nền (Q-18), thanh chỉnh âm lượng.
  - Vật lý xúc xắc: kết quả do máy chủ chốt, trình duyệt chỉ diễn lại (BR-13).
  - Giấu số và nút trong lúc xúc xắc lăn: hoạt ảnh không được chặn thao tác (BR-12).
  - Tiền bay giữa hai chân dung: CN-14.

## 2. Luồng chính
1. Kinh ở ô 05 bấm Tung, máy chủ ra 3 + 4: hai xúc xắc lăn rồi dừng ở mặt 3 và 4, có tiếng lăn.
2. Quân của Kinh nhảy qua 06, 07 … tới 12, mỗi ô một tiếng gõ. Trang của Mực thấy và nghe giống vậy.
3. Đứng lô của Mực: quân tới nơi thì có tiếng thu thuê.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-19/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Quân ở ô 05; quân khác ở ô 36 | Tung 3 + 4; tung 2 + 3 | Đi qua 06, 07, 08, 09, 10, 11, 12; quân kia đi qua 37, 38, 39, 00, 01 | YC-37, BR-13 | E2E | Pass (24-12-2026) |
| AC-02 | Chính | Quân ở ô 28; quân ở ô 04 vừa ra đôi hai lần | Tung 1 + 1; tung đôi lần ba 5 + 5; rồi đi theo cai ngục | Lần đầu đi qua 29, 30 rồi đứng đó; lần sau không đi ô nào. Đi theo cai ngục thì xe chở tới 10, không xóc lại | YC-37, BR-13 | E2E | Pass (24-12-2026) |
| AC-03 | Chính | Máy chủ gửi một mặt từ 1 tới 6 | Xúc xắc dừng | Đúng mặt đó ngửa lên; hai mặt đối nhau cộng lại bằng 7 | YC-37, BR-13 | E2E | Pass (22-12-2026) |
| AC-04 | Chính | Lần tung trước là 1 + 2 | Tung lại ra đúng 1 + 2: khi đi, khi thử thoát Mất tín hiệu, khi chọn người đi trước | Vẫn nhận ra là một lần tung mới. Vào lại ván, sang ván mới hay nối lại sau khi lỡ nhiều lệnh thì không diễn lại | YC-37 | E2E | Pass (22-12-2026) |
| AC-05 | Chính | Đang trong ván | Tung và đi; mua, mua lại; thu thuê; phá sản hoặc rời ván; có người thắng; đi theo cai ngục | Có đúng các tiếng `roll`, `step` mỗi ô, `siren` suốt quãng xe chạy (tắt chuyển động thì không), `buy`, `rent`, `bankrupt`, `win`; tiếng thu thuê phát sau khi quân tới nơi | YC-38, Q-18 | E2E | Pass (24-12-2026) |
| AC-06 | Trạng thái | Đang nhìn bàn, lượt của mình (người khác tung thì ngắn hơn, CN-28/AC-09) | Tung ra 12 | Cốc úp xuống đĩa ngay trên mặt hồ, xóc tới giây thứ 3, mở ra trong 0,5 giây, giây 3,9 quân bắt đầu đi, 0,16 giây mỗi ô; quân dừng đúng ô máy chủ gửi; điện thoại dọc phóng vào hồ lúc xóc; xong thì bàn ngừng vẽ | YC-37, YC-58, YC-83 | Không (Demo) | |
| AC-07 | Trạng thái | Quân đang đi trên máy mình, máy khác đã xong | Người kia tung tiếp | Nút chơi trên máy mình tắt tới khi quân dừng; lần tung mới tới thì quân trước về đích ngay, cốc úp xuống lần mới | BR-12 | Không (Demo) | |
| AC-08 | Trạng thái | Bật giảm chuyển động | Tung | Xúc xắc hiện mặt, quân ở ô đích ngay; vẫn có tiếng tung, không có tiếng từng ô | BR-10 | Không (Demo) | Pass (22-12-2026) |
| AC-09 | Trạng thái | Nút Âm thanh đang bật (mặc định) | Bấm tắt, tải lại trang, tung | Không có tiếng; nút vẫn ở trạng thái tắt | YC-38, Q-18 | Không (Demo) | Pass (22-12-2026) |
| AC-10 | Ngoại lệ | Trình duyệt chặn âm thanh khi chưa chạm trang, hoặc không có Web Audio | Có việc cần phát tiếng | Không báo lỗi, ván chơi bình thường | BR-12 | Không (Demo) | Pass (22-12-2026) |
| AC-11 | Trạng thái | Tab đang ẩn | Người kia tung, rồi mở lại tab | Tab ẩn không phát tiếng; mở lại thấy ngay quân ở ô đích | YC-37 | Không (Demo) | Pass (22-12-2026) |
| AC-12 | Chính | Máy chủ đã trả kết quả, cốc đang xóc | Nhìn bảng ở cả hai máy | Chưa hiện số vừa tung, chỗ đứng mới hay nút mua; nút là "Đang xóc…"; cốc mở hẳn thì hiện số | YC-58 | E2E | Pass (26-12-2026) |
| AC-13 | Chính | Tới lượt bot | Bot tung | Bot tung sau 2 giây; việc kế tiếp chỉ làm sau lần tung ít nhất 6 giây, khi các máy đã xóc và đi xong | YC-58 | Unit | Pass (23-12-2026) |
| AC-14 | Trạng thái | Cốc vừa mở ra 5 và 3 | Nhìn màn hình | Có "5 + 3 = 8" như mẫu "Mở cốc, xem kết quả"; nút chính ghi "Đi 8 ô" | YC-58, YC-85 | Không (Demo) | |
| AC-15 | Trạng thái | Thẻ đưa quân sang ô khác (CN-07) | Lật thẻ | Quân đi tới ô thẻ trước; lá lật ra cho đọc xong, quân mới chuyển thẳng tới ô mới, không xóc lại | YC-37, YC-89 | Không (Demo) | |
| AC-16 | Chính | Quân bị bắt ở ô bất kỳ trừ 10 | Bấm "Đi" | Xe đón ở mép trong đúng ô đó, chạy trên đường (không lấn ô, không lấn hồ) theo chiều ngắn hơn, tới cổng ô 10 trong dưới 4 giây; quân lên xe từ chỗ đang đứng, đi theo xe, xuống đúng chỗ đứng ở ô 10 | YC-91 | E2E | |
| AC-17 | Trạng thái | Quân đang được chở đi | Nhìn hai trang, điện thoại dọc và máy tính | Cả hai trang thấy xe chạy; điện thoại lùi ra xem cả bàn; tới nơi xe biến mất. Cây, nhà không mọc trên đường. Bật giảm chuyển động thì quân tới ngay, không có xe | YC-91, BR-12 | Không (Demo) | |
| AC-18 | Chính | Đang ở bàn, không ai làm gì | Chờ | Con sóng to đầu tiên sau 8 đến 15 giây, các con sau cách nhau 20 đến 45 giây; sóng tiến dần vào, chạm bờ ở giây 2,6 rồi tràn lên cát, không tới cỏ, giây 7,5 rút hết, không giật cục | YC-136 | Unit | Pass (26-12-2026) |
| AC-19 | Trạng thái | Âm thanh bật; rồi tắt; rồi bật giảm chuyển động hay dùng hình cũ | Sóng to vào bờ | Nghe ầm ì từ xa, ầm một tiếng đúng lúc bọt chạm bờ, rồi rì rào; tắt âm thanh thì chỉ có bọt; giảm chuyển động hay hình cũ thì chỉ có tiếng. Rồng đang diễn thì sóng to đợi | YC-136, BR-10 | Không (Demo) | |
| AC-20 | Chính | Vừa tung, cốc đã mở, quân đang đi tới ô phải trả thuê, hay ô làm mình mắc nợ | Nhìn bảng và bàn ở cả hai máy | Chỉ thấy số vừa tung và "Đi N ô". Tiền, dòng nợ, "phá sản", chủ ô, nhà, nhật ký, chuông tới lượt vẫn như trước lần tung; quân dừng thì mọi thứ đổi cùng lúc. Tạm dừng, rớt mạng thì thấy ngay | YC-144 | E2E | Pass (26-12-2026) |
| AC-21 | Chính | Mỗi người 1.000; sang vòng có trộm móc 20, rồng phun 80, bà con cho Mực 100 | Các cảnh diễn lần lượt | Tiền và thẻ báo đổi giữa từng cảnh, đúng lúc chuyện xảy ra: 980, 980; rồi 1.060, 1.060; rồi Mực 1.160. Còn ít nhất 2,4 giây để đọc thẻ | YC-144 | Unit | Pass (26-12-2026) |
| AC-22 | Trạng thái | Quân đang đi | Người khác lì xì, trả giá | Quân đi tiếp cho xong, báo chuyện của ô trước rồi mới báo chuyện kia | YC-144 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN19-01**: Chữ, số và nút theo trạng thái máy chủ ngay lập tức; hoạt ảnh chỉ diễn ra trên bàn 3D. (nguồn: BR-12) Riêng lúc xóc, đi, lật lá thì theo BR-CN19-03.
- **BR-CN19-02**: Âm thanh tổng hợp bằng Web Audio trong code, không dùng file ngoài. (nguồn: BR-14)
- **BR-CN19-03**: Từ lúc có kết quả tới khi quân dừng (hay lá lật xong 3,2 giây), màn hình giữ trạng thái trước đó và nút chơi tắt; cốc mở hẳn ở giây 3,5 thì thêm đúng số vừa tung. Bật giảm chuyển động thì xúc xắc không giữ, lá vẫn giữ. Bot chờ 4,5 giây sau lần tung mới làm việc kế tiếp. (nguồn: YC-58, YC-144, thời lượng là quyết định của Claude)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN19-L1**: Đĩa và cốc theo mẫu "Xóc cốc ngay trên hồ", nằm trong hồ, không chạm bờ và thị trấn. (nguồn: YC-83)
- **BR-CN19-L2**: Xe chỉ dùng khi đi theo cai ngục; lá thẻ đưa quân đi chỗ khác thì vẫn chuyển thẳng. Bot chờ 4,5 giây sau khi đi, như sau một lần tung. (nguồn: YC-91; quyết định của Claude)
- **BR-CN19-L3**: Sóng to chỉ là cảnh và tiếng: tính trên từng máy, không gửi gì qua mạng, không chặn nút. Tab ẩn thì không có. (nguồn: YC-136, BR-12)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bàn 3D | Mọi người trong phòng | Hai xúc xắc giữa bến, quân đi | Không | AC-01 … AC-08 |
| Góc trên bàn | Từng máy | Nút "Âm thanh", `data-testid="sound"` | Bật, tắt | AC-09 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-18 | Âm thanh gồm gì | Chỉ tiếng hiệu ứng, có nút tắt và nhớ lựa chọn (chủ dự án, 22-12-2026) |
| YC-37 | Biết có lần tung mới bằng gì | So hai ảnh chụp trạng thái liên tiếp, không thêm trường vào giao thức (quyết định của Claude) |
| YC-37 | Tung chọn người đi trước có xúc xắc không | Có, quân không đi (quyết định của Claude) |
| YC-37 | Xúc xắc sau khi dừng | Nằm lại giữa bến tới lần tung sau; vào lại ván thì hiện sẵn mặt của lần tung gần nhất (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở.

### 7.1 Gói, tầng, chiều phụ thuộc
- `apps/web/src/board/motion.ts` (mới), thuần: so hai ảnh chụp ra lần tung, đường đi, tiếng cần phát; vị trí quân theo thời gian.
- `apps/web/src/board/Dice.tsx` (mới), `apps/web/src/sound.ts` (mới). Sửa `Tokens.tsx`, `App.tsx`, `settings.ts`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
Không đổi.

### 7.3 Luật (`packages/rules`)
Không đổi; đường đi dùng lại `BOARD`, `TRANSFER_TILE`.

### 7.4 State và lưu trữ
Không đổi. Lựa chọn âm thanh nhớ ở `localStorage` khoá `benden.sound`.

### 7.5 Quyền và chống trùng
Không chạm.

### 7.6 Giao diện và 3D
Vị trí quân tính từ thời điểm bắt đầu, không cộng dồn theo khung hình: tab ẩn hay máy chậm vẫn về đúng đích. `invalidate()` trong lúc còn chuyển động.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- Phần làm mờ của khách sạn và mô hình ô phải theo chỗ quân đang đi, không theo ô đích.
- `AudioContext` tạo trước khi người chơi chạm trang thì bị treo: chỉ tạo ở lần chạm hay phím đầu tiên.
- Nhật ký chỉ giữ 100 dòng: tìm dòng mới theo `seq`, không theo độ dài.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/web/src/App.tsx, board/Tokens.tsx, settings.ts
- Vùng ảnh hưởng: 3 file, 2 module (web/board, App.tsx)
- CN bị ảnh hưởng: CN-02 (hiện quân), CN-15 (giảm chuyển động), CN-16, CN-18 (làm mờ)
- Vùng dùng chung: data-testid (thêm `sound`), tilePlacement (chỉ đọc)
- Contract: không đổi
- Test sẽ chạy: apps/web/e2e/*.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Vị trí quân tính theo khung hình | `Tokens.tsx`, phần làm mờ | Vừa | AC-01, AC-02; chụp lúc đang đi và lúc dừng |

## 9. Lịch sử thay đổi
- 23-12-2026 (DY-11): xúc xắc lăn đổi thành cốc úp đĩa, xóc 3 giây (AC-06, AC-07, AC-12, AC-13, BR-CN19-03).
- 22-12-2026: Tạo spec.
- 24-12-2026 · DY-17, DY-19: thêm AC-14, AC-15; sửa AC-01, AC-02, AC-05, AC-06, AC-07. Thêm mục 4.1.
- 24-12-2026 · DY-21: sửa AC-02, AC-15.
- 24-12-2026 · DY-23: sửa AC-02, AC-05 (tiếng còi); thêm AC-16, AC-17, BR-CN19-L2 (đường và xe chở ra tù).
- 25-12-2026 · DY-28: sửa AC-06 (lần của người khác xóc ngắn hơn).
- 26-12-2026 · DY-35: thêm AC-18, AC-19, BR-CN19-L3 (tiếng sóng to vỗ bờ).
- 26-12-2026 · DY-38: sửa AC-07, AC-12, BR-CN19-01, BR-CN19-03, thêm AC-20 → AC-22 (quân tới nơi, cảnh diễn tới lúc mới đổi tiền).
- 28-12-2026 · DY-54: AC-16, AC-17 chỉ áp dụng khi đảo chưa vỡ; đảo vỡ rồi thì trực thăng chở, xem CN-39/AC-22, AC-23.
