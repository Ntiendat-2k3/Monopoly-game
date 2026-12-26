# CN-33 · v2 thành mặc định, chọn hình cũ hay mới: Spec

> Wiki: ../../wiki.md › CN-33 · Plan: plan.md · Chế độ: Demo
> Loại: Gọn (không đổi giao thức, state, schema; lựa chọn chỉ nhớ trên máy người chơi)

## 1. Mục tiêu và phạm vi
Ai mở game cũng thấy hình mới. Máy yếu hay ai thích bản cũ thì đổi về hình cũ trong Tuỳ chọn, ngay giữa ván.
- **Nguồn:** YC-122, YC-123, YC-124, YC-156; BR-10, BR-12
- **Phụ thuộc:** CN-25 (Tuỳ chọn, màu nút), CN-30, CN-31, CN-32
- **Không làm:** nhân vật và quân cờ kiểu mới; đổi bố cục giao diện; xoá hình cũ.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-33/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Máy chưa chọn gì; máy đã chọn; trình duyệt chặn lưu | Mở link thường, `?v2=0`, `?v2` | Chưa chọn thì hình mới; `?v2=0` là hình cũ và nhớ; `?v2` là hình mới và nhớ; chặn lưu thì theo link đang mở | YC-122 | Unit | Pass (25-12-2026) |
| AC-02 | Chính | Kính trên máy mới, đang trong ván với Mực | Mở Tuỳ chọn, bấm "Hình ảnh", rồi tải lại trang | Đang là hình mới; bấm thì sang hình cũ, ván vẫn chạy; tải lại vẫn hình cũ | YC-122 | E2E | Pass (25-12-2026) |
| AC-03 | Trạng thái | Đang ở hình cũ | Đổi sang hình mới giữa ván | Bàn hiện chữ đang tải rồi ra hình mới, đúng nhà, chủ đất và chỗ quân đứng | YC-122 | Không (Demo) | |
| AC-04 | Trạng thái | Đã chọn đồ họa vừa hay thấp ở hình mới | Đổi sang hình cũ | Vẫn là mức đồ họa đã chọn | YC-156 | Không (Demo) | |
| AC-05 | Trạng thái | Đang ở hình mới, dọc 390 × 844 và ngang 1440 × 900 | Nhìn nút, thẻ, màn đầu | Nút tối ngả màu biển sâu, chữ đọc rõ, bố cục giữ nguyên; hình cũ giữ màu cũ | YC-124 | Không (Demo) | |
| AC-06 | Chính | Hình mới, bàn đủ nhà ở cả 22 ô đất, mức hình thấp nhất | Vẽ một khung; rồi để yên | Dưới 130 lệnh vẽ khi không có bóng (hình cũ dưới 60, CN-17/AC-17); để yên thì không vẽ khung nào | YC-123 | E2E | Pass (25-12-2026) |
| AC-07 | Chính | Máy chưa chọn gì; rồi mở Tuỳ chọn | Bấm "Đồ họa" lần lượt; tải lại trang | Bắt đầu ở Cao; bấm thì sang Vừa, Thấp, rồi lại Cao, đổi ngay giữa ván; tải lại vẫn mức đã chọn | YC-156 | Unit | Pass (26-12-2026) |
| AC-08 | Trạng thái | Đồ họa cao hoặc vừa, máy vẽ dưới 30 khung mỗi giây (CN-17/AC-18) | Đang chơi | Hiện một lần "Máy vẽ hơi chậm. Vào Tuỳ chọn, hạ Đồ họa xuống cho mượt."; hiện ra một lần là thôi hẳn trên máy đó, kể cả khi mở bảng khác mà chưa bấm Đã hiểu, hay đang mở thêm tab khác; game không tự hạ | YC-156 | Unit | Pass (26-12-2026) |
| AC-09 | Trạng thái | Đồ họa thấp | Nhìn bàn | Đủ mọi vật như mức cao: rồng, cây, cỏ hoa, nhà, thuyền, xe; chỉ kém nét, không có bóng đổ, cảnh nền đứng yên trừ lúc rồng có việc | YC-155, YC-156 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN33-01**: Lựa chọn là của từng máy, không gửi lên máy chủ; trong một phòng mỗi người một hình cũng chơi được. (nguồn: YC-121, YC-122)

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-122 | Ai đang chơi hình cũ từ trước thì sao | Cũng sang hình mới, vì trước đây chưa có chỗ chọn (quyết định của Claude) |
| YC-124 | Chỉnh màu tới đâu | Chỉ các nút, dải tối và nền chờ; màu vàng, kem, chữ giữ nguyên (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `settings.ts`: `chosenLook(search, store)` (thuần, test được), `currentLook()`, `useLook()`. Khoá `chaytui.v2`: `0` là hình cũ, còn lại là hình mới. Ghi `data-look` lên thẻ gốc cho CSS đổi màu.
- `load.ts`: `loadScene(look)`; mỗi bộ tải một lần, hình mới lỗi thì dùng hình cũ (CN-29/AC-05).
- `Game.tsx`: nút "Hình ảnh" trong Tuỳ chọn; `BoardFrame` có `key={look}` nên đổi hình là dựng khung vẽ mới.
- `board/Frame.tsx`: mức hình nhớ riêng từng bộ (đã thay ở DY-47: một lựa chọn chung `chaytui.dohoa`, `useGraphics` ở `settings.ts`).
- E2E chạy bằng hình cũ cho nhanh vì trình duyệt thử vẽ bằng CPU; `E2E_LOOK=v2` chạy cả bộ bằng hình mới.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Module: cài đặt (`settings.ts`), nạp gói (`load.ts`, `BoardFrame.tsx`), màn chơi (`Game.tsx`), bàn 3D (`board/Frame.tsx`), giao diện (`index.css`). Đo bằng Grep.

| Thay đổi | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- |
| Mọi người chuyển sang hình nặng hơn | Cao | Máy vẽ không kịp thì nhắc hạ đồ họa trong Tuỳ chọn; có nút về hình cũ; tải lỗi thì dùng hình cũ |
| Đổi hình giữa ván dựng lại khung vẽ | Vừa | E2E AC-02; thử đổi qua lại nhiều lần |

## 9. Lịch sử thay đổi
- 26-12-2026: sửa AC-08 (lời nhắc máy chậm từng hiện lại khi mở bảng khác trước khi bấm, hoặc khi tab khác ghi đè danh sách mẹo đã xem).
- 26-12-2026 · DY-47: thêm AC-07, AC-08, AC-09, sửa AC-04 (người chơi tự chọn đồ họa, mặc định cao nhất).
- 25-12-2026: Tạo spec (DY-32), làm xong. Đo trên Intel HD 530, 22 ô có nhà, 390 × 844: hình mới 43 khung mỗi giây (mức 1), 115 lệnh vẽ khi không có bóng. Chưa đo trên Redmi Note 13.
