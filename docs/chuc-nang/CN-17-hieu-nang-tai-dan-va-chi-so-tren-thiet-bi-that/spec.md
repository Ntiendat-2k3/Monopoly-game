# CN-17 · Hiệu năng, tải dần và chỉ số trên thiết bị thật: Spec

> Wiki: ../../wiki.md › CN-17 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (tách cảnh 3D khỏi `App.tsx`, đổi bản lưu `SaveData`)

## 1. Mục tiêu và phạm vi
Xong chức năng này, màn đầu hiện mà không chờ phần 3D; ván chơi được cả khi bàn 3D chưa tải xong hay mất ngữ cảnh WebGL; mở `?do=1` thì đo được tải và khung hình ngay trên điện thoại; mỗi ván để lại chỉ số kinh tế.
- **Nguồn:** YC-34, YC-35, YC-41, YC-42, YC-43; BR-12
- **Phụ thuộc:** CN-10 (bản lưu), CN-14, CN-15, CN-16, CN-18, CN-19, CN-21
- **Không làm:**
  - Bàn 2D tối giản: chỉ làm nếu số đo trên điện thoại tầm trung không đạt (wiki mục 1).
  - Gửi số đo của thiết bị về máy chủ: người đo tự chép (tránh thu dữ liệu người chơi).
  - Chỉnh giá, tiền thuê theo chỉ số kinh tế: cần số của ván thật trước.

## 2. Luồng chính
1. Mở link: màn đăng nhập hay màn đầu hiện trước, phần 3D tải ngầm.
2. Vào phòng khi phần 3D chưa xong: chỗ bàn ghi "Đang tải bàn…", bảng bên cạnh dùng được ngay. Tải xong thì bàn hiện, mô hình chưa tới thì là khối thay.
3. Mất ngữ cảnh WebGL: chỗ bàn ghi "Đang dựng lại bàn…", vẫn bấm được mọi nút, rồi bàn vẽ lại đúng trạng thái mới nhất.
4. Chủ dự án mở `?do=1` trên điện thoại, bấm Đo 10 giây hoặc Đo 30 phút, bấm Chép số đo.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-17/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Phần 3D và mọi GLB bị giữ lại, chưa tải xong | Hai người vào phòng, Sẵn sàng, chọn thứ tự, tung | Chỗ bàn ghi "Đang tải bàn…"; ván vào "Đang chơi" và lần tung có kết quả; thả ra thì bàn hiện | YC-41, BR-12 | E2E | Pass (23-12-2026) |
| AC-02 | Chính | Ván hai người, A đi trước | A mua lô ở vòng 1, hết vòng 4 B mua lô, B phá sản ở lượt sau đó | `turns` đếm đúng số lượt đã hết; `ownerChanges` là vòng `[1, 4]`; tiền lưu hành ghi mỗi vòng, bằng tổng CR của người chưa phá sản; `firstOutTurn` là lượt B bị loại | YC-35 | Unit | Pass (23-12-2026) |
| AC-03 | Chính | Đang ở phòng, bàn đã hiện | Trình duyệt lấy mất ngữ cảnh WebGL, rồi trả lại; lần khác thì không trả | Hiện "Đang dựng lại bàn…", nút vẫn bấm được; cả hai trường hợp bàn vẽ lại, chữ đó biến mất, không tải lại trang | YC-42, BR-12 | E2E | Pass (23-12-2026) |
| AC-04 | Chính | Mở phòng với `?do=1` | Bấm Đo 10 giây | Có thời gian tới khi bấm được, số KB đã tải, FPS, khung hình p95 (ms), số lệnh vẽ, bộ nhớ, số lần mất ngữ cảnh; Chép số đo ra cùng nội dung | YC-43 | E2E | Pass (23-12-2026) |
| AC-05 | Trạng thái | Mở trang ở màn đầu, bản build thật | Đo JS phải tải trước khi màn đầu bấm được | Không quá 250 KB sau nén (trước CN-17: 482 KB) | YC-41, YC-43 | Không (Demo) | Pass (23-12-2026) |
| AC-06 | Trạng thái | Bàn đầy: 15 lô có công trình | Đếm lệnh vẽ | Không quá 90 lệnh mỗi khung | YC-34 | Không (Demo) | Pass (23-12-2026) |
| AC-07 | Trạng thái | Điện thoại tầm trung thật, `?do=1`, bàn đầy | Đo 10 giây, rồi Đo 30 phút | FPS từ 30 trở lên, p95 không quá 33,3 ms; phút cuối không kém phút đầu quá 20%; không mất ngữ cảnh | YC-34 | Không (Demo) | |
| AC-08 | Trạng thái | Máy tính, `?do=1`, bàn đầy | Đo 10 giây | 60 FPS (bằng tần số màn hình nếu thấp hơn) | YC-34 | Không (Demo) | Pass (23-12-2026) |
| AC-09 | Trạng thái | Tab bị ẩn | Người khác đi vài lượt, rồi mở lại tab | Lúc ẩn không vẽ bàn, không nhún chân dung, không có tiếng; mở lại thì quân ở đúng chỗ mới nhất, không diễn lại lượt cũ | YC-42 | Không (Demo) | Pass (23-12-2026) |
| AC-10 | Ngoại lệ | Trình duyệt không cho WebGL, hay phần 3D tải lỗi | Vào phòng | Chỗ bàn ghi "Không vẽ được bàn 3D. Ván vẫn chơi được bằng bảng này."; có nút Thử lại; mọi nút của ván dùng được | YC-41, YC-42, BR-12 | Không (Demo) | Pass (23-12-2026) |
| AC-11 | Trạng thái | Ván kết thúc rồi chơi ván mới trong cùng phòng, máy chủ bật lại giữa chừng | Đọc bản lưu của phòng | Chỉ số đang ghi không mất khi bật lại; chỉ số các ván đã xong của phòng vẫn còn; bản lưu 5 đọc được, chỉ số bắt đầu từ lúc đó | YC-35 | Không (Demo) | Pass (23-12-2026) |
| AC-12 | Quyền | Người chơi bất kỳ | Xem state công khai, mở trang không có `?do=1` | Không có chỉ số kinh tế trong state; không có bảng đo | YC-35, YC-43 | Không (Demo) | Pass (23-12-2026) |

## 4. Quy tắc riêng
- **BR-CN17-01**: Một lượt tính xong khi quyền đi chuyển sang người khác hoặc ván kết thúc. Một vòng tính xong khi quyền đi quay lại người đứng trước hay chính người vừa đi trong thứ tự lượt. Vòng đầu là 1. (quyết định của Claude)
- **BR-CN17-02**: "Đổi chủ đất" là mọi lần một ô có chủ mới: mua, đấu giá, giao dịch, chia tài sản khi phá sản. Lô về vô chủ không tính. (quyết định của Claude)
- **BR-CN17-03**: Số đo chỉ nằm trên máy đang đo; người đo bấm mới chép ra. (quyết định của Claude)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Chỗ bàn 3D | Người trong phòng | Đang tải, đang dựng lại, hoặc không vẽ được | Thử lại | AC-01, 03, 10 |
| Bảng đo | Người mở `?do=1` | Các chỉ số tải và khung hình | Đo 10 giây, Đo 30 phút, Chép số đo | AC-04, 06, 07, 08 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-41 | "thử Meshopt … Đo cả thời gian giải mã trước khi chọn" | Đã đo 23-12-2026 trên 17 mẫu: Vercel đã nén Brotli, 908 KB còn 113 KB; Meshopt cộng Brotli còn 95 KB. Bớt 18 KB không đáng bước nén thêm và việc giải mã trên điện thoại, nên **chưa dùng Meshopt** (quyết định của Claude, chờ chủ dự án soát). Không có texture nên không cần KTX2 |
| YC-41 | Phần nặng nhất | JavaScript 482 KB sau nén, phần lớn là three: tách cảnh 3D thành gói riêng, tải ngầm |
| YC-42 | Cách phục hồi WebGL | Trình duyệt trả lại ngữ cảnh thì vẽ tiếp; quá 2 giây không trả thì gỡ khung vẽ và dựng khung mới; quá 3 lần thì báo không vẽ được, có nút Thử lại (quyết định của Claude) |
| YC-34 | "cả bàn đầy" | Ở phòng chờ với `?do=1`, bàn mẫu là 10 lô bốn nhà và 5 khách sạn, nặng hơn mức kho cho phép; lúc đo thì bàn tự xoay (quyết định của Claude) |
| YC-35 | Ghi ở đâu | Trong bản lưu của ván, không thêm bảng; ván đã xong của phòng giữ trong cùng bản lưu (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở.

### 7.1 Gói, tầng, chiều phụ thuộc
- `apps/web/src/board/Scene.tsx` (mới): `Canvas` và mọi thứ bên trong, chuyển từ `App.tsx`; nạp bằng `import()`. `App.tsx`, `moods.ts` không còn import three, kể cả gián tiếp: phần dùng three của `board/motion.ts` chuyển sang `board/pose.ts`.
- `apps/web/src/BoardFrame.tsx` (mới): nạp `Scene`, ba thông báo ở chỗ bàn, dựng lại khi mất ngữ cảnh.
- `apps/web/src/board/Meter.tsx`, `apps/web/src/perf.ts` (mới): đo khung hình trong cảnh; mốc bấm được, số byte, tính p95.
- `apps/web/src/board/Board.tsx`: nền ô và dải màu vẽ gộp.
- `apps/server/src/economy.ts` (mới), thuần: `trackEconomy(stats, prev, next)`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
Không đổi.

### 7.3 Luật (`packages/rules`)
Không đổi.

### 7.4 State và lưu trữ
`SaveData.economy = { current, finished[] }`, `SAVE_VERSION` 6; đọc được bản 3 đến 6. State công khai và bảng PostgreSQL không đổi.

### 7.5 Quyền và chống trùng
Lệnh ghi lỗi hay trùng thì ván quay về bản lưu trước, chỉ số cũng quay về cùng.

### 7.6 Giao diện và 3D
Bảng đo là HTML, nằm trên chỗ bàn. Lúc đo thì vẽ liên tục, không đo thì vẫn chỉ vẽ khi cần.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- Một gói khác import three thì gói màn đầu nặng lại: xem kích thước file sau build.
- Khung bị trễ khi tab ẩn lúc đang đo: bỏ khung đó, không tính là giật.
- Người thắng: ván kết thúc không có lượt kế, lượt cuối vẫn phải đếm.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/web/src/App.tsx, moods.ts, board/{Board,motion,Dice,Tokens}.tsx, apps/server/src/{save,GameRoom}.ts
- Vùng ảnh hưởng: 8 file, 4 module (App.tsx, web/board, chân dung, bản lưu)
- CN bị ảnh hưởng: CN-10 (bản lưu), CN-14, CN-15, CN-16, CN-18, CN-19 (cảnh 3D)
- Vùng dùng chung: SaveData (thêm trường), data-testid (thêm, không đổi cái cũ)
- Contract: bản lưu lên 6, bản 3 đến 5 vẫn đọc được; giao thức không đổi
- Test sẽ chạy: apps/web/e2e/*.spec.ts, apps/server/src/*.test.ts
- Đo bằng: Grep
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Bản lưu có trường mới | `apps/server/src/save.ts`, ván đang chơi dở trên bản thật | Vừa | Thiếu trường thì bắt đầu từ rỗng; test CN-10, CN-12 vẫn phải qua |
| Chuyển cảnh 3D ra gói riêng | `App.tsx`, mọi e2e có bàn | Vừa | Chạy cả bộ e2e |
| Vẽ gộp nền ô | `Board.tsx`, bấm chọn ô (CN-15) | Vừa | Thử bấm ô; so ảnh trước và sau |

## 9. Lịch sử thay đổi
- 23-12-2026: Tạo spec.
- 23-12-2026: Đo sau khi làm: JS trước màn đầu 136 KB sau nén (AC-05); bàn đầy 70 lệnh vẽ (AC-06); máy tính phát triển 93 FPS, p95 15,9 ms (AC-08). AC-07 chờ chủ dự án đo trên điện thoại.
