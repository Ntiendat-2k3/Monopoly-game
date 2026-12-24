# CN-24 · Thuê gấp đôi từ vòng 30: Spec

> Wiki: ../../wiki.md › CN-24 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi state công khai và bản lưu)

## 1. Mục tiêu và phạm vi
Xong chức năng này, người chơi luôn thấy ván đang ở vòng mấy, và từ vòng 30 mọi khoản thuê (lô và phà) gấp đôi, để ván đông người không kéo quá dài. Năm vòng trước đó có đếm ngược.
- **Nguồn:** YC-52 (DY-08); số liệu ở `docs/can-bang-kinh-te.md` mục 6
- **Phụ thuộc:** CN-04, CN-05 (thuê), CN-10 (bản lưu), CN-15 (thông tin ô), CN-17 (cách đếm vòng), CN-22 (mô phỏng)
- **Không làm:**
  - Đổi lương, phí hay giá mua theo vòng.
  - Cho chủ phòng chỉnh mốc vòng hay tắt luật này.

## 3. Case nghiệm thu
| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Mực có ô 39 (1 nhà), bến xe 05, công ty 12 | Tính thuê ở vòng 29, 30, 35, 40; ô 12 với 7 điểm | Ô 39: 200, 400, 600, 1.000; ô 05: 25, 50, 75, 125; ô 12: 28, 56, 84, 140 | YC-98 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Thứ tự A, B, C | Quyền đi chuyển B → C; C → A; C bị loại nên sang A; A bị loại nên sang B | Sang vòng mới ở trường hợp 2 và 3; trường hợp 1 và 4 thì không | YC-98, BR-CN17-01 | Unit | Pass (23-12-2026) |
| AC-03 | Chính | Vòng 30; Mực có ô 14 cấp 2; Kính 400 CR | Kính xem ô 14 | Thuê hiện tại 360, thêm một cấp thì 750; trả thuê xong còn 40 CR | YC-98, YC-30 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Bản lưu 9 có vòng 31 | Khôi phục | Vẫn vòng 31, thuê ×2 | YC-98, YC-23 | Unit | Pass (24-12-2026) |
| AC-05 | Chính | Mô phỏng, hạt `3`, bốn người (ván dài hơn 40 vòng) | Chạy theo luật; chạy với thuê ×2 từ vòng 30, ×3 từ 35, ×5 từ 40 | Hai ván giống hệt | YC-49, YC-98 | Unit | Pass (24-12-2026) |
| AC-06 | Chính | Hai trình duyệt vừa vào ván | Nhìn góc trên bàn | Cả hai thấy "Vòng 1" | YC-98, YC-85 | E2E | Pass (24-12-2026) |
| AC-07 | Trạng thái | Ván ở vòng 29, người đi sau đang tới lượt | Kết thúc lượt; rồi một người đứng vào lô của người kia | Cả hai trang chuyển sang "Vòng 30 · thuê ×2"; khoản thuê, nhật ký và CR hai bên theo mức mới; vòng 35 và 40 tương tự với ×3, ×5 | YC-98, BR-08 | Không (Demo) | |
| AC-08 | Trạng thái | Ván ở vòng 25 tới 29; 30 tới 34; 35 tới 39 | Nhìn góc trên bàn | Ghi thêm số vòng còn lại, ví dụ vòng 27: "Vòng 27 · 3 vòng nữa thuê ×2" | YC-98 | Không (Demo) | |
| AC-09 | Trạng thái | Ván kết thúc ở vòng 31 | Chơi ván mới | Về phòng chờ, số vòng về 0; vào ván thì vòng 1 | YC-98, YC-39 | Unit | Pass (23-12-2026) |

## 4. Quy tắc riêng
- **BR-CN24-01**: Từ vòng 30 trở đi, thuê lô và thuê phà nhân 2, sau mọi cách tính khác (đủ khu, cấp nhà, số phà). (nguồn: YC-52)
- **BR-CN24-02**: Cách đếm vòng theo BR-CN17-01; vòng đầu là 1, chưa vào ván là 0. (nguồn: YC-52)
- **BR-CN24-03**: Khoản thuê tính theo vòng lúc đứng vào ô. Đang nợ từ vòng 29 mà sang vòng 30 thì số nợ không đổi. (quyết định của Claude)
- **BR-CN24-04**: Ván đang dở khi lên bản mới cũng theo luật này, đếm tiếp từ số vòng máy chủ đã ghi. (quyết định của Claude)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN24-L1**: Hệ số ×2 từ vòng 30, ×3 từ vòng 35, ×5 từ vòng 40, nhân sau mọi cách tính khác, làm tròn lên một lần; thay BR-CN24-01. (nguồn: YC-98)
- **BR-CN24-L2**: Ngoài 5 vòng báo trước và lúc đang tăng, góc trên chỉ ghi "Vòng N" như bản mẫu; thay bảng chữ ở mục 5. (nguồn: YC-85)
- **BR-CN24-L3**: BR-CN24-04 chỉ áp cho bản lưu 9 trở đi.

## 5. Màn hình
Dưới dòng "Đang chơi" (`round`):

| Vòng | Chữ |
| --- | --- |
| 1 tới 24 | Vòng 12 · từ vòng 30 tiền thuê gấp đôi |
| 25 tới 29 | Vòng 27 · còn 3 vòng nữa tiền thuê gấp đôi (màu cảnh báo) |
| Từ 30 | Vòng 31 · tiền thuê đang gấp đôi (màu cảnh báo) |

Bảng thông tin ô ghi thẳng số thuê của vòng hiện tại. Dòng thu thuê có ghi chú "từ vòng 30, gấp đôi".

## 7. Thiết kế kỹ thuật
- Luật: `LATE_ROUND`, `LATE_RENT_FACTOR`, `rentFactor(round)`, `rentOf(…, round = 1)` trong `rent.ts`; `startsNewRound(order, from, to)` trong `turn.ts`, `economy.ts` dùng chung; `tileInfo` nhận `round`.
- State công khai: thêm `round` và `lastRent.late`. `PROTOCOL_VERSION` 15 → 16.
- Bản lưu: `SAVE_VERSION` 7 → 8, đọc được bản 3 tới 8; `savedRound` lấy số vòng của bản cũ.
- Máy chủ: `settleOrder` đặt vòng 1; `endTurn` và `declareBankrupt` tăng vòng khi chuyển lượt.
- Mô phỏng: dùng luật này khi không thử `--thue-tu`; `--thue-tu 1=1` là luật cũ.

## 8. Phạm vi ảnh hưởng và rủi ro
| Thay đổi | Rủi ro | Cách giảm |
| --- | --- | --- |
| Thêm trường vào state và bản lưu | Vừa | Trường thiếu lấy giá trị cũ; AC-04 |
| Hai cách đếm vòng lệch nhau | Vừa | Một hàm `startsNewRound`; AC-02 và test CN-17/AC-02 |
| Đổi hành vi `rentOf` cho nơi khác | Thấp | `round` mặc định 1 |

## 9. Lịch sử thay đổi
- 23-12-2026: Tạo spec (DY-08). Không có quyết định thiết kế để mở. Spec, plan và code đi chung một nhánh.
- 23-12-2026: Pass AC-01 → 09. AC-07, AC-08 thử bằng hai trang Edge và máy chủ có PostgreSQL: đặt bản lưu về vòng 24, bật lại, chơi tới vòng 34.
- 24-12-2026 · DY-17, DY-19: sửa AC-01, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08. Thêm mục 4.1.
- 24-12-2026 · sửa AC-05: hạt `3`, vì theo luật mới ván hạt `5` xong ở vòng 27, chưa tới đủ ba mốc.
- 24-12-2026 · DY-26: mốc thuê mới 30, 35, 40; sửa AC-01, 03, 05, 07, 08, BR-CN24-L1.
