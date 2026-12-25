# CN-31 · v2: nhà, khách sạn và mô hình ở ô: Spec

> Wiki: ../../wiki.md › CN-31 · Plan: plan.md · Chế độ: Demo
> Loại: Gọn (không đổi giao thức, state, schema; v1 chỉ tách phần tính nhà mọc lên ra tệp riêng, hành vi giữ nguyên)

## 1. Mục tiêu và phạm vi
Trên bàn v2, nhà, khách sạn, mô hình ở các ô không phải đất và xe cảnh sát cùng kiểu giống thật như phố quanh hồ.
- **Nguồn:** YC-117, YC-63, YC-123; BR-10, BR-12, BR-13
- **Phụ thuộc:** CN-30 (gói mô hình, vật liệu), CN-16 (quy tắc xếp nhà)
- **Không làm:** nhân vật, quân cờ (để sau, người dùng đã chốt); rồng (CN-32); khách sạn riêng từng ô như v1: bản mẫu đã duyệt dùng chung một mẫu, mỗi ô một màu tường.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-31/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Gói `pho.bin` | Đếm tam giác | Đủ mẫu cho nhà, khách sạn, mọi ô không phải đất, xe cảnh sát; nhà tối đa 500, khách sạn tối đa 2.600 tam giác | YC-117, YC-123 | Unit | Pass (25-12-2026) |
| AC-02 | Chính | 18 ô không phải đất | Xếp mô hình | Mỗi ô có mô hình, không lấn sang ô bên hay ra khỏi bàn; ô cạnh chừa nửa ngoài cho tên và giá | YC-117 | Unit | Pass (25-12-2026) |
| AC-03 | Chính | 22 ô đất, mỗi ô tới 4 nhà | Chia chỗ trong lệnh vẽ gộp | Bàn đầy 88 nhà vẫn đủ chỗ vẽ; hai nhà cạnh nhau khác mẫu; bốn nhà vừa bề ngang ô | YC-63 | Unit | Pass (25-12-2026) |
| AC-04 | Trạng thái | Ô cấp 1 đến 5 | Nhìn bàn | Đếm được số nhà; cấp 5 là một khách sạn cao; tên và giá đọc được | YC-63 | Không (Demo) | |
| AC-05 | Trạng thái | Đang nhìn bàn | Xây, nâng lên khách sạn, bán | Nhà bật lên, dịch sang, thu lại như v1; bật giảm chuyển động thì đổi ngay | YC-63, BR-10 | Không (Demo) | |
| AC-06 | Trạng thái | Nhà hay khách sạn che quân | Nhìn bàn | Tầng trên mờ đi, rõ lại khi hết che | YC-63 | Không (Demo) | |
| AC-07 | Trạng thái | Ô có công trình | Chạm vào công trình | Chọn đúng ô đó | YC-63 | Không (Demo) | |
| AC-08 | Ngoại lệ | `pho.bin` tải lỗi | Vào ván có nhà với `?v2` | Nhà và xe cảnh sát của v1 thế chỗ, ván chơi được | BR-12 | Không (Demo) | |
| AC-09 | Trạng thái | Bị giải ra Đảo Mất Sóng | Xe chở đi | Xe bán tải cảnh sát kiểu mới, quân đứng ở thùng sau | YC-91 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN31-01**: Luật xếp nhà, giờ mọc và thu của nhà nằm ở `board/`, hai bộ hình cùng dùng; mỗi bộ hình chỉ lo phần vẽ. (nguồn: BR-13)

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-63 | Khách sạn riêng từng ô hay chung mẫu | Chung một mẫu, năm màu tường, đúng bản mẫu đã duyệt |
| YC-117 | Ô bản mẫu chưa có mô hình (04, 12, 28, 38, Hên Xui, Trời Ơi) | Giữ ý của v1, dựng lại theo vật thật: cột camera phạt nguội, trạm biến áp, tháp nước nhỏ giọt, cổng hoa đám cưới, hộp quà, mây giông (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `art/source/v2/dung/o.py` dựng mẫu, xuất `art/export/v2/o.glb`; nằm chung gói `pho.bin`.
- `board/growing.ts` (tách từ `Buildings.tsx`): nhà mọc, thu, dịch chỗ. `board-v2/Buildings.tsx` vẽ gộp bằng InstancedMesh, mỗi mẫu mỗi vật liệu một lệnh; `homes.ts` chia chỗ.
- `board-v2/tileLayout.ts` chỗ đứng của mô hình ô, gộp chung lưới với phố. `Look` nhận thêm `Homes`, `Police`.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Module: bàn 3D (`board/`, `board-v2/`). Đo bằng Grep.

| Thay đổi | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- |
| Tách `growing.ts` khỏi nhà của v1 | Vừa | Chỉ chuyển chỗ, chạy lại E2E nhà của v1 |
| Thêm tam giác khi bàn đầy nhà | Vừa | Trần tam giác ở AC-01; chỉ tường và mái đổ bóng |

## 9. Lịch sử thay đổi
- 25-12-2026: Tạo spec (DY-32), làm xong. Đo trên Intel HD 530 với 22 ô có nhà, mức 1, 1440 × 900: 38 khung mỗi giây. Chưa đo trên Redmi Note 13.
