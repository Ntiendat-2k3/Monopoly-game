# CN-xx · <Tên chức năng>: Spec

> Wiki: ../../wiki.md › CN-xx · Plan: plan.md · Chế độ: Thật / Demo
> Loại: Đầy đủ / Gọn (<bằng chứng: không đổi giao thức, state công khai, schema; thứ bị sửa chỉ gọi trong CN; một module; không chạm vùng dùng chung; rủi ro mục 8 đều Thấp>)

<!--
Nội dung đã có trong wiki (YC, BR chung, vai trò): ghi MÃ, không chép lại.
Mỗi mục chỉ chứa đúng thứ ghi dưới tiêu đề của nó.
Loại Gọn: bỏ được mục 2, 5, 7.3–7.7 và 8, nhưng bắt buộc giữ bảng AC ở mục 3.
-->

## 1. Mục tiêu và phạm vi
Xong chức năng này thì người chơi làm được gì (1–3 câu).
- **Nguồn:** YC-…, BR-…
- **Phụ thuộc:** CN-… (thứ dùng lại)
- **Không làm:** … (để CN-… / ngoài phạm vi)

## 2. Luồng chính
Các bước người chơi và máy chủ đi qua. Dùng mermaid nếu luồng hoặc trạng thái phức tạp.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-xx/AC-yy`. Phải có case cho: luồng chính, từng ngoại lệ, từng người không được phép (không tới lượt, không có ghế), và trạng thái mất kết nối / đang chờ / lỗi. Then ghi dữ liệu cụ thể (số CR, mã ô, `reason` của `commandResult`, chữ hiển thị), vì test lấy giá trị mong đợi từ đây.

"Kiểm bằng" là một trong: `Unit` (Vitest, hàm luật thuần hay máy chủ) / `E2E` (Playwright, hai trình duyệt) / `Tay` / `Không (<lý do>)` / `Chờ (<giá trị dự kiến>)` / `Không (bỏ, DY-xx)`. Chọn theo bảng "Test theo rủi ro" ngay dưới. "Kết quả" điền khi kiểm: `Pass (<DD-MM-YYYY>)` / `Fail`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | … | … | … | YC-… / BR-… | Unit | |
| AC-02 | Ngoại lệ | … | … | … | | Unit | |
| AC-03 | Quyền | … | … | … | Wiki mục Vai trò | Unit | |
| AC-04 | Trạng thái | … | … | … | | E2E | |

**Kiểm tay** (chỉ AC có "Kiểm bằng" là `Tay`):
- AC-xx: số người, dữ liệu …; các bước 1. … 2. …; bằng chứng khi chạy: …

<!--
Test theo rủi ro: chọn "Kiểm bằng" cho TỪNG AC.

| Nhóm | Gồm | Chế độ Thật | Chế độ Demo |
| --- | --- | --- | --- |
| Rủi ro cao | Tiền CR, kho nhà, lượt, quyền gửi lệnh, lệnh trùng, đấu giá kín, nợ và phá sản, khôi phục ván; quy tắc wiki hay CLAUDE.md đánh dấu dễ sai | `Unit` bắt buộc (luật trong packages/rules) | `Không (Demo)` |
| Luồng chính (AC loại `Chính`) | Mỗi AC một test đi trọn luồng | `Unit` (luật) hoặc `E2E` (qua mạng, hai người) | `Unit` (ưu tiên) hoặc `E2E` |
| Còn lại | Câu chữ, bố cục, hình 3D, hiệu ứng, trạng thái tải | `E2E` hoặc `Tay` | `Không (Demo)` |

- Chế độ lấy ở dòng `> Chế độ:` đầu docs/wiki.md. Demo: CHỈ AC loại `Chính` được kiểm tự động, mọi AC khác ghi `Không (Demo)`, kể cả AC rủi ro cao.
- Quyền gửi lệnh (chế độ Thật): một test có tham số (người gửi × lệnh → `reason`), gồm người không tới lượt, người không có ghế, `stateVersion` cũ, và một ca đúng người thì qua.
- Ngoại lệ kiểm payload: gộp vào một test có tham số, mỗi dòng một AC.
- Hình 3D, độ dễ đọc ở 64 px, FPS: `Tay`, ghi rõ thiết bị và cách đo.
- AC thêm hoặc sửa trên CN đã merge: ghi `Chờ (<giá trị dự kiến>)`.
- Đổi yêu cầu (mục 10 của wiki). Không xóa, không đánh số lại AC.
  - AC sửa: giữ mã, sửa Given/When/Then và Nguồn, xóa ô Kết quả.
  - AC bỏ: giữ dòng, "Kiểm bằng" là `Không (bỏ, DY-xx)`. CN đã merge thì ghi `Chờ (bỏ)`, lần làm tiếp gỡ test rồi đổi thành `Không (bỏ, DY-xx)`.
  - Nguồn của AC còn hiệu lực chỉ ghi YC đang hiệu lực.
-->

## 4. Quy tắc riêng
- **BR-CNxx-01**: … (nguồn: YC-… / [Suy luận] / [Giả định])

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |

Chốt do Claude tự quyết thì ghi `(quyết định của Claude)` ở cuối ô, để người dùng soát khi duyệt.

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. CN còn quyết định thiết kế để mở thì chốt với người dùng (qua `superpowers:brainstorming` trong `/qt-spec`) và ghi kết quả vào mục này.
### 7.1 Gói, tầng, chiều phụ thuộc
### 7.2 Lệnh và sự kiện (`packages/protocol`)
| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
### 7.3 Luật (`packages/rules`)
Hàm thuần: chữ ký, trạng thái vào, trạng thái ra, sự kiện phát ra. Ngẫu nhiên truyền vào từ máy chủ.
### 7.4 State và lưu trữ
Trường mới của state công khai, phần chỉ máy chủ giữ, bảng PostgreSQL, cách hoàn tác.
### 7.5 Quyền và chống trùng
Ai được gửi lệnh nào ở bước nào, cách kiểm `commandId`, `stateVersion`.
### 7.6 Giao diện và 3D
Thành phần React, phần HTML, phần trong Canvas, GLB dùng tới, `data-testid` mới.
### 7.7 Thư viện mới
Tên, phiên bản ghim, vì sao.
### 7.8 Chỗ dễ sai
Đồng thời, nối lại giữa chừng, thứ tự sự kiện, hiệu năng.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại (file:dòng).

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |

## 9. Lịch sử thay đổi
- <DD-MM-YYYY>: Tạo spec.
<!-- Đổi yêu cầu: - <DD-MM-YYYY> · DY-xx: thêm AC-05, sửa AC-02, bỏ AC-03 -->
