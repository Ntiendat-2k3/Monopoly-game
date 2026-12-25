# Cân bằng kinh tế: số liệu mô phỏng

> Cập nhật 24-12-2026 theo dòng tiền mới của DY-26, trên bàn 40 ô, 28 lá thẻ, luật ra đôi khỏi trả thuê. Sửa giá hay luật thì chạy lại và cập nhật file này. Số liệu của các lần trước nằm trong lịch sử git.

Máy tự chơi 2.000 ván cho mỗi cỡ bàn, bằng luật thật trong `packages/rules`. Chạy lại: `pnpm mo-phong --van 2000 --nguoi 4`. Thử mức giá khác: `pnpm mo-phong --sua dinh-xa-hoi.thue=1.2`.

## 1. Kết luận
1. **Hiếm khi thua sớm.** Ván có người bị loại trước vòng 20 còn khoảng 1%; mức cũ là 2% / 10% / 18% (2 / 3 / 4 người).
2. **Người bị loại đầu tiên chờ ít hơn:** 15% / 23% độ dài ván (3 / 4 người), mức cũ là 21% / 33%.
3. **Ván vẫn xong gọn.** Giữa là 45 / 48 / 52 vòng, mức cũ là 44 / 44 / 46. Không ván nào chưa xong sau 300 vòng.
4. **Các ghế công bằng.** Chênh thắng lớn nhất giữa hai ghế là 2,1 / 2,8 / 2,9 điểm, dưới mức 5 điểm của CN-22/AC-15.
5. **Mua lại đất nhiều hơn hẳn khi đông người:** 18,1 lần mỗi ván 4 người, mức cũ 7,2, vì ai cũng còn tiền. Nếu chơi thật thấy đất đổi chủ quá nhiều thì tăng giá mua lại.
6. **Xóm Cuối Tháng vẫn yếu nhất,** thu lại khoảng nửa số tiền bỏ ra.

## 2. Các mức đã đổi (DY-26)
| Khoản | Cũ | Mới | Để làm gì |
| --- | --- | --- | --- |
| Vốn người đi trước; lương | 2.000; 200 | 2.500; 250 | Có tiền mua đất mà vẫn còn dự phòng |
| Bán nhà, bán đất | 1/2 giá | 2/3 giá, tròn 5 CR | Gỡ nợ được, đỡ mất trắng |
| Thuê 3, 4 nhà, khách sạn | 100% | 75% | Một lần đứng nhầm không thua luôn |
| Thuê tăng theo vòng | ×1,5 từ 20, ×2 từ 30, ×3 từ 40 | ×2 từ 30, ×3 từ 35, ×5 từ 40 | Đầu ván dễ thở, cuối ván vẫn phải kết thúc |
| Phạt Nguội; Mùa Cưới | 200; 100 | 100; 50 | Đỡ mất tiền vô cớ |
| Tiền trong 28 lá thẻ | 100%; thuế 10% | 200%; thuế 20% | Rút thẻ đáng hồi hộp hơn |

## 3. Số liệu
| Chỉ số | 2 người | 3 người | 4 người |
| --- | --- | --- | --- |
| Số vòng tới khi xong: 10% / giữa / 90% | 35 / 45 / 60 | 40 / 48 / 64 | 42 / 52 / 70 |
| Chưa kết thúc sau 300 vòng | 0,0% | 0,0% | 0,0% |
| Vòng giữa của lần đầu có người đủ khu | 11 | 8 | 6 |
| Mua lại đất mỗi ván | 1,7 | 7,4 | 18,1 |
| Chọn hội chợ mỗi ván | 3,5 | 5,1 | 6,8 |
| Phần ván người bị loại đầu tiên phải chờ (giữa) | – | 15% | 23% |
| Thắng theo thứ tự đi (sai số khoảng 2) | 49 / 51 | 35 / 33 / 32 | 25 / 26 / 25 / 23 |
| CR lưu hành ở vòng 1 / 10 / 20 | 5060 / 1880 / 935 | 7680 / 3490 / 2335 | 10360 / 5448 / 4638 |

"Thuê / bỏ ra" là tiền thuê phát sinh chia cho tiền mua, mua lại và xây; "thắng" là tỷ lệ người đủ khu đó đầu tiên thắng ván.

| Khu | Thuê / bỏ ra: 2 / 3 / 4 người | Thắng: 2 / 3 / 4 người |
| --- | --- | --- |
| Xóm Cuối Tháng | 0,48 / 0,51 / 0,52 | 53% / 38% / 27% |
| Phố Ăn Vặt | 0,71 / 0,69 / 0,64 | 57% / 41% / 30% |
| Khu Công Sở | 0,70 / 0,90 / 0,91 | 56% / 44% / 35% |
| Khu Sống Ảo | 1,18 / 1,63 / 1,56 | 64% / 51% / 39% |
| Miền Tình Trường | 0,75 / 1,17 / 1,53 | 63% / 48% / 44% |
| Làng Thị Phi | 0,84 / 1,33 / 1,81 | 63% / 55% / 49% |
| Khu Đại Gia | 0,58 / 1,08 / 1,63 | 65% / 55% / 52% |
| Đỉnh Xã Hội | 0,65 / 1,17 / 1,77 | 56% / 42% / 34% |

## 4. Giới hạn
Người chơi máy quyết định theo vài quy tắc đơn giản (`apps/server/src/sim/game.ts`): giữ lại một khoản CR theo kiểu chơi, mua lại khi đủ khu hoặc khi giá không quá một phần ba số tiền, chỉ giao dịch theo gợi ý của game. Người thật chơi khác, nên các con số chỉ để so các mức giá với nhau.
