# CN-11 · Đăng nhập, link mời và Chơi tiếp: Spec

> Wiki: ../../wiki.md › CN-11 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (thêm Supabase Auth ở web và xác minh token ở máy chủ, đổi cách vào phòng, thêm đường HTTP `GET /games/mine`, giao thức bản 11, `SaveData` bản 2; chạm server, protocol, web, e2e)

## 1. Mục tiêu và phạm vi
Xong chức năng này, người chơi đăng nhập bằng Google hoặc link gửi qua email trước khi vào bàn. Người mở game không có mã phòng thì được một phòng riêng và một link mời để gửi bạn. Mở link mời thì đăng nhập xong quay lại đúng phòng đó. Ghế gắn với tài khoản do máy chủ xác minh: biết link hay biết tên cũng không lấy được ghế của người khác. Người đang có ghế trong ván chưa kết thúc thấy nút **Chơi tiếp** ngay ở màn đầu.
- **Nguồn:** YC-26, YC-27, YC-62 (DY-14); BR-01, Wiki mục Vai trò; Q-10 (trả lời: A, Supabase email hoặc Google)
- **Phụ thuộc:** CN-01 (kết nối web ↔ máy chủ); dùng lại mã ghế, tin `seat`, hàng đợi phòng và bản lưu của CN-10
- **Không làm:**
  - Phòng chờ có danh sách ghế, chủ phòng bấm Bắt đầu, chọn nhân vật: CN-20 (và CN-14). CN-11 giữ cách bắt đầu ván hiện có (mọi ghế tung chọn người đi trước khi có từ 2 người).
  - Giành ghế khi tài khoản đang chơi ở tab khác (chuyển thiết bị), giữ ghế 90 giây rồi tạm dừng, Lưu và tạm dừng: CN-12. CN-11 chỉ từ chối `seat-taken`.
  - Đăng nhập ẩn danh, đăng nhập bằng mật khẩu, đổi tên hiển thị sau khi đã có ghế: không có trong Q-10 đã chọn.
  - Tạo dự án Supabase cho bản chạy trên mạng, tên miền chuyển hướng: CN-21. CN-11 dùng một dự án Supabase phát triển do người dùng tạo (mục 7).
  - Danh sách phòng công khai để người lạ vào: không có trong wiki.

## 2. Luồng chính
```mermaid
flowchart TD
  A[Mở trang] --> B{Đã đăng nhập?}
  B -- chưa --> L[Màn đăng nhập: Google / gửi link email<br/>giữ ?room= trong địa chỉ quay về] --> B
  B -- rồi --> C{Link có ?room=?}
  C -- có --> J[Vào phòng đó bằng token] --> G[Bàn]
  C -- không --> H[Màn đầu: tên hiển thị,<br/>Chơi tiếp nếu có ghế, Tạo phòng mới]
  H -- Chơi tiếp --> J
  H -- Tạo phòng mới --> N[Tạo phòng, địa chỉ đổi thành ?room=mã] --> G
```
1. Kính mở trang chưa đăng nhập: màn đăng nhập có nút "Đăng nhập bằng Google" và ô email kèm nút "Gửi link đăng nhập". Địa chỉ quay về sau đăng nhập giữ nguyên `?room=` nếu có.
2. Đăng nhập xong, không có `?room=`: màn đầu có ô tên hiển thị (lấy sẵn từ tài khoản), nút "Tạo phòng mới", và nút "Chơi tiếp" đặt trên cùng nếu máy chủ báo Kính đang có ghế trong ván chưa kết thúc.
3. Kính bấm "Tạo phòng mới": trang gửi token Supabase khi tạo phòng; máy chủ xác minh, ghi tài khoản của Kính vào ghế mới. Địa chỉ trang đổi thành `/?room=<mã phòng>` và bàn hiện nút "Chép link mời".
4. Mực mở link mời, đăng nhập, quay lại `/?room=<mã>`: trang vào đúng phòng đó bằng token của Mực; máy chủ cấp ghế mới vì ván chưa bắt đầu và còn ghế.
5. Ván đang chơi: Kính đóng tab. Sau đó Kính mở link mời hoặc bấm "Chơi tiếp" ở màn đầu: máy chủ thấy tài khoản của Kính sở hữu một ghế đang mất kết nối, trả lại đúng ghế đó (tin `seat`).
6. Người không có ghế mở link mời của ván đang chơi: bị từ chối `no-seat`, trang báo và đưa nút "Tạo phòng mới".
7. Máy chủ chưa đặt `SUPABASE_URL` (máy phát triển, e2e): trang không hiện màn đăng nhập mà dùng `?name=` làm tài khoản thử `dev:<tên>`; máy chủ log cảnh báo một lần.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-11/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Khoá ký thử, `SUPABASE_URL` = `https://thu.supabase.co` | `verifyToken` nhận token ES256 hợp lệ (`iss` = `https://thu.supabase.co/auth/v1`, `aud` = `authenticated`, `sub` = `u-kinh`, còn hạn) | Trả `{ uid: 'u-kinh' }`. Cùng token nhưng hết hạn, sai `iss`, sai chữ ký, hoặc không có token: ném lỗi `auth-failed` | YC-26 | Unit | Pass (22-12-2026) |
| AC-02 | Chính | Phòng mới, giai đoạn `lobby`, chưa ai vào | Xét lần lượt: tài khoản `u-kinh` vào; `u-muc` vào; `u-kinh` vào lần nữa khi ghế Kính đang kết nối | `decideJoin` trả: ghế mới; ghế mới; ghế cũ của `u-kinh`. Phòng có 4 ghế thì tài khoản thứ năm nhận `room-full` | YC-26, Wiki mục Vai trò | Unit | Pass (22-12-2026) |
| AC-03 | Chính | Ván đang chơi, ghế `s1` của `u-kinh` và `s2` của `u-muc`, ghế `s1` đang mất kết nối | Xét: `u-kinh` vào; `u-tom` vào; `u-muc` vào khi `s2` đang kết nối | `decideJoin` trả: ghế `s1`; `no-seat`; ghế `s2`. Không có trường hợp nào tạo ghế mới | YC-26 | Unit | Pass (22-12-2026) |
| AC-04 | Chính | Máy chủ không có `SUPABASE_URL`, web chạy với hai trang | Trang A mở `/?name=Kinh` rồi bấm "Tạo phòng mới"; trang B mở link trong `data-testid="invite-link"` thêm `&name=Muc` | Địa chỉ trang A có `?room=<mã>`; `invite-link` chứa `/?room=<mã>`; trang B vào đúng phòng đó; cả hai trang thấy 2 dòng `player`, "Kinh (bạn)" ở trang A, "Muc (bạn)" ở trang B | YC-26 | E2E | Pass (22-12-2026) |
| AC-05 | Chính | Như AC-04, hai người đã vào ván đang chơi | Đóng trang A; mở trang mới `/?name=Kinh` (không có `?room=`) | Màn đầu có nút `data-testid="continue"` chữ "Chơi tiếp", đứng trên nút "Tạo phòng mới". Bấm thì vào lại đúng ván: "Kinh (bạn)", 2 dòng `player`, tiền và ô như trước khi đóng | YC-27 | E2E | Pass (22-12-2026) |
| AC-06 | Chính | Dự án Supabase phát triển đã bật Google và email, web và máy chủ đặt đủ biến | Mở `/?room=<mã>` khi chưa đăng nhập; đăng nhập bằng Google (lần hai bằng link email) | Sau đăng nhập trang quay lại `/?room=<mã>` và vào đúng phòng; dòng người chơi hiện tên lấy từ tài khoản | YC-26 | Tay | |
| AC-07 | Ngoại lệ | Máy chủ có `SUPABASE_URL` | Trang vào phòng không có token, hoặc gửi `name` thay token | Bị từ chối `auth-failed` (4401); trang hiện lại màn đăng nhập | YC-26 | Unit | Pass (23-12-2026) |
| AC-08 | Ngoại lệ | Đã đăng nhập | Mở `/?room=khong-co` | Trang hiện "Không tìm thấy phòng" (`data-testid="join-error"`) và nút "Tạo phòng mới"; không tự vào phòng khác | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-09 | Ngoại lệ | Phòng giai đoạn `order` đã có 4 ghế | Tài khoản thứ năm mở link mời | `join-error`: "Phòng đã đủ 4 người" | Wiki mục Vai trò | Không (Demo) | Pass (22-12-2026) |
| AC-10 | Quyền | Ván đang chơi, Tom không có ghế | Tom mở link mời | `join-error`: "Ván đã bắt đầu, bạn không có ghế trong phòng này"; không có ghế nào đổi chủ | YC-26 | Không (Demo) | Pass (22-12-2026) |
| AC-11 | Quyền | Ghế Kính đang kết nối ở trang A | Cùng tài khoản Kính mở link mời ở trang B | `join-error`: "Bạn đang chơi phòng này ở một tab khác"; trang A vẫn điều khiển ghế | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-12 | Quyền | Ván đang chơi; tài khoản Tom đặt tên hiển thị "Kinh" | Tom mở link mời | Bị từ chối `no-seat`: tên trùng không cho lấy ghế | YC-26 | Unit | Pass (23-12-2026) |
| AC-13 | Trạng thái | Ván `g1` đã lưu ở `SaveData` bản 2, ghế `s1` của `u-kinh` | Máy chủ bật lại, `u-kinh` mở link mời | Vào lại đúng `s1` (tin `seat` là `s1`); `u-tom` mở cùng link nhận `no-seat` | YC-26, YC-22 | Không (Demo) | Pass (22-12-2026) |
| AC-14 | Trạng thái | Bảng `games` còn ván lưu bằng `SaveData` bản 1 | Máy chủ bật | Không khôi phục ván đó, log "Bỏ qua ván <mã>: bản lưu 1, cần 2" | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-15 | Trạng thái | Kính không có ghế trong ván chưa kết thúc nào (hoặc ván của Kính đã `ended`) | Mở màn đầu | Không có nút `continue`; chỉ có "Tạo phòng mới" | YC-27 | Không (Demo) | Pass (22-12-2026) |
| AC-16 | Trạng thái | Kính có ghế ở hai ván chưa kết thúc | Mở màn đầu | Một nút `continue`, dẫn tới ván có lệnh gần nhất | [Suy luận] | Không (Demo) | Pass (23-12-2026) |
| AC-17 | Quyền | — | Gọi `GET /games/mine` không có token hoặc token sai | HTTP 401, thân `{ "error": "auth-failed" }`; token đúng thì `{ "games": [{ "gameId", "phase" }] }` chỉ gồm ván của tài khoản đó | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-18 | Quyền | Hai người trong một ván | Đọc state công khai và tin `seat` | Không có mã tài khoản Supabase hay email trong `GameSnapshot`; tài khoản chỉ nằm ở máy chủ và `SaveData` | BR-07 | Không (Demo) | Pass (22-12-2026) |
| AC-19 | Trạng thái | Đã đăng nhập, ở màn đầu (trong phòng là "Về màn đầu", CN-28/AC-13) | Bấm "Đăng xuất" (`data-testid="logout"`) | Trang rời phòng, về màn đăng nhập; tải lại trang không tự vào phòng cũ | [Suy luận] | Không (Demo) | Pass (23-12-2026) |
| AC-20 | Chính | Đã xin link đăng nhập qua email, đang ở `/?room=<mã>` | Bấm nút "Vào chơi" trong thư, ở bất kỳ trình duyệt nào | Trang game tự đăng nhập, vào đúng phòng, không hiện lại màn đăng nhập; link đã dùng hay hết hạn thì báo rõ và cho xin link mới; không gửi được thư thì nói vì sao | YC-26 | Unit | Pass (24-12-2026) |
| AC-21 | Phụ | Chưa đăng nhập, ở màn đăng nhập | Bấm "Quyền riêng tư" | Mở `/quyen-rieng-tu.html`, đọc được khi chưa đăng nhập: game nhận gì, dùng làm gì, ai thấy, cách yêu cầu xoá; có link về game | YC-26 | Tay | Pass (24-12-2026) |
| AC-22 | Chính | Có phòng đang mở và ván đã lưu, kể cả ván đã kết thúc | Tạo phòng mới | Mã phòng có đúng 5 chữ số, số đầu khác 0, không trùng phòng đang mở hay ván đã lưu | YC-62 | Unit | Pass (24-12-2026) |
| AC-23 | Chính | Trang A vừa tạo phòng, phòng chờ hiện mã 5 số | Trang B ở màn đầu nhập mã đó, bấm "Vào phòng" | Trang B vào đúng phòng của A; chưa đủ 5 số thì nút tắt | YC-62 | E2E | Pass (24-12-2026) |
| AC-24 | Ngoại lệ | Không có phòng nào mang mã vừa nhập | Bấm "Vào phòng" | "Không tìm thấy phòng", kèm ô nhập mã để thử lại | YC-62 | E2E | Pass (24-12-2026) |

**Kiểm tay** (chỉ AC có "Kiểm bằng" là `Tay`):
- AC-06: hai người, dự án Supabase phát triển (mục 7.4). Các bước: 1. Kính đăng nhập Google, tạo phòng, chép link mời. 2. Trong cửa sổ ẩn danh, mở link mời, chọn "Gửi link đăng nhập" với email thứ hai, mở link trong thư. 3. Trang quay về đúng `/?room=<mã>` và vào phòng; hai bên thấy 2 người với tên từ tài khoản. Bằng chứng: ảnh chụp hai trang, log máy chủ không có `auth-failed`.

## 4. Quy tắc riêng
- **BR-CN11-01**: Máy chủ chỉ tin mã tài khoản lấy từ token Supabase đã xác minh chữ ký, `iss`, `aud`, hạn. Tên hiển thị không dùng để nhận ghế. (nguồn: YC-26)
- **BR-CN11-02**: Một tài khoản có tối đa một ghế trong một phòng. Ván chưa bắt đầu (`order`): tài khoản mới nhận ghế mới khi còn dưới 4 ghế. Ván đang chơi: chỉ tài khoản đã có ghế được vào, và chỉ khi ghế đó đang mất kết nối. (nguồn: YC-26, Wiki mục Vai trò)
- **BR-CN11-03**: Link mời chỉ mang mã phòng (`/?room=<mã>`), không mang quyền: vào được hay không do BR-CN11-02 quyết. (nguồn: YC-26)
- **BR-CN11-04**: Mở trang không có `?room=` thì không tự ghép vào phòng của người khác; người chơi tạo phòng mới hoặc bấm Chơi tiếp. (nguồn: người dùng chọn khi lập spec, mục 7)
- **BR-CN11-05**: Thay BR-CN10-06: ván khôi phục nhận ghế theo tài khoản, không theo tên. (nguồn: BR-CN10-06 ghi "tạm tới CN-11")
- **BR-CN11-06**: Máy chủ không có `SUPABASE_URL` thì chạy chế độ thử: tài khoản là `dev:<name>` lấy từ `?name=`. Máy chủ có `SUPABASE_URL` thì từ chối mọi lần vào không có token hợp lệ, kể cả có `name`. (nguồn: người dùng chọn khi lập spec, mục 7)
- **BR-CN11-07**: Mã phòng là 5 chữ số (10000 đến 99999) do máy chủ tạo ngẫu nhiên, cũng là mã trong link mời. Mã không mang quyền, như BR-CN11-03: ai nhập đúng mã khi phòng còn chờ và còn ghế thì vào được. Ván tạo trước DY-14 giữ mã cũ, vào bằng link hay Chơi tiếp. (nguồn: YC-62)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Màn đăng nhập (`data-testid="login"`) | Chưa đăng nhập, máy chủ có Supabase | Tên game, nút "Đăng nhập bằng Google", ô email, nút "Gửi link đăng nhập", dòng "Đã gửi link tới <email>" sau khi gửi | Đăng nhập | AC-06, AC-07 |
| Màn đầu (`data-testid="home"`) | Đã đăng nhập, địa chỉ không có `?room=` | Nút "Chơi tiếp" (`continue`) trên cùng nếu có ván; ô tên hiển thị (`display-name`); nút "Tạo phòng mới" (`create-room`); "Đăng xuất" (`logout`) | Chơi tiếp, Tạo phòng | AC-04, AC-05, AC-15, AC-16, AC-19 |
| Báo lỗi vào phòng (`join-error`) | Bị từ chối | Một dòng chữ theo mã lỗi (mục 7.2), nút "Tạo phòng mới" | Tạo phòng mới | AC-08 → AC-12 |
| Bảng bên cạnh bàn | Người trong phòng | Thêm dòng "Link mời" (`invite-link`) kèm nút "Chép link mời" (`copy-invite`), "Về màn đầu" (`go-home`, CN-28) | Chép link | AC-04 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-10 | Đăng nhập bằng gì | A: Supabase Auth, Google hoặc email (người dùng chọn 22-12-2026) |
| Email | Email đăng nhập bằng mật khẩu hay link | Link đăng nhập gửi qua email (`signInWithOtp`), không quản lý mật khẩu (quyết định của Claude) |
| Tên hiển thị | Tên lấy ở đâu | Mặc định `full_name` của Google, không có thì phần trước `@` của email, cắt 24 ký tự; sửa được ở màn đầu, nhớ trong `localStorage`; chỉ dùng khi nhận ghế mới (quyết định của Claude) |
| AC-05 | Tài khoản vào lại khi ghế đang giữ 90 giây | Ghế đang mất kết nối (kể cả còn trong 90 giây giữ) thì trả cho lần vào mới của đúng tài khoản; huỷ lượt giữ của kết nối cũ. Ghế đang kết nối thì `seat-taken` (giành ghế là CN-12) (quyết định của Claude) |
| AC-16 | Có ghế ở nhiều ván | Chỉ một nút Chơi tiếp, tới ván có lệnh gần nhất (quyết định của Claude) |
| Xác minh token | `supabase-js` `auth.getClaims()` (theo `ChuanBi-CongNghe.md`) hay `jose` | `jose` `jwtVerify` với JWKS của dự án: cùng cách getClaims làm, nhưng test được bằng khoá ký thử, máy chủ không cần `supabase-js` (quyết định của Claude) |
| AC-17 | Trang biết mình có ván nào | Đường HTTP `GET /games/mine` trên máy chủ Colyseus, đọc từ các phòng đang chạy (ván khôi phục đã dựng lại khi bật máy) (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Người dùng chốt khi lập spec (22-12-2026):
- **Đăng nhập: Supabase Auth bằng Google hoặc email** (Q-10 phương án A). Không chọn đăng nhập ẩn danh (đề xuất C): người dùng muốn có tài khoản thật ngay từ đầu, chấp nhận thêm một bước trước khi chơi. Không chọn chỉ đặt tên (B): không xác minh được, đổi máy là mất ghế.
- **Supabase phát triển là một dự án trên supabase.com**, không chạy Supabase CLI cục bộ: nhẹ máy, dùng lại khi đưa lên mạng (CN-21). Người dùng tạo dự án, bật Google (cần OAuth client của Google Cloud) và Email, thêm `http://localhost:5173` vào Redirect URLs.
- **Mở game không có mã phòng thì tạo phòng mới và hiện link mời**, không ghép vào phòng đang mở như trước: hai nhóm bạn không lẫn vào nhau.
- **Chưa đặt Supabase thì đăng nhập thử theo tên** (`dev:<name>`), giống CN-10 chạy không có PostgreSQL: e2e và `pnpm dev` không cần mạng. Bản chạy trên mạng bắt buộc có `SUPABASE_URL`.

### 7.1 Gói, tầng, chiều phụ thuộc
- `packages/protocol`: kiểu tuỳ chọn vào phòng, mã lỗi vào phòng, kiểu trả về của `/games/mine`.
- `apps/server/src/auth.ts` (mới): `verifyToken(token, env)` bằng `jose`; chế độ thử khi thiếu `SUPABASE_URL`.
- `apps/server/src/seats.ts` (mới): hàm thuần `decideJoin(...)` (AC-02, AC-03), không phụ thuộc Colyseus.
- `apps/server/src/GameRoom.ts`: `onAuth` gọi `verifyToken` rồi `decideJoin`; giữ `accounts: Map<seat, uid>` chỉ ở máy chủ; `onJoin` dùng ghế `onAuth` trả về.
- `apps/server/src/index.ts`: đường `GET /games/mine`.
- `apps/server/src/save.ts`: `SaveData.accounts`, `SAVE_VERSION = 2`.
- `apps/web/src/net/auth.ts` (mới): client Supabase, phiên đăng nhập, chế độ thử.
- `apps/web/src/net/useGame.ts`: `create` / `joinById` thay `joinOrCreate`; gửi token; trả mã lỗi vào phòng.
- `apps/web/src/App.tsx` (hoặc `Home.tsx` mới): màn đăng nhập, màn đầu, dòng link mời.
- Chiều phụ thuộc giữ như cũ: web và server phụ thuộc protocol; `seats.ts` thuần, test được không cần phòng.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| Tạo phòng `create(ROOM_NAME, options)` | `JoinOptions { name }` + `client.auth.token` (token Supabase; chế độ thử không có) | Ghế mới, tin `seat`; lỗi `auth-failed` (4401) | AC-01, AC-04, AC-07 |
| Vào phòng `joinById(mã, options)` | như trên | Ghế mới hoặc ghế cũ, tin `seat`; lỗi `auth-failed` (4401), `no-seat` (4404), `seat-taken` (4409), `room-full` (4410), không có phòng (lỗi của Colyseus, trang hiện `not-found`) | AC-02, AC-03, AC-08 → AC-13 |
| `GET /games/mine` | Header `Authorization: Bearer <token>` (chế độ thử: `?name=`) | `200 { games: { gameId, phase }[] }`, xếp ván có lệnh gần nhất trước; `401 { error: 'auth-failed' }` | AC-05, AC-15 → AC-17 |
| Lệnh trong ván | không đổi | không đổi | — |

`PROTOCOL_VERSION = 11`. Thêm `JoinOptions`, `JoinError = 'auth-failed' | 'no-seat' | 'seat-taken' | 'room-full' | 'not-found'`, `MyGamesResponse`. Chữ hiển thị theo mã lỗi:

| Mã | Chữ |
| --- | --- |
| `auth-failed` | (về màn đăng nhập, không hiện dòng lỗi) |
| `not-found` | Không tìm thấy phòng |
| `room-full` | Phòng đã đủ 4 người |
| `no-seat` | Ván đã bắt đầu, bạn không có ghế trong phòng này |
| `seat-taken` | Bạn đang chơi phòng này ở một tab khác |

### 7.3 Luật (`packages/rules`)
Không đổi. `decideJoin` là luật vào phòng của máy chủ, đặt ở `apps/server/src/seats.ts`:
`decideJoin({ phase, accounts: Map<seat, uid>, connected: Set<seat>, seatCount, uid }) → { kind: 'new' } | { kind: 'seat', seat } | { kind: 'reject', reason: 'no-seat' | 'seat-taken' | 'room-full' }`.

### 7.4 State và lưu trữ
- State công khai không đổi: không thêm mã tài khoản hay email (AC-18).
- Phòng giữ `accounts: Map<seat, uid>` chỉ ở máy chủ. `SaveData` thêm `accounts: Record<seat, uid>`, `SAVE_VERSION = 2`; bản 1 bị bỏ qua khi bật máy (AC-14, cách đọc của CN-10 AC-04).
- Biến môi trường:

| Biến | Nơi | Ghi chú |
| --- | --- | --- |
| `SUPABASE_URL` | `apps/server` | Trống: chế độ thử. Có: xác minh token với `<url>/auth/v1/.well-known/jwks.json`, `iss` = `<url>/auth/v1`, `aud` = `authenticated` |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | `apps/web` | Trống: không hiện màn đăng nhập, dùng `?name=`. Khoá publishable được phép lộ ở trình duyệt |

- Không thêm bảng PostgreSQL: Supabase giữ tài khoản; ván lưu như CN-10.

### 7.5 Quyền và chống trùng
- `onAuth` chạy trước khi giữ chỗ: xác minh token → `uid`, rồi `decideJoin` theo BR-CN11-02, trả `{ uid, seat }`. Chạy trong hàng đợi của phòng để hai lần vào cùng lúc không lấy cùng một ghế.
- Phòng không còn `lock()` khi vào ván (khoá thì `joinById` bị từ chối trước khi tới `onAuth`): `decideJoin` thay việc khoá.
- Nối lại bằng token Colyseus (`reconnect`) không gọi `onAuth`: token nối lại chỉ trang đã vào mới có.
- Lệnh trong ván kiểm như cũ theo `seatOf(client)`.

### 7.6 Giao diện và 3D
- Màn đăng nhập, màn đầu, dòng lỗi: HTML, không Canvas. Màn đầu không nạp bàn 3D.
- `data-testid` mới: `login`, `home`, `continue`, `create-room`, `display-name`, `join-error`, `invite-link`, `copy-invite`, `logout`.
- `?room=` giữ qua đăng nhập bằng `redirectTo` / `emailRedirectTo` là địa chỉ hiện tại.
- e2e: `openTwoPlayers` đổi thành trang A tạo phòng, trang B mở `invite-link` thêm `&name=Muc`.

### 7.7 Thư viện mới
| Gói | Phiên bản | Nơi | Vì sao |
| --- | --- | --- | --- |
| `@supabase/auth-js` | 2.121.0 | `apps/web` | Đăng nhập Google, link email, giữ và làm mới phiên |
| `jose` | 6.3.1 | `apps/server` | Xác minh JWT bằng JWKS; test bằng khoá ký thử |

### 7.8 Chỗ dễ sai
- Trả ghế đang trong 90 giây giữ cho kết nối mới: huỷ lượt giữ cũ (`allowReconnection` trả về deferred, gọi `reject()`), và `onLeave` của kết nối cũ chạy sau đó không được đánh dấu mất kết nối hay xoá ghế đã có chủ mới (so mã phiên trong `seats`).
- Đang chọn người đi trước, người rời phòng bị xoá ghế (CN-02): phải xoá cả dòng trong `accounts`.
- Token Supabase hết hạn sau 1 giờ: chỉ kiểm lúc vào phòng; web lấy token mới từ phiên trước mỗi lần vào.
- Trang chuyển hướng từ Google về với `#access_token` hay `?code=`: đợi `auth-js` xử lý xong mới đọc `?room=` và vào phòng.
- Phòng ván kết thúc tự huỷ khi mọi người rời; `GET /games/mine` không trả ván `ended`.
- Ván khôi phục bản 1 (lưu theo tên) không dùng được: báo trong tóm tắt nhánh để người dùng biết ván đang lưu sẽ mất.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: mã ghế và tin `seat` (`apps/server/src/GameRoom.ts:204`, `:1122-1156`), `onAuth` của ván khôi phục (`GameRoom.ts:195-202`), hàng đợi `enqueue` (`GameRoom.ts:208`), dựng ván khôi phục khi bật máy (`apps/server/src/index.ts:21-25`), cách vào phòng ở web (`apps/web/src/net/useGame.ts:43-70`), `myName()` (`apps/web/src/App.tsx:42`).

```
Phạm vi ảnh hưởng
- Điểm sửa: apps/server/src/GameRoom.ts (onAuth :195, onJoin :1122, onLeave :1177, onCreate :180, lock :432), apps/server/src/save.ts (SaveData, SAVE_VERSION), apps/server/src/index.ts, packages/protocol/src/index.ts, apps/web/src/net/useGame.ts (connect :43), apps/web/src/App.tsx (myName :42), apps/web/e2e/helpers.ts (openTwoPlayers)
- Vùng ảnh hưởng: 9 file, 5 module (server room, server lưu ván, protocol, web net/App, e2e)
- CN bị ảnh hưởng: CN-01, CN-02 (vào phòng, rời phòng khi chọn thứ tự), CN-10 (khôi phục, BR-CN10-06); mọi e2e qua openTwoPlayers (CN-02 → CN-04)
- Vùng dùng chung: PROTOCOL_VERSION và kiểu trong packages/protocol; SaveData (SAVE_VERSION); data-testid
- Contract: đổi: tuỳ chọn và mã lỗi vào phòng, đường HTTP /games/mine, PROTOCOL_VERSION 11, SaveData bản 2; state công khai không đổi
- Test sẽ chạy: apps/server/src/save.test.ts, store.test.ts, auth.test.ts (mới), seats.test.ts (mới); apps/web/e2e (auction, rent, two-players)
- Đo bằng: graphify cộng Grep
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| `onAuth` cho mọi phòng, bỏ `lock()` | `GameRoom.ts:195`, `:432`, `:1122` | Cao | `decideJoin` thuần có test AC-02, AC-03; e2e cũ chạy lại |
| Trả ghế đang giữ cho kết nối mới | `GameRoom.ts:1158-1195` | Cao | Mục 7.8; e2e AC-05 |
| `SaveData` bản 2 | `save.ts`, `store.test.ts:15`, `GameRoom.ts:235`, `:254` | Vừa | Tăng `SAVE_VERSION`; test AC-01 của CN-10 sửa theo |
| Vào phòng bằng `create` / `joinById` | `useGame.ts:43-70`, `e2e/helpers.ts:12`, `two-players.spec.ts:38` | Vừa | Sửa `openTwoPlayers` trong cùng task; chạy cả bộ e2e |
| Màn đăng nhập, màn đầu | `App.tsx:42`, `:663` | Vừa | Chế độ thử giữ `?name=` để e2e không cần Supabase |
| Phụ thuộc dịch vụ ngoài (Supabase) | web, server | Vừa | Chế độ thử; AC-06 kiểm tay với dự án phát triển |

## 9. Lịch sử thay đổi
- 24-12-2026 (DY-14): thêm AC-22 … AC-24, BR-CN11-07. Đổi chính mã phòng của Colyseus thành 5 số, không thêm bảng tra mã; giao thức và bản lưu giữ nguyên.
- 24-12-2026: thêm AC-21. Google chỉ hiện tên và logo game ở trang đăng nhập khi thương hiệu đã xác minh, việc này cần trang quyền riêng tư và phần giới thiệu ở trang chủ.
- 24-12-2026: thêm AC-20. Chủ dự án bấm nhầm link "Opt out" trong thư mặc định của Supabase: thay bằng mẫu thư riêng `supabase/templates/dang-nhap.html`, link mở thẳng trang game với `#token_hash`. Đã thử với máy chủ đăng nhập giả; chưa thử với thư thật (chờ dán mẫu vào Supabase).
- 23-12-2026 (DY-10): thư viện đăng nhập ở `apps/web` đổi từ `supabase-js` sang `auth-js` cho nhẹ màn đầu; khoá lưu phiên giữ nguyên. Đã so hai bản với máy chủ giả: còn phiên cũ, quay về từ link, sang Google, gửi email đều như nhau.
- 22-12-2026: Tạo spec. Người dùng chốt 4 quyết định ở mục 7 (Q-10 phương án A: Supabase Google hoặc email; Supabase dự án trên mạng; không có mã phòng thì tạo phòng mới; thiếu Supabase thì đăng nhập thử theo tên).
- 22-12-2026: Pass AC-01 → 05, 08 → 11, 13 → 15, 17, 18 ở chế độ thử (test Unit, e2e, chạy thử hai client và hai trang Edge với PostgreSQL: tắt bật máy chủ, phòng đủ 4 người, mã phòng sai, Chơi tiếp, `/games/mine`). Chưa kiểm: AC-06 (cần dự án Supabase; người dùng chọn đóng CN ở chế độ thử, kiểm khi có dự án, muộn nhất ở CN-21), AC-07 (từ chối vào phòng khi máy chủ có `SUPABASE_URL`; phần xác minh có AC-01, `/games/mine` đã trả 401), AC-12 (cần hai tài khoản Supabase), AC-16, AC-19 (chế độ thử không có màn đăng nhập). Phòng đủ 4 người: Colyseus tự khoá phòng và trả "is locked" trước `onAuth`; trang hiểu lỗi này là `room-full`.
- 22-12-2026: CN-20 thêm phòng chờ: AC-02 sửa Given, phòng nhận người mới là phòng ở `lobby` (trước là `order`).
- 22-12-2026: CN-12 cho chuyển thiết bị: AC-02, AC-03 sửa Then, ghế đang kết nối cũng trả về cho đúng tài khoản; bỏ `seat-taken`.
- 23-12-2026: Kiểm nốt case còn trống. AC-07, AC-12 bằng Unit (`apps/server/src/GameRoom.test.ts`). AC-16, AC-19 trên trang thật với máy chủ thật.
- 25-12-2026 · DY-28: sửa AC-19 (trong phòng thay Đăng xuất bằng Về màn đầu).
