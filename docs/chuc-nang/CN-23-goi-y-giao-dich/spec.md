# CN-23 · Gợi ý giao dịch: Spec

> Wiki: ../../wiki.md › CN-23 · Plan: plan.md · Chế độ: Demo
> Loại: Gọn (không đổi giao thức, state công khai, schema; code sửa ở rules, web và mô phỏng; rủi ro đều Thấp)

## 1. Mục tiêu và phạm vi
Xong chức năng này, tới lượt mình người chơi thấy ngay khu nào chỉ còn thiếu lô của đúng một người, và một đề nghị giao dịch hợp lý để đủ khu đó. Bấm "Điền sẵn" thì bảng giao dịch được điền, vẫn sửa được trước khi gửi.
- **Nguồn:** YC-50 (DY-06); Q-08, Q-14
- **Phụ thuộc:** CN-09 (giao dịch), CN-05 (đủ khu)
- **Không làm:**
  - Tự gửi đề nghị; khuyên người nhận nên đồng ý hay không.
  - Gợi ý giao dịch ba người, gợi ý phà, gợi ý Thẻ thông hành.
  - Gợi ý bán lô khi đang nợ.

## 3. Case nghiệm thu
| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính có 06, 08; Mực có 09, đất trống | `suggestTrades` cho Kính | Một gợi ý khu Phố Ăn Vặt: lấy 09, đưa 280 CR (120 cộng nửa giá cả khu 160) | YC-50 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Kính có 06, 08, 01; Mực có 09, 03; đất trống | Gợi ý cho Kính; cho Mực | Kính: lấy 09, đưa 01 và 60 CR. Mực: lấy 01 và 60 CR, đưa 09 | YC-50 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Lô thiếu nằm ở hai người; còn lô vô chủ; chưa có lô nào của khu; đã đủ khu | Gợi ý cho Kính | Không có gợi ý | YC-50 | Unit | Pass (23-12-2026) |
| AC-04 | Chính | Người giữ lô thiếu đang do bot đánh thay, hoặc đã phá sản | Gợi ý cho Kính | Không có gợi ý | YC-50, YC-48 | Unit | Pass (23-12-2026) |
| AC-05 | Trạng thái | Có gợi ý, tới lượt mình | Bấm "Điền sẵn", rồi "Gửi đề nghị"; người kia đồng ý | Người nhận, các ô tích và CR đúng như dòng gợi ý; giao dịch chạy như CN-09 | YC-50, YC-80 | Không (Demo) | Pass (23-12-2026) |
| AC-06 | Ngoại lệ | Gợi ý cần nhiều CR hơn số đang có | Bấm "Điền sẵn" | Vẫn điền; nút gửi tắt, chữ "Không đủ CR"; sửa số CR thì gửi được | YC-50, BR-03 | Không (Demo) | Pass (23-12-2026) |
| AC-07 | Trạng thái | Đang nợ | Mở bảng giao dịch | Không có gợi ý; giao dịch tự điền vẫn dùng được | YC-50 | Không (Demo) | Pass (23-12-2026) |
| AC-08 | Chính | Kính có 06, 08; Mực có 09 cấp 2 | `suggestTrades` cho Kính | Đưa 380 CR (280 cộng 100 tiền xây) | YC-50, YC-80 | Unit | Pass (24-12-2026) |

## 4. Quy tắc riêng
- **BR-CN23-01**: Gợi ý khi người chơi có ít nhất một lô của khu và mọi lô còn thiếu đều của cùng một người khác giao dịch được. (nguồn: YC-50)
- **BR-CN23-02**: Đổi lô mà cả hai cùng đủ khu thì chỉ bù chênh lệch giá mua. Không thì đưa giá mua của lô thiếu cộng nửa giá mua cả khu. Lô đang thế chấp vẫn tính theo giá mua, có ghi "(thế chấp)" để người chơi tự trừ. (quyết định của Claude, cùng công thức với mô phỏng CN-22)
- **BR-CN23-03**: Không gợi ý khi đang nợ. (quyết định của Claude)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN23-L1**: Ô có nhà thì cộng tiền đã xây vào giá gợi ý; phần thế chấp trong BR-CN23-02 hết hiệu lực. (nguồn: YC-80, quyết định của Claude)

## 5. Màn hình
Đầu mục "Giao dịch": mỗi khu một dòng (`trade-suggestion`) "Để đủ Phố bí danh: lấy Phòng Thư của Muc, đưa 280 CR" và nút "Điền sẵn" (`fill-trade`). Không có gợi ý thì không hiện gì.

## 9. Lịch sử thay đổi
- 23-12-2026: Tạo spec (DY-06). Không có quyết định thiết kế để mở. Nhánh này cũng giảm phí xây Thượng Tầng 150 → 120 (CN-05, CN-08).
- 23-12-2026: AC-01 → 04 bằng Unit; AC-05 qua hai trang Edge (điền sẵn, gửi, đồng ý). AC-06, AC-07 chưa thử riêng.
- 23-12-2026: Kiểm nốt case còn trống. AC-06, AC-07 trên trang thật với máy chủ thật.
- 24-12-2026 · DY-17, DY-19: thêm AC-08; sửa AC-01, AC-02. Thêm mục 4.1.
