# CN-07 · Thẻ sự kiện và phí hạ tầng: Spec

> Wiki: ../../wiki.md › CN-07 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (xử lý lệnh `useCard` đã khai báo, đổi state công khai và `PROTOCOL_VERSION`; chạm 4 module: rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, ai đứng ô 03, 12, 20 thì rút một phong bì từ bộ thẻ chung 6 lá do máy chủ xáo, và lá đó có hiệu lực ngay: nhận 80 CR, trả tiền bảo trì theo công trình, hoặc giữ Thẻ thông hành để ra khỏi Mất tín hiệu. Ai đứng ô 15 thì trả 100 CR Phí hạ tầng cho ngân hàng. Mọi người thấy lá vừa rút và khoản phí vừa trả.
- **Nguồn:** YC-16, YC-17; YC-14 (dùng thẻ để ra khỏi Mất tín hiệu, phần CN-06 để lại); BR-01, BR-02, BR-03, BR-04, BR-06, BR-07, BR-08; Q-04, Q-05
- **Phụ thuộc:** CN-05 (cấp công trình cho lá Bảo trì máy phát), CN-06 (Mất tín hiệu, `lastSignal`), CN-04 (trả hết số đang có khi thiếu)
- **Không làm:**
  - Thiếu tiền khi trả phí hay bảo trì thì vào bảng trả nợ, bán tài sản (thiết kế: "Máy chủ chốt số tiền trước khi mở giao diện bán tài sản"): CN-08. Tạm tới đó: trả hết số đang có, phần thiếu bỏ qua (như CN-04).
  - Lá đi chuyển quân, lá ngoài ba lá mẫu: Q-05 đã chốt 6 lá từ ba lá mẫu.
  - Giao dịch Thẻ thông hành giữa người chơi: CN-09 (Q-14).
  - Hoạt ảnh lật phong bì, nhật ký đầy đủ: CN-19, CN-15. CN-07 hiện một dòng cho lá gần nhất và một dòng cho phí gần nhất.

## 2. Luồng chính
1. Kính đứng ô 03 Phong bì. Máy chủ lấy lá trên cùng của bộ thẻ (thứ tự chỉ máy chủ biết) và áp ngay.
2. Lá Thư chuyển phát nhanh: Kính nhận 80 CR. Lá Bảo trì máy phát: Kính trả 20 CR cho mỗi lô có nhà (cấp 1–4) và 50 CR cho mỗi lô có khách sạn. Lá Thẻ thông hành: Kính giữ lá, dòng của Kính ghi "· giữ Thẻ thông hành".
3. Mọi người thấy dòng `last-card`, ví dụ "Kính rút Thư chuyển phát nhanh: nhận 80 CR". Lá đã dùng nằm dưới bộ; rút hết bộ thì máy chủ xáo lại các lá đã dùng.
4. Lượt sau, Kính đang Mất tín hiệu và giữ Thẻ thông hành: bảng bên có nút "Dùng Thẻ thông hành". Bấm thì hết Mất tín hiệu, lá về cuối bộ, Kính tung như thường.
5. Mực đứng ô 15 Phí hạ tầng: trả 100 CR cho ngân hàng; mọi người thấy dòng `last-fee` "Mực trả 100 CR Phí hạ tầng".

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-07/AC-yy`. Test Unit gọi hàm luật thuần (BR-04); thứ tự xáo truyền vào.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính 2.000 CR | Kính đứng ô 04 Phạt Nguội; lần khác đứng ô 38 Mùa Cưới | Trả 100: còn 1.900 CR; trả 50: còn 1.950 CR | YC-97 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Kính 2.000 CR; lá trên cùng của bộ Hên Xui là "Trúng số giải khuyến khích" | Kính đứng ô 02, chọn lá thứ nhất | Nhận 200: 2.200 CR; lá về cuối bộ Hên Xui | YC-89 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Kính 2.000 CR, có ô 01 cấp 2 và ô 03 cấp 5; lá trên cùng của bộ Trời Ơi là "Nhà dột đúng mùa mưa" | Kính đứng ô 07 | Trả 140 (40 + 100): còn 1.860 CR | YC-89 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Lá trên cùng của bộ Hên Xui là Thẻ thông hành | Kính đứng ô 17, chọn lá thứ nhất | Kính giữ lá đó; CR không đổi; bộ Hên Xui còn 15 lá, bộ Trời Ơi vẫn 16 lá | YC-89 | Unit | Pass (24-12-2026) |
| AC-05 | Chính | Kính Mất tín hiệu, giữ Thẻ thông hành của bộ Hên Xui, bước `roll` | Kính dùng thẻ | Hết Mất tín hiệu, số lần thử 0; lá về cuối bộ Hên Xui (đủ 16 lá); CR không đổi | YC-74, YC-89 | Unit | Pass (24-12-2026) |
| AC-06 | Chính | Hai bộ mới | Rút ở một bộ tới khi còn dưới 4 lá chưa rút, rồi rút tiếp | Mỗi bộ có 16 lá khác mã, đúng bảng ở mục 4.2 và mục 4.1 của CN-36; tới lúc đó chưa lá nào lặp lại; lần kế tiếp vẫn đủ 4 lá để chọn, lấy thêm từ các lá đã dùng của chính bộ đó | YC-89, YC-100, Q-22 | Unit | Pass (24-12-2026) |
| AC-07 | Chính | Hai trình duyệt | Chơi tới khi có người rút thẻ ở cả hai bộ, đứng ô 04 hoặc 38, giữ rồi dùng Thẻ thông hành | Cả hai tab thấy cùng tên lá, câu đùa và số CR; người giữ thẻ có dấu Thẻ thông hành; dùng xong thì mất dấu | YC-74, YC-89, YC-97 | Tay | Pass (24-12-2026) |
| AC-08 | Ngoại lệ | Kính 60 CR | Kính đứng ô 15 | Trả 60, còn 0; `last-fee` "Kính trả 60 CR Phí hạ tầng · thiếu 40 CR" | YC-97, BR-03 | Không (bỏ, CN-08) | |
| AC-09 | Ngoại lệ | Kính 30 CR, có ô 01 cấp 5; lá trên cùng là Bảo trì máy phát | Kính rút | Trả 30, còn 0; `last-card` kèm " · thiếu 20 CR" | YC-89, BR-03 | Không (bỏ, CN-08) | |
| AC-10 | Trạng thái | Kính không có nhà nào; lá trên cùng là "Nhà dột đúng mùa mưa" | Kính rút | Trả 0 CR | YC-89 | Không (Demo) | |
| AC-11 | Ngoại lệ | Kính giữ Thẻ thông hành, không Mất tín hiệu | Kính dùng thẻ | `reason` = `not-signal-lost`; không có nút `use-card` | YC-74 | Không (Demo) | Pass (21-12-2026) |
| AC-12 | Ngoại lệ | Kính Mất tín hiệu, không giữ lá có mã gửi lên | Kính dùng thẻ | `reason` = `no-card` | YC-74, BR-01 | Không (Demo) | Pass (21-12-2026) |
| AC-13 | Trạng thái | Kính Mất tín hiệu, giữ thẻ, đã tung trượt (bước `end`) | Kính dùng thẻ | `reason` = `must-end-turn` | YC-74 | Unit | Pass (24-12-2026) |
| AC-14 | Quyền | Tới lượt Kính; Mực Mất tín hiệu và giữ thẻ | Mực dùng thẻ | `reason` = `not-your-turn` | Wiki mục Vai trò | Không (Demo) | Pass (21-12-2026) |
| AC-15 | Ngoại lệ | Kính gửi `roll` và đứng ô 02 | Gửi lại `roll` cùng `commandId` | Lần hai nhận kết quả cũ kèm `duplicate: true`; chỉ rút một lá, tiền đổi một lần | BR-02, YC-89 | Không (Demo) | |
| AC-16 | Trạng thái | Ván đang chơi | Đọc state công khai | Không có thứ tự bộ thẻ; chỉ có lá đang giữ của từng người và lá vừa rút | BR-07 | Không (Demo) | Pass (21-12-2026) |
| AC-17 | Trạng thái | Kính và Mực mỗi người giữ Thẻ thông hành của một bộ; bộ Hên Xui rút hết | Rút tiếp ở bộ Hên Xui | Bộ xáo lại gồm 13 lá đã dùng, không có lá đang bị giữ | YC-89 | Unit | Pass (24-12-2026) |
| AC-18 | Trạng thái | Kính tung đôi, đứng ô 02 | Rút xong | Vẫn được tung tiếp | YC-89 | Không (Demo) | |
| AC-19 | Trạng thái | Kính giữ Thẻ thông hành | Kính tải lại trang (nối lại) | Vẫn giữ Thẻ thông hành; lá vừa rút như cũ | BR-06 | Không (Demo) | |
| AC-20 | Chính | Kính 2.000 CR ở ô 33; lá trên cùng của bộ Hên Xui là "Xe ôm quen đường" | Kính chọn lá đó | Kính ở ô 00, 2.250 CR (lương cộng đúng một lần) | YC-89 | Unit | Pass (24-12-2026) |
| AC-21 | Chính | Kính 2.000 CR ở ô 36, vừa ra đôi; lá trên cùng của bộ Trời Ơi là "Quên đóng cước" | Kính chọn lá đó, rồi đi theo cai ngục | Kính ở ô 10, Mất tín hiệu, 2.000 CR; không tung tiếp | YC-89, YC-74 | Unit | Pass (24-12-2026) |
| AC-22 | Chính | Bộ Trời Ơi còn từ 4 lá; Kính vừa tới ô 07 | Chọn lá thứ ba | Trước khi chọn: bước `card`, chưa đổi CR, chưa lộ lá nào. Chọn xong: áp đúng lá thứ ba trong 4 lá trên cùng; bốn lá khác nhau, ba lá kia vẫn ở trong phần chưa rút | YC-89, BR-07 | Unit | |
| AC-23 | Chính | Quân ở ô 02, 17, 33, 36 | Lật Bắt kịp chuyến xe, Vé mời hội chợ, Nóc nhà gọi về, Bị rủ đi check-in, Quên đồ ở nhà | Bến kế tiếp: 02 → 05, 17 → 25, 33 → 35. Hội chợ từ 33 → 20 có lương, từ 17 → 20 không lương. Dinh Nóc Nhà 33 → 37. Đồi Check-in 36 → 18 có lương. Lùi ba ô 36 → 33, không lương | YC-89 | Unit | |
| AC-24 | Chính | Kính 2.000 CR, Mực 20 CR | Kính lật Sinh nhật bất ngờ; ván khác lật Khao cả bàn | Mực đưa 20, còn 0, không nợ: Kính 2.020 CR. Khao: Kính 1.920, Mực 100 | YC-89, BR-03 | Unit | |
| AC-25 | Chính | Kính có ô 01 cấp 2, ô 03 đất trống; ván khác không có đất | Lật Bố vợ cho thợ; lật Bão về ban đêm | Thêm nhà: ô 03 lên cấp 1. Bão: ô 01 còn cấp 1. Không có đất, hay không có nhà: không đổi gì. CR không đổi | YC-89 | Unit | |
| AC-26 | Chính | Kính 1.255 CR | Lật Thuế thu nhập | Trả 251, còn 1.004 CR | YC-89 | Unit | |
| AC-27 | Chính | Hai trang, Kính vừa tới ô 02 | Kính chọn một lá | Trang Kính có 4 lá úp; chọn xong thì ghi "Lật nào…", lá đó lật hẳn ra tên, câu đùa, tác dụng, ba lá kia lật mờ; rồi màn chọn đóng lại. Trang Mực ghi Kính đang chọn lá. Hai trang cùng một dòng `last-card` | YC-89 | E2E | |
| AC-28 | Ngoại lệ | Kính đang chọn lá; lần khác không ở bước này | Tung, kết thúc lượt; chọn lá thứ năm; lần khác chọn lá | `must-pick-card`; `bad-command`; `no-card-offer`; ván không đổi | YC-89, BR-05 | Unit | |
| AC-29 | Chính | Hai trang, mỗi người 2.000 CR; lần lượt Kính (chủ phòng) rồi Mực (khách) tới lượt chọn lá | Rút Vượt đèn đỏ; rút Trúng số giải khuyến khích | Lá còn lật thì số tiền trên hai trang vẫn 2.000. Lá đóng lại: tiền người rút thành 1.800 (hoặc 2.200), cả hai trang hiện thẻ báo tên lá kèm "−200 CR" (hoặc "+200 CR"); người rút là ai cũng như nhau | YC-89, YC-106, BR-08 | E2E | |
| AC-30 | Chính | Kính ở ô 07; ván khác Mực ở ô 07, chưa có nhà | Kính rút Quên đồ ở nhà; Mực rút Nhà dột đúng mùa mưa | Kính lùi tới Phạt Nguội: thẻ báo hai trang ghi "−100 CR". Mực không mất tiền: thẻ báo ghi "Chưa có nhà nên khỏi trả" | YC-89, YC-106, BR-08 | E2E | |

**Kiểm tay AC-07** (rút thẻ phụ thuộc xúc xắc và thứ tự xáo): chạy `pnpm dev:server`, `pnpm dev:web`, mở hai tab `?name=Kinh` và `?name=Muc`, chơi tới khi gặp ba lá và ô 15 (mỗi lượt khoảng 1/4 khả năng đứng ô sự kiện). Trên cả hai tab: chữ `last-card` và `last-fee` đúng; người giữ Thẻ thông hành có "· giữ Thẻ thông hành". Khi người đó Mất tín hiệu và tới lượt: có nút "Dùng Thẻ thông hành"; bấm thì hai tab cùng thấy hết Mất tín hiệu.

## 4. Quy tắc riêng
- **BR-CN07-01**: Ô 15 Phí hạ tầng: trả 100 CR cho ngân hàng. (nguồn: Q-04 A, chốt 21-12-2026)
- **BR-CN07-02**: Bộ thẻ 6 lá, mỗi lá mẫu 2 bản, mỗi bản một mã riêng: `courier-1`, `courier-2` (Thư chuyển phát nhanh: ngân hàng trả 80 CR); `maintenance-1`, `maintenance-2` (Bảo trì máy phát: trả 20 CR mỗi lô có nhà cấp 1–4, 50 CR mỗi lô có khách sạn); `pass-1`, `pass-2` (Thẻ thông hành: giữ đến khi dùng). (nguồn: YC-16, Q-05 A, chốt 21-12-2026)
- **BR-CN07-03**: Máy chủ xáo bộ đầu ván; rút lá trên cùng; lá đã áp về cuối bộ, lá Thẻ thông hành ở với người giữ tới khi dùng rồi về cuối bộ. Hết lá chưa dùng thì xáo lại các lá đã dùng (không gồm lá đang bị giữ). (nguồn: YC-16, BR-04, BR-07)
- **BR-CN07-04**: Dùng Thẻ thông hành: người tới lượt, đang Mất tín hiệu, bước `roll`; hết Mất tín hiệu, số lần thử 0, rồi tung như thường. (nguồn: YC-14, thiết kế "Xóa trạng thái Mất tín hiệu ở đầu lượt, trả thẻ về cuối bộ rồi tung như thường")
- **BR-CN07-05**: Thiếu tiền khi trả phí hay bảo trì: trả hết số đang có, phần thiếu bỏ qua, tạm tới CN-08. (nguồn: BR-03; [Suy luận] theo cách CN-04 đã chốt)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN07-L1**: Hai bộ riêng, mỗi bộ 6 lá, thay bộ chung 6 lá của BR-CN07-02. Lá dùng xong về đúng bộ của nó. (nguồn: YC-89; Q-22: chủ dự án duyệt cả 12 lá 24-12-2026)
- **BR-CN07-L2**: Ô 04 trả 100 CR, ô 38 trả 50 CR, thay BR-CN07-01. (nguồn: YC-97)
- **BR-CN07-L3**: Lá đưa quân đi ghi một dòng nhật ký kèm lý do. (nguồn: BR-08)
- **BR-CN07-L4**: `Deck` của bản lưu đổi thành `{ henXui, troiOi }`; thứ tự lá chỉ ở máy chủ (BR-07).

Bộ thẻ (mỗi lá một bản, mã `<bộ>-<số>`):

| Bộ | Lá | Câu trên thẻ | Tác dụng |
| --- | --- | --- | --- |
| Hên Xui | Trúng số giải khuyến khích | Đủ tiền mua thêm hai mươi tờ nữa. | Nhận 200 CR |
| Hên Xui | App hoàn tiền | Tiêu một triệu, hoàn một trăm. | Nhận 100 CR |
| Hên Xui | Sếp thưởng nóng | Cầm lẹ, kẻo sếp nhớ ra. | Nhận 300 CR |
| Hên Xui | Mừng tuổi muộn | Tết qua lâu rồi, phong bì vẫn ấm. | Nhận 160 CR |
| Hên Xui | Xe ôm quen đường | Chưa kịp nói địa chỉ đã tới nơi. | Tới ô 00 Lãnh Lương, nhận 250 CR |
| Hên Xui | Thẻ thông hành | Giơ ra là có sóng lại. | Giữ lại, dùng để rời Đảo Mất Sóng |
| Trời Ơi | Vượt đèn đỏ | Camera chụp đẹp hơn ảnh thẻ. | Trả 200 CR |
| Trời Ơi | Đám cưới người yêu cũ | Đi thì đau ví, không đi thì đau lòng. | Trả 160 CR |
| Trời Ơi | Rớt điện thoại xuống hồ | Máy chống nước, chủ thì không. | Trả 100 CR |
| Trời Ơi | Nhà dột đúng mùa mưa | Thợ báo giá xong, trời tạnh. | Trả 40 CR mỗi ô có nhà, 100 CR mỗi khách sạn |
| Trời Ơi | Quên đóng cước | Nhà mạng nhớ bạn lắm. | Ra ô 10 Đảo Mất Sóng, không lương, hết lượt |
| Trời Ơi | Thẻ thông hành | Của ai đánh rơi, giờ là của bạn. | Giữ lại, dùng để rời Đảo Mất Sóng |

### 4.2 Chọn lá (DY-21)
Thay BR-CN07-L1 và bảng thẻ ở mục 4.1. Mã của 12 lá cũ giữ nguyên, nên ván đã lưu đọc được: ván đó chơi tiếp với bộ 6 lá.
- **BR-CN07-M1**: Mỗi bộ 16 lá, mỗi lá một bản; bốn lá chỉ mặt ở CN-36. (nguồn: YC-89)
- **BR-CN07-M2**: Tới ô thẻ thì dừng ở bước `card`. Trang chỉ gửi chỗ đã chọn (1 đến 4); lá nào nằm ở đó do máy chủ biết từ trước. Chọn xong thì ba lá kia cũng lộ ra cho vui, rồi trộn lại vào phần chưa rút. Còn dưới 4 lá chưa rút thì trộn các lá đã dùng của bộ đó vào. (nguồn: YC-89, BR-07)
- **BR-CN07-M3**: Lá đưa quân tới ô nào thì xử lý ô đó như vừa đi tới: mua, trả thuê, chọn hội chợ, chọn lá tiếp. Đi tới qua ô 00 thì có lương; lùi thì không. (nguồn: YC-89; [Suy luận] theo Cơ Hội, Khí Vận của cờ tỷ phú)
- **BR-CN07-M4**: Lá mọi người góp hay khao mọi người: ai thiếu thì có bao nhiêu đưa bấy nhiêu, không thành nợ. Lá trả ngân hàng thì theo CN-08 như cũ. (quyết định của Claude: không ai cháy túi vì lá của người khác)
- **BR-CN07-M5**: Bố vợ cho thợ xây ở ô đất thấp cấp nhất chưa có khách sạn; Bão về ban đêm lấy một cấp ở ô cao cấp nhất. Bằng cấp thì ô có số nhỏ hơn. (quyết định của Claude)

| Bộ | Lá | Câu trên thẻ | Tác dụng |
| --- | --- | --- | --- |
| Hên Xui | 6 lá ở mục 4.1 | | Như cũ |
| Hên Xui | Sinh nhật bất ngờ | Quà là phong bì, khỏi cần thắt nơ. | Mỗi người đưa 60 CR |
| Hên Xui | Bắt kịp chuyến xe | Lần đầu trong đời không lỡ chuyến. | Tới bến xe kế tiếp |
| Hên Xui | Vé mời hội chợ | Vé thì miễn phí, xiên que thì không. | Tới Hội Chợ Quẩy |
| Hên Xui | Nóc nhà gọi về | Nóc gọi một tiếng là phải có mặt. | Tới Dinh Nóc Nhà |
| Hên Xui | Bố vợ cho thợ | Thợ của bố, gạch cũng của bố. | Thêm một cấp nhà, không mất tiền |
| Hên Xui | Thanh lý đồ cũ | Dọn nhà ra được cả chỉ vàng. | Nhận 240 CR |
| Hên Xui | Hụi tới lượt | May mà chủ hụi chưa chạy. | Nhận 400 CR |
| Hên Xui | Gây quỹ gì đó | Quỹ gì thì chưa nghĩ ra. | Mỗi người đưa 100 CR |
| Trời Ơi | 6 lá ở mục 4.1 | | Như cũ; Quên đóng cước thì cai ngục tới (CN-06) |
| Trời Ơi | Quên đồ ở nhà | Đi được ba ô mới nhớ ra. | Lùi 3 ô |
| Trời Ơi | Khao cả bàn | Lỡ miệng nói to, rút lại không kịp. | Đưa mỗi người 80 CR |
| Trời Ơi | Thuế thu nhập | Càng giàu càng thấm. | Trả 20% số CR đang có |
| Trời Ơi | Bão về ban đêm | Mái tôn bay sang xã bên. | Mất một cấp nhà |
| Trời Ơi | Bị rủ đi check-in | Đi cho có ảnh, ví tính sau. | Tới Đồi Check-in |
| Trời Ơi | Đau răng | Răng sâu một, ví sâu mười. | Trả 140 CR |
| Trời Ơi | Chốt đơn lúc 2 giờ sáng | Sáng dậy không nhớ đã mua gì. | Trả 240 CR |
| Trời Ơi | Bạn bè hỏi vay | Ai cũng hứa mai trả. | Đưa mỗi người 50 CR |

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Dòng `last-card` | Mọi người | "Kính rút Thư chuyển phát nhanh: nhận 80 CR", "Kính rút Bảo trì máy phát: trả 70 CR" (thêm " · thiếu N CR"), "Kính rút Thẻ thông hành: giữ để ra khỏi Mất tín hiệu" | — | AC-02 → AC-04, AC-07, AC-09, AC-10 |
| Màn chọn lá `pick-card` | Người tới lượt, bước `card` | Tên bộ, bốn lá úp; chọn xong lá đó lật ra (tên, câu đùa, tác dụng), ba lá kia lật mờ hơn, 3,2 giây rồi đóng | Gửi `pickCard` với chỗ đã chọn | AC-22, AC-27 |
| Dòng `last-fee` | Mọi người | "Mực trả 100 CR Phí hạ tầng" (thêm " · thiếu N CR") | — | AC-01, AC-07, AC-08 |
| Dòng người chơi (`player`) | Mọi người | Thêm " · giữ Thẻ thông hành" (hai lá thì " · giữ 2 Thẻ thông hành") | — | AC-07, AC-19 |
| Nút `use-card` | Người tới lượt đang Mất tín hiệu, giữ thẻ, bước `roll` | "Dùng Thẻ thông hành", cạnh "Trả 50 CR" | Gửi `useCard` với mã lá đang giữ | AC-05, AC-07, AC-11 |
| Dòng `last-signal` | Mọi người | Thêm chữ "Kính dùng Thẻ thông hành, ra khỏi Mất tín hiệu" | — | AC-07 |

`data-testid` mới: `last-card`, `last-fee`, `use-card`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-04 | Phí ô 15 | A: 100 CR cố định, người dùng chốt 21-12-2026 (BR-CN07-01) |
| Q-05 | Số lá | A: 3 lá mẫu × 2 bản = 6 lá, hết thì xáo lại, người dùng chốt 21-12-2026 (BR-CN07-02) |
| YC-16 | "20 CR cho mỗi lô có NODE và 50 CR cho mỗi HOTEL" tính theo lô hay theo nhà | Theo lô, đúng chữ thiết kế: lô cấp 1–4 tính 20 dù có mấy nhà, lô cấp 5 tính 50 (quyết định của Claude) |
| YC-16 | "Mỗi lá có mã riêng … giao dịch chỉ xảy ra một lần" | Lá áp ngay trong lệnh `roll` (hoặc lệnh mua, đấu giá đưa tới ô); chống trùng bằng `commandId` (BR-02); mỗi bản lá có mã để `useCard` chỉ đúng lá đang giữ (quyết định của Claude) |
| — | Rút thẻ khi ra khỏi Mất tín hiệu bằng đôi hay trượt lần ba rồi đứng ô sự kiện | Rút như thường: xử lý ô dùng chung `resolveLanding` (quyết định của Claude) |
| — | Thứ tự nút khi Mất tín hiệu | "Trả 50 CR", "Dùng Thẻ thông hành", rồi nút tung (quyết định của Claude) |
| — | Tên `reason` mới | `no-card` (quyết định của Claude) |
| — | Kiểm luồng chính trên trình duyệt | `Tay` như AC-06 của CN-06: phụ thuộc xúc xắc và xáo (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. Hai quyết định để mở trùng Q-04 và Q-05, người dùng chốt ngày 21-12-2026 khi lập spec:

**Quyết định 1: phí hạ tầng (Q-04).**
- Đã chọn: 100 CR cố định.
- Không chọn: 10% tiền mặt (khó đoán trước), 20 CR mỗi nhà, 50 CR mỗi khách sạn (trùng ý với lá Bảo trì máy phát, đầu ván gần như miễn phí).

**Quyết định 2: bộ thẻ (Q-05).**
- Đã chọn: ba lá mẫu, mỗi lá 2 bản, hết thì xáo lại.
- Không chọn: viết thêm tới 12 lá (phải đặt thêm 9 lá để duyệt, CN dài hơn). Bộ thẻ nằm trong `packages/rules`, thêm lá sau được.

### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules` (bộ thẻ, xáo, rút, áp lá, phí) ← `apps/server` (giữ bộ riêng, áp khi xử lý ô, lệnh `useCard`) → đồng bộ → `apps/web` (dòng lá, dòng phí, thẻ đang giữ, nút dùng thẻ). Không có chiều phụ thuộc mới.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` tăng lên **7**. `useCard` đã khai báo, nay xử lý.

| Lệnh | Payload | `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `useCard` | `CommandBase & { cardId: string }` | `bad-command`, `wrong-phase`, `not-your-turn`, `stale-state`, `must-decide`, `auction-running`, `must-end-turn`, `not-signal-lost`, `no-card` | AC-05, AC-11 → AC-14 |

Người chơi trong `GameSnapshot` thêm `cards: string[]` (mã lá đang giữ). `GameSnapshot` thêm `lastCard: { player: string; card: string; amount: number; paid: number }` (`card` là mã lá; `amount` là số CR lá đòi hay trả; `player` rỗng là chưa có) và `lastFee: { player: string; fee: number; paid: number }`. `SignalSnapshot.reason` thêm `'card'`. Thứ tự bộ thẻ không có trong state công khai (BR-07).

### 7.3 Luật (`packages/rules`)
File mới `src/cards.ts`:
- `INFRA_FEE = 100`, `INFRA_TILE = 15`; `CARD_KINDS` với tên hiển thị và hiệu ứng; `DECK_IDS` 6 mã theo BR-CN07-02; `cardKind(id): 'courier' | 'maintenance' | 'pass'`.
- `shuffle<T>(items: readonly T[], random: () => number): T[]` (Fisher–Yates, `random` do máy chủ truyền vào, BR-04).
- `draw(deck: { pile: string[]; used: string[] }, random: () => number): { card: string; deck: { pile; used } }`: `pile` rỗng thì xáo `used` thành `pile` mới.
- `cardEffect(id, credits, ownedLevels: number[]): { credits: number; amount: number; paid: number; keep: boolean }` (courier +80; maintenance theo BR-CN07-02, thiếu thì trả hết; pass `keep` true).
- `payFee(credits)`: dùng `payRent(credits, INFRA_FEE)`.

### 7.4 State và lưu trữ
Schema `PlayerState` thêm `cards: t.array('string')`. Schema con mới `CardState { player, card: t.string(), amount, paid: t.uint32() }`, `FeeState { player: t.string(), fee, paid: t.uint32() }`; `GameState.lastCard`, `GameState.lastFee` khởi tạo `player` rỗng. Bộ thẻ (`pile`, `used`) là trường riêng của phòng, không nằm trong schema (BR-07), xáo khi vào ván. Chưa lưu PostgreSQL (CN-10).

### 7.5 Quyền và chống trùng
`useCard`: kiểm dạng (`cardId` chuỗi 1–32 ký tự), `checkTurn`, `pendingDecision`, bước khác `roll` thì `must-end-turn`, không Mất tín hiệu thì `not-signal-lost`, không giữ đúng lá thì `no-card`. Rút thẻ và trả phí nằm trong `resolveLanding`, nên đi theo lệnh đưa quân tới ô và được bảng `handled` chống trùng (BR-02).

### 7.6 Giao diện và 3D
- `useGame`: thêm `useCard(cardId: string)`.
- `App.tsx`: dòng `last-card`, `last-fee`, " · giữ Thẻ thông hành", nút `use-card`, chữ `last-signal` cho `card`, theo mục 5.
- Bàn 3D: không đổi. Skill chuyên môn: không cần.

### 7.7 Thư viện mới
Không.

### 7.8 Chỗ dễ sai
- Ô sự kiện và ô 15 đều xử lý trong `resolveLanding`, sau khi đi và sau lương; đứng ô sự kiện không mở bước mua.
- Lá Thẻ thông hành không về `used` khi rút, chỉ về cuối `pile` khi dùng.
- Xáo lại khi `pile` rỗng: chỉ dùng `used`. Lá đang bị giữ tối đa 2 (chỉ có 2 Thẻ thông hành), nên `pile` và `used` luôn còn ít nhất 4 lá.
- Bảo trì tính theo `levels` của các lô người rút sở hữu, không tính phà.
- `random` chỉ ở máy chủ; test truyền hàm cố định.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại: `resolveLanding` ở `apps/server/src/GameRoom.ts:343` (gọi từ `roll` `:335` và `rollWhileLost` `:378`); `payJail`, `setLastSignal` ở `apps/server/src/GameRoom.ts:381`; `payRent` ở `packages/rules/src/rent.ts`; `levelOf` ở `packages/rules/src/build.ts`; ô sự kiện và ô 15 đã có trong `BOARD` (`packages/rules/src/board.ts:34`, `:43`, `:46`, `:51`); lệnh `useCard` đã khai báo ở `packages/protocol/src/index.ts:28`; `signalText` và nút `pay-signal` ở `apps/web/src/App.tsx:119`, `:396`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/cards.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts (GameSnapshot, SignalSnapshot, PROTOCOL_VERSION), apps/server/src/GameRoom.ts (PlayerState, resolveLanding :343, messages, bộ thẻ), apps/web/src/net/useGame.ts, apps/web/src/App.tsx
- Vùng ảnh hưởng: 8 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-04, CN-05, CN-06, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; data-testid
- Contract: xử lý lệnh useCard, reason mới no-card; người chơi thêm cards; GameSnapshot thêm lastCard, lastFee; SignalSnapshot.reason thêm card; PROTOCOL_VERSION 6 → 7
- Test sẽ chạy: packages/rules/src/turn.test.ts, packages/rules/src/signal.test.ts, packages/rules/src/rent.test.ts, packages/rules/src/build.test.ts, packages/rules/src/auction.test.ts, packages/rules/src/board.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| `resolveLanding` thêm ô sự kiện và ô 15 | `apps/server/src/GameRoom.ts:335` (`roll`), `:378` (`rollWhileLost`) | Vừa | Luật trong `cards.ts` thuần; chạy thử hai client như CN-06 |
| Bộ thẻ riêng trong phòng | `apps/server/src/GameRoom.ts` | Vừa | Không đưa vào schema; AC-16 kiểm state công khai |
| Thêm trường vào state công khai | `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`, `apps/web/src/main.tsx` | Vừa | `PROTOCOL_VERSION` 7; `pnpm typecheck` |
| e2e cũ gặp ô sự kiện, ô 15 | `apps/web/e2e/rent.spec.ts`, `auction.spec.ts` | Thấp | Không thêm bước chờ mới trong lượt; chạy e2e cuối phase |

## 9. Lịch sử thay đổi
- 21-12-2026: Tạo spec. Hai quyết định để mở (Q-04 phí hạ tầng, Q-05 bộ thẻ) chốt với người dùng.
- 21-12-2026: Hoàn tất CN-07. Pass: AC-01 → AC-06 (Unit), AC-07 (kiểm tay trên hai trang Edge: đủ ba lá, phí ô 15, giữ và dùng Thẻ thông hành), AC-10 ("trả 0 CR" trên cả hai trang), AC-11, AC-12, AC-14, AC-15, AC-16, AC-18 (chạy thử hai client, 700 bước). Chưa thấy đúng Then: AC-08, AC-09 (chưa gặp thiếu CR khi trả phí hay bảo trì; hàm luật đã kiểm nhanh ở P1.1); AC-13 (đã thấy `must-end-turn`, chưa thấy `must-decide`); AC-17 (đã thấy hai người cùng giữ thẻ và số lá giữ luôn ≤ 2, nhưng không đọc được bộ ẩn để thấy lần xáo lại); AC-19 (chưa tải lại trang khi giữ thẻ).
- 21-12-2026: CN-08 thay cách tạm "trả hết số đang có" bằng bảng trả nợ (BR-CN08-05): AC-08, AC-09 ghi `Không (bỏ, CN-08)`.
- 23-12-2026: Kiểm nốt case còn trống. AC-13, AC-17 bằng Unit (`apps/server/src/GameRoom.test.ts`). AC-19 trên trang thật với máy chủ thật.
- 24-12-2026 · DY-17, DY-19: thêm AC-20, AC-21; sửa AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-10, AC-13, AC-15, AC-17, AC-18, AC-19. Thêm mục 4.1.
- 24-12-2026 · DY-21: thêm AC-22 đến AC-28; sửa AC-02, AC-04, AC-05, AC-06, AC-17, AC-20, AC-21. Thêm mục 4.2. Không tìm được bộ lá chính thức của Cơ Hội, Khí Vận bản Việt Nam; loại tác dụng lấy theo bộ cổ điển (regles-du-jeu.net/les-cartes-chance), lời tự viết.
- 24-12-2026 · DY-26: tiền trong hai bộ thẻ gấp đôi, thuế 20%, Phạt Nguội 100, Mùa Cưới 50; sửa AC-01, 02, 03, 06, 20, 24, 26, BR-CN07-L2, bảng lá.
- 26-12-2026: Chủ dự án báo rút lá mà tiền như không đổi. Chạy cả 28 lá với hai vai: máy chủ trừ và cộng đúng, chủ phòng và khách như nhau; lỗi ở phần hiển thị (số tiền đổi lúc lá còn che, người rút không có thẻ báo). Thêm AC-29, AC-30.
- 26-12-2026 · DY-33: mỗi bộ thêm hai lá chỉ mặt (CN-36); sửa AC-04, AC-05, AC-06, BR-CN07-M1.
