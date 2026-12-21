# Bến Đèn 3D · Cypherpunk

**Thiết kế game cờ tỷ phú trên trình duyệt · 20/12/2026 · PC và điện thoại**

Người chơi mở link, đăng nhập, chọn nhân vật 2D, vào phòng và chơi đến khi chỉ còn một người chưa phá sản. Không đặt đồng hồ kết thúc ván, không tính thắng bằng tổng tài sản sau một số vòng. Đề xuất thử trước với 2–4 người trong phòng riêng.

### Thành phố của những bí danh

Đêm xuống, các trạm liên lạc dọc bờ sông lần lượt sáng đèn. Người chơi chọn một bí danh, mua các lô đất quanh bến và mở trạm chuyển tin NODE. Khi kiểm soát cả khu phố, họ có thể xây khách sạn HOTEL với các phòng liên lạc riêng trên tầng cao. Dấu chìa khóa trên mái nối hai cấp công trình thành cùng một bộ.

**Hướng hình ảnh.** Bàn cờ là thành phố thu nhỏ nhìn nghiêng từ trên cao. Kim loại tím than và cửa kính tối làm nền cho đèn neon. Dùng các chi tiết gợi quyền riêng tư như mặt nạ, bí danh, phong bì niêm kín và chìa khóa. Tiền trong ván tính bằng tín dụng hư cấu, ký hiệu CR. Không cần ví điện tử hay giao dịch tiền thật.

| Màu | Mã | Cách dùng |
|---|---|---|
| Đêm | `#101326` | Nền, khoảng nghỉ giữa các cụm đèn |
| Thép | `#2D3652` | Vỏ công trình và bảng thông tin |
| Tín hiệu | `#10F5FF` | Biển NODE và dải dẫn hướng |
| Xung | `#FF177F` | Biển HOTEL, điểm nhấn tầng cao |
| Hổ phách | `#FFCA34` | Cảnh báo có biểu tượng, ống kỹ thuật và vạch trên bậc |
| Trắng lạnh | `#E3EFF9` | Chữ và số tiền trên nền tối |

**Đọc nhanh trên màn hình nhỏ.** Giữ số tiền và tên ô ở lớp HTML, không áp quầng sáng lên chữ. Người chơi có huy hiệu hình học cố định, kết hợp viền đế với biểu tượng để nhận biết chủ đất. Khi chọn ô, tăng sáng đường bao trong một nhịp rồi giữ yên. Bật giảm chuyển động thì đổi trạng thái ngay.

## 1. Trải nghiệm đầu tiên

**Mở link mời.** Giữ mã phòng qua bước đăng nhập. Nếu đã có ghế trong ván đang chơi, đưa nút **Chơi tiếp** lên trước màn chọn nhân vật. Không để việc tải ảnh động chặn thao tác trở về bàn.

**Chọn nhân vật.** Dùng ảnh WebP cho danh sách. Chỉ tải mô hình động của thẻ đang xem, huỷ lần tải cũ khi đổi thẻ. Nhân vật có màu và biểu tượng riêng trên quân cờ, không có chỉ số cộng tiền hay thay đổi xác suất. Chưa cần bật camera, micro hoặc tải thư viện nhận diện khuôn mặt.

**Trong ván.** Khi thu tiền thuê, chủ đất mỉm cười, số tiền bay ngắn từ người trả sang người nhận. Khi thiếu tiền, mở bảng trả nợ trước hiệu ứng. Chân dung 2D nằm ở giao diện, quân cờ trên bàn là huy hiệu dựng đứng trên đế 3D. Trên điện thoại chỉ một chân dung chạy hoạt ảnh tại một thời điểm. Các chân dung còn lại là ảnh tĩnh.

**Ra quyết định.** Chạm ô đất để xem chủ, nhóm, giá, tiền thuê hiện tại, tiền thuê sau nâng cấp và số dư sau giao dịch. Chỉ tô sáng các ô được xây hợp lệ. Ở màn hình dọc, đặt nút hành động sát vùng ngón cái, giữ ô đang chọn phía trên bảng thông tin. PC có thể mở thông tin ở cột bên. Luôn có nút xem toàn bàn, nhật ký biến động tiền và tùy chọn giảm chuyển động.

## 2. Luật cần phân biệt

Bảng sau tóm tắt bản [Hasbro C1009](https://www.hasbro.com/common/documents/dad288661c4311ddbd0b0800200c9a66/97DF546B6BF64A70A2A759D3FA5BD804.pdf) để tham khảo. Các bản cờ địa phương có thể khác. Khi làm game riêng, thiết kế mới bản đồ, tên khu phố, hình ảnh, biểu tượng, nội dung thẻ và bảng giá.

| Tình huống | Luật C1009 cần nhớ |
|---|---|
| Bắt đầu | 2–6 người, mỗi người 1.500. Tung hai xúc xắc để chọn người đi trước theo tổng cao nhất. Đến hoặc qua điểm xuất phát nhận 200 theo di chuyển thông thường. |
| Tung đôi | Đi và giải quyết ô rồi được tung tiếp. Lần đôi thứ ba liên tiếp trong một lượt đưa thẳng vào tù, không đi theo lần tung thứ ba. |
| Tài sản chưa có chủ | Mua theo giá hoặc chuyển sang đấu giá. Người vừa từ chối mua vẫn được đấu. Không ai trả giá thì tài sản vẫn vô chủ. |
| Đất có chủ | Tính tiền theo giấy sở hữu. Đủ nhóm màu làm tăng tiền thuê. Chủ phải đòi trước khi người tiếp theo tung. Đất đang thế chấp không sinh tiền thuê. |
| Tài sản dịch vụ | Giá thuê nhà ga tăng theo số ga cùng chủ. Tiện ích dùng lần tung mới, nhân 4 nếu sở hữu một, nhân 10 nếu sở hữu cả hai. |
| Nhà và khách sạn | Đủ nhóm, không ô nào trong nhóm bị thế chấp. Xây đều từng lớp, tối đa 4 nhà mỗi ô. Khi mọi ô đạt 4, trả phí và hoàn 4 nhà tại ô nâng cấp để đổi lấy 1 khách sạn. Kho chung có 32 nhà, 12 khách sạn. |
| Tạm giam | Vào thẳng tù thì kết thúc lượt, không nhận thưởng qua điểm xuất phát. Vẫn được thu thuê, giao dịch và xây. Có thể trả 50, dùng thẻ, hoặc thử tung đôi tối đa 3 lượt. Đôi để ra tù cho phép đi ngay, không tung thêm. Trượt lần ba thì trả 50 và đi theo kết quả vừa tung. |
| Ô khác | Thực hiện thẻ sự kiện hay thuế tương ứng. Ô nghỉ không tự thưởng tiền. Đi ngang qua khu thăm tù khác với bị đưa vào tù. |
| Giao dịch | Muốn giao dịch một đường phố, bán hết công trình trong nhóm cho ngân hàng trước. Không chuyển riêng một căn nhà giữa hai người. |
| Thiếu tiền | Bán công trình đều theo nhóm với nửa chi phí, có thể thế chấp sau khi dỡ hết công trình cùng nhóm. Chuộc theo giá thế chấp cộng 10%. |
| Phá sản | Không thể trả nợ thì bị loại. Nợ người chơi thì chuyển tài sản còn lại cho chủ nợ và xử lý phí thế chấp. Nợ ngân hàng thì xoá thế chấp, thu hồi và đấu giá tài sản. Người cuối cùng còn lại thắng. |

### Phương án riêng cho bản web

- Thành phố Bến Đèn có 24 ô, gồm 15 lô trong 5 khu, 2 bến phà, 3 ô sự kiện, 1 ô phí, 1 điểm nhận lương, 1 ô tạm dừng và 1 ô điều chuyển. Đây là cấu hình thử nghiệm, chưa cân bằng kinh tế.
- Dùng 1–4 vạch sáng trên đế để chỉ cấp nhà, đổi hẳn dáng công trình khi thành khách sạn. Khi quy đổi cấp vẫn trừ hoặc trả đúng số căn trong kho logic. Dễ đọc cấp độ hơn trên màn hình nhỏ và tránh chen 4 mô hình vào một ô.
- Tự thu tiền thuê. Khi từ chối mua, mở đấu giá chung. Bản thử dùng một lượt bỏ giá kín, cho phép bỏ qua, không tính người im lặng là đã đặt giá. Nếu bằng nhau, cho các bên đồng giá đấu lại một lần, sau đó dùng thứ tự ưu tiên luân phiên được công bố trước. Máy chủ giữ kín giá đến lúc chốt.
- Không hạn chế thời lượng ván. Đề nghị phòng bạn bè có nút **Lưu và tạm dừng** khi tất cả đồng ý. Rớt mạng thì giữ ghế, cho nối lại trong 90 giây, sau đó tạm dừng ở bước chưa xử lý. Có thể chọn trước khi mở phòng chế độ bot thay tạm để tránh một người làm treo ván. Không tự phá sản khi đóng tab.
- Tránh bơm thêm tiền ở ô nghỉ. Theo dõi số vòng giữa hai lần đổi chủ đất, số lượt chờ từ lúc người đầu tiên bị loại và tổng tiền lưu hành. Nếu ván kéo dài vì không ai gom được nhóm, ưu tiên cải thiện giao dịch và đấu giá trước khi chỉnh tiền thuê.

### Bản đồ thử 24 ô

Đường đi khép kín bao quanh một bến cảng nằm giữa bàn. Số trong bảng là mã ô theo chiều di chuyển. Từ ô 23, bước tiếp theo trở về 00. Dùng đường nét riêng cho mỗi khu để nhận diện khi tắt màu.

| Cụm | Ô | Tên theo thứ tự |
|---|---|---|
| Chợ tín hiệu | 01, 02, 04 | Sạp Linh Kiện, Hẻm Ăng-ten, Chợ Đêm |
| Phố bí danh | 05, 07, 08 | Tiệm Mặt Nạ, Ngõ Mực Tím, Phòng Thư |
| Bến cáp | 10, 11, 13 | Kho Dây, Cầu Quang, Xưởng Nổi |
| Khu chuyển tiếp | 14, 16, 17 | Trạm Sóng, Đài Rơ-le, Mái Kính |
| Thượng tầng | 19, 21, 23 | Vườn Trên Mây, Tháp Vọng, Bến Bình Minh |
| Phà xuyên sông | 06, 18 | Phà Đông và Phà Tây |
| Sự kiện | 03, 12, 20 | Mỗi điểm rút một phong bì từ bộ thẻ chung |
| Điểm khác | 00, 09, 15, 22 | Nhận lương, Mất tín hiệu, Phí hạ tầng, Điều chuyển |

Vào ô 09 bằng bước đi bình thường thì được nghỉ an toàn. Ô 22 đưa quân thẳng tới 09 và áp trạng thái Mất tín hiệu theo cơ chế tạm giam, không nhận lương. Nhật ký ghi rõ lý do quân đổi vị trí.

**Ba lá sự kiện mẫu để thử giao diện và luật**

- **Thư chuyển phát nhanh** — Ngân hàng trả 80 CR cho người rút.
- **Bảo trì máy phát** — Trả 20 CR cho mỗi lô có NODE và 50 CR cho mỗi HOTEL. Máy chủ chốt số tiền trước khi mở giao diện bán tài sản.
- **Thẻ thông hành** — Giữ đến khi sử dụng. Xóa trạng thái Mất tín hiệu ở đầu lượt, trả thẻ về cuối bộ rồi tung như thường.

Các mức CR trên là giá thử. Mỗi lá có mã riêng để khi nối lại giữa lúc lật thẻ, giao dịch chỉ xảy ra một lần.

## 3. Kiến trúc triển khai

| Phần | Lựa chọn | Việc đảm nhận |
|---|---|---|
| Web | Vite, React, TypeScript | Link mời, đăng nhập, phòng, danh sách người, nút bấm và giao dịch. Giữ chữ và nút trong HTML để co giãn tốt. |
| Bàn 3D | Three.js, React Three Fiber, WebGL 2 | Camera trực giao, lô đất, công trình, quân, hiệu ứng xúc xắc. Dựng lại khung hình khi có thay đổi. |
| Nhân vật | LangCore Studio để làm mẫu, thử LivLiv Player trên web | Nạp riêng một nhân vật. Chuẩn bị ảnh thay thế khi tải lỗi hoặc thiếu bộ nhớ. |
| Đăng nhập | Supabase Auth hoặc hệ tài khoản hiện có | Máy chủ xác minh danh tính và gắn người chơi với ghế. Link mời không tự cấp quyền điều khiển ghế. |
| Máy chủ | Node.js, TypeScript, Colyseus qua WSS | Một phòng quản lý một ván. Máy chủ kiểm tra lượt, tung xúc xắc, rút bài, giải quyết chi tiêu và công bố sự kiện. |
| Lưu trữ | PostgreSQL, kho tệp và CDN | Dữ liệu ván và lịch sử lệnh ở cơ sở dữ liệu. GLB và ảnh có mã phiên bản ở kho tệp. Chưa cần Redis khi chỉ chạy một tiến trình. |

### Cách lưu ván và tránh tính tiền hai lần

1. Trình duyệt gửi hành động với mã ván, mã lệnh duy nhất, phiên bản trạng thái đang xem và lựa chọn. Không gửi đáp số xúc xắc hay số dư mới.
2. Máy chủ xác minh người gửi, ghế, bước hiện tại và số tiền. Nếu mã lệnh đã xử lý, trả kết quả cũ. Với đấu giá đồng thời, kiểm tra riêng mã phiên đấu và mỗi người một giá, tránh loại giá hợp lệ chỉ vì người khác gửi trước.
3. Ghi kết quả ngẫu nhiên, giao dịch, phiên bản mới và trạng thái khôi phục trong cùng một giao dịch cơ sở dữ liệu. Khoá duy nhất theo ván và mã lệnh. Chỉ phát kết quả sau khi ghi thành công. Điện thoại mất mạng giữa hiệu ứng cũng không cần tung lại.
4. Lưu đủ thứ tự lượt, vị trí, tình trạng tạm giam, chuỗi đôi, tiền, chủ đất, cấp nhà, kho công trình, bộ thẻ, các khoản nợ, đấu giá, giao dịch chờ và phiên bản luật. Bộ thẻ sắp tới và giá kín chỉ ở máy chủ. Không phát toàn bộ bản lưu cho trình duyệt.
5. Mạng chập chờn thì dùng cơ chế nối lại của Colyseus. Tải lại trang khi ghế còn được giữ thì dùng token mới nhất và gắn lại bộ lắng nghe. Nếu hết hạn hoặc máy chủ khởi động lại, xác minh tài khoản rồi khôi phục ghế từ PostgreSQL. Ngắt quyền điều khiển của tab cũ khi chuyển thiết bị.

Máy chủ có thể ở các bước chờ tung, xử lý di chuyển, quyết định mua, đấu giá, thanh toán, xử lý nợ, quản lý tài sản hoặc kết thúc. Khi nợ chưa giải quyết, không cho sang người tiếp theo. Khi còn đúng một người chưa bị loại, đánh dấu ván kết thúc đúng một lần.

### Tổ chức repo đề nghị

| Thư mục | Nội dung |
|---|---|
| `apps/web` | Phòng chờ, nhân vật, cảnh 3D, giao diện thao tác và âm thanh |
| `apps/server` | Xác thực, phòng Colyseus, lưu ván và phục hồi |
| `packages/rules` | Hàm luật thuần TypeScript, kiểm thử độc lập với đồ hoạ |
| `packages/protocol` | Kiểu lệnh, sự kiện công khai và phiên bản giao thức |
| `art/source` | Tệp Blender gốc, quyền sử dụng, ảnh tham chiếu và dữ liệu rig do nhóm sở hữu |
| `art/export` | GLB, ảnh thu nhỏ và danh mục tài nguyên cho CDN |

## 4. Nhân vật 2D

**Màn chọn nhân vật.** Bốn bí danh gợi ý là Kính, Mực, Sóng và Lụa. Cho mỗi người một bóng dáng riêng, một phụ kiện sáng và một huy hiệu tương ứng như thoi, vuông, tròn và tam giác. Ánh sáng màn hình hắt lên gương mặt, phần nền tĩnh và tối. Khi trúng đấu giá, huy hiệu nhân vật hiện trên mép ô. Khi thu thuê, chuyển số CR giữa hai chân dung rồi cập nhật nhật ký. Các nhân vật này là ý tưởng để sản xuất sau, gói 3D hiện có hai công trình.
[LangCore](https://github.com/Misakago/langcore-live2d-studio/blob/main/README.en.md) có bộ dựng WebGL2 riêng. Chọn hướng tích hợp theo định dạng nhân vật.

| Đầu vào | Cách thử |
|---|---|
| PNG tách lớp và `rig.json` do nhóm tự tạo | Mở [trình thử nhập LivLiv](https://livliv-dev.github.io/player/example/import.html). Kiểm tra chớp mắt, tóc, miệng và biểu cảm dưới góc quay đầu. So sánh với Studio. Nếu đạt, chuẩn bị gói phát sẵn, tránh xử lý tệp nguồn mỗi khi vào phòng. |
| `.moc3` và `.model3.json` | Dùng [Cubism SDK for Web](https://docs.live2d.com/en/cubism-sdk-manual/model-web/). Kiểm tra điều kiện [phát hành SDK](https://www.live2d.com/en/sdk/about/) trước khi ra mắt. |
| Chưa có rig hoàn chỉnh | Dùng bộ ảnh tĩnh theo trạng thái để hoàn thành vòng chơi trước. Có thể thay bộ phát hoạt ảnh sau. |

Định nghĩa chung các sự kiện chờ, tới lượt, mua đất, thu thuê, trả tiền, gặp khó khăn và thắng. Mỗi bộ phát tự ánh xạ sang biểu cảm sẵn có. Sự kiện thiếu biểu cảm trở về trạng thái chờ, không được chặn lượt.

Theo [điều khoản của repo](https://github.com/Misakago/langcore-live2d-studio/blob/main/docs/ASSETS_LICENSE.md), mã Studio và engine là AGPL-3.0-only. Tranh và rig đi kèm mặc định CC BY-NC-ND 4.0, từng gói có thể có ngoại lệ. Tự tạo tranh lẫn rig và ghi nhận quyền của từng đầu vào. [LivLiv Player](https://github.com/livliv-dev/player) dùng Apache-2.0 cho mã trình phát, quyền hình ảnh xét riêng. Khả năng nhập định dạng không bảo đảm chuyển đúng mọi chuyển động.

## 5. Quy trình làm nhà 3D

**Cấu kiện dùng chung.** NODE là khối thấp, có quạt tản nhiệt, biển ngang và ống dẫn lộ thiên. HOTEL dùng chung sảnh và bậc cửa, phía trên là ba tầng giật cấp cùng biển dọc. Cả hai có dấu chìa khóa, đế vát góc và đèn viền. Các vạch vàng trên đế là họa tiết cố định. Vạch cấp nhà và huy hiệu chủ đất được vẽ riêng trong game.

| Lựa chọn | Nên dùng cho | Kiểm tra trước khi đưa vào game |
|---|---|---|
| [Blender và Geometry Nodes](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/instances.html) | Tái sử dụng mái, cửa sổ, ban công và tầng lặp. Làm chủ kích thước các cấp nhà. | Chốt hướng mặt tiền, gốc tọa độ, bề rộng lô và cách xuất các instance. |
| [Tripo Smart Mesh P2.0](https://www.tripo3d.ai/tutorials/workflow-game-scene) | Thử đầu tiên khi muốn kiểm soát số mặt và tạo hình từ nhiều góc. | Đếm tam giác sau xuất, kiểm tra cửa, mép mái và mặt sau. |
| [Meshy T2.5 hoặc 7.5](https://docs.meshy.ai/en/api/v2/models) | T2.5 cho lưới tam giác có số mặt mục tiêu. 7.5 cho công trình điểm nhấn cần bản chi tiết và bản nhẹ. | Đối chiếu thời gian sửa lưới, số vật liệu và dung lượng sau nén. |
| [Rodin Gen-2.5](https://hyper3d.ai/changelog/rodin-gen-2-5) | Chia và tinh chỉnh từng phần của công trình đặc biệt như đài chuyển tin. | Kiểm tra bề mặt tiếp giáp giữa các phần, gộp phần tĩnh khi xuất. |
| [Sloyd](https://www.sloyd.ai/templates) | Thử nhanh nhiều nhà theo mẫu tham số để chọn bố cục khu phố. | Kiểm tra điều khoản của mẫu, hình dáng và bảng màu. |

Ngày 19/12/2026, [Top3D Low Poly](https://www.top3d.ai/leaderboard?type=low-poly) đang xếp Tripo P2.0 đầu hạng mục, cũng là vị trí của nó ở [kỳ tháng 11](https://www.top3d.ai/leaderboard/seasons/nov-26). Đây là phiếu đánh giá trực quan, không đo tốc độ trên điện thoại. Nếu đang dùng [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender), dự án có tích hợp Tripo, Meshy, Hyper3D Rodin và Hunyuan3D. Xem phiên bản và phương thức xác thực đang dùng trước khi mua gói. Không mặc định mọi chế độ trên web đều có trong từng bản MCP.

### Bài thử công bằng trước khi mua dịch vụ

1. Dùng cùng bộ ảnh mặt trước, bên và sau của một nhà. Giữ tỷ lệ, phối màu và góc chiếu nhất quán. Chọn hai công cụ, tạo ba lần mỗi công cụ. Mẫu Blender thủ công làm mốc.
2. Đưa tất cả về cùng bề rộng và thử dưới cùng ánh sáng ở kích cỡ hiển thị khoảng 64 px, 128 px và khi phóng to. Đo thời gian sửa lỗi mái, trục, lỗ thủng và vật liệu.
3. Chấm theo thang 100 điểm đề nghị. Khả năng nhận ra loại nhà khi thu nhỏ chiếm 35 điểm, đồng bộ mỹ thuật 25, chi phí vẽ và tải 20, thời gian sửa 15, phí phát sinh 5. So sánh các bản đã sửa xong và có quyền sử dụng phù hợp.

### Hai mô hình trong gói BenDen-Cypherpunk-3D.zip

| GLB | Số tam giác | Dung lượng | Kích thước rộng × sâu × cao |
|---|---:|---:|---|
| NhaPho.glb · NODE | 3.356 | 242.932 byte | 2,400 × 2,051 × 2,493 |
| KhachSan.glb · HOTEL | 5.040 | 374.944 byte | 2,400 × 2,051 × 3,865 |

Cả hai giữ đế rộng 2,40 và sâu 2,04. Họa tiết cạnh trước nhô ra khoảng 0,011. Gốc ở giữa đáy, trục Y hướng lên và mặt tiền nhìn về +Z. Với ô vuông cạnh 1, thử thu đều ba trục theo hệ số 0,34. Tháp cao hơn bản gốc, cần kiểm tra che khuất ở bốn góc xoay.

Mỗi GLB có một mesh gồm ba phần vẽ theo ba vật liệu. Vỏ kim loại dùng màu đỉnh `COLOR_0`. Hai phần còn lại là đèn Signal xanh và Pulse hồng có thuộc tính phát sáng, không cần ảnh texture ngoài. Ảnh Blender dùng ánh sáng studio, quầng sáng và nền phản chiếu. Khi chạy trên điện thoại hãy thử tắt quầng sáng trước, giữ nguyên hai vật liệu phát sáng. Với mức đồ họa cao, chỉ tăng quầng sáng vừa đủ để biển hiệu còn đọc rõ.

Hai mẫu được dựng trực tiếp trong Blender, đã kiểm tra dữ liệu hình học và màu, nhập lại trong Blender 4.3.2 và đọc bằng Godot 4.8. Chưa đo FPS trên trình duyệt hoặc thiết bị thật.

### Lệnh gợi ý cho Blender MCP

> Tạo collection mới tên PhaDong. Giữ nguyên các collection khác. Dựng bến phà Cypherpunk thu nhỏ cạnh sông bằng kim loại tím than, một cầu dẫn gập, biển hình hai mũi tên và ống nổi màu vàng. Mặt tiền theo -Y trong Blender, Z hướng lên, gốc giữa đáy. Đế vát góc rộng 2,40 và sâu 2,04. Dùng lại ba vật liệu từ NhaPho gồm BenDen | Palette, Signal, Pulse. Giữ lối lên phà dễ nhận ra ở cỡ 64 px. Tách đế, cầu dẫn, mái và biển để chỉnh sửa. Hướng tới dưới 3.500 tam giác. Tạo bản sao để gộp lưới khi xuất. Chụp góc trực giao trước và sau. Báo kích thước, số tam giác, số vật liệu và dung lượng. Không ghi đè mẫu gốc.

## 6. Tối ưu và kiểm thử

- **Bàn yên, ngừng vẽ liên tục.** Với [React Three Fiber](https://r3f.docs.pmnd.rs/advanced/scaling-performance), dùng `frameloop="demand"` và gọi `invalidate()` suốt thời gian quân hay camera chuyển động. Dừng hoạt ảnh nhân vật khi tab bị ẩn. Lúc trở lại, đồng bộ trạng thái trước khi phát tiếp.
- **Tái sử dụng mô hình.** Với [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), gom bản sao theo từng cặp hình học và vật liệu. Mười hai NODE và ba HOTEL có tổng 55.392 tam giác. Khi tách ba phần vẽ của mỗi loại thành ba nhóm instance, dự kiến cần sáu lệnh vẽ màu cơ bản cho các công trình. Đo lại khi thêm bóng đổ và hiệu ứng.
- **Ưu tiên tải nhanh.** Tải cảnh bàn cơ bản trước, tải dần công trình và nhân vật. Dùng [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html). Nếu cần giảm dung lượng, thử Meshopt cho hình học, KTX2 cho texture lớn với [glTF Transform](https://gltf-transform.dev/). Đo cả thời gian giải mã trước khi chọn.
- **Mục tiêu thử ban đầu.** Khi chuyển động, hướng tới 60 FPS trên PC và tối thiểu 30 FPS ở điện thoại tầm trung, tương ứng khoảng 16,7 và 33,3 ms mỗi khung. Thử DPR 1–1,5 trên mobile, tắt bóng động và hiệu ứng hậu kỳ trước khi hạ chi tiết nhà. Đo trên Safari iOS và Chrome Android với cả bàn đầy, mở đấu giá và chân dung đang hoạt động.
- **Đo tải thực.** Ghi thời gian từ mở link đến khi bấm được, số byte tải ban đầu, thời gian khung hình p95, số lệnh vẽ, bộ nhớ và số lần mất ngữ cảnh WebGL. Chạy thử ít nhất 30 phút để nhận ra nóng máy và rò rỉ sau nhiều lần vào phòng. Có chế độ chân dung tĩnh và bàn 2D tối giản cho thiết bị yếu.

### Trình tự làm bản chơi thử

| Mốc | Kết quả cần đạt |
|---|---|
| A · Luật | Chạy ván hai người bằng lệnh, kiểm thử mua, bỏ mua, đấu giá không người trả, thu thuê, xây lệch, thiếu nhà, giam, thế chấp và phá sản. |
| B · Mạng | Mở hai máy vào cùng phòng. Gửi lặp một lần mua, đóng tab giữa đấu giá, đổi mạng sau khi tung và khởi động lại máy chủ giữa khoản nợ. Kết quả và số dư phải giống nhau. |
| C · Hình ảnh | Dùng hai GLB mẫu, một nhân vật tự tạo và bàn đủ ô. Chơi được từ đăng nhập tới phá sản dù mô hình nhân vật tải lỗi. |
| D · Tinh chỉnh | Thử phòng bốn người trên thiết bị thật. Ghi tốc độ tải, khung hình, thời gian chờ, mức dễ đọc của giá thuê và tần suất giao dịch. Chỉ sản xuất thêm khu phố sau khi đạt độ rõ ở mức thu nhỏ. |

Tài liệu kỹ thuật cho phần máy chủ gồm [cách đồng bộ trạng thái](https://docs.colyseus.io/state), [nối lại phòng](https://docs.colyseus.io/room/reconnection) và [xác minh danh tính với Supabase](https://supabase.com/docs/reference/javascript/auth-getclaims).

## 7. Kiểm thử riêng cho bản Cypherpunk

- [ ] Sau khi thu nhỏ còn 64 px, người chơi vẫn nhận ra NODE qua mái thấp có quạt và HOTEL qua dáng tháp.
- [ ] Xoay bàn bốn hướng. Khi khách sạn che quân hoặc đè lên tên ô, tạm làm mờ tầng cao và giữ huy hiệu chủ đất.
- [ ] Bật chế độ giảm chuyển động và tắt hiệu ứng bloom. Kiểm tra tiền thuê, nút mua, ô đang chọn và chủ đất vẫn rõ.
- [ ] Chạm hai lần vào nút mua khi mạng chậm. Hai trình duyệt chỉ ghi nhận một lần trừ tiền.
- [ ] Tải lại trang sau khi rút thẻ phí. Số dư, khoản nợ chờ xử lý và chủ lượt phải khớp giữa hai thiết bị.

Nếu dùng [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills), ưu tiên `threejs-gltf-loading` cho GLB, `threejs-materials-lighting` cho ánh sáng và `web-game-playtest` để chạy các bước trên. Giữ quyền quản lý renderer ở Canvas của React Three Fiber. Các gợi ý này không cần cài thêm thư viện vào bản game phát hành.
