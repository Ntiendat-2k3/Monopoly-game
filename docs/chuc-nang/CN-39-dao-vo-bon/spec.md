# CN-39 · Đảo vỡ bốn: Spec

> Wiki: ../../wiki.md › CN-39 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi luật, giao thức và hình bàn)

## 1. Mục tiêu và phạm vi
Giữa ván bàn đổi hình: rồng nổi giận, dìm cả đảo, đảo nổi lên vỡ làm bốn. Bốn khe thêm tám ô, nửa sau của ván đi trên bàn 48 ô.
- **Nguồn:** YC-165, YC-166, YC-167, YC-168; BR-01, BR-02, BR-07, BR-08, BR-12
- **Phụ thuộc:** CN-26 (bàn 40 ô), CN-32 (rồng v2), CN-37 (rồng thưởng), CN-38 (rồng đòi cống, hàng đợi cảnh)
- **Không làm:** chín rồng nhấc đảo lên trời (người dùng không thích); đảo chìm sớm vì góp thiếu cống; đất mua được ở tám ô mới.

## 2. Luồng chính
1. Vòng 20: rồng gầm, thẻ báo vòng sau đảo chìm và nhà cao nhất của mỗi người sẽ mất một cấp.
2. Vòng 21: rồng lao xuống giữa đảo, đảo chìm rồi nổi lên thành bốn mảnh, tám ô mọc ở bốn khe. Đất và nhà ở đâu vẫn ở đó.
3. Từ đó đi trên bàn 48 ô. Mỗi lần rồng thưởng hay đòi cống, ai đứng ở ô khe thì bị sóng đẩy lùi ba ô; thưởng, cống vẫn như mọi người.

| Mã ô | Ô | Ở giữa ô | Vào thì |
| --- | --- | --- | --- |
| 40 | Vảy Rồng | 5 và 6 | Giữ một vảy, lần trả thuê kế tiếp được miễn |
| 41 | Xoáy Nước | 5 và 6 | Bị cuốn tới một ô ngẫu nhiên, làm theo ô đó |
| 42 | Kho Báu | 15 và 16 | Nhận 100 CR nhân theo mức thuê |
| 43 | Miệng Rồng | 15 và 16 | Nộp một phần cống cho rồng |
| 44 | Hơi Rồng | 25 và 26 | Thổi một người lùi ba ô |
| 45 | Đổi Thuyền | 25 và 26 | Đổi chỗ với một người |
| 46 | Ngọc Rồng | 35 và 36 | Được tung thêm một lượt |
| 47 | Cưỡi Rồng | 35 và 36 | Bay tới ô bất kỳ, làm theo ô đó |

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-39/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Đảo đã vỡ | Đi hết một vòng | 48 ô: 40, 41 sau ô 5; 42, 43 sau ô 15; 44, 45 sau ô 25; 46, 47 sau ô 35; chưa vỡ thì 40 ô như cũ | YC-166 | Unit | Pass (27-12-2026) |
| AC-02 | Chính | Đảo đã vỡ | Tung, ra tù bằng đôi | Đi qua các ô khe, qua ô 00 vẫn có lương | YC-166 | Unit | Pass (27-12-2026) |
| AC-03 | Chính | Đảo đã vỡ | Lá đưa quân đi, trộm chạy, vali nằm ở khe | Đều theo đường 48 ô | YC-166 | Unit | Pass (27-12-2026) |
| AC-04 | Chính | Các vòng 20, 21, 22 | Sang vòng | Chìm đúng một lần ở vòng 21; ván cũ đã qua vòng 21 thì chìm ở lần sang vòng kế | YC-165 | Unit | Pass (27-12-2026) |
| AC-05 | Chính | Mỗi người có nhà nhiều cấp | Đảo chìm | Nhà cao nhất của mỗi người mất một cấp; ai chưa có nhà thì không sao | YC-165 | Unit | Pass (27-12-2026) |
| AC-06 | Chính | Đứng ở từng ô khe | Lùi ba ô | Luôn về đất liền: 3, 4, 13, 14, 23, 24, 33, 34 | YC-167 | Unit | Pass (27-12-2026) |
| AC-07 | Chính | Vòng 21, 32, 38, 42 | Vào Kho Báu, Miệng Rồng | Kho Báu 100, 200, 300, 500; Miệng Rồng 80, 160, 240, 400 | YC-168 | Unit | Pass (27-12-2026) |
| AC-08 | Chính | Đảo đã vỡ | Xoáy Nước cuốn, Cưỡi Rồng | Xoáy không cuốn ra ô 10, 30; cưỡi tới ô nào cũng được trừ chỗ đang đứng và ô 30 | YC-168 | Unit | Pass (27-12-2026) |
| AC-09 | Chính | Có người ở tù | Thổi, đổi chỗ | Không chọn được mình và người ở tù | YC-168 | Unit | Pass (27-12-2026) |
| AC-10 | Chính | Vòng 19; vòng 20 có nhà | Hết vòng | Vòng 20 ghi `anger`; vòng 21 đảo vỡ, mỗi người mất một cấp ở ô cao nhất, không ai mất CR; người mở vòng có 64 giây | YC-165 | Unit | Pass (27-12-2026) |
| AC-11 | Chính | Kính ở ô 42, Mực ở ô 16, vòng 24 | Sang vòng 25 | Kính về ô 13, Mực đứng yên, cả hai được 100 CR | YC-167 | Unit | Pass (27-12-2026) |
| AC-12 | Chính | Kính ở ô 41, Mực ở ô 47, vòng 23 | Sang vòng 24 | Về ô 4 và ô 34, vẫn phải góp cống | YC-167 | Unit | Pass (27-12-2026) |
| AC-13 | Chính | Kính giữ vảy, ô 39 của Mực | Kính vào ô 39 hai lần | Lần đầu không mất tiền, hết vảy; lần sau trả 50 | YC-168 | Unit | Pass (27-12-2026) |
| AC-14 | Chính | Vòng 21 | Vào ô 40, 41, 42, 43, 46 | Có vảy; bị cuốn rồi trả thuê ở ô tới; +100; −80; được tung tiếp | YC-168 | Unit | Pass (27-12-2026) |
| AC-15 | Chính | Kính ở ô 44 hay 45 | Chọn Mực | Thổi: Mực lùi ba ô. Đổi: hai người đổi chỗ. Không ai trả thuê. Không có ai chọn được thì bỏ qua | YC-168 | Unit | Pass (27-12-2026) |
| AC-16 | Chính | Kính ở ô 47 | Chọn ô 1; ô 39; ô 30 | Ô 1: +250 lương, được mua. Ô 39: không lương, được mua. Ô 30: `bad-target` | YC-168 | Unit | Pass (27-12-2026) |
| AC-17 | Chính | Hai trạng thái liền nhau: đảo chìm; sóng đẩy; thổi, đổi chỗ | Xếp cảnh | Cảnh đảo chìm chạy trước, bàn giữ hình cũ tới lúc đảo khuất; người bị đẩy, thổi, đổi chỗ không bị coi là vừa tung | YC-165, YC-167 | Unit | Pass (27-12-2026) |
| AC-18 | Chính | Đảo đã vỡ | Vẽ bàn | Tám ô mới không đè lên ô cũ, mỗi ô nằm giữa hai mảnh; quân đứng đúng trên ô | YC-166 | Unit | Pass (27-12-2026) |
| AC-19 | Chính | Hai trang điện thoại, vòng 20 | Sang vòng 21, rồi đi vào ô 42 | Cả hai thấy thẻ đảo vỡ; Kính vào Kho Báu, thấy "Kho Báu" và +100 CR | YC-165, YC-168 | E2E | Pass (27-12-2026) |
| AC-20 | Chính | Hai trang, Kính ở ô 44, rồi ô 47 | Chọn Mực; chọn ô 1 | Mực lùi ba ô; Kính bay tới ô 1 và thấy thẻ mua | YC-168 | E2E | Pass (27-12-2026) |
| AC-21 | Chính | Đảo đã vỡ, có khách sạn ở ô 21 | Chạm vào ô khe, chạm vào ô trên mảnh đã dạt | Thẻ thông tin đúng ô vừa chạm | YC-166 | E2E | Pass (27-12-2026) |
| AC-22 | Chính | Bị bắt ở ô 33 | Bấm "Đi" khi đảo đã vỡ; khi chưa vỡ | Đã vỡ: trực thăng cảnh sát tới chở, có còi và tiếng cánh quạt. Chưa vỡ: xe cảnh sát như cũ. Bật giảm chuyển động thì quân tới ngay, không tiếng | YC-175 | Unit | Pass (28-12-2026) |
| AC-23 | Chính | Trực thăng chở quân từ ô bất kỳ | Theo dõi đường bay | Dưới 4 giây; quân được dây kéo lên từ chỗ đang đứng, bay thẳng ở độ cao 1,5 qua nóc nhà, xuống đúng chỗ đứng ở ô 10, không giật | YC-175 | Unit | Pass (28-12-2026) |
| AC-24 | Trạng thái | Bộ hình v2, đảo vừa vỡ xong, hoặc vào ván đã vỡ | Nhìn phố | Ba trực thăng đỏ, vàng, trắng bay vòng quanh phố thay ba ô tô; lúc đảo đang chìm thì chưa bay. Mức đồ họa thấp vẫn có, đứng yên trên không | YC-175 | Không (Demo) | |
| AC-25 | Chính | Đảo đã vỡ | Rồng tới ở các vòng 39, 40, 59, 60 | Vòng 40 tới 59 một mảnh ngập, lần sau là mảnh khác; trước và sau đó không mảnh nào. Ô khe không ngập | YC-191 | Unit | Pass (29-12-2026) |
| AC-26 | Chính | Vòng 44, 45, 59 | Sang vòng | Vòng 45 rồng thưởng: một mảnh ngập, ghi `flood` kèm ô đầu mảnh. Vòng 46 rồng không tới: giữ nguyên. Vòng 60: ghi `ebb`, hết ngập. Đảo bay thì không có | YC-191 | Unit | Pass (29-12-2026) |
| AC-27 | Chính | Ô 39 của Mực, mảnh có ô 39 đang ngập; mảnh khác ngập | Kính dừng ở ô 39 | Ngập: không trả đồng nào, không hỏi mua lại, vảy còn nguyên, ghi `free`. Khô: trả 50 | YC-191 | Unit | Pass (29-12-2026) |
| AC-28 | Lỗi | Bản lưu trước giao thức 33 | Mở lại | Chưa mảnh nào ngập | YC-191 | Unit | Pass (29-12-2026) |
| AC-29 | Chính | Vòng có rồng phun, có người ở khe, có nước dâng | Xếp cảnh | Rồng, rồi sóng đẩy, rồi nước dâng; mảnh cũ còn ngập tới lúc cảnh nước dâng bắt đầu | YC-191 | Unit | Pass (29-12-2026) |
| AC-30 | Chính | Hai trang, vòng 44 | Sang vòng 45; Kính vào ô ngập của Mực | Cả hai thấy thẻ "Nước dâng ngập ô …"; Kính thấy "khỏi trả thuê", "Ô này đang ngập nước" | YC-191 | E2E | Pass (29-12-2026) |
| AC-31 | Trạng thái | Bộ hình mới, một mảnh đang ngập, điện thoại và máy tính | Nhìn bàn, chạm ô ngập | Cả mảnh lún xuống dưới mặt nước, vẫn đọc được số ô; quân ở đó đeo phao, trộm lội nước, vali nổi; đầu rồng vẫn gác trên cát khô. Thẻ ô ghi ngập tới hết vòng nào. Bộ hình cũ phủ màu nước lên các ô | YC-191 | Không (Demo) | Pass (29-12-2026) |

## 4. Quy tắc riêng
- **BR-CN39-01**: Mã ô cũ 0–39 giữ nguyên, nên chủ đất, nhà, ván đang lưu không đổi. Tám ô mới mang mã 40–47, không mua được. (quyết định của Claude)
- **BR-CN39-02**: Lúc chìm, nhà cao nhất của mỗi người mất một cấp; bằng nhau thì ô mã nhỏ chịu. Không ai mất CR, mất đất. (nguồn: YC-165)
- **BR-CN39-03**: Mỗi người giữ tối đa một vảy. Vảy tự đỡ lần trả thuê đầu tiên; lần đó không được mua lại ô. (nguồn: YC-168)
- **BR-CN39-04**: Bị sóng đẩy, bị thổi, bị đổi chỗ thì đứng yên ở chỗ mới: không trả thuê, không bốc thẻ, không mua. (nguồn: YC-167; phần bị thổi là quyết định của Claude)
- **BR-CN39-05**: Người ở Đảo Mất Sóng không bị thổi, không bị đổi chỗ. Không còn ai chọn được thì ô đó không có gì xảy ra. (quyết định của Claude)
- **BR-CN39-06**: Hết giờ hay là bot: thổi, đổi chỗ thì chọn người giàu nhất; cưỡi rồng thì về ô 00. (quyết định của Claude)
- **BR-CN39-07**: Người mở vòng 21 có thêm 19 giây cho cảnh đảo chìm. (quyết định của Claude)
- **BR-CN39-08**: Nước dâng từ vòng 40 tới hết vòng 59. Mỗi lần rồng thưởng hay đòi cống, một mảnh khác ngập và mảnh cũ nổi lên. Ai dừng ở mảnh ngập khỏi trả thuê, không được mua lại ô; vảy giữ nguyên. Nhà không mất cấp, mua và xây ở đó như thường. (nguồn: YC-191; vòng 60 rút hẳn là quyết định của Claude, vì để tới hết ván thì ván bốn người dài thêm 21 vòng)

## 5. Màn hình
- Giống bản mẫu "Đảo vỡ bốn" đã duyệt: đảo thật tách làm bốn mảnh, nước chảy vào khe, vách đá, cột đá, san hô, tám ô viền vàng.
- Giảm chuyển động, hay máy không có rồng: đảo đổi hình ngay, thẻ báo nói đủ.
- Bộ hình cũ: đảo giữ nguyên, tám ô là tám bè ở mép ngoài, đúng chỗ của khe.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-167 | Lùi vào đất người khác có trả thuê không | Không (BR-CN39-04) |
| YC-168 | Bản mẫu ghi người bị thổi "làm theo ô đó" | Chỉ đứng ở đó: không phải lượt của họ nên không mua, không bốc thẻ được (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `packages/rules/src/board.ts`: `pathOf(broken)`, `advance(…, broken)`, `stepsTo`. `rift.ts`: tám ô và luật của chúng, máy chủ và mô phỏng dùng chung.
- Giao thức 30: state `broken`, `scale`; bước `blow`, `swap`, `ride`; lệnh `rideTo`; `pointAt` dùng cho cả thổi và đổi chỗ.
- Web v2: mọi vật trên đảo đi qua một phép dời trong shader (`board-v2/split.ts`), nên nhà, ô, cây không phải dựng lại khi đảo vỡ.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
| Thay đổi | Nơi bị ảnh hưởng | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Đường đi 48 ô | Tung, thẻ, trộm, vali, diễn lại trên web | Cao | AC-01 → AC-03, AC-17 |
| Quân đổi chỗ ngoài lượt | `compare()` coi mọi lần đổi chỗ là vừa tung | Cao | AC-17 |
| Shader dời đảo | Mọi vật liệu của bộ hình mới, máy yếu | Cao | Xem ảnh cả ba mức đồ họa, điện thoại và máy tính |
| Ván đang chơi dở lúc cập nhật | Bản lưu chưa có `broken`, `scale` | Vừa | Thiếu thì coi là chưa vỡ, chìm ở vòng kế |

Mô phỏng 800 ván mỗi cột, số vòng 10% / giữa / 90%, có đảo vỡ so với không:

| Số người | Không vỡ | Vỡ ở vòng 21 |
| --- | --- | --- |
| 2 | 41 / 56 / 86 | 43 / 62 / 103 |
| 3 | 47 / 64 / 103 | 49 / 76 / 121 |
| 4 | 53 / 77 / 121 | 61 / 91 / 141 |

Ván dài thêm khoảng 6 đến 14 vòng: đường dài hơn nên ít dẫm đất nhau hơn, ít qua ô 00 hơn, và vảy đỡ trung bình 1.500 đến 4.200 CR tiền thuê mỗi ván. Bốn người: 0,1% ván chưa dứt ở số vòng tối đa của mô phỏng.

Nước dâng, mô phỏng 1.000 ván mỗi dòng, số vòng 10% / giữa / 90%:

| Cách | 2 người | 4 người |
| --- | --- | --- |
| Chưa có | 46 / 69 / 111 | 62 / 93 / 149 |
| Vòng 40 tới hết ván | 49 / 81 / 138 | 71 / 114 / 183 |
| Vòng 40 tới 69 | 49 / 79 / 122 | 71 / 101 / 154 |
| **Vòng 40 tới 59 (chọn)** | 49 / 76 / 113 | 68 / 97 / 154 |

Bốn người: 0,4% ván chưa dứt ở số vòng tối đa của mô phỏng, trung bình 6,6 lần mỗi ván có người được miễn thuê nhờ nước.

## 9. Lịch sử thay đổi
- 27-12-2026: Tạo spec (DY-51).
- 27-12-2026: thêm AC-21 (đảo dời trong shader nên chạm vào lưới là nhầm ô).
- 27-12-2026: đo bản build trên Intel HD 530, 1920 × 950, đang xoay bàn, đảo nguyên so với đảo vỡ: đồ họa cao nhất 18,0 và 17,4 khung mỗi giây, thấp nhất 31,7 và 30,2. Chưa đo trên Redmi Note 13.
- 28-12-2026 · DY-54: thêm AC-22, AC-23, AC-24 (trực thăng thay ô tô khi đảo vỡ). Bộ hình cũ (`?v2=0`) giữ ô tô trong phố vì đường của nó không bị cắt. (quyết định của Claude)
- 29-12-2026 · DY-60: thêm AC-25 → AC-31, BR-CN39-08 (nước dâng). Giao thức 33: thêm `flood`.
