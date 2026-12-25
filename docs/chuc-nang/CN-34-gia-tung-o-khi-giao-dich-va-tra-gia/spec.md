# CN-34 · Giá từng ô khi giao dịch và trả giá: Spec

> Wiki: ../../wiki.md › CN-34 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức và state công khai)

## 1. Mục tiêu và phạm vi
Chọn một ô trong màn Giao dịch là có giá ngay trên dòng đó, mặc định nguyên giá, bớt hay thêm được. Người được rủ có thể trả giá lại thay vì chỉ gật hay lắc.
- **Nguồn:** YC-125, YC-126; BR-01, BR-02, BR-03, BR-05
- **Phụ thuộc:** CN-08 (trả nợ), CN-09 (giao dịch), CN-23 (gợi ý)
- **Không làm:** vay nợ, trả góp (CN-35); đề nghị ngoài lượt; hơn hai người trong một giao dịch.

## 2. Luồng chính
1. Kính mở Giao dịch, chọn Xóm Mì Gói (1 nhà) của Mực: dòng đó hiện −, 110, + và chữ "nguyên giá". Dưới cùng ghi "Bạn trả Muc 110 CR."
2. Kính bớt còn 80, gửi. Mực thấy "lấy Xóm Mì Gói (80 CR)" và "Kinh trả bạn 80 CR".
3. Mực bấm Trả giá: màn Giao dịch mở với đúng đề nghị đó, đổi vai. Mực sửa thành 150, gửi.
4. Kính thấy giá mới, có 30 giây để đồng ý, từ chối hay trả giá tiếp. Đồng ý thì Kính −150, Mực +150, ô sang Kính.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-34/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính 200 CR; Mực 300 CR, có ô 01 cấp 1 | Kính lấy ô 01 giá 110 | Kính 90, Mực 410, ô 01 của Kính | YC-125 | Unit | Pass (26-12-2026) |
| AC-02 | Chính | Như trên, Kính có ô 14 | Kính đưa ô 14 giá 260 kèm 20 CR, lấy ô 01 giá 110 | Chỉ một khoản: Mực trả Kính 130 (Kính 330, Mực 170) | YC-125 | Unit | Pass (26-12-2026) |
| AC-03 | Ngoại lệ | Kính 50 CR, Mực 0 CR | Lấy ô 01 giá 300 đưa ô 14 giá 260; chỉ lấy ô 01 giá 110; chỉ đưa ô 14 giá 260 | Được (chỉ bù 40); `not-enough-credits`; `not-enough-credits` | BR-03 | Unit | Pass (26-12-2026) |
| AC-04 | Ngoại lệ | Đề nghị có một ô | Gửi hai giá; giá âm; giá lẻ; giá 0 | `bad-trade` ba lần đầu; giá 0 hợp lệ | BR-01, YC-125 | Unit | Pass (26-12-2026) |
| AC-05 | Chính | Kính đề nghị mua ô 05 giá 200 | Mực trả giá 260, Kính đồng ý | Đề nghị mới từ Mực, đủ 30 giây; Kính chưa tung được (`trade-pending`); xong thì Kính −260, Mực +260, nhật ký một dòng | YC-126 | Unit | Pass (26-12-2026) |
| AC-06 | Trạng thái | Đã trả giá qua lại 3 lần | Trả giá lần thứ tư; rồi từ chối | `counter-limit`; từ chối được, Kính tung tiếp được | YC-126 | Unit | Pass (26-12-2026) |
| AC-07 | Quyền | Đề nghị Kính → Mực đang chờ | Kính tự trả giá; Mực dùng mã cũ; Mực đòi 9.000 CR | `not-trade-target`; `no-trade`; `not-enough-credits`, đề nghị cũ còn nguyên | BR-01 | Unit | Pass (26-12-2026) |
| AC-08 | Trạng thái | Kính nợ Mực 100, có 80 CR và ô 05 | Kính bán ô 05 giá 200, Mực trả giá 50, Kính đồng ý | Tự trả nợ: Kính 30, hết nợ | BR-05 | Unit | Pass (26-12-2026) |
| AC-09 | Ngoại lệ | Trang mở từ trước bản này | Gửi đề nghị không kèm giá | Vẫn chạy, không tính tiền ô | [Suy luận] | Unit | Pass (26-12-2026) |
| AC-10 | Ngoại lệ | Ván lưu từ trước bản này, đang có đề nghị chờ | Khôi phục | Đọc được, đề nghị không tính tiền ô | BR-06 | Unit | Pass (26-12-2026) |
| AC-11 | Chính | 390 × 844; Mực có ô 01 cấp 1, Kính có bến 05 | Kính chọn ô 01, bấm +, gõ 55, gõ 0; đưa thêm bến 05 | Điền 110 "nguyên giá"; 120 "đắt hơn 9%"; "rẻ hơn 50%"; "Tặng"; nút cùng dòng với tên, từ 44 px; câu bù trừ "Muc trả bạn 90 CR." | YC-125 | E2E | Pass (26-12-2026) |
| AC-12 | Chính | Hai trang | Kính trả 80 cho ô 01; Mực trả giá 150; Kính đồng ý | Hai bên thấy giá từng ô và câu ai trả ai; Kính còn 2.350 CR | YC-126 | E2E | Pass (26-12-2026) |
| AC-13 | Trạng thái | Mực đang mở màn trả giá | Kính rút đề nghị (hay hết giờ) | Màn của Mực tự đóng | YC-126 | E2E | Pass (26-12-2026) |
| AC-14 | Trạng thái | Có gợi ý đủ khu (CN-23) | Bấm Điền sẵn | Ô mình đưa để nguyên giá, phần chênh dồn vào giá ô lấy về; tổng bằng gợi ý | YC-125 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN34-01**: Nguyên giá là giá đất cộng tiền xây đã bỏ ra, cùng số với CN-27. Giá đặt là số nguyên từ 0; 0 là tặng. (nguồn: YC-125)
- **BR-CN34-02**: Giá mỗi ô là tiền bên kia trả cho ô đó. Máy chủ cộng cả hai bên cùng tiền mặt rồi chuyển đúng một khoản chênh lệch; chỉ bên phải bù mới cần đủ tiền. (nguồn: YC-125, BR-01)
- **BR-CN34-03**: Trả giá là đề nghị mới, đổi vai, có 30 giây riêng, tối đa 3 lần. Được sửa cả giá lẫn thứ đem đổi. Người tới lượt vẫn phải chờ như BR-CN09-05. (nguồn: YC-126)

## 5. Màn hình
- Dòng ô đã chọn chiếm trọn bề ngang: tên bên trái, −, ô số, + bên phải. Ô chưa chọn giữ như cũ.
- Câu bù trừ in đậm ở chân màn. Bên thiếu tiền thì ghi rõ ai không đủ.
- Màn trả giá: tiêu đề "Trả giá với …", nút "Gửi giá mới (số giây còn lại)".

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-125 | Cả hai bên cùng đưa ô thì tính sao | Mỗi ô một giá, bù trừ lấy chênh lệch (quyết định của Claude) |
| YC-125 | Bỏ chọn rồi chọn lại | Về nguyên giá (quyết định của Claude) |
| YC-126 | Trả giá có đổi được thứ đem đổi không | Có, dùng chung một màn (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `TradeSide.prices?: number[]` xếp theo `tiles`; `tradeNet(offer)` là chỗ duy nhất tính khoản bù, dùng ở máy chủ và web.
- Lệnh mới `counterTrade { tradeId, give, get }`; `openTrade` dùng chung cho gửi và trả giá. `TradeState` thêm `givePrices`, `getPrices`, `counters`. `PROTOCOL_VERSION` 23. `SAVE_VERSION` giữ 10 vì trường mới có giá trị mặc định.
- `Trade.tsx` nhận `counter` để mở với đề nghị đang chờ, đã đổi vai.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
| Thay đổi | Nơi bị ảnh hưởng | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| `checkTrade`, `applyTrade` tính theo khoản bù | `GameRoom.ts`, `sim/game.ts`, `Trade.tsx` | Vừa | Test CN-09, CN-23 chạy nguyên; không có giá thì như cũ |
| Giao thức, state | `useGame.ts`, `Game.tsx`, `text.ts`, `save.ts` | Vừa | AC-09, AC-10 |
| Trả giá kéo dài lượt | Đồng hồ lượt dừng khi có đề nghị | Thấp | Tối đa 3 lần, mỗi lần 30 giây |

## 9. Lịch sử thay đổi
- 26-12-2026: Tạo spec (DY-33), chủ dự án duyệt plan trong chat.
- 26-12-2026 · DY-34: bỏ dòng tiền mặt ở màn Giao dịch, Thẻ thông hành có giá riêng (CN-37); sửa AC-14.
