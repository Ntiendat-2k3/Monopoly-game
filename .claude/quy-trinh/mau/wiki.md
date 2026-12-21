# Wiki: <Tên dự án>

> Chế độ: Thật
> Nguồn: <tài liệu yêu cầu, ngày> · Cập nhật: <DD-MM-YYYY>

<!--
Dòng "Chế độ" áp cho cả dự án: `Thật` hoặc `Demo`. Thiếu dòng này thì các skill coi là Thật.
Demo: làm nhanh, chỉ test luồng chính. Đổi sang Thật theo /qt-spec mục 6.
Wiki giữ phần yêu cầu dùng chung cho nhiều chức năng. Chi tiết từng chức năng nằm ở docs/chuc-nang/CN-xx-<slug>/spec.md.
Cách chạy, cấu trúc code, giao thức, quy ước kỹ thuật KHÔNG nằm ở đây: chúng ở docs/code.md.
-->

## 1. Tổng quan
<2–4 câu: làm gì, cho ai, để giải quyết điều gì.>

**Làm:** …

**Không làm:** … (lý do)

## 2. Vai trò
| Hành động | <Vai trò 1> | <Vai trò 2> | … |
| --- | --- | --- | --- |
| … | ✓ | ✓ | |

## 3. Yêu cầu
Không xóa, không đánh số lại YC. Chủ dự án đổi ý thì giữ dòng cũ, đổi cột Trạng thái, và thêm YC mới nếu cần (xem mục 10).
- **Nguồn**: `<tài liệu hoặc kênh> · <DD-MM-YYYY>`; YC đến từ một lần đổi yêu cầu thì `DY-xx · <kênh> · <DD-MM-YYYY>`.
- **Trạng thái**: `Hiệu lực` / `Thay bởi YC-<mới> (DY-xx)` / `Bỏ (DY-xx)`. YC đã thay hoặc đã bỏ không còn trong cột YC nguồn của mục 4.

| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| YC-01 | "…" | … | Chức năng / Phi chức năng / Ràng buộc / Mong muốn ngầm | Rõ / Mơ hồ / Thiếu | <tài liệu> · <DD-MM-YYYY> | Hiệu lực |

## 4. Chức năng
Mỗi chức năng là một phần trọn vẹn người chơi nhìn thấy và kiểm được, gồm đủ các tầng (luật, máy chủ, giao diện), cỡ 2–8 ngày công. Cột Spec do `/qt-spec` điền. Tình trạng CN lấy từ repo (quy tắc chung mục 8), không ghi ở đây.

| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec |
| --- | --- | --- | --- | --- | --- |
| CN-01 | Nền móng | YC-… | — | 1 | |

## 5. Quy tắc chung
Chỉ ghi quy tắc dùng cho nhiều chức năng. Quy tắc riêng của một chức năng nằm trong spec của chức năng đó.
- **BR-01**: … (nguồn: YC-… / [Suy luận] / [Giả định])

## 6. Dữ liệu chính và phi chức năng
| Thực thể | Trường quan trọng | Ghi chú (nguồn, thời gian lưu, ai được xem) |
| --- | --- | --- |

Hiệu năng, thiết bị, bảo mật, nhật ký, ngôn ngữ: …

## 7. Câu hỏi cho chủ dự án
| Mã | Câu hỏi | Vì sao cần | Chặn CN | Trả lời |
| --- | --- | --- | --- | --- |
| Q-01 | … (A / B / C, đề xuất: …) | … | CN-… / — | |

## 8. Lộ trình theo đợt
| Đợt | Chức năng | Ghi chú |
| --- | --- | --- |
| 1. Nền móng | CN-01 | |
| Chờ xác nhận | CN-… | Bị chặn bởi Q-… |

## 9. Lịch sử thay đổi
- <DD-MM-YYYY>: Bản đầu.

## 10. Thay đổi yêu cầu
Mỗi lần chủ dự án đổi yêu cầu là một dòng ở đây, mã `DY-xx`. Mã đó dùng ở mọi chỗ: cột Nguồn, Trạng thái của YC, "Kiểm bằng" và mục 9 của spec, dòng `Theo:` trong commit.

| Mã | Ngày | Lời khách (trích) | YC | CN · tình trạng | AC bị ảnh hưởng | Việc tiếp |
| --- | --- | --- | --- | --- | --- | --- |
