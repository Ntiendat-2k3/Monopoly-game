# CN-40 · Ma cháy túi: Spec

> Wiki: ../../wiki.md › CN-40 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (luật tiền mới, đổi giao thức)

## 1. Mục tiêu và phạm vi
Người cháy túi sớm không phải ngồi nhìn: họ thành ma, mỗi vòng chọn một chỗ để ám, và còn cớ trả thù bạn bè.
- **Nguồn:** YC-176, YC-177; BR-01, BR-02, BR-08, BR-10, BR-12, BR-13
- **Phụ thuộc:** CN-08 (phá sản), CN-28 (danh hiệu), CN-38 (hàng đợi cảnh), CN-39 (đường đi khi đảo vỡ)
- **Không làm:** ma sống lại, ma cá cược, ma lấy tiền cho mình, câu đọc thành tiếng.

## 2. Luồng chính
1. Bàn ba hay bốn người, có người cháy túi: quân của họ hóa ma, đứng ở chỗ vừa chết, chưa ám ai.
2. Ma bấm Đi ám, chọn một ô. Ma ám ô đó và hai ô sát bên, tới khi dời đi. Mỗi vòng dời một lần, lúc nào cũng được.
3. Ai đi tới một trong ba ô đó thì bị hù, rơi 20 CR cho người nghèo nhất.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-40/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Ma ở ô 12; ô 0; ô 9; ô 5 lúc đảo đã vỡ | Tính vùng ám | 11, 12, 13; 39, 0, 1; 8, 9 (ô 10 thì không); 4, 5, 40 | YC-176 | Unit | Đạt 28-12-2026 |
| AC-02 | Chính | Ba nhà 900, 500, 300 CR, chưa có đất | Nhà 900 bị hù; nhà 300 bị hù; nhà 900 chỉ còn 12 CR mà có nhiều đất bị hù | Rơi 20 cho nhà 300; không mất gì; rơi 12 | YC-176 | Unit | Đạt 28-12-2026 |
| AC-03 | Chính | Ma A ở ô 12, ma B ở ô 13 | Có người dừng ở ô 13; ô 12; ô 11; ô 20 | Ma B; ma A; ma A; không ai | YC-176 | Unit | Đạt 28-12-2026 |
| AC-04 | Chính | Ba nhà, một nhà cháy túi, vòng 5 | Ma ám ô 12; ám ô 20 cùng vòng; sang vòng 6 ám ô 20 | Được; `already-haunted`; được. Lượt và bước của người đang chơi giữ nguyên | YC-176 | Unit | Đạt 28-12-2026 |
| AC-05 | Ngoại lệ | Như trên | Người còn chơi gửi lệnh; người bỏ cuộc gửi; ma chọn ô 10, ô 30, ô đang đứng, ô ma khác đứng; gửi ô 40 | `not-ghost`; `not-ghost`; `bad-target`; `bad-command` | YC-176 | Unit | Đạt 28-12-2026 |
| AC-06 | Chính | Ma ám ô 5; Kính 1.000 CR, Mực 500 CR, ô 6 của Mực | Kính tung tới ô 6 | Kính rơi 20 cho Mực trước, rồi mới trả thuê; nhật ký có dòng `scare`; ma được tính một lần hù | YC-176 | Unit | Đạt 28-12-2026 |
| AC-07 | Ngoại lệ | Ma ở ô 9 | Có người ghé ô 10 | Không bị hù | YC-176 | Unit | Đạt 28-12-2026 |
| AC-08 | Chính | Hết ván, một ma hù được 4 lần | Trao danh hiệu | "Ma ám dai nhất" | YC-177 | Unit | Đạt 28-12-2026 |
| AC-09 | Chính | Có người vừa bị hù | Diễn lại | Một cảnh sau khi quân tới nơi, thẻ mua chờ diễn xong; bàn biết ma nào hù, ở ô nào | YC-177 | Unit | Đạt 28-12-2026 |
| AC-10 | Chính | Ba trang, Lửa đã cháy túi | Lửa bấm Đi ám, chọn ô; Kính tới ô đó | Nút thành "Chờ vòng sau"; ba trang thấy thẻ báo ai bị hù; Kính bớt 20 CR, Mực thêm 20 CR | YC-177 | E2E | Đạt 28-12-2026 |
| AC-11 | Ngoại lệ | Bản lưu từ trước CN-40, có người đã phá sản | Khôi phục | Người đó là ma, chưa ám ai, đi ám được | YC-176 | Unit | Đạt 28-12-2026 |
| AC-12 | Chính | Kính ở ô 0 | Tính khả năng tung một lần mà dừng trong vùng ám của ma ở ô 7; ô 12; ô 20 | 16/36; 3/36; 0 | YC-177 | Unit | Đạt 28-12-2026 |

## 4. Quy tắc riêng
- **BR-CN40-01**: Chỉ người phá sản mới thành ma. Bỏ cuộc, được cho rời ván thì không. (nguồn: YC-176)
- **BR-CN40-02**: Vùng ám là ô ma đứng và ô liền trước, liền sau trên đường đi (tính cả ô khe khi đảo đã vỡ), trừ ô 10 và ô 30. (nguồn: YC-176)
- **BR-CN40-03**: Mỗi vòng dời một lần, không cần tới lượt; không dời thì đứng yên và vẫn ám. Không đứng ở ô 10, ô 30, ô khe, ô ma khác đang đứng. (nguồn: YC-176; ô khe: quyết định của Claude)
- **BR-CN40-04**: Rơi 20 CR, có ít hơn thì mất phần đang có; không ai phá sản hay mang nợ vì ma. (nguồn: YC-176)
- **BR-CN40-05**: Nghèo nhất là người có CR cộng tiền bán hết nhà đất ít nhất, như BR-CN38-08; bằng nhau thì người đi trước. Chính người đó bị hù thì chỉ giật mình. (nguồn: YC-176; bằng nhau: quyết định của Claude)
- **BR-CN40-06**: Chỉ hù người tự đi tới (tung, thẻ, cưỡi rồng, xoáy nước). Bị thổi, đổi chỗ, sóng đẩy thì thôi. Mỗi lần tới chỉ một ma hù, ma đứng đúng ô được trước. (quyết định của Claude)

## 5. Màn hình
- Quân hóa ma: ngả màu xanh tím, trong mờ, bay lơ lửng; ba ô đang ám có khói tím trên mặt ô.
- Người làm ma: nút chính là "Đi ám"; mở ra danh sách ô dễ trúng nhất kèm khả năng trúng từng người, chạm một ô trên bàn thì nút thành "Ám <tên ô>". Ám rồi thì nút là "Chờ vòng sau".
- Hù: ma lao tới ô đó, phóng to, dừng nửa giây rồi tan, có tiếng hú; thẻ báo ghi ai bị hù, rơi bao nhiêu cho ai.
- Giảm chuyển động: ma đứng yên, thẻ báo đủ chữ.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-176 | Vừa cháy túi thì ám được ngay không | Được, ngay trong vòng đó (quyết định của Claude) |
| YC-176 | Dời chỗ có ghi nhật ký không | Không: nhật ký chỉ giữ 100 dòng; lần hù thì có (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- Đã chọn: ma dời lúc nào cũng được (người dùng duyệt 28-12-2026). Không chọn: cả bàn chờ ma ở cuối vòng (vòng nào cũng chậm); ma tự bay ngẫu nhiên (người thua vẫn ngồi nhìn).
- `packages/rules/src/ghost.ts`: hàm thuần, máy chủ, mô phỏng và web dùng chung.
- Giao thức 31: lệnh `haunt { tile }`; ghế thêm `haunt`, `hauntRound`, `scares`; state thêm `lastScare`; nhật ký thêm `scare`. Bản lưu cũ đọc được, trường mới lấy giá trị đầu.
- Web: `Haunt.tsx` (bảng chọn ô), `board/Ghosts.tsx` (ma, khói, cảnh hù), cảnh xếp ở `board/acts.ts`.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
| Thay đổi | Nơi bị ảnh hưởng | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Lệnh ngoài lượt | `GameRoom.ts`, đồng hồ, bot | Vừa | Làm như Lì xì; AC-04, AC-05 |
| Thêm tiền chuyển tay | Độ dài ván | Vừa | Mô phỏng có và không có ma |
| Thêm cảnh khi quân tới nơi | `Game.tsx`, `acts.ts`, `stage.ts` | Vừa | AC-09, AC-10 |
| Trường mới trong state | Bản lưu, trang mở từ trước | Vừa | AC-11, tăng giao thức |

Mô phỏng 1.000 ván mỗi cột (28-12-2026), ma luôn chọn chỗ dễ trúng nhất:

| Số người | Số vòng 10% / giữa / 90%, không có ma | Có ma | Số lần hù mỗi ván | CR mỗi lần |
| --- | --- | --- | --- | --- |
| 3 | 54 / 79 / 124 | 54 / 80 / 127 | 17,4 | 10 |
| 4 | 62 / 93 / 146 | 62 / 93 / 149 | 41,2 | 11 |

Trung bình dưới 20 CR vì khoảng nửa số lần người bị hù chính là người nghèo nhất. Người bị loại đầu tiên phải ngồi chờ 26% ván (ba người), 38% ván (bốn người).

## 9. Lịch sử thay đổi
- 28-12-2026: Tạo spec (DY-55).
