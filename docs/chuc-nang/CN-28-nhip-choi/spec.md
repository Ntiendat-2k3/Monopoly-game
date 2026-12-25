# CN-28 · Nhịp chơi: đồng hồ, báo lượt, trêu nhau, mẹo ván đầu: Spec

> Wiki: ../../wiki.md › CN-28 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (thêm lệnh, tin phát, trường state)

## 1. Mục tiêu và phạm vi
Ván không bị treo vì một người bỏ đi, ai cũng biết khi nào tới lượt mình, và người chưa chơi bao giờ vẫn biết bấm gì.
- **Nguồn:** YC-103 → YC-112; BR-01, BR-02, BR-05
- **Phụ thuộc:** CN-02, CN-08, CN-09, CN-11, CN-12, CN-13, CN-19, CN-25
- **Không làm:** gõ chữ tự do; đá người ngủ quên khỏi ván; màn kết thúc và màu chủ ô (chờ duyệt bản vẽ).

## 2. Luồng chính
1. Tới lượt Kính: máy Kính kêu, rung, hiện "Tới lượt bạn!".
2. Kính không bấm gì. Còn 20 giây thì cả bàn thấy đồng hồ.
3. Hết giờ, máy chủ làm thay việc an toàn nhất, đánh nốt lượt rồi chuyển sang Mực.
4. Lượt sau Kính chỉ còn 15 giây, tới khi Kính bấm gì đó.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-28/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Một việc mới trong lượt | Tính giờ | 45 giây; người vừa để hết giờ 15 giây; lượt đang được đánh giùm thì theo nhịp bot; vừa tung thì cộng phần xóc và đi còn lại | YC-103 | Unit | Pass (25-12-2026) |
| AC-02 | Chính | Kính ở bước mua | Để hết 45 giây | Tự bỏ qua, tự kết thúc lượt; Kính bị ghi là ngủ quên, lượt sau còn 15 giây | YC-103 | Unit | Pass (25-12-2026) |
| AC-03 | Trạng thái | Kính đang bị ghi ngủ quên | Kính gửi một lệnh | Hết ngủ quên, đồng hồ đủ giờ trở lại | YC-103 | Unit | Pass (25-12-2026) |
| AC-04 | Chính | Kính đang nợ, có đất và nhà | Để hết giờ | Tự bán vừa đủ rồi trả | YC-103 | Unit | Pass (25-12-2026) |
| AC-05 | Trạng thái | Đang chờ trả lời giao dịch; Kính rớt mạng; ván tạm dừng | Thời gian trôi | Đồng hồ đứng; giao dịch xong thì chạy tiếp, còn ít nhất 15 giây | YC-103 | Unit | Pass (25-12-2026) |
| AC-06 | Chính | Đang chọn người đi trước, Mực chưa tung | Hết giờ | Mực được tung giùm, ván đi tiếp | YC-103 | Unit | Pass (25-12-2026) |
| AC-07 | Chính | Hai trình duyệt, lượt của Kính | Kính kết thúc lượt | Máy Mực hiện "Tới lượt bạn!" rồi tự tan, tên tab thành "● Tới lượt bạn \| Cháy Túi"; hết lượt thì tên tab về như cũ | YC-104 | E2E | Pass (25-12-2026) |
| AC-08 | Chính | Lượt của Kính còn nhiều hơn 20 giây | Còn 12 giây, Kính đang ngủ quên | Trước đó không có đồng hồ. Kính thấy "Bạn còn … giây", Mực thấy "Kính còn … giây"; máy Kính có dòng nhắc, thẻ Kính ở máy Mực ghi "ngủ quên" | YC-103 | E2E | Pass (25-12-2026) |
| AC-09 | Chính | Người khác tung | Nhìn bàn | Lần xóc ngắn hơn 1,6 giây so với lần mình tung; tiếng khớp theo | YC-105 | E2E | Pass (25-12-2026) |
| AC-10 | Chính | Bước kết thúc lượt, "Tự kết thúc lượt" đang bật | Không bấm gì | 5 giây sau lượt tự kết thúc; đang mở một bảng thì chờ tới khi đóng | YC-105 | E2E | Pass (25-12-2026) |
| AC-11 | Chính | Kính đề nghị đổi với Mực | Mực từ chối; lần sau Mực đồng ý; rồi Mực bỏ cuộc | Cả hai máy hiện thẻ báo đúng chuyện vừa xảy ra | YC-106 | E2E | Pass (25-12-2026) |
| AC-12 | Chính | Đang trong ván | Mở Tuỳ chọn, bấm Luật chơi | Mở màn Luật chơi, đóng lại thì về ván | YC-107 | E2E | Pass (25-12-2026) |
| AC-13 | Chính | Đang trong ván | Bấm "Về màn đầu", rồi "Chơi tiếp" | Về màn đầu, người khác thấy "mất kết nối"; vào lại đúng ván | YC-108 | E2E | Pass (25-12-2026) |
| AC-14 | Chính | Đang chọn người đi trước, 390 × 844 | Nhìn thẻ đối thủ | Tên hiện đủ, kèm "chưa tung" hoặc tổng đã tung | YC-111 | E2E | Pass (25-12-2026) |
| AC-15 | Chính | Điện thoại xoay ngang 844 × 390 | Mở ván, Đất của tôi, Trêu cả bàn, Tuỳ chọn, thẻ mua | Nút nào cũng rộng và cao từ 44 px | YC-112 | E2E | Pass (25-12-2026) |
| AC-16 | Chính | Hai trình duyệt trong ván | Mực bấm một câu trêu; bấm dồn câu thứ hai; gửi số câu lạ | Cả hai máy thấy câu đó cạnh Mực, 4 giây thì tan; câu dồn và câu lạ bị bỏ; `stateVersion` không đổi, không ghi kho | YC-109 | Unit, E2E | Pass (25-12-2026) |
| AC-17 | Chính | Máy chưa chơi bao giờ | Tới lượt, bấm "Đã hiểu"; rồi tới ô chưa có chủ | Có mẹo về nút xóc, bấm thì mất; có mẹo về mua đất; qua việc khác thì mẹo cũ không hiện lại | YC-110 | E2E | Pass (25-12-2026) |
| AC-18 | Trạng thái | Máy để yên lặng hoặc trình duyệt không cho rung | Tới lượt mình | Vẫn có chữ và tên tab, không báo lỗi | YC-104 | Không (Demo) |  |

## 4. Quy tắc riêng
- **BR-CN28-01**: Mỗi việc 45 giây; người để hết giờ còn 15 giây cho các lượt sau tới khi gửi một lệnh hay một câu trêu. Đồng hồ chỉ hiện khi còn 20 giây. (nguồn: YC-103; 15 và 20 giây là quyết định của Claude)
- **BR-CN28-02**: Hết giờ thì làm như bot (CN-13): không mua, không xây, không giao dịch; nợ thì bán vừa đủ. (nguồn: YC-103)
- **BR-CN28-03**: Đồng hồ đứng khi chờ trả lời giao dịch, khi tạm dừng, khi người tới lượt rớt mạng (CN-12 lo) hoặc có bot. (quyết định của Claude)
- **BR-CN28-04**: Lượt của mình vẫn xóc 3 giây (YC-58); chỉ lần của người khác ngắn lại. (nguồn: YC-105)
- **BR-CN28-05**: Câu trêu chỉ lấy trong danh sách có sẵn, mỗi người cách nhau 1,5 giây, không lưu. (quyết định của Claude)
- **BR-CN28-06**: Mẹo chỉ nói cách bấm, không mách trước hậu quả bất ngờ như mất tiền khi cãi cai ngục. (nguồn: YC-88)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Đồng hồ cạnh số vòng | Cả bàn | "Bạn còn 12 giây", đỏ khi còn 10 | Không | AC-08 |
| Chữ báo lượt | Người tới lượt | "Tới lượt bạn!" | Không | AC-07 |
| Nút và bảng Trêu cả bàn | Người còn chơi | 8 câu, kèm nét mặt nhân vật của mình | Bấm một câu | AC-16 |
| Mẹo ván đầu | Máy chưa xem mẹo đó | Một câu và "Đã hiểu" | Đã hiểu | AC-17 |
| Tuỳ chọn | Người chơi | Thêm Luật chơi, Tự kết thúc lượt, Về màn đầu; bỏ Đăng xuất | | AC-10, 12, 13 |

`data-testid` mới: `turn-clock`, `your-turn`, `slept`, `auto-end`, `go-home`, `tab-say`, `panel-say`, `say-0…7`, `said`, `tip`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-103 | Hết giờ một việc thì các việc sau của lượt đó ra sao | Đánh nốt lượt theo nhịp bot, để bàn không phải chờ thêm nhiều lần 45 giây (quyết định của Claude) |
| YC-108 | Về màn đầu có mất ghế không | Không, như rớt mạng; "Bỏ cuộc" mới là rời hẳn (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở.
### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules/src/clock.ts` (mới); `GameRoom.ts` mục "Đồng hồ lượt"; web: `turnClock.ts`, `says.ts`, `Tip.tsx` (mới).
### 7.2 Lệnh và sự kiện (`packages/protocol`)
| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `say` | `{ line: 0–7 }` | Không trả `commandResult` | AC-16 |
| Tin `said` | `{ seat, line }` cho cả phòng | | AC-16 |

`PROTOCOL_VERSION` 21.
### 7.3 Luật (`packages/rules`)
`thinkingMs({ idle, overdue, rolledAgo, showMs, pace })`.
### 7.4 State và lưu trữ
Thêm `turnDeadline` (0 là không tính giờ), `turnMs`, `players[].idle`. Bản lưu giữ `idle`, thiếu thì là `false`; đồng hồ không lưu, dựng lại ván thì tính từ đầu.
### 7.5 Quyền và chống trùng
Đồng hồ chỉ ở máy chủ, chạy qua cùng hàng đợi với lệnh nên lệnh tới sát giờ không bị làm hai lần.
### 7.6 Giao diện và 3D
"Tự kết thúc lượt" do trình duyệt gửi `endTurn` thay người bấm. Điện thoại xoay ngang phóng cả khung theo mức 0,78.
### 7.7 Thư viện mới
Không có.
### 7.8 Chỗ dễ sai
- Đồng hồ máy người chơi có thể lệch máy chủ: trang chỉ dùng để hiện số, máy chủ mới quyết định.
- E2E đặt giờ mười phút (`apps/server/src/e2e.ts`) và tắt tự kết thúc lượt, mẹo (`playwright.config.ts`).

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules (clock.ts mới), packages/protocol/src/index.ts, apps/server/src/{GameRoom,state,save,lobby,e2e}.ts, apps/web/src/{Game,Hud,Home,Lobby,LogPanel,settings,sound}, board/{motion,Dice}, net/useGame.ts
- Vùng ảnh hưởng: rules, protocol, server, web
- CN bị ảnh hưởng: CN-02, CN-09, CN-10, CN-11, CN-12, CN-13, CN-19, CN-20, CN-25
- Vùng dùng chung: giao thức, state, GameRoom, index.css, data-testid
- Contract: thêm lệnh say, tin said, ba trường state; PROTOCOL_VERSION 21
- Test sẽ chạy: toàn bộ Vitest và Playwright
- Đo bằng: Grep
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Máy chủ tự đánh khi hết giờ | `apps/server/src/GameRoom.ts` | Vừa | AC-02 → AC-06; dùng lại đường đi của bot |

## 9. Lịch sử thay đổi
- 25-12-2026 · DY-28: Tạo spec. AC-15 đo ở 844 × 390; chưa thử trên điện thoại thật.
