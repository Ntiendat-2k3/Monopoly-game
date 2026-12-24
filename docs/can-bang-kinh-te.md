# Cân bằng kinh tế: số liệu mô phỏng

> Cập nhật 24-12-2026 theo luật kiểu Việt Nam trên bàn 40 ô (DY-17, DY-18, DY-19). Sửa giá hay luật thì chạy lại và cập nhật file này. Số liệu của bàn 24 ô cũ nằm trong lịch sử git.

Máy tự chơi 2.000 ván cho mỗi cỡ bàn, bằng luật thật trong `packages/rules`. Chạy lại: `pnpm mo-phong --van 2000 --nguoi 4`. Thử mức giá khác: `pnpm mo-phong --sua dinh-xa-hoi.thue=1.2`.

## 1. Kết luận
1. **Ván nào cũng xong.** Không ván nào chưa kết thúc sau 300 vòng, ở cả 2, 3 và 4 người.
2. **Ván dài hơn bàn cũ.** Giữa là 41 đến 44 vòng (bàn 24 ô là khoảng 30). 90% số ván xong trước vòng 60.
3. **Các ghế công bằng.** Chênh thắng lớn nhất giữa hai ghế là 1,2 / 3,0 / 3,4 điểm (2 / 3 / 4 người), dưới mức 5 điểm của CN-22/AC-15. Không đề xuất chỉnh giá.
4. **Bốn người thì người bị loại đầu tiên chờ lâu:** một nửa số ván phải chờ từ 33% độ dài ván trở lên.
5. **Xóm Cuối Tháng và Đỉnh Xã Hội yếu nhất** khi 3, 4 người: mỗi khu chỉ có hai ô nên ít người đứng vào.

## 2. Số liệu
| Chỉ số | 2 người | 3 người | 4 người |
| --- | --- | --- | --- |
| Số vòng tới khi xong: 10% / giữa / 90% | 25 / 41 / 60 | 30 / 42 / 58 | 33 / 44 / 59 |
| Chưa kết thúc sau 300 vòng | 0,0% | 0,0% | 0,0% |
| Vòng giữa của lần đầu có người đủ khu | 14 | 9 | 7 |
| Mua lại đất mỗi ván | 0,9 | 3,0 | 8,2 |
| Chọn hội chợ mỗi ván | 2,7 | 3,8 | 4,6 |
| Phần ván người bị loại đầu tiên phải chờ (giữa) | – | 21% | 33% |
| Thắng theo thứ tự đi (sai số khoảng 2) | 49 / 51 | 35 / 34 / 32 | 26 / 25 / 23 / 26 |
| CR lưu hành ở vòng 1 / 10 / 20 | 4060 / 1100 / 663 | 6180 / 2117 / 1339 | 8360 / 3412 / 2555 |

"Thuê / bỏ ra" là tiền thuê phát sinh chia cho tiền mua, mua lại và xây; "thắng" là tỷ lệ người đủ khu đó đầu tiên thắng ván.

| Khu | Thuê / bỏ ra: 2 / 3 / 4 người | Thắng: 2 / 3 / 4 người |
| --- | --- | --- |
| Xóm Cuối Tháng | 0,48 / 0,50 / 0,40 | 54% / 42% / 29% |
| Phố Ăn Vặt | 0,82 / 0,77 / 0,60 | 61% / 45% / 35% |
| Khu Công Sở | 0,68 / 0,85 / 0,92 | 64% / 53% / 45% |
| Khu Sống Ảo | 0,90 / 1,28 / 1,44 | 67% / 60% / 51% |
| Miền Tình Trường | 0,64 / 0,94 / 1,27 | 66% / 62% / 55% |
| Làng Thị Phi | 0,66 / 0,98 / 1,34 | 67% / 63% / 58% |
| Khu Đại Gia | 0,44 / 0,72 / 1,03 | 72% / 63% / 59% |
| Đỉnh Xã Hội | 0,42 / 0,61 / 0,85 | 57% / 52% / 38% |

## 3. Giới hạn
Người chơi máy quyết định theo vài quy tắc đơn giản (`apps/server/src/sim/game.ts`): giữ lại một khoản CR theo kiểu chơi, mua lại khi đủ khu hoặc khi giá không quá một phần ba số tiền, chỉ giao dịch theo gợi ý của game. Người thật chơi khác, nên các con số chỉ để so các mức giá với nhau.
