# Wiki: Cháy Túi (tên cũ: Bến Đèn 3D · Cypherpunk)

> Chế độ: Demo
> Nguồn: `ThietKe-CoTyPhu-3D-Cypherpunk.md` (20-12-2026), `ChuanBi-CongNghe.md` (20-12-2026, mục 7 chốt 21-12-2026), quyết định trong `CLAUDE.md` (21-12-2026) · Cập nhật: 21-12-2026

<!--
Dòng "Chế độ" áp cho cả dự án: `Thật` hoặc `Demo`. Demo: làm nhanh, chỉ test luồng chính. Đổi sang Thật theo /qt-spec mục 6.
Wiki giữ phần yêu cầu dùng chung cho nhiều chức năng. Chi tiết từng chức năng nằm ở docs/chuc-nang/CN-xx-<slug>/spec.md.
Cách chạy, cấu trúc code, giao thức, quy ước kỹ thuật nằm ở docs/code.md. Sửa wiki bằng /qt-wiki.
-->

## 1. Tổng quan
Cờ tỷ phú 3D chạy trên trình duyệt PC và điện thoại, chủ đề thành phố cypherpunk "Bến Đèn". 2–4 người mở link, vào phòng riêng, mua lô, mở trạm NODE và khách sạn HOTEL, chơi đến khi chỉ còn một người chưa phá sản. Máy chủ giữ toàn quyền về luật và tiền để hai máy luôn thấy cùng một kết quả, kể cả khi mạng chập chờn.

**Làm:** bàn 24 ô và luật đủ một ván (mua, đấu giá kín, thuê, xây, tạm giam, thẻ, nợ, phá sản, giao dịch); phòng chờ, phòng nhiều người qua mạng, lưu và khôi phục ván; đăng nhập và link mời; chọn nhân vật 2D; đủ 17–18 mô hình 3D (công trình theo khu, phà, ô sự kiện, ô đặc biệt, bến cảng); hiệu ứng xúc xắc, quân đi và âm thanh; đưa game lên mạng để mở được bằng link; chạy được trên điện thoại tầm trung.

**Không làm:**
- Tiền thật, ví điện tử (YC-04: tiền là CR hư cấu).
- Camera, micro, nhận diện khuôn mặt (thiết kế mục 1: "Chưa cần bật camera, micro").
- Đồng hồ kết thúc ván, thắng theo tổng tài sản (YC-01).
- Bàn 2D tối giản cho thiết bị yếu (thiết kế mục 6): để sau đợt D, chỉ làm nếu CN-17 đo thấy điện thoại tầm trung không đạt.
- Phòng trên 4 người: thiết kế đề xuất thử 2–4 người trước.

## 2. Vai trò
| Hành động | Người tới lượt | Người chơi khác (có ghế) | Người chưa có ghế | Chủ phòng [Giả định] |
| --- | --- | --- | --- | --- |
| Tung xúc xắc | ✓ | | | |
| Mua hoặc từ chối mua lô vừa đứng | ✓ | | | |
| Bỏ giá kín hoặc bỏ qua trong đấu giá | ✓ | ✓ | | |
| Xây, bán công trình, thế chấp, chuộc, đề nghị giao dịch | ✓ | (chờ Q-08) | | |
| Trả nợ đang chờ | người đang nợ | người đang nợ | | |
| Đồng ý hay từ chối giao dịch được đề nghị | | người được đề nghị | | |
| Đồng ý Lưu và tạm dừng | ✓ | ✓ | | |
| Xem bàn, nhật ký, thông tin ô | ✓ | ✓ | | |
| Vào phòng qua link mời (khi còn ghế trống, ván chưa bắt đầu) | | | ✓ | |
| Tạo phòng | | | ✓ | |
| Chọn nhân vật, bấm Sẵn sàng ở phòng chờ; Chơi ván mới khi ván kết thúc | | ✓ | | |
| Đồng ý cho bot đánh thay người vắng quá 90 giây | ✓ | ✓ | | |

Máy chủ tự làm: tung xúc xắc thật, rút thẻ, thu thuê, chốt giá đấu, xử lý phá sản. Người chơi chỉ gửi lựa chọn (BR-01).

## 3. Yêu cầu
Không xóa, không đánh số lại YC. Chủ dự án đổi ý thì giữ dòng cũ, đổi cột Trạng thái, và thêm YC mới nếu cần (xem mục 10).
- **Nguồn**: `<tài liệu hoặc kênh> · <DD-MM-YYYY>`; YC đến từ một lần đổi yêu cầu thì `DY-xx · <kênh> · <DD-MM-YYYY>`. "Thiết kế" là `ThietKe-CoTyPhu-3D-Cypherpunk.md`.
- **Trạng thái**: `Hiệu lực` / `Thay bởi YC-<mới> (DY-xx)` / `Bỏ (DY-xx)`. YC đã thay hoặc đã bỏ không còn trong cột YC nguồn của mục 4.

| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| YC-01 | "chơi đến khi chỉ còn một người chưa phá sản. Không đặt đồng hồ kết thúc ván" | Ván kết thúc đúng một lần khi còn một người chưa bị loại; không giới hạn thời gian hay số vòng | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-02 | "thử trước với 2–4 người trong phòng riêng" | Phòng 2–4 ghế; ván bắt đầu khi đủ ít nhất 2 người | Ràng buộc | Mơ hồ (ai bấm bắt đầu) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-03 | "Thành phố Bến Đèn có 24 ô, gồm 15 lô trong 5 khu, 2 bến phà, 3 ô sự kiện, 1 ô phí, 1 điểm nhận lương, 1 ô tạm dừng và 1 ô điều chuyển" | Bản đồ cố định theo bảng "Bản đồ thử 24 ô", đi theo chiều tăng mã ô, 23 → 00 | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-04 | "Tiền trong ván tính bằng tín dụng hư cấu, ký hiệu CR. Không cần ví điện tử hay giao dịch tiền thật" | Mọi số tiền là CR, chỉ tồn tại trong ván | Ràng buộc | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-05 | "mỗi người 1.500. Tung hai xúc xắc để chọn người đi trước theo tổng cao nhất. Đến hoặc qua điểm xuất phát nhận 200" | Tiền đầu 1.500 CR; tung chọn thứ tự; đi tới hoặc qua ô 00 bằng bước đi thường nhận 200 CR | Chức năng | Mơ hồ (bằng tổng) | Thiết kế · 20-12-2026 | Thay bởi YC-51 (DY-07) |
| YC-06 | "Tung đôi: Đi và giải quyết ô rồi được tung tiếp. Lần đôi thứ ba liên tiếp trong một lượt đưa thẳng vào tù" | Đôi thì tung tiếp sau khi xử lý ô; đôi lần 3 vào ô 09 ở trạng thái Mất tín hiệu, không đi theo lần tung đó | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-07 | "Mua theo giá hoặc chuyển sang đấu giá. Người vừa từ chối mua vẫn được đấu. Không ai trả giá thì tài sản vẫn vô chủ" | Đứng ở lô hay phà vô chủ: mua theo giá niêm yết hoặc từ chối; từ chối thì mở đấu giá cho mọi người còn trong ván | Chức năng | Mơ hồ (giá) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-08 | "Bản thử dùng một lượt bỏ giá kín, cho phép bỏ qua, không tính người im lặng là đã đặt giá. Nếu bằng nhau, cho các bên đồng giá đấu lại một lần, sau đó dùng thứ tự ưu tiên luân phiên được công bố trước. Máy chủ giữ kín giá đến lúc chốt" | Mỗi người gửi một giá kín hoặc bỏ qua; giá cao nhất thắng; đồng giá đấu lại một lần rồi theo thứ tự ưu tiên luân phiên; giá chỉ công bố khi chốt | Chức năng | Mơ hồ (hết giờ, giá tối thiểu) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-09 | "Tự thu tiền thuê." / "Đủ nhóm màu làm tăng tiền thuê. … Đất đang thế chấp không sinh tiền thuê" | Máy chủ tự trừ người đứng, cộng chủ lô; không cần chủ đòi | Chức năng | Mơ hồ (bảng giá) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-10 | "Giá thuê nhà ga tăng theo số ga cùng chủ" (bản đồ dùng "Phà Đông và Phà Tây") | Thuê phà tăng theo số phà cùng chủ (1 hoặc 2) | Chức năng | Thiếu (con số) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-11 | "Đủ nhóm, không ô nào trong nhóm bị thế chấp. Xây đều từng lớp, tối đa 4 nhà mỗi ô. Khi mọi ô đạt 4, trả phí và hoàn 4 nhà … để đổi lấy 1 khách sạn. Kho chung có 32 nhà, 12 khách sạn" | Luật xây: đủ khu, xây đều, cấp 1–4 là nhà, cấp 5 là khách sạn, trả 4 nhà về kho; kho 32 nhà và 12 khách sạn | Chức năng | Mơ hồ (hết kho, phí xây) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-12 | "Dùng 1–4 vạch sáng trên đế để chỉ cấp nhà, đổi hẳn dáng công trình khi thành khách sạn" | Hiển thị cấp nhà bằng vạch sáng trên một mô hình | Chức năng | Rõ | Thiết kế · 20-12-2026 | Thay bởi YC-13 (DY-01) |
| YC-13 | "mỗi lô tối đa 4 nhà riêng (4 khe trên dải trong của ô), cấp 5 là khách sạn; mỗi khu một mẫu NODE và một mẫu HOTEL" | Mỗi nhà là một mô hình riêng trong 4 khe của ô; khách sạn chiếm cả dải; 5 khu × 2 mẫu | Chức năng | Rõ | DY-01 · CLAUDE.md · 21-12-2026 | Thay bởi YC-57 (DY-11) |
| YC-14 | "Vào thẳng tù thì kết thúc lượt, không nhận thưởng … Vẫn được thu thuê, giao dịch và xây. Có thể trả 50, dùng thẻ, hoặc thử tung đôi tối đa 3 lượt. … Trượt lần ba thì trả 50 và đi theo kết quả vừa tung" | Trạng thái Mất tín hiệu ở ô 09 theo luật tạm giam C1009, phí ra 50 CR | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-15 | "Vào ô 09 bằng bước đi bình thường thì được nghỉ an toàn. Ô 22 đưa quân thẳng tới 09 và áp trạng thái Mất tín hiệu … không nhận lương. Nhật ký ghi rõ lý do quân đổi vị trí" | Ô 09 đi tới thường thì không bị giam; ô 22 đưa vào 09 bị giam, không qua 00 | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-16 | "Sự kiện 03, 12, 20: Mỗi điểm rút một phong bì từ bộ thẻ chung" + ba lá Thư chuyển phát nhanh, Bảo trì máy phát, Thẻ thông hành; "Mỗi lá có mã riêng để khi nối lại giữa lúc lật thẻ, giao dịch chỉ xảy ra một lần" | Bộ thẻ chung xáo ở máy chủ; ba lá mẫu; mỗi lần rút có mã, tiền của lá chỉ trừ hay cộng một lần | Chức năng | Mơ hồ (số lá) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-17 | "Phí hạ tầng" (ô 15) | Đứng ô 15 phải trả phí cho ngân hàng | Chức năng | Thiếu (số tiền) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-18 | "Muốn giao dịch một đường phố, bán hết công trình trong nhóm cho ngân hàng trước. Không chuyển riêng một căn nhà giữa hai người" | Giao dịch lô, phà, CR giữa hai người; lô trong khu còn công trình thì không giao dịch được | Chức năng | Mơ hồ (gồm thẻ?) | Thiết kế · 20-12-2026 | Hiệu lực |
| YC-19 | "Bán công trình đều theo nhóm với nửa chi phí, có thể thế chấp sau khi dỡ hết công trình cùng nhóm. Chuộc theo giá thế chấp cộng 10%." / "Khi thiếu tiền, mở bảng trả nợ trước hiệu ứng." / "Khi nợ chưa giải quyết, không cho sang người tiếp theo" | Bảng trả nợ: bán công trình nửa giá, thế chấp, chuộc +10%; lượt dừng tới khi trả xong hoặc phá sản | Chức năng | Rõ | Thiết kế · 20-12-2026 | Hiệu lực |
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
| YC-36 | "Bến phà (06, 18): Một mẫu lật gương, hoặc Đông/Tây riêng" / "Trạm phong bì sự kiện (03, 12, 20): Dùng lại 3 lần" / "Ô đặc biệt 00, 09, 15, 22: Nhận lương, Mất tín hiệu, Phí hạ tầng, Điều chuyển" / "Bến cảng giữa bàn: Cảnh nền, tải sau cùng" | 7–8 GLB ngoài NODE/HOTEL, cùng quy ước đế, gốc, 3 vật liệu; tổng 17–18 GLB | Chức năng | Mơ hồ (phà một hay hai mẫu) | ChuanBi-CongNghe mục 7 · 21-12-2026 | Hiệu lực |
| YC-37 | "Camera trực giao, lô đất, công trình, quân, hiệu ứng xúc xắc" / "gọi `invalidate()` suốt thời gian quân hay camera chuyển động" / "Ô đất, quân cờ huy hiệu và xúc xắc dựng bằng code" | Xúc xắc 3D lăn ra đúng kết quả máy chủ gửi; quân đi lần lượt từng ô tới đích; dựng bằng code, không cần GLB | Chức năng | Rõ | Thiết kế mục 3, 6 · 20-12-2026; ChuanBi-CongNghe mục 7 | Hiệu lực |
| YC-38 | "`apps/web`: Phòng chờ, nhân vật, cảnh 3D, giao diện thao tác và âm thanh" | Có âm thanh trong game | Chức năng | Thiếu (gồm những âm nào) | Thiết kế mục 3 · 20-12-2026 | Hiệu lực |
| YC-39 | "`apps/web`: Phòng chờ" / "Người chơi mở link, đăng nhập, chọn nhân vật 2D, vào phòng" | Phòng chờ trước ván: tạo phòng, thấy ghế và nhân vật của từng người, bắt đầu ván khi đủ 2–4 người | Chức năng | Mơ hồ (ai bắt đầu ván) | Thiết kế mục 3, đầu tài liệu · 20-12-2026 | Hiệu lực |
| YC-40 | "Web tĩnh → Vercel; server Colyseus WebSocket lâu dài → Railway hợp hơn" / "Node.js, TypeScript, Colyseus qua WSS" / "GLB và ảnh có mã phiên bản ở kho tệp" | Game chạy trên mạng: web tĩnh qua HTTPS, máy chủ qua WSS, mô hình có mã phiên bản; người chơi mở được bằng link | Ràng buộc | Mơ hồ (nơi triển khai) | ChuanBi-CongNghe mục 3 · 20-12-2026; Thiết kế mục 3 | Hiệu lực |
| YC-41 | "Tải cảnh bàn cơ bản trước, tải dần công trình và nhân vật. … thử Meshopt cho hình học, KTX2 cho texture lớn … Đo cả thời gian giải mã trước khi chọn" | Bàn chơi được trước khi mô hình tải xong; GLB nén Meshopt | Phi chức năng | Rõ | Thiết kế mục 6 · 20-12-2026 | Hiệu lực |
| YC-42 | "Dừng hoạt ảnh nhân vật khi tab bị ẩn. Lúc trở lại, đồng bộ trạng thái trước khi phát tiếp." / "số lần mất ngữ cảnh WebGL" | Tab ẩn thì ngừng hoạt ảnh; quay lại thì lấy trạng thái mới nhất rồi mới phát; mất ngữ cảnh WebGL thì dựng lại bàn, không mất ván | Phi chức năng | Mơ hồ (cách phục hồi WebGL) [Suy luận] | Thiết kế mục 6 · 20-12-2026 | Hiệu lực |
| YC-43 | "Ghi thời gian từ mở link đến khi bấm được, số byte tải ban đầu, thời gian khung hình p95, số lệnh vẽ, bộ nhớ và số lần mất ngữ cảnh WebGL" | Đo và ghi các chỉ số tải và khung hình trên thiết bị thật | Phi chức năng | Rõ | Thiết kế mục 6 · 20-12-2026 | Hiệu lực |
| YC-44 | "Khi trúng đấu giá, huy hiệu nhân vật hiện trên mép ô" | Lô có chủ hiện huy hiệu của chủ trên mép ô, xuất hiện ngay khi chốt đấu giá hay mua | Chức năng | Rõ | Thiết kế mục 4 · 20-12-2026 | Hiệu lực |
| YC-45 | "Tự tạo tranh lẫn rig và ghi nhận quyền của từng đầu vào" / "Tranh và rig đi kèm mặc định CC BY-NC-ND 4.0" | Hình nhân vật do dự án tự làm, không dùng tranh và rig đi kèm LangCore; ghi nguồn và quyền từng tài nguyên | Ràng buộc | Rõ | Thiết kế mục 4 · 20-12-2026 | Hiệu lực |
| YC-46 | "Không thể trả nợ thì bị loại. Nợ người chơi thì chuyển tài sản còn lại cho chủ nợ" (thiết kế) + "Trả về ngân hàng, vô chủ" (trả lời khi lập spec CN-08) | Phá sản: nợ người chơi thì tài sản về chủ nợ; nợ ngân hàng thì xoá thế chấp, lô và phà về vô chủ, không đấu giá; người cuối cùng còn lại thắng | Chức năng | Rõ | DY-02 · trả lời khi lập spec CN-08 · 21-12-2026 | Hiệu lực |
| YC-47 | "Có, như phá sản" (nút Bỏ cuộc); "Những người còn lại cho rời ván" (người vắng quá 90 giây) | Nút Bỏ cuộc tính như phá sản; người vắng làm ván tạm dừng thì những người có mặt cùng đồng ý là cho rời ván được | Chức năng | Rõ | DY-03 · trả lời khi lập spec CN-12 · 22-12-2026 | Hiệu lực |
| YC-48 | "Tiếp tục" (duyệt đề xuất: bot chỉ tung xúc xắc và trả nợ tối thiểu; mọi người đang kết nối cùng bỏ phiếu) | Người vắng quá 90 giây thì những người có mặt cùng đồng ý là bot đánh thay được; bot không mua, không xây, không giao dịch; người đó vào lại thì bot dừng | Chức năng | Rõ | DY-04 · trả lời khi lập spec CN-13 · 23-12-2026 | Hiệu lực |
| YC-49 | "Tiếp tục" (duyệt đề xuất: viết công cụ cho máy tự chơi vài nghìn ván, từ đó mới chỉnh giá và tiền thuê) | Công cụ mô phỏng chạy bằng đúng luật của game, báo độ dài ván, lợi thế người đi trước, sức mạnh từng khu; thử được mức giá mới trước khi sửa luật | Phi chức năng | Rõ | DY-05 · 23-12-2026 | Hiệu lực |
| YC-50 | "Tiếp tục" (duyệt đề xuất: khi tới lượt, bảng giao dịch chỉ ra lô còn thiếu để đủ khu và ai đang giữ; bấm một cái là điền sẵn đề nghị, vẫn sửa được trước khi gửi) | Gợi ý giao dịch để đủ khu, bấm là điền sẵn đề nghị; không tự gửi | Chức năng | Rõ | DY-06 · 23-12-2026 | Hiệu lực |
| YC-51 | "Tiếp tục" (duyệt đề xuất sau mô phỏng: người đi sau thêm 60 CR mỗi bậc đầu ván, 1500 / 1560 / 1620 / 1680) | Như YC-05, riêng tiền đầu ván theo thứ tự đi: người đi trước 1.500 CR, mỗi bậc đi sau thêm 60 CR | Chức năng | Rõ | DY-07 · 23-12-2026 | Hiệu lực |
| YC-52 | "Tiếp tục" (duyệt đề xuất sau mô phỏng: từ vòng 30, tiền thuê lô và phà gấp đôi) | Từ vòng 30 mọi khoản thuê gấp đôi để ván không kéo quá dài; hiện số vòng và báo trước | Chức năng | Rõ | DY-08 · 23-12-2026 | Hiệu lực |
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
| YC-66 | "tôi vẫn không biết xây nhà như nào, thế chấp là sao?"; "duyệt" (bản thiết kế) | Bảng Xây nhà xếp theo khu: thiếu ô nào, ai giữ, làm gì để có; đủ khu thì hiện nút xây kèm giá và tiền thuê. Thế chấp nằm riêng ở mục "Cần tiền gấp?", có câu giải thích | Giao diện | Rõ | DY-16 · 24-12-2026 | Hiệu lực |

## 4. Chức năng
Mỗi chức năng là một phần trọn vẹn người chơi thấy và kiểm được, gồm đủ các tầng (luật, máy chủ, giao diện), cỡ 2–8 ngày công. Cột Spec do `/qt-spec` điền. Tình trạng CN lấy từ repo (quy tắc chung mục 8), không ghi ở đây.

| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec |
| --- | --- | --- | --- | --- | --- |
| CN-01 | Nền móng: phòng, bàn 24 ô, tung theo lượt, chống lệnh trùng | YC-02, YC-03, YC-04, YC-21 | — | 0 | |
| CN-02 | Bắt đầu ván và di chuyển | YC-51, YC-06 | CN-01 | A | chuc-nang/CN-02-bat-dau-van-va-di-chuyen/spec.md |
| CN-03 | Mua lô và đấu giá kín | YC-07, YC-08 | CN-02 | A | chuc-nang/CN-03-mua-lo-va-dau-gia-kin/spec.md |
| CN-04 | Thu tiền thuê lô và phà | YC-09, YC-10 | CN-03 | A | chuc-nang/CN-04-thu-tien-thue-lo-va-pha/spec.md |
| CN-05 | Xây nhà và khách sạn | YC-11, YC-63, YC-66 | CN-04 | A | chuc-nang/CN-05-xay-nha-va-khach-san/spec.md |
| CN-06 | Mất tín hiệu (tạm giam) | YC-14, YC-15 | CN-02, CN-04 | A | chuc-nang/CN-06-mat-tin-hieu-tam-giam/spec.md |
| CN-07 | Thẻ sự kiện và phí hạ tầng | YC-16, YC-17 | CN-04, CN-05, CN-06 | A | chuc-nang/CN-07-the-su-kien-va-phi-ha-tang/spec.md |
| CN-08 | Trả nợ, thế chấp, phá sản và kết thúc ván | YC-01, YC-19, YC-46, YC-66 | CN-05, CN-07 | A | chuc-nang/CN-08-tra-no-the-chap-pha-san-va-ket-thuc-van/spec.md |
| CN-09 | Giao dịch giữa người chơi | YC-18 | CN-05, CN-07, CN-08 | A | chuc-nang/CN-09-giao-dich-giua-nguoi-choi/spec.md |
| CN-10 | Lưu ván và khôi phục sau khởi động lại | YC-22 | CN-08 | B | chuc-nang/CN-10-luu-van-va-khoi-phuc-sau-khoi-dong-lai/spec.md |
| CN-11 | Đăng nhập, link mời và Chơi tiếp | YC-26, YC-27, YC-62 | CN-01 | B | chuc-nang/CN-11-dang-nhap-link-moi-va-choi-tiep/spec.md |
| CN-12 | Rớt mạng, chuyển thiết bị, Lưu và tạm dừng | YC-23, YC-24, YC-47 | CN-10, CN-11, CN-03, CN-08, CN-09 | B | chuc-nang/CN-12-rot-mang-chuyen-thiet-bi-luu-va-tam-dung/spec.md |
| CN-13 | Bot thay tạm | YC-48 | CN-02, CN-03, CN-06, CN-08, CN-09, CN-12 | D | chuc-nang/CN-13-bot-thay-tam/spec.md |
| CN-14 | Chọn nhân vật và chân dung 2D | YC-28, YC-29, YC-44, YC-45, YC-64 | CN-03, CN-04, CN-08, CN-15, CN-19, CN-20 | C | chuc-nang/CN-14-chon-nhan-vat-va-chan-dung-2d/spec.md |
| CN-15 | Thông tin ô, nhật ký tiền, bố cục điện thoại và PC | YC-30, YC-31, YC-32 | CN-04, CN-05, CN-08, CN-10, CN-20 | C | chuc-nang/CN-15-thong-tin-o-nhat-ky-tien-bo-cuc-dien-thoai-va-pc/spec.md |
| CN-16 | Công trình 3D theo khu | YC-63, YC-33 | CN-01, CN-05, CN-15 | C | chuc-nang/CN-16-cong-trinh-3d-theo-khu/spec.md |
| CN-17 | Hiệu năng, tải dần và chỉ số trên thiết bị thật | YC-34, YC-35, YC-41, YC-42, YC-43, YC-56, YC-59, YC-60, YC-65 | CN-10, CN-14, CN-15, CN-16, CN-18, CN-19, CN-21 | D | chuc-nang/CN-17-hieu-nang-tai-dan-va-chi-so-tren-thiet-bi-that/spec.md |
| CN-18 | Mô hình phà, ô sự kiện, ô đặc biệt và bến cảng | YC-36, YC-33 | CN-15, CN-16 | C | chuc-nang/CN-18-mo-hinh-pha-o-su-kien-o-dac-biet-va-ben-cang/spec.md |
| CN-19 | Xúc xắc, quân đi từng ô và âm thanh | YC-37, YC-38, YC-58 | CN-02, CN-06, CN-15 | C | chuc-nang/CN-19-xuc-xac-quan-di-tung-o-va-am-thanh/spec.md |
| CN-20 | Phòng chờ: tạo phòng, ghế, bắt đầu ván | YC-39 | CN-11, CN-08, CN-10 | B | chuc-nang/CN-20-phong-cho-tao-phong-ghe-bat-dau-van/spec.md |
| CN-21 | Đưa game lên mạng | YC-40 | CN-01, CN-10, CN-11 | B | chuc-nang/CN-21-dua-game-len-mang/spec.md |
| CN-22 | Mô phỏng cân bằng kinh tế | YC-49 | CN-02, CN-03, CN-04, CN-05, CN-06, CN-07, CN-08, CN-09, CN-13 | D | chuc-nang/CN-22-mo-phong-can-bang-kinh-te/spec.md |
| CN-23 | Gợi ý giao dịch | YC-50 | CN-09, CN-05 | D | chuc-nang/CN-23-goi-y-giao-dich/spec.md |
| CN-24 | Thuê gấp đôi từ vòng 30 | YC-52 | CN-04, CN-05, CN-10, CN-15, CN-17, CN-22 | D | chuc-nang/CN-24-thue-gap-doi-tu-vong-30/spec.md |
| CN-25 | Giao diện Cháy Túi | YC-53, YC-54, YC-55, YC-61 | CN-11, CN-14, CN-15, CN-16, CN-17, CN-18, CN-19, CN-20, CN-23, CN-24 | D | chuc-nang/CN-25-giao-dien-chay-tui/spec.md |

## 5. Quy tắc chung
Chỉ ghi quy tắc dùng cho nhiều chức năng. Quy tắc riêng của một chức năng nằm trong spec của chức năng đó.
- **BR-01**: Máy chủ giữ quyền. Trình duyệt chỉ gửi lựa chọn kèm `gameId`, `commandId`, `stateVersion`; không gửi kết quả xúc xắc, số dư, vị trí hay chủ lô. (nguồn: YC-21)
- **BR-02**: Một `commandId` chỉ được xử lý một lần; gửi lại nhận kết quả cũ. Mỗi lá thẻ, mỗi khoản thuê, mỗi lần mua chỉ làm đổi tiền một lần, kể cả khi nối lại giữa chừng. (nguồn: YC-21, YC-16)
- **BR-03**: Tiền là CR hư cấu, số nguyên, không âm. (nguồn: YC-04; "số nguyên, không âm" là [Suy luận]: mọi giá trong thiết kế là số nguyên, thiếu tiền thì vào bảng trả nợ chứ không âm)
- **BR-04**: Luật là hàm thuần trong `packages/rules`; kết quả ngẫu nhiên (xúc xắc, xáo thẻ) do máy chủ tạo rồi truyền vào. (nguồn: [Suy luận] từ thiết kế mục 3 "Hàm luật thuần TypeScript, kiểm thử độc lập với đồ hoạ")
- **BR-05**: Khi còn nợ chưa xử lý, lượt không chuyển sang người tiếp theo. (nguồn: YC-19)
- **BR-06**: Đóng tab hay rớt mạng không bao giờ tự làm người chơi phá sản. Người vắng chỉ rời ván khi mọi người đang có mặt cùng đồng ý; có bot đánh thay thì vẫn phá sản được theo luật thường. (nguồn: YC-23, YC-47, YC-48)
- **BR-07**: Thứ tự bộ thẻ và giá đấu kín chỉ ở máy chủ, không đưa vào state công khai hay bản lưu gửi trình duyệt. (nguồn: YC-08, YC-22)
- **BR-08**: Mọi biến động tiền và mọi lần quân đổi vị trí ngoài bước đi thường đều ghi nhật ký kèm lý do. (nguồn: YC-15, YC-31)
- **BR-09**: Lô đang thế chấp không sinh thuê; khu có lô thế chấp không xây được. (nguồn: YC-09, YC-11)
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
| Lô, phà | chủ, cấp 0–5, thế chấp | Công khai |
| Kho công trình | nhà còn (≤ 32), khách sạn còn (≤ 12) | Công khai |
| Bộ thẻ | thứ tự còn lại, thẻ đang giữ | Thứ tự chỉ máy chủ (BR-07) |
| Đấu giá | lô, người tham gia, giá kín, vòng | Giá chỉ máy chủ tới lúc chốt (BR-07) |
| Khoản nợ | người nợ, chủ nợ, số CR | Công khai |
| Lệnh | `gameId`, `commandId`, người gửi, kết quả | Khoá duy nhất (ván, mã lệnh) |
| Nhật ký | thời điểm, sự kiện, CR đổi, lý do | Công khai trong phòng |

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
| Q-14 | Giao dịch được gồm gì? A: lô, phà, CR và Thẻ thông hành; B: chỉ lô, phà, CR. Có cho hứa trả sau không? Đề xuất: A, không hứa trả sau | YC-18 không nói thẻ và khoản hứa | — | A (21-12-2026): lô, phà, CR, Thẻ thông hành; không hứa trả sau (spec CN-09) |
| Q-15 | Có nút Bỏ cuộc không? A: có, tính như phá sản với ngân hàng; B: không. Đề xuất: A | Không có thì người chán chỉ đóng tab, ván phải chờ 90 giây rồi tạm dừng | — | A (22-12-2026): có, tính như phá sản; đang nợ người chơi thì tài sản về chủ nợ (spec CN-12) |
| Q-16 | Phòng chờ: ai bắt đầu ván? A: người tạo phòng (chủ phòng) bấm Bắt đầu khi có ít nhất 2 người; B: mọi người bấm Sẵn sàng, đủ thì tự bắt đầu. Ván đã bắt đầu thì không nhận người mới. Đề xuất: A | YC-02, YC-39 không nói; câu trả lời cũng quyết định có "chủ phòng" hay không (Q-12) | — | B (22-12-2026): mọi người bấm Sẵn sàng, đủ thì tự bắt đầu; ván đã bắt đầu thì không nhận người mới (spec CN-20) |
| Q-17 | Đưa game lên đâu? A: web trên Vercel, máy chủ trên Railway; B: cả hai trên Railway; C: máy chủ riêng (VPS) tự quản. Đề xuất: A, như `ChuanBi-CongNghe.md` | Cần link chạy thật để mời người chơi | — | A: web Vercel, máy chủ Railway, Postgres trên Railway (22-12-2026, khi lập spec CN-21) |
| Q-18 | Âm thanh gồm gì? A: vài tiếng hiệu ứng (tung xúc xắc, quân đi, mua, thu thuê, phá sản, thắng), có nút tắt và nhớ lựa chọn; B: thêm nhạc nền. Đề xuất: A | YC-38 chỉ ghi "âm thanh" | — | A (22-12-2026): chỉ tiếng hiệu ứng, có nút tắt (spec CN-19) |
| Q-19 | Phà làm một mẫu lật gương cho cả hai ô 06 và 18, hay hai mẫu Đông và Tây riêng? Đề xuất: một mẫu lật gương | Đổi số GLB và thời gian làm mô hình (YC-36) | — | Một mẫu lật gương (22-12-2026, khi lập spec CN-18) |

## 8. Lộ trình theo đợt
| Đợt | Chức năng | Ghi chú |
| --- | --- | --- |
| 0. Khung | CN-01 | Đã có code trước khi áp quy trình (bàn 3D, nạp GLB, web ↔ server, e2e 2 người). Chưa có spec: viết bù bằng `/qt-spec CN-01` khi cần sửa |
| A. Luật | CN-02 → CN-03 → CN-04 → CN-05; CN-06 song song với CN-03 tới CN-05; rồi CN-07, CN-08, CN-09 | Luật trong `packages/rules`, nối vào máy chủ và giao diện tối thiểu. Xong A: chạy được một ván hai người tới phá sản |
| B. Mạng | CN-21 và CN-11 song song với CN-10; rồi CN-20, CN-12 | CN-21 và CN-11 làm sớm được vì chỉ cần CN-01. Nên có CN-21 trước khi mời người khác chơi thử |
| C. Hình ảnh | CN-16 rồi CN-18, làm song song với đợt A được; CN-19 sau CN-02; CN-14, CN-15 sau | CN-16 thay hai GLB thử bằng 10 mẫu NODE/HOTEL; CN-18 làm 7–8 mẫu còn lại |
| D. Tinh chỉnh | CN-17, CN-13, CN-22, CN-23, CN-24 | Phòng 4 người trên thiết bị thật, đo tải và khung hình; bot đánh thay người vắng |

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
