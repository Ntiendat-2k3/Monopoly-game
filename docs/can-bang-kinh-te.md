# Cân bằng kinh tế: số liệu mô phỏng

> Cập nhật 24-12-2026 theo luật kiểu Việt Nam trên bàn 40 ô (DY-17, DY-18, DY-19), với 28 lá thẻ của DY-21 và luật ra đôi khỏi trả thuê của DY-25. Sửa giá hay luật thì chạy lại và cập nhật file này. Số liệu của bàn 24 ô cũ nằm trong lịch sử git.

Máy tự chơi 2.000 ván cho mỗi cỡ bàn, bằng luật thật trong `packages/rules`. Chạy lại: `pnpm mo-phong --van 2000 --nguoi 4`. Thử mức giá khác: `pnpm mo-phong --sua dinh-xa-hoi.thue=1.2`.

## 1. Kết luận
1. **Ván nào cũng xong.** Không ván nào chưa kết thúc sau 300 vòng, ở cả 2, 3 và 4 người.
2. **Ván dài hơn bàn cũ.** Giữa là 44 đến 46 vòng (bàn 24 ô là khoảng 30). 90% số ván xong trước vòng 65. Ra đôi khỏi trả thuê (DY-25) làm ván dài thêm 2 đến 4 vòng.
3. **Các ghế công bằng.** Chênh thắng lớn nhất giữa hai ghế là 3,4 / 1,7 / 2,8 điểm (2 / 3 / 4 người), dưới mức 5 điểm của CN-22/AC-15, trong khoảng sai số. Không đề xuất chỉnh giá.
4. **Bốn người thì người bị loại đầu tiên chờ lâu:** một nửa số ván phải chờ từ 33% độ dài ván trở lên.
5. **Xóm Cuối Tháng và Đỉnh Xã Hội yếu nhất** khi 3, 4 người: mỗi khu chỉ có hai ô nên ít người đứng vào.

## 2. Số liệu
| Chỉ số | 2 người | 3 người | 4 người |
| --- | --- | --- | --- |
| Số vòng tới khi xong: 10% / giữa / 90% | 27 / 44 / 65 | 31 / 44 / 62 | 35 / 46 / 63 |
| Chưa kết thúc sau 300 vòng | 0,0% | 0,0% | 0,0% |
| Vòng giữa của lần đầu có người đủ khu | 14 | 9 | 7 |
| Mua lại đất mỗi ván | 0,7 | 2,7 | 7,2 |
| Chọn hội chợ mỗi ván | 3,4 | 4,5 | 5,7 |
| Phần ván người bị loại đầu tiên phải chờ (giữa) | – | 21% | 33% |
| Thắng theo thứ tự đi (sai số khoảng 2) | 52 / 48 | 33 / 34 / 33 | 25 / 27 / 24 / 24 |
| CR lưu hành ở vòng 1 / 10 / 20 | 4060 / 1038 / 642 | 6180 / 2017 / 1280 | 8360 / 3292 / 2492 |

"Thuê / bỏ ra" là tiền thuê phát sinh chia cho tiền mua, mua lại và xây; "thắng" là tỷ lệ người đủ khu đó đầu tiên thắng ván.

| Khu | Thuê / bỏ ra: 2 / 3 / 4 người | Thắng: 2 / 3 / 4 người |
| --- | --- | --- |
| Xóm Cuối Tháng | 0,56 / 0,52 / 0,50 | 56% / 41% / 31% |
| Phố Ăn Vặt | 0,77 / 0,75 / 0,69 | 60% / 47% / 38% |
| Khu Công Sở | 0,62 / 0,79 / 0,87 | 62% / 50% / 43% |
| Khu Sống Ảo | 0,96 / 1,35 / 1,57 | 66% / 59% / 50% |
| Miền Tình Trường | 0,55 / 0,86 / 1,20 | 68% / 57% / 53% |
| Làng Thị Phi | 0,63 / 0,96 / 1,25 | 69% / 61% / 57% |
| Khu Đại Gia | 0,45 / 0,72 / 0,98 | 72% / 66% / 56% |
| Đỉnh Xã Hội | 0,44 / 0,70 / 0,95 | 58% / 52% / 38% |

## 3. Giới hạn
Người chơi máy quyết định theo vài quy tắc đơn giản (`apps/server/src/sim/game.ts`): giữ lại một khoản CR theo kiểu chơi, mua lại khi đủ khu hoặc khi giá không quá một phần ba số tiền, chỉ giao dịch theo gợi ý của game. Người thật chơi khác, nên các con số chỉ để so các mức giá với nhau.
