# CN-25 · Giao diện Cháy Túi: Spec

> Wiki: ../../wiki.md › CN-25 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi bố cục mọi màn; không đổi giao thức, state công khai, bản lưu)

## 1. Mục tiêu và phạm vi
Game mang tên Cháy Túi, có bốn cô gái kiểu anime nói năng hài hước, bàn bến cảng đêm có ánh đèn, và mọi màn dùng tốt bằng một tay trên điện thoại dọc. Bản mẫu đã duyệt là chuẩn để so.
- **Nguồn:** YC-53, YC-54, YC-55 (DY-09), YC-61 (DY-13)
- **Bản mẫu:** artifact "Bến Đèn: giao diện mới", 5 màn điện thoại 390 × 844, 6 màn máy tính 1440 × 900
- **Phụ thuộc:** CN-11, CN-14, CN-15, CN-16, CN-17, CN-18, CN-19, CN-20, CN-23, CN-24
- **Không làm:** đổi luật, giao thức, tên ô trên bàn, tên gói code `@benden/*`; hoạt hình Live2D.

## 3. Case nghiệm thu
| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Chưa đăng nhập | Mở trang ở 390 × 844 | Thấy "Cháy Túi", nút Google, ô email, nút "Gửi link đăng nhập"; không cuộn ngang | YC-53, YC-54 | E2E | Pass (23-12-2026) |
| AC-02 | Chính | Phòng chờ ở 390 × 844 | Chọn Mực | Hiện "Mực Một Nắng" cùng lời giới thiệu; nút Sẵn sàng nằm trong 1/4 dưới màn hình | YC-53, YC-55 | E2E | Pass (23-12-2026) |
| AC-03 | Chính | Đang chơi, 390 × 844 | Có người đứng ở ô chưa chủ | Bàn phóng vào ô đó, thẻ mua của CN-03/AC-22 hiện ở người tới lượt; quyết định xong thì về toàn bàn | YC-55, YC-85 | E2E | Pass (24-12-2026) |
| AC-04 | Chính | Đang chơi, 390 × 844, bàn đang ở toàn cảnh | Bấm nút góc phải hai lần | Lần đầu phóng vào ô mình đứng, lần sau về toàn bàn | YC-55 | E2E | Pass (24-12-2026) |
| AC-05 | Chính | Mực trả thuê ô của mình; trả lại; mua ô; mua lại ô; bị mua lại; lên khách sạn; tới vòng thuê tăng; mở hội chợ; tới lượt; đang nợ | Nhân vật nói | Mỗi việc có lời riêng, đúng tên và số tiền; cùng một việc thì lời không đổi giữa hai lần vẽ | YC-53 | E2E | Pass (24-12-2026) |
| AC-06 | Trạng thái | Vừa có khoản thuê | Quân tới nơi | Thẻ thu tiền ghi rõ số CR, lô, số nhà, người trả, người nhận | YC-54, BR-08 | Không (Demo) | Pass (23-12-2026) |
| AC-07 | Chính | Tới lượt, bước tung | Mở Giao dịch | Màn hai nửa, mỗi nửa có nhân vật, ô đưa ra kèm giá, không có dòng tiền mặt; có câu cho biết đổi xong thì được gì | YC-54 | E2E | Pass (26-12-2026) |
| AC-08 | Trạng thái | Chọn giảm chuyển động | Chơi | Camera chuyển ngay, nhân vật không thở, không chớp mắt | YC-31 | Không (Demo) | Pass (23-12-2026) |
| AC-09 | Trạng thái | Thế cờ như bản mẫu, 390 × 844 và 1440 × 900 | Chụp game thật, đặt cạnh bản mẫu | Cùng góc nhìn, màu, ánh sáng, bố cục | YC-54 | Không (Demo) | Pass (23-12-2026) |
| AC-10 | Chính | Tới lượt mình, bước tung, 390 × 844 | Không mở bảng nào | Từ dưới hàng đối thủ tới trên hàng Giao dịch, Đất của tôi, Nhật ký còn ít nhất 70% chiều cao màn hình; không có hình nhân vật lớn | YC-61, YC-85 | E2E | Pass (24-12-2026) |
| AC-11 | Chính | Đang chơi, 390 × 844, toàn bàn | Nhìn bàn | Bàn nhìn thẳng: cạnh dưới nằm ngang, từ ô 00 tới ô 10 rộng ít nhất 90% bề ngang; thấy đủ 40 ô | YC-61, YC-67 | E2E | Pass (24-12-2026) |
| AC-12 | Chính | Đang chơi, 390 × 844 | Mở Nhật ký, rồi bấm nút đóng | Bảng đứng thay hàng ba nút, nút của lượt vẫn thấy; đóng thì ba nút trở lại | YC-61, BR-CN25-03 | E2E | Pass (24-12-2026) |
| AC-13 | Chính | Mình đang ở bước mua, 390 × 844 | Chọn từng cách trong thẻ | Cách đang chọn có viền đậm; giá trên nút chính đổi theo | YC-61, YC-85 | E2E | Pass (24-12-2026) |
| AC-14 | Chính | 390 × 844, tới lượt mình | Đo vị trí và cỡ các khối | Lệch bản mẫu không quá 4 px: hàng đối thủ cách trên 10, cao 46; nút góc phải 46 × 46 ở 66; hàng nút cao 44, khe 8; hàng dưới cao 60, cách đáy 28, thẻ tiền rộng 128; lề hai bên 10 | YC-85 | E2E | Pass (24-12-2026) |
| AC-15 | Chính | 1440 × 900, tới lượt mình | Đo vị trí và cỡ các khối | Lệch bản mẫu không quá 4 px: đối thủ cách trái và trên 28, mỗi thẻ rộng 136; cột phải rộng 400, cách phải 28, cách đáy 32 | YC-85 | E2E | Pass (24-12-2026) |
| AC-16 | Trạng thái | Cùng thế cờ như từng mẫu: tới lượt, mua, xây, mua lại, bị mua lại, thu thuê, Đất của tôi, Thiếu tiền, Giao dịch, xóc cốc, mở cốc, toàn bàn; điện thoại và máy tính | Chụp game thật, đặt cạnh bản mẫu | Cùng bố cục, màu, cỡ chữ, câu chữ, góc nhìn, ánh sáng, cỡ nhà và thị trấn. Chỗ nào buộc phải khác thì ghi ở mục 9 kèm lý do, báo chủ dự án | YC-85 | Không (Demo) | |
| AC-17 | Chính | Bốn nhân vật và cai ngục | Kể mọi câu cần thu | Mỗi câu hiện trên màn hình có đúng một câu đọc; câu đọc không có chỗ điền, chữ số hay "CR"; câu nhân vật đang nói chỉ đúng tới câu đọc của nó | YC-92 | E2E | |
| AC-18 | Chính | Tới lượt mình, đã chạm trang, giọng nói đang bật | Nhân vật nói câu mới; chuyển "Giọng nói" sang Tắt rồi sang câu khác | Câu đầu phát đúng tệp tiếng của nhân vật đó, một lần; tắt rồi thì không phát nữa. Tắt "Âm thanh" thì giọng nói cũng tắt | YC-92 | E2E | |
| AC-19 | Ngoại lệ | Câu chưa có tệp tiếng, hoặc tải chậm, lỗi | Nhân vật nói | Im lặng, chữ vẫn hiện, không báo lỗi, ván chơi bình thường | YC-92, BR-12 | Không (Demo) | |
| AC-20 | Chính | An vừa ra đôi, vào ô của Bình | An và Bình nhìn màn hình | Bình nói một trong năm câu hài hước có tên An, hai máy cùng một câu; máy An thấy chân dung Bình cạnh lời nói, dưới có dòng ghi thẳng "ra đôi, khỏi trả thuê" và tên ô | YC-93 | E2E | |
| AC-21 | Chính | Màn tạo phòng, rồi phòng chờ, 390 × 844 | Bấm Luật chơi, bấm mục Bảng giá, bấm Đóng | Màn luật phủ kín màn hình, không tràn ngang; sơ đồ đủ 40 ô, bảng đủ 22 ô đất; vốn, lương, mốc thuê, giá đúng số của `packages/rules`; bấm mục thì cuộn tới mục đó; đóng thì về đúng màn cũ | YC-101 | E2E | |
| AC-22 | Chính | Ván hai người, cả hai máy đang để Ngồi cạnh nhau | Một người bấm một câu trêu; người kia chuyển sang Chơi từ xa rồi câu trêu tới lần nữa | Lần đầu chỉ máy người trêu phát tiếng, máy kia chỉ hiện chữ; lần sau máy kia cũng phát bằng giọng nhân vật của người trêu | YC-109, YC-115 | E2E | |
| AC-23 | Chính | Để Ngồi cạnh nhau, là mặc định | Lần lượt: tới lượt, trả thuê, mua lại đất, ra đôi vào nhà người khác, thuê tăng, hết lượt, đang xóc, chọn người đi trước, tạm dừng | Mỗi việc nhiều nhất một máy nói: máy của người đang tới lượt, riêng ra đôi là máy chủ nhà; hết lượt, đang xóc, chọn người đi trước, tạm dừng thì không máy nào nói. Chơi từ xa thì mỗi máy vẫn nói câu của mình | YC-115 | E2E | |
| AC-24 | Chính | Đang chơi, 1366 × 768 | Có người đứng ở ô đang mua, xây hay mua lại | Bàn phóng nhẹ 1,8 lần vào ô đó, thẻ mua không che ô; quyết định xong thì về toàn bàn; thu thuê thì đứng yên | YC-146 | E2E | Pass (26-12-2026) |
| AC-25 | Chính | Đang chơi, 1366 × 768, bàn đang ở toàn cảnh | Bấm nút gần xa ở góc phải trên hai lần | Lần đầu phóng vào ô mình đứng, đọc được tên ô; lần sau về toàn bàn. Đang xóc thì luôn về toàn bàn, không có nút | YC-146 | E2E | Pass (26-12-2026) |
| AC-26 | Chính | Bất kỳ màn nào | Ấn giữ, bấm đúp, Ctrl+A, chuột phải | Không chữ nào bị bôi đen, không có bảng chọn; ô nhập (email, tên, giá, số tiền vay) vẫn chọn và dán được; nút chép link mời vẫn chép | YC-151 | E2E | Pass (26-12-2026) |
| AC-27 | Chính | Máy tính | F12, Ctrl+Shift+I, J, C, K, Ctrl+U (Mac: Cmd+Option) | Không mở gì; sao chép, dán, tải lại, toàn màn hình vẫn như thường. Vẫn mở được từ thực đơn trình duyệt: đây là để đỡ bấm nhầm, không phải lớp bảo mật | YC-151 | Unit | Pass (26-12-2026) |
| AC-28 | Chính | Đã thêm game vào màn hình chính | Mở từ biểu tượng | Mở như ứng dụng, không có thanh địa chỉ; link trong game vẫn ở trong ứng dụng | YC-153 | Unit | Pass (26-12-2026); chưa thử trên điện thoại thật |
| AC-29 | Chính | Màn đầu | Trình duyệt cho cài; hoặc đang dùng iPhone, iPad | Có nút "Cài game vào máy" (`install`): bấm thì trình duyệt hỏi cài, hỏi xong nút ẩn; iPhone thì hiện cách thêm từ nút Chia sẻ (`install-guide`). Đã cài hay trình duyệt không cài được thì không có nút | YC-153 | Unit, E2E | Pass (26-12-2026) |
| AC-30 | Chính | Kính giữ Thẻ thông hành và Vảy Rồng, Mực không giữ gì | Hai người mở balo (`tab-bag`) | Nút của Kính ghi 2 (`bag-count`), mở ra có tên, công dụng từng món; balo của Mực ghi "Balo đang trống" và mục "Người khác đang giữ" có hai món của Kính | YC-174 | E2E | Pass (27-12-2026) |
| AC-31 | Chính | Kính ở Đảo Mất Sóng, có Thẻ thông hành, tới lượt | Bấm "Dùng ngay" trong balo (`bag-use`) | Ra khỏi đảo, balo hết thẻ, số trên nút mất | YC-174 | E2E | Pass (27-12-2026) |

## 4. Quy tắc riêng
- **BR-CN25-01**: Lời hài hước chỉ ở lời nhân vật, giới thiệu và câu dẫn. Nút bấm, số tiền, lý do, nhật ký và cảnh báo ghi thẳng nghĩa. (nguồn: YC-53)
- **BR-CN25-02**: Camera tự phóng khi có việc ở một ô. Điện thoại dọc: đang chào mua, xây, mua lại, vừa thu thuê. Máy tính: chỉ khi đang chào mua, xây, mua lại, và phóng nhẹ hơn. Người chơi tự xoay hay phóng thì thôi tự động tới việc kế tiếp. (nguồn: YC-55, YC-146)
- **BR-CN25-03**: Việc đang chờ người chơi bấm (nút của lượt, đấu giá, trả lời giao dịch, phiếu, nợ) luôn thấy, dù đang mở bảng nào; giữ BR-CN15-03.
- **BR-CN25-04**: Huy hiệu hình của chủ lô vẫn còn trên bàn, để không chỉ dựa vào màu; giữ YC-32, YC-44.
- **BR-CN25-05**: Danh sách "Xem thử nhà" (công cụ thử của CN-16) bỏ khỏi trang; soi mẫu nhà bằng `?do=1`. (quyết định của Claude)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN25-L1**: Bản mẫu 24-12-2026 là chuẩn cho mọi màn trong ván: https://claude.ai/artifact/XxvCrM1CYkXYGmvrW2mVX8. Lấy số px, màu, chữ từ nguồn của mẫu, không đo bằng mắt. (nguồn: YC-85)
- **BR-CN25-L2**: Mỗi phase có giao diện phải chụp và so với mẫu ở 390 × 844 và 1440 × 900 trước khi xong phase. (nguồn: YC-85)
- **BR-CN25-L3**: Màn chưa có mẫu (chọn chỗ mở hội chợ, thẻ vừa rút) dùng lại khối của mẫu gần nhất: thẻ mua, "Đất của tôi". (quyết định của Claude)
- **BR-CN25-L4**: Ba nút: Giao dịch, Đất của tôi, Nhật ký. Bỏ khung đấu giá khỏi mọi màn. (nguồn: YC-68, YC-84)
- **BR-CN25-L5**: Tiếng thu sẵn trên máy phát triển, đưa vào web như ảnh. Phần mềm đọc chạy ngay trên máy đó, không gửi lời thoại, tên hay dữ liệu người chơi đi đâu. (nguồn: YC-92, BR-14)
- **BR-CN25-L6**: Giọng nói có ba mức: Ngồi cạnh nhau (mặc định), Chơi từ xa, Tắt. Ngồi cạnh nhau: mỗi máy chỉ phát giọng nhân vật của mình, và chỉ khi tới lượt mình, khi mình trêu, khi khách ra đôi vào nhà mình, khi mình thắng, khi cai ngục bắt mình. Chơi từ xa: máy nào cũng phát đủ câu hiện trên màn hình máy đó, kể cả câu trêu của người khác. Câu lặp mỗi lượt (chờ, tung, mở cốc, hết lượt) không cắt ngang câu đang nói; câu về tiền, nhà, thắng thua thì cắt. (quyết định của Claude)

## 5. Màn hình
| Màn | Điện thoại dọc | Máy tính |
| --- | --- | --- |
| Đăng nhập, sảnh | Nhân vật ở trên, thẻ kem sát đáy | Thẻ bên trái, nhân vật bên phải |
| Phòng chờ | Một nhân vật lớn, bốn ô chọn ở đáy | Bốn cột, cột đang chọn rộng hơn |
| Trong ván | Hàng trên: ba đối thủ, nút Tuỳ chọn. Hai hàng dưới: ba nút mở bảng (hoặc thẻ đang có việc), rồi thẻ tiền của mình cạnh nút của lượt | Đối thủ bên trái, thẻ ô bên phải, nút ở góc phải dưới |
| Giao dịch | Hai nửa trên dưới | Hai nửa trái phải |

Bảng Xây nhà, Nhật ký, Tuỳ chọn mở trên hàng nút của lượt, có nút đóng riêng (điện thoại), hay cột phải (máy tính).

## 7. Thiết kế kỹ thuật
- Nhân vật: nguồn vẽ ở `art/source/nhan-vat`, xuất WebP vào `apps/web/src/assets/nhan-vat`. Chân dung nhỏ có bảy nét theo `Mood`; hình lớn có ba nét.
- Bàn: `board/look.ts` giữ màu và ánh sáng. Tên ô vẽ vào một ảnh chung thay cho nhãn HTML; lớp nhãn HTML còn lại trong suốt, cho trình đọc màn hình.
- Ba mức hình (`Quality` ở `board/look.ts`): cao nhất đủ nét và có bóng đổ, giữa bớt điểm ảnh, thấp nhất bỏ cả bóng đổ. Người chơi chọn trong Tuỳ chọn (DY-47); dưới 30 khung mỗi giây thì `Watchdog` báo để nhắc; máy không có GPU vào thẳng mức thấp nhất.
- Vật liệu biên dịch ngầm (`compileAsync`) trước khung đầu, trang không đứng hình lúc bàn đang dựng.
- Lời nhân vật: `voice.ts`, hàm thuần từ trạng thái ván.

## 8. Phạm vi ảnh hưởng và rủi ro
| Thay đổi | Rủi ro | Cách giảm |
| --- | --- | --- |
| Dựng lại `App.tsx`, `index.css`, mọi màn | Cao | Giữ `data-testid`; chạy trọn e2e |
| Bóng đổ, đèn làm chậm máy yếu | Vừa | Chỉ vẽ khi có thay đổi; đo `?do=1` trước và sau |
| Ảnh nhân vật làm nặng màn đầu | Vừa | Tải theo màn; chân dung nhỏ tách tệp |

## 9. Lịch sử thay đổi
- 26-12-2026 · DY-44: thêm AC-28, AC-29 (cài game vào máy từ trang web; chưa làm APK).
- 26-12-2026 · DY-39: thêm AC-24, AC-25, sửa BR-CN25-02 (máy tính phóng nhẹ, có nút gần xa).
- 26-12-2026 · DY-42: thêm AC-26, AC-27 (chữ không bôi đen, chặn phím mở công cụ trình duyệt).
- 25-12-2026 · DY-30: thêm AC-23, sửa AC-22, BR-CN25-L6 (ngồi cạnh nhau thì mỗi lúc một máy nói).
- 25-12-2026: thêm AC-22, giọng cho câu trêu, câu ra đôi và màn kết thúc; thu bằng VieNeu-TTS thay cho Gemini ("TTS hay hơn gemini"), sửa BR-CN25-L5, L6.
- 24-12-2026 · DY-26: thêm AC-21 (màn Luật chơi). Mức phạt khi không chịu đi theo cai ngục không ghi trong luật, vì chủ dự án muốn giữ bất ngờ (YC-88).
- 24-12-2026 · DY-25: thêm AC-20 (chủ nhà nói khi khách ra đôi). AC-17 đến AC-19 dành cho phần giọng nói đang gác lại.
- 24-12-2026 · DY-24: thêm AC-17, AC-18, AC-19, BR-CN25-L5, BR-CN25-L6 (giọng nói).
- 24-12-2026: sửa AC-14: hàng đối thủ sát mép trên hơn (10 thay 44) theo góp ý khi chơi trên điện thoại; trình duyệt đã có thanh riêng nên không cần chừa chỗ thanh trạng thái
- 24-12-2026: làm xong giao diện của bàn 40 ô; bỏ quầng sáng, bàn giữ màu phẳng như bản mẫu
- 24-12-2026 · DY-17, DY-19: thêm AC-14, AC-15, AC-16; sửa AC-03, AC-05, AC-07, AC-10, AC-11, AC-13. Thêm mục 4.1.
- 24-12-2026 (DY-13): màn trong ván trên điện thoại dọc theo bản gọn đã duyệt. Sửa AC-03, thêm AC-10 … AC-13. Toàn bàn nhìn thẳng thay cho nhìn chéo; hình nhân vật lớn chỉ còn ở phòng chờ và giao dịch; lời nói tự tắt sau khoảng 3,6 giây; thẻ thu thuê tự nhường chỗ khi bàn lùi ra. Màn máy tính giữ nguyên.
- 23-12-2026: AC-07 đổi sang E2E. Đo bằng `?do=1` trên Intel HD 530, 1280 × 720, bàn đầy 45 công trình, mức hình cao nhất: 43,6 FPS, p95 34,6 ms. Khác bản mẫu có chủ đích: khách sạn che tên ô thì phần trên mờ đi (YC-33); máy tính gộp nút âm thanh và tạm dừng vào Tuỳ chọn.
- 23-12-2026: Tạo spec (DY-09). Bản mẫu đã duyệt nên không còn quyết định thiết kế để mở. Spec, plan và code đi chung một nhánh.
- 26-12-2026 · DY-33: hàng nút thêm Vay nợ, thành bốn nút (CN-35); sửa AC-14, cỡ và khe giữ nguyên.
- 26-12-2026 · DY-34: bỏ dòng tiền mặt ở màn Giao dịch (CN-37); sửa AC-07.
- 27-12-2026 · DY-53: thêm AC-30, AC-31 (balo).
