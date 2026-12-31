# CN-42 · Map Tết: bàn chữ U, cảnh theo ngày và năm luật đầu xuân: Spec

> Wiki: ../../wiki.md › CN-42 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi luật, giao thức và hình bàn)

## 1. Mục tiêu và phạm vi
Vòng 21 chủ phòng có thêm lựa chọn thứ ba: về làng ăn Tết. Bàn xếp lại thành chữ U mở về phía đình, mỗi vòng là một ngày Tết, cảnh và luật đi cùng nhau: 28 treo đèn thì cả làng góp tiền, giao thừa thì mừng tuổi, từ mùng Một lân mới ra sân.
- **Nguồn:** YC-192 → YC-198, YC-206 → YC-209; BR-01, BR-02, BR-03, BR-08, BR-10, BR-12, BR-13, BR-14
- **Phụ thuộc:** CN-26 (bàn 40 ô), CN-32 (bộ hình v2), CN-37 (rồng thưởng), CN-38 (trộm, bão, vali, bà con thương, hàng đợi cảnh), CN-39 (đảo đổi hình ở vòng 21), CN-40 (ma), CN-41 (bước chủ phòng chọn)
- **Không làm:** hòm công đức có số tiền và trả lại, tảo mộ, xông đất, kiêng đòi nợ, chúc Tết giảm thuê, đập niêu, rước kiệu tăng thuê (CN-43); đổi map sau khi đã chọn; mua đất ở đường múa lân.

## 2. Luồng chính
1. Vòng 20 rồng gầm, báo vòng sau bàn đổi hình (như cũ).
2. Vòng 21 cả bàn chờ chủ phòng chọn một trong ba. Quá 20 giây thì máy chọn ngẫu nhiên.
3. Chọn Tết: các ô bay lên rồi xếp thành chữ U, phố cổ và đình hiện ra. Đất, nhà, quân ở ô nào vẫn ở ô đó. Trộm và tin bão biến mất.
4. Mỗi lần sang vòng là sang một ngày: cảnh đổi trước, rồi tới tiền của ngày đó.
5. Đi hết chữ U, quân qua đường trước đình về ô 00: nhận lương, rồi dâng lễ.

| Vòng | Ngày | Cảnh | Luật của CN này |
| --- | --- | --- | --- |
| 21 | 25 tháng Chạp | Dọn mộ, quét sân đình; chưa có đèn, cờ, hoa | không |
| 22 | 28 tháng Chạp | Treo đèn, cờ; chợ hoa, gói bánh, ông đồ | Mỗi người góp 50 CR |
| 23 | 30 Tết | Đêm; nấu bánh, mâm cúng, đếm ngược, pháo hoa | Mỗi người được 500 CR |
| 24 | Mùng Một | Lân, sư tử, rồng, trống ra sân | Từ đây mỗi vòng: lân vào một nhà (20 CR), một người được lì xì (50 CR) |
| 25, 26 | Mùng Hai, mùng Ba | Khách đi chúc Tết, đánh đu | như trên |
| 27 | Mùng Bảy | Hạ nêu, dàn niêu, rối nước, cờ hội | như trên |
| 28, 29 | Hội xuân | Như mùng Bảy, nêu đã hạ, không còn dàn niêu | như trên |
| 30 | Rằm tháng Giêng | Đêm trăng, hoa đăng, rước kiệu | như trên |
| 31 trở đi | Hội xuân | như vòng 28 | như trên |

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-42/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Map Tết | Đi hết một vòng; đi từ ô 38 thêm 3 ô | 40 ô, thứ tự 00 tới 39 như bàn đầu; tới ô 01 và có lương | YC-193 | Unit | Pass (31-12-2026) |
| AC-02 | Chính | Vòng 20, có trộm, có tin bão; Kính có khách sạn ở ô 01, vali ở ô 07 | Sang vòng 21, chủ phòng gửi `pickIsle` với `tet` | `isle` là `tet`; chủ đất, cấp nhà, vị trí quân, vali giữ nguyên; trộm và tin bão mất; nhật ký một dòng `tet`; người mở vòng có 55 giây | YC-192, YC-193, YC-206 | Unit | Pass (31-12-2026) |
| AC-03 | Quyền | Vòng 21 đang chờ chọn | Người không phải chủ phòng chọn `tet`; chủ phòng chọn lại sau khi đã chọn | `not-host`; `no-isle` | YC-192 | Không (Demo) | Pass (31-12-2026), chạy thử lệnh trên máy chủ |
| AC-04 | Chính | Map Tết | Hỏi ngày của các vòng 21 tới 31 và 40 | Đúng bảng ở mục 2; vòng 23 và 30 là đêm; lân chỉ có từ vòng 24; nêu còn tới hết vòng 26 | YC-209 | Unit | Pass (31-12-2026) |
| AC-05 | Chính | Map Tết, vòng 21; Kính 1.000 CR, Mực 30 CR, Lửa đã cháy túi | Sang vòng 22, rồi vòng 23 | Kính còn 950, Mực còn 0 và không mang nợ, Lửa không bị thu; mỗi người góp một dòng `lanterns`. Vòng 23 không thu nữa | YC-208 | Unit | Pass (31-12-2026) |
| AC-06 | Chính | Map Tết, vòng 22; Lửa đã cháy túi | Sang vòng 23, rồi vòng 24 | Mỗi người còn chơi +500 CR, Lửa không; một dòng `new-year` 500; vòng 24 không có nữa | YC-195 | Unit | Pass (31-12-2026) |
| AC-07 | Chính | Map Tết, Kính ở ô 39 có 100 CR | Tung ra 3 | Tới ô 02, còn 300 CR: +250 `salary` rồi −50 `offering` | YC-196 | Unit | Pass (31-12-2026) |
| AC-08 | Chính | Map Tết | Lá thẻ đưa qua ô 00; dừng đúng ô 00; lá thẻ lùi qua ô 00; map khác đi qua ô 00 | Hai cách đầu có lương và dâng lễ 50; hai cách sau không dâng lễ | YC-196 | Unit | Pass (31-12-2026) |
| AC-09 | Chính | Map Tết; Mực có nhà ở ô 06 và còn 12 CR, không ai khác có nhà | Sang vòng 23; sang vòng 24; Kính vào ô 06 | Vòng 23 lân chưa tới. Vòng 24 Mực còn 12 CR trừ hết thành 0, không nợ, nhật ký `lion` 12 ở ô 06. Kính trả đúng tiền thuê thường | YC-197 | Unit | Pass (31-12-2026) |
| AC-10 | Chính | Map Tết, vòng 24, cả bàn chưa có nhà; ba ô có nhà của hai người | Sang vòng 25 | Chưa có nhà: lân ở sân, không ai mất tiền. Có nhà: đúng một ô trong ba, chủ ô đó −20 CR | YC-197 | Unit | Pass (31-12-2026) |
| AC-11 | Chính | Map Tết, một người đã cháy túi | Sang vòng 23, 24, 25 | Vòng 23 không có lì xì; vòng 24 và 25 mỗi vòng đúng một người còn chơi +50 CR, một dòng `lucky` | YC-198 | Unit | Pass (31-12-2026) |
| AC-12 | Chính | Map Tết, có nhà ở khắp bàn | Qua các vòng 22 tới 60 | Không có dòng `spray`, `tribute`, `thief`, `rob`, `storm-warn`, `storm`; không ai bị hỏi góp cống. Vòng 27, 37 vẫn có `kin`; ma vẫn ám và hù như cũ, ô 39 và ô 00 là hai ô sát nhau | YC-206 | Unit | Pass (31-12-2026) |
| AC-13 | Chính | Map Tết, có vali ở ô 07 | Kính đi ngang ô 07 | Phần thưởng cùng bảng với vali; thẻ báo và nhật ký ghi "cành lộc", không có chữ "vali" | YC-207 | Unit | Pass (31-12-2026) |
| AC-14 | Chính | Map Tết | Xếp bàn | 40 ô không đè nhau; ô 00 tới 13 ở cánh phải, 14 tới 26 vòng đáy, 27 tới 39 cánh trái; ô 00 và ô 39 ở hai đầu gần đình; giữa hai đầu không có ô nào; quân, nhà, huy hiệu nằm trong đúng ô của nó | YC-193 | Unit | Pass (31-12-2026) |
| AC-15 | Chính | Quân ở ô 39 | Đi sang ô 00 | Quân qua đường trước đình, không cắt ngang sân hội; các bước khác đi từng ô | YC-193 | Unit | Pass (31-12-2026) |
| AC-16 | Chính | Hai trạng thái liền nhau: vừa chọn Tết; sang vòng 22, 23, 24 | Xếp cảnh | Cảnh xếp lại bàn chạy trước, bàn giữ hình cũ tới lúc các ô bay lên. Vòng 22: góp tiền xong đèn mới treo. Vòng 23: pháo hoa rồi tiền mới cộng. Vòng 24: lân tới nhà rồi chủ mới mất 20. Cảnh ngày mới không hiện trước cảnh của nó | YC-208, YC-209 | Unit | Pass (31-12-2026) |
| AC-17 | Chính | Hai trang điện thoại dọc, vòng 20 | Sang vòng 21, chủ phòng chọn "Về làng ăn Tết"; chạm ô 20 ở đáy chữ U | Cả hai thấy thẻ "Cả làng về ăn Tết"; bàn chữ U nằm trọn trong màn; thẻ thông tin đúng ô 20 | YC-192, YC-193, YC-194 | E2E | Pass (31-12-2026) |
| AC-18 | Chính | Hai trang, map Tết, vòng 21 | Sang vòng 22, 23, 24 | Lần lượt thấy thẻ "Bắc lồng đèn, mỗi nhà góp 50 CR", "Giao thừa, mỗi nhà được 500 CR", "Mùng Một, lân ra sân"; số dư hai trang khớp nhau | YC-195, YC-208, YC-209 | E2E | Pass (31-12-2026) |
| AC-19 | Trạng thái | Map Tết, lần lượt bảy ngày, ba mức đồ họa, dọc và ngang | Nhìn bàn | Giống bản mẫu 3D đã duyệt: phố cổ, đình, cây đèn treo cờ, lồng đèn, sân hội, mâm tung xúc xắc. Ban đêm vẫn đọc được tên ô. Mức thấp vẫn đủ mọi vật | YC-194, YC-209 | Không (Demo) | Pass (31-12-2026), xem ảnh: Cao và Thấp đủ bảy ngày, Vừa vòng 23 và 26, dọc và ngang |
| AC-20 | Trạng thái | Bật giảm chuyển động; bộ hình cũ `?v2=0` | Chọn Tết, sang các vòng | Bàn đổi ngay sang chữ U, cảnh ngày đổi ngay; thẻ báo nói đủ. Bộ hình cũ chỉ có bàn chữ U trên nền trơn | YC-193, BR-10 | Không (Demo) | Pass (31-12-2026), xem ảnh |
| AC-21 | Trạng thái | Map Tết, vòng 24 | Tải lại trang, mất mạng rồi nối lại | Vào thẳng cảnh mùng Một, không diễn lại cảnh đã qua | YC-209, BR-12 | Không (Demo) | Pass (31-12-2026), xem ảnh |
| AC-22 | Lỗi | Gói cảnh Tết tải chậm hay tải lỗi | Chọn Tết | Bàn vẫn thành chữ U và chơi được trên nền trơn; tải xong thì cảnh hiện ra | BR-12 | Không (Demo) | Pass (31-12-2026), gói tới trễ và gói bị chặn |
| AC-23 | Trạng thái | Điện thoại thật, mùng Một nhìn toàn cảnh | Đo 30 giây bằng `?do=1` | Ghi số khung hình; không thấp hơn đảo bay trên cùng máy | YC-194 | Không (Demo) | Chưa đo điện thoại thật. Máy tính i7-6700, Intel HD 530, khung 390 × 844, bỏ khóa 60 hình (31-12-2026), Tết so với đảo bay: Cao 39,7 / 26,4 hình/giây, Vừa 53,1 / 34,6, Thấp 95,2 / 54,8; tam giác 335.573 / 894.984 (Cao, Vừa), 249.447 / 753.413 (Thấp) |
| AC-24 | Chính | Ván đã lưu ở vòng 24 trên map Tết | Máy chủ mở lại ván | Vẫn là map Tết, vẫn vòng 24 | YC-193 | Unit | Pass (31-12-2026) |
| AC-25 | Chính | Map Tết | Sang vòng 23; sang vòng 25 và 30 | Người mở vòng 23 có 53 giây; vòng 25, 30 có 45 giây, không chờ rồng | YC-195, YC-206 | Unit | Pass (31-12-2026) |

## 4. Quy tắc riêng
- **BR-CN42-01**: Thứ tự lúc sang vòng trên map Tết: góp đèn (22), giao thừa (23), lân, lì xì (từ 24), cành lộc nảy, bà con thương. (quyết định của Claude)
- **BR-CN42-02**: Mọi khoản góp thu nhiều nhất bằng số CR đang có, không mở nợ, không làm ai cháy túi. (nguồn: YC-196, YC-197, YC-208)
- **BR-CN42-03**: Có lương thì có dâng lễ, lương trước lễ sau. Vì vậy lúc dâng lễ luôn đủ 50 CR, đi một vòng còn được 200 CR. (nguồn: YC-196)
- **BR-CN42-04**: Lân chọn đều giữa các ô có nhà, không chọn theo người: ai nhiều nhà thì dễ được lân ghé hơn. Hai vòng liền có thể vào cùng một ô. (nguồn: YC-197; cách chọn là quyết định của Claude)
- **BR-CN42-05**: Ngẫu nhiên của lân và lì xì do máy chủ rút, ghi vào nhật ký kèm mã ô, người nhận; trình duyệt chỉ diễn lại. (nguồn: BR-01, BR-13)
- **BR-CN42-06**: Cảnh chỉ hiện thứ hợp với ngày đó. Nút, thẻ báo và phần Luật chơi chỉ nói luật đã có ở CN này. (nguồn: YC-209)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bảng chọn vòng 21 | Chủ phòng | Ba dòng: Bay lên trời, Chìm xuống biển, Về làng ăn Tết; mỗi dòng một câu nói được gì mất gì | Chọn rồi bấm nút xác nhận | AC-17 |
| Chờ chọn | Người khác | "… đang chọn kiểu bàn" | không | AC-17 |
| Bàn | Mọi người | Chữ U, sân hội ở giữa, đình phía trên; quân, nhà, tên ô như cũ | Chạm ô xem thẻ, xoay, phóng | AC-14, AC-17 |
| Thẻ báo | Mọi người | Mỗi sự kiện một câu, kèm số CR | không | AC-13, AC-18 |
| Ô ghi vòng | Mọi người | Thêm ngày: "Vòng 24, mùng Một" | không | AC-18 |
| Luật chơi | Mọi người | Mục Map Tết: lịch và năm luật | Mở từ menu | AC-18 |

Hình theo bản mẫu 3D map Tết (bản ngày 31-12-2026, mã nguồn ở `apps/web/mau/tetviet/`). Điện thoại dọc là khổ chính.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-208 | Tiền vào hòm công đức, mà hòm thuộc CN-43 | CN này trừ tiền và ghi "góp vào hòm công đức"; chưa giữ số tiền trong hòm, chưa trả lại. CN-43 thêm số đó (quyết định của Claude) |
| YC-209 | Sau rằm thì cảnh gì | Hội xuân ban ngày, để bàn sáng và dễ nhìn cho phần còn lại của ván. CN-43 đổi lại ở vòng có hội làng, rước kiệu (quyết định của Claude) |
| YC-209 | Cảnh đập niêu, rước kiệu có trước luật của CN-43 | Dựng đủ cảnh, chỉ để ngắm; thẻ báo không hứa thưởng (quyết định của Claude) |
| YC-197 | Lân vào nhà của người đã bỏ cuộc | Không: ô phải đang có chủ còn chơi (quyết định của Claude) |
| YC-207 | Vảy Rồng, thùng gạch, ổ kiến lửa trong cành lộc | Giữ tên món, chỉ đổi thứ đựng món (quyết định của Claude) |
| YC-193 | Bị bắt ra Đảo Mất Sóng thì đi bằng gì, đường xe vòng quanh bàn không còn | Trực thăng cẩu, như đảo vỡ (quyết định của Claude) |
| YC-192 | Thời gian xem cảnh | Xếp lại bàn: thêm 10 giây cho người mở vòng; pháo hoa: thêm 8 giây (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định để mở: hình đã duyệt ở bản mẫu, luật đã duyệt ở plan, khung đổi map đã có từ CN-41.
### 7.1 Gói, tầng, chiều phụ thuộc
Luật ở `packages/rules/src/tet.ts`, máy chủ và mô phỏng cùng gọi. Cảnh 3D ở `apps/web/src/board-tet/`, tách gói riêng như `board-sky/`, tải khi ván gần vòng 20 và chưa chọn map khác. `board/` không nhập từ `board-tet/`.
### 7.2 Lệnh và sự kiện (`packages/protocol`)
Tăng `PROTOCOL_VERSION` 33 → 34.

| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `pickIsle` | `isle: 'broken' \| 'sky' \| 'tet'` | như cũ: `not-host`, `no-isle`, `bad-command` | AC-02, AC-03 |
| Nhật ký `tet` | 0 CR | Bàn vừa thành map Tết | AC-02, AC-16 |
| Nhật ký `lanterns` | `from` góp, số CR thật | Góp treo đèn | AC-05 |
| Nhật ký `new-year` | 500, không người nhận: cả bàn | Giao thừa | AC-06 |
| Nhật ký `offering` | `from`, 50 | Dâng lễ | AC-07 |
| Nhật ký `lion` | `from` là chủ nhà, số CR thật, `tile` | Lân vào nhà | AC-09 |
| Nhật ký `lucky` | `to`, 50 | Lì xì đầu năm; `gift` đã dùng cho tặng nhau | AC-11 |

### 7.3 Luật (`packages/rules`)
- `board.ts`: `Isle` thêm `'tet'`, đường đi dùng lại đường 40 ô.
- `tet.ts`: `tetDay(round)` trả mã ngày và cờ đêm; `lionLot(h, alive, random)` trả mã ô hay -1; `luckyOne(ids, random)`; `gives(amount, credits)`; các hằng số tiền và vòng.
- `sky.ts`: `pickRandomIsle(random)` chia đều ba kiểu.
### 7.4 State và lưu trữ
Chỉ thêm giá trị `'tet'` cho `isle`; ngày suy từ `round`, lân và lì xì đọc từ nhật ký. Không thêm trường, không đổi bảng, `SAVE_VERSION` giữ 10. Bản lưu cũ đọc được; quay về bản cũ thì ván đang ở map Tết không chơi tiếp được.
### 7.5 Quyền và chống trùng
Dùng nguyên `pickIsle` và `isleChooser` của CN-41. Tiền chỉ đổi trong `newRound` và chỗ trả lương, mỗi vòng chạy một lần.
### 7.6 Giao diện và 3D
- `layout.ts`: thêm bảng chỗ đặt chữ U (lấy từ `ban.js` của bản mẫu) và cờ `split.tet`; ô ở đáy là hình thang cong. Những chỗ tính sẵn vị trí lúc nạp file (`BASES`, mặt ô, huy hiệu, nhà, mô hình ô) dựng lại theo hình bàn.
- `motion.ts`: chặng 39 sang 00 đi theo điểm của đường trước đình.
- `View.tsx`: khung nhìn riêng cho chữ U, dọc và ngang.
- Mô hình: script Blender ở `art/source/tet/`, đóng thành một gói `.bin` nén gzip như bộ hình v2, có thêm bản ít tam giác cho vật ở xa.
- `data-testid` mới: `isle-tet`.
### 7.7 Thư viện mới
Không.
### 7.8 Chỗ dễ sai
- Sáu chỗ trong `GameRoom.ts` cùng cộng lương; gom về một hàm rồi mới thêm dâng lễ, không thì sót một đường.
- `newRound` của vòng 21 chạy trước khi chọn map: vòng đó trộm và bão vẫn theo luật cũ, chọn xong mới xóa.
- Vòng 25, 30, 35… vốn có rồng: phải tắt cả thưởng, đòi cống, lẫn 4,5 giây chờ rồng của bot.
- Bàn dài theo chiều dọc hơn bàn vuông: nút Tung và thẻ báo không được che đáy chữ U.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: `PATHS` (`packages/rules/src/board.ts`), `isleChooser` (`packages/rules/src/sky.ts`), `shapeIsle` (`apps/server/src/GameRoom.ts:2037`), hàng đợi cảnh `acts.ts`, cách tải gói `board-v2/skyPack.ts`.

```
Phạm vi ảnh hưởng
- Điểm sửa: board.ts (Isle, PATHS), sky.ts (chọn ngẫu nhiên), protocol/index.ts, GameRoom.ts (newRound:1789, shapeIsle:2037, timeOut:3253, sáu chỗ trả lương), layout.ts:86 (tilePlacement), Frame.tsx, Sky.tsx:39
- Vùng ảnh hưởng: 135 file, hơn 3 module (packages/rules 20, apps/server 16, apps/web 34, apps/web/src/board 33, apps/web/src/board-v2 20, apps/web/src/board-sky 11, packages/protocol 1)
- CN bị ảnh hưởng: CN-15, CN-16, CN-19, CN-22, CN-26, CN-32, CN-37, CN-38, CN-39, CN-40, CN-41
- Vùng dùng chung: protocol, BOARD và đường đi, tilePlacement và onTile, data-testid
- Contract: đổi giá trị isle, payload pickIsle, sáu lý do nhật ký; PROTOCOL_VERSION 34
- Test sẽ chạy: toàn bộ Vitest (40 file nằm trong vùng) và E2E rift, sky, happenings, buildings, motion, portraits, voice, lobby
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Chỗ đặt ô phụ thuộc hình bàn | `layout.ts:86` và nơi gọi: `Board.tsx:65`, `Happenings.tsx:292`, `Owners.tsx:26`, `TileFaces.tsx:93`, `placement.ts:44`, `propsShape.ts:221`, `tileLayout.ts:15`, `ride.ts:38`, `Tokens.tsx:146` | Cao | AC-14, AC-15; chạy lại test hình của CN-26, 39, 41 |
| Bước sang vòng có nhánh Tết | `GameRoom.ts:1789`, `sim/game.ts:342` | Cao | AC-05 → AC-12; map khác không đổi |
| Trả lương kèm dâng lễ | `GameRoom.ts:1049`, `:1173`, `:1450`, `:1657`, `:2138`, `:2232` | Vừa | Gom một hàm, AC-07, AC-08 |
| Thêm giá trị `isle` | `GameRoom.ts:312`, `:3253`; `Sky.tsx:39`; `Game.tsx:904` | Vừa | AC-02; CN-41/AC-05, AC-19 |
| Cảnh nặng | Bản mẫu mùng Một nhìn toàn cảnh khoảng 710.000 tam giác, chậm nhất 26 khung/giây trên máy tính | Cao | Tải riêng, giảm tam giác vật ở xa, AC-23 |

Mô phỏng 1.000 ván mỗi dòng bằng luật đã vào code (`pnpm mo-phong --nguoi <n> --van 1000 --hat 1 --dao tet`, 31-12-2026), chưa có CN-43:

| Số người | Số vòng 10% / giữa / 90% | Có người thua trước vòng 35 | Trước vòng 45 | Dứt ván |
| --- | --- | --- | --- | --- |
| 2 | 42 / 54 / 76 | 1,1% | 20,9% | 100% |
| 3 | 48 / 64 / 92 | 4,6% | 50,1% | 100% |
| 4 | 54 / 72 / 109 | 8,2% | 69,9% | 99,9% |

Cùng cách đo, đảo vỡ bốn 4 người: 68 / 97 / 154 vòng, có người thua trước vòng 45 ở 47,3% số ván. Trên map Tết, bàn 4 người thắng theo ghế 28 / 24 / 26 / 22% (chia đều là 25%); bản nháp có thêm CN-43 thì 25 / 25 / 27 / 24.

## 9. Lịch sử thay đổi
- 31-12-2026: Tạo spec (DY-61).
- 31-12-2026: thêm AC-24, AC-25 (Review Focus khi lập plan); chốt cách ra Đảo Mất Sóng, cách đóng gói mô hình.
