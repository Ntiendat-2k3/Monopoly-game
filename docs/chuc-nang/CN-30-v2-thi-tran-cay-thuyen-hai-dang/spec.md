# CN-30 · v2: thị trấn, cây, thuyền, hải đăng: Spec

> Wiki: ../../wiki.md › CN-30 · Plan: plan.md · Chế độ: Demo
> Loại: Gọn (không đổi giao thức, state, schema; chỉ thêm vào `board-v2/`; v1 không đổi)

## 1. Mục tiêu và phạm vi
Đảo v2 có phố nhà ống, làng mái ngói, chợ, hội chợ, hải đăng, cầu tàu, cây, thuyền giống bản mẫu "Đảo thật và rồng".
- **Nguồn:** YC-117, YC-123; BR-10, BR-12, BR-13
- **Phụ thuộc:** CN-29 (đất, biển, nắng, `?v2`)
- **Không làm:** nhà trên ô và mô hình ở ô (CN-31); rồng (CN-32); buổi chiều, buổi tối.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-30/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Gói `pho.bin` | Đọc gói, so với những gì cảnh dùng | Đủ mọi mẫu; mỗi mảnh có vật liệu đã khai báo; chỉ số tam giác không vượt số đỉnh | YC-117 | Unit | Pass (25-12-2026) |
| AC-02 | Chính | Bố trí của phố, cây, thuyền | So với hàng ô, đường nhựa, đường bờ | Không gì đứng trên 40 ô hay giữa đường; cây trên cạn, thuyền dưới nước, đá nhỏ sát mặt đất | YC-117 | Unit | Pass (25-12-2026) |
| AC-03 | Trạng thái | Cùng góc nhìn với bản mẫu, 1440 × 900 và 390 × 844 | Đặt hai ảnh cạnh nhau | Nhà, cây, lều, đu quay, thuyền giống bản mẫu; chân nhà có bóng tiếp đất | YC-117 | Không (Demo) | |
| AC-04 | Trạng thái | Không ai làm gì | Nhìn cảnh | Thuyền nhấp nhô theo sóng, xe chạy vòng, đu quay quay, hải âu bay, lá đung đưa | YC-117 | Không (Demo) | |
| AC-05 | Ngoại lệ | `pho.bin` tải lỗi | Vào phòng với `?v2` | Đảo chỉ có cỏ và hồ, ván chơi được | BR-12 | Không (Demo) | |
| AC-06 | Trạng thái | Có người bị giải ra Đảo Mất Sóng | Xe cảnh sát chạy trên đường | Xe trong phố nhường đường (ẩn đi) | YC-91 | Không (Demo) | |
| AC-07 | Trạng thái | Máy hạ xuống mức 1 | Nhìn cảnh | Cỏ, hoa, bụi nhỏ ẩn đi; không biên dịch lại | YC-123 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN30-01**: Bố trí nằm ở một tệp số liệu không dùng three, dãy số ngẫu nhiên cố định để mọi máy thấy cùng một hòn đảo. (nguồn: BR-10)

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-117 | Phố đặt ở đâu | Đúng chỗ của v1, như bản mẫu (quyết định của Claude) |
| YC-123 | Mẫu nặng trên điện thoại | Dừa, đá nhỏ, tàu cổ dùng bản ít tam giác; chi tiết nhỏ không đổ bóng (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- `art/source/v2/dung/*.py` dựng mẫu bằng Blender, xuất `art/export/v2/*.glb`; `goi.mjs` nén thành `pho.bin`.
- `models.ts` đọc gói, gộp vật đứng yên theo vật liệu; `materials.ts` công thức vật liệu, gió, phần chìm dưới nước.
- `townLayout.ts` chỗ đứng; `crown.ts` tán lá; `contact.ts` bóng tiếp đất chụp một lần; `Town.tsx` ghép lại, tải sau bàn.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Chỉ thêm tệp trong `board-v2/` và một dòng `assetsInclude` ở `vite.config.ts`. Đo bằng Grep: không tệp nào của v1 import `board-v2/`, trừ `load.ts`.

| Thay đổi | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- |
| Nhiều tam giác hơn v1 (khoảng 330 nghìn, tính cả lượt vẽ bóng) | Cao trên điện thoại | Hạ đồ họa trong Tuỳ chọn; đo trên Redmi Note 13 trước khi làm mặc định |

## 9. Lịch sử thay đổi
- 25-12-2026: Tạo spec (DY-32), làm xong. Đo trên Intel HD 530, mức 1: 39 khung mỗi giây ở 1440 × 900, 48 ở khổ điện thoại. Chưa đo trên Redmi Note 13.
