# Cân bằng kinh tế: số liệu mô phỏng

> Cập nhật 23-12-2026, sau khi giảm phí xây Thượng Tầng từ 150 xuống 120 CR (DY-06) cho người đi sau thêm 60 CR mỗi bậc đầu ván (DY-07) và thuê gấp đôi từ vòng 30 (DY-08). Sửa giá hay luật thì chạy lại và cập nhật file này.

Máy tự chơi 4000 ván cho mỗi dòng số dưới đây, bằng luật thật trong `packages/rules`. Chạy lại: `pnpm mo-phong --van 4000 --nguoi 4`. Thử mức giá khác: `pnpm mo-phong --van 4000 --sua ben-cap.thue=1.1`.

## 1. Kết luận
1. **Giao dịch quyết định ván có kết thúc hay không.** Bốn người không giao dịch thì 84% ván chưa xong sau 300 vòng. Có giao dịch thì còn 2%.
2. **Độ dài ván ổn khi có giao dịch.** Giữa là khoảng 30 vòng, với cả 2, 3 và 4 người; 90% số ván xong trước vòng 37 / 39 / 44.
3. **Thượng Tầng hết yếu hẳn sau khi giảm phí xây.** Người đủ khu này đầu tiên thắng 53% / 51% / 58% (2 / 3 / 4 người), trước đó là 49% / 47% / 54%. Tiền thuê so với tiền bỏ ra vẫn thấp nhất trong năm khu.
4. **Lợi thế đi trước đã được san gần hết.** Bốn người thì người đi đầu thắng khoảng 25%, người đi cuối 24%; trước DY-07 là khoảng 29% và 21%.
5. **Bốn người thì người bị loại đầu tiên chờ khá lâu:** một nửa số ván phải chờ từ 25% độ dài ván trở lên.

## 2. Số liệu theo bảng giá hiện tại
| Chỉ số | 2 người | 3 người | 4 người |
| --- | --- | --- | --- |
| Số vòng tới khi xong: 10% / giữa / 90% | 18 / 28 / 37 | 19 / 29 / 39 | 20 / 31 / 44 |
| Chưa kết thúc sau 300 vòng | 0,0% | 0,2% | 1,7% |
| Vòng giữa của lần đầu có người đủ khu | 8 | 6 | 6 |
| Phần ván người bị loại đầu tiên phải chờ (giữa) | – | 16% | 25% |
| Thắng theo thứ tự đi (sai số 1,5) | 49 / 51 | 33 / 34 / 33 | 25 / 26 / 25 / 24 |
| CR lưu hành ở vòng 1 / 10 / 20 | 3060 / 1768 / 881 | 4680 / 3019 / 2263 | 6360 / 4701 / 4482 |

Ván bốn người còn kéo dài thì tiền phình ra: 6737 CR ở vòng 40, 18790 CR ở vòng 80. Lương mỗi vòng khi đó nhiều hơn tiền bị rút khỏi bàn, nên ván càng dài càng khó dứt.

Sức mạnh từng khu. "Thuê / bỏ ra" là tiền thuê phát sinh chia cho tiền mua và xây; "thắng" là tỷ lệ người đủ khu đó đầu tiên thắng ván (sai số khoảng 1,6).

| Khu | Thuê / bỏ ra: 2 / 3 / 4 người | Thắng: 2 / 3 / 4 người |
| --- | --- | --- |
| Chợ Tín Hiệu | 0,79 / 1,27 / 1,89 | 58% / 47% / 45% |
| Phố Bí Danh | 0,87 / 1,37 / 2,06 | 61% / 51% / 49% |
| Bến Cáp | 0,62 / 0,97 / 1,45 | 61% / 54% / 56% |
| Khu Chuyển Tiếp | 0,63 / 0,98 / 1,56 | 62% / 58% / 60% |
| Thượng Tầng | 0,48 / 0,71 / 1,21 | 53% / 51% / 58% |

## 3. Các mức chỉnh đã thử
Đo trước DY-07, khi ai cũng có 1500 CR đầu ván. Thử trên bảng giá cũ (phí xây Thượng Tầng 150 CR).

| Thử | Kết quả |
| --- | --- |
| Phí xây Thượng Tầng 150 → 120 CR (**đã áp dụng**) | Người đủ khu này thắng 55% / 51% / 58% (2 / 3 / 4 người). Ngang Bến Cáp, chưa vượt Khu Chuyển Tiếp. Độ dài ván gần như không đổi |
| Phí xây Thượng Tầng 150 → 100 CR | 60% / 56% / 61–62%: ngang hoặc hơn Khu Chuyển Tiếp |
| Thuê Thượng Tầng × 1,2 | 51% / – / 57%: có tác dụng khi bốn người, hầu như không khi hai người |
| Thuê Khu Chuyển Tiếp × 0,9 | 59% khi bốn người; ván dài thêm khoảng một vòng |
| Thuê mọi khu × 1,25 | Ván ngắn đi khoảng 5 vòng; chưa kết thúc còn 1,8% khi bốn người; lợi thế đi trước giữ nguyên |

## 4. Đề xuất
1. **Phí xây Thượng Tầng 150 → 120 CR: đã làm (DY-06).** Sửa đúng khu yếu, không làm khu nào quá mạnh, không đổi độ dài ván.
2. **Giữ nguyên tiền thuê.** Độ dài ván đang ổn. Nếu chơi thật thấy ván dài thì thử tăng thuê mọi khu 25%.
3. **Giúp người chơi giao dịch dễ hơn: đã làm (CN-23),** gợi ý lô còn thiếu để đủ khu, giá theo đúng công thức của mô phỏng. Đây là điều ảnh hưởng tới độ dài ván nhiều nhất, và thiết kế gốc cũng ưu tiên việc này trước khi chỉnh tiền thuê.
4. **Người đi sau thêm 60 CR mỗi bậc đầu ván (1500 / 1560 / 1620 / 1680): đã làm (DY-07).** Số liệu ở mục 5.
5. **Tiền thuê × 2 từ vòng 30 để ván bốn người không kéo quá dài: đã làm (CN-24, DY-08).** Số liệu ở mục 6.

## 5. Giảm lợi thế người đi trước
Đo ngày 23-12-2026. Ván bốn người: 20.000 ván mỗi mức (hai loạt hạt giống, sai số khoảng 0,6), trừ dòng có dấu * là 10.000. Ván 2 và 3 người: 10.000 ván mỗi mức (sai số khoảng 1). Số trong bảng là tỷ lệ thắng (%) theo thứ tự đi; "–" là chưa đo.

| Thử | 2 người | 3 người | 4 người |
| --- | --- | --- | --- |
| Ai cũng 1500 CR (luật cũ) | 51,2 / 48,8 | 36,9 / 33,2 / 29,9 | 28,8 / 26,4 / 23,8 / 20,9 |
| Người đi sau thêm 40 CR mỗi bậc * | – | – | 26,9 / 26,0 / 24,6 / 22,5 |
| **Thêm 60 CR mỗi bậc (đã áp dụng)** | 49,5 / 50,5 | 33,8 / 33,4 / 32,8 | 25,8 / 26,0 / 24,9 / 23,4 |
| Thêm 80 CR mỗi bậc | 48,6 / 51,4 | 33,0 / 33,3 / 33,7 | 25,2 / 25,7 / 25,2 / 24,0 |
| Thêm 100 CR mỗi bậc | 47,7 / 52,3 | 32,2 / 32,9 / 34,9 | 24,2 / 25,5 / 25,5 / 24,9 |
| Lương lần đầu của người đi đầu còn 0, tăng dần tới 200 ở người đi cuối | 43,5 / 56,5 | 31,1 / 33,9 / 34,9 | 24,9 / 25,6 / 25,1 / 24,5 |

- **Thêm tiền đầu ván** san được lợi thế ở mọi cỡ bàn bằng một mức chung. Mức 60 không làm người đi đầu thiệt rõ ở cỡ bàn nào; mức 80 đều hơn khi bốn người, đổi lại người đi sau hơi lợi khi hai người.
- **Giảm lương lần đầu** san tốt khi bốn người nhưng lật ngược khi hai người, nên phải đặt mức riêng cho từng cỡ bàn. Không đề xuất.
- Các mức trên gần như không đổi độ dài ván (giữa 28 / 29 / 32 vòng) và tỷ lệ chưa kết thúc.
- Trong game, thứ tự đi do tung xúc xắc quyết định, nên tính qua nhiều ván thì không ai bị thiệt. Việc này chỉ làm từng ván cân hơn.
- Chưa đo khi tắt giao dịch.

Dòng lương lần đầu đo khi ai cũng có 1500 CR đầu ván. Chạy lại luật cũ: `pnpm mo-phong --van 10000 --nguoi 4 --tien-dau 1500,1500,1500,1500`; thử lương lần đầu bằng `--luong-dau 0,70,130,200`.

## 6. Rút ngắn ván bốn người
Đo ngày 23-12-2026 trước DY-08 (đã có DY-07), 4000 ván mỗi mức. "Vòng" là 10% / giữa / 90% số ván đã xong; "còn ở vòng 40" là phần ván chưa xong khi tới vòng 40.

| Thử (bốn người) | Vòng | Còn ở vòng 40 | Chưa xong sau 300 vòng | Người bị loại đầu chờ (giữa) |
| --- | --- | --- | --- | --- |
| Thuê không đổi (luật cũ) | 20 / 32 / 66 | 35% | 3,2% | 29% |
| Lương 100 từ vòng 20 | 20 / 31 / 54 | 28% | 1,6% | 27% |
| Hết lương từ vòng 20 | 20 / 30 / 47 | 21% | 0,9% | 25% |
| Lương 100 từ vòng 30 | 20 / 32 / 58 | 33% | 1,6% | 28% |
| Hết lương từ vòng 30 | 20 / 32 / 52 | 30% | 1,3% | 27% |
| Lương 100 từ vòng 20, hết lương từ vòng 30 | 20 / 31 / 50 | 26% | 1,1% | 26% |
| Thuê × 1,5 từ vòng 20 | 20 / 27 / 46 | 18% | 1,8% | 24% |
| Thuê × 2 từ vòng 20 | 20 / 26 / 38 | 9% | 1,7% | 21% |
| Thuê × 1,5 từ vòng 30 | 20 / 31 / 51 | 26% | 1,7% | 27% |
| **Thuê × 2 từ vòng 30 (đã áp dụng)** | 20 / 31 / 44 | 19% | 1,7% | 25% |
| Thuê × 1,5 từ vòng 20, × 2 từ vòng 30 | 20 / 28 / 41 | 13% | 1,7% | 23% |
| Thuê × 2 từ vòng 30, × 3 từ vòng 40 | 20 / 31 / 43 | 19% | 1,6% | 25% |
| Thuê × 2 và hết lương từ vòng 30 | 20 / 31 / 42 | 15% | 0,4% | 24% |

Bốn dòng "thuê không đổi", "hết lương từ vòng 30", "thuê × 2 từ vòng 30" và "thuê × 2 và hết lương từ vòng 30" đã đo lại bằng hạt giống khác, kết quả gần như nhau.

- **Đã chọn: thuê × 2 (lô và phà) từ vòng 30.** Một luật dễ nhớ; ván bình thường không đổi (giữa vẫn khoảng 31 vòng), chỉ cắt phần ván kéo dài: 9 trên 10 ván xong trước vòng 44 thay vì 66. Lợi thế theo thứ tự đi không đổi quá sai số.
- **Ván ít người:** với mức đã chọn, 90% số ván xong trước vòng 39 thay vì 50 (ba người), 37 thay vì 45 (hai người); vòng giữa không đổi.
- **Bắt đầu từ vòng 20 thì mạnh hơn** nhưng làm ngắn cả ván bình thường (giữa còn 26 vòng).
- **Chỉ giảm lương** thì yếu hơn tăng thuê ở cùng một vòng.
- **Khi không ai giao dịch** (1000 ván mỗi mức): chưa xong sau 300 vòng là 87% theo luật cũ, 84% với thuê × 2, 75% khi hết lương, 45% khi dùng cả hai từ vòng 30. Tăng thuê gần như không cứu được bàn không chịu giao dịch; muốn chắc hơn thì chọn cách dùng cả hai.

Chạy lại luật cũ: `pnpm mo-phong --van 4000 --nguoi 4 --thue-tu 1=1`; thêm `--luong-tu 30=0` để thử hết lương.

## 7. Giới hạn
- Người chơi máy đơn giản: ba mức liều, luôn đồng ý giao dịch theo một công thức giá. Người thật mặc cả, từ chối, liên minh, nên con số thật nằm đâu đó giữa "có giao dịch" và "không giao dịch".
- Dùng để so sánh mức giá này với mức giá kia, không để đoán đúng độ dài một ván thật. Khi có ván thật, đối chiếu với chỉ số kinh tế máy chủ đang lưu (CN-17).
- Thứ tự các bước trong lượt được viết lại theo `GameRoom` ở `apps/server/src/sim/game.ts`; chỉ công thức luật là dùng chung. Đổi thứ tự bước ở `GameRoom` thì phải sửa cả ở đó.
- Người chơi máy không đề nghị giao dịch khi đang nợ, không bán lô để lấy tiền mặt, không giao dịch Thẻ thông hành.
