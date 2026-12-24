# CN-18 · Mô hình phà, ô sự kiện, ô đặc biệt và bến cảng: Spec

> Wiki: ../../wiki.md › CN-18 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (chạm `Board.tsx` mà CN-15, CN-16 dùng, thêm 7 mô hình)

## 1. Mục tiêu và phạm vi
Xong chức năng này, chín ô không phải lô đất đều có mô hình riêng để nhận ra từ xa, và giữa bàn là một bến cảng thay cho khoảng trống.
- **Nguồn:** YC-36, YC-33; BR-10, BR-12, BR-14
- **Phụ thuộc:** CN-16 (đế, vật liệu, cách dựng); dùng lại CN-15 (chọn ô)
- **Không làm:**
  - Phà chạy, sóng, tàu di chuyển: cảnh đứng yên để giữ cách vẽ theo yêu cầu.
  - Xúc xắc, quân đi từng ô, âm thanh: CN-19.
  - Nén GLB, gộp thêm lệnh vẽ, đo FPS trên thiết bị thật: CN-17.
  - Thay đổi luật của các ô.

## 2. Luồng chính
1. Vào ván: chín ô đặc biệt hiện mô hình của mình; bến cảng hiện sau cùng.
2. Chạm vào phà ở ô 06: thông tin ô Phà Đông mở ra, như khi chạm vào mặt ô.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-18/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Mười GLB: `ben-xe`, `dien`, `nuoc`, `the`, `phat-nguoi`, `mua-cuoi`, `lanh-luong`, `dao-mat-song`, `hoi-cho`, `bi-tom` | Đọc từng file | Mỗi file một mesh, đúng ba vật liệu Palette, Signal, Pulse, đáy ở 0, gốc giữa đế, tối đa 5.000 tam giác | YC-82 | Không (bỏ, DY-20) | |
| AC-02 | Chính | Bàn 40 ô | Xếp mô hình ô | Đúng 18 mô hình: bến xe ở 05, 15, 25, 35; điện ở 12, nước ở 28; thẻ ở 02, 07, 17, 22, 33, 36; Phạt Nguội 04, Mùa Cưới 38; bốn góc 00, 10, 20, 30 | YC-82, Q-19 | Không (bỏ, DY-20) | |
| AC-03 | Chính | Mọi ô đất đều có khách sạn | So chân đế các mô hình | Không mô hình ô nào chồng lên khách sạn của ô bên cạnh | YC-82 | Không (bỏ, DY-20) | |
| AC-04 | Trạng thái | Mười mẫu cạnh nhau, cao 64 px | Nhìn ảnh | Phân biệt được mười mẫu với nhau | YC-33, YC-82 | Không (bỏ, DY-20) | |
| AC-05 | Trạng thái | Quân đứng ở ô có mô hình | Xoay bàn bốn hướng | Thấy được hình huy hiệu của quân, đọc được tên ô; mô hình che quân thì phần trên đế mờ đi | YC-33 | Không (bỏ, DY-20) | |
| AC-06 | Trạng thái | Ô có mô hình | Chạm vào mô hình | Chọn đúng ô đó; kéo để xoay thì không chọn | YC-82 | Không (bỏ, DY-20) | |
| AC-07 | Trạng thái | Mở bàn lần đầu | Xem thứ tự tải | Thị trấn giữa bàn chỉ dựng khi các mô hình khác đã tải xong hoặc lỗi | YC-82, YC-83 | Không (bỏ, DY-20) | |
| AC-08 | Ngoại lệ | GLB tải lỗi hoặc chưa tải xong | Mở bàn | Bàn, quân, nút vẫn dùng được; ô có khối đơn giản, giữa bàn như CN-26/AC-23 | BR-12 | Không (Demo) | |
| AC-09 | Trạng thái | Bàn đã tải đủ | Đếm lệnh vẽ | Mười tám mô hình ô thêm tối đa 54 lệnh vẽ | YC-82 | Không (bỏ, DY-20) | |
| AC-10 | Trạng thái | Bàn 40 ô, phóng vào | Nhìn 18 ô không phải đất | Mỗi ô in tên và hình của mình trên mặt ô như bản mẫu (xe buýt, bóng đèn, giọt nước, lá thẻ, dấu tiền, hình bốn góc); bến xe và công ty in thêm giá; không có mô hình 3D | YC-86, YC-85 | Không (bỏ, DY-21) | |
| AC-11 | Trạng thái | Bàn 40 ô, phóng vào | Nhìn 18 ô không phải đất | Mỗi ô có một mô hình nhỏ đúng việc của ô: phong bì tiền và đồng xu (00), chòi tù (10), vòng xoay (20), chốt cảnh sát (30), camera (04), cổng cưới (38), trạm điện (12), tháp nước (28), xe buýt (05, 15, 25, 35), hộp quà (Hên Xui), mây sét (Trời Ơi). Tên, hình và giá in trên mặt ô không bị che; quân đứng vừa; thêm đúng một lệnh vẽ | YC-87, YC-85 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN18-01**: Mỗi mẫu ô có một biểu tượng khối đọc được từ cả trước lẫn sau, vì nửa số ô quay lưng về góc nhìn ban đầu. (nguồn: YC-33)
- **BR-CN18-02**: Mô hình dựng bằng `art/source/scenery/build.py`; sửa mô hình thì sửa script rồi chạy lại. [Suy luận]

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN18-L1**: Bỏ bến cảng (`ben-cang.glb`), phà và lật gương; giữa bàn thuộc CN-26. (nguồn: YC-83, YC-86)
- **BR-CN18-L2**: Không làm mô hình 3D cho ô không phải đất; bỏ mười mẫu dự kiến và các GLB cảnh cũ. (nguồn: YC-86, Q-23 A) Thôi áp dụng từ DY-21.
- **BR-CN18-L3**: Mô hình ô dựng bằng code ở `propsShape.ts`, gộp thành một khối, đứng ở mép trong ô. (nguồn: YC-87)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bàn 3D | Mọi người trong phòng | Mô hình ô, bến cảng | Chạm mô hình để chọn ô | AC-02 … AC-09 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-19 | Phà một mẫu hay hai | Một mẫu, ô 18 lật gương (chủ dự án, 22-12-2026) |
| YC-36 | "Cùng quy ước đế" với bến cảng | Bến cảng có đế riêng vừa khoảng giữa bàn; gốc, trục và vật liệu vẫn theo quy ước chung (quyết định của Claude) |
| YC-36 | Cỡ mô hình trên ô | Hệ số 0,24, lùi vào trong 0,34: nhỏ hơn khách sạn để không chồng ô bên và chừa chỗ cho quân (quyết định của Claude) |
| YC-36 | Khoảng giữa bến cảng | Để trống mặt nước ở giữa, dành chỗ cho xúc xắc của CN-19 (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở.

### 7.1 Gói, tầng, chiều phụ thuộc
- `art/source/modelkit.py` (mới): bộ dựng khối, vật liệu, xuất GLB tách từ script của CN-16 để hai script dùng chung. `art/source/scenery/build.py`, `scenery.blend`; `art/export/scenery/*.glb`; bản dùng ở `apps/web/src/assets/models/scenery/`.
- `apps/web/src/board/placement.ts`: thêm `placeTileModels()`, thuần. `apps/web/src/board/Scenery.tsx` (mới): vẽ mô hình ô và bến cảng. `Fallback.tsx` và `fade.ts` (làm mờ) tách khỏi `Buildings.tsx`. Sửa `Board.tsx`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
Không đổi.

### 7.3 Luật (`packages/rules`)
Không đổi.

### 7.4 State và lưu trữ
Không đổi.

### 7.5 Quyền và chống trùng
Không chạm.

### 7.6 Giao diện và 3D
Mỗi mô hình ô là các mesh thường dùng chung hình học và vật liệu của mẫu: 9 × 3 lệnh vẽ, cộng 3 của bến cảng.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- Lật gương bằng tỷ lệ âm: mesh thường tự đổi chiều mặt, `InstancedMesh` thì không và sẽ lộn trong ra ngoài. Vì vậy phà không vẽ gộp.
- Ô 00, 06, 12, 18 là góc bàn, dải trong của chúng sát khách sạn của ô bên.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/web/src/board/Board.tsx, placement.ts, Buildings.tsx (tách Fallback), art/source/buildings/build.py (tách bộ dựng khối)
- Vùng ảnh hưởng: 5 file, 1 module (web/board)
- CN bị ảnh hưởng: CN-15 (chọn ô), CN-16 (công trình)
- Vùng dùng chung: tilePlacement (chỉ đọc)
- Contract: không đổi
- Test sẽ chạy: apps/web/e2e/*.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Tách bộ dựng khối của CN-16 | `art/source/buildings/build.py` | Thấp | Dựng lại vào thư mục tạm, so từng GLB với bản đang dùng |
| Thêm 7 GLB vào bản web | thời gian tải | Vừa | Bến cảng tải sau cùng (AC-07); ghi tổng dung lượng cho CN-17 |

## 9. Lịch sử thay đổi
- 22-12-2026: Tạo spec.
- 22-12-2026: AC-05 thêm phần làm mờ: đo thấy mỗi ô có một ghế bị che tới hai phần ba ở một hướng.
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-02, AC-03, AC-04, AC-07, AC-08, AC-09. Thêm mục 4.1.
- 24-12-2026 · DY-20: bỏ AC-01 đến AC-07 và AC-09, thêm AC-10. Sửa BR-CN18-L1, BR-CN18-L2.
- 24-12-2026 · DY-21: bỏ AC-10, thêm AC-11 và BR-CN18-L3; ô không phải đất lại có mô hình 3D.
