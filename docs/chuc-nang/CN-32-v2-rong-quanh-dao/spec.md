# CN-32 · v2: rồng quanh đảo: Spec

> Wiki: ../../wiki.md › CN-32 · Plan: plan.md · Chế độ: Demo
> Loại: Gọn (không đổi giao thức, state, schema; phần dùng chung thêm chỗ báo chuyện lớn, v1 không có ai nghe nên không đổi)

## 1. Mục tiêu và phạm vi
Quanh đảo của v2 có một con rồng đen ánh tím và ngọc: lâu lâu lượn qua, có chuyện lớn trong ván thì trồi lên gầm.
- **Nguồn:** YC-119, YC-120, YC-123; BR-10, BR-12
- **Phụ thuộc:** CN-29 (biển, màu nước), CN-19 (giờ diễn, âm thanh), CN-28 (màn kết)
- **Không làm:** đổi màu rồng trong Tuỳ chọn; tiếng gầm thu thật; rồng ở v1.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-32/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Đường bơi quanh đảo | Đi hết một vòng | Thân rồng không chạm bờ, đảo nhỏ hay thuyền; thân đầu cuối nối liền | YC-119 | Unit | Pass (25-12-2026) |
| AC-02 | Chính | Không có chuyện gì trong 10 phút | Rồng bơi | Có lúc vắng hẳn, có lúc lượn qua; khi lượn qua thân vừa có đoạn nổi vừa có đoạn chìm; chuyển động không giật cục | YC-119 | Unit | Pass (25-12-2026) |
| AC-03 | Chính | Hai trạng thái ván liền nhau | Xây khách sạn, có người cháy túi, nhận lương, mở hội chợ, hết ván | Ra đúng một chuyện, chuyện lớn hơn thắng; lỡ trạng thái hay không có gì thì không ra | YC-120 | Unit | Pass (25-12-2026) |
| AC-04 | Chính | Đang vắng hay đang lượn | Có khách sạn mới; có người cháy túi; hết ván | Trong 2 giây đầu rồng nhô khỏi nước ở chỗ nhìn thấy; cháy túi thì lặn mất; hết ván thì quấn hải đăng, đầu cao hơn ngọn đèn | YC-120 | Unit | Pass (25-12-2026) |
| AC-05 | Chính | Gói `rong.bin` | Đếm | Đủ đầu, hàm, chân; cả con tối đa 60.000 tam giác, gói tối đa 900 KB | YC-123 | Unit | Pass (25-12-2026) |
| AC-06 | Trạng thái | Rồng đang lượn | Nhìn | Vảy đen ánh tím ngả ngọc, luồng sáng chạy dọc thân, bờm khói, mắt ngọc, ngọc tím bay trước mặt; chỗ thân xuyên mặt nước có bọt, nước bắn | YC-119 | Không (Demo) | |
| AC-07 | Trạng thái | Có người xây khách sạn | Nhìn, nghe | Rồng trồi lên há miệng gầm, phun nước; điện thoại dọc lùi ra xem cả đảo rồi về chỗ cũ | YC-120 | Không (Demo) | |
| AC-08 | Trạng thái | Có người cháy túi | Nhìn, nghe | Rồng lặn, biển tối đi vài giây rồi sáng lại | YC-120 | Không (Demo) | |
| AC-09 | Trạng thái | Có người nhận lương hay mở hội chợ | Nhìn | Viên ngọc bay vào ô rồi vỡ thành tiền | YC-120 | Không (Demo) | |
| AC-10 | Trạng thái | Hết ván | Nhìn | Rồng quấn hải đăng, mang màu của người thắng khoảng 6 giây rồi tới bảng kết quả; bấm Xem kết quả thì tới ngay | YC-120 | Không (Demo) | |
| AC-11 | Ngoại lệ | `rong.bin` tải lỗi, mức hình thấp nhất, hay bật giảm chuyển động | Chơi | Không có rồng, không gầm, không chờ thêm ở cuối ván; ván chơi bình thường | BR-10, BR-12 | Không (Demo) | |
| AC-12 | Trạng thái | Đã tắt âm thanh | Rồng gầm | Không có tiếng | BR-10 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN32-01**: Rồng chỉ là cảnh: không đổi luật, không chặn nút, không giữ lượt. Hết ván là chỗ duy nhất chờ rồng, và bấm được để bỏ qua. (nguồn: BR-12)
- **BR-CN32-02**: Rồng vắng mặt thì thôi vẽ, để máy nghỉ. (nguồn: YC-123)

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-119 | Bao lâu lượn một lần | Mỗi lượt lượn khoảng 1 phút, nghỉ 25 đến 45 giây (quyết định của Claude) |
| YC-120 | "Thẻ gấp đôi" là gì trong luật hiện tại | Mở hội chợ, vì hội chợ làm tiền thuê của ô gấp đôi (quyết định của Claude) |
| YC-120 | Điện thoại dọc chỉ thấy biển ở trước và sau đảo | Có chuyện thì rồng tới phía sau đảo, chỗ không bị bảng che (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `board/omens.ts`: `omenOf(prev, next)` cho biết chuyện lớn; `omens.listen`, `omens.send`. `Game.tsx` gửi lúc quân tới nơi. Không ai nghe thì không có tiếng, không đổi góc nhìn, không chờ.
- `board-v2/dragonSwim.ts`: đường bơi, lúc ẩn lúc hiện, trồi lên, lặn, quấn hải đăng. Không dùng three nên test được.
- `board-v2/dragonShape.ts`: dựng thân, vây, bờm, ria, răng, mắt. Đầu, hàm, chân nặn trong Blender, nằm ở `rong.bin`, tải sau cùng.
- `board-v2/dragonSkin.ts`: vật liệu; thân uốn trong shader theo ảnh 160 điểm dọc đường bơi.
- `board-v2/dragonSpray.ts`: bọt, nước bắn, sương, tiền. `board-v2/Dragon.tsx` ghép lại.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Module: bàn 3D (`board/`, `board-v2/`), màn chơi (`Game.tsx`), âm thanh (`sound.ts`). Đo bằng Grep.

| Thay đổi | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- |
| Màn kết chờ rồng | Vừa | Chỉ chờ khi có rồng đang nghe; có nút bỏ qua; chạy lại E2E màn kết |
| Thêm khoảng 45.000 tam giác khi rồng hiện | Vừa | Rồng không đổ bóng, vắng mặt thì không vẽ; đo khung hình |

## 9. Lịch sử thay đổi
- 25-12-2026: Tạo spec (DY-32), làm xong. Đo trên Intel HD 530 với 22 ô có nhà, mức 1, rồng đang bật: 35 khung mỗi giây ở 1440 × 900, 42 ở 390 × 844. Chưa đo trên Redmi Note 13.
