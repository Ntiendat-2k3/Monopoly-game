# Wiki: Cháy Túi (tên cũ: Bến Đèn 3D · Cypherpunk)

> Chế độ: Demo
> Nguồn: `ThietKe-CoTyPhu-3D-Cypherpunk.md` (20-12-2026), `ChuanBi-CongNghe.md` (20-12-2026, mục 7 chốt 21-12-2026), quyết định trong `CLAUDE.md` (21-12-2026) · Cập nhật: 25-12-2026

<!--
Dòng "Chế độ" áp cho cả dự án: `Thật` hoặc `Demo`. Demo: làm nhanh, chỉ test luồng chính. Đổi sang Thật theo /qt-spec mục 6.
Wiki giữ phần yêu cầu dùng chung cho nhiều chức năng. Chi tiết từng chức năng nằm ở docs/chuc-nang/CN-xx-<slug>/spec.md.
Cách chạy, cấu trúc code, giao thức, quy ước kỹ thuật nằm ở docs/code.md. Sửa wiki bằng /qt-wiki.
-->

## 1. Tổng quan
Cờ tỷ phú 3D chạy trên trình duyệt PC và điện thoại, chủ đề thành phố cypherpunk "Bến Đèn". 2–4 người mở link, vào phòng riêng, mua đất, xây nhà rồi khách sạn, mua lại đất của nhau, chơi đến khi chỉ còn một người chưa phá sản. Máy chủ giữ toàn quyền về luật và tiền để hai máy luôn thấy cùng một kết quả, kể cả khi mạng chập chờn.

**Làm:** bàn 40 ô và luật đủ một ván (mua, xây, thuê, mua lại, tạm giam, thẻ, hội chợ, nợ, phá sản, giao dịch); phòng chờ, phòng nhiều người qua mạng, lưu và khôi phục ván; đăng nhập và link mời; chọn nhân vật 2D; đủ 17–18 mô hình 3D (công trình theo khu, phà, ô sự kiện, ô đặc biệt, bến cảng); hiệu ứng xúc xắc, quân đi và âm thanh; đưa game lên mạng để mở được bằng link; chạy được trên điện thoại tầm trung.

**Không làm:**
- Tiền thật, ví điện tử (YC-04: tiền là CR hư cấu).
- Camera, micro, nhận diện khuôn mặt (thiết kế mục 1: "Chưa cần bật camera, micro").
- Đồng hồ kết thúc ván, thắng theo tổng tài sản (YC-01).
- Bàn 2D tối giản cho thiết bị yếu (thiết kế mục 6): để sau đợt D, chỉ làm nếu CN-17 đo thấy điện thoại tầm trung không đạt.
- Phòng trên 4 người: thiết kế đề xuất thử 2–4 người trước.
- Nhân vật và quân cờ kiểu mới cho v2: để sau khi cảnh xong (DY-32).

## 2. Vai trò
| Hành động | Người tới lượt | Người chơi khác (có ghế) | Người chưa có ghế | Chủ phòng [Giả định] |
| --- | --- | --- | --- | --- |
| Tung xúc xắc | ✓ | | | |
| Mua hoặc từ chối mua lô vừa đứng | ✓ | | | |
| Mua lại ô vừa trả thuê | ✓ | | | |
| Xây ở ô đang đứng, bán nhà, bán đất, đề nghị giao dịch | ✓ | | | |
| Trả nợ đang chờ | người đang nợ | người đang nợ | | |
| Đồng ý, từ chối hay trả giá giao dịch được đề nghị | | người được đề nghị | | |
| Đồng ý Lưu và tạm dừng | ✓ | ✓ | | |
| Xem bàn, nhật ký, thông tin ô | ✓ | ✓ | | |
| Vào phòng qua link mời (khi còn ghế trống, ván chưa bắt đầu) | | | ✓ | |
| Tạo phòng | | | ✓ | |
| Vào game ở phòng chờ, khi mọi người khác đã sẵn sàng | | chỉ chủ phòng | | |
| Chọn nhân vật, bấm Sẵn sàng (trừ chủ phòng) ở phòng chờ; Chơi ván mới khi ván kết thúc | | ✓ | | |
| Đồng ý cho bot đánh thay người vắng quá 90 giây | ✓ | ✓ | | |

Máy chủ tự làm: tung xúc xắc thật, rút thẻ, thu thuê, xử lý phá sản. Người chơi chỉ gửi lựa chọn (BR-01).

## 3. Yêu cầu
Không xóa, không đánh số lại YC. Chủ dự án đổi ý thì giữ dòng cũ, đổi cột Trạng thái, và thêm YC mới nếu cần (xem mục 10).
- **Nguồn**: `<tài liệu hoặc kênh> · <DD-MM-YYYY>`; YC đến từ một lần đổi yêu cầu thì `DY-xx · <kênh> · <DD-MM-YYYY>`. "Thiết kế" là `ThietKe-CoTyPhu-3D-Cypherpunk.md`.
- **Trạng thái**: `Hiệu lực` / `Thay bởi YC-<mới> (DY-xx)` / `Bỏ (DY-xx)`. YC đã thay hoặc đã bỏ không còn trong cột YC nguồn của mục 4.

| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| YC-01 | "chơi đến khi chỉ còn một người chưa phá sản. Không đặt đồng hồ kết thúc ván" | Ván kết thúc đúng một lần khi còn một người chưa bị loại; không giới hạn thời gian hay số vòng | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-02 | "thử trước với 2–4 người trong phòng riêng" | Phòng 2–4 ghế; ván bắt đầu khi đủ ít nhất 2 người | Ràng buộc | Mơ hồ (ai bấm bắt đầu) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-03 | "Thành phố Bến Đèn có 24 ô, gồm 15 lô trong 5 khu, 2 bến phà, 3 ô sự kiện, 1 ô phí, 1 điểm nhận lương, 1 ô tạm dừng và 1 ô điều chuyển" | Bản đồ cố định theo bảng "Bản đồ thử 24 ô", đi theo chiều tăng mã ô, 23 → 00 | Chức năng | Rõ | Thiết kế · 20-12-2026 | Thay bởi YC-67 (DY-17) |
| YC-04 | "Tiền trong ván tính bằng tín dụng hư cấu, ký hiệu CR. Không cần ví điện tử hay giao dịch tiền thật" | Mọi số tiền là CR, chỉ tồn tại trong ván | Ràng buộc | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-05 | "mỗi người 1.500. Tung hai xúc xắc để chọn người đi trước theo tổng cao nhất. Đến hoặc qua điểm xuất phát nhận 200" | Tiền đầu 1.500 CR; tung chọn thứ tự; đi tới hoặc qua ô 00 bằng bước đi thường nhận 200 CR | Chức năng | Mơ hồ (bằng tổng) | Thiết kế · 20-12-2026 | Thay bởi YC-51 (DY-07) |
| YC-06 | "Tung đôi: Đi và giải quyết ô rồi được tung tiếp. Lần đôi thứ ba liên tiếp trong một lượt đưa thẳng vào tù" | Đôi thì tung tiếp sau khi xử lý ô; đôi lần 3 vào ô 09 ở trạng thái Mất tín hiệu, không đi theo lần tung đó | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-07 | "Mua theo giá hoặc chuyển sang đấu giá. Người vừa từ chối mua vẫn được đấu. Không ai trả giá thì tài sản vẫn vô chủ" | Đứng ở lô hay phà vô chủ: mua theo giá niêm yết hoặc từ chối; từ chối thì mở đấu giá cho mọi người còn trong ván | Chức năng | Mơ hồ (giá) | Thiết kế · 20-12-2026 | Thay bởi YC-68 (DY-17) |
| YC-08 | "Bản thử dùng một lượt bỏ giá kín, cho phép bỏ qua, không tính người im lặng là đã đặt giá. Nếu bằng nhau, cho các bên đồng giá đấu lại một lần, sau đó dùng thứ tự ưu tiên luân phiên được công bố trước. Máy chủ giữ kín giá đến lúc chốt" | Mỗi người gửi một giá kín hoặc bỏ qua; giá cao nhất thắng; đồng giá đấu lại một lần rồi theo thứ tự ưu tiên luân phiên; giá chỉ công bố khi chốt | Chức năng | Mơ hồ (hết giờ, giá tối thiểu) | Thiết kế · 20-12-2026 | Bỏ (DY-17) |
| YC-09 | "Tự thu tiền thuê." / "Đủ nhóm màu làm tăng tiền thuê. … Đất đang thế chấp không sinh tiền thuê" | Máy chủ tự trừ người đứng, cộng chủ lô; không cần chủ đòi | Chức năng | Mơ hồ (bảng giá) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-10 | "Giá thuê nhà ga tăng theo số ga cùng chủ" (bản đồ dùng "Phà Đông và Phà Tây") | Thuê phà tăng theo số phà cùng chủ (1 hoặc 2) | Chức năng | Thiếu (con số) | Thiết kế · 20-12-2026 | Thay bởi YC-71 (DY-17) |
| YC-11 | "Đủ nhóm, không ô nào trong nhóm bị thế chấp. Xây đều từng lớp, tối đa 4 nhà mỗi ô. Khi mọi ô đạt 4, trả phí và hoàn 4 nhà … để đổi lấy 1 khách sạn. Kho chung có 32 nhà, 12 khách sạn" | Luật xây: đủ khu, xây đều, cấp 1–4 là nhà, cấp 5 là khách sạn, trả 4 nhà về kho; kho 32 nhà và 12 khách sạn | Chức năng | Mơ hồ (hết kho, phí xây) | Thiết kế · 20-12-2026 | Thay bởi YC-69 (DY-17) |
| YC-12 | "Dùng 1–4 vạch sáng trên đế để chỉ cấp nhà, đổi hẳn dáng công trình khi thành khách sạn" | Hiển thị cấp nhà bằng vạch sáng trên một mô hình | Chức năng | Rõ | Thiết kế · 20-12-2026 | Thay bởi YC-13 (DY-01) |
| YC-13 | "mỗi lô tối đa 4 nhà riêng (4 khe trên dải trong của ô), cấp 5 là khách sạn; mỗi khu một mẫu NODE và một mẫu HOTEL" | Mỗi nhà là một mô hình riêng trong 4 khe của ô; khách sạn chiếm cả dải; 5 khu × 2 mẫu | Chức năng | Rõ | DY-01 · CLAUDE.md · 21-12-2026 | Thay bởi YC-57 (DY-11) |
| YC-14 | "Vào thẳng tù thì kết thúc lượt, không nhận thưởng … Vẫn được thu thuê, giao dịch và xây. Có thể trả 50, dùng thẻ, hoặc thử tung đôi tối đa 3 lượt. … Trượt lần ba thì trả 50 và đi theo kết quả vừa tung" | Trạng thái Mất tín hiệu ở ô 09 theo luật tạm giam C1009, phí ra 50 CR | Chức năng | Rõ | Thiết kế · 20-12-2026 | Thay bởi YC-74 (DY-17) |
| YC-15 | "Vào ô 09 bằng bước đi bình thường thì được nghỉ an toàn. Ô 22 đưa quân thẳng tới 09 và áp trạng thái Mất tín hiệu … không nhận lương. Nhật ký ghi rõ lý do quân đổi vị trí" | Ô 09 đi tới thường thì không bị giam; ô 22 đưa vào 09 bị giam, không qua 00 | Chức năng | Rõ | Thiết kế · 20-12-2026 | Thay bởi YC-74 (DY-17) |
| YC-16 | "Sự kiện 03, 12, 20: Mỗi điểm rút một phong bì từ bộ thẻ chung" + ba lá Thư chuyển phát nhanh, Bảo trì máy phát, Thẻ thông hành; "Mỗi lá có mã riêng để khi nối lại giữa lúc lật thẻ, giao dịch chỉ xảy ra một lần" | Bộ thẻ chung xáo ở máy chủ; ba lá mẫu; mỗi lần rút có mã, tiền của lá chỉ trừ hay cộng một lần | Chức năng | Mơ hồ (số lá) | Thiết kế · 20-12-2026 | Thay bởi YC-75 (DY-17) |
| YC-17 | "Phí hạ tầng" (ô 15) | Đứng ô 15 phải trả phí cho ngân hàng | Chức năng | Thiếu (số tiền) | Thiết kế · 20-12-2026 | Thay bởi YC-73 (DY-17) |
| YC-18 | "Muốn giao dịch một đường phố, bán hết công trình trong nhóm cho ngân hàng trước. Không chuyển riêng một căn nhà giữa hai người" | Giao dịch lô, phà, CR giữa hai người; lô trong khu còn công trình thì không giao dịch được | Chức năng | Mơ hồ (gồm thẻ?) | Thiết kế · 20-12-2026 | Thay bởi YC-80 (DY-17) |
| YC-19 | "Bán công trình đều theo nhóm với nửa chi phí, có thể thế chấp sau khi dỡ hết công trình cùng nhóm. Chuộc theo giá thế chấp cộng 10%." / "Khi thiếu tiền, mở bảng trả nợ trước hiệu ứng." / "Khi nợ chưa giải quyết, không cho sang người tiếp theo" | Bảng trả nợ: bán công trình nửa giá, thế chấp, chuộc +10%; lượt dừng tới khi trả xong hoặc phá sản | Chức năng | Rõ | Thiết kế · 20-12-2026 | Thay bởi YC-77 (DY-17) |
| YC-20 | "Không thể trả nợ thì bị loại. Nợ người chơi thì chuyển tài sản còn lại cho chủ nợ … Nợ ngân hàng thì xoá thế chấp, thu hồi và đấu giá tài sản. Người cuối cùng còn lại thắng" | Phá sản và chuyển tài sản theo chủ nợ; công bố người thắng | Chức năng | Rõ | Thiết kế · 20-12-2026 | Thay bởi YC-46 (DY-02) |
| YC-21 | "Trình duyệt gửi hành động với mã ván, mã lệnh duy nhất, phiên bản trạng thái đang xem và lựa chọn. Không gửi đáp số xúc xắc hay số dư mới. … Nếu mã lệnh đã xử lý, trả kết quả cũ" | Máy chủ giữ quyền; lệnh có `commandId`, `stateVersion`; lệnh trùng không xử lý lần hai | Ràng buộc | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-22 | "Ghi kết quả ngẫu nhiên, giao dịch, phiên bản mới và trạng thái khôi phục trong cùng một giao dịch cơ sở dữ liệu. Khoá duy nhất theo ván và mã lệnh. Chỉ phát kết quả sau khi ghi thành công" + danh sách cần lưu ở mục 3 thiết kế | Lưu ván vào PostgreSQL trong một giao dịch mỗi lệnh; khôi phục được sau khi máy chủ khởi động lại | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-23 | "Rớt mạng thì giữ ghế, cho nối lại trong 90 giây, sau đó tạm dừng ở bước chưa xử lý. … Không tự phá sản khi đóng tab." / "Ngắt quyền điều khiển của tab cũ khi chuyển thiết bị" | Giữ ghế 90 giây; quá hạn thì ván tạm dừng chờ người đó; một ghế chỉ một tab điều khiển | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-24 | "phòng bạn bè có nút Lưu và tạm dừng khi tất cả đồng ý" | Bỏ phiếu tạm dừng; ván lưu lại, mở tiếp sau | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-25 | "Có thể chọn trước khi mở phòng chế độ bot thay tạm để tránh một người làm treo ván" | Bot đánh thay ghế đang mất kết nối | Chức năng | Thiếu (bot làm gì) | Thiết kế · 20-12-2026 | Thay bởi YC-48 (DY-04) |
| YC-26 | "Người chơi mở link, đăng nhập" / "Giữ mã phòng qua bước đăng nhập" / "Link mời không tự cấp quyền điều khiển ghế" | Link mời mang mã phòng; đăng nhập xong quay lại đúng phòng; ghế gắn với tài khoản do máy chủ xác minh | Chức năng | Mơ hồ (cách đăng nhập) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-27 | "Nếu đã có ghế trong ván đang chơi, đưa nút Chơi tiếp lên trước màn chọn nhân vật" | Người có ghế vào thẳng nút Chơi tiếp | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-28 | "Bốn bí danh gợi ý là Kính, Mực, Sóng và Lụa … huy hiệu tương ứng như thoi, vuông, tròn và tam giác." / "không có chỉ số cộng tiền hay thay đổi xác suất" / "Dùng ảnh WebP cho danh sách. Chỉ tải mô hình động của thẻ đang xem" | Màn chọn nhân vật: 4 bí danh, màu, huy hiệu; nhân vật không ảnh hưởng luật | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-29 | "Khi thu tiền thuê, chủ đất mỉm cười, số tiền bay ngắn từ người trả sang người nhận." / "Trên điện thoại chỉ một chân dung chạy hoạt ảnh" / "Sự kiện thiếu biểu cảm trở về trạng thái chờ, không được chặn lượt" | Chân dung 2D phản ứng theo sự kiện ván; hiệu ứng không chặn lượt | Chức năng | Mơ hồ (ảnh tĩnh hay rig) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-30 | "Chạm ô đất để xem chủ, nhóm, giá, tiền thuê hiện tại, tiền thuê sau nâng cấp và số dư sau giao dịch. Chỉ tô sáng các ô được xây hợp lệ" | Bảng thông tin ô; tô sáng ô xây được | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-31 | "Ở màn hình dọc, đặt nút hành động sát vùng ngón cái … PC có thể mở thông tin ở cột bên. Luôn có nút xem toàn bàn, nhật ký biến động tiền và tùy chọn giảm chuyển động" | Bố cục điện thoại dọc và PC; nút xem toàn bàn; nhật ký tiền; giảm chuyển động | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-32 | "Giữ số tiền và tên ô ở lớp HTML, không áp quầng sáng lên chữ. Người chơi có huy hiệu hình học cố định … Khi chọn ô, tăng sáng đường bao trong một nhịp rồi giữ yên. Bật giảm chuyển động thì đổi trạng thái ngay" | Quy tắc dễ đọc: chữ HTML, huy hiệu chủ đất trên ô, đường bao chọn ô | Phi chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-33 | "Sau khi thu nhỏ còn 64 px, người chơi vẫn nhận ra NODE … và HOTEL." / "Xoay bàn bốn hướng. Khi khách sạn che quân hoặc đè lên tên ô, tạm làm mờ tầng cao" | Mô hình nhận ra ở 64 px; xử lý che khuất khi xoay | Phi chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-34 | "hướng tới 60 FPS trên PC và tối thiểu 30 FPS ở điện thoại tầm trung" / "Đo trên Safari iOS và Chrome Android với cả bàn đầy" / "Chạy thử ít nhất 30 phút" | Mục tiêu hiệu năng và cách đo | Phi chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-35 | "Theo dõi số vòng giữa hai lần đổi chủ đất, số lượt chờ từ lúc người đầu tiên bị loại và tổng tiền lưu hành" | Ghi chỉ số cân bằng kinh tế của mỗi ván | Mong muốn ngầm | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-36 | "Bến phà (06, 18): Một mẫu lật gương, hoặc Đông/Tây riêng" / "Trạm phong bì sự kiện (03, 12, 20): Dùng lại 3 lần" / "Ô đặc biệt 00, 09, 15, 22: Nhận lương, Mất tín hiệu, Phí hạ tầng, Điều chuyển" / "Bến cảng giữa bàn: Cảnh nền, tải sau cùng" | 7–8 GLB ngoài NODE/HOTEL, cùng quy ước đế, gốc, 3 vật liệu; tổng 17–18 GLB | Chức năng | Mơ hồ (phà một hay hai mẫu) | ChuanBi-CongNghe mục 7 · 21-12-2026 | Thay bởi YC-82 (DY-17) |
| YC-37 | "Camera trực giao, lô đất, công trình, quân, hiệu ứng xúc xắc" / "gọi `invalidate()` suốt thời gian quân hay camera chuyển động" / "Ô đất, quân cờ huy hiệu và xúc xắc dựng bằng code" | Xúc xắc 3D lăn ra đúng kết quả máy chủ gửi; quân đi lần lượt từng ô tới đích; dựng bằng code, không cần GLB | Chức năng | Rõ | Thiết kế mục 3, 6 · 20-12-2026; ChuanBi-CongNghe mục 7 | Hiệu lực |
| YC-38 | "`apps/web`: Phòng chờ, nhân vật, cảnh 3D, giao diện thao tác và âm thanh" | Có âm thanh trong game | Chức năng | Thiếu (gồm những âm nào) | Thiết kế mục 3 · 20-12-2026 | Hiệu lực |
| YC-39 | "`apps/web`: Phòng chờ" / "Người chơi mở link, đăng nhập, chọn nhân vật 2D, vào phòng" | Phòng chờ trước ván: tạo phòng, thấy ghế và nhân vật của từng người, bắt đầu ván khi đủ 2–4 người | Chức năng | Mơ hồ (ai bắt đầu ván) | Thiết kế mục 3, đầu tài liệu · 20-12-2026 | Hiệu lực |
| YC-40 | "Web tĩnh → Vercel; server Colyseus WebSocket lâu dài → Railway hợp hơn" / "Node.js, TypeScript, Colyseus qua WSS" / "GLB và ảnh có mã phiên bản ở kho tệp" | Game chạy trên mạng: web tĩnh qua HTTPS, máy chủ qua WSS, mô hình có mã phiên bản; người chơi mở được bằng link | Ràng buộc | Mơ hồ (nơi triển khai) | ChuanBi-CongNghe mục 3 · 20-12-2026; Thiết kế mục 3 | Hiệu lực |
| YC-41 | "Tải cảnh bàn cơ bản trước, tải dần công trình và nhân vật. … thử Meshopt cho hình học, KTX2 cho texture lớn … Đo cả thời gian giải mã trước khi chọn" | Bàn chơi được trước khi mô hình tải xong; GLB nén Meshopt | Phi chức năng | Rõ | Thiết kế mục 6 · 20-12-2026 | Hiệu lực |
| YC-42 | "Dừng hoạt ảnh nhân vật khi tab bị ẩn. Lúc trở lại, đồng bộ trạng thái trước khi phát tiếp." / "số lần mất ngữ cảnh WebGL" | Tab ẩn thì ngừng hoạt ảnh; quay lại thì lấy trạng thái mới nhất rồi mới phát; mất ngữ cảnh WebGL thì dựng lại bàn, không mất ván | Phi chức năng | Mơ hồ (cách phục hồi WebGL) [Suy luận] | Thiết kế mục 6 · 20-12-2026 | Hiệu lực |
| YC-43 | "Ghi thời gian từ mở link đến khi bấm được, số byte tải ban đầu, thời gian khung hình p95, số lệnh vẽ, bộ nhớ và số lần mất ngữ cảnh WebGL" | Đo và ghi các chỉ số tải và khung hình trên thiết bị thật | Phi chức năng | Rõ | Thiết kế mục 6 · 20-12-2026 | Hiệu lực |
| YC-44 | "Khi trúng đấu giá, huy hiệu nhân vật hiện trên mép ô" | Lô có chủ hiện huy hiệu của chủ trên mép ô, xuất hiện ngay khi chốt đấu giá hay mua | Chức năng | Rõ | Thiết kế mục 4 · 20-12-2026 | Hiệu lực |
| YC-45 | "Tự tạo tranh lẫn rig và ghi nhận quyền của từng đầu vào" / "Tranh và rig đi kèm mặc định CC BY-NC-ND 4.0" | Hình nhân vật do dự án tự làm, không dùng tranh và rig đi kèm LangCore; ghi nguồn và quyền từng tài nguyên | Ràng buộc | Rõ | Thiết kế mục 4 · 20-12-2026 | Hiệu lực |
| YC-46 | "Không thể trả nợ thì bị loại. Nợ người chơi thì chuyển tài sản còn lại cho chủ nợ" (thiết kế) + "Trả về ngân hàng, vô chủ" (trả lời khi lập spec CN-08) | Phá sản: nợ người chơi thì tài sản về chủ nợ; nợ ngân hàng thì xoá thế chấp, lô và phà về vô chủ, không đấu giá; người cuối cùng còn lại thắng | Chức năng | Rõ | DY-02 · trả lời khi lập spec CN-08 · 21-12-2026 | Thay bởi YC-78 (DY-17) |
| YC-47 | "Có, như phá sản" (nút Bỏ cuộc); "Những người còn lại cho rời ván" (người vắng quá 90 giây) | Nút Bỏ cuộc tính như phá sản; người vắng làm ván tạm dừng thì những người có mặt cùng đồng ý là cho rời ván được | Chức năng | Rõ | DY-03 · trả lời khi lập spec CN-12 · 22-12-2026 | Hiệu lực |
| YC-48 | "Tiếp tục" (duyệt đề xuất: bot chỉ tung xúc xắc và trả nợ tối thiểu; mọi người đang kết nối cùng bỏ phiếu) | Người vắng quá 90 giây thì những người có mặt cùng đồng ý là bot đánh thay được; bot không mua, không xây, không giao dịch; người đó vào lại thì bot dừng | Chức năng | Rõ | DY-04 · trả lời khi lập spec CN-13 · 23-12-2026 | Hiệu lực |
| YC-49 | "Tiếp tục" (duyệt đề xuất: viết công cụ cho máy tự chơi vài nghìn ván, từ đó mới chỉnh giá và tiền thuê) | Công cụ mô phỏng chạy bằng đúng luật của game, báo độ dài ván, lợi thế người đi trước, sức mạnh từng khu; thử được mức giá mới trước khi sửa luật | Phi chức năng | Rõ | DY-05 · 23-12-2026 | Hiệu lực |
| YC-50 | "Tiếp tục" (duyệt đề xuất: khi tới lượt, bảng giao dịch chỉ ra lô còn thiếu để đủ khu và ai đang giữ; bấm một cái là điền sẵn đề nghị, vẫn sửa được trước khi gửi) | Gợi ý giao dịch để đủ khu, bấm là điền sẵn đề nghị; không tự gửi | Chức năng | Rõ | DY-06 · 23-12-2026 | Hiệu lực |
| YC-51 | "Tiếp tục" (duyệt đề xuất sau mô phỏng: người đi sau thêm 60 CR mỗi bậc đầu ván, 1500 / 1560 / 1620 / 1680) | Như YC-05, riêng tiền đầu ván theo thứ tự đi: người đi trước 1.500 CR, mỗi bậc đi sau thêm 60 CR | Chức năng | Rõ | DY-07 · 23-12-2026 | Thay bởi YC-81 (DY-17) |
| YC-52 | "Tiếp tục" (duyệt đề xuất sau mô phỏng: từ vòng 30, tiền thuê lô và phà gấp đôi) | Từ vòng 30 mọi khoản thuê gấp đôi để ván không kéo quá dài; hiện số vòng và báo trước | Chức năng | Rõ | DY-08 · 23-12-2026 | Thay bởi YC-79 (DY-17) |
| YC-53 | "Tên Bến Đèn vs nhân vật nghe hơi củ chuối, tôi muốn style hài hước 1 chút"; "đc, hãy triển theo style hài hước" (duyệt tên Cháy Túi, bốn biệt danh) | Tên game hiện cho người chơi là Cháy Túi. Bốn nhân vật có biệt danh: Kính Coong, Mực Một Nắng, Sóng Yếu, Lụa Đảo. Lời nhân vật hài hước; nút bấm, số tiền và lý do vẫn ghi rõ ràng | Giao diện | Rõ | DY-09 · 23-12-2026 | Hiệu lực |
| YC-54 | "về mặt UI/UX đang quá xấu"; "vẽ đc cái đó nhưng cũng phải code đc nhé, chứ k phải vẽ 1 đằng nhưng sản phẩm lại k hề giống"; "giao diện giống thiết kế này nhất có thể" | Mọi màn (đăng nhập, sảnh, phòng chờ, trong ván, giao dịch) và bàn 3D theo bản mẫu đã duyệt; nhân vật kiểu anime | Giao diện | Rõ | DY-09 · 23-12-2026 | Hiệu lực |
| YC-55 | "tôi đang làm ưu tiên mobile first game này nên tập trung trên mobile nhiều hơn" | Thiết kế cho điện thoại dọc trước. Trong ván, camera tự phóng vào ô đang có việc rồi lùi ra toàn bàn; có nút đổi qua lại | Giao diện | Rõ | DY-09 · 23-12-2026 | Hiệu lực |
| YC-56 | "Tìm hiểu về các kĩ thuật tối ưu tốc độ … để đảm bảo trải nghiệm web mượt mà smooth nhất có thể"; "ok" (duyệt làm nhóm mở trang nhanh và nhóm phản hồi khi bấm) | Màn đăng nhập hiện hình trong 2,5 giây trên mạng di động chậm; bấm nút thì màn hình phản hồi ngay, kết quả vẫn chờ máy chủ; trong ván không khựng khi vật mới hiện hay khi hạ mức hình | Chất lượng | Rõ | DY-10 · 23-12-2026 | Hiệu lực |
| YC-57 | "xây nhà tôi thấy có 1 ô con xanh thôi vậy, k có hình dáng ngồi nhà của từng ô à và hình dáng khi nâng cấp nữa" | Mỗi ô đất có nhà riêng một dáng; mỗi cấp 1–4 và khách sạn là một hình khác, to dần | Giao diện | Rõ | DY-11 · 23-12-2026 | Thay bởi YC-63 (DY-15) |
| YC-58 | "tung xúc xắc chưa có hiệu ứng, tôi muốn nó giống cái cốc úp lên cái đĩa bên trong là xúc xắc sóc khoảng 3s" | Bấm tung thì cốc úp lên đĩa, xóc khoảng 3 giây rồi mở ra đúng mặt máy chủ gửi | Giao diện | Rõ | DY-11 · 23-12-2026 | Hiệu lực |
| YC-59 | "đang tải và đang kết nối đang bị trùng lên nhau … đơn giản là cứ thay bằng icon loading"; "độ mượt khi click chưa smooth lắm" | Mọi lúc chờ chỉ có một vòng xoay; nút lún khi chạm, bảng trượt lên êm | Giao diện | Rõ | DY-11 · 23-12-2026 | Hiệu lực |
| YC-60 | "Tối ưu tốc độ của game bằng nhiều cách có thể giảm tải tính toán khi chưa cần thiết, làm cho cpu hay gpu bớt chịu tải để game đỡ lag và chậm, cơ chế cache" | Bớt việc cho CPU và GPU ở mỗi khung, chỉ tính lại thứ đã đổi, giữ lại kết quả dùng được; hình không xấu đi rõ rệt | Phi chức năng | Rõ | DY-12 · 23-12-2026 | Hiệu lực |
| YC-61 | "do thiết kế trên moblie lúc chơi bị tốn diện tích quá mất hết không gian nhìn màn hình, thiết kế lại giúp tôi"; "ok đó" (duyệt bản gọn) | Màn trong ván trên điện thoại dọc chỉ còn một hàng trên và hai hàng dưới; phần giữa để nhìn bàn | Giao diện | Rõ | DY-13 · 24-12-2026 | Hiệu lực |
| YC-62 | "nên thêm logic nhập mã phòng để vào để đỡ phải gửi link mã phong gồm 5 số random" | Mỗi phòng có mã 5 số ngẫu nhiên; người chơi nhập mã ở màn đầu là vào phòng, không cần link. Link mời vẫn dùng được | Chức năng | Rõ | DY-14 · 24-12-2026 | Hiệu lực |
| YC-63 | "tiệm mặt nạ tôi xây nó chỉ là ô xanh xanh nhỏ chứ k phải nhà con, 4 nhà con sẽ lên khách sạn, nhà k đc lấp hết ô đó sẽ đc hiển thị ở trên top"; "duyệt" (bản thiết kế) | Mỗi ô có 1–4 nhà con xếp hàng trên dải màu ở mép trên ô, tên và giá còn nguyên; cấp 5 thì khách sạn thay cả bốn nhà. Mỗi khu một kiểu mái | Giao diện | Rõ | DY-15 · 24-12-2026 | Hiệu lực |
| YC-64 | "chỉ là ô xanh xanh nhỏ"; "duyệt" (bản thiết kế) | Dấu chủ ô là huy hiệu tròn in mặt nhân vật, không lẫn với nhà | Giao diện | Rõ | DY-15 · 24-12-2026 | Hiệu lực |
| YC-65 | "Trên đt UI hơi mờ"; "duyệt" (bản thiết kế) | Trên điện thoại giữ hình nét: máy yếu thì bỏ quầng sáng trước, giảm độ nét sau | Phi chức năng | Rõ | DY-15 · 24-12-2026 | Hiệu lực |
| YC-66 | "tôi vẫn không biết xây nhà như nào, thế chấp là sao?"; "duyệt" (bản thiết kế) | Bảng Xây nhà xếp theo khu: thiếu ô nào, ai giữ, làm gì để có; đủ khu thì hiện nút xây kèm giá và tiền thuê. Thế chấp nằm riêng ở mục "Cần tiền gấp?", có câu giải thích | Giao diện | Rõ | DY-16 · 24-12-2026 | Thay bởi YC-84 (DY-19) |
| YC-67 | "tôi muốn scale bàn chơi lên cho giống Việt Nam"; "tôi k muốn tên tỉnh thành, tôi muốn tên địa danh bạn tự chế ra kiểu hài hước 1 chút"; "duyệt" | Bàn 40 ô: 22 ô đất trong 8 khu, 4 bến xe, 2 công ty, 6 ô thẻ, 2 ô mất tiền, 4 góc. Địa danh tự chế theo bảng "Bàn 40 ô" ở mục 6; mỗi ô đất có một câu đùa. Đi theo chiều tăng mã ô, 39 → 00 | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-68 | "ok" (duyệt bộ luật mới) | Đứng ở ô vô chủ: mua đúng giá niêm yết hoặc bỏ qua; bỏ qua thì ô vẫn vô chủ, không đấu giá | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-69 | "ok" (duyệt bộ luật mới) | Mua đất xong được xây ngay 1 nhà. Mỗi lần dừng lại đất của mình xây tối đa 2 cấp. Cấp 1–4 là nhà, cấp 5 là khách sạn. Chỉ xây ở ô đang đứng; không cần đủ khu, không cần xây đều, không có kho nhà | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-70 | "ok" (duyệt bộ luật mới) | Trả thuê xong, người đứng được mua lại ô đất đó với giá 2 × (giá đất + tiền đã xây), trả cho chủ cũ; nhà giữ nguyên; chủ cũ không từ chối được. Ô có khách sạn thì không mua lại được | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-71 | "duyệt" (bàn 40 ô) | 4 bến xe giá 200 CR; thuê 25, 50, 100, 200 CR theo số bến cùng chủ | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-72 | "duyệt" (bàn 40 ô) | 2 công ty giá 150 CR; thuê bằng 4 lần tổng điểm vừa tung, có cả hai thì 10 lần | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-73 | "duyệt" (bàn 40 ô) | Ô Phạt Nguội trả 200 CR, ô Mùa Cưới trả 100 CR cho ngân hàng | Chức năng | Rõ | DY-17 · 24-12-2026 | Thay bởi YC-97 (DY-26) |
| YC-74 | "duyệt" (bàn 40 ô) | Ô 10 Đảo Mất Sóng giữ luật Mất tín hiệu cũ: trả 50 CR, dùng thẻ, hoặc tung tìm đôi tối đa 3 lượt; trượt lần ba thì trả 50 và đi. Tự đi tới thì chỉ ghé thăm. Ô 30 Bị Tóm và đôi thứ ba đưa thẳng tới ô 10, không nhận lương, hết lượt | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-75 | "duyệt" (bàn 40 ô) | 3 ô Hên Xui, 3 ô Trời Ơi rút thẻ; thẻ kiểu đời thường, hài hước (trúng số, vượt đèn đỏ, đi đám cưới), có Thẻ thông hành; mỗi lá có mã riêng, tiền chỉ đổi một lần | Chức năng | Rõ | DY-17 · 24-12-2026 | Thay bởi YC-89 (DY-21) |
| YC-76 | "duyệt" (bàn 40 ô) | Dừng ở ô 20 Hội Chợ Quẩy thì chọn một ô đất của mình để thu thuê gấp đôi | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-77 | "ok" (duyệt bộ luật mới) | Thiếu tiền thì lượt dừng để bán nhà (nửa tiền xây mỗi cấp), bán đất, bến xe, công ty (nửa giá mua, về vô chủ) hoặc giao dịch. Không còn thế chấp và chuộc | Chức năng | Rõ | DY-17 · 24-12-2026 | Thay bởi YC-95 (DY-26) |
| YC-78 | "thế tôi muốn làm logic khi nào phá sản thì mới thua"; "ok" | Bán hết vẫn không đủ thì phá sản, rời ván. Nợ người chơi thì tiền và đất về chủ nợ; nợ ngân hàng thì đất về vô chủ. Người cuối cùng còn lại thắng | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-79 | "ok" (duyệt bộ luật mới) | Mọi khoản thuê ×1,5 từ vòng 20, ×2 từ vòng 30, ×3 từ vòng 40, làm tròn lên; hiện số vòng và báo trước mỗi lần tăng | Chức năng | Rõ | DY-17 · 24-12-2026 | Thay bởi YC-98 (DY-26) |
| YC-80 | "ok" (duyệt bộ luật mới) | Giao dịch đất, bến xe, công ty, CR, Thẻ thông hành giữa hai người; đất có nhà thì chuyển kèm nhà | Chức năng | Rõ | DY-17 · 24-12-2026 | Hiệu lực |
| YC-81 | "duyệt" (bàn 40 ô) | Người đi trước 2.000 CR, mỗi bậc đi sau thêm 60 CR; tung hai xúc xắc chọn người đi trước; tới hoặc qua ô 00 nhận 200 CR | Chức năng | Rõ | DY-17 · 24-12-2026 | Thay bởi YC-96 (DY-26) |
| YC-82 | "duyệt" (bàn 40 ô) | Mô hình cho bàn mới: bến xe (dùng 4 lần), 2 công ty, ô thẻ (dùng 6 lần), 2 ô mất tiền, 4 góc; cùng quy ước đế, gốc, 3 vật liệu | Giao diện | Rõ | DY-17 · 24-12-2026 | Thay bởi YC-86 (DY-20) |
| YC-83 | Duyệt mẫu dựng "Thị trấn giữa bàn" trên bảng thiết kế (24-12-2026) | Giữa bàn là thị trấn quanh một hồ tròn: hội chợ, phố nhà ống, làng quê, chợ. Cốc xúc xắc xóc và mở trên mặt hồ. Cảnh phải nhẹ, thay cho bến cảng | Giao diện | Rõ | DY-18 · 24-12-2026 | Hiệu lực |
| YC-84 | "ok" (duyệt spec CN-26 và các đề xuất, 24-12-2026), bảng thiết kế đã duyệt | Màn "Đất của tôi" xem đất theo khu, thuê từng cấp, giá người khác phải trả để mua lại; muốn xây phải đi trúng ô. Màn "Thiếu tiền" chọn bán nhà, bán đất cho đủ rồi mới bấm trả | Giao diện | Rõ | DY-19 · 24-12-2026 | Hiệu lực |
| YC-85 | "UI thì code giống vs thiết kế nhất có thể nhé" | Mọi màn trong ván và bàn 3D giống bản mẫu 24-12-2026: bố cục, cỡ, màu, câu chữ, góc nhìn; chỗ buộc phải khác thì báo | Giao diện | Rõ | DY-19 · 24-12-2026 | Hiệu lực |
| YC-86 | "đúng rồi đó, triển đi" (duyệt bản thiết kế, Q-23 A) | Ô không phải đất (bến xe, công ty, thẻ, mất tiền, bốn góc) chỉ in chữ và hình trên mặt ô như bản thiết kế, không có mô hình 3D | Giao diện | Rõ | DY-20 · 24-12-2026 | Thay bởi YC-87 (DY-21) |
| YC-87 | "ô nhà tù … kiểu là mặc định của game thì nên thêm mô hình vào ô đó như: nhận lương, trạm điện, nhà tù... Để game sinh động hơn" | 18 ô không phải đất có mô hình 3D nhỏ ở mép trong ô, cùng nét với thị trấn; tên, hình in và giá trên mặt ô vẫn đọc được | Giao diện | Rõ | DY-21 · 24-12-2026 | Hiệu lực |
| YC-88 | "khi mà bị vào tù có npc hiện lên màn hình … nói "mày đi theo tao vào tù nhanh" sẽ hiện 2 btn đi và không đi"; "Vs các trường hợp bị vào tù Bấm không đi mất 50 CR đến khi nào bấm đi thì thôi khi mất 50 CR thì cho nhân vật thoại thông báo" | Mọi lần bị đưa ra ô 10, cai ngục hiện lên màn hình người đó với hai nút "Không đi", "Đi". Mỗi lần "Không đi" mất 50 CR và nhân vật của người đó nói một câu; chỉ "Đi" mới xong. Không báo trước chuyện mất tiền | Chức năng | Rõ | DY-21 · 24-12-2026 | Hiệu lực |
| YC-89 | "hên xui và trời ơi nó không khác gì cơ hội và ... Trong cờ tỷ phú việt nam bạn tìm hiểu để đa dạng lá hơn, và có tương tác hiện 4 lá trên màn hình cho ng chơi chọn thì hay hơn" | 3 ô Hên Xui, 3 ô Trời Ơi: màn hình úp 4 lá, người chơi chọn một rồi lá lật ra. Lá đa dạng như Cơ Hội, Khí Vận: được tiền, mất tiền, đưa quân đi, mọi người góp, khao mọi người, thêm hay mất nhà, bị bắt, Thẻ thông hành. Lời đời thường, hài hước; mỗi lá có mã riêng, tiền chỉ đổi một lần | Chức năng | Rõ | DY-21 · 24-12-2026 | Hiệu lực |
| YC-90 | "chủ phòng tạo room khi tất cả thành viên khác sẵn sáng thì chủ phòng sẽ click vào game để vào" | Người tạo phòng là chủ phòng. Mọi người khác Sẵn sàng thì chủ phòng bấm "Vào game", ván mới bắt đầu; không tự bắt đầu nữa | Chức năng | Rõ | DY-22 · 24-12-2026 | Hiệu lực |
| YC-91 | "có làm được đường đi nối đến nhà tù không tôi muốn kiểu có ô tô chuyển động chở đến nhà tù"; "Nếu có tiếng còi xe cảnh sát càng tốt" | Trên bàn có đường nhựa chạy sát mép trong các ô, nối vào cổng tù ở ô 10. Bấm "Đi" thì xe cảnh sát đón quân ở ô bị bắt, chạy theo đường tới tù, hú còi suốt quãng đó | Giao diện | Rõ | DY-23 · 24-12-2026 | Hiệu lực |
| YC-92 | "Thoại game tôi muốn có tiếng nói để tăng độ đặc sắc của game … giọng nghe tự nhiên giống ng thật nhất có thể"; "Thế triển khai đi" (duyệt cách thu sẵn) | Nhân vật và cai ngục nói thành tiếng. Tiếng thu sẵn bằng phần mềm đọc tiếng Việt, mỗi người một giọng; câu đọc không có tên người chơi và số tiền, chữ trên màn hình giữ nguyên. Có nút tắt riêng | Giao diện | Rõ | DY-24 · 24-12-2026 | Hiệu lực |
| YC-93 | "sửa lần xóc ra đôi mà đi vào nhà của ng khác thì thoại opp hài hước và k bị mất tiền vì trường hợp xóc ra đôi đặc biệt vì nó đc xóc tiếp thì chưa tính là hết lượt" | Vừa ra đôi và còn được tung tiếp thì vào ô của người khác không phải trả thuê; chủ ô nói một câu hài hước. Lần tung không ra đôi thì trả như thường | Chức năng | Rõ | DY-25 · 24-12-2026 | Hiệu lực |
| YC-94 | "chủ phòng cũng phải đc chọn nhân vật" | Nhân vật gán sẵn lúc vào phòng chưa phải là đã chọn: người khác, kể cả chủ phòng, lấy được và hai bên đổi cho nhau. Chỉ nhân vật đã tự chọn hay đã sẵn sàng mới bị giữ | Chức năng | Rõ | DY-25 · 24-12-2026 | Hiệu lực |
| YC-95 | "phân phối dòng tiền … đảm bảo k thua quá nhanh dễ bị nản và bán thì đc khoảng 2/3 giá gốc chứ k còn 1 nửa" | Thiếu tiền thì lượt dừng để bán nhà (2/3 tiền xây mỗi cấp), bán đất, bến xe, công ty (2/3 giá mua, về vô chủ) hoặc giao dịch; làm tròn tới 5 CR. Không có thế chấp và chuộc | Chức năng | Rõ | DY-26 · 24-12-2026 | Thay bởi YC-169 (DY-52) |
| YC-96 | "phân phối dòng tiền … đảm bảo k thua quá nhanh dễ bị nản và bán thì đc khoảng 2/3 giá gốc chứ k còn 1 nửa" (đề xuất vốn, lương trình ngày 24-12-2026) | Người đi trước 2.500 CR, mỗi bậc đi sau thêm 60 CR; tung hai xúc xắc chọn người đi trước; tới hoặc qua ô 00 nhận 250 CR | Chức năng | Rõ | DY-26 · 24-12-2026 | Hiệu lực |
| YC-97 | "phân phối dòng tiền … đảm bảo k thua quá nhanh dễ bị nản và bán thì đc khoảng 2/3 giá gốc chứ k còn 1 nửa" (đề xuất phí) | Ô Phạt Nguội trả 100 CR, ô Mùa Cưới trả 50 CR cho ngân hàng | Chức năng | Rõ | DY-26 · 24-12-2026 | Hiệu lực |
| YC-98 | "phân phối dòng tiền … đảm bảo k thua quá nhanh dễ bị nản và bán thì đc khoảng 2/3 giá gốc chứ k còn 1 nửa" (đề xuất thuê theo vòng) | Mọi khoản thuê ×2 từ vòng 30, ×3 từ vòng 35, ×5 từ vòng 40; hiện số vòng và báo trước mỗi lần tăng | Chức năng | Rõ | DY-26 · 24-12-2026 | Hiệu lực |
| YC-99 | "phân phối dòng tiền … đảm bảo k thua quá nhanh dễ bị nản và bán thì đc khoảng 2/3 giá gốc chứ k còn 1 nửa" (đề xuất giá thuê) | Thuê ô có 3, 4 nhà và khách sạn giảm 25%, làm tròn tới 5 CR; đất trống, 1 và 2 nhà giữ nguyên | Chức năng | Rõ | DY-26 · 24-12-2026 | Hiệu lực |
| YC-100 | "Tiền thưởng và phạt đều tăng lên ở 2 ô bốc" | Mọi khoản tiền trong 28 lá Hên Xui, Trời Ơi gấp đôi; Thuế thu nhập từ 10% lên 20% | Chức năng | Suy luận (mức gấp đôi) | DY-26 · 24-12-2026 | Hiệu lực |
| YC-101 | "trong màn tạo phòng nên thêm btn luật chơi click popup hiện full màn hình đt để đọc luật chơi, chi tiết có vẽ các thứ như sơ đồ" | Nút Luật chơi ở màn tạo phòng và phòng chờ mở màn đọc luật phủ kín màn hình, có sơ đồ bàn, hình cấp nhà, biểu đồ thuê, bảng giá | Giao diện | Rõ | DY-26 · 24-12-2026 | Hiệu lực |
| YC-102 | "tôi nghiêng về hướng 1 để game trong có hồn hơn"; "tôi duyệt hòn đảo này, và cho cảnh chuyển động liên tục" (bản mẫu 25-12-2026) | Bỏ khung gỗ: 40 ô nằm trên một hòn đảo giữa biển, có bãi cát, cây, hải đăng, cầu tàu, đảo nhỏ. Sóng, thuyền, mây, hải âu, cá voi, vòng quay, xe con chuyển động liên tục | Giao diện | Rõ | DY-27 · 25-12-2026 | Hiệu lực |
| YC-103 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Mỗi việc trong lượt có 45 giây; hết giờ thì tự tung, tự bỏ qua khi đang hỏi mua hay xây, đang nợ thì tự bán vừa đủ để trả | Chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-104 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Tới lượt mình thì có tiếng, máy rung, chữ trên màn hình và tên tab đổi | Chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-105 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Lượt nhanh hơn: người khác tung thì xóc ngắn lại, hết việc thì lượt tự kết thúc (tắt được) | Chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-106 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Giao dịch xong và có người cháy túi thì hiện thẻ báo như thuê, thẻ | Chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-107 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Mở được Luật chơi khi đang trong ván | Chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-108 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Trong ván và phòng chờ có nút Về màn đầu, ghế vẫn giữ, thay cho Đăng xuất | Chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-109 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Trêu nhau bằng câu có sẵn, hiện cạnh người nói | Chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-110 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Người mới có mẹo ngắn đúng lúc trong ván đầu, mỗi mẹo hiện một lần | Chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-111 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Tên đối thủ đọc được, kể cả lúc chọn người đi trước | Phi chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-112 | "ok triển cả 3 nhóm" (duyệt 12 việc cải thiện UI/UX trình ngày 25-12-2026) | Điện thoại xoay ngang: nút từ 44 px, chữ đủ đọc | Phi chức năng | Rõ | DY-28 · 25-12-2026 | Hiệu lực |
| YC-113 | "tôi duyệt bản mẫu" (màn kết thúc ván và màu chủ ô, 25-12-2026) | Hết ván hiện màn kết quả: người thắng, thứ hạng, tổng tài sản, danh hiệu hài hước; khoe được bằng ảnh | Chức năng | Rõ | DY-29 · 25-12-2026 | Hiệu lực |
| YC-114 | "tôi duyệt bản mẫu" (màn kết thúc ván và màu chủ ô, 25-12-2026) | Ô có chủ được viền và phủ nhẹ màu của chủ; quân của mình có vòng vàng, nhìn cả bàn là nhận ra | Phi chức năng | Rõ | DY-29 · 25-12-2026 | Hiệu lực |
| YC-115 | "tránh trường hợp giọng ng khác khi chs ngồi cạnh nhau gây khó chịu, hoặc bạn đưa những giải pháp giúp đỡ khó chịu cho ng chơi" | Giọng nói có ba mức: Ngồi cạnh nhau (mặc định, mỗi lúc chỉ một máy nói), Chơi từ xa, Tắt | Giao diện | Rõ (cách làm do Claude chọn) | DY-30 · 25-12-2026 | Hiệu lực |
| YC-116 | "tối ưu hiệu suất của game, nghiên cứu và đưa ra giải pháp để game chơi mượt mà trơn chu" | Bàn chuyển động đều nhịp: bớt việc mỗi khung, cảnh nền đúng 30 khung mỗi giây, máy vẽ không kịp thì bớt điểm ảnh sớm hơn | Phi chức năng | Rõ | DY-31 · 25-12-2026 | Hiệu lực |
| YC-117 | "các mô hình đang hơi xấu do ghép là các khối hình … tôi muốn nó kiểu 3D thật như ngoài đời hơn"; "Giống thật như bản mẫu này" | Bộ hình mới (v2) giống bản mẫu "Đảo thật và rồng" (artifact 25-12-2026): cát, cỏ, gỗ, đá, nhà, cây có chất liệu thật, nắng và bóng đổ thật | Giao diện | Rõ | DY-32 · 25-12-2026 | Hiệu lực |
| YC-118 | "tôi cũng muốn biển chuyển động" | Biển có sóng thật: nhìn thấy đáy ở chỗ nông, sóng vỗ và bọt ở bờ, xa thì sẫm lại | Giao diện | Rõ | DY-32 · 25-12-2026 | Hiệu lực |
| YC-119 | "có con rồng bên dưới bao quanh đảo lúc ẩn lúc hiện"; "tôi muốn màu kiểu ma mị long vương"; "Lâu lâu lượn qua" | Rồng dài hơn nửa vòng đảo, thỉnh thoảng lượn qua, thân lúc chìm lúc nổi. Vảy đen ánh tím và ngọc, mắt sáng, bờm khói, sương tím, ngọc tím | Giao diện | Rõ (màu do Claude pha theo lời, chờ xem) | DY-32 · 25-12-2026 | Thay bởi YC-147 (DY-40) |
| YC-120 | "có sự kiện thì trồi lên gầm" | Có chuyện lớn trong ván thì rồng trồi lên gầm. Chuyện nào, rồng làm gì: theo đề xuất trong bản mẫu | Giao diện | Rõ | DY-32 · 25-12-2026 | Hiệu lực |
| YC-121 | "tôi muốn lần nâng cấp UI này khá mạnh nên muốn nó là v2 của game, còn bản hiện tại là v1"; "ok chốt theo phương án bạn khuyên" | v2 làm song song trong cùng repo, cùng máy chủ, ẩn sau link `?v2` tới khi xong. Người không có link vẫn chơi v1 và không tải thêm gì | Ràng buộc | Rõ | DY-32 · 25-12-2026 | Hiệu lực |
| YC-122 | "ok chốt theo phương án bạn khuyên cho đến khi hoàn thiện v2" | Xong cả bộ thì v2 thành mặc định, Tuỳ chọn có "Hình mới" và "Hình cũ" cho máy yếu, gắn nhãn `v2.0.0` | Giao diện | Rõ | DY-32 · 25-12-2026 | Hiệu lực |
| YC-123 | "Điện thoại để đo: redme note 13" | Chơi mượt trên Redmi Note 13: từ 30 khung mỗi giây | Phi chức năng | Rõ | DY-32 · 25-12-2026 | Hiệu lực |
| YC-124 | "ok chốt theo phương án bạn khuyên" (chỉ đổi cảnh 3D, cuối cùng chỉnh màu nút cho hợp) | Giao diện giữ bố cục, chỉ chỉnh màu và nút cho hợp cảnh mới | Giao diện | Rõ | DY-32 · 25-12-2026 | Hiệu lực |
| YC-125 | "tăng giảm tiền đc cùng dòng đó mặc định là nguyên giá"; "logic nhượng quyền nhà đang là free" | Trong màn Giao dịch, mỗi ô có giá riêng, chỉnh ngay trên dòng của nó; chọn ô là điền sẵn nguyên giá (đất cộng tiền nhà); về 0 là tặng. Máy chủ bù trừ hai bên còn một khoản | Chức năng | Rõ | DY-33 · 26-12-2026 | Hiệu lực |
| YC-126 | "ok theo đề xuất, làm luôn đi" (duyệt plan ba đợt) | Người được rủ trả giá lại được, qua lại tối đa 3 lần | Chức năng | Rõ | DY-33 · 26-12-2026 | Hiệu lực |
| YC-127 | "chưa có chế độ vay nợ bạn bè" | Vay bạn bè: thoả thuận số tiền, lãi 0, 10, 20 hay 50%, hạn 3, 5 hay 8 vòng, một ô đất làm tin nếu muốn. Tới hạn tự trừ; không trả nổi thì ô làm tin về người cho vay | Chức năng | Rõ | DY-33 · 26-12-2026 | Hiệu lực |
| YC-128 | "vay nợ … ngân hàng" | Vay ngân hàng: tối đa nửa giá trị nhà đất, trần 500 CR, lãi 20%, hạn 5 vòng, mỗi người một khoản. Đã mô phỏng 2, 3, 4 người và giữ nguyên các số này (26-12-2026) | Chức năng | Rõ | DY-33 · 26-12-2026 | Thay bởi YC-170 (DY-52) |
| YC-129 | "ok theo đề xuất, làm luôn đi" (duyệt plan ba đợt) | Xin khất nợ một lần, thêm 2 vòng; năn nỉ tiền thuê khi không đủ trả: chủ nhà lấy đủ, giảm nửa hay cho ghi nợ | Chức năng | Rõ | DY-33 · 26-12-2026 | Hiệu lực |
| YC-130 | "ok theo đề xuất, làm luôn đi" (duyệt plan ba đợt) | Lì xì: tặng tiền cho nhau kèm một câu có sẵn | Chức năng | Rõ | DY-33 · 26-12-2026 | Hiệu lực |
| YC-131 | "ok theo đề xuất, làm luôn đi" (duyệt plan ba đợt) | Vài lá thẻ mới cho người rút chọn một người trong bàn | Chức năng | Rõ | DY-33 · 26-12-2026 | Hiệu lực |
| YC-132 | "ok theo đề xuất, làm luôn đi" (duyệt plan ba đợt) | Danh hiệu cuối ván theo cách đối xử với nhau: chủ nợ, chúa chổm, ép giá, người tốt | Chức năng | Rõ | DY-33 · 26-12-2026 | Hiệu lực |
| YC-133 | "đã có vay nợ rồi thì ở tab giao dịch xóa mục giao dịch tiền đi đang bị trùng" | Màn Giao dịch không còn dòng tiền mặt; mỗi ô, mỗi thẻ có giá trên dòng của nó | Chức năng | Rõ | DY-34 · 26-12-2026 | Hiệu lực |
| YC-134 | "cứ 3 vòng sẽ có con rồng ở giữa phun nước lên và mỗi nhà sẽ đc số CR tương ứng vòng đó … vòng 1 mặc định rồng phun ... CR mỗi nhà(con số tùy bạn)" | Vòng 1 mỗi người 50 CR; cứ 3 vòng mỗi người được số vòng × 10, tối đa 100 CR; rồng trồi lên giữa hồ phun nước | Chức năng | Rõ | DY-34 · 26-12-2026 | Thay bởi YC-159 (DY-48) |
| YC-135 | "5 vòng là lấy tiền ngãu nhiên của 1 nhà cố định 100CR" | Cứ 5 vòng rồng lấy 100 CR của một người bất kỳ | Chức năng | Rõ | DY-34 · 26-12-2026 | Thay bởi YC-137 (DY-36) |
| YC-136 | "làm thêm hướng ứng thỉnh thoảng nghe tiếng sóng to vỗ vào bờ nữa" | Lâu lâu có một con sóng to: nghe tiếng ầm, thấy bọt tràn lên bãi cát | Giao diện | Rõ | DY-35 · 26-12-2026 | Hiệu lực |
| YC-137 | "cứ … 5 vòng thì thu đủ 200 nghĩa là mỗi ng 50 nếu k đủ lấy 200 của ng góp ít nhất còn đủ thì thôi" | Cứ 5 vòng rồng đòi cống 50 CR mỗi nhà. Mỗi người chọn kín 0, 50 hay 100. Đủ thì thôi; thiếu thì rồng lấy cả phần cống của người góp ít nhất | Chức năng | Rõ | DY-36 · 26-12-2026 | Thay bởi YC-159 (DY-48) |
| YC-138 | "case trộm nhưng chỉ trộm 20CR thôi" | Tên trộm chạy quanh bàn sau mỗi vòng, móc 20 CR của mỗi quân trên đường; dừng đúng ô hắn đứng thì lấy cả bao | Chức năng | Rõ | DY-36 · 26-12-2026 | Hiệu lực |
| YC-139 | "của trôi dạt bờ là khi có tiếng sóng" | Có tiếng sóng to thì một vali dạt lên một ô; ai đi tới hay đi ngang trước thì được | Chức năng | Rõ | DY-36 · 26-12-2026 | Thay bởi YC-164 (DY-50) |
| YC-140 | "bão đổ bộ" | Bão báo trước một vòng rồi vào một cạnh bàn, vài ô có nhà mất một cấp | Chức năng | Rõ | DY-36 · 26-12-2026 | Hiệu lực |
| YC-141 | "bà con thương" | Lâu lâu người nghèo nhất được một lá Hên Xui có tiền | Chức năng | Rõ | DY-36 · 26-12-2026 | Hiệu lực |
| YC-142 | "lưu ý nhớ test game để cân đối về tiền bạc tránh gây nản cho ng chơi và đảm bảo game hay cuốn hút" | Chốt số bằng mô phỏng: ván không kéo dài quá, không ai cháy túi vì các chuyện này | Phi chức năng | Rõ | DY-36 · 26-12-2026 | Hiệu lực |
| YC-143 | "Con rồng ngoi lên giữa hồ thì lúc ý bỏ xóc đĩa ra khi rồng chui xuống thì hiện lại, rồng ngoi lên làm thật ngầu" | Rồng trồi lên giữa hồ thì cốc đĩa chìm xuống nhường chỗ, rồng lặn xong mới nổi lại; màn trồi lên có nước nổ, sấm chớp, rung màn hình, camera hạ thấp lại gần | Giao diện | Rõ | DY-37 · 26-12-2026 | Hiệu lực |
| YC-144 | "các hành động sau như xúc xắc, bốc trời ơi, hên xui, phải xog thì mới hiện kết quả" | Tiền, nợ, đất, thẻ báo chỉ đổi khi việc trên bàn đã xong: cốc mở, lá lật hẳn, quân tới nơi, cảnh diễn tới lúc | Chức năng | Rõ | DY-38 · 26-12-2026 | Hiệu lực |
| YC-145 | "xem xét lại các vấn đề về bảo mật như: xss, cfrs, injection, call API liên rục" | Rà và chặn: chèn mã, giả lệnh, chèn dữ liệu, gọi dồn dập | Phi chức năng | Rõ | DY-38 · 26-12-2026 | Hiệu lực |
| YC-146 | "trải nghiệm có giống mobile về tính năng, đồ hoạ k" | Máy tính cũng phóng nhẹ tới ô đang mua hoặc xây, có nút gần xa để đọc tên ô | Giao diện | Rõ | DY-39 · 26-12-2026 | Hiệu lực |
| YC-147 | "tôi k muốn nó di chuyển liên tục, tăng độ dài và to của nó lên để nó nằm quán quanh đảo" | Rồng dài gần trọn một vòng và to hơn, nằm yên quấn quanh đảo, chỉ phập phồng thở. Màu như cũ: vảy đen ánh tím và ngọc, mắt sáng, bờm khói, sương tím, ngọc tím | Giao diện | Rõ | DY-40 · 26-12-2026 | Thay bởi YC-157 (DY-48) |
| YC-148 | "chỉ mỗi khi có sự kiện như: rồng thu, tặng tiền thì nó chuyển động lặn xuống lúc đó đảo rung rung rồi nó chui ra từ giữa hồ nước phun nước và có tiếng gầm 1 cái" | Rồng tặng tiền, thu đủ cống hay quắp tiền: rồng lặn, đảo rung, chui lên giữa hồ, phun nước, gầm một tiếng, xong về nằm quanh đảo | Giao diện | Rõ | DY-40 · 26-12-2026 | Hiệu lực |
| YC-149 | "lúc thu tiền thì lúc rồng hiện lên mọi ng mới bắt đầu đưa tiền" | Vòng đòi cống: rồng chui lên đứng giữa hồ trước, cả bàn mới góp; góp xong tiền bay vào miệng rồng, rồng mới lao xuống | Chức năng | Rõ | DY-41 · 26-12-2026 | Hiệu lực |
| YC-150 | "rồng bay chui lại xuống mặt nước làm thật và tự nhiên giúp tôi tạo cảm giác chân thật" | Rồng tung mình lên, bổ đầu xuống hồ; vòng thân đổ thấp dần theo, thân lượn sóng, nước toé quanh thân, đuôi quật nước rồi mới khuất | Giao diện | Rõ | DY-41 · 26-12-2026 | Hiệu lực |
| YC-151 | "Tất cả text trên trang k cho sao chép và k cho F12 để tăng trải nghiệm vì lắm lúc tôi ấn giữ lại thành bôi đen text" | Ấn giữ không bôi đen chữ, không bật bảng chọn; phím F12 và các phím mở công cụ trình duyệt không ăn. Ô nhập vẫn chọn, dán được | Giao diện | Rõ | DY-42 · 26-12-2026 | Hiệu lực |
| YC-152 | "Tối ưu tốc độ: liệt kê những phần cần tối ưu"; "Ok làm lần lượt" | Mở bàn không đứng hình, gói hình nhẹ hơn mà hình không xấu đi; rồi bớt việc mỗi khung cho máy yếu, hạ mức hình cho đúng lúc | Phi chức năng | Rõ | DY-43 · 26-12-2026 | Hiệu lực |
| YC-153 | "Có làm thành tệp APK để tải về máy k ?"; "Ok" (với đề xuất cài từ trang web trước) | Cài game vào máy ngay từ trang web, có biểu tượng riêng, mở ra không còn thanh địa chỉ; màn đầu có nút cài. Chưa làm tệp APK | Giao diện | Rõ | DY-44 · 26-12-2026 | Hiệu lực |
| YC-154 | "Thêm input nhập id phòng vì có thể vào phòng khác, thiết kế cho gọn nhé" | Ở phòng chờ có ô nhập mã để sang phòng khác, nằm gọn trong thẻ Mã phòng | Chức năng | Rõ | DY-45 · 26-12-2026 | Hiệu lực |
| YC-155 | "sao tôi k thấy rồng v?" | Rồng luôn có mặt quanh đảo, kể cả khi máy yếu bị hạ xuống mức hình thấp nhất | Giao diện | Rõ | DY-46 · 26-12-2026 | Hiệu lực |
| YC-156 | "mặc định là max setting nếu máy nào yếu quá có thể vào cài đặt và hạ đồ họa xuống … cái tối thiểu là đủ UI" | Ai mở game cũng ở đồ họa cao nhất, game không tự hạ; người chơi tự hạ trong Tuỳ chọn; mức thấp nhất vẫn đủ mọi thứ trên bàn | Giao diện | Rõ | DY-47 · 26-12-2026 | Hiệu lực |
| YC-157 | "cho rồng trạng thái ngủ đi và dài hơn chút nữa vì chưa ôm trọn đảo, ngủ thì đầu vs 1 chân đặt lên đảo tự nhiên nhất có thể"; "thay UI bằng con rồng này" | Rồng giáp xanh thép sẫm, sừng và bờm gai, thân ôm trọn vòng đảo; không có chuyện gì thì nhắm mắt ngủ, đầu và một tay gác lên mỏm cát phía sau đảo, thở đều | Giao diện | Rõ (đã duyệt bản mẫu) | DY-48 · 26-12-2026 | Hiệu lực |
| YC-158 | "thay tiếng gầm" | Rồng gầm bằng tệp ghi âm người dùng đưa | Giao diện | Rõ | DY-48 · 26-12-2026 | Hiệu lực |
| YC-159 | "giảm tần suất rồng xuất hiện 1 chút nhưng lại đổi lại sẽ thưởng, thu nhiều hơn … phù hợp vs chi tiêu của vòng" | Vòng 1 và 5 rồng tặng mỗi nhà 50 CR; từ vòng 10 cứ 5 vòng tặng 100 CR, nhân theo mức thuê của vòng (tới 500). Cứ 6 vòng đòi cống mỗi nhà 100 CR, cũng nhân theo mức thuê; chọn kín 0, một phần hay hai phần; thiếu thì rồng lấy cả phần cống của người góp ít nhất | Chức năng | Rõ (con số do Claude chọn theo mô phỏng) | DY-48 · 26-12-2026 | Thay bởi YC-160 (DY-49) |
| YC-160 | "logic lúc thu tiền giống vs thưởng tiền nhưng sẽ ít hơn 1 chút … nếu k gom đủ nó sẽ sẽ lấy của ng gom ít nhất" | Rồng tặng như YC-159: vòng 1 và 5 mỗi nhà 50 CR, từ vòng 10 cứ 5 vòng tặng 100 CR nhân theo mức thuê (tới 500). Cứ 6 vòng đòi cống mỗi nhà bằng 8 phần 10 mức đang tặng (40 tới 400); góp thiếu thì trả lại hết, người góp ít nhất trả cả phần cống | Chức năng | Rõ (mức 8 phần 10 do Claude chọn) | DY-49 · 27-12-2026 | Thay bởi YC-163 (DY-50) |
| YC-161 | "chân hơi lỗi khi đang thưởng, thu tiền, chỉnh lại đầu rồng cho đẹp … chỉnh màu vảy và tạo hình sao cho thật ngầu" | Nặn lại đầu và tay rồng, màu vảy ánh lục lam ngả tím; đứng giữa hồ thì quay mặt về người xem, tay không xoắn | Giao diện | Rõ | DY-49 · 27-12-2026 | Hiệu lực |
| YC-162 | "khi mới vào game có tiếng gầm nhưng tôi k nhìn thấy rồng thưởng CR" | Có tiếng gầm thì phải thấy rồng: rồng chưa tải xong thì đợi, đang ở tab khác thì mở lại sẽ diễn lại | Giao diện | Rõ | DY-49 · 27-12-2026 | Hiệu lực |
| YC-163 | "bỏ logic góp thiếu thì mọi ng đc trả lại tiền đi, vẫn lấy của mọi người, riêng ng góp ít nhất … vẫn lấy 200" | Rồng tặng và đòi như YC-160, nhưng đủ hay thiếu cũng giữ tiền đã góp. Thiếu thì người góp ít nhất trả đủ cả phần cống, thay cho phần mình đã góp | Chức năng | Rõ | DY-50 · 27-12-2026 | Hiệu lực |
| YC-164 | "Nhân tiền vali theo mức thuê, giống rồng"; "Thêm vài món bất ngờ không phải tiền … hoặc món xui nhẹ" | Có tiếng sóng to thì một vali dạt lên một ô; ai đi tới hay đi ngang trước thì được. Tiền trong vali nhân theo mức thuê; thêm Thẻ thông hành, thùng gạch cho một cấp nhà, ổ kiến lửa mất 20 CR | Chức năng | Rõ (tỉ lệ ra từng món do Claude chọn) | DY-50 · 27-12-2026 | Hiệu lực |
| YC-165 | "Tôi muốn đảo vỡ và làm 4"; "Tôi muốn cố định vòng 20, 21 thì chìm" | Vòng 20 rồng nổi giận báo trước, vòng 21 nó dìm đảo, đảo nổi lên vỡ làm bốn; nhà cao nhất của mỗi người mất một cấp | Chức năng | Rõ | DY-51 · 27-12-2026 | Hiệu lực |
| YC-166 | "vỡ và làm 4 xog thêm 8 ô mỗi chỗ vỡ 2 ô" | Bốn khe, mỗi khe hai ô mới; từ đó bàn có 48 ô | Chức năng | Rõ | DY-51 · 27-12-2026 | Hiệu lực |
| YC-167 | "vẫn thưởng, thu bthg như mọi người nhưng ai năm trên sẽ bị lùi về 3 ô" | Rồng thưởng hay đòi cống thì ai đứng ở ô khe bị sóng đẩy lùi ba ô, tiền nong vẫn như mọi người | Chức năng | Rõ | DY-51 · 27-12-2026 | Hiệu lực |
| YC-168 | "thêm 5 ô đặc biệt để game thú vị hơn"; duyệt bản mẫu "Đảo vỡ bốn" | Tám ô: Vảy Rồng, Xoáy Nước, Kho Báu, Miệng Rồng, Hơi Rồng, Đổi Thuyền, Ngọc Rồng, Cưỡi Rồng | Chức năng | Rõ | DY-51 · 27-12-2026 | Hiệu lực |
| YC-169 | "càng về sau bán nhà càng ít CR mà giá thuê khi giẫm phải lại quá cao có cân đối lại không" | Thiếu tiền thì lượt dừng để bán nhà, bán đất, bến xe, công ty (về vô chủ) hoặc giao dịch. Trước vòng 30 bán được 2/3 tiền đã bỏ ra, làm tròn tới 5 CR; từ vòng 30, lúc tiền thuê bắt đầu tăng, bán được đủ, không bao giờ lời. Mức thuê giữ nguyên | Chức năng | Rõ | DY-52 · 27-12-2026 | Hiệu lực |
| YC-170 | "ok làm" (duyệt: trần tăng theo tiền thuê) | Vay ngân hàng: tối đa nửa giá trị nhà đất, trần 500 CR, từ vòng 30 là 1.000, vòng 35 là 1.500, vòng 40 là 2.500; lãi 20%, hạn 5 vòng, mỗi người một khoản | Chức năng | Rõ | DY-52 · 27-12-2026 | Hiệu lực |
| YC-171 | "ok làm" (duyệt: không thua ngay khi nợ ngân hàng) | Tới hạn trả ngân hàng mà bán hết vẫn thiếu thì có một nhịp để vay bạn bè hoặc nhận lì xì; không xoay được mới thua | Chức năng | Rõ | DY-52 · 27-12-2026 | Hiệu lực |
| YC-172 | "ok làm" (duyệt: nhắc trước 1 vòng) | Trước hạn một vòng, trên bàn hiện số phải trả ở vòng sau và phần còn thiếu | Chức năng | Rõ | DY-52 · 27-12-2026 | Hiệu lực |
| YC-173 | "vali thêm thẻ trả thuê kế tiếp đc miễn" | Mở vali có thể ra Vảy Rồng: lần trả thuê kế tiếp được miễn, cùng luật với ô Vảy Rồng (mỗi người giữ một chiếc, tự dùng) | Chức năng | Rõ | DY-53 · 27-12-2026 | Hiệu lực |
| YC-174 | "thêm tính năng balo có để biết có những đồ gì" | Nút balo có số món đang giữ; mở ra thấy từng món, công dụng, lúc nào dùng được, và người khác đang giữ gì | Giao diện | Rõ | DY-53 · 27-12-2026 | Hiệu lực |
| YC-175 | "lúc vỡ đảo k đi đc ô tô thì thay bằng máy bay trực thăng" | Đảo đã vỡ thì trực thăng thay ô tô: trực thăng cảnh sát cẩu quân bị bắt ra tù, ba trực thăng bay quanh phố thay ba ô tô | Giao diện | Rõ | DY-54 · 28-12-2026 | Hiệu lực |
| YC-176 | "ok làm ma cháy túi trước đi"; "Ok duyệt" (bảng luật trình ngày 28-12-2026) | Cháy túi thì thành ma, mỗi vòng được dời tới một ô; ai dừng ở ô đó hay ô sát bên thì rơi 20 CR cho người nghèo nhất. Bỏ cuộc hay bị mời ra thì không thành ma | Chức năng | Rõ | DY-55 · 28-12-2026 | Hiệu lực |
| YC-177 | "Ok duyệt" (phần trên màn hình trình ngày 28-12-2026) | Quân hóa ma mờ bay lơ lửng, có nút Đi ám, chạm ô để chọn; hù trúng thì ma phóng to, có tiếng hú và thẻ báo; cuối ván có danh hiệu "Ma ám dai nhất" | Giao diện | Rõ | DY-55 · 28-12-2026 | Hiệu lực |
| YC-178 | "tôi muốn làm chế độ 2 là rồng chui dưới hồ lên mà kéo đảo ra khỏi mặt nước bay qua cổng trời và thành đảo bay" | Vòng 21 có kiểu đảo thứ hai: rồng kéo đảo bay qua cổng trời, chín rồng quấn trụ đứng xa đảo giăng xích giữ đảo, rồng chính hóa rồng thánh quang | Chức năng | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-179 | "Đến vòng 21 chủ phòng là ng chọn" | Tới vòng 21 chủ phòng chọn đảo vỡ hay đảo bay; 20 giây không chọn thì máy chọn ngẫu nhiên | Chức năng | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-180 | "4 góc bị vỡ … chỗ bị vỡ thì thêm các ô mơi vào và nằm trên mây" | Bốn góc đảo vỡ, thêm tám ô mây: Đào Tiên, Khóa Xích, Chuông Trời, Gió Lành, Cầu Vồng, Sét Trời, Gương Thần, Tòa Sen | Chức năng | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-181 | "mỗi lần rồng thưởng hay phạt thì trứng nứt một vết, đủ ba vết thì nở" | Rồng mẹ thưởng hay đòi cống thì trứng nứt một vết, ba vết thì nở; lúc nở chín rồng phun lửa, cả đảo dừng lại xem | Chức năng | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-182 | "mỗi vòng nó sẽ tự lấy của tất cả ng chơi 50CR … đến vòng 40 … nó sẽ đậu trên nóc 1 nhà ngẫu nhiên ai giẫm vào nhà đó sẽ không bị mất tiền thuê" | Rồng con mỗi vòng ăn 50 CR của mỗi người; từ vòng 40 mỗi vòng đậu lên một nhà, ai dừng ở đó khỏi trả thuê | Chức năng | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-183 | "ai đi vào nhà mình sẽ đc thêm 200CR còn đi vào nhà đối phương sẽ chịu nửa giá (chỉ hoạt động khi rồng con nở)" | Chúc Phúc: từ khi trứng nở, trên cạnh rồng mẹ nhìn, về nhà mình được 200 CR, vào nhà người khác trả nửa | Chức năng | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-184 | "Thay tác dụng ô sao bằng là thẻ trả 1 nửa tiền thuê tiếp theo" | Vòng sen mười hai ô quanh ổ rồng, lên xuống ở bến xe: Sao Vàng (thẻ Nửa Thuê), Sao Băng, Nguyệt Thực, Thang Xuống | Chức năng | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-185 | "tôi thích UI đêm sao nhất"; "khi vào tù rồng con chở (rồng con này k phải từ trứng nhé)"; "làm lại 2 chân sau của rồng giống 2 chân trước" | Hình theo bản mẫu đã duyệt: đêm sao, vườn địa đàng, suối đổ ở bốn góc, rồng bốn chân, cánh có khớp, nằm quấn quanh trứng; rồng nhỏ chở vào tù | Giao diện | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-186 | "vs map trên trời bỏ logic đấm mây đen thì thụt 1 cấp và trộm đi nhé, map trên trời sẽ k có 2 tính năng đí" | Trên đảo bay không có bão và không có tên trộm | Chức năng | Rõ | DY-56 · 28-12-2026 | Hiệu lực |
| YC-187 | "Sao băng bá quá, kéo 1 ng về ô của mình nếu trả 9000 là thua luôn đấy"; "Kiểu 1 đi" | Sao Băng và Chuông Trời: khách đưa tiền mừng, nhiều nhất bằng một lần rồng thưởng (100 tới 500 CR), không trả tiền thuê | Chức năng | Rõ | DY-57 · 28-12-2026 | Hiệu lực |
| YC-188 | "Rồng nhìn trong bao lâu ? Chúc phúc ý" | Bàn ghi ngay ở cạnh rồng nhìn: Chúc Phúc còn mấy vòng | Chức năng | Rõ | DY-58 · 28-12-2026 | Hiệu lực |
| YC-189 | "Map này đã perfect chưa"; "Ok" (duyệt đề xuất cắt ván kéo quá dài) | Từ vòng 60 rồng mẹ thôi chúc phúc, thuê về đủ giá | Chức năng | Rõ | DY-59 · 28-12-2026 | Hiệu lực |
| YC-190 | "Xúc xắc ở đâu v"; "Ok" (duyệt đề xuất giữ xúc xắc lại) | Trên đảo bay, xúc xắc nằm lại phía trên ổ rồng tới khi quân đi xong mới ẩn | Chức năng | Rõ | DY-59 · 28-12-2026 | Hiệu lực |
| YC-191 | "Tính năng nước dâng hay đó làm đi" (duyệt đề xuất của Claude) | Đảo vỡ bốn: từ vòng 40, mỗi lần rồng tới thì một trong bốn mảnh bị ngập, ai dừng ở đó khỏi trả thuê cho tới lần rồng tới sau; vòng 60 nước rút hẳn | Chức năng | Rõ | DY-60 · 29-12-2026 | Hiệu lực |

## 4. Chức năng
Mỗi chức năng là một phần trọn vẹn người chơi thấy và kiểm được, gồm đủ các tầng (luật, máy chủ, giao diện), cỡ 2–8 ngày công. Cột Spec do `/qt-spec` điền. Tình trạng CN lấy từ repo (quy tắc chung mục 8), không ghi ở đây.

| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec |
| --- | --- | --- | --- | --- | --- |
| CN-01 | Nền móng: phòng, bàn 24 ô, tung theo lượt, chống lệnh trùng | YC-02, YC-67, YC-04, YC-21 | — | 0 | |
| CN-02 | Bắt đầu ván và di chuyển | YC-96, YC-06 | CN-01 | A | chuc-nang/CN-02-bat-dau-van-va-di-chuyen/spec.md |
| CN-03 | Mua ô vô chủ (đấu giá đã bỏ) | YC-68 | CN-02 | A | chuc-nang/CN-03-mua-lo-va-dau-gia-kin/spec.md |
| CN-04 | Thu tiền thuê lô và phà | YC-09, YC-71, YC-93 | CN-03 | A | chuc-nang/CN-04-thu-tien-thue-lo-va-pha/spec.md |
| CN-05 | Xây nhà và khách sạn | YC-69, YC-63, YC-84, YC-99 | CN-04 | A | chuc-nang/CN-05-xay-nha-va-khach-san/spec.md |
| CN-06 | Đảo Mất Sóng (tạm giam) | YC-74, YC-88 | CN-02, CN-04 | A | chuc-nang/CN-06-mat-tin-hieu-tam-giam/spec.md |
| CN-07 | Thẻ sự kiện và phí hạ tầng | YC-89, YC-97, YC-100 | CN-04, CN-05, CN-06 | A | chuc-nang/CN-07-the-su-kien-va-phi-ha-tang/spec.md |
| CN-08 | Trả nợ, bán tài sản, phá sản và kết thúc ván | YC-01, YC-169, YC-78, YC-84 | CN-05, CN-07 | A | chuc-nang/CN-08-tra-no-the-chap-pha-san-va-ket-thuc-van/spec.md |
| CN-09 | Giao dịch giữa người chơi | YC-80 | CN-05, CN-07, CN-08 | A | chuc-nang/CN-09-giao-dich-giua-nguoi-choi/spec.md |
| CN-10 | Lưu ván và khôi phục sau khởi động lại | YC-22 | CN-08 | B | chuc-nang/CN-10-luu-van-va-khoi-phuc-sau-khoi-dong-lai/spec.md |
| CN-11 | Đăng nhập, link mời và Chơi tiếp | YC-26, YC-27, YC-62 | CN-01 | B | chuc-nang/CN-11-dang-nhap-link-moi-va-choi-tiep/spec.md |
| CN-12 | Rớt mạng, chuyển thiết bị, Lưu và tạm dừng | YC-23, YC-24, YC-47 | CN-10, CN-11, CN-03, CN-08, CN-09 | B | chuc-nang/CN-12-rot-mang-chuyen-thiet-bi-luu-va-tam-dung/spec.md |
| CN-13 | Bot thay tạm | YC-48 | CN-02, CN-03, CN-06, CN-08, CN-09, CN-12 | D | chuc-nang/CN-13-bot-thay-tam/spec.md |
| CN-14 | Chọn nhân vật và chân dung 2D | YC-28, YC-29, YC-44, YC-45, YC-64 | CN-03, CN-04, CN-08, CN-15, CN-19, CN-20 | C | chuc-nang/CN-14-chon-nhan-vat-va-chan-dung-2d/spec.md |
| CN-15 | Thông tin ô, nhật ký tiền, bố cục điện thoại và PC | YC-30, YC-31, YC-32 | CN-04, CN-05, CN-08, CN-10, CN-20 | C | chuc-nang/CN-15-thong-tin-o-nhat-ky-tien-bo-cuc-dien-thoai-va-pc/spec.md |
| CN-16 | Công trình 3D theo khu | YC-63, YC-33 | CN-01, CN-05, CN-15 | C | chuc-nang/CN-16-cong-trinh-3d-theo-khu/spec.md |
| CN-17 | Hiệu năng, tải dần và chỉ số trên thiết bị thật | YC-34, YC-35, YC-41, YC-42, YC-43, YC-56, YC-59, YC-60, YC-65, YC-116, YC-152 | CN-10, CN-14, CN-15, CN-16, CN-18, CN-19, CN-21 | D | chuc-nang/CN-17-hieu-nang-tai-dan-va-chi-so-tren-thiet-bi-that/spec.md |
| CN-18 | Mô hình phà, ô sự kiện, ô đặc biệt và bến cảng | YC-87 | CN-15, CN-16 | C | chuc-nang/CN-18-mo-hinh-pha-o-su-kien-o-dac-biet-va-ben-cang/spec.md |
| CN-19 | Xúc xắc, quân đi từng ô và âm thanh | YC-37, YC-38, YC-58, YC-91, YC-136, YC-144 | CN-02, CN-06, CN-15 | C | chuc-nang/CN-19-xuc-xac-quan-di-tung-o-va-am-thanh/spec.md |
| CN-20 | Phòng chờ: tạo phòng, ghế, bắt đầu ván | YC-39, YC-90, YC-94, YC-154 | CN-11, CN-08, CN-10 | B | chuc-nang/CN-20-phong-cho-tao-phong-ghe-bat-dau-van/spec.md |
| CN-21 | Đưa game lên mạng | YC-40, YC-145 | CN-01, CN-10, CN-11 | B | chuc-nang/CN-21-dua-game-len-mang/spec.md |
| CN-22 | Mô phỏng cân bằng kinh tế | YC-49 | CN-02, CN-03, CN-04, CN-05, CN-06, CN-07, CN-08, CN-09, CN-13 | D | chuc-nang/CN-22-mo-phong-can-bang-kinh-te/spec.md |
| CN-23 | Gợi ý giao dịch | YC-50 | CN-09, CN-05 | D | chuc-nang/CN-23-goi-y-giao-dich/spec.md |
| CN-24 | Thuê tăng theo vòng | YC-98 | CN-04, CN-05, CN-10, CN-15, CN-17, CN-22 | D | chuc-nang/CN-24-thue-gap-doi-tu-vong-30/spec.md |
| CN-25 | Giao diện Cháy Túi | YC-53, YC-54, YC-55, YC-61, YC-85, YC-92, YC-93, YC-101, YC-115, YC-146, YC-151, YC-153, YC-174 | CN-11, CN-14, CN-15, CN-16, CN-17, CN-18, CN-19, CN-20, CN-23, CN-24 | D | chuc-nang/CN-25-giao-dien-chay-tui/spec.md |
| CN-26 | Bàn 40 ô, địa danh Cháy Túi, công ty và Hội Chợ Quẩy | YC-67, YC-72, YC-76, YC-83, YC-99, YC-102 | CN-02, CN-04, CN-07, CN-10, CN-15, CN-16, CN-18, CN-25 | E | chuc-nang/CN-26-ban-40-o-dia-danh-chay-tui-cong-ty-va-hoi-cho-quay/spec.md |
| CN-27 | Mua lại đất của người khác | YC-70 | CN-03, CN-04, CN-05, CN-08, CN-10 | E | chuc-nang/CN-27-mua-lai-dat-cua-nguoi-khac/spec.md |
| CN-28 | Nhịp chơi: đồng hồ, báo lượt, trêu nhau, mẹo ván đầu | YC-103, YC-104, YC-105, YC-106, YC-107, YC-108, YC-109, YC-110, YC-111, YC-112, YC-113, YC-114 | CN-02, CN-08, CN-09, CN-11, CN-12, CN-13, CN-19, CN-25 | F | chuc-nang/CN-28-nhip-choi/spec.md |
| CN-29 | v2: biển, bãi cát và ánh sáng thật | YC-117, YC-118, YC-121, YC-123, YC-157 | CN-17, CN-26 | G | chuc-nang/CN-29-v2-bien-bai-cat-va-anh-sang-that/spec.md |
| CN-30 | v2: thị trấn, cây, thuyền, hải đăng | YC-117, YC-123 | CN-29 | G | chuc-nang/CN-30-v2-thi-tran-cay-thuyen-hai-dang/spec.md |
| CN-31 | v2: nhà, khách sạn và mô hình ở ô | YC-117, YC-123 | CN-16, CN-18, CN-29 | G | chuc-nang/CN-31-v2-nha-khach-san-va-mo-hinh-o-o/spec.md |
| CN-32 | v2: rồng quanh đảo | YC-120, YC-123, YC-155, YC-157, YC-158, YC-161, YC-162 | CN-19, CN-28, CN-29 | G | chuc-nang/CN-32-v2-rong-quanh-dao/spec.md |
| CN-33 | v2 thành mặc định, chọn hình cũ hay mới | YC-122, YC-123, YC-124, YC-156 | CN-25, CN-30, CN-31, CN-32 | G | chuc-nang/CN-33-v2-thanh-mac-dinh-chon-hinh-cu-hay-moi/spec.md |
| CN-34 | Giá từng ô khi giao dịch và trả giá | YC-125, YC-126 | CN-08, CN-09, CN-23 | H | chuc-nang/CN-34-gia-tung-o-khi-giao-dich-va-tra-gia/spec.md |
| CN-35 | Vay bạn bè và ngân hàng | YC-127, YC-129, YC-170, YC-171, YC-172 | CN-08, CN-10, CN-13, CN-34 | H | chuc-nang/CN-35-vay-ban-be-va-ngan-hang/spec.md |
| CN-36 | Lì xì, lá chỉ mặt, danh hiệu đối xử | YC-130, YC-131, YC-132 | CN-07, CN-28, CN-35 | H | chuc-nang/CN-36-li-xi-la-chi-mat-danh-hieu-doi-xu/spec.md |
| CN-37 | Rồng giữa hồ phun nước, quắp tiền | YC-133, YC-143, YC-148, YC-150, YC-163, YC-162 | CN-24, CN-32, CN-34, CN-35, CN-36 | H | chuc-nang/CN-37-rong-giua-ho-phun-nuoc-quap-tien/spec.md |
| CN-38 | Chuyện bất ngờ trong ván | YC-138, YC-164, YC-140, YC-141, YC-142, YC-149, YC-163, YC-173 | CN-07, CN-19, CN-28, CN-32, CN-37 | H | chuc-nang/CN-38-chuyen-bat-ngo-trong-van/spec.md |
| CN-39 | Đảo vỡ bốn | YC-165, YC-166, YC-167, YC-168, YC-175, YC-191 | CN-26, CN-32, CN-37, CN-38 | H | chuc-nang/CN-39-dao-vo-bon/spec.md |
| CN-40 | Ma cháy túi | YC-176, YC-177 | CN-08, CN-28, CN-38, CN-39 | H | chuc-nang/CN-40-ma-chay-tui/spec.md |
| CN-41 | Đảo bay thánh quang | YC-178 → YC-190 | CN-32, CN-37, CN-38, CN-39, CN-40 | H | chuc-nang/CN-41-dao-bay-thanh-quang/spec.md |

## 5. Quy tắc chung
Chỉ ghi quy tắc dùng cho nhiều chức năng. Quy tắc riêng của một chức năng nằm trong spec của chức năng đó.
- **BR-01**: Máy chủ giữ quyền. Trình duyệt chỉ gửi lựa chọn kèm `gameId`, `commandId`, `stateVersion`; không gửi kết quả xúc xắc, số dư, vị trí hay chủ lô. (nguồn: YC-21)
- **BR-02**: Một `commandId` chỉ được xử lý một lần; gửi lại nhận kết quả cũ. Mỗi lá thẻ, mỗi khoản thuê, mỗi lần mua chỉ làm đổi tiền một lần, kể cả khi nối lại giữa chừng. (nguồn: YC-21, YC-89)
- **BR-03**: Tiền là CR hư cấu, số nguyên, không âm. (nguồn: YC-04; "số nguyên, không âm" là [Suy luận]: mọi giá trong thiết kế là số nguyên, thiếu tiền thì vào bảng trả nợ chứ không âm)
- **BR-04**: Luật là hàm thuần trong `packages/rules`; kết quả ngẫu nhiên (xúc xắc, xáo thẻ) do máy chủ tạo rồi truyền vào. (nguồn: [Suy luận] từ thiết kế mục 3 "Hàm luật thuần TypeScript, kiểm thử độc lập với đồ hoạ")
- **BR-05**: Khi còn nợ chưa xử lý, lượt không chuyển sang người tiếp theo. (nguồn: YC-169)
- **BR-06**: Đóng tab hay rớt mạng không bao giờ tự làm người chơi phá sản. Người vắng chỉ rời ván khi mọi người đang có mặt cùng đồng ý; có bot đánh thay thì vẫn phá sản được theo luật thường. (nguồn: YC-23, YC-47, YC-48)
- **BR-07**: Thứ tự bộ thẻ chỉ ở máy chủ, không đưa vào state công khai hay bản lưu gửi trình duyệt. (nguồn: YC-22, YC-89; đấu giá đã bỏ, DY-17)
- **BR-08**: Mọi biến động tiền và mọi lần quân đổi vị trí ngoài bước đi thường đều ghi nhật ký kèm lý do. (nguồn: YC-74, YC-31)
- **BR-09**: Bỏ (DY-17): không còn thế chấp.
- **BR-10**: Tên ô, số tiền, nút nằm ở lớp HTML; bật giảm chuyển động thì đổi trạng thái ngay, không hoạt ảnh. (nguồn: YC-31, YC-32)
- **BR-11**: Nhân vật không có chỉ số ảnh hưởng luật. (nguồn: YC-28)
- **BR-12**: Hoạt ảnh, chân dung, tải mô hình không bao giờ chặn lượt hay thao tác; tải lỗi thì dùng ảnh hay mô hình thay thế. (nguồn: YC-29, YC-41, thiết kế mục 1 "Không để việc tải ảnh động chặn thao tác")
- **BR-13**: Hiệu ứng chỉ trình diễn kết quả máy chủ đã chốt: xúc xắc dừng đúng số máy chủ gửi, quân dừng đúng ô máy chủ gửi; không có vật lý hay ngẫu nhiên phía trình duyệt quyết định kết quả. (nguồn: [Suy luận] từ YC-21 và YC-37)
- **BR-14**: Mọi tranh, rig, mô hình, âm thanh đưa vào game do dự án tự làm hoặc có quyền dùng rõ ràng, và được ghi nguồn. (nguồn: YC-45, thiết kế mục 5 "Kiểm tra điều khoản của mẫu")

## 6. Dữ liệu chính và phi chức năng
| Thực thể | Trường quan trọng | Ghi chú (nguồn, thời gian lưu, ai được xem) |
| --- | --- | --- |
| Ván | mã ván, phiên bản luật, `stateVersion`, bước hiện tại, thứ tự lượt, người thắng | Lưu tới khi ván kết thúc [Giả định]; công khai trừ phần ở BR-07 |
| Ghế | tài khoản, bí danh, nhân vật, vị trí, CR, trạng thái Mất tín hiệu và số lượt đã giam, chuỗi đôi, đã bị loại, kết nối | Công khai trong phòng |
| Đất, bến xe, công ty | chủ, cấp 0–5 (đất), đang có hội chợ | Công khai |
| Bộ thẻ | thứ tự còn lại, thẻ đang giữ | Thứ tự chỉ máy chủ (BR-07) |
| Khoản nợ | người nợ, chủ nợ, số CR | Công khai |
| Lệnh | `gameId`, `commandId`, người gửi, kết quả | Khoá duy nhất (ván, mã lệnh) |
| Nhật ký | thời điểm, sự kiện, CR đổi, lý do | Công khai trong phòng |

### Bàn 40 ô (YC-67)
Thuê ghi theo thứ tự đất trống, 1, 2, 3, 4 nhà, khách sạn. Đủ khu thì đất trống thu gấp đôi. Giá là bản đã chạy mô phỏng nháp, chốt khi lập spec.

| Khu | Phí xây mỗi cấp | Ô (giá mua) | Thuê |
| --- | --- | --- | --- |
| Xóm Cuối Tháng | 50 | 01 Xóm Mì Gói (60); 03 Hẻm Hết Tiền (60) | 4/20/60/135/240/340 |
| Phố Ăn Vặt | 50 | 06 Ngõ Trà Đá (100); 08 Chợ Trả Giá (100); 09 Quán Bún Quát (120) | 6/30/90/205/300/415; 8/40/100/225/340/450 |
| Khu Công Sở | 100 | 11 Dốc Deadline (140); 13 Tháp Họp Hoài (140); 14 Phố Tan Ca (160) | 10/50/150/340/470/565; 12/60/180/375/525/675 |
| Khu Sống Ảo | 100 | 16 Hồ Sống Ảo (180); 18 Đồi Check-in (180); 19 Cầu Nghìn Like (200) | 14/70/200/415/565/715; 16/80/220/450/600/750 |
| Miền Tình Trường | 150 | 21 Bến Ế (220); 23 Vịnh Thả Thính (220); 24 Đèo Người Yêu Cũ (240) | 18/90/250/525/655/790; 20/100/300/565/695/825 |
| Làng Thị Phi | 150 | 26 Làng Drama (260); 27 Phố Bóc Phốt (260); 29 Chung Cư Hóng Biến (280) | 22/110/330/600/730/865; 24/120/360/640/770/900 |
| Khu Đại Gia | 200 | 31 Đại Lộ Phông Bạt (300); 32 Biệt Thự Trả Góp (300); 34 Đảo Tổng Tài (320) | 26/130/390/675/825/955; 28/150/450/750/900/1050 |
| Đỉnh Xã Hội | 200 | 37 Dinh Nóc Nhà (350); 39 Lâu Đài Tỷ Phú Hụt (400) | 35/175/500/825/975/1125; 50/200/600/1050/1275/1500 |

Ô khác: 00 Lãnh Lương; 05 Bến Lỡ Chuyến, 15 Bến Nhồi Khách, 25 Bến Dài Cổ, 35 Bến Về Quê; 12 Điện Chập Chờn, 28 Nước Nhỏ Giọt; 02, 17, 33 Hên Xui; 07, 22, 36 Trời Ơi; 04 Phạt Nguội; 38 Mùa Cưới; 10 Đảo Mất Sóng; 20 Hội Chợ Quẩy; 30 Bị Tóm.

Phi chức năng: PC và điện thoại (dọc), 60 FPS PC / 30 FPS điện thoại tầm trung (YC-34); tiếng Việt; 2–4 người mỗi phòng; một tiến trình máy chủ, chưa cần Redis (thiết kế mục 3); chưa có dữ liệu nhạy cảm ngoài tài khoản đăng nhập.

## 7. Câu hỏi cho chủ dự án
| Mã | Câu hỏi | Vì sao cần | Chặn CN | Trả lời |
| --- | --- | --- | --- | --- |
| Q-01 | Bảng giá 15 lô và 2 phà (giá mua, thuê từ 0 nhà tới khách sạn, phí xây, giá thế chấp) lấy thế nào? A: bạn tự đặt; B: theo tỷ lệ bản C1009 rút về 5 khu, khu 1 rẻ nhất; C: Claude lập theo B rồi bạn duyệt. Đề xuất: C | Thiết kế chưa có bảng giá; mua, thuê, xây, nợ đều cần | — | Một phần (21-12-2026): C cho giá mua (spec CN-03 BR-CN03-01), thuê lô chưa có nhà (spec CN-04 BR-CN04-01), phí xây và thuê có nhà (spec CN-05 BR-CN05-01, -02). Giá thế chấp: nửa giá mua, chuộc +10% (spec CN-08 BR-CN08-01). Đã trả lời đủ. DY-06 (23-12-2026): phí xây Thượng Tầng 150 → 120 |
| Q-02 | Đủ cả khu mà chưa có nhà thì thuê tăng bao nhiêu? A: ×2 như C1009; B: ×1,5. Đề xuất: A | YC-09 nói "tăng" nhưng không nói bao nhiêu | — | A (21-12-2026): gấp đôi |
| Q-03 | Thuê phà: A: 50 CR khi có 1 phà, 100 CR khi có 2; B: 25 / 50. Giá mua phà 200 CR. Đề xuất: A | Bản đồ chỉ có 2 phà, không dùng được bảng 4 ga | — | A (21-12-2026): giá mua phà 200 CR (spec CN-03); thuê 50 / 100 CR (spec CN-04) |
| Q-04 | Phí hạ tầng ở ô 15 là bao nhiêu? A: 100 CR cố định; B: 10% tiền mặt; C: 20 CR mỗi nhà, 50 CR mỗi khách sạn. Đề xuất: A | YC-17 không có con số | — | A (21-12-2026): 100 CR cố định (spec CN-07) |
| Q-05 | Bộ thẻ có bao nhiêu lá? A: chỉ 3 lá mẫu, mỗi lá 2 bản (6 lá), hết thì xáo lại; B: viết thêm tới 12 lá. Đề xuất: A cho bản thử | YC-16 chỉ có 3 lá mẫu | — | A (21-12-2026): 3 lá mẫu × 2 bản, hết thì xáo lại (spec CN-07) |
| Q-06 | Đấu giá kín: giá tối thiểu và thời gian bỏ giá? A: tối thiểu 10 CR, 20 giây, hết giờ tính là bỏ qua; B: không giới hạn thời gian, chờ đủ người. Đề xuất: A | Không có giờ thì một người làm treo đấu giá | — | A (21-12-2026): 10 CR, 20 giây, hết giờ tính bỏ qua |
| Q-07 | Tung chọn người đi trước mà nhiều người cùng tổng cao nhất? A: chỉ những người đó tung lại; B: theo thứ tự vào phòng. Đề xuất: A | YC-05 không nói trường hợp bằng nhau | — | |
| Q-08 | Xây, bán, thế chấp, chuộc, đề nghị giao dịch: A: chỉ trong lượt mình (và khi đang trả nợ); B: bất kỳ lúc nào. Đề xuất: A | C1009 cho làm bất kỳ lúc nào, nhưng qua mạng dễ tranh chấp thứ tự lệnh | — | A (21-12-2026): trong lượt mình, chốt khi lập spec CN-05 |
| Q-09 | Hết nhà trong kho thì sao? A: không xây được tới khi có nhà trả về; B: đấu giá nhà khan hiếm như C1009. Đề xuất: A | Kho 32 nhà có thể hết khi 4 người | — | A (21-12-2026): chờ có nhà trả về |
| Q-10 | Đăng nhập bằng gì? A: Supabase Auth (email hoặc Google); B: chỉ đặt tên, nhớ trong máy; C: Supabase đăng nhập ẩn danh trước, liên kết email sau. Đề xuất: C | YC-26 cần xác minh để gắn ghế; B không khôi phục được khi đổi máy | — | A: Supabase Auth, Google hoặc email (22-12-2026, khi lập spec CN-11) |
| Q-11 | Lưu và tạm dừng cần ai đồng ý? A: mọi người đang kết nối; B: mọi người có ghế, kể cả người mất kết nối. Đề xuất: A | Người mất kết nối không bấm được, ván treo | — | A (22-12-2026): mọi người đang kết nối (spec CN-12) |
| Q-12 | Bot thay tạm làm gì? A: chỉ tung, trả nợ tối thiểu, không mua, không xây, không giao dịch; B: chơi đủ theo luật đơn giản. Ai bật: chủ phòng hay mọi người bỏ phiếu? | Quyết định phạm vi, chưa có ai là "chủ phòng" trong code | — | A (23-12-2026): chỉ tung, trả nợ tối thiểu; mọi người đang kết nối bỏ phiếu lúc có người vắng (spec CN-13) |
| Q-13 | Chân dung nhân vật: A: bộ ảnh tĩnh theo trạng thái trước, thay hoạt ảnh sau; B: đợi rig (LivLiv hoặc Cubism) rồi mới làm. Đề xuất: A | Thiết kế mục 4 cho phép ảnh tĩnh trước | — | A (22-12-2026): ảnh tĩnh theo trạng thái trước, vẽ vector trong code (spec CN-14) |
| Q-14 | Giao dịch được gồm gì? A: lô, phà, CR và Thẻ thông hành; B: chỉ lô, phà, CR. Có cho hứa trả sau không? Đề xuất: A, không hứa trả sau | YC-18 không nói thẻ và khoản hứa | — | A (21-12-2026): lô, phà, CR, Thẻ thông hành; không hứa trả sau (spec CN-09). Đổi ở DY-33: cho vay nợ (CN-35) |
| Q-15 | Có nút Bỏ cuộc không? A: có, tính như phá sản với ngân hàng; B: không. Đề xuất: A | Không có thì người chán chỉ đóng tab, ván phải chờ 90 giây rồi tạm dừng | — | A (22-12-2026): có, tính như phá sản; đang nợ người chơi thì tài sản về chủ nợ (spec CN-12) |
| Q-16 | Phòng chờ: ai bắt đầu ván? A: người tạo phòng (chủ phòng) bấm Bắt đầu khi có ít nhất 2 người; B: mọi người bấm Sẵn sàng, đủ thì tự bắt đầu. Ván đã bắt đầu thì không nhận người mới. Đề xuất: A | YC-02, YC-39 không nói; câu trả lời cũng quyết định có "chủ phòng" hay không (Q-12) | — | B (22-12-2026): mọi người bấm Sẵn sàng, đủ thì tự bắt đầu; ván đã bắt đầu thì không nhận người mới (spec CN-20). Đổi sang A ngày 24-12-2026 (DY-22): chủ phòng bấm Vào game |
| Q-17 | Đưa game lên đâu? A: web trên Vercel, máy chủ trên Railway; B: cả hai trên Railway; C: máy chủ riêng (VPS) tự quản. Đề xuất: A, như `ChuanBi-CongNghe.md` | Cần link chạy thật để mời người chơi | — | A: web Vercel, máy chủ Railway, Postgres trên Railway (22-12-2026, khi lập spec CN-21) |
| Q-18 | Âm thanh gồm gì? A: vài tiếng hiệu ứng (tung xúc xắc, quân đi, mua, thu thuê, phá sản, thắng), có nút tắt và nhớ lựa chọn; B: thêm nhạc nền. Đề xuất: A | YC-38 chỉ ghi "âm thanh" | — | A (22-12-2026): chỉ tiếng hiệu ứng, có nút tắt (spec CN-19) |
| Q-19 | Phà làm một mẫu lật gương cho cả hai ô 06 và 18, hay hai mẫu Đông và Tây riêng? Đề xuất: một mẫu lật gương | Đổi số GLB và thời gian làm mô hình (YC-36) | — | Một mẫu lật gương (22-12-2026, khi lập spec CN-18) |
| Q-20 | Năm chi tiết của luật mới: giá mua lại gấp 2; vừa mua lại chưa được xây thêm trong lần đó; bến xe, công ty không bị mua lại; đất có nhà giao dịch được kèm nhà; phá sản vì nợ người chơi thì nhà bán nửa giá, chủ nợ nhận đất trống và tiền. A: giữ cả năm; B: đổi điểm nào. Đề xuất: A | Bản luật đã ghi là đề xuất của Claude, bạn chưa trả lời riêng | — | A (24-12-2026): giữ cả năm |
| Q-21 | Hội Chợ Quẩy kéo dài bao lâu? A: cả bàn chỉ có một hội chợ, giữ tới khi có người dừng ở ô 20 chọn ô khác; B: hết sau vài vòng. Đề xuất: A, đã dùng khi mô phỏng | YC-76 chỉ nói thu gấp đôi | — | A (24-12-2026): cả bàn một hội chợ, giữ tới khi có người chọn ô khác (spec CN-26) |
| Q-22 | Bộ thẻ gồm những lá nào? A: Claude viết khoảng 10–12 lá hài hước cho bạn duyệt khi lập spec CN-07; B: giữ 3 loại cũ, đổi tên. Đề xuất: A | YC-75 mới nêu ba tình huống mẫu | — | A (24-12-2026): Claude viết 12 lá, chia hai bộ (spec CN-07 mục 4.1). Chủ dự án duyệt cả 12 lá cùng ngày. Mở rộng thành 28 lá theo DY-21 |
| Q-23 | Ô không phải đất (bến xe, công ty, thẻ, bốn góc) có mô hình 3D không? A: chỉ in chữ và hình trên mặt ô, đúng như bản thiết kế; B: thêm 10 mô hình theo YC-82. Đề xuất: A | Bản thiết kế không vẽ mô hình ở các ô này, YC-82 thì có; YC-85 đòi giống bản thiết kế | — | A (24-12-2026): chỉ in chữ và hình trên mặt ô. Đổi lại cùng ngày: có mô hình 3D (DY-21) |

## 8. Lộ trình theo đợt
| Đợt | Chức năng | Ghi chú |
| --- | --- | --- |
| 0. Khung | CN-01 | Đã có code trước khi áp quy trình (bàn 3D, nạp GLB, web ↔ server, e2e 2 người). Chưa có spec: viết bù bằng `/qt-spec CN-01` khi cần sửa |
| A. Luật | CN-02 → CN-03 → CN-04 → CN-05; CN-06 song song với CN-03 tới CN-05; rồi CN-07, CN-08, CN-09 | Luật trong `packages/rules`, nối vào máy chủ và giao diện tối thiểu. Xong A: chạy được một ván hai người tới phá sản |
| B. Mạng | CN-21 và CN-11 song song với CN-10; rồi CN-20, CN-12 | CN-21 và CN-11 làm sớm được vì chỉ cần CN-01. Nên có CN-21 trước khi mời người khác chơi thử |
| C. Hình ảnh | CN-16 rồi CN-18, làm song song với đợt A được; CN-19 sau CN-02; CN-14, CN-15 sau | CN-16 thay hai GLB thử bằng 10 mẫu NODE/HOTEL; CN-18 làm 7–8 mẫu còn lại |
| D. Tinh chỉnh | CN-17, CN-13, CN-22, CN-23, CN-24 | Phòng 4 người trên thiết bị thật, đo tải và khung hình; bot đánh thay người vắng |
| E. Luật mới | CN-26 trước, cùng phần sửa của CN-02, CN-04, CN-06, CN-07, CN-15, CN-16, CN-18, CN-19; rồi CN-03, CN-05, CN-08, CN-09, CN-24; rồi CN-27; cuối cùng CN-13, CN-22, CN-23 | Theo DY-17. Bản đang chạy giữ luật cũ tới khi xong cả đợt, vì nửa cũ nửa mới không chơi được |
| F. Dễ chơi hơn | CN-28 | Theo DY-28, DY-29 |
| G. Hình mới (v2) | CN-29 → CN-30 → CN-31 → CN-32 → CN-33 | Theo DY-32. Ẩn sau `?v2` tới hết CN-32; mỗi CN xong thì lên bản thật mà vẫn ẩn. CN-30, CN-31, CN-32 làm song song được. Nhân vật và quân cờ để sau đợt này |
| H. Chơi với nhau | CN-34 → CN-35 → CN-36 → CN-37 → CN-38 → CN-39 → CN-40 → CN-41 | Theo DY-33, DY-34, DY-36, DY-51, DY-55, DY-56. Xong CN nào lên bản thật CN đó. CN-35 phải chạy mô phỏng 2, 3, 4 người trước khi chốt lãi và trần vay |

## 9. Lịch sử thay đổi
- 21-12-2026: Bản đầu theo khuôn quy trình `qt-*`, lập từ thiết kế 20-12-2026. Chế độ Demo. Phần kỹ thuật của wiki cũ (cách chạy, kiến trúc, giao thức, máy chủ, web, mô hình 3D, công cụ AI, kiểm thử, xử lý sự cố, quy ước) chuyển sang `docs/code.md`.
- 21-12-2026: Bổ sung YC-36 → YC-45 còn sót từ thiết kế và `ChuanBi-CongNghe.md` (mô hình phà, ô sự kiện, ô đặc biệt, bến cảng; xúc xắc và quân đi; âm thanh; phòng chờ; đưa lên mạng; tải dần; tab ẩn và mất ngữ cảnh WebGL; chỉ số đo; huy hiệu chủ trên mép ô; quyền hình nhân vật). Thêm CN-18 → CN-21, BR-13, BR-14, Q-16 → Q-19. Mở rộng CN-14 và CN-17. Không phải đổi yêu cầu: lấy từ cùng tài liệu gốc.
- 21-12-2026: Trả lời Q-06 (A) và một phần Q-01, Q-03 (giá mua) khi lập spec CN-03; đúng phương án đề xuất nên không phải đổi yêu cầu.
- 21-12-2026: Trả lời Q-02 (A), Q-03 (A, thuê phà) và thêm phần thuê lô chưa có nhà của Q-01 khi lập spec CN-04; đúng phương án đề xuất nên không phải đổi yêu cầu.
- 21-12-2026: Trả lời Q-08 (A), Q-09 (A) và thêm phí xây, thuê có nhà của Q-01 khi lập spec CN-05; đúng phương án đề xuất nên không phải đổi yêu cầu.
- 21-12-2026: Lập spec CN-06; thêm CN-04 vào cột Phụ thuộc của CN-06 (lần trượt thứ ba thiếu tiền trả theo cách thu thuê của CN-04).
- 21-12-2026: Trả lời Q-04 (A), Q-05 (A) khi lập spec CN-07, đúng phương án đề xuất nên không phải đổi yêu cầu; thêm CN-04 vào cột Phụ thuộc của CN-07 (thiếu tiền trả theo cách thu thuê).
- 21-12-2026: Lập spec CN-08: trả lời phần giá thế chấp của Q-01 (nửa giá mua); DY-02 sửa YC-20 → YC-46 (nợ ngân hàng thì tài sản về vô chủ, không đấu giá); thêm CN-07 vào cột Phụ thuộc của CN-08.
- 21-12-2026: Lập spec CN-09: trả lời Q-14 (A), đúng phương án đề xuất nên không phải đổi yêu cầu; thêm CN-07, CN-08 vào cột Phụ thuộc của CN-09 (Thẻ thông hành, thế chấp, nợ).
- 22-12-2026: Lập spec CN-10: chốt PostgreSQL chạy bằng Docker cục bộ (CI dùng service container), lưu ảnh chụp ván mỗi lệnh, đồng hồ đấu giá và giao dịch đếm lại đủ giờ sau khôi phục, lấy lại ghế theo tên tới khi có CN-11.
- 22-12-2026: Lập spec CN-11. Trả lời Q-10: A (Supabase Auth, Google hoặc email). Không có mã phòng thì tạo phòng mới và hiện link mời.
- 22-12-2026: Lập spec CN-21. Trả lời Q-17: A (Vercel, Railway, Railway Postgres). Thêm CN-10, CN-11 vào cột Phụ thuộc của CN-21.
- 22-12-2026: Lập spec CN-20. Trả lời Q-16: B (mọi người Sẵn sàng thì tự bắt đầu), nên không có vai chủ phòng; Q-12 cần tính lại ai bật bot. Thêm CN-08, CN-10 vào cột Phụ thuộc của CN-20.
- 22-12-2026: Lập spec CN-12. Trả lời Q-11: A, Q-15: A; DY-03 thêm YC-47, sửa BR-06. Thêm CN-03, CN-08, CN-09 vào cột Phụ thuộc của CN-12.
- 22-12-2026: Lập spec CN-15. Thêm CN-05, CN-08, CN-10, CN-20 vào cột Phụ thuộc của CN-15.
- 22-12-2026: Lập spec CN-16. Thêm CN-05, CN-15 vào cột Phụ thuộc của CN-16.
- 22-12-2026: Lập spec CN-18. Trả lời Q-19: một mẫu lật gương. Thêm YC-33 vào cột YC nguồn, CN-15 vào cột Phụ thuộc của CN-18.
- 22-12-2026: Lập spec CN-19. Trả lời Q-18: A. Thêm CN-06, CN-15 vào cột Phụ thuộc của CN-19.
- 22-12-2026: Lập spec CN-14. Trả lời Q-13: A. Thêm CN-04, CN-08, CN-15, CN-19 vào cột Phụ thuộc của CN-14.
- 23-12-2026: Lập spec CN-17. Đo Meshopt theo YC-41: bớt 18 KB so với Brotli sẵn có nên chưa dùng; tách phần 3D thành gói riêng thay vào đó. Thêm CN-10 vào cột Phụ thuộc của CN-17.
- 23-12-2026: Lập spec CN-13. Trả lời Q-12: A; DY-04 thay YC-25 bằng YC-48, bổ sung BR-06.
- 23-12-2026: DY-05 thêm YC-49, CN-22; lập spec CN-22.
- 23-12-2026: DY-06 thêm YC-50, CN-23 và sửa phí xây Thượng Tầng ở Q-01; lập spec CN-23.
- 23-12-2026: DY-07 thay YC-05 bằng YC-51; sửa spec CN-02, CN-15, CN-22.
- 23-12-2026: DY-08 thêm YC-52, CN-24; lập spec CN-24.
- 23-12-2026: DY-09 thêm YC-53 → YC-55, CN-25; lập spec CN-25. "Bến Đèn" còn là tên thành phố trong thiết kế gốc và tên gói code.
- 23-12-2026: DY-10 thêm YC-56 vào CN-17.
- 23-12-2026: DY-11 thay YC-13 bằng YC-57, thêm YC-58, YC-59.
- 23-12-2026: DY-12 thêm YC-60 vào CN-17.
- 24-12-2026: DY-13 thêm YC-61 vào CN-25.
- 24-12-2026: DY-14 thêm YC-62 vào CN-11.
- 24-12-2026: DY-15 thay YC-57 bằng YC-63, thêm YC-64 vào CN-14, YC-65 vào CN-17.
- 24-12-2026: DY-16 thêm YC-66 vào CN-05, CN-08.
- 24-12-2026: DY-17 đổi sang luật mới và bàn 40 ô: thêm YC-67 → YC-82, CN-26, CN-27, đợt E, Q-20 → Q-22; bỏ YC-08, BR-09; sửa BR-07.
- 24-12-2026: DY-18 thêm YC-83 (thị trấn quanh hồ) vào CN-26, bỏ chữ "cảnh giữa bàn" khỏi YC-82. Lập spec CN-26. Thêm CN-15, CN-16, CN-19 vào đợt E: thông tin ô, 22 khách sạn cùng 8 kiểu nhà con, cốc xóc trên hồ đều đổi theo bàn mới.
- 24-12-2026: Trả lời Q-20, Q-21, Q-22 (đều A). DY-19 thay YC-66 bằng YC-84, thêm YC-85 (giao diện giống bản mẫu) vào CN-25. Sửa spec CN-10, CN-12, CN-13, CN-14, CN-15, CN-16, CN-18, CN-19, CN-20, CN-22, CN-23, CN-24, CN-25, CN-02, CN-03, CN-04, CN-05, CN-06, CN-07, CN-08, CN-09; lập spec CN-27. Thêm Q-23.
- 24-12-2026: Trả lời Q-23 (A), duyệt 12 lá thẻ của Q-22. DY-20 thay YC-82 bằng YC-86: ô không phải đất không có mô hình 3D. Sửa spec CN-18, CN-07.
- 24-12-2026: DY-21 thay YC-86 bằng YC-87 (mô hình ở ô không phải đất), YC-75 bằng YC-89 (28 lá, chọn 1 trong 4), thêm YC-88 (cai ngục). Sửa spec CN-06, CN-07, CN-13, CN-18, CN-19.
- 24-12-2026: DY-22 thêm YC-90 (chủ phòng bấm Vào game), đổi câu trả lời Q-16. Sửa spec CN-20.
- 24-12-2026: DY-23 thêm YC-91 (đường và xe chở ra tù). Sửa spec CN-19.
- 24-12-2026: DY-24 thêm YC-92 (giọng nói). Q-18 giữ nguyên cho nhạc nền: vẫn không có. Sửa spec CN-25.
- 24-12-2026: DY-25 thêm YC-93 (ra đôi khỏi trả thuê), YC-94 (nhân vật gán sẵn nhường được). Sửa spec CN-04, CN-08, CN-20, CN-25, CN-27. Mã YC-92, DY-24 dành cho phần giọng nói đang gác lại ở nhánh riêng.
- 24-12-2026: DY-26 chỉnh dòng tiền theo số liệu mô phỏng: thay YC-73, 77, 79, 81 bằng YC-97, 95, 98, 96; thêm YC-99, YC-100, YC-101. Sửa bảng giá thuê ở mục 6 và spec các CN liên quan.
- 25-12-2026: DY-27 thêm YC-102 (hòn đảo giữa biển, cảnh chuyển động liên tục) vào CN-26.
- 25-12-2026: DY-28 thêm YC-103 → YC-112, CN-28, đợt F. Sửa spec CN-11, CN-19.
- 25-12-2026: DY-30 thêm YC-115 (ngồi cạnh nhau thì một máy nói). Sửa spec CN-25.
- 25-12-2026: DY-31 thêm YC-116 (chơi mượt). Sửa spec CN-17, CN-26.
- 25-12-2026: YC-92 (giọng nói, DY-24) làm tiếp: chủ dự án nghe so và chọn VieNeu-TTS thay cho Gemini.
- 25-12-2026: DY-29 thêm YC-113, YC-114 vào CN-28. Sửa spec CN-08, CN-12, CN-14.
- 25-12-2026: DY-32 thêm YC-117 → YC-124, CN-29 → CN-33, đợt G (v2, bộ hình giống thật). Chuyển dòng DY-31 đang nằm nhầm trong bảng YC về mục 10.
- 26-12-2026: DY-33 thêm YC-125 → YC-132, CN-34 → CN-36, đợt H (giá từng ô, vay nợ, tương tác giữa người chơi). Sửa trả lời của Q-14.
- 26-12-2026: DY-34 thêm YC-133 → YC-135, CN-37 (rồng tặng và quắp tiền; bỏ tiền mặt ở màn Giao dịch).
- 26-12-2026: DY-35 thêm YC-136 (tiếng sóng to vỗ bờ). Sửa spec CN-19.
- 26-12-2026: DY-36 thêm YC-137 → YC-142, CN-38 (rồng đòi cống, tên trộm, vali dạt bờ, bão, bà con thương). Sửa spec CN-37.
- 26-12-2026: DY-37 thêm YC-143 (rồng trồi lên giữa hồ thật ngầu, đĩa nhường chỗ). Sửa spec CN-37. Chuyển dòng DY-36 đang nằm nhầm trong bảng YC về mục 10.
- 26-12-2026: DY-38 thêm YC-144 (xong việc trên bàn mới hiện kết quả), YC-145 (rà bảo mật). Sửa spec CN-19, CN-21, CN-07.
- 26-12-2026: DY-39 thêm YC-146 (máy tính phóng nhẹ, nút gần xa). Sửa spec CN-25.
- 26-12-2026: DY-40 thêm YC-147 (thay YC-119: rồng nằm yên quấn quanh đảo), YC-148 (có chuyện tiền thì rồng lặn, đảo rung, chui lên giữa hồ). Sửa spec CN-32, CN-37.
- 26-12-2026: DY-41 thêm YC-149 (rồng lên rồi mới góp cống), YC-150 (lao xuống nước cho thật). Sửa spec CN-37, CN-38.
- 26-12-2026: DY-42 thêm YC-151 (chữ không bôi đen, chặn F12). Sửa spec CN-25.
- 26-12-2026: DY-43 thêm YC-152 (tối ưu tốc độ, làm lần lượt). Sửa spec CN-17.
- 26-12-2026: DY-44 thêm YC-153 (cài game vào máy). Sửa spec CN-25.
- 26-12-2026: DY-45 thêm YC-154 (sang phòng khác từ phòng chờ). Sửa spec CN-20.
- 26-12-2026: DY-46 thêm YC-155 (rồng có ở mọi mức hình). Sửa spec CN-32, CN-37, CN-26.
- 26-12-2026: DY-47 thêm YC-156 (tự chọn đồ họa, mặc định cao nhất). Sửa spec CN-33, CN-17, CN-29, CN-26.
- 26-12-2026: DY-48 thêm YC-157 (thay YC-147: rồng mới, ngủ gác đầu lên đảo), YC-158 (tiếng gầm ghi âm), YC-159 (thay YC-134, YC-137: rồng thưa hơn, tiền theo mức thuê). Sửa spec CN-32, CN-37, CN-38, CN-29.
- 27-12-2026: DY-49 thêm YC-160 (thay YC-159: cống bằng 8 phần 10 mức tặng), YC-161 (đầu, tay, màu vảy rồng), YC-162 (nghe gầm phải thấy rồng). Sửa spec CN-32, CN-37, CN-38.
- 27-12-2026: DY-50 thêm YC-163 (thay YC-160: góp thiếu không trả lại), YC-164 (thay YC-139: vali theo mức thuê, thêm món). Sửa spec CN-38.
- 27-12-2026: DY-51 thêm YC-165 → YC-168, CN-39 (vòng 21 đảo vỡ bốn, bàn 48 ô).
- 27-12-2026: DY-52 thêm YC-169 (thay YC-95: từ vòng 30 bán đủ giá), YC-170 (thay YC-128: trần ngân hàng theo tiền thuê), YC-171, YC-172. Sửa spec CN-08, CN-35.
- 27-12-2026: DY-53 thêm YC-173 (vali có Vảy Rồng), YC-174 (balo). Sửa spec CN-38, CN-25.
- 28-12-2026: DY-54 thêm YC-175 (trực thăng thay ô tô khi đảo vỡ). Sửa spec CN-39, CN-19.
- 28-12-2026: DY-55 thêm YC-176, YC-177, CN-40 (cháy túi thì thành ma, ở lại chơi tiếp).
- 28-12-2026: DY-56 thêm YC-178 → YC-186, CN-41 (đảo bay thánh quang, kiểu đảo thứ hai của vòng 21).
- 28-12-2026: DY-57 thêm YC-187 (tiền mừng có trần ở Sao Băng, Chuông Trời). Sửa spec CN-41.
- 28-12-2026: DY-58 thêm YC-188 (biển đếm vòng Chúc Phúc). Sửa spec CN-41.
- 28-12-2026: DY-59 thêm YC-189 (hết chúc phúc từ vòng 60), YC-190 (xúc xắc nằm lại trên đảo bay). Sửa spec CN-41.
- 29-12-2026: DY-60 thêm YC-191 (nước dâng trên đảo vỡ bốn). Sửa spec CN-39.

## 10. Thay đổi yêu cầu
Mỗi lần chủ dự án đổi yêu cầu là một dòng ở đây, mã `DY-xx`. Mã đó dùng ở mọi chỗ: cột Nguồn, Trạng thái của YC, "Kiểm bằng" và mục 9 của spec, dòng `Theo:` trong commit.

| Mã | Ngày | Lời khách (trích) | YC | CN · tình trạng | AC bị ảnh hưởng | Việc tiếp |
| --- | --- | --- | --- | --- | --- | --- |
| DY-01 | 21-12-2026 | "mỗi lô tối đa 4 nhà riêng (4 khe trên dải trong của ô), cấp 5 là khách sạn; mỗi khu một mẫu NODE và một mẫu HOTEL" | sửa YC-12 → YC-13 | CN-05 · chưa spec, CN-16 · chưa spec | — | Không cần gì: spec viết theo YC-13 |
| DY-02 | 21-12-2026 | "Trả về ngân hàng, vô chủ" (phá sản vì nợ ngân hàng, trả lời khi lập spec CN-08) | sửa YC-20 → YC-46 | CN-08 · chưa spec | — | Không cần gì: spec CN-08 viết theo YC-46 |
| DY-03 | 22-12-2026 | "Những người còn lại cho rời ván" (người vắng không quay lại, trả lời khi lập spec CN-12) | thêm YC-47; sửa BR-06 | CN-12 · chưa spec | — | Không cần gì: spec CN-12 viết theo YC-47 |
| DY-04 | 23-12-2026 | "Tiếp tục" (duyệt đề xuất bật bot bằng phiếu trong ván, thay cho chọn trước khi mở phòng) | sửa YC-25 → YC-48; sửa BR-06 | CN-13 · chưa spec | — | Không cần gì: spec CN-13 viết theo YC-48 |
| DY-05 | 23-12-2026 | "Tiếp tục" (duyệt đề xuất mô phỏng cân bằng kinh tế) | thêm YC-49 | CN-22 · chưa spec | — | Không cần gì: spec CN-22 viết theo YC-49 |
| DY-06 | 23-12-2026 | "Tiếp tục" (duyệt đề xuất sau mô phỏng: phí xây Thượng Tầng 150 xuống 120 CR; gợi ý giao dịch) | thêm YC-50; sửa phí xây ở Q-01 | CN-05 · đã merge, CN-08 · đã merge, CN-23 · chưa spec | CN-05: sửa AC-07; CN-08: sửa AC-04 | Làm chung trong nhánh CN-23 |
| DY-07 | 23-12-2026 | "Tiếp tục" (duyệt đề xuất sau mô phỏng: người đi sau thêm 60 CR mỗi bậc đầu ván) | sửa YC-05 → YC-51 | CN-02 · đã merge, CN-15 · đã merge, CN-22 · đã merge | CN-02: sửa AC-01, thêm AC-17, AC-18; CN-15: sửa AC-08; CN-22: sửa AC-08 | Làm trong nhánh CN-02 (phase 4) |
| DY-08 | 23-12-2026 | "Tiếp tục" (duyệt đề xuất sau mô phỏng: từ vòng 30 tiền thuê gấp đôi) | thêm YC-52 | CN-24 · chưa spec | — | Không cần gì: spec CN-24 viết theo YC-52 |
| DY-09 | 23-12-2026 | "đc, hãy triển theo style hài hước và giao diện giống thiết kế này nhất có thể" | thêm YC-53, YC-54, YC-55 | CN-11, CN-14, CN-15, CN-16, CN-17 · đã merge, CN-25 · chưa spec | CN-14: sửa AC-02, AC-05; CN-15: sửa AC-07, AC-15 | Làm chung trong nhánh CN-25 |
| DY-10 | 23-12-2026 | "ok" (duyệt đề xuất tối ưu tốc độ, nhóm 1 và 2) | thêm YC-56 | CN-17 · đã merge | CN-17: thêm AC-13, AC-14, AC-15 | Làm trong nhánh CN-17 (phase 2) |
| DY-11 | 23-12-2026 | "xây nhà … k có hình dáng ngồi nhà của từng ô"; "giống cái cốc úp lên cái đĩa … sóc khoảng 3s"; "thay bằng icon loading" | sửa YC-13 → YC-57; thêm YC-58, YC-59 | CN-05, CN-16, CN-17, CN-19 · đã merge | CN-16: sửa AC-01, 02, 04 … 07, 09; CN-17: thêm AC-16; CN-19: sửa AC-05, 06, 07, thêm AC-12 | Làm chung trong nhánh CN-16 (phase 3) |
| DY-12 | 23-12-2026 | "Tối ưu tốc độ của game … giảm tải tính toán khi chưa cần thiết, làm cho cpu hay gpu bớt chịu tải … cơ chế cache" | thêm YC-60 | CN-17 · đã merge | CN-17: thêm AC-17, AC-18 | Làm trong nhánh CN-17 (phase 3) |
| DY-13 | 24-12-2026 | "thiết kế trên moblie lúc chơi bị tốn diện tích quá mất hết không gian nhìn màn hình" | thêm YC-61 | CN-25 · đã merge | CN-25: sửa AC-03, thêm AC-10 … AC-13 | Làm trong nhánh CN-25 (phase 4) |
| DY-14 | 24-12-2026 | "nên thêm logic nhập mã phòng để vào để đỡ phải gửi link mã phong gồm 5 số random" | thêm YC-62 | CN-11 · đã merge | CN-11: thêm AC-22, AC-23, AC-24 | Làm trong nhánh CN-11 (phase 5) |
| DY-15 | 24-12-2026 | "Trên đt UI hơi mờ, và tiệm mặt nạ tôi xây nó chỉ là ô xanh xanh nhỏ chứ k phải nhà con, 4 nhà con sẽ lên khách sạn, nhà k đc lấp hết ô đó sẽ đc hiển thị ở trên top" | sửa YC-57 → YC-63; thêm YC-64, YC-65 | CN-05, CN-14, CN-16, CN-17 · đã merge | CN-05: sửa AC-04; CN-16: sửa AC-01, 02, 04, 05, 06; CN-14: sửa AC-05; CN-17: sửa AC-18, thêm AC-19 | Làm chung trong nhánh CN-16 (phase 4) |
| DY-16 | 24-12-2026 | "tôi vẫn không biết xây nhà như nào, thế chấp là sao?" | thêm YC-66 | CN-05, CN-08 · đã merge | CN-05: sửa AC-05 → AC-08, thêm AC-17, AC-18; CN-08: sửa AC-10, thêm AC-30 | Làm chung trong nhánh CN-05 (làn Vừa) |
| DY-17 | 24-12-2026 | "Tìm hiểu luật chơi game cờ tỷ phú ở việt nam tôi muốn làm theo hướng đó"; "khi nào phá sản thì mới thua"; "tôi muốn scale bàn chơi lên"; "tên địa danh bạn tự chế ra kiểu hài hước"; "duyệt" | sửa YC-03 → 67, YC-07 → 68, YC-11 → 69, YC-10 → 71, YC-17 → 73, YC-14 và YC-15 → 74, YC-16 → 75, YC-19 → 77, YC-46 → 78, YC-52 → 79, YC-18 → 80, YC-51 → 81, YC-36 → 82; thêm YC-70, YC-72, YC-76; bỏ YC-08 | CN-01 … CN-09, CN-13, CN-15, CN-16, CN-18, CN-22, CN-23, CN-24 · đã merge; CN-26, CN-27 · chưa spec | CN-26, CN-27: spec mới; CN-10: sửa AC-01, AC-05, AC-10; bỏ AC-08. CN-12: sửa AC-10, AC-17, AC-18. CN-13: sửa AC-01, AC-02, AC-03; bỏ AC-08. CN-14: sửa AC-04, AC-05, AC-06. CN-15: sửa AC-01, AC-02, AC-03, AC-05, AC-08, AC-09, AC-10, AC-16. CN-16: sửa AC-01, AC-02, AC-03, AC-09. CN-18: sửa AC-01, AC-02, AC-03, AC-04, AC-07, AC-08, AC-09. CN-19: thêm AC-14, AC-15; sửa AC-01, AC-02, AC-05, AC-06, AC-07. CN-20: sửa AC-05. CN-22: thêm AC-14, AC-15; sửa AC-02, AC-04, AC-07, AC-08. CN-23: thêm AC-08; sửa AC-01, AC-02. CN-24: sửa AC-01, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08. CN-25: thêm AC-14, AC-15, AC-16; sửa AC-03, AC-05, AC-07, AC-10, AC-11, AC-13. CN-02: sửa AC-01, AC-03, AC-04, AC-06, AC-17, AC-18. CN-03: thêm AC-21, AC-22, AC-23, AC-24; sửa AC-01, AC-02, AC-03, AC-14, AC-17, AC-18, AC-20; bỏ AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-12, AC-13, AC-15, AC-16. CN-04: sửa AC-01, AC-02, AC-03, AC-06, AC-07, AC-09, AC-10, AC-11. CN-05: thêm AC-19, AC-20, AC-21; sửa AC-01, AC-02, AC-03, AC-04, AC-07, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18; bỏ AC-05, AC-06, AC-08. CN-06: sửa AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-16; bỏ AC-17. CN-07: thêm AC-20, AC-21; sửa AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-10, AC-13, AC-15, AC-17, AC-18, AC-19. CN-08: thêm AC-31, AC-32; sửa AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-10, AC-13, AC-17, AC-18, AC-19, AC-20, AC-21, AC-22, AC-23, AC-26, AC-28, AC-30; bỏ AC-01, AC-02, AC-11, AC-12, AC-14, AC-15, AC-16, AC-29. CN-09: thêm AC-19; sửa AC-01, AC-02, AC-09, AC-10, AC-15; bỏ AC-03 | `/qt-plan` cho đợt E |
| DY-18 | 24-12-2026 | Duyệt mẫu dựng "Thị trấn giữa bàn" | thêm YC-83; bớt phần giữa bàn ở YC-82 | CN-18, CN-19 · đã merge; CN-26 · chưa spec | CN-18: AC-01, 07, 08, 09 (phần bến cảng); CN-19: chỗ đặt cốc | Spec CN-26 viết theo YC-83; `/qt-spec` CN-18, CN-19 cùng đợt E |
| DY-19 | 24-12-2026 | "ok, UI thì code giống vs thiết kế nhất có thể nhé" | sửa YC-66 → YC-84; thêm YC-85 | CN-05, CN-08, CN-25 · đã merge | Ghi chung ở dòng DY-17 | `/qt-plan` cho đợt E |
| DY-20 | 24-12-2026 | "đúng rồi đó, triển đi" (duyệt bản thiết kế, 12 lá thẻ, Q-23 A) | sửa YC-82 → YC-86 | CN-18 · đã merge | CN-18: bỏ AC-01, 02, 03, 04, 06, 07, 09; thêm AC-10 | Làm chung trong nhánh đợt E |
| DY-21 | 24-12-2026 | "nên thêm mô hình vào ô đó"; "Bấm không đi mất 50 CR đến khi nào bấm đi thì thôi"; "có tương tác hiện 4 lá trên màn hình cho ng chơi chọn thì hay hơn" | sửa YC-86 → YC-87, YC-75 → YC-89; thêm YC-88 | CN-06, CN-07, CN-13, CN-18, CN-19 · đã merge | CN-06: thêm AC-19 → 23. CN-07: sửa AC-02, 04, 05, 06, 17, 20, 21; thêm AC-22 → 28. CN-13: AC-01. CN-18: bỏ AC-10, thêm AC-11. CN-19: AC-02, AC-15 | Làm chung một nhánh, plan ở CN-07 phase 4, 5 |
| DY-22 | 24-12-2026 | "khi tất cả thành viên khác sẵn sáng thì chủ phòng sẽ click vào game để vào" | thêm YC-90 | CN-20 · đã merge | CN-20: sửa AC-01, 03, 06, 10; thêm AC-16, 17 | Plan CN-20 phase 4 |
| DY-23 | 24-12-2026 | "đường đi nối đến nhà tù … có ô tô chuyển động chở đến nhà tù" | thêm YC-91 | CN-19 · đã merge | CN-19: sửa AC-02, thêm AC-16, AC-17 | Plan CN-19 phase 4 |
| DY-24 | 24-12-2026 | "Thoại game tôi muốn có tiếng nói" | thêm YC-92 | CN-25 · đã merge | CN-25: thêm AC-17, AC-18, AC-19, AC-22 | Plan CN-25 phase 5 |
| DY-25 | 24-12-2026 | "chủ phòng cũng phải đc chọn nhân vật … xóc ra đôi mà đi vào nhà của ng khác thì thoại opp hài hước và k bị mất tiền" | thêm YC-93, YC-94 | CN-04, CN-08, CN-20, CN-25, CN-27 · đã merge | CN-04: sửa AC-10, thêm AC-13; CN-08: sửa AC-24; CN-20: sửa AC-02, thêm AC-18, AC-19; CN-25: thêm AC-20; CN-27: sửa AC-02 | Plan CN-04 phase cuối |
| DY-26 | 24-12-2026 | "phân phối dòng tiền của toàn dự án … bán thì đc khoảng 2/3 giá gốc"; "Tiền thưởng và phạt đều tăng lên ở 2 ô bốc, và … thêm btn luật chơi" | sửa YC-73 → 97, YC-77 → 95, YC-79 → 98, YC-81 → 96; thêm YC-99, YC-100, YC-101 | CN-02, 04, 05, 07, 08, 13, 15, 20, 22, 24, 25, 26, 27 · đã merge | Con số trong AC của các CN này; thêm CN-25/AC-21 | Plan CN-24 phase 2 |
| DY-27 | 25-12-2026 | "hiện tại nó đang là 1 cái bàn chơi"; "hướng 1 để game trong có hồn hơn"; "cho cảnh chuyển động liên tục" | thêm YC-102 | CN-26, CN-17 · đã merge | CN-26: thêm AC-25, AC-26; CN-17: sửa AC-17 | Plan CN-26 phase 7 |
| DY-28 | 25-12-2026 | "game cần cải thiện gì để tối ưu về mặt UI/UX"; "ok triển cả 3 nhóm" | thêm YC-103 → YC-112 | CN-28 · chưa spec; CN-11, CN-19 · đã merge | CN-11: sửa AC-19; CN-19: sửa AC-06 | Spec, plan CN-28 trong cùng nhánh. Màn kết thúc và màu chủ ô: vẽ mẫu, duyệt rồi mới thêm YC |
| DY-29 | 25-12-2026 | "tôi duyệt bản mẫu" | thêm YC-113, YC-114 | CN-28, CN-08, CN-12, CN-14 · đã merge | CN-28: thêm AC-19 → AC-24; CN-12: sửa AC-06 | Plan CN-28 phase 3 |
| DY-30 | 25-12-2026 | "tránh trường hợp giọng ng khác khi chs ngồi cạnh nhau gây khó chịu" | thêm YC-115 | CN-25 · đã merge | CN-25: thêm AC-23, sửa AC-22 | Plan CN-25 phase 5 |
| DY-31 | 25-12-2026 | "tối ưu hiệu suất của game … để game chơi mượt mà trơn chu" | thêm YC-116 | CN-17, CN-26 · đã merge | CN-17: thêm AC-20, AC-21, AC-22, sửa AC-17, AC-18; CN-26: sửa AC-26 | Plan CN-17 phase 4 |
| DY-32 | 25-12-2026 | "tôi muốn nó kiểu 3D thật như ngoài đời"; "biển chuyển động và có con rồng"; "nó là v2 của game"; "ok chốt theo phương án bạn khuyên cho đến khi hoàn thiện v2" | thêm YC-117 → YC-124 | CN-29 → CN-33 · chưa spec | — | Lập spec, plan CN-29 rồi làm lần lượt. v1 giữ nguyên nên AC của các CN cũ không đổi |
| DY-33 | 26-12-2026 | "game hiện tại chưa có nhiều tương tác vs ng chơi đang thuần mua và bán, và logic nhượng quyền nhà đang là free"; "ok theo đề xuất, làm luôn đi" | thêm YC-125 → YC-132 | CN-34 → CN-36 · chưa spec; CN-09 · đã merge | — (AC của CN-09 giữ nguyên: đề nghị không kèm giá chạy như cũ) | Spec, plan CN-34 trong cùng nhánh; rồi CN-35, CN-36 |
| DY-34 | 26-12-2026 | "ở tab giao dịch xóa mục giao dịch tiền đi"; "cứ 3 vòng sẽ có con rồng ở giữa phun nước … 5 vòng là lấy tiền ngãu nhiên của 1 nhà" | thêm YC-133, YC-134, YC-135 | CN-37 · chưa spec; CN-02, CN-25, CN-34 · đã merge | CN-02: sửa AC-18; CN-25: sửa AC-07; CN-34: sửa AC-14 | Spec, plan CN-37 trong cùng nhánh |
| DY-35 | 26-12-2026 | "thỉnh thoảng nghe tiếng sóng to vỗ vào bờ nữa" | thêm YC-136 | CN-19 · đã merge | CN-19: thêm AC-18, AC-19 | Plan CN-19 phase 5 |
| DY-36 | 26-12-2026 | "làm case rồng 3 vòng tặng cấp số của ván 5 vòng thì thu đủ 200 …"; "case trộm nhưng chỉ trộm 20CR thôi, của trôi dạt bờ là khi có tiếng sóng, bão đổ bộ, bà con thương" | sửa YC-135 → YC-137; thêm YC-138 → YC-142 | CN-37 · đã merge; CN-38 · đã spec | CN-37: sửa AC-01, AC-09, bỏ AC-02, AC-04, AC-05 | Spec, plan CN-38 trong cùng nhánh |
| DY-37 | 26-12-2026 | "Con rồng ngoi lên giữa hồ thì lúc ý bỏ xóc đĩa ra khi rồng chui xuống thì hiện lại, rồng ngoi lên làm thật ngầu" | thêm YC-143 | CN-37 · đã merge | CN-37: sửa AC-08, thêm AC-11 → AC-14 | Plan CN-37 phase 2 |
| DY-38 | 26-12-2026 | "xúc xắc, bốc trời ơi, hên xui, phải xog thì mới hiện kết quả"; "xem xét lại các vấn đề về bảo mật như: xss, cfrs, injection, call API liên rục" | thêm YC-144, YC-145 | CN-19, CN-07, CN-21 · đã merge | CN-19: sửa AC-07, AC-12, thêm AC-20 → AC-22; CN-07: sửa AC-27; CN-21: thêm AC-13 → AC-18 | Plan CN-19 phase 6, plan CN-21 phase 4 |
| DY-39 | 26-12-2026 | "Chơi thử trên destop … trải nghiệm có giống mobile về tính năng, đồ hoạ k"; đồng ý đề xuất tự phóng và nút gần xa | thêm YC-146 | CN-25 · đã merge | CN-25: thêm AC-24, AC-25 | Làn Vừa, làm trong cùng nhánh |
| DY-40 | 26-12-2026 | "tôi k muốn nó di chuyển liên tục, tăng độ dài và to … nằm quán quanh đảo, chỉ mỗi khi có sự kiện như: rồng thu, tặng tiền thì nó … lặn xuống lúc đó đảo rung rung rồi nó chui ra từ giữa hồ nước phun nước và có tiếng gầm 1 cái" | sửa YC-119 → YC-147; thêm YC-148 | CN-32, CN-37 · đã merge | CN-32: sửa AC-01, AC-02, AC-04, AC-06, AC-07; CN-37: sửa AC-08, AC-10, AC-12, thêm AC-15, AC-16 | Làm trong cùng nhánh |
| DY-41 | 26-12-2026 | "lúc thu tiền thì lúc rồng hiện lên mọi ng mới bắt đầu đưa tiền khi xog làm giúp tôi rồng bay chui lại xuống mặt nước làm thật và tự nhiên" | thêm YC-149, YC-150 | CN-37, CN-38 · đã merge | CN-37: sửa AC-08, thêm AC-17; CN-38: sửa AC-15, thêm AC-27, AC-28 | Làn Vừa, làm trong cùng nhánh |
| DY-42 | 26-12-2026 | "Tất cả text trên trang k cho sao chép và k cho F12 … lắm lúc tôi ấn giữ lại thành bôi đen text" | thêm YC-151 | CN-25 · đã merge | CN-25: thêm AC-26, AC-27 | Làn Vừa, làm trong cùng nhánh |
| DY-43 | 26-12-2026 | "Tối ưu tốc độ: liệt kê những phần cần tối ưu"; "Ok làm lần lượt" | thêm YC-152 | CN-17 · đã merge | CN-17: thêm AC-23, AC-24, AC-25, AC-26, sửa AC-15 | Làn Vừa, làm trong cùng nhánh; bớt tam giác và bớt nóng máy chờ số đo trên điện thoại |
| DY-44 | 26-12-2026 | "Có làm thành tệp APK để tải về máy k ?"; "Ok" | thêm YC-153 | CN-25 · đã merge | CN-25: thêm AC-28, AC-29 | Làn Vừa, làm trong cùng nhánh; tệp APK để sau, khi chủ dự án cần |
| DY-45 | 26-12-2026 | "Thêm input nhập id phòng vì có thể vào phòng khác, thiết kế cho gọn nhé" | thêm YC-154 | CN-20 · đã merge | CN-20: thêm AC-20, AC-21 | Làn Vừa, làm trong cùng nhánh |
| DY-46 | 26-12-2026 | "sao tôi k thấy rồng v?" | thêm YC-155 | CN-32, CN-37, CN-26 · đã merge | CN-32: thêm AC-13, sửa AC-11; CN-37: sửa AC-13; CN-26: sửa AC-26 | Làn Vừa, làm trong cùng nhánh |
| DY-47 | 26-12-2026 | "mặc định là max setting nếu máy nào yếu quá có thể vào cài đặt và hạ đồ họa xuống" | thêm YC-156; phần tự hạ mức của YC-116, YC-152 không còn | CN-33, CN-17, CN-29, CN-26 · đã merge | CN-33: thêm AC-07, AC-08, AC-09, sửa AC-04; CN-17: sửa AC-15, AC-18, AC-19, AC-22, AC-26; CN-29: sửa AC-09; CN-26: sửa AC-26 | Làn Vừa, làm trong cùng nhánh |
| DY-48 | 26-12-2026 | "thay UI bằng con rồng này và thay tiếng gầm và giảm tần suất rồng xuất hiện 1 chút nhưng lại đổi lại sẽ thưởng, thu nhiều hơn … phải phù hợp vs chi tiêu của vòng … cân đối vs dòng tiền chung của cả game" | sửa YC-147 → YC-157, YC-134 và YC-137 → YC-159; thêm YC-158 | CN-32, CN-37, CN-38, CN-29 · đã merge | CN-32: sửa AC-01, AC-02, AC-04, AC-05, AC-06, thêm AC-14, AC-15, AC-16; CN-37: sửa AC-01, AC-03, AC-06, AC-08, AC-09, AC-10; CN-38: sửa AC-01, AC-02, AC-03, AC-12 → AC-16, AC-22, AC-26 → AC-28, thêm AC-29, AC-30; CN-29: sửa AC-04, thêm AC-12 | Làm trong cùng nhánh, theo bản mẫu đã duyệt |
| DY-49 | 27-12-2026 | "chân hơi lỗi khi đang thưởng, thu tiền, chỉnh lại đầu rồng … màu vảy … mới vào game có tiếng gầm nhưng tôi k nhìn thấy rồng thưởng CR"; "logic lúc thu tiền giống vs thưởng tiền nhưng sẽ ít hơn 1 chút" | sửa YC-159 → YC-160; thêm YC-161, YC-162 | CN-32, CN-37, CN-38 · đã merge | CN-32: thêm AC-17, AC-18, AC-19; CN-37: thêm AC-18; CN-38: sửa AC-01, AC-12, AC-13, AC-14, AC-22, AC-29, AC-30 | Làm trong cùng nhánh |
| DY-50 | 27-12-2026 | "bỏ logic góp thiếu thì mọi ng đc trả lại tiền đi, vẫn lấy của mọi người … và làm thêm 2 cái bạn gợi ý" | sửa YC-160 → YC-163, YC-139 → YC-164 | CN-38, CN-37 · đã merge | CN-38: sửa AC-03, AC-09, AC-13, AC-22, AC-23, thêm AC-31, AC-32, AC-33 | Làm trong cùng nhánh với DY-49 |
| DY-51 | 27-12-2026 | "Tôi muốn đảo vỡ và làm 4 xog thêm 8 ô mỗi chỗ vỡ 2 ô"; "vẫn thưởng, thu bthg như mọi người nhưng ai năm trên sẽ bị lùi về 3 ô , Tôi muốn cố định vòng 20, 21 thì chìm" | thêm YC-165 → YC-168 | CN-39 · chưa spec | — | Spec, plan CN-39 trong cùng nhánh |
| DY-52 | 27-12-2026 | "logic vay nợ ngân hàng các thông số đã phù hợp chưa và khi nào phải trả ngân hàng nếu hết tiền k trả đc thì sao?"; "ok làm, và càng về sau bán nhà càng ít CR mà giá thuê khi giẫm phải lại quá cao có cân đối lại không" | sửa YC-95 → YC-169, YC-128 → YC-170; thêm YC-171, YC-172 | CN-08, CN-35 · đã merge | CN-08: thêm AC-33; CN-35: sửa AC-03, thêm AC-27 → AC-31 | Làm trong cùng nhánh |
| DY-53 | 27-12-2026 | "vali thêm thẻ trả thuê kế tiếp đc miễn, và thêm tính năng balo có để biết có những đồ gì" | thêm YC-173, YC-174 | CN-38, CN-25 · đã merge | CN-38: sửa AC-31, thêm AC-34; CN-25: thêm AC-30, AC-31 | Làm trong cùng nhánh |
| DY-54 | 28-12-2026 | "lúc vỡ đảo k đi đc ô tô thì thay bằng máy bay trực thăng" | thêm YC-175 | CN-39, CN-19 · đã merge | CN-39: thêm AC-22, AC-23, AC-24 | Làm trong cùng nhánh |
| DY-55 | 28-12-2026 | "ok làm ma cháy túi trước đi"; "Ok duyệt" | thêm YC-176, YC-177 | CN-40 · đã spec | AC-01 → AC-12 | Làm trong cùng nhánh |
| DY-56 | 28-12-2026 | "Đồng ý … tôi thấy đã ok rồi hãy code vào game giúp tôi"; "map trên trời sẽ k có 2 tính năng đí" | thêm YC-178 → YC-186 | CN-41 · đã spec | AC-01 → AC-21 | Làm trong cùng nhánh |
| DY-57 | 28-12-2026 | "Sao băng bá quá, kéo 1 ng về ô của mình nếu trả 9000 là thua luôn đấy, bạn tính toán còn kiểu nào khác không?"; "Kiểu 1 đi" | thêm YC-187 | CN-41 · đã merge | Sửa AC-12, AC-14, thêm AC-22 | Làm trong cùng nhánh |
| DY-58 | 28-12-2026 | "Rồng nhìn trong bao lâu ? Chúc phúc ý"; đồng ý với đề xuất hiện số vòng còn lại trên bàn | thêm YC-188 | CN-41 · đã merge | Thêm AC-23 | Làm trong cùng nhánh |
| DY-59 | 28-12-2026 | "Xúc xắc ở đâu v"; "Ok" cho đề xuất giữ xúc xắc lại và hết chúc phúc từ vòng 60 | thêm YC-189, YC-190 | CN-41 · đã merge | Thêm AC-24, AC-25 | Làm trong cùng nhánh |
| DY-60 | 29-12-2026 | "Tính năng nước dâng hay đó làm đi" | thêm YC-191 | CN-39 · đã merge | Thêm AC-25 → AC-31 | Làm trong cùng nhánh |
