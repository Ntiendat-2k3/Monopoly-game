# Cân bằng kinh tế: số liệu mô phỏng

> Cập nhật 24-12-2026 theo luật kiểu Việt Nam trên bàn 40 ô (DY-17, DY-18, DY-19), với 28 lá thẻ của DY-21. Sửa giá hay luật thì chạy lại và cập nhật file này. Số liệu của bàn 24 ô cũ nằm trong lịch sử git.

Máy tự chơi 2.000 ván cho mỗi cỡ bàn, bằng luật thật trong `packages/rules`. Chạy lại: `pnpm mo-phong --van 2000 --nguoi 4`. Thử mức giá khác: `pnpm mo-phong --sua dinh-xa-hoi.thue=1.2`.

## 1. Kết luận
1. **Ván nào cũng xong.** Không ván nào chưa kết thúc sau 300 vòng, ở cả 2, 3 và 4 người.
2. **Ván dài hơn bàn cũ.** Giữa là 41 đến 42 vòng (bàn 24 ô là khoảng 30). 90% số ván xong trước vòng 61.
3. **Các ghế công bằng.** Chênh thắng lớn nhất giữa hai ghế là 2,0 / 1,0 / 1,9 điểm (2 / 3 / 4 người), dưới mức 5 điểm của CN-22/AC-15. Bàn 3 người đo thêm 12.000 ván, vì 2.000 ván đầu ra chênh 5,2 điểm với sai số 2 điểm mỗi ghế. Không đề xuất chỉnh giá.
4. **Bốn người thì người bị loại đầu tiên chờ lâu:** một nửa số ván phải chờ từ 32% độ dài ván trở lên.
5. **Xóm Cuối Tháng và Đỉnh Xã Hội yếu nhất** khi 3, 4 người: mỗi khu chỉ có hai ô nên ít người đứng vào.

## 2. Số liệu
| Chỉ số | 2 người | 3 người | 4 người |
| --- | --- | --- | --- |
| Số vòng tới khi xong: 10% / giữa / 90% | 25 / 41 / 61 | 30 / 42 / 59 | 31 / 42 / 58 |
| Chưa kết thúc sau 300 vòng | 0,0% | 0,0% | 0,0% |
| Vòng giữa của lần đầu có người đủ khu | 14 | 9 | 7 |
| Mua lại đất mỗi ván | 0,8 | 2,9 | 8,0 |
| Chọn hội chợ mỗi ván | 3,2 | 4,2 | 5,2 |
| Phần ván người bị loại đầu tiên phải chờ (giữa) | – | 22% | 32% |
| Thắng theo thứ tự đi (sai số khoảng 2) | 51 / 49 | 34 / 33 / 33 (12.000 ván) | 24 / 26 / 25 / 26 |
| CR lưu hành ở vòng 1 / 10 / 20 | 4060 / 1042 / 650 | 6180 / 2029 / 1303 | 8360 / 3307 / 2531 |

"Thuê / bỏ ra" là tiền thuê phát sinh chia cho tiền mua, mua lại và xây; "thắng" là tỷ lệ người đủ khu đó đầu tiên thắng ván.

| Khu | Thuê / bỏ ra: 2 / 3 / 4 người | Thắng: 2 / 3 / 4 người |
| --- | --- | --- |
| Xóm Cuối Tháng | 0,54 / 0,52 / 0,44 | 55% / 40% / 29% |
| Phố Ăn Vặt | 0,77 / 0,73 / 0,62 | 61% / 48% / 38% |
| Khu Công Sở | 0,63 / 0,79 / 0,86 | 63% / 49% / 44% |
| Khu Sống Ảo | 0,97 / 1,33 / 1,52 | 65% / 60% / 52% |
| Miền Tình Trường | 0,57 / 0,89 / 1,17 | 70% / 59% / 55% |
| Làng Thị Phi | 0,64 / 0,98 / 1,30 | 67% / 63% / 57% |
| Khu Đại Gia | 0,45 / 0,75 / 1,01 | 71% / 63% / 58% |
| Đỉnh Xã Hội | 0,49 / 0,76 / 1,03 | 61% / 54% / 41% |

## 3. Giới hạn
Người chơi máy quyết định theo vài quy tắc đơn giản (`apps/server/src/sim/game.ts`): giữ lại một khoản CR theo kiểu chơi, mua lại khi đủ khu hoặc khi giá không quá một phần ba số tiền, chỉ giao dịch theo gợi ý của game. Người thật chơi khác, nên các con số chỉ để so các mức giá với nhau.
