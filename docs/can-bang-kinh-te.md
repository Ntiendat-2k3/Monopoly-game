# Cân bằng kinh tế: số liệu mô phỏng

> Lập 23-12-2026 (CN-22), theo bảng giá ngày đó. Sửa giá hay luật thì chạy lại và cập nhật file này.

Máy tự chơi 4000 ván cho mỗi dòng số dưới đây, bằng luật thật trong `packages/rules`. Chạy lại: `pnpm mo-phong --van 4000 --nguoi 4`. Thử mức giá khác: `pnpm mo-phong --van 4000 --sua thuong-tang.xay=0.8`.

## 1. Kết luận
1. **Giao dịch quyết định ván có kết thúc hay không.** Bốn người không giao dịch thì 86% ván chưa xong sau 300 vòng. Có giao dịch thì còn 3%.
2. **Độ dài ván ổn khi có giao dịch.** Giữa là khoảng 30 vòng, với cả 2, 3 và 4 người.
3. **Thượng Tầng lỗ vốn nhất.** Khu đắt nhất nhưng thu thuê được ít nhất so với tiền bỏ ra, ở mọi cỡ ván.
4. **Đi trước có lợi, rõ nhất khi bốn người.** Người đi đầu thắng khoảng 28%, người đi cuối 21–22%; đều nhau thì là 25%.
5. **Bốn người thì người bị loại đầu tiên chờ khá lâu:** một nửa số ván phải chờ từ 28% độ dài ván trở lên.

## 2. Số liệu theo bảng giá hiện tại
| Chỉ số | 2 người | 3 người | 4 người |
| --- | --- | --- | --- |
| Số vòng tới khi xong: 10% / giữa / 90% | 18 / 30 / 46 | 20 / 30 / 52 | 20 / 32 / 64 |
| Chưa kết thúc sau 300 vòng | 0,0% | 0,4% | 3,2% |
| Vòng giữa của lần đầu có người đủ khu | 8 | 6 | 6 |
| Phần ván người bị loại đầu tiên phải chờ (giữa) | – | 18% | 28% |
| Thắng theo thứ tự đi (sai số 1,5) | 52 / 48 | 36 / 33 / 31 | 28 / 28 / 24 / 21 |
| CR lưu hành ở vòng 1 / 10 / 20 | 3000 / 1729 / 854 | 4500 / 2898 / 2201 | 6000 / 4440 / 4207 |

Ván bốn người còn kéo dài thì tiền phình ra: 6057 CR ở vòng 40, 13940 CR ở vòng 80. Lương mỗi vòng khi đó nhiều hơn tiền bị rút khỏi bàn, nên ván càng dài càng khó dứt.

Sức mạnh từng khu. "Thuê / bỏ ra" là tiền thuê phát sinh chia cho tiền mua và xây; "thắng" là tỷ lệ người đủ khu đó đầu tiên thắng ván (sai số khoảng 1,6).

| Khu | Thuê / bỏ ra: 2 / 3 / 4 người | Thắng: 2 / 3 / 4 người |
| --- | --- | --- |
| Chợ Tín Hiệu | 0,81 / 1,43 / 2,51 | 58% / 47% / 43% |
| Phố Bí Danh | 0,89 / 1,51 / 2,32 | 62% / 53% / 52% |
| Bến Cáp | 0,62 / 0,99 / 1,57 | 62% / 56% / 57% |
| Khu Chuyển Tiếp | 0,65 / 1,03 / 1,67 | 65% / 58% / 61% |
| Thượng Tầng | 0,37 / 0,59 / 1,05 | 49% / 47% / 54% |

## 3. Các mức chỉnh đã thử
| Thử | Kết quả |
| --- | --- |
| Phí xây Thượng Tầng 150 → 120 CR | Người đủ khu này thắng 55% / 51% / 58% (2 / 3 / 4 người). Ngang Bến Cáp, chưa vượt Khu Chuyển Tiếp. Độ dài ván gần như không đổi |
| Phí xây Thượng Tầng 150 → 100 CR | 60% / 56% / 61–62%: ngang hoặc hơn Khu Chuyển Tiếp |
| Thuê Thượng Tầng × 1,2 | 51% / – / 57%: có tác dụng khi bốn người, hầu như không khi hai người |
| Thuê Khu Chuyển Tiếp × 0,9 | 59% khi bốn người; ván dài thêm khoảng một vòng |
| Thuê mọi khu × 1,25 | Ván ngắn đi khoảng 5 vòng; chưa kết thúc còn 1,8% khi bốn người; lợi thế đi trước giữ nguyên |

## 4. Đề xuất
1. **Phí xây Thượng Tầng 150 → 120 CR.** Sửa đúng khu yếu, không làm khu nào quá mạnh, không đổi độ dài ván.
2. **Giữ nguyên tiền thuê.** Độ dài ván đang ổn. Nếu chơi thật thấy ván dài thì thử tăng thuê mọi khu 25%.
3. **Giúp người chơi giao dịch dễ hơn,** ví dụ gợi ý lô còn thiếu để đủ khu. Đây là điều ảnh hưởng tới độ dài ván nhiều nhất, và thiết kế gốc cũng ưu tiên việc này trước khi chỉnh tiền thuê.
4. **Lợi thế đi trước:** chưa thử cách sửa nào. Có thể cho người đi sau thêm ít CR đầu ván, cần mô phỏng trước khi quyết.

## 5. Giới hạn
- Người chơi máy đơn giản: ba mức liều, luôn đồng ý giao dịch theo một công thức giá. Người thật mặc cả, từ chối, liên minh, nên con số thật nằm đâu đó giữa "có giao dịch" và "không giao dịch".
- Dùng để so sánh mức giá này với mức giá kia, không để đoán đúng độ dài một ván thật. Khi có ván thật, đối chiếu với chỉ số kinh tế máy chủ đang lưu (CN-17).
- Thứ tự các bước trong lượt được viết lại theo `GameRoom` ở `apps/server/src/sim/game.ts`; chỉ công thức luật là dùng chung. Đổi thứ tự bước ở `GameRoom` thì phải sửa cả ở đó.
- Người chơi máy không đề nghị giao dịch khi đang nợ, không bán lô để lấy tiền mặt, không giao dịch Thẻ thông hành.
