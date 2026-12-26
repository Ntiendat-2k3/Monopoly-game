# CN-29 · v2: biển, bãi cát và ánh sáng thật: Spec

> Wiki: ../../wiki.md › CN-29 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (thêm cảnh thứ hai cạnh cảnh đang chạy, đổi cách nạp phần 3D)

## 1. Mục tiêu và phạm vi
Mở link có `?v2` thì bàn nằm trên hòn đảo có cát, cỏ, biển sóng thật dưới nắng thật, chơi được đủ ván. Mở link thường thì vẫn là v1, không tải thêm gì.
- **Nguồn:** YC-117, YC-118, YC-121, YC-123; BR-10, BR-12, BR-13, BR-14
- **Phụ thuộc:** CN-17 (mức hình, nhịp nền, dựng lại khi mất WebGL), CN-26 (bàn 40 ô, đường bờ đảo)
- **Không làm:** nhà phố, cây, thuyền, hải đăng (CN-30); nhà và mô hình ở ô (CN-31); rồng (CN-32); nút chọn hình trong Tuỳ chọn, chỉnh màu giao diện (CN-33); hoàng hôn và đêm (bản mẫu có, game giữ ban ngày).

## 2. Luồng chính
1. Kính mở `/?v2`, vào phòng: bàn mới hiện sau khi tải xong chất liệu.
2. Máy đó nhớ lựa chọn: lần sau mở link thường vẫn là v2. Mở `/?v2=0` thì về v1.
3. Mực mở link mời của Kính: thấy v1. Hai người chơi chung một ván.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-29/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Máy đã chọn hình cũ (CN-33) | Mở link thường, vào phòng, bàn hiện | Khung bàn ghi `data-look="v1"`; không có yêu cầu mạng nào tới gói cảnh mới hay gói chất liệu | YC-121 | E2E | Pass (25-12-2026) |
| AC-02 | Chính | Kính mở `?v2`, Mực đã chọn hình cũ, mở link mời thường | Hai người vào ván, Kính chạm ô 39 | Máy Kính `data-look="v2"`, máy Mực `v1`; bảng thông tin ô 39 mở ở máy Kính; ván chạy bình thường | YC-121, YC-117 | E2E | Pass (25-12-2026) |
| AC-03 | Chính | Đã mở `?v2=0` một lần | Mở lại link thường; rồi mở `?v2` | Lần đầu vẫn là v1; sau `?v2` là v2, và nhớ như vậy | YC-121 | Unit | Pass (25-12-2026) |
| AC-04 | Chính | Mọi điểm trên đường bờ, quanh cả đảo | So đường bờ dùng cho lưới với hàm bờ của v1 | Đảo lớn trùng đường bờ v1, trừ mỏm cát phía sau (AC-12); ba đảo nhỏ có bờ riêng; mặt đất cao hơn mặt nước ở trong bờ, thấp hơn ở ngoài bờ | YC-117, YC-118 | Unit | Pass (25-12-2026) |
| AC-05 | Ngoại lệ | Gói chất liệu hay gói cảnh mới tải lỗi | Vào phòng với `?v2` | Bàn hiện bằng v1, không báo lỗi, ván chơi được | BR-12 | Không (Demo) | |
| AC-06 | Trạng thái | Cùng góc nhìn với góc "Trong ván" của bản mẫu, ngang 1440 × 900 và dọc 390 × 844 | Đặt hai ảnh cạnh nhau | Cát, bãi ướt, bọt sóng, màu nước nông tới sâu, cỏ, đường, hồ, nắng và bóng giống bản mẫu | YC-117 | Không (Demo) | |
| AC-07 | Trạng thái | Không ai làm gì, mức hình 1 hoặc 2 | Nhìn biển | Sóng, bọt chạy liên tục đúng nhịp nền 30 khung mỗi giây; bật giảm chuyển động hoặc mức 0 thì đứng yên, không vẽ khung nào | YC-118, BR-10 | Không (Demo) | |
| AC-08 | Trạng thái | Đang trong ván v2 | Tung, đi, mua, xây, mở hội chợ, phóng vào ô | Quân, cốc xóc, dấu chủ, huy hiệu, viền chọn đều thấy rõ trên nền mới, không chìm vào đất, không ngả màu | YC-117 | Không (Demo) | |
| AC-09 | Trạng thái | Đang trong ván | Người chơi hạ đồ họa | Mức 1 bớt điểm ảnh, mức 0 bỏ bóng và dùng biển bản nhẹ; không biên dịch lại giữa lúc đang vẽ | YC-123 | Không (Demo) | |
| AC-10 | Trạng thái | Redmi Note 13, `?v2&do=1` | Đo 10 giây trong ván | Từ 30 khung mỗi giây | YC-123 | Không (Demo) | |
| AC-11 | Trạng thái | Trình duyệt lấy mất ngữ cảnh WebGL rồi trả lại | Đang ở v2 | Bàn vẽ lại đúng, còn nguyên chất liệu và phản chiếu | BR-12 | Không (Demo) | |
| AC-12 | Chính | Phía sau đảo | Đo bờ | Mỏm cát liền với đảo, nhô ra quá bờ cũ, đủ chỗ cho rồng gác đầu và một tay | YC-157 | Unit | Pass (26-12-2026) |

## 4. Quy tắc riêng
- **BR-CN29-01**: v2 chỉ đổi phần nhìn. Toạ độ ô, đường quân đi, cốc xóc, luật, máy chủ, giao thức dùng chung với v1. (nguồn: YC-121)
- **BR-CN29-02**: Chất liệu và bầu trời lấy từ Poly Haven, giấy phép CC0; ghi tên từng bộ ở `art/source/v2/README.md`. (nguồn: BR-14)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Chỗ bàn 3D | Người mở `?v2` | Cảnh mới | Như v1 | AC-02, 06, 08 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-121 | Đăng nhập Google hay thư quay về làm mất `?v2` | Nhớ trên máy khi thấy `?v2`; `?v2=0` để tắt (quyết định của Claude) |
| YC-121 | Link mời có kèm `?v2` không | Không: chỉ người mở link có `?v2` mới thấy (quyết định của Claude) |
| YC-117 | Buổi nào trong ngày | Ban ngày, là góc mặc định của bản mẫu (quyết định của Claude) |
| YC-117 | Lúc CN-30 chưa xong thì giữa đảo có gì | Công viên trống: cỏ, lối đi, hồ. Vẫn ẩn nên không ai ngoài người thử thấy (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở: hướng hình đã duyệt ở bản mẫu "Đảo thật và rồng".
### 7.1 Gói, tầng, chiều phụ thuộc
- `apps/web/src/board/Frame.tsx` (tách từ `Scene.tsx`): khung vẽ chung, gồm mức hình, biên dịch ngầm, mất ngữ cảnh, camera, quân, cốc, chủ ô. Nhận phần nhìn qua `look`.
- `apps/web/src/board/Scene.tsx`: v1, đưa `Stage`, `Island`, `Town`, mặt ô cũ vào `Frame`.
- `apps/web/src/board-v2/`: v2. Import từ `board/`, không có chiều ngược lại.
- `apps/web/src/load.ts`: chọn gói theo `newLook()`; v2 lỗi thì nạp v1.
### 7.2 Lệnh và sự kiện (`packages/protocol`)
Không đổi.
### 7.3 Luật (`packages/rules`)
Không đổi.
### 7.4 State và lưu trữ
`localStorage['chaytui.v2']` là `1` khi đang dùng v2.
### 7.5 Quyền và chống trùng
Không đổi.
### 7.6 Giao diện và 3D
- `shore.ts`: khoảng cách tới bờ, cao độ đất, sóng; mỗi thứ một bản TypeScript và một bản GLSL sinh từ cùng bảng số.
- `Ground.tsx`: một lưới đất (cát, cỏ, lối sỏi, đường nhựa, vỉa hè trộn trong một vật liệu), một lưới đáy biển vẽ trước và không ghi độ sâu.
- `Water.tsx`: biển và hồ. Sóng Gerstner bốn lớp, phản chiếu ảnh trời, bọt ở bờ.
- `Stage.tsx`: nắng, phản chiếu từ ảnh trời.
- `pack.ts`: đọc gói `.bin` gồm nhiều ảnh WebP.
- `[data-look]` trên khung bàn.
### 7.7 Thư viện mới
Không có.
### 7.8 Chỗ dễ sai
- Đáy biển vẽ chung lưới với đảo thì sườn đảo tự che ở góc nhìn xiên: phải là lưới riêng gần phẳng.
- v2 dùng ACES, v1 không: vật liệu tự sáng của quân, viền chọn phải tắt `toneMapped`.
- Ảnh trên GPU mất theo ngữ cảnh: three tự nạp lại ảnh thường, còn ảnh phản chiếu phải dựng lại.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/web/src/load.ts (loadScene), BoardFrame.tsx, settings.ts, board/Scene.tsx (tách Frame), board/Island.tsx (tách nhịp nền), board-v2/ (mới)
- Vùng ảnh hưởng: 6 file có sẵn, 1 module (web/board) và phần nạp gói
- CN bị ảnh hưởng: CN-17, CN-26
- Vùng dùng chung: phần nạp gói, đường bờ đảo
- Contract: không đổi
- Test sẽ chạy: island.test.ts, layout.test.ts, pace.test.ts, e2e performance, motion, two-players, land
- Đo bằng: graphify, đọc code
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Tách khung vẽ chung khỏi `Scene.tsx` | `apps/web/src/board/Scene.tsx:169` | Vừa | Chỉ chuyển chỗ, không đổi hành vi v1; chạy lại toàn bộ E2E |
| Chọn gói 3D | `apps/web/src/load.ts:23` | Vừa | AC-01, AC-05 |
| Biển vẽ nặng hơn v1 | cả khung hình | Cao trên điện thoại | Mức hình có sẵn, bản nhẹ ở mức 0, đo ở Redmi Note 13 trước khi làm mặc định |

## 9. Lịch sử thay đổi
- 26-12-2026 · DY-48: sửa AC-04, thêm AC-12 (mỏm cát cho rồng ngủ).
- 26-12-2026 · DY-47: sửa AC-09 (người chơi tự hạ đồ họa).
- 25-12-2026: Tạo spec (DY-32).
- 25-12-2026: Làm xong. `?v2` đọc ngay lúc mở trang, vì vào phòng là địa chỉ đổi. Đã xem trên máy tính: AC-05, 06, 07, 08, 11. Chưa đo trên Redmi Note 13 (AC-10).
- 25-12-2026: CN-33 cho v2 thành mặc định; sửa AC-01, AC-02, AC-03 theo mặc định mới.
