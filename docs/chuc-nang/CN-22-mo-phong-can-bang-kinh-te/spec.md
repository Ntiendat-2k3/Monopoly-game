# CN-22 · Mô phỏng cân bằng kinh tế: Spec

> Wiki: ../../wiki.md › CN-22 · Plan: plan.md · Chế độ: Demo
> Loại: Gọn (không đổi giao thức, state công khai, schema; không sửa luật; code mới chỉ gọi trong CN; một module; rủi ro đều Thấp)

## 1. Mục tiêu và phạm vi
Xong chức năng này, chủ dự án có số liệu để quyết định giá và tiền thuê: máy tự chơi hàng nghìn ván bằng luật của game, rồi báo ván dài bao lâu, ai có lợi thế, khu nào mạnh hay yếu. Thử được một mức giá mới trước khi sửa luật thật.
- **Nguồn:** YC-49 (DY-05), YC-35
- **Phụ thuộc:** CN-02 → CN-09 (luật), CN-13 (cách trả nợ)
- **Không làm:**
  - Sửa giá, tiền thuê, phí xây trong game: chủ dự án quyết sau khi đọc báo cáo.
  - Dùng người chơi máy này làm đối thủ trong game.
  - Màn hình trong game; công cụ chạy bằng dòng lệnh.

## 3. Case nghiệm thu
| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Cùng hạt giống `7`, 4 người | Chạy hai lần; chạy với hạt `8` | Hai lần đầu cho kết quả giống hệt; hạt `8` cho kết quả khác | YC-49 | Unit | Pass (23-12-2026) |
| AC-02 | Chính | 100 ván mỗi cỡ 2, 3, 4 người | Chạy tới hết ván | Sau mỗi lượt: tổng CR bằng tiền đầu ván cộng ngân hàng chi trừ ngân hàng thu; không ai âm CR; nhà, khách sạn trên bàn cộng kho luôn là 32 và 12 | YC-49, BR-03 | Unit | Pass (23-12-2026) |
| AC-03 | Chính | Ván chạy tới khi còn một người, hoặc tới số vòng tối đa (mặc định 300) | Ván dừng | Còn một người: có người thắng. Tới số vòng tối đa: ghi là chưa kết thúc, không tính thắng cho ai | YC-49 | Unit | Pass (23-12-2026) |
| AC-04 | Chính | Thử `thuong-tang.thue=2` | Chạy xong, hoặc lỗi giữa chừng | Trong lúc chạy, thuê ô 23 có 1 nhà là 220; khu khác giữ nguyên; xong thì bảng giá về như cũ (110) | YC-49 | Unit | Pass (23-12-2026) |
| AC-05 | Trạng thái | 4 người, 2000 ván | Chạy lệnh | Xong trong một phút, in: số vòng, tỷ lệ chưa kết thúc, thắng theo thứ tự đi và theo kiểu chơi, sức mạnh từng khu, tiền lưu hành, phần ván phải chờ sau khi có người đầu tiên bị loại | YC-49, YC-35 | Không (Demo) | Pass (23-12-2026) |
| AC-06 | Ngoại lệ | Tham số sai (`--nguoi 5`, khu không có) | Chạy lệnh | Báo tham số nào sai và cách dùng, không chạy | YC-49 | Không (Demo) | Pass (23-12-2026) |
| AC-07 | Trạng thái | Đã có số liệu | Đọc `docs/can-bang-kinh-te.md` | Có số liệu hiện tại, nhận xét, các mức chỉnh đã thử và đề xuất, giới hạn của mô phỏng | YC-49 | Không (Demo) | Pass (23-12-2026) |
| AC-08 | Chính | 4 người, hạt `7` | Thử tiền đầu ván 1500, 1520, 1540, 1560 theo thứ tự đi; rồi thử đúng mức của luật (1500, 1560, 1620, 1680) | Vòng 1 lưu hành 6120 CR; mức của luật cho ván giống hệt khi không thử | YC-49 | Unit | Pass (23-12-2026) |
| AC-09 | Chính | 4 người, hạt `7` | Thử lương lần đầu của người đi đầu là 100 | Lần đầu người đó tới hoặc qua ô 00 nhận 100 thay vì 200, người khác không đổi; để 200 cho cả bốn thì ván giống hệt khi không thử | YC-49 | Unit | Pass (23-12-2026) |
| AC-10 | Ngoại lệ | 4 người, tham số `--tien-dau 1500,1520` hoặc `--luong-dau a,b,c,d` | Chạy lệnh | Báo tham số nào sai, cần mấy số; không chạy | YC-49 | Không (Demo) | Pass (23-12-2026) |
| AC-11 | Chính | 4 người, hạt `7` | Thử lương 100 từ vòng 4 | Trước vòng 4 ván giống hệt; lần lương đầu tiên từ vòng 4 là 100 thay vì 200, người khác không đổi | YC-49 | Unit | Pass (23-12-2026) |
| AC-12 | Chính | 4 người, hạt `7` | Thử tiền thuê gấp đôi từ vòng 4 | Trước vòng 4 ván giống hệt; khoản thuê đầu tiên từ vòng 4 gấp đôi: người đứng trả thêm đúng bằng số chủ nhận thêm, ngân hàng không đổi | YC-49 | Unit | Pass (23-12-2026) |
| AC-13 | Ngoại lệ | Tham số `--luong-tu 20` hoặc `--thue-tu x=2` | Chạy lệnh | Báo tham số nào sai và dạng đúng; không chạy | YC-49 | Không (Demo) | Pass (23-12-2026) |

## 4. Quy tắc riêng
- **BR-CN22-01**: Mô phỏng gọi các hàm luật của `packages/rules`, không chép lại công thức. ([Suy luận]: chép lại thì sửa luật xong số liệu sai)
- **BR-CN22-02**: Ba kiểu chơi: cẩn thận giữ lại 400 CR, vừa phải 200 CR, liều 50 CR. Mỗi ghế nhận một kiểu ngẫu nhiên mỗi ván. ([Giả định])

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| AC-03 | Ván không kết thúc | Dừng ở 300 vòng (quyết định của Claude) |
| BR-CN22-02 | Máy chơi có giống người không | Không hẳn; dùng để so sánh các mức giá với nhau (quyết định của Claude) |
| Giao dịch | Người chơi máy có giao dịch không | Có: đổi lô hay mua lại để đủ khu, có chế độ tắt để so sánh (quyết định của Claude) |

## 9. Lịch sử thay đổi
- 23-12-2026: Tạo spec (DY-05). Không có quyết định thiết kế để mở. Spec, plan và code đi chung một nhánh.
- 23-12-2026: Pass AC-01 → 07. 2000 ván bốn người chạy khoảng 7 giây.
- 23-12-2026: Cách định giá giao dịch chuyển sang `suggestTrades` của CN-23, game và mô phỏng dùng chung; kết quả mô phỏng không đổi.
- 23-12-2026: Thêm AC-08 → 10: thử tiền đầu ván và lương lần đầu theo thứ tự đi (đề xuất 4 của báo cáo). Pass cả ba. Không sửa luật.
- 23-12-2026 · DY-07: sửa AC-08 (mức của luật giờ là 1500 / 1560 / 1620 / 1680).
- 23-12-2026: Thêm AC-11 → 13: thử lương và tiền thuê đổi từ một vòng (rút ngắn ván dài). Pass cả ba. Không sửa luật.
