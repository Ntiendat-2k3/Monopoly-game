# CN-38 · Chuyện bất ngờ trong ván: Spec

> Wiki: ../../wiki.md › CN-38 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi luật tiền và giao thức)

## 1. Mục tiêu và phạm vi
Giữa các lượt có chuyện để cả bàn cùng hồi hộp, cùng cười: rồng đòi cống, tên trộm, vali dạt bờ, bão, bà con thương. Mỗi chuyện nói được bằng một câu.
- **Nguồn:** YC-163, YC-138, YC-164, YC-140, YC-141, YC-142; BR-01, BR-02, BR-07, BR-08, BR-12
- **Phụ thuộc:** CN-07 (lá Hên Xui), CN-19 (sóng to), CN-28 (đồng hồ, danh hiệu), CN-32 (rồng v2), CN-37 (rồng giữa hồ)
- **Không làm:** hiệp ước, nói xạo, nhiệm vụ bí mật, hùn vốn, bảo lãnh, ân oán (người dùng không thích); câu đọc thành tiếng.

## 2. Luồng chính
1. Từ vòng 3, hết mỗi vòng tên trộm chạy một quãng, móc 20 CR của mỗi quân trên đường. Ai dừng đúng ô hắn đứng thì lấy cả bao.
2. Vòng 6, 12, 18…: rồng đòi cống, mỗi nhà một phần bằng 8 phần 10 mức rồng đang tặng. Cả bàn cùng chọn 0, một phần hay hai phần, chọn xong lật một lượt. Ai góp bao nhiêu mất bấy nhiêu; thiếu thì người góp ít nhất phải trả đủ cả phần cống thay cho phần đã góp.
3. Vòng tận cùng 2 và 8: sóng to đánh vali lên một ô. Vòng 13, 23…: tin bão, vòng sau bão vào. Vòng tận cùng 7: bà con dúi cho người nghèo nhất một lá Hên Xui có tiền.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-38/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Các nhà có 500, 40, 39 CR | Tới vòng 6; vòng 7; chỉ còn một nhà đủ 40 | Hai nhà đầu phải góp; vòng 7 không đòi; dưới hai nhà thì không đòi | YC-163 | Unit | Pass (27-12-2026) |
| AC-02 | Chính | Bốn nhà, phần cống 50 | Góp 50, 50, 50, 50 hay 0, 50, 50, 100 | Cần 200, đủ: ai góp bao nhiêu trả bấy nhiêu | YC-163 | Unit | Pass (26-12-2026) |
| AC-03 | Chính | Bốn nhà, phần cống 50 | Góp thiếu 200 | Người góp ít nhất mất 200, có ít hơn thì mất hết; các nhà khác mất phần đã góp; bằng nhau thì bốc một người | YC-163 | Unit | Pass (27-12-2026) |
| AC-04 | Chính | Chưa có trộm | Vòng 2, vòng 3 | Vòng 3 hắn tới một ô trống người, bao có 50 CR, chưa móc của ai | YC-138 | Unit | Pass (26-12-2026) |
| AC-05 | Chính | Trộm đang ở một ô | Hết vòng | Chạy 10–20 ô, mỗi quân trên đường mất 20 CR (có ít hơn thì mất hết), tiền vào bao | YC-138 | Unit | Pass (26-12-2026) |
| AC-06 | Ngoại lệ | Đường chạy dừng ở ô 10 hay 30 | Hết vòng | Hắn đứng ở ô kế tiếp | YC-138 | Unit | Pass (26-12-2026) |
| AC-07 | Chính | Trộm ở ô 12, bao 130, vòng 6 | Quân dừng ở ô 12, ô 13 | Ô 12: được 130, hắn quay lại vòng 10; ô 13: không có gì | YC-138 | Unit | Pass (26-12-2026) |
| AC-08 | Chính | Trên bờ chưa có vali | Các vòng | Vòng tận cùng 2, 8 vali dạt vào một ô trống người, không phải ô 10, 30; đang có vali thì thôi | YC-164 | Unit | Pass (26-12-2026) |
| AC-09 | Chính | Vali ở một ô | Quân đi qua, đi tới, chưa tới | Đi qua hay đi tới thì nhặt được; chưa tới thì không | YC-164 | Unit | Pass (27-12-2026) |
| AC-10 | Chính | Bàn có nhà | Vòng 13; vòng 14 | Báo trước một cạnh có nhà; vào bờ thì hai ô nhà cao nhất cạnh đó mất một cấp; chưa ai có nhà thì không có bão | YC-140 | Unit | Pass (26-12-2026) |
| AC-11 | Chính | Ba nhà giàu nghèo khác nhau | Vòng 7 | Người ít của nhất được một lá cho tiền; bằng nhau thì không ai được | YC-141 | Unit | Pass (26-12-2026) |
| AC-12 | Chính | Hai nhà 2.000 CR, vòng 5 | Sang vòng 6, cả hai góp 40 | Bước `tribute`, tung bị từ chối `must-offer`; ai cũng thấy đã có ai chọn, không thấy số; lật xong mỗi nhà 1.960, bước `roll` | YC-163 | Unit | Pass (27-12-2026) |
| AC-13 | Chính | Bốn nhà, vòng 5 | Góp 40, 40, 40, 0 | Người góp 0 mất 160, ba người kia mất phần đã góp, mỗi người 40; nhật ký ba dòng `tribute` 40, một dòng `snatch` 160 | YC-163 | Unit | Pass (27-12-2026) |
| AC-14 | Ngoại lệ | Song 39 CR, Kính 70 CR | Sang vòng 6 | Song được tha (`no-tribute`); Kính góp 80: `not-enough-credits`; góp 50: `bad-command`; góp hai lần: `already-offered` | YC-163 | Unit | Pass (27-12-2026) |
| AC-15 | Ngoại lệ | Có người không chọn, có bot | Rồng đứng giữa hồ rồi, hết 30 giây | Người chưa chọn tính là góp một phần, không bị coi là ngủ quên; bot góp một phần | YC-163, YC-142 | Unit | Pass (26-12-2026) |
| AC-16 | Ngoại lệ | Ba nhà đang góp, tới lượt Kính | Kính bỏ cuộc | Hai nhà còn lại góp tiếp, xong thì người kế mở vòng | YC-163 | Unit | Pass (26-12-2026) |
| AC-17 | Chính | Kính ở ô 8, Mực đang ở tù, trộm ở ô 2 | Hết vòng | Trộm tới ô 12, Kính −20, Mực không mất, bao 70 | YC-138 | Unit | Pass (26-12-2026) |
| AC-18 | Chính | Trộm ở ô 12, bao 130; Kính ở ô 5 | Tung ra 7 | Kính +130, hắn vắng tới vòng 10, rồi mới xử lý ô 12 | YC-138 | Unit | Pass (26-12-2026) |
| AC-19 | Chính | Vali ở ô 4, Kính 0 CR, ô 6 của Mực | Kính đi 6 ô | Được 30 CR trước, trả thuê 6 sau, còn 24 | YC-164 | Unit | Pass (26-12-2026) |
| AC-20 | Chính | Nhà cấp 1, 3, 5 ở ô 1, 3, 6; vòng 12 | Sang vòng 13, rồi 14 | Vòng 13 có tin bão; vòng 14 còn cấp 1, 2, 4 | YC-140 | Unit | Pass (26-12-2026) |
| AC-21 | Chính | Mực 300 CR, Kính 2.000 CR, vòng 6 | Sang vòng 7, rồi 8 | Mực được tiền của một lá; vòng 8 có vali trên bờ | YC-164, YC-141 | Unit | Pass (26-12-2026) |
| AC-22 | Chính | Hai trang điện thoại, vòng 5 | Sang vòng 6; Kính chọn 0, Mực chọn 40 | Cả hai thấy "Rồng đòi 80 CR"; chọn rồi thì "Đã góp"; lật ra "Thiếu 40 CR, rồng quắp bạn!", Kính còn 920, Mực 960 | YC-163 | E2E | Pass (27-12-2026) |
| AC-23 | Chính | Hai trang, có vali trước mặt Kính một, hai ô | Kính tung | Cả hai thấy thẻ nói trong vali có gì; tiền của Kính đổi đúng theo món đó | YC-164 | E2E | Pass (27-12-2026) |
| AC-24 | Chính | Hai trang, vòng 12, có nhà ở cạnh dưới | Sang vòng 13, rồi 14 | Thẻ "Bão sắp vào Xóm Cuối Tháng và Phố Ăn Vặt", rồi "Bão giật bay nhà!" kèm tên ô | YC-140 | E2E | Pass (26-12-2026) |
| AC-25 | Chính | Hai trạng thái liền nhau có nhiều chuyện | Xếp cảnh | Mỗi chuyện một cảnh, đúng thứ tự máy chủ; trộm chạy mà không móc được ai thì không có thẻ; lỡ trạng thái thì không diễn | YC-142 | Unit | Pass (26-12-2026) |
| AC-26 | Chính | Có người tóm trộm 3 lần, có người góp cống 400 | Hết ván | Danh hiệu "Thợ săn trộm", "Người gánh cả xóm" | YC-163, YC-138 | Unit | Pass (26-12-2026) |
| AC-27 | Chính | Sang vòng 6 | Tới lúc góp cống; cả bàn góp xong; hay người phải góp bỏ cuộc hết | Rồng chui lên đứng giữa hồ rồi mới hiện bảng góp; đứng chờ bao lâu cũng được, không phun nước; góp xong thì tiền bay từ ô của nhà phải trả vào miệng rồng, rồng gầm, phun nước 1,7 giây rồi mới lao xuống. Góp xong khi rồng còn đang lên thì chờ nó lên tới nơi. Không còn gì để thu thì rồng tự lao xuống | YC-149 | Unit | Pass (26-12-2026) |
| AC-28 | Chính | Vòng 30 vừa tặng vừa đòi | Rồng phun nước xong | Rồng đứng lại đòi cống luôn, không lặn rồi lên lại; có chuyện khác xen giữa thì lặn như thường | YC-149 | Unit | Pass (26-12-2026) |
| AC-29 | Chính | Các vòng 6 đến 60 | Tính một phần cống | Vòng 6: 40; 12 đến 24: 80; 30: 160; 36: 240; từ 42: 400; luôn ít hơn phần rồng tặng cùng lúc đó; ba nút là 0, một phần, hai phần | YC-163 | Unit | Pass (27-12-2026) |
| AC-30 | Chính | Hai nhà giàu, vòng 41 | Sang vòng 42 | Mỗi nhà 400, chọn 0, 400 hay 800; gửi 100 thì `bad-command`; hết giờ thì tính góp 400 | YC-163 | Unit | Pass (27-12-2026) |
| AC-31 | Chính | Có vali | Mở vali | Một trong mười món: sáu món tiền, Thẻ thông hành, thùng gạch, ổ kiến lửa, Vảy Rồng. Hai Thẻ thông hành đều có người giữ thì không ra thẻ; người mở không có ô nào để thêm nhà thì không ra gạch; người mở đang giữ vảy thì không ra vảy | YC-164, YC-173 | Unit | Pass (27-12-2026) |
| AC-32 | Chính | Hũ vàng 200 CR; ổ kiến | Mở ở vòng 12, 32, 38, 42 | Hũ vàng 200, 400, 600, 1.000; ổ kiến luôn mất 20, có ít hơn thì mất hết phần đang có | YC-164 | Unit | Pass (27-12-2026) |
| AC-33 | Chính | Kính 100 CR, có ô 1 | Mở vali ra thẻ; ra gạch; ra ổ kiến | Thẻ vào tay Kính; ô 1 lên một cấp, không mất tiền; Kính còn 80 | YC-164 | Unit | Pass (27-12-2026) |
| AC-34 | Chính | Vali ở ô 4, Kính 100 CR, ô 6 của Mực hoặc chưa ai mua | Kính đi 6 ô, mở ra Vảy Rồng | Ô 6 của Mực: vảy đỡ luôn, Kính còn 100, hết vảy. Chưa ai mua: Kính giữ vảy | YC-173 | Unit | Pass (27-12-2026) |

## 4. Quy tắc riêng
- **BR-CN38-01**: Vòng chia hết cho 6 rồng đòi cống mọi nhà đủ một phần; phải có ít nhất hai nhà. Một phần bằng 0,8 mức rồng tặng của chặng đó (BR-CN37-01): 40 CR ở vòng 6, 80 từ vòng 12, 160 vòng 30, 240 vòng 36, 400 từ vòng 42. Tổng cần là một phần × số nhà phải góp. (nguồn: YC-163)
- **BR-CN38-02**: Chọn 0, một phần hay hai phần trong bụng; chọn rồi không đổi, số chỉ lộ khi lật. (nguồn: YC-163, BR-07)
- **BR-CN38-03**: Hết 30 giây kể từ lúc rồng đứng giữa hồ, mất mạng hay là bot thì tính góp một phần: không ai bị quắp vì chậm tay. (quyết định của Claude)
- **BR-CN38-04**: Trộm chạy 10–20 ô sau mỗi vòng, móc 20 CR mỗi quân trên đường kể cả ô hắn dừng; người ở tù thì không. (nguồn: YC-138)
- **BR-CN38-05**: Dừng đúng ô hắn đứng thì lấy cả bao, hắn vắng 3 vòng. Đi ngang thì không.
- **BR-CN38-06**: Vali thuộc về người đầu tiên đi tới hay đi ngang. Tiền trong vali nhân theo mức thuê của vòng; món xui không nhân. (nguồn: YC-164)
- **BR-CN38-07**: Bão báo trước một vòng; vào bờ thì tối đa hai ô mất một cấp, nhà cao chịu trước. (nguồn: YC-140)
- **BR-CN38-08**: Bà con thương người có CR cộng tiền bán hết nhà đất ít nhất. (nguồn: YC-141)
- **BR-CN38-09**: Trộm, cống, bão không làm ai phá sản hay mang nợ. (nguồn: YC-142)
- **BR-CN38-10**: Thứ tự lúc sang vòng: trộm, rồng phun nước, bão vào, tin bão, vali, bà con, cống; xong hết mới thu nợ tới hạn.
- **BR-CN38-11**: Giờ góp là 30 giây sau khi rồng lên: máy chủ cộng thêm 4 giây cho cảnh rồng chui lên, vòng có phun nước thì cộng 6,5 giây. Bộ hình không có rồng thì bảng góp hiện ngay. (nguồn: YC-149; quyết định của Claude)

## 5. Màn hình
- Các chuyện của một lần sang vòng diễn lần lượt, mỗi chuyện một thẻ báo. Người tới lượt bấm Tung được ngay, trừ lúc góp cống và lúc xem kết quả góp cống.
- Bảng góp cống: ba nút to, ai đã góp, ai đang tính. Kết quả ghi rõ từng nhà góp bao nhiêu.
- Tên trộm là hình đứng như quân cờ, trên đầu có số tiền trong bao. Vali có dấu hỏi. Mây bão đậu ngoài khơi suốt vòng báo trước. Hai bộ hình dùng chung.
- Giảm chuyển động: trộm, vali, mây đứng yên, thẻ báo đủ chữ.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-163 | Bàn không đủ bốn nhà thì đòi bao nhiêu | Tính theo đầu nhà: vòng 6 bốn nhà 400, ba nhà 300, hai nhà 200; mức quắp bằng tổng cần (quyết định của Claude) |
| YC-163 | Góp thiếu thì tiền đã góp đi đâu | Trả lại, chỉ người góp ít nhất mất (quyết định của Claude) |
| YC-138 | "Chỉ trộm 20CR thôi" | 20 CR mỗi quân, mỗi lần chạy qua |
| YC-163 | Tặng nhiều hơn thì ván có dài ra không | Gần như không: tặng thưa hơn, đòi nhiều hơn (quyết định của Claude, theo mô phỏng ở mục 8) |

## 7. Thiết kế kỹ thuật
- `packages/rules/src/dragon.ts` (`tributeSeats`, `settleTribute`), `happenings.ts` (trộm, vali, bão, bà con): hàm thuần, máy chủ và mô phỏng dùng chung.
- Giao thức 27: lệnh `offerTribute`, bước `tribute`, state `thief`, `drift`, `storm`, `tribute`, `lastTribute`, `lastLuck`. Số đang góp chỉ ở máy chủ và bản lưu (`offers`).
- Web: `board/acts.ts` xếp hàng cảnh, `board/Happenings.tsx` vẽ, `Tribute.tsx` là bảng góp.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
| Thay đổi | Nơi bị ảnh hưởng | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thêm tiền ra vào | Độ dài ván, người yếu | Cao | Mô phỏng 1.500 ván mỗi cột |
| Bước chờ cả bàn | Đồng hồ, bot, bỏ cuộc, bản lưu | Cao | AC-12 → AC-16 |
| Nhiều cảnh một lúc | Diễn lại ở `Game.tsx` | Vừa | Hàng đợi, AC-25 |

Mô phỏng 1.500 ván mỗi cột, số vòng 10% / giữa / 90%, không ván nào không dứt:

| Số người | Không có chuyện gì | Bản đủ năm chuyện |
| --- | --- | --- |
| 2 | 38 / 49 / 66 | 41 / 53 / 75 |
| 3 | 43 / 53 / 73 | 46 / 61 / 88 |
| 4 | 47 / 60 / 84 | 53 / 72 / 106 |

Đỡ nản hơn (1.200 ván, có chuyện so với không): bốn người, bị loại trước vòng 25 còn 0,8% (trước 2,8%); người bét ở vòng 20 vẫn thắng 12,5% (trước 10,8%). Hai người: 42,7% (trước 33,3%).

Sau DY-48, cũng 1.500 ván mỗi cột, không ván nào không dứt:

| Số người | Số vòng 10% / giữa / 90% | Có người bị loại trước vòng 20 | Cả ván rồng tặng, thu (trung bình) |
| --- | --- | --- | --- |
| 2 | 41 / 55 / 81 | 0,1% | 6.232 và 3.443 CR |
| 3 | 46 / 64 / 94 | 0,3% | 10.028 và 6.372 CR |
| 4 | 54 / 74 / 113 | 0,3% | 14.906 và 9.814 CR |

Sau DY-50 (rồng đòi ít hơn nhưng giữ tiền đã góp, vali theo mức thuê; 1.500 ván mỗi cột): số vòng 10% / giữa / 90% là 41 / 55 / 86, 47 / 64 / 100 và 53 / 76 / 118 cho bàn hai, ba và bốn người. Bốn người: mỗi ván 5,6 lần góp thiếu, 15,9 vali, trung bình 175 CR một cái.

Sau DY-48, có người bị loại trước vòng 35 tăng ở bàn ba và bốn người: 9,5% và 15,6% (luật cũ, 500 ván: 6,8% và 10,8%).

## 9. Lịch sử thay đổi
- 26-12-2026: Tạo spec (DY-36).
- 26-12-2026 · DY-41: sửa AC-15, thêm AC-27, AC-28, BR-CN38-11 (rồng lên rồi mới góp).
- 26-12-2026 · DY-48: sửa AC-01, AC-02, AC-03, AC-12 → AC-16, AC-22, AC-26 → AC-28, thêm AC-29, AC-30, BR-CN38-01 → 03 (đòi mỗi 6 vòng, tiền theo mức thuê).
- 27-12-2026 · DY-49: sửa AC-01, AC-12, AC-13, AC-14, AC-22, AC-29, AC-30, BR-CN38-01 (cống bằng 0,8 mức tặng; `PROTOCOL_VERSION` 29). Góp thiếu thì người góp ít nhất vẫn trả cả phần cống như cũ.
- 27-12-2026 · DY-50: sửa AC-03, AC-09, AC-13, AC-22, AC-23, BR-CN38-06, thêm AC-31, AC-32, AC-33 (góp thiếu không ai được trả lại; tiền vali theo mức thuê, thêm ba món).
- 27-12-2026 · DY-53: sửa AC-31, thêm AC-34 (vali có Vảy Rồng). Mô phỏng 1.000 ván mỗi cỡ bàn, trước → sau: vòng giữa 68 → 69, 80 → 79, 92 → 93; tiền trung bình một vali 165 → 160, 180 → 172, 194 → 184.
