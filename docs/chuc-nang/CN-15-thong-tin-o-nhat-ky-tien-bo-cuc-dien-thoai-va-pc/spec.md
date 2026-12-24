# CN-15 · Thông tin ô, nhật ký tiền, bố cục điện thoại và PC: Spec

> Wiki: ../../wiki.md › CN-15 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi state công khai, `SaveData`; chạm rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, người chơi chạm một ô là biết của ai, giá, thuê bao nhiêu và mình còn bao nhiêu CR nếu mua, xây hay phải trả. Mọi khoản tiền có trong nhật ký kèm lý do. Trên điện thoại dọc, nút hành động nằm sát đáy màn hình, không phải cuộn để tung xúc xắc.
- **Nguồn:** YC-30, YC-31, YC-32; BR-03, BR-08, BR-10
- **Phụ thuộc:** CN-04; dùng lại CN-05 (`checkBuild`), CN-08 (thế chấp), CN-10 (bản lưu), CN-20 (huy hiệu nhân vật)
- **Không làm:**
  - Tiền bay, chân dung, huy hiệu 3D hiện khi chốt đấu giá: CN-14.
  - Hoạt ảnh xúc xắc và quân đi: CN-19 (sẽ đọc cùng tùy chọn giảm chuyển động).
  - Xây, thế chấp ngay trong bảng thông tin ô: vẫn ở mục Xây và Tài sản.
  - Nhật ký đầy đủ từ đầu ván: chỉ giữ 100 dòng gần nhất.

## 2. Luồng chính
1. Kinh chạm ô 08 trên bàn (hoặc chọn trong danh sách ô): viền ô sáng, bảng thông tin ô hiện ra.
2. Kinh tung, mua, trả thuê: mỗi khoản thêm một dòng nhật ký ở mọi trang.
3. Trên điện thoại, phần dưới bàn có ba thẻ Ván chơi, Tài sản, Nhật ký; nút hành động luôn ở đáy.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-15/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Ô 09 Quán Bún Quát vô chủ, mình có 1.500 CR, rồi 100 CR | `tileInfo` ô 09 | Giá 120, thuê 8, sau nâng cấp 40; mua thì còn 1.380. Có 100 CR: mua thì còn −20 (thiếu 20) | YC-30 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Mình đủ Phố Ăn Vặt (06, 08, 09), ô 09 chưa có nhà | `tileInfo` ô 09; rồi ô 09 có 5 cấp | Thuê hiện tại 16 (gấp đôi), thêm một cấp thì 40, phí xây 50. Khách sạn: thuê 450, không còn nâng cấp | YC-30 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Ô 14 của Muc có 2 nhà; bến xe 05 của Muc, Muc có một bến | `tileInfo` của Kinh có 300 CR | Ô 14: thuê 180, thêm một cấp thì 375, trả thuê thì còn 120. Ô 05: thuê 25, có 2 bến thì 50 | YC-30, YC-71 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Nhật ký có 100 dòng, dòng cuối số 100 | Thêm một dòng rồi lưu, dựng lại ván | Còn 100 dòng, dòng cuối số 101, dòng cũ nhất số 2; dựng lại giống hệt | YC-31, BR-08 | Unit | Pass (22-12-2026) |
| AC-05 | Chính | Hai người chơi trên PC | Bấm vào ô 09 trên bàn | Thông tin ô có "Quán Bún Quát", "Chưa ai mua", "120 CR", câu "Ngon, nhưng đừng hỏi thêm rau" | YC-30, YC-67 | E2E | Pass (24-12-2026) |
| AC-06 | Chính | Một người vừa mua lô | Nhìn nhật ký ở cả hai trang | Cùng một dòng "<tên> mua <lô>" với "−<giá> CR" | YC-31, BR-08 | E2E | Pass (22-12-2026) |
| AC-07 | Chính | Màn hình 390 × 844, đang chơi | Mở trang, không cuộn | Nút tung nằm trọn trong 1/4 dưới màn hình; bàn thấy đủ, không có thanh cuộn ngang; bấm "Nhật ký" thì thấy nhật ký, nút tung vẫn còn đó | YC-31 | E2E | Pass (22-12-2026) |
| AC-08 | Trạng thái | Chạy nhiều ván ngẫu nhiên có thuê, thẻ, phạt, mua lại, xây, bán, giao dịch, phá sản | Cộng mọi dòng nhật ký theo người | Tiền đầu ván của người đó cộng các khoản nhận trừ các khoản trả đúng bằng CR của từng người sau mỗi lệnh | BR-08 | Không (Demo) | |
| AC-09 | Trạng thái | Quân bị đưa ra ô 10 vì ô 30, đôi lần ba hay thẻ "Quên đóng cước" | Nhìn nhật ký | Có dòng ghi lý do, 0 CR | BR-08 | Không (Demo) | |
| AC-10 | Trạng thái | Mình ở bước `build` hoặc `festival` | Nhìn bàn | Bước `build`: chỉ ô đang đứng có viền sáng. Bước `festival`: mọi ô đất của mình có viền sáng. Xong thì tắt | YC-30 | Không (Demo) | |
| AC-11 | Trạng thái | Đã xoay, phóng bàn | Bấm "Toàn bàn" | Bàn về góc ban đầu, vừa khung | YC-31 | Không (Demo) | Pass (22-12-2026) |
| AC-12 | Trạng thái | Bật "Giảm chuyển động", hoặc hệ điều hành đang bật | Chọn ô, xoay bàn | Viền sáng ngay không có nhịp, bàn dừng ngay khi thả tay; tải lại trang vẫn nhớ lựa chọn | YC-31, YC-32, BR-10 | Không (Demo) | Pass (22-12-2026) |
| AC-13 | Trạng thái | Kinh (Lụa) có ô 11 | Nhìn bàn | Nhãn ô 11 có huy hiệu tam giác của Kinh cạnh chữ, chữ không có quầng sáng | YC-32, BR-10 | Không (Demo) | Pass (22-12-2026) |
| AC-14 | Ngoại lệ | Kéo để xoay bàn, thả tay trên một ô |  | Không chọn ô đó | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-15 | Trạng thái | Điện thoại dọc, bàn nhỏ | Nhìn nhãn ô | Nhãn là số ô hai chữ số, không đè nhau; phóng to thì hiện tên | YC-31, YC-32 | Không (Demo) | Pass (22-12-2026) |
| AC-16 | Trạng thái | Điện thoại dọc, đang ở bước mua, xây, mua lại, có đề nghị giao dịch, có phiếu, hay ván tạm dừng | Đang ở thẻ bất kỳ | Phần cần trả lời vẫn hiện, không nằm trong thẻ bị ẩn | YC-31 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN15-01**: Mỗi dòng nhật ký là một khoản chuyển từ một bên sang một bên; ngân hàng là bên trống. Dòng 0 CR chỉ dùng cho việc đổi vị trí và rời ván. (nguồn: BR-08)
- **BR-CN15-02**: Số tiền trong bảng thông tin ô lấy từ hàm luật mà máy chủ dùng, không tính riêng ở web. (nguồn: BR-04)
- **BR-CN15-03**: Thứ đang chờ người chơi trả lời không bao giờ nằm trong thẻ bị ẩn. (nguồn: YC-31)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN15-L1**: Bảng thông tin ô thêm câu đùa của ô, giá mua lại và "Đang có hội chợ"; bỏ mọi chữ thế chấp. (nguồn: YC-67, YC-70, YC-76)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bảng thông tin ô | Mọi người trong phòng | Tên, khu, chủ, giá, bảng thuê, thuê hiện tại, sau nâng cấp, số dư sau giao dịch | Đóng; chọn ô khác bằng danh sách | AC-01, 02, 03, 05 |
| Nhật ký | Khi đang chơi, kết thúc | Dòng mới nhất trên cùng; khoản của mình có dấu + hoặc − | | AC-06, 08, 09 |
| Đáy cột (PC) hay đáy màn hình (điện thoại) | Người đang chơi | Nút của lượt, đấu giá, trả lời giao dịch, dòng nợ | Tung, Mua, Kết thúc lượt… | AC-07, 16 |
| Góc bàn | Mọi người | | Toàn bàn, Giảm chuyển động | AC-11, 12 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-31 | Nhật ký lưu ở đâu | Trong state của ván, 100 dòng gần nhất: tải lại hay vào từ máy khác vẫn thấy. Không tính ở trình duyệt vì tải lại là mất (quyết định của Claude) |
| YC-31 | Các dòng "gần nhất" (thuê, thẻ, phí…) hiện có | Giữ nguyên chữ vì các CN trước nghiệm thu theo chúng, chuyển vào phần Nhật ký (quyết định của Claude) |
| YC-31 | Màn hình dọc chia thế nào | Bàn phần trên, dưới là ba thẻ, đáy là nút hành động. PC vẫn một cột bên, không có thẻ (quyết định của Claude) |
| YC-30 | "Số dư sau giao dịch" với ô của người khác | Số CR còn lại nếu phải trả thuê hiện tại (quyết định của Claude) |
| YC-30 | Ô vô chủ có "thuê hiện tại" không | Ghi thuê khi chưa có nhà (quyết định của Claude) |
| YC-30 | Màu tô ô xây được | Xanh lá `#7CFF6B`, vì bốn màu nhân vật và năm màu khu đã dùng hết màu còn lại (quyết định của Claude) |
| AC-15 | Tên ô đè nhau trên bàn nhỏ | Hiện số ô khi bàn thu nhỏ (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở: bố cục theo mục 1 "Ra quyết định" của thiết kế gốc.

### 7.1 Gói, tầng, chiều phụ thuộc
- `packages/rules/src/info.ts` (mới): `tileInfo`.
- `packages/protocol/src/index.ts`: `LogEntry`, `GameSnapshot.log`; `PROTOCOL_VERSION = 14`.
- `apps/server/src/log.ts` (mới): `addLog`. Sửa `state.ts`, `save.ts`, `GameRoom.ts`.
- `apps/web/src/TilePanel.tsx`, `LogPanel.tsx`, `settings.ts`, `board/View.tsx`, `board/Labels.tsx` (mới). Sửa `App.tsx`, `board/Board.tsx`, `index.css`, `index.html`.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
Không có lệnh mới.

### 7.3 Luật (`packages/rules`)
`tileInfo({ tile, me, credits, owners, levels, mortgaged })` trả `{ owner, price, level, mortgaged, rent, nextRent, deal }`; `nextRent` là `null` khi không nâng được; `deal` là `{ kind: 'buy' | 'build' | 'rent', amount, after } | null`. Ô không mua được trả `null`.

### 7.4 State và lưu trữ
- `log: { seq, from, to, amount, reason, tile }[]`, tối đa `LOG_LIMIT = 100`; `tile` −1 là không gắn ô. `reason`: `salary`, `buy`, `auction`, `rent`, `fee`, `card`, `signal`, `build`, `sell`, `mortgage`, `unmortgage`, `trade`, `bankrupt`, `surrender`, `removed`, `transfer`, `triple-double`.
- `SAVE_VERSION = 5`; đọc được bản 3 và 4.

### 7.5 Quyền và chống trùng
Nhật ký ghi trong cùng lệnh làm đổi tiền, nên lưu và hoàn tác cùng ván.

### 7.6 Giao diện và 3D
- `data-testid`: `tile-info`, `tile-select`, `tile-close`, `log`, `log-row`, `tab-play`, `tab-assets`, `tab-log`, `fit-board`, `reduce-motion`, `actions`.
- Thẻ chỉ có ở màn hình dọc hẹp (CSS); PC hiện mọi phần.
- Camera tự tính độ phóng cho vừa khung. Viền ô vẽ bằng mặt phẳng mỏng, `frameloop="demand"` vẫn giữ: chỉ vẽ liên tục trong nhịp sáng 0,4 giây.

### 7.7 Thư viện mới
Không có.

### 7.8 Chỗ dễ sai
- Nhãn `Html` của drei: mỗi nhãn một gốc React, nhãn đầu ("Nhận lương") hay mất lần vẽ đầu, có sẵn từ trước CN-15. Thay bằng một lớp HTML (`Labels.tsx`) đặt vị trí trước mỗi khung vẽ.
- Quán tính của OrbitControls còn chạy sau khi đặt lại camera: phải xoá trước khi về góc đầu.
- `applySnapshot` chép mảng giá trị đơn; mảng `log` chứa đối tượng nên phải dựng lại từng dòng.
- `100vh` trên điện thoại tính cả thanh địa chỉ: dùng `100dvh`.
- Trả nợ, chủ nợ nhận tài sản phá sản, giao dịch hai chiều CR: dễ sót khoản.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: `rentOf`, `checkBuild`, `BUILD_COST`, `Badge`, `tilePlacement`, `applySnapshot`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/protocol/src/index.ts, apps/server/src/{GameRoom,state,save}.ts, apps/web/src/App.tsx, board/Board.tsx, index.css
- Vùng ảnh hưởng: 10 file, 6 module (protocol, GameRoom, state, save, App, board)
- CN bị ảnh hưởng: CN-02 … CN-12, CN-20 (nơi đổi CR, vị trí các nút)
- Vùng dùng chung: GameSnapshot, PROTOCOL_VERSION, SaveData, data-testid
- Contract: đổi state công khai (14), SaveData (5, đọc được 3 và 4)
- Test sẽ chạy: apps/server/src/*.test.ts, apps/web/e2e/*.spec.ts
- Đo bằng: Grep (mọi chỗ gán `credits`, `position` trong GameRoom.ts)
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Ghi nhật ký ở mọi chỗ đổi CR | `GameRoom.ts:653` … `:1251` (18 chỗ) | Cao | AC-08 chạy nhiều ván ngẫu nhiên |
| Xếp lại cột bên | `App.tsx` phần `aside` | Vừa | Giữ `data-testid`; chạy cả bộ e2e |
| `SAVE_VERSION = 5` | `save.ts` | Vừa | AC-04 |

## 9. Lịch sử thay đổi
- 23-12-2026 (DY-09, CN-25): không còn ba thẻ Chơi, Tài sản, Nhật ký. AC-07: nút "Nhật ký" mở bảng trong thẻ đáy, danh sách đối thủ vẫn thấy ở trên. AC-15: số và tên ô in thẳng trên bàn 3D, lớp nhãn HTML trong suốt cho trình đọc màn hình.
- 22-12-2026: Tạo spec.
- 22-12-2026: Làm xong. AC-09 bỏ "hay thẻ" vì bộ thẻ không có lá đổi vị trí. Nhãn ô chuyển từ `Html` của drei sang lớp HTML riêng (mục 7.1, 7.8). Trên điện thoại, thẻ Nhật ký ẩn bảng thông tin ô; mắc nợ thì tự mở thẻ Tài sản.
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-02, AC-03, AC-05, AC-08, AC-09, AC-10, AC-16. Thêm mục 4.1.
- 24-12-2026 · sửa AC-04: bỏ ý bản lưu 4, vì bản lưu của bàn 24 ô không dựng lại được nữa (CN-26/AC-24, DY-18).
- 24-12-2026 · DY-26: thuê cấp cao giảm 25%; sửa AC-02, AC-03.
