# CN-32 · v2: rồng quanh đảo: Spec

> Wiki: ../../wiki.md › CN-32 · Plan: plan.md · Chế độ: Demo
> Loại: Gọn (không đổi giao thức, state, schema; phần dùng chung thêm chỗ báo chuyện lớn, v1 không có ai nghe nên không đổi)

## 1. Mục tiêu và phạm vi
Quanh đảo của v2 có một con rồng giáp xanh thép sẫm ôm trọn một vòng, đầu và một tay gác lên mỏm cát mà ngủ; có chuyện lớn trong ván thì mới thức.
- **Nguồn:** YC-157, YC-158, YC-120, YC-123; BR-10, BR-12
- **Phụ thuộc:** CN-29 (biển, màu nước), CN-19 (giờ diễn, âm thanh), CN-28 (màn kết)
- **Không làm:** đổi màu rồng trong Tuỳ chọn; rồng ở v1.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-32/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Rồng đang ngủ | Đo dọc thân | Thân quay hết một vòng quanh đảo, chót đuôi vòng qua sau gáy; đầu nằm trên mỏm cát, không lún; thân dưới nước không chạm bờ, đảo nhỏ hay thuyền; đầu không đụng đuôi. Màn dọc và ngang cùng một chỗ nằm | YC-157 | Unit | Pass (26-12-2026) |
| AC-02 | Chính | Không có chuyện gì trong 10 phút | Nhìn | Rồng luôn ở đó, không trôi đi đâu, chỉ phập phồng thở (dưới 0,25 đơn vị); lưng nổi trên mặt nước | YC-157 | Unit | Pass (26-12-2026) |
| AC-03 | Chính | Hai trạng thái ván liền nhau | Xây khách sạn, có người cháy túi, nhận lương, mở hội chợ, hết ván | Ra đúng một chuyện, chuyện lớn hơn thắng; lỡ trạng thái hay không có gì thì không ra | YC-120 | Unit | Pass (25-12-2026) |
| AC-04 | Chính | Rồng đang nằm | Có khách sạn mới; có người cháy túi; hết ván | Khách sạn: trong 2 giây dựng cổ lên gầm ngay trên mỏm cát, xong đặt đầu xuống; cháy túi: lặn mất trong 2,1 giây, khoảng 7 đến 10 giây sau lên nằm lại; hết ván: quấn hải đăng, đầu cao hơn ngọn đèn, ván mới thì về nằm quanh đảo | YC-120 | Unit | Pass (26-12-2026) |
| AC-05 | Chính | Gói `rong.bin` | Đếm | Đủ đầu, hàm, tay; cả con tối đa 60.000 tam giác, gói tối đa 900 KB | YC-123 | Unit | Pass (26-12-2026) |
| AC-06 | Trạng thái | Rồng đang ngủ | Nhìn | Giáp xanh thép sẫm, viền sáng lạnh, sừng cong, bờm gai; mí mắt nhắm, hơi thở phả ra từ mũi; thấy trọn đầu và tay gác ở cả điện thoại dọc và máy tính | YC-157 | Không (Demo) | |
| AC-07 | Trạng thái | Có người xây khách sạn | Nhìn, nghe | Rồng ngóc đầu há miệng gầm, phun nước; điện thoại dọc lùi ra xem cả đảo rồi về chỗ cũ | YC-120 | Không (Demo) | |
| AC-08 | Trạng thái | Có người cháy túi | Nhìn, nghe | Rồng lặn, biển tối đi vài giây rồi sáng lại | YC-120 | Không (Demo) | |
| AC-09 | Trạng thái | Có người nhận lương hay mở hội chợ | Nhìn | Viên ngọc bay vào ô rồi vỡ thành tiền | YC-120 | Không (Demo) | |
| AC-10 | Trạng thái | Hết ván | Nhìn | Rồng quấn hải đăng, mang màu của người thắng khoảng 6 giây rồi tới bảng kết quả; bấm Xem kết quả thì tới ngay | YC-120 | Không (Demo) | |
| AC-11 | Ngoại lệ | `rong.bin` tải lỗi, bật giảm chuyển động, hay máy không có GPU | Chơi | Không có rồng, không gầm, không chờ thêm ở cuối ván; ván chơi bình thường | BR-10, BR-12 | Không (Demo) | |
| AC-12 | Trạng thái | Đã tắt âm thanh | Rồng gầm | Không có tiếng | BR-10 | Không (Demo) | |
| AC-13 | Trạng thái | Mức hình thấp nhất, máy có GPU | Nhìn bàn; rồi rồng tặng tiền, đòi cống hay gầm | Rồng vẫn nằm quấn đảo, cảnh đứng yên và không vẽ khung nào; có chuyện thì cảnh chạy tới khi rồng nằm lại rồi nghỉ | YC-155 | Unit | Pass (26-12-2026) |
| AC-14 | Chính | Rồng đang ngủ | Có khách sạn mới | Mở mắt trong 0,35 giây, rồi mới dựng cổ; gầm xong đặt đầu xuống, nằm yên rồi mới nhắm mắt | YC-157 | Unit | Pass (26-12-2026) |
| AC-15 | Chính | Rồng đang ngủ, hay đang gầm | Lặn, rồi trồi lên | Trườn khỏi mỏm cát ra khơi rồi mới chìm; trồi lên thì bò lại lên cát, nhắm mắt; không lúc nào lún xuống cát, không giật | YC-157 | Unit | Pass (26-12-2026) |
| AC-16 | Trạng thái | Bật âm thanh | Rồng gầm | Nghe tiếng gầm ghi âm người dùng đưa; tệp tải lỗi thì gầm bằng tiếng tổng hợp như cũ | YC-158 | Không (Demo) | |
| AC-17 | Chính | Rồng đứng giữa hồ | Xoay bàn hướng nào cũng được; rồi rồng lao xuống | Rồng xoay theo, mặt lệch hướng nhìn không quá 0,6 radian; đã lao xuống thì thôi xoay | YC-161 | Unit | Pass (27-12-2026) |
| AC-18 | Trạng thái | Bật âm thanh | Rồng chưa hiện ra, có người tung cắt ngang màn rồng, hay chuyển sang tab khác | Không nghe gầm khi không thấy rồng | YC-162 | Không (Demo) | |
| AC-19 | Trạng thái | Rồng ngủ, gầm, đứng giữa hồ | Nhìn gần | Mặt liền khối, sừng cong dài có đầu sáng, mày sụp, má nhiều gai; vảy có ánh lục lam ngả tím; hai tay buông trước ngực, vuốt xoè, không xoắn | YC-161 | Không (Demo) | Pass (27-12-2026) |

## 4. Quy tắc riêng
- **BR-CN32-01**: Rồng chỉ là cảnh: không đổi luật, không chặn nút, không giữ lượt. Hết ván là chỗ duy nhất chờ rồng, và bấm được để bỏ qua. (nguồn: BR-12)
- **BR-CN32-02**: Rồng đang lặn thì thôi vẽ. Ngủ thì không khuấy nước, không bắn giọt; chỉ đổ bóng lúc ở trên cát. (nguồn: YC-123, YC-157)

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-157 | "Không di chuyển liên tục" có tính cả thở không | Thân không trôi đi, còn thở nhẹ cho khỏi giống tượng (quyết định của Claude) |
| YC-157 | Khách sạn, cháy túi, hết ván có còn làm rồng chuyển động không | Còn, vì cũng là sự kiện; khách sạn chỉ ngóc đầu gầm tại chỗ, không bơi (quyết định của Claude) |
| YC-120 | "Thẻ gấp đôi" là gì trong luật hiện tại | Mở hội chợ, vì hội chợ làm tiền thuê của ô gấp đôi (quyết định của Claude) |
| YC-120 | Điện thoại dọc chỉ thấy biển ở trước và sau đảo | Có chuyện thì rồng tới phía sau đảo, chỗ không bị bảng che (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `board/omens.ts`: `omenOf(prev, next)` cho biết chuyện lớn; `omens.listen`, `omens.send`. `Game.tsx` gửi lúc quân tới nơi. Không ai nghe thì không có tiếng, không đổi góc nhìn, không chờ.
- `board-v2/dragonPose.ts`: chỗ ngủ, dáng dựng cổ, đường trườn khỏi mỏm cát; `SIZE` là độ to lúc nằm, `LENGTH` là độ dài. Mỏm cát: `CAPE` ở `shore.ts`.
- `board-v2/dragonSwim.ts`: lúc nào ngủ, gầm, lặn, lên hồ, quấn hải đăng; mí mắt, hàm, nhịp thở.
- `board-v2/dragonShape.ts`: dựng thân, vây, bờm gai, răng, mắt. Đầu, hàm, tay nặn bằng `art/source/v2/dung/rong3.py`, nằm ở `rong.bin`, tải sau cùng; màu đỉnh ghi khe tối, sừng, miệng, không dùng ảnh nướng.
- `board-v2/dragonSkin.ts`: vật liệu; thân uốn trong shader theo ảnh 260 điểm dọc thân.
- `board-v2/dragonSpray.ts`: bọt, nước bắn, sương, tiền; `dragonBreath.ts`: hơi thở lúc ngủ. `board-v2/Dragon.tsx` ghép lại.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Module: bàn 3D (`board/`, `board-v2/`), màn chơi (`Game.tsx`), âm thanh (`sound.ts`). Đo bằng Grep.

| Thay đổi | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- |
| Màn kết chờ rồng | Vừa | Chỉ chờ khi có rồng đang nghe; có nút bỏ qua; chạy lại E2E màn kết |
| Thêm khoảng 60.000 tam giác khi rồng hiện | Vừa | Chỉ đổ bóng lúc ở trên cát, vắng mặt thì không vẽ; đo khung hình |

## 9. Lịch sử thay đổi
- 26-12-2026 · DY-48: sửa AC-01, AC-02, AC-04, AC-05, AC-06, thêm AC-14, AC-15, AC-16 (rồng mới, ngủ gác đầu lên đảo, tiếng gầm ghi âm). Xoay bàn 1920 × 950 trên Intel HD 530, cũ so với mới: đồ họa cao nhất 22,1 và 21,4 khung mỗi giây, thấp nhất 38,1 và 38,5; 5% khung chậm nhất dài thêm 10 đến 15 mili giây. Chưa đo trên Redmi Note 13.
- 26-12-2026 · DY-46: thêm AC-13, sửa AC-11 (mức hình thấp nhất vẫn có rồng).
- 25-12-2026: Tạo spec (DY-32), làm xong. Đo trên Intel HD 530 với 22 ô có nhà, mức 1, rồng đang bật: 35 khung mỗi giây ở 1440 × 900, 42 ở 390 × 844. Chưa đo trên Redmi Note 13.
- 26-12-2026 · DY-40: sửa AC-01, AC-02, AC-04, AC-06, AC-07, BR-CN32-02 (rồng nằm yên quấn quanh đảo). Đo trên cùng máy, mức hình tự chọn, trang trống nhà: 86 khung mỗi giây ở 1440 × 900, 120 ở 390 × 844. Chưa đo trên Redmi Note 13.
- 27-12-2026 · DY-49: thêm AC-17, AC-18, AC-19 (nặn lại đầu và tay, màu vảy mới, rồng quay mặt về người xem, không gầm khi chưa thấy rồng). Bỏ ảnh nướng của đầu nên `rong.bin` còn 250 KB (trước 731 KB). Xoay bàn 1920 × 950 trên Intel HD 530: đồ họa cao nhất 21,7, thấp nhất 38,9 khung mỗi giây. Chưa đo trên Redmi Note 13.
