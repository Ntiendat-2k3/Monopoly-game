# CN-16 · Công trình 3D theo khu: Spec

> Wiki: ../../wiki.md › CN-16 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (chạm `Board.tsx` mà CN-15 dùng, thêm 10 mô hình)

## 1. Mục tiêu và phạm vi
Xong chức năng này, nhìn công trình là biết khu nào, đếm được số nhà và phân biệt được khách sạn; công trình không che mất quân hay tên ô khi xoay bàn.
- **Nguồn:** YC-63 (thay YC-57), YC-33; BR-10, BR-12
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
| AC-01 | Chính | 30 GLB: 8 nhà con theo khu, 22 khách sạn theo ô | Đọc từng file | Nhà con tối đa 200 tam giác, rộng không quá 2,04, sâu không quá 2,33; khách sạn tối đa 1.600 tam giác, rộng 2,40 và sâu 2,04 (lệch tối đa 0,1); mỗi mẫu một mesh, đúng ba vật liệu Palette, Signal, Pulse; đáy ở 0, gốc giữa đáy | YC-63 | E2E | Pass (24-12-2026) |
| AC-02 | Chính | Ô 01 cấp 3, ô 09 cấp 4, ô 14 cấp 5 | Xếp công trình | Ô 01 ba nhà con, ô 09 bốn nhà con, ô 14 một khách sạn. Nhà con cân giữa dải màu, có khe giữa hai nhà, không lấn sang phần có tên và giá; bàn đầy thì không chồng ô bên, kể cả ở góc | YC-63 | E2E | Pass (24-12-2026) |
| AC-03 | Trạng thái | 8 nhà con và 22 khách sạn cạnh nhau, công trình cao 64 px | Nhìn ảnh | Phân biệt được nhà với khách sạn và tám khu với nhau | YC-33 | Không (Demo) | |
| AC-04 | Trạng thái | Ô cấp 1, 2, 3, 4, 5 | Phóng vào ô | Đếm được số nhà con; cấp 5 là một khách sạn, vật biểu tượng trước cửa cho biết ô nào; tên và giá của ô đang trống quân đọc được khi nhìn từ phía ô đó | YC-63, YC-33 | Không (Demo) | Pass (24-12-2026) |
| AC-05 | Trạng thái | Đang nhìn bàn | Xây ô chưa có nhà, hoặc thêm nhà | Nhà mới bật lên trong khoảng 0,4 giây, nhà cũ dịch sang nhường chỗ. Bật giảm chuyển động thì hiện ngay | YC-63, BR-10 | Không (Demo) | Pass (24-12-2026) |
| AC-06 | Trạng thái | Ô có 4 nhà con | Xây khách sạn | Bốn nhà thu lại rồi khách sạn bật lên; bán khách sạn thì ngược lại. Bật giảm chuyển động thì đổi ngay | YC-63, BR-10 | Không (Demo) | Pass (24-12-2026) |
| AC-07 | Trạng thái | Nhà che quân | Nhìn bàn | Phần trên tầng trệt mờ đi khi đang che quân, rõ lại khi hết che. Che tên ô thì không mờ: chạm ô là có tên | YC-33, YC-63 | Không (Demo) | Pass (24-12-2026) |
| AC-08 | Ngoại lệ | Một GLB tải lỗi hoặc tải quá 0,7 giây | Mở bàn | Bàn, quân, nút vẫn dùng được; công trình là khối đơn giản màu khu | BR-12 | Không (Demo) | Pass (22-12-2026) |
| AC-09 | Trạng thái | Bàn đầy: 22 ô đều có nhà | Đếm lệnh vẽ | Công trình dùng tối đa 66 lệnh vẽ (chưa kể bóng) | YC-63 | Không (Demo) | |
| AC-10 | Trạng thái | Ô có công trình | Chạm vào công trình | Chọn đúng ô đó | YC-63 | Không (Demo) | Pass (24-12-2026) |

## 4. Quy tắc riêng
- **BR-CN16-03**: Mỗi ô có một vật biểu tượng theo tên ô (Tiệm Mặt Nạ là mặt nạ, Kho Dây là cuộn dây…), đứng trước cửa khách sạn. Nhà con không có vật biểu tượng vì quá nhỏ. (nguồn: YC-63, chọn vật là quyết định của Claude)
- **BR-CN16-01**: Mỗi khu có dáng mái riêng và một màu khu trên mái, để nhận ra cả khi thu nhỏ. (nguồn: YC-33)
- **BR-CN16-02**: Mô hình dựng bằng `art/source/buildings/nha_viet.py` (8 kiểu nhà con, 22 khách sạn); sửa mô hình thì sửa script rồi chạy lại, không sửa tay GLB. [Suy luận]

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN16-L1**: Nhà con cỡ và chỗ đứng theo mẫu "Nhà con: nhìn gần" và "Ngõ Trà Đá: từng cấp"; khách sạn theo mẫu "Tám khu". Ba khu cuối trong mẫu đang mượn hình nhà, nên phải dựng ba kiểu mái mới. (nguồn: YC-63, YC-85)
- **BR-CN16-L2**: 22 khách sạn dựng mới bằng `nha_viet.py`: năm thân nhà của bộ cũ, màu theo khu mới, biểu tượng riêng từng ô (tô bún, ví, cần câu…). Dùng lại nguyên 15 mẫu cũ thì màu lệch khu và biểu tượng lệch tên ô. (quyết định của Claude)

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
- 24-12-2026: làm xong bàn 40 ô; BR-CN16-02 và BR-CN16-L2 đổi theo cách đã dựng: cả 22 khách sạn làm mới bằng `nha_viet.py`
- 24-12-2026 (DY-15): 1–4 nhà con trên dải màu thay cho một nhà lớn dần (AC-01, 02, 04, 05, 06). Mẫu cấp 1–4 cũ đã gỡ khỏi bản web, bản gốc còn ở `art/export/nha`. AC-04 … AC-07, AC-10 kiểm lại bằng ảnh chụp bàn thật với dữ liệu ván giả ở 390 × 844 (hiệu ứng xem ở tốc độ 8%), chưa kiểm trong ván hai người hay trên điện thoại thật.
- 23-12-2026 (DY-11): mỗi ô một nhà, năm cấp năm hình (AC-01, 02, 04 → 07, 09). Mẫu cũ dùng chung theo khu chỉ rộng 0,22 ô nên trên điện thoại không nhìn ra nhà; bản dùng trong web đã gỡ, bản gốc còn ở `art/export/buildings`.
- 22-12-2026: Tạo spec.
- 22-12-2026: Sửa Given của AC-09: bàn có 15 lô nên không thể có cùng lúc 32 nhà và 12 khách sạn.
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-02, AC-03, AC-09. Thêm mục 4.1.
