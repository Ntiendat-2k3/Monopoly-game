# CN-16 · Công trình 3D theo khu: Spec

> Wiki: ../../wiki.md › CN-16 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (chạm `Board.tsx` mà CN-15 dùng, thêm 10 mô hình)

## 1. Mục tiêu và phạm vi
Xong chức năng này, nhìn công trình là biết khu nào, đếm được số nhà và phân biệt được khách sạn; công trình không che mất quân hay tên ô khi xoay bàn.
- **Nguồn:** YC-13, YC-33; BR-10, BR-12
- **Phụ thuộc:** CN-01; dùng lại CN-05 (`levels`), CN-15 (chọn ô, giảm chuyển động, nhãn)
- **Không làm:**
  - Phà, ô sự kiện, ô đặc biệt, bến cảng: CN-18.
  - Nén Meshopt, đo FPS trên thiết bị thật: CN-17.
  - Dịch vụ sinh mô hình trả phí (Tripo, Meshy).

## 2. Luồng chính
1. Kinh xây ở ô 08: một nhà kiểu Phố bí danh trồi lên ở khe trống kế tiếp.
2. Xây lần thứ năm: bốn nhà thu lại, khách sạn của khu mọc lên.
3. Xoay bàn: khách sạn che quân hay tên ô thì các tầng trên mờ đi, xoay khỏi thì rõ lại.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-16/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | 10 GLB, mỗi khu một NODE và một HOTEL | Đọc từng file | NODE tối đa 1.200 tam giác, HOTEL tối đa 5.000; một mesh, đúng ba vật liệu Palette, Signal, Pulse; đáy ở 0, gốc giữa đế, rộng 2,40 và sâu 2,04 (lệch tối đa 0,1) | YC-13 | E2E | Pass (22-12-2026) |
| AC-02 | Chính | Ô 01 cấp 3, ô 08 cấp 4, ô 10 cấp 5 | Xếp công trình | Ô 01: 3 nhà Chợ tín hiệu ở khe 0, 1, 2; ô 08: 4 nhà Phố bí danh, không chồng nhau; ô 10: đúng 1 khách sạn Bến cáp, không còn nhà | YC-13 | E2E | Pass (22-12-2026) |
| AC-03 | Trạng thái | Cả 10 mẫu cạnh nhau, công trình cao 64 px | Nhìn ảnh | Phân biệt được nhà với khách sạn và năm khu với nhau | YC-33 | Không (Demo) | Pass (22-12-2026) |
| AC-04 | Trạng thái | Ô có 1, 2, 3, 4 nhà trên bàn ở PC | Nhìn bàn | Đếm được số nhà | YC-13, YC-33 | Không (Demo) | Pass (22-12-2026) |
| AC-05 | Trạng thái | Đang nhìn bàn | Xây thêm một nhà | Nhà trồi lên trong 0,3 giây; nhà cũ đứng yên. Bật giảm chuyển động thì hiện ngay | YC-13, BR-10 | Không (Demo) | Pass (22-12-2026) |
| AC-06 | Trạng thái | Ô có 4 nhà | Xây lên khách sạn | Bốn nhà thu lại rồi khách sạn mọc lên. Bật giảm chuyển động thì đổi ngay | YC-13, BR-10 | Không (Demo) | Pass (22-12-2026) |
| AC-07 | Trạng thái | Khách sạn che quân hay tên ô | Xoay bàn bốn hướng | Phần trên sảnh mờ đi khi đang che, rõ lại khi hết che; sảnh luôn rõ | YC-33 | Không (Demo) | Pass (22-12-2026) |
| AC-08 | Ngoại lệ | Một GLB tải lỗi hoặc chưa tải xong | Mở bàn | Bàn, quân, nút vẫn dùng được; công trình là khối đơn giản màu khu | BR-12 | Không (Demo) | Pass (22-12-2026) |
| AC-09 | Trạng thái | Bàn đầy: 8 lô đủ 4 nhà, 7 lô khách sạn, có cả 10 mẫu | Đếm lệnh vẽ | Công trình dùng tối đa 30 lệnh vẽ | YC-13 | Không (Demo) | Pass (22-12-2026) |
| AC-10 | Trạng thái | Ô có công trình | Chạm vào công trình | Chọn đúng ô đó | YC-13 | Không (Demo) | Pass (22-12-2026) |

## 4. Quy tắc riêng
- **BR-CN16-01**: Mỗi khu có dáng mái riêng và một màu khu trên mái, để nhận ra cả khi thu nhỏ. (nguồn: YC-33)
- **BR-CN16-02**: Mô hình dựng bằng `art/source/buildings/build.py`; sửa mô hình thì sửa script rồi chạy lại, không sửa tay GLB. [Suy luận]

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bàn 3D | Mọi người trong phòng | Nhà, khách sạn theo khu | Chạm để chọn ô | AC-02 … AC-10 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-13 | Dựng bằng gì | Script Blender, là phương án dự phòng của `ChuanBi-CongNghe.md` mục 7: không tốn phí, dựng lại được (quyết định của Claude) |
| YC-13 | Hai mẫu `NhaPho`, `KhachSan` cũ | Giữ trong `art/`, bàn không dùng nữa vì `NhaPho` nặng gần ba lần ngân sách (quyết định của Claude) |
| YC-33 | "Làm mờ tầng cao" thế nào | Đục lưới điểm phần trên sảnh trong shader: không cần xếp thứ tự vật trong suốt, vẫn vẽ gộp được (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở.

### 7.1 Gói, tầng, chiều phụ thuộc
- `art/source/buildings/build.py`, `buildings.blend`; `art/export/buildings/<khu>-node.glb`, `<khu>-hotel.glb`; bản dùng ở `apps/web/src/assets/models/buildings/`.
- `apps/web/src/board/placement.ts` (mới): `placeBuildings(levels)`, thuần. `apps/web/src/board/Buildings.tsx` (mới): `InstancedMesh`, hiệu ứng, làm mờ. Sửa `Board.tsx`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
Không đổi.

### 7.3 Luật (`packages/rules`)
Không đổi.

### 7.4 State và lưu trữ
Không đổi.

### 7.5 Quyền và chống trùng
Không chạm.

### 7.6 Giao diện và 3D
Mỗi cặp (mẫu, vật liệu) một `InstancedMesh`. Hiệu ứng ghi vào ma trận từng công trình, `invalidate()` tới khi xong rồi dừng.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- `InstancedMesh` giữ hình bao cũ sau khi đổi ma trận: phải tính lại, không thì chạm trượt hoặc biến mất khi xoay.
- Palette có độ kim loại mà cảnh không có môi trường phản chiếu thì gần như đen: mẫu mới để kim loại 0.
- Vào lại ván đang chơi: công trình có sẵn hiện ngay, không trồi lên lại.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/web/src/board/Board.tsx, layout.ts, App.tsx (truyền snapshot cho phần làm mờ)
- Vùng ảnh hưởng: 3 file, 1 module (web/board)
- CN bị ảnh hưởng: CN-05 (hiện cấp nhà), CN-15 (chọn ô, nhãn)
- Vùng dùng chung: tilePlacement (chỉ đọc)
- Contract: không đổi
- Test sẽ chạy: apps/web/e2e/*.spec.ts
- Đo bằng: Grep (nơi dùng Levels, NODE_URL, HOTEL_URL)
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thay cách vẽ công trình | `Board.tsx` | Vừa | AC-02, chụp bàn đầy |
| Thêm 10 GLB vào bản web | thời gian tải | Vừa | Bàn không chờ mô hình (AC-08); ghi tổng dung lượng cho CN-17 |

## 9. Lịch sử thay đổi
- 22-12-2026: Tạo spec.
- 22-12-2026: Sửa Given của AC-09: bàn có 15 lô nên không thể có cùng lúc 32 nhà và 12 khách sạn.
