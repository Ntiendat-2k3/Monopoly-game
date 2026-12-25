# CN-14 · Chọn nhân vật và chân dung 2D: Spec

> Wiki: ../../wiki.md › CN-14 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (chạm `App.tsx`, `Lobby.tsx`, `Owners.tsx` mà CN-03, CN-15, CN-20 dùng)

## 1. Mục tiêu và phạm vi
Xong chức năng này, mỗi nhân vật có chân dung riêng, đổi nét mặt theo việc trong ván; tiền thuê bay từ người trả sang người nhận; lô có chủ hiện huy hiệu của chủ trên mép ô.
- **Nguồn:** YC-28, YC-29, YC-44, YC-45; BR-08, BR-10, BR-12, BR-14
- **Phụ thuộc:** CN-03 (chủ lô), CN-20 (chọn nhân vật); dùng lại CN-04 (tiền thuê), CN-08 (nợ, phá sản), CN-15 (nhật ký), CN-19 (biết lúc quân tới nơi)
- **Không làm:**
  - Rig, hoạt ảnh Live2D (Q-13 = A). Thay sau thì vẫn dùng bảy trạng thái của spec này.
  - Camera, micro, nhận diện khuôn mặt (thiết kế mục 1).
  - Thêm nhân vật thứ năm, đổi trang phục.

## 2. Luồng chính
1. Phòng chờ: Mực xem bốn chân dung, chọn Sóng; hai trang thấy chân dung Sóng ở ghế của Mực.
2. Tới lượt ai thì chân dung người đó đổi sang nét "tới lượt". Mua lô thì vui, huy hiệu hiện trên mép ô.
3. Kinh đứng lô của Mực: quân tới nơi thì chân dung Mực mỉm cười, Kinh nhăn mặt, "10 CR" bay từ Kinh sang Mực. Hai giây sau về nét thường.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-14/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kinh và Mực ở phòng chờ | Mực bấm thẻ Sóng | Bốn thẻ có bốn chân dung khác nhau; hai trang thấy ghế của Mực có chân dung `song` | YC-28 | E2E | Pass (23-12-2026) |
| AC-02 | Chính | Đang chơi | Tới lượt; đang nợ; mất tín hiệu; phá sản; thắng; còn lại | Nét mặt lần lượt là `turn`, `trouble`, `trouble`, `trouble`, `win`, `idle`; mỗi nhân vật có đủ bảy nét khác nhau | YC-29 | E2E | Pass (23-12-2026) |
| AC-03 | Chính | Kinh đi 3 ô tới lô của Mực | Kinh trả 10 CR tiền thuê | Kinh `pay`, Mực `collect`, có một khoản 10 CR bay từ Kinh sang Mực, bắt đầu khi quân tới nơi (4380 ms, tính cả lúc xóc) | YC-29 | E2E | Pass (23-12-2026) |
| AC-04 | Chính | Đang chơi | Mua ô; mua lại ô; trả phí; xây nhà, nhận lương; vào lại ván | Mua và mua lại: `buy`; chủ cũ bị mua lại: `trouble`. Trả phí: `pay`, không có tiền bay. Xây, nhận lương: không đổi nét. Vào lại hay lỡ lệnh: không diễn lại | YC-29, BR-12 | E2E | Pass (24-12-2026) |
| AC-05 | Chính | Ô 01 của Kính, ô 13 của Sóng, ô 21 của Mực, ô 34 của Lụa (mỗi cạnh một ô) | Vẽ bàn | Mỗi lô có huy hiệu tròn đúng mặt nhân vật và màu của chủ, nằm trọn trong ô, không chạm dải nhà và chỗ đứng của quân | YC-64, YC-44 | E2E | Pass (24-12-2026) |
| AC-06 | Trạng thái | Vừa mua hoặc mua lại một ô | Máy chủ chốt | Huy hiệu hiện trên mép ô ngay, không chờ hoạt ảnh | YC-44, BR-12 | Không (Demo) | |
| AC-07 | Trạng thái | Chân dung đang phản ứng | Bấm Mua, Kết thúc lượt; có việc mới | Lệnh gửi được ngay; phản ứng mới thay phản ứng cũ; hết việc thì sau 2 giây về nét thường | YC-29, BR-12 | Không (Demo) | Pass (23-12-2026) |
| AC-08 | Trạng thái | Bật giảm chuyển động | Trả tiền thuê | Nét mặt đổi ngay, không có tiền bay, không nhún | BR-10 | Không (Demo) | Pass (23-12-2026) |
| AC-09 | Trạng thái | Điện thoại dọc 390 × 844 | Trả tiền thuê | Cùng lúc chỉ một chân dung nhún; danh sách người chơi không tràn ngang | YC-29 | Không (Demo) | Pass (23-12-2026) |
| AC-10 | Ngoại lệ | Đang ở thẻ Tài sản hoặc Nhật ký trên điện thoại | Trả tiền thuê | Không có tiền bay lạc chỗ, không báo lỗi | BR-12 | Không (Demo) | Pass (23-12-2026) |
| AC-11 | Quyền | Chọn nhân vật bất kỳ | Chơi | Giá, tiền thuê, xác suất không đổi: `packages/rules` không đọc nhân vật khi tính tiền | YC-28 | Không (Demo) | Pass (23-12-2026) |
| AC-12 | Trạng thái | Tranh nhân vật đã có trong game | Đọc `docs/tai-nguyen.md` | Có dòng ghi nguồn và quyền của chân dung, âm thanh và từng nhóm mô hình | YC-45, BR-14 | Không (Demo) | Pass (23-12-2026) |

## 4. Quy tắc riêng
- **BR-CN14-01**: Bảy nét mặt: `idle`, `turn`, `buy`, `collect`, `pay`, `trouble`, `win`. Việc không có nét riêng thì giữ nét thường. (nguồn: YC-29)
- **BR-CN14-02**: Nét thường theo thứ tự: thắng, gặp khó khăn (nợ, mất tín hiệu, phá sản), tới lượt, chờ. (quyết định của Claude)
- **BR-CN14-03**: Tiền chỉ bay khi có người trả và người nhận đều là người chơi, và khoản đó là tiền thuê. (nguồn: YC-29)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN14-L1**: Huy hiệu chủ ô đặt theo ô 1 × 1,5 của bàn 40 ô, đúng chỗ như mẫu "Đọc một ô đất". (nguồn: YC-64, YC-85)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Phòng chờ | Người có ghế | Bốn thẻ có chân dung, huy hiệu, tên; mỗi ghế có chân dung | Chọn nhân vật | AC-01 |
| Danh sách người chơi | Mọi người trong phòng | Chân dung kèm huy hiệu, tên, ô, CR; tiền bay giữa hai chân dung | Không | AC-02, 03, 04, 07 … 10 |
| Bàn 3D | Mọi người trong phòng | Huy hiệu mặt nhân vật của chủ, cạnh dòng giá | Không | AC-05, 06 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-13 | Ảnh tĩnh hay rig | A: ảnh tĩnh theo trạng thái trước (chủ dự án, 22-12-2026) |
| YC-28 | "Dùng ảnh WebP cho danh sách" | Vẽ bằng SVG trong code: nhẹ hơn, nét ở mọi cỡ, không có gì để tải lỗi (chủ dự án đồng ý vẽ vector, 22-12-2026) |
| YC-29 | "Trên điện thoại chỉ một chân dung chạy hoạt ảnh" | Mọi máy đều chỉ một chân dung nhún: người nhận tiền, hoặc người mua (quyết định của Claude) |
| YC-29 | "chuyển số CR rồi cập nhật nhật ký" | Nhật ký và số dư đổi ngay theo máy chủ, tiền bay chỉ để nhìn (BR-CN19-01) |
| YC-44 | Huy hiệu thay hay thêm vào vạch chủ lô | Giữ vạch, đặt huy hiệu ở đầu vạch, chỗ quân không đứng tới: nhìn xa thấy màu, nhìn gần thấy hình (quyết định của Claude) |
| YC-64 | Bỏ vạch màu hay giữ | Bỏ: vạch màu bị nhìn nhầm là nhà (DY-15). Vành huy hiệu giữ màu của chủ |
| AC-09 | Link mời đẩy chân dung khỏi màn điện thoại | Đang chơi thì link mời nằm dưới danh sách người chơi (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở.

### 7.1 Gói, tầng, chiều phụ thuộc
- `apps/web/src/moods.ts` (mới), thuần: `restingMood`, `reactions` từ hai ảnh chụp trạng thái, dùng `compare` và `arrivalMs` của `board/motion.ts`.
- `apps/web/src/Portrait.tsx` (mới): bốn nhân vật, bảy nét, SVG.
- `apps/web/src/face.ts` (mới): nét vẽ của bảy trạng thái.
- Sửa `App.tsx` (danh sách người chơi, tiền bay), `Lobby.tsx`, `characters.tsx`, `board/Owners.tsx`, `board/layout.ts`, `board/placement.ts`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
Không đổi.

### 7.3 Luật (`packages/rules`)
Không đổi.

### 7.4 State và lưu trữ
Không đổi.

### 7.5 Quyền và chống trùng
Không chạm.

### 7.6 Giao diện và 3D
Tiền bay là lớp HTML đặt trong danh sách người chơi, đo vị trí hai chân dung lúc bắt đầu. Huy hiệu và vạch vẽ gộp theo hình, để đủ lô có chủ vẫn không quá năm lệnh vẽ.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- Id gradient trong SVG trùng nhau khi nhiều chân dung cùng trang: không dùng `id`.
- Trả thuê khi đang nợ: dòng thuê chỉ có khi trả xong; lúc nợ thì nét là `trouble`.
- Thoát ván hay việc mới tới giữa chừng: hẹn giờ cũ phải huỷ.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/web/src/App.tsx, Lobby.tsx, index.css, board/Owners.tsx, board/layout.ts
- Vùng ảnh hưởng: 5 file, 2 module (web/board, App.tsx)
- CN bị ảnh hưởng: CN-03 (vạch chủ lô), CN-15 (bố cục điện thoại), CN-20 (phòng chờ)
- Vùng dùng chung: data-testid (thêm, không đổi cái cũ), ownerStripPlacement (chỉ đọc)
- Contract: không đổi
- Test sẽ chạy: apps/web/e2e/*.spec.ts
- Đo bằng: Grep
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Danh sách người chơi cao hơn | `App.tsx` PlayersPanel, bố cục điện thoại | Vừa | CN-15/AC-07 vẫn phải qua; chụp 390 × 844 |
| Vạch chủ lô vẽ gộp | `board/Owners.tsx` | Thấp | AC-05; chụp bàn |

## 9. Lịch sử thay đổi
- 24-12-2026 (DY-15): dấu chủ ô là mặt nhân vật thay cho vạch và hình học (AC-05). Quân đứng gọn vào giữa ô hơn 0,02 để chừa chỗ.
- 23-12-2026 (DY-11): AC-03 đổi 1280 ms thành 4380 ms vì xúc xắc nay xóc 3,9 giây (CN-19/AC-06).
- 23-12-2026 (DY-09, CN-25): chân dung là ảnh xuất từ `art/source/nhan-vat`, `face.ts` đã bỏ. AC-02 so bảy tệp ảnh của từng nhân vật; AC-05 theo màu nhân vật mới (`#10D5E8`, `#FFC02E`, `#FF3D8E`, `#C9C2FF`). Then của hai AC giữ nguyên.
- 22-12-2026: Tạo spec.
- 24-12-2026 · DY-17, DY-19: sửa AC-04, AC-05, AC-06. Thêm mục 4.1.
- 25-12-2026 · DY-29: ô có chủ thêm viền và nền màu của chủ, ngoài huy hiệu (CN-28/AC-23).
