# CN-17 · Hiệu năng, tải dần và chỉ số trên thiết bị thật: Spec

> Wiki: ../../wiki.md › CN-17 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (tách cảnh 3D khỏi `App.tsx`, đổi bản lưu `SaveData`)

## 1. Mục tiêu và phạm vi
Xong chức năng này, màn đầu hiện mà không chờ phần 3D; ván chơi được cả khi bàn 3D chưa tải xong hay mất ngữ cảnh WebGL; mở `?do=1` thì đo được tải và khung hình ngay trên điện thoại; mỗi ván để lại chỉ số kinh tế.
- **Nguồn:** YC-34, YC-35, YC-41, YC-42, YC-43, YC-56, YC-59; BR-12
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
| AC-13 | Chính | Lần đầu mở trang, phần trong phòng (`Game`, cảnh 3D) chưa tải | Mở trang, bấm Tạo phòng mới | Màn đầu bấm được mà không chờ các gói đó; chúng được tải ngầm sau; bấm tạo phòng khi chưa tải xong thì thấy màn chờ, tải xong thì vào phòng | YC-56, YC-41 | E2E | Pass (23-12-2026) |
| AC-14 | Chính | Tới lượt mình, máy chủ trả lời chậm | Bấm Tung xúc xắc | Nút đổi ngay thành "Đang xóc…" và tắt, cốc úp xuống đĩa và xóc ngay (giảm chuyển động thì không); có kết quả thì xóc tiếp rồi mở ra (CN-19/AC-06); chỉ một lệnh được gửi | YC-56 | E2E | Pass (23-12-2026) |
| AC-15 | Trạng thái | Đang trong ván | Viền chọn ô, dấu chủ đất, nhà đầu tiên hiện ra; người chơi đổi mức đồ họa | Không biên dịch chương trình vẽ nào trong lúc vẽ quá 20 ms | YC-56 | Không (Demo) | Pass (23-12-2026) |
| AC-16 | Chính | Vào phòng khi máy chủ chưa trả lời và bàn 3D chưa tải xong | Nhìn màn hình | Chỉ có một vòng xoay, không có dòng chữ chồng nhau; chữ chỉ dành cho trình đọc màn hình | YC-59 | E2E | Pass (23-12-2026) |
| AC-17 | Chính | Hình cũ, bàn đủ nhà ở cả 22 ô đất | Vẽ một khung; rồi để yên | Nhà con vẽ gộp theo khu, mỗi khách sạn một lệnh vẽ (cả bàn dưới 60 khi không có bóng); để yên mà đang giảm chuyển động hoặc ở mức hình thấp nhất thì không vẽ khung nào (còn lại: cảnh nền chạy, CN-26/AC-26) | YC-60, YC-34 | E2E | Pass (23-12-2026) |
| AC-18 | Trạng thái | Bàn đang có vật chuyển động, đồ họa cao hoặc vừa | Máy vẽ dưới 30 khung mỗi giây, kể cả rất chậm (mỗi khung nửa giây) | Báo là máy chậm (nhắc người chơi: CN-33/AC-08), không tự hạ mức; bàn nghỉ, tab bị ẩn hay vài khung khựng lẻ thì không tính | YC-60, YC-156 | Unit | Pass (26-12-2026) |
| AC-19 | Chính | Điện thoại dọc | Chọn đồ họa cao, rồi vừa | Cao vẽ nét gấp đôi, vừa còn ít nhất 1,5; chỉ mức thấp mới bỏ bóng đổ | YC-65, YC-156 | Unit | Pass (26-12-2026) |
| AC-20 | Trạng thái | Bàn đủ nhà, có cả nhà con lẫn khách sạn | Quân đang đi, xem một khung | Vật vẽ gộp và vật vẽ lẻ không dùng chung vật liệu, three không phải chọn lại chương trình vẽ; bóng đổ dựng nhiều nhất cách khung một lần, quân dừng thì bóng nằm đúng chỗ | YC-116 | Không (Demo) | Pass (25-12-2026) |
| AC-21 | Trạng thái | Không ai làm gì, mức hình 1 hoặc 2 | Đo khoảng cách giữa các khung | Cảnh nền đều 30 khung mỗi giây trên màn hình 60 và 120 Hz, không lúc nhanh lúc chậm | YC-116 | Không (Demo) | Pass ở 120 Hz (25-12-2026); 60 Hz chưa đo |
| AC-22 | Trạng thái | Máy tính có màn hình một điểm ảnh mỗi điểm | Hạ đồ họa | Mỗi mức vẽ ít điểm ảnh hơn mức trên, không nhảy thẳng tới mức bỏ bóng | YC-116 | Unit | Pass (25-12-2026) |
| AC-23 | Trạng thái | Hình mới, vừa vào phòng | Bàn dựng lên, kể cả ảnh phản chiếu, bóng đổ, bóng chân nhà | Mọi chương trình vẽ đã biên dịch ngầm trước khi dùng, ảnh chép lên GPU từng tấm: trang không đứng chờ GPU, nhịp dài nhất dưới 0,3 giây trên máy phát triển | YC-152 | Không (Demo) | Pass (26-12-2026) |
| AC-24 | Chính | Bản dựng của web | Đo ba gói hình `dat.bin`, `pho.bin`, `rong.bin` | Cộng lại không quá 3.000 KB, gói thị trấn không quá 1.750 KB; mở ra đủ 58 mẫu, 103.447 tam giác | YC-152 | Unit | Pass (26-12-2026) |
| AC-25 | Trạng thái | Hình mới | Dựng thị trấn, nhà, xe | Các mảnh sơn trơn của một mẫu gộp thành một lệnh vẽ, đủ tam giác, màu, độ bóng, đèn tự sáng như cũ; xe cảnh sát từ 7 lệnh còn 1 | YC-152 | Unit | Pass (26-12-2026) |
| AC-26 | Trạng thái | Máy vẽ chậm | Vừa mở bàn; rồi chơi tiếp | 4 giây đầu chưa tính là máy chậm; sau đó vẫn chậm thì mới báo | YC-152 | Unit | Pass (26-12-2026) |
| AC-27 | Trạng thái | Hình mới, đảo thường, khung điện thoại 384 × 742 nét gấp đôi, đồ họa cao | Vẽ một khung | Đáy biển chỉ tô chỗ nhìn thấy, chỗ sâu quá tầm nắng không tính cát và bóng đổ; hình y như trước | YC-34 | Không (Demo) | Pass (29-12-2026), chờ đo lại trên điện thoại |
| AC-28 | Trạng thái | Đảo đang bay, cùng khung đó | Vẽ một khung | Mười hai lớp mây tô trong ba lượt thay cho mười hai; mây, chân cột, lúc bay qua cổng nhìn như trước | YC-34 | Không (Demo) | Pass (29-12-2026), chờ đo lại trên điện thoại |

## 4. Quy tắc riêng
- **BR-CN17-01**: Một lượt tính xong khi quyền đi chuyển sang người khác hoặc ván kết thúc. Một vòng tính xong khi quyền đi quay lại người đứng trước hay chính người vừa đi trong thứ tự lượt. Vòng đầu là 1. (quyết định của Claude)
- **BR-CN17-02**: "Đổi chủ đất" là mọi lần một ô có chủ mới: mua, đấu giá, giao dịch, chia tài sản khi phá sản. Lô về vô chủ không tính. (quyết định của Claude)
- **BR-CN17-03**: Số đo chỉ nằm trên máy đang đo; người đo bấm mới chép ra. (quyết định của Claude)
- **BR-CN17-04**: Phản hồi trước khi máy chủ trả lời chỉ là hình thức chờ (nút, xúc xắc lắc). Không đoán mặt xúc xắc, tiền hay chỗ đứng. (quyết định của Claude)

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

- `apps/web/src/load.ts` (mới, DY-10): các gói tải sau màn đầu (`Game`, SDK Colyseus, three, cảnh 3D) và thứ tự tải ngầm. `App.tsx` chỉ còn chọn màn; mọi thứ trong phòng ở `Game.tsx`.
- `index.html` vẽ sẵn nền và tên game, khai tải sớm font và ảnh nhân vật chính; `Splash` trong `Home.tsx` giống hệt phần đó để không chớp.
- `apps/web/src/net/auth.ts` dùng `@supabase/auth-js`, giữ khoá lưu phiên của `supabase-js`.
- `board/parts.ts` (mới, DY-12): gộp ba phần của một mẫu GLB thành một hình, một vật liệu chung (`SOLID`, bản đục lưới `FADED`), phần tự sáng nằm ở thuộc tính đỉnh `aGlow`.
- `board/rest.ts` (mới, DY-12): `moved()` báo có vật đang chuyển động; `ShadowCache` giữ bóng khi chỉ camera chuyển động; `useSettled` đặt nhãn khi camera đã dừng.
- DY-31: `SOLID_ROW`, `FADED_ROW`, `ROW_SHADOW` cho vật vẽ gộp; `painted` gộp nhiều hình khác màu thành một; `Rows` trong `Buildings.tsx` vẽ nhà con của cả khu, nhà che quân đánh dấu bằng `aFade`; `sharpness` tính độ nét theo mức hình và màn hình.
- `board/pace.ts` (mới, DY-12), thuần: xét nhịp vẽ để hạ mức hình. Mức 1,5 là bước đệm: bỏ quầng sáng, giữ độ nét (DY-15; trước đó thì ngược lại). Dưới mức 2 thì viền làm mịn bằng FXAA thay cho khử răng cưa 4 mẫu.
- `board/Effects.tsx`: cảnh, quầng sáng và chỉnh màu gộp ít lượt vẽ hơn chuỗi của three; đèn cột là vệt sáng vẽ sẵn thay cho 8 đèn điểm.
- `useSame.ts` (mới, DY-12): giữ đối tượng cũ khi trạng thái mới có cùng nội dung, để `Board` khỏi dựng lại.
- `board/warm.ts` (mới): biên dịch vật liệu trước khi hiện; `board/Spares.tsx` (mới): bản ẩn của những thứ giữa ván mới hiện; `TileText.tsx` vẽ sẵn cả hai tấm chữ.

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
`@supabase/auth-js` 2.121.0 thay `@supabase/supabase-js` ở `apps/web`: chỉ dùng phần đăng nhập.

### 7.8 Chỗ dễ sai
- Một gói khác import three thì gói màn đầu nặng lại: xem kích thước file sau build.
- Khung bị trễ khi tab ẩn lúc đang đo: bỏ khung đó, không tính là giật.
- Đổi mức hình là đổi chương trình vẽ của mọi vật: phải ngừng vẽ, biên dịch ngầm rồi mới vẽ tiếp; khung đã xếp hàng cũng phải giữ lại (`Warm`).
- Thứ mới thêm vào cảnh giữa ván thì thêm bản ẩn vào `Spares`, hoặc dùng `useCompiled` nếu là mô hình tải sau.
- Vật nào chuyển động trên bàn thì phải gọi `moved()` ở mỗi khung, không thì bóng của nó đứng yên trong lúc camera bay.
- `imagesizes` trong `index.html` phải trùng `SIZES` ở `Portrait.tsx`, lệch thì ảnh bị tải hai lần.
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
- 29-12-2026: thêm AC-27, AC-28 theo số đo chủ dự án gửi từ điện thoại Android (384 × 742, vẽ ở 2, đồ họa cao, đảo thường, 22 công trình): 14,1 FPS, p95 102,4 ms, 94 lệnh vẽ, 457.925 tam giác. AC-07 chưa đạt. Đo trên Intel HD 530, cùng cỡ khung, một khung tính cả chờ GPU, trước → sau:
  - Đảo thường 38 → 30 ms; riêng đáy biển 12,8 → 3,6 ms (trước đó tô kín màn hình rồi mới bị đảo đè lên).
  - Đảo bay 50 → 40 ms; riêng mây 18,4 → 8,3 ms.
  - Phần còn lại chia đều, không còn vật nào ngốn riêng: bóng đổ khoảng 4 ms, phản chiếu 3 ms, vật trong suốt 8 ms ở đảo thường, tính đỉnh 5 ms (đảo bay 7 ms). Vẽ ở 1,5 thay cho 2 thì còn 21 ms (đảo bay 28 ms).
- 26-12-2026 · DY-47: game không tự hạ mức hình nữa; sửa AC-15, AC-18, AC-19, AC-22, AC-26.
- 26-12-2026 (DY-43): thêm AC-25, AC-26, sửa AC-15. Bàn chưa có nhà, mức hình thấp nhất, CPU chậm 4 lần, bàn xoay, hai lượt xen kẽ, trước → sau: lệnh vẽ 117 → 79; CPU mỗi khung 21,2 và 20,2 → 19,7 và 18,8 ms, tức bớt khoảng 7%; 39,6 và 43,9 → 44,0 và 45,8 FPS. Phần còn lại chủ yếu là trình duyệt chuyển lệnh sang GPU. Chưa đo trên điện thoại thật.
- 26-12-2026 (DY-43): thêm AC-23, AC-24. Khung điện thoại 390 × 844, Intel HD 530, từ lúc vào phòng, trước → sau:
  - Trang đứng chờ GPU 1,0–1,1 → 0–0,2 giây; nhịp dài nhất 0,56–0,65 → 0,13–0,29 giây; tổng nhịp dài 2,1–2,4 → 0,8–1,4 giây (ba lượt). CPU chậm 4 lần: nhịp dài nhất 0,84 → 0,47–0,50 giây, tổng gần như không đổi.
  - Nguyên nhân: biên dịch ngầm trước đây chỉ cho lần vẽ ra màn hình. Ảnh phản chiếu, bóng đổ và bóng chân nhà vẽ vào ảnh trung gian, cần chương trình khác, nên three biên dịch ngay lúc vẽ.
  - Ba gói hình 3.622 → 2.899 KB (thị trấn 2.419 → 1.706): gộp đỉnh trùng, xếp lại rồi ghi phần chênh trước khi gzip. So từng góc tam giác với gói cũ: màu, pháp tuyến y hệt, vị trí lệch tối đa 0,005% cỡ mẫu.
  - Chưa đo trên điện thoại thật (AC-07).
- 25-12-2026 (DY-31): thêm AC-20, AC-21, AC-22, sửa AC-17, AC-18. Đo trên Intel HD 530, trình duyệt chạy 120 Hz, bàn đủ 22 nhà, trước → sau:
  - Máy tính 1920 × 953: lúc tung và quân đi 40 → 54 FPS, kéo bàn 53 → 67, lệnh vẽ lúc tung 89 → 50.
  - Khung điện thoại 390 × 844, CPU chậm 4 lần: lúc tung 36 → 42 FPS, kéo bàn 50 → 56, lệnh vẽ 76 → 42.
  - Để yên: 20 khung mỗi giây → 30, đều nhịp; CPU khung điện thoại 48% → 64% vì vẽ nhiều khung hơn, máy tính 6% → 8%.
  - Số "sau" ở mức hình 1 (máy tự hạ khi đo). Giữ mức 2 thì lúc tung là 48 FPS (máy tính) và 40 FPS (khung điện thoại).
  - Đã thử và bỏ: đổi sang vật liệu Lambert (nhanh hơn chừng 1 ms, đổi ánh sáng). Khử răng cưa 4 mẫu tốn chừng 5 ms mỗi khung, vẫn giữ vì bỏ thì viền răng cưa.
  - Còn lại: lúc mở bàn có một nhịp dài 0,8 giây ở CPU chậm 4 lần (dựng hình của đảo và bàn), nằm sau màn chờ. Chưa đo trên điện thoại thật (AC-07).
- 25-12-2026 (DY-27): AC-17 chỉ còn đòi "để yên không vẽ" khi giảm chuyển động hoặc ở mức thấp nhất, vì cảnh quanh đảo chuyển động liên tục.
- 24-12-2026 (DY-17): AC-17, 18, 19 theo bàn 40 ô. Bàn mới không có quầng sáng nên bỏ mức 1,5: ba mức là đủ nét, bớt điểm ảnh, bỏ bóng
- 24-12-2026 (DY-15): thêm AC-19, sửa AC-18: bỏ quầng sáng trước, giảm độ nét sau. Đo trên Intel HD 530, 390 × 844, bàn đủ 15 nhà, một khung tính cả chờ GPU (lấy giữa): đủ hình 32 ms; mức 1,5 mới (nét gấp đôi, không quầng sáng) 21 ms, cũ 15 ms; mức 1 mới (nét 1,6) 15 ms, cũ (nét 1,25) 11 ms. Mức đã nhớ theo cách chia cũ bị bỏ qua. Chưa đo trên điện thoại thật.
- 23-12-2026: sửa AC-18 theo số đo chủ dự án gửi từ bản thật:
  - Điện thoại Android (384 × 742): 60,1 FPS, p95 18,2 ms, không mất ngữ cảnh. Phần 10 giây của AC-07 đạt; còn chờ Đo 30 phút.
  - PC (1920 × 953): 29,1 FPS, p95 50,0 ms, không được hạ mức vì màn hình 60 Hz hụt nhịp cho đúng 33,3 ms, dưới ngưỡng 34 ms. Hạ mức cũng không giúp: phần nặng là khử răng cưa 4 mẫu trên ảnh trung gian (một khung 33,3 → 14,4 ms khi bỏ). Sau khi sửa, đo ở cùng cỡ màn hình trên Intel HD 530: 30 → 74–76 FPS.
  - Bảng đo đếm công trình theo ô (15, trước ghi 45) và ghi thêm mức hình.
- 23-12-2026 (DY-12): thêm AC-17, AC-18. Đo trên GPU Intel HD 530, khung 390 × 844 ở độ nét gấp đôi, bàn đủ 15 nhà, trước → sau:
  - Một khung lúc xoay bàn, tính cả chờ GPU: mức 2 là 47 → 21 ms, mức 1 là 22 → 10 ms; CPU chậm 4 lần ở mức 1 là 36 → 17 ms. Lệnh vẽ mỗi khung 197 → 69 (tính cả bóng).
  - Trong ván, CPU chậm 4 lần, khoá mức 2: JavaScript mỗi khung khoảng 50 → 27–35 ms. Tổng nhịp dài trong 20 giây (tự hạ mức): 2,5–3,5 → 0,9–1,7 giây, 3 lượt trước và 4 lượt sau. Nhịp dài nhất vẫn khoảng 0,4–0,5 giây, chưa giảm.
  - Dựng ảnh phản chiếu lúc mở bàn: 0,84 → 0,53 giây (CPU chậm 4 lần).
  - Đo hai người chơi trên cùng một máy thì sai: hai trang giành nhau một GPU, trang nhẹ hơn lại vẽ nhiều khung hơn. Phải chặn bàn 3D ở trang kia.
  - Sửa nhận định ở DY-10 rằng tính lại bóng khi cần không đáng làm: thời gian GPU đúng là ít, nhưng bóng chiếm 85 trong 197 lệnh vẽ, tức là tải của CPU.
  - Không làm service worker: file đã được trình duyệt giữ một năm theo mã băm, thêm nó chỉ thêm nguy cơ người chơi kẹt ở bản cũ. Chưa đo trên điện thoại thật (AC-07).
- 23-12-2026 (DY-11): thêm AC-16; AC-14 đổi theo cốc xóc. Độ trễ khi bấm, CPU chậm 4 lần, bản trước → bản này (lấy giữa, hai lượt): mở bảng 32 → 24–32 ms, nút góc nhìn 64–72 → 48–64 ms, chạm ô 56–64 → 32–40 ms. Vòng xoay quay theo 12 nấc: quay liền mạch làm bàn 3D mở chậm gần gấp đôi khi vẽ bằng CPU (2,7 → 1,8 giây, trung bình 9 lượt).
- 23-12-2026 (DY-10): thêm AC-13, AC-14, AC-15. Đo trước và sau trên máy giả lập điện thoại yếu (390 × 844, 1,6 Mbps, trễ 150 ms, CPU chậm 4 lần):
  - Màn đăng nhập, 3 lượt, lấy giữa: hình đầu 1,9 → 0,9 giây; LCP 4,3 → 2,3 giây; JavaScript của màn đầu 208 → 99 KB sau nén.
  - Bấm Tung (trễ mạng thêm 240 ms cả đi lẫn về): nút đổi sau 425–650 → 5–36 ms.
  - Trong ván: không còn lần biên dịch nào quá 20 ms, đo ở cả ba mức hình (trước đó mỗi lần hạ mức đứng hình 500–950 ms). Bóng đổ chỉ chiếm 8% thời gian vẽ nên không làm "tính lại bóng khi cần".
  - Còn lại: lúc dựng bàn và vài giây đầu ván vẫn có nhịp dài 0,3–0,9 giây ở mức CPU chậm 4 lần, không phải do biên dịch. Tổng thời gian nhịp dài trong ván chưa giảm rõ so với trước. Chưa đo trên điện thoại thật (AC-07).
- 23-12-2026: Tạo spec.
- 23-12-2026: Đo sau khi làm: JS trước màn đầu 136 KB sau nén (AC-05); bàn đầy 70 lệnh vẽ (AC-06); máy tính phát triển 93 FPS, p95 15,9 ms (AC-08). AC-07 chờ chủ dự án đo trên điện thoại.
- 25-12-2026: Hạ xuống mức thấp nhất không còn làm bàn trắng trong lúc biên dịch: giữ khung cũ, biên dịch xong mới đổi độ nét (AC-18). Máy chậm vẫn dựng bóng cách khung. Thấy khi làm CN-31.
- 25-12-2026 (CN-33): AC-17 ghi rõ là của hình cũ; trần của hình mới ở CN-33/AC-06.
