# CN-36 · Lì xì, lá chỉ mặt, danh hiệu đối xử: Spec

> Wiki: ../../wiki.md › CN-36 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức và state công khai)

## 1. Mục tiêu và phạm vi
Thêm việc để người chơi đụng nhau ngoài mua bán: cho tiền nhau, rút lá thì chỉ mặt một người, cuối ván gọi tên theo cách đã đối xử với nhau.
- **Nguồn:** YC-130, YC-131, YC-132; BR-01, BR-02, BR-03, BR-07, BR-08
- **Phụ thuộc:** CN-07 (thẻ), CN-28 (câu trêu, màn kết thúc), CN-35 (vay, năn nỉ)
- **Không làm:** đấu giá, góp vốn mua chung; gõ chữ tự do; giọng đọc cho câu lì xì.

## 2. Luồng chính
1. Kính rút Đòi nợ giùm: hiện mặt hai đối thủ. Kính chỉ Song: Song đưa Kính 150 CR, cả bàn thấy "Kinh chỉ mặt Song".
2. Mực mở nút lời thoại, bấm Lì xì, chọn Kính, 100 CR, "Thương tình cho bạn đó.": tiền sang ngay dù chưa tới lượt Mực.
3. Hết ván: người cho vay nhiều nhất là "Chủ nợ quốc dân", người vay nhiều nhất là "Chúa chổm".

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-36/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính 500, Mực 80, Song 500 | Bốn lá chỉ mặt trúng từng người | Đòi nợ giùm: Song đưa Kính 150, Mực chỉ đưa 80; Mách tổ dân phố: Song nộp 150; Rủ đi nhậu: mỗi người 100, Mực 80; Thua kèo: Kính đưa 150 | YC-131 | Unit | Pass (26-12-2026) |
| AC-02 | Chính | Số liệu cả ván của bốn người | Trao danh hiệu | Cho vay, đi vay, cho không, trả giá nhiều nhất được gọi tên trước thu thuê; dưới 100, 100, 50 CR và 2 lần thì thôi | YC-132 | Unit | Pass (26-12-2026) |
| AC-03 | Ngoại lệ | Kính 100 CR | Lì xì 55, âm, 200, cho chính mình, cho người ngoài ván, lúc đang thiếu nợ | `bad-gift`, `not-enough-credits`, `in-debt` | YC-130 | Unit | Pass (26-12-2026) |
| AC-04 | Chính | Ba người, lá trên cùng là Đòi nợ giùm | Kính chọn lá rồi chỉ Song | Bước `point`, chưa đổi tiền; chỉ mình hay người lạ là `bad-target`; Song −150, Kính +150, bước `end` | YC-131 | Unit | Pass (26-12-2026) |
| AC-05 | Chính | Hai người, Mực 30 CR, lá Rủ đi nhậu | Kính chọn lá | Không hỏi; Kính trả 100, Mực trả 30, không ai mang nợ | YC-131 | Unit | Pass (26-12-2026) |
| AC-06 | Trạng thái | Kính đang phải chỉ mặt | Hết giờ | Máy chỉ người nhiều tiền nhất | YC-131 | Unit | Pass (26-12-2026) |
| AC-07 | Chính | Tới lượt Kính, Mực 60 CR | Mực lì xì Kính 50; rồi 20; Kính lì xì 1 CR | Kính +50, lượt giữ nguyên, nhật ký `gift`; `not-enough-credits`; `bad-gift` | YC-130 | Unit | Pass (26-12-2026) |
| AC-08 | Chính | Kính 60 CR thiếu thuê 100, đang năn nỉ Mực | Mực lì xì 50 | Kính tự trả đủ, còn 10, lời năn nỉ đóng, không phá sản | YC-130 | Unit | Pass (26-12-2026) |
| AC-09 | Chính | Mực bớt nửa tiền thuê 100, lì xì 20, ra điều kiện rồi cho vay 100 | Xem số liệu | Mực: cho vay 100, cho không 70, trả giá 1 lần; Kính: vay 100 | YC-132 | Unit | Pass (26-12-2026) |
| AC-10 | Trạng thái | Bản lưu từ trước CN-36 | Mở lại | Mở được, số liệu mới là 0 | YC-130, YC-132, BR-07 | Unit | Pass (26-12-2026) |
| AC-11 | Chính | Ba trang, Kính rút Đòi nợ giùm | Kính chỉ Song | Trang Kính 1.150, trang Song 850 và "Kinh chỉ mặt bạn", trang Mực "Kinh chỉ mặt Song" | YC-131 | E2E | Pass (26-12-2026) |
| AC-12 | Chính | Hai trang, tới lượt Kính | Mực lì xì 100 kèm một câu | Trang Kính thấy "Muc lì xì bạn" và câu đó, có dòng nhật ký; mức quá số tiền đang có thì khoá | YC-130 | E2E | Pass (26-12-2026) |
| AC-13 | Chính | Ván kết thúc, Kính cho vay 400, Mực vay 700 | Nhìn màn kết thúc | "Chủ nợ quốc dân", "cho vay 400", "Chúa chổm" | YC-132 | E2E | Pass (26-12-2026) |

## 4. Quy tắc riêng
- **BR-CN36-01**: Lì xì 20, 50, 100 hay 200 CR kèm một trong bốn câu, lúc nào trong ván cũng được, cho người còn trong ván. Đang thiếu nợ thì không lì xì được. Người đang thiếu nợ nhận đủ thì tự trả. (nguồn: YC-130)
- **BR-CN36-02**: Mỗi bộ thêm hai lá, thành 16. Còn đúng một đối thủ thì khỏi chọn. Ai cũng chỉ trả phần đang có, không ai mang nợ vì lá này, như BR-CN07-M4. (nguồn: YC-131)
- **BR-CN36-03**: Danh hiệu theo cách đối xử xét trước các danh hiệu cũ: cho vay (từ 100 CR, kể cả thuê cho ghi nợ), đi vay (từ 100 CR, kể cả ngân hàng), cho không (từ 50 CR, gồm lì xì và thuê đã bớt), trả giá (từ 2 lần). Mỗi người vẫn chỉ một danh hiệu. (nguồn: YC-132)

### 4.1 Bốn lá mới
| Bộ | Lá | Câu | Tác dụng |
| --- | --- | --- | --- |
| Hên Xui | Đòi nợ giùm | Nợ từ thời mẫu giáo cũng đòi. | Người được chọn đưa bạn 150 |
| Hên Xui | Mách tổ dân phố | Khai một người, cả xóm được nhờ. | Người được chọn nộp ngân hàng 150 |
| Trời Ơi | Rủ đi nhậu | Rủ một người, chia đôi hoá đơn. | Bạn và người được chọn mỗi người trả ngân hàng 100 |
| Trời Ơi | Thua kèo | Cá cho vui thôi, trả tiền thật. | Bạn đưa người được chọn 150 |

## 5. Màn hình
- Lá chỉ mặt: lá đóng lại thì hiện bảng các đối thủ, có mặt, tên và tiền đang có. Người khác thấy "Kinh đang tính chỉ mặt ai".
- Lì xì: nút ở cuối bảng Trêu cả bàn. Bảng chọn người, mức, câu; nút gửi ghi rõ cho ai bao nhiêu. Tiền bay từ người cho sang người nhận như tiền thuê.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-130 | Lì xì lúc nào | Bất cứ lúc nào, để cứu được người đang thiếu tiền (quyết định của Claude) |
| YC-131 | Số lá và số tiền | Bốn lá, 150 đến 200 CR, cùng cỡ các lá khác (quyết định của Claude) |
| YC-132 | "Ép giá" đo bằng gì | Số lần trả giá, ra điều kiện (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `pointCard` ở `cards.ts` trả danh sách khoản tiền, máy chủ và mô phỏng dùng chung. Bước lượt mới `point`, lệnh `pointAt { to }`; `lastCard` thêm `target`.
- Lệnh `giveGift { to, amount, line }` không cần tới lượt, không kiểm `stateVersion`; `lastGift` giữ câu gửi kèm. `PROTOCOL_VERSION` 25, `SAVE_VERSION` giữ 10.
- Số liệu `lent`, `borrowed`, `kind`, `haggled` nằm ở từng người chơi, cộng dồn trong `log.ts` và ở chỗ bớt thuê, ghi nợ, trả giá.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
| Thay đổi | Nơi bị ảnh hưởng | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Bước lượt mới | `GameRoom.ts`, `bot.ts`, `Game.tsx`, đồng hồ lượt | Vừa | AC-04, AC-06, AC-11 |
| Bộ thẻ 16 lá | `cards.ts`, `sim/`, CN-07 | Vừa | Sửa CN-07/AC-04 → AC-06; chạy lại mô phỏng |
| State đổi khi chưa tới lượt | Lệnh của người đang tới lượt có thể nhận `stale-state` | Thấp | Báo "Có người vừa chen ngang, bấm lại nhé" |

## 9. Lịch sử thay đổi
- 26-12-2026: Tạo spec (DY-33), chủ dự án duyệt plan trong chat.
