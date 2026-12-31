# CN-41 · Đảo bay thánh quang: Spec

> Wiki: ../../wiki.md › CN-41 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi luật, giao thức và hình bàn)

## 1. Mục tiêu và phạm vi
Vòng 21 chủ phòng chọn một trong ba kiểu bàn: đảo vỡ bốn (CN-39), đảo bay (CN này), map Tết (CN-42). Đảo bay: rồng chui từ hồ lên, kéo cả đảo qua cổng trời, chín rồng quấn trụ giăng xích giữ đảo trên không, rồng hóa thánh quang nằm ấp trứng giữa vườn.
- **Nguồn:** YC-178, YC-180 → YC-190, YC-192; BR-01, BR-02, BR-07, BR-08, BR-12, BR-13
- **Phụ thuộc:** CN-32 (rồng), CN-37 (rồng thưởng), CN-38 (rồng đòi cống, trộm, bão, vali), CN-39 (đảo vỡ), CN-40 (ma)
- **Không làm:** trộm và bão trên trời (người dùng bỏ); mua ô mây, ô sen; đổi kiểu đảo sau khi đã chọn.

## 2. Luồng chính
1. Vòng 20 rồng gầm, báo vòng sau đảo đổi hình.
2. Vòng 21 cả bàn chờ chủ phòng chọn đảo vỡ, đảo bay hay map Tết. Quá 20 giây thì máy chọn ngẫu nhiên.
3. Chọn đảo bay: nhà cửa giữ nguyên, trộm biến mất, bốn góc đảo vỡ ra, tám ô mây mọc trước và sau mỗi ô góc. Đường đi thành 48 ô.
4. Mỗi lần rồng mẹ bay thưởng hay đòi cống thì trứng nứt một vết và rồng nhìn sang cạnh khác. Đủ ba vết thì nở.
5. Nở rồi: cạnh rồng nhìn được chúc phúc; rồng con mỗi vòng ăn 50 CR của mỗi người; từ vòng 40 rồng con đậu lên một nhà, ai dừng ở đó khỏi trả thuê. Tới vòng 60 rồng mẹ thôi chúc phúc.
6. Dừng ở bến xe thì được hỏi lên vòng sen mười hai ô quanh ổ rồng.

| Mã ô | Ô | Chỗ | Vào thì |
| --- | --- | --- | --- |
| 48 | Đào Tiên | sau ô 00 | Ô đất rẻ nhất của mình còn xây được lên một cấp |
| 49 | Khóa Xích | trước ô 10 | Chọn một ô của người khác, tới hết hai vòng sau không thu thuê được |
| 50 | Chuông Trời | sau ô 10 | Ai đang đứng trên đất của mình thì đưa tiền mừng (BR-CN41-06) |
| 51 | Gió Lành | trước ô 20 | Cả bàn tiến ba ô, đứng yên ở đó |
| 52 | Cầu Vồng | sau ô 20 | Lượt sau khỏi tung, tự chọn đi 2 đến 12 ô |
| 53 | Sét Trời | trước ô 30 | Nhà cao nhất cả bàn mất một cấp, kể cả nhà mình |
| 54 | Gương Thần | sau ô 30 | Được đưa tới ô người đi trước vừa dừng, làm theo ô đó |
| 55 | Tòa Sen | trước ô 00 | Được tha lần rồng đòi cống kế tiếp |
| 56, 58, 60, 62, 64, 66 | Sao Vàng | vòng sen | Nhận thẻ Nửa Thuê |
| 57, 63 | Sao Băng | vòng sen | Kéo một người về một ô đất của mình, họ đưa tiền mừng (BR-CN41-06) |
| 59, 65 | Nguyệt Thực | vòng sen | Hết vòng này cả bàn trả nửa tiền thuê |
| 61, 67 | Thang Xuống | vòng sen | Chọn một trong bốn bến để xuống |

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-41/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Đảo đang bay | Đi hết một vòng | 48 ô, mỗi ô góc có một ô mây trước và một ô mây sau; vòng sen không nằm trên đường | YC-180 | Unit | Đạt 28-12-2026 |
| AC-02 | Chính | Đảo đang bay | Tung, lá đưa quân đi | Đi qua ô mây, qua ô 00 có lương; người ở vòng sen không nhặt vali, không gặp ma | YC-180 | Unit | Đạt 28-12-2026 |
| AC-03 | Chính | Chủ phòng có mặt; đã rời ván; mất mạng; cháy túi | Tới vòng 21 | Người chọn là chủ phòng, hay người vào phòng kế tiếp còn mặt; cháy túi vẫn chọn được | YC-192 | Unit | Pass (31-12-2026) |
| AC-04 | Chính | Vòng 20, có trộm, có tin bão | Sang vòng 21, chủ phòng chọn bay | Cả bàn chờ; người khác chọn bị từ chối; nhà giữ nguyên, trộm và tin bão biến mất; người mở vòng có thêm 34 giây | YC-178, YC-186, YC-192 | Unit | Pass (31-12-2026) |
| AC-05 | Chính | Chủ phòng không chọn | Quá 20 giây | Máy chọn ngẫu nhiên trong ba kiểu, mỗi kiểu một phần ba: số rút 0,2 ra đảo vỡ, 0,5 ra đảo bay, 0,8 ra map Tết; ván chạy tiếp | YC-192 | Unit | Pass (31-12-2026) |
| AC-06 | Chính | Đảo đang bay | Qua 16 vòng | Không có trộm, không báo bão, không nhà nào mất cấp vì bão | YC-186 | Unit | Đạt 28-12-2026 |
| AC-07 | Chính | Đảo đang bay; đảo vỡ | Rồng thưởng hay đòi cống ba lần | Mỗi lần một vết nứt, lần thứ ba thì nở; đảo vỡ thì không có trứng | YC-181 | Unit | Đạt 28-12-2026 |
| AC-08 | Chính | Trứng đã nở | Sang vòng 32; sang vòng 40 | Lấy 50 CR mỗi người, thiếu thì lấy hết; vòng 40 thôi ăn, đậu lên một nhà, vòng sau sang nhà khác | YC-182 | Unit | Đạt 28-12-2026 |
| AC-09 | Chính | Trứng đã nở, rồng nhìn cạnh dưới | Vào ô 06 của mình; của Mực | Của mình: +200 CR. Của Mực: trả nửa. Ô góc và lúc chưa nở thì không | YC-183 | Unit | Đạt 28-12-2026 |
| AC-10 | Chính | Rồng con đậu ô 06; có thẻ Nửa Thuê, có vảy | Vào ô 06 | Khỏi trả, thẻ và vảy giữ nguyên. Không có gì khác thì thẻ giảm nửa rồi hết. Không giảm chồng | YC-182, YC-184 | Unit | Đạt 28-12-2026 |
| AC-11 | Chính | Đứng gần ô mây | Vào Đào Tiên, Sét Trời, Gió Lành, Tòa Sen, Gương Thần | Đúng bảng ở mục 2 | YC-180 | Unit | Đạt 28-12-2026 |
| AC-12 | Chính | Mực đứng trên khách sạn của Kính: còn 10 CR; có 3.000 CR ở vòng 40 | Kính vào Chuông Trời; Khóa Xích | Mực đưa 10 CR, không mang nợ; đưa 500 CR, Vảy Rồng và thẻ Nửa Thuê còn nguyên. Ô bị khóa không thu thuê tới hết hai vòng sau | YC-180 | Unit | Đạt 28-12-2026 |
| AC-13 | Chính | Kính tới bến 05 | Chọn lên, rồi đi hết vòng sen | Đứng ở ô sen 59, lượt sau đi trong vòng, hết vòng hay ra đôi thì xuống lại bến 05, không bị hỏi lên lại | YC-184 | Unit | Đạt 28-12-2026 |
| AC-14 | Chính | Kính ở vòng sen | Vào Sao Băng, Thang Xuống, Nguyệt Thực | Đúng bảng ở mục 2 | YC-184 | Unit | Đạt 28-12-2026 |
| AC-15 | Chính | Kính có Cầu Vồng | Tới lượt | Chọn 2 đến 12 ô thay cho tung; ngoài khoảng đó bị từ chối | YC-180 | Unit | Đạt 28-12-2026 |
| AC-16 | Chính | Bản lưu cũ ghi đảo đã vỡ; Kính có Tòa Sen | Mở lại; rồng đòi cống | Vẫn là đảo vỡ; Kính khỏi góp, mất Tòa Sen | YC-178, YC-180 | Unit | Đạt 28-12-2026 |
| AC-17 | Chính | Hai trạng thái liền nhau: đảo bay lên; trứng nở; Gió Lành; Sao Băng | Xếp cảnh | Cảnh đảo bay chạy trước, bàn giữ hình cũ tới hết cảnh; người bị kéo, bị thổi không bị coi là vừa tung | YC-178, YC-181 | Unit | Đạt 28-12-2026 |
| AC-18 | Chính | Đảo đang bay | Vẽ bàn | Ô mây, ô sen không đè lên ô cũ hay lên nhau; quân đứng đúng trên ô | YC-180, YC-184 | Unit | Đạt 28-12-2026 |
| AC-19 | Chính | Hai trang điện thoại, vòng 20 | Sang vòng 21, chủ phòng chọn đảo bay | Trang chủ phòng có bảng chọn ba dòng `isle-sky`, `isle-broken`, `isle-tet`, trang kia thấy đang chờ; chọn xong cả hai thấy thẻ đảo bay và bàn mới | YC-178, YC-192 | E2E | Pass (31-12-2026) |
| AC-20 | Chính | Hai trang, đảo đang bay | Kính vào Sao Vàng; tới bến; có Cầu Vồng | Balo có thẻ Nửa Thuê; bảng hỏi lên vòng sen; bảng chọn số ô | YC-180, YC-184 | E2E | Đạt 28-12-2026 |
| AC-21 | Trạng thái | Đảo đang bay | Nhìn bàn, ba mức đồ họa | Giống bản mẫu đã duyệt: đêm sao, vườn, rồng ấp trứng, chín trụ, suối bốn góc. Mức thấp vẫn đủ mọi vật | YC-178, YC-185 | Không (Demo) | Đạt 28-12-2026, so ảnh chụp với bản mẫu; chưa xem trên điện thoại thật |
| AC-22 | Chính | Tiền thuê của ô là 9.000 CR; 60 CR | Tính tiền mừng ở vòng 21, 30, 35, 40; lúc Nguyệt Thực; ô bị khóa, rồng con đậu | 100, 200, 300, 500 CR; 60 CR, lúc Nguyệt Thực 30 CR; 0 CR | YC-187 | Unit | Đạt 28-12-2026 |
| AC-23 | Chính | Trứng đã nở, rồng nhìn một cạnh | Nhìn bàn; xem một ô ở cạnh đó | Biển ở cạnh đó ghi còn mấy vòng, tính cả vòng đang chơi: vòng 30 còn 5, vòng 34 "hết vòng này"; thẻ ô ghi tới hết vòng nào | YC-188 | Unit | Đạt 28-12-2026 |
| AC-24 | Chính | Vòng 59, trứng đã nở, rồng nhìn cạnh dưới | Sang vòng 60; về ô 06 của mình | Rồng thưởng xong thì không nhìn cạnh nào: không có 200 CR, thuê đủ giá, bàn không còn dải sáng và biển đếm vòng | YC-189 | Unit | Đạt 28-12-2026 |
| AC-25 | Chính | Đảo đang bay | Tung rồi đi 12 ô; tung mà không đi | Xúc xắc nằm lại tới khi quân tới nơi; không đi thì nằm thêm hơn một giây rồi mới ẩn | YC-190 | Unit | Đạt 28-12-2026 |

## 4. Quy tắc riêng
- **BR-CN41-01**: Chủ phòng chọn kiểu đảo trong 20 giây; quá giờ thì ngẫu nhiên. Chủ phòng đã rời ván hay mất mạng thì tới người vào phòng kế tiếp. (nguồn: YC-192)
- **BR-CN41-02**: Trứng nứt khi rồng mẹ thưởng hay đòi cống; hai việc cùng một vòng chỉ tính một vết. (nguồn: YC-181)
- **BR-CN41-03**: Rồng con ăn từ vòng sau khi nở tới hết vòng 39. Từ vòng 40 mỗi vòng đậu lên một nhà khác nhà vòng trước; cả bàn chưa có nhà nào thì không đậu. (nguồn: YC-182)
- **BR-CN41-04**: Thứ tự giảm thuê: rồng con đậu, ô bị khóa thì miễn; rồi Vảy Rồng; rồi Nguyệt Thực, Chúc Phúc, thẻ Nửa Thuê, chỉ lấy một. Đã được giảm thì thẻ giữ lại. Mỗi người tối đa một thẻ. (nguồn: YC-183, YC-184)
- **BR-CN41-05**: Tới bến xe bằng cách nào cũng được hỏi lên vòng sen, trừ lúc vừa từ đó xuống. Lên thì chưa tính ô sen đang đứng. Ở vòng sen không trả thuê, không qua ô 00. (nguồn: YC-184; chi tiết là quyết định của Claude)
- **BR-CN41-06**: Chuông Trời, Sao Băng: khách đưa tiền mừng thay cho tiền thuê, bằng tiền thuê của ô nhưng nhiều nhất một lần rồng thưởng (100 CR nhân mức thuê: vòng 21 là 100, vòng 30 là 200, vòng 35 là 300, vòng 40 là 500). Có bao nhiêu đưa bấy nhiêu, không ai mang nợ, không ai cháy túi. Không dùng tới Vảy Rồng, thẻ Nửa Thuê; ô bị khóa hay rồng con đậu thì khỏi. (nguồn: YC-187; phần thẻ là quyết định của Claude)
- **BR-CN41-07**: Tòa Sen đỡ rồi mà chỉ còn một nhà phải góp thì lần đó rồng tha luôn. (quyết định của Claude)
- **BR-CN41-08**: Sao Băng kéo về ô đất ngẫu nhiên của người kéo; người ở tù không bị kéo. (quyết định của Claude)
- **BR-CN41-09**: Hết giờ hay là bot: Khóa Xích khóa ô thuê cao nhất, Sao Băng kéo người giàu nhất, Thang Xuống về bến 05, Cầu Vồng đi 7 ô, không lên vòng sen. (quyết định của Claude)
- **BR-CN41-10**: Từ vòng 60 rồng mẹ bay về thì không chúc phúc cạnh nào nữa; nó vẫn thưởng và đòi cống. Vòng 60 luôn có thưởng nên Chúc Phúc dứt đúng vòng đó. Rồng con, Nguyệt Thực, thẻ Nửa Thuê vẫn như cũ. (nguồn: YC-189)

## 5. Màn hình
- Theo bản mẫu "Đảo bay thánh quang" đã duyệt lần 6 (28-12-2026), chân sau của rồng cùng dáng chân trước.
- Bảng chọn kiểu đảo của chủ phòng: ba dòng, đồng hồ 20 giây. Người khác thấy "… đang chọn kiểu bàn".
- Vào tù trên trời: rồng nhỏ đội mũ chở, thay trực thăng.
- Giảm chuyển động hay máy không vẽ được: đổi hình ngay, thẻ báo nói đủ.
- Bộ hình cũ (`?v2=0`): đảo giữ nguyên chỗ, ô mây là bè mây ở góc ngoài, ô sen quanh hồ.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-186 | Sét Trời cũng làm nhà mất một cấp | Giữ: đó là một ô phải dẫm vào mới có, không phải bão mỗi vòng (quyết định của Claude) |
| YC-180 | Gương Thần "làm theo ô đó" có dời quân không | Có, quân được đưa tới đó, để mua, xây, trả thuê đúng ô đang đứng (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `packages/rules/src/board.ts`: `Isle` thay cho cờ `broken`; `pathOf(isle)`. `sky.ts`: hai mươi ô, trứng, rồng con, Chúc Phúc, giảm thuê; máy chủ và mô phỏng dùng chung.
- Giao thức 32: state `isle`, `sky`; ghế có `half`, `pardon`, `rainbow`, `ringFrom`, `ringLeft`; bước `isle`, `steer`, `lock`, `comet`, `ladder`, `climb`; lệnh `pickIsle`, `pickTile`, `steer`, `climb`; `pointAt` dùng cho Sao Băng; `lastRent.cut`.
- Bản lưu trước giao thức 32 ghi `broken: true` thì đọc thành `isle: 'broken'`.
- Web: cảnh 3D ở `apps/web/src/board-sky/`, tách gói riêng, chỉ tải khi ván gần tới vòng 20.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
| Thay đổi | Nơi bị ảnh hưởng | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Cờ `broken` thành `isle` | Mọi hàm đường đi, bản lưu | Cao | AC-02, AC-16 |
| Bước cả bàn chờ một người | Đồng hồ, bot, người mất mạng | Cao | AC-04, AC-05 |
| Quân đổi chỗ ngoài lượt | `compare()` coi là vừa tung | Cao | AC-17 |
| Cảnh 3D nặng | Điện thoại yếu | Cao | Tải riêng, giảm số tam giác, xem cả ba mức đồ họa |

Mô phỏng 1.000 ván mỗi cột, số vòng 10% / giữa / 90%:

| Số người | Đảo vỡ bốn | Đảo bay | Đảo bay, chưa dứt sau 300 vòng |
| --- | --- | --- | --- |
| 2 | 46 / 69 / 111 | 47 / 79 / 142 | 0,4% |
| 4 | 62 / 93 / 149 | 72 / 112 / 183 | 3,8% |

Đảo bay dài hơn khoảng 15 đến 20%. Tắt riêng ô mây và ô sen thì về 93 vòng, tắt riêng Chúc Phúc thì về 98 vòng, nên mỗi thứ góp chừng một nửa: cả hai đều làm nhẹ tiền thuê. Thứ tự đi không lệch (24 đến 26% mỗi ghế).

Hết chúc phúc từ vòng 60 (DY-59), 1.000 ván, hạt 1: 2 người 47 / 76 / 127, chưa dứt 0,2%; 4 người 69 / 104 / 171, chưa dứt 0,9%. Ngay trước đó là 47 / 80 / 142, 0,5% và 71 / 109 / 189, 3,9%.

## 9. Lịch sử thay đổi
- 28-12-2026: Tạo spec (DY-56).
- 28-12-2026: DY-57: Chuông Trời và Sao Băng thu tiền mừng có trần thay cho tiền thuê; sửa AC-12, AC-14, BR-CN41-06, thêm AC-22.
- 28-12-2026: DY-58: biển đếm vòng Chúc Phúc ở cạnh rồng nhìn; thêm AC-23.
- 28-12-2026: DY-59: hết chúc phúc từ vòng 60, xúc xắc nằm lại tới khi quân đi xong; thêm AC-24, AC-25, BR-CN41-10.
- 31-12-2026 · DY-61: sửa AC-03, AC-04, AC-05, AC-19
