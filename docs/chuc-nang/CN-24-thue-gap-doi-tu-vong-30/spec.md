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
| AC-01 | Chính | Mực có ô 23 (1 nhà), phà 06, đủ khu Chợ Tín Hiệu chưa có nhà | Tính thuê ở vòng 29, rồi vòng 30 | Ô 23: 110 rồi 220; ô 06: 50 rồi 100; ô 01: 4 rồi 8. Ô thế chấp vẫn không thu | YC-52 | Unit | Pass (23-12-2026) |
| AC-02 | Chính | Thứ tự A, B, C | Quyền đi chuyển B → C; C → A; C bị loại nên sang A; A bị loại nên sang B | Sang vòng mới ở trường hợp 2 và 3; trường hợp 1 và 4 thì không | YC-52, BR-CN17-01 | Unit | Pass (23-12-2026) |
| AC-03 | Chính | Vòng 30; Mực có ô 04 cấp 2; Kính 300 CR | Kính xem ô 04 | Thuê hiện tại 180, thuê khi lên cấp 540; trả thuê xong còn 120 CR | YC-52, YC-30 | Unit | Pass (23-12-2026) |
| AC-04 | Chính | Bản lưu có vòng 31; bản lưu 7 chưa có số vòng, chỉ số kinh tế ghi vòng 12; bản lưu 5 không có chỉ số | Khôi phục | Vòng 31; vòng 12; vòng 1 | YC-52, YC-23 | Unit | Pass (23-12-2026) |
| AC-05 | Chính | Mô phỏng, hạt `5`, bốn người (ván dài hơn 30 vòng) | Chạy theo luật; chạy với thuê × 2 từ vòng 30 | Hai ván giống hệt | YC-49, YC-52 | Unit | Pass (23-12-2026) |
| AC-06 | Chính | Hai trình duyệt vừa vào ván | Xem bảng ván | Cả hai thấy "Vòng 1 · từ vòng 30 tiền thuê gấp đôi" | YC-52 | E2E | Pass (23-12-2026) |
| AC-07 | Trạng thái | Ván ở vòng 29, người đi sau đang tới lượt | Kết thúc lượt; rồi một người đứng vào lô của người kia | Cả hai trang chuyển sang "Vòng 30 · tiền thuê đang gấp đôi"; khoản thuê, nhật ký và CR hai bên theo mức gấp đôi; dòng thuê ghi "từ vòng 30, gấp đôi" | YC-52, BR-08 | Không (Demo) | Pass (23-12-2026) |
| AC-08 | Trạng thái | Ván ở vòng 25 tới 29 | Xem bảng ván | Dòng vòng đổi màu cảnh báo, ghi "còn N vòng nữa tiền thuê gấp đôi" (vòng 25: 5, vòng 29: 1) | YC-52 | Không (Demo) | Pass (23-12-2026) |
| AC-09 | Trạng thái | Ván kết thúc ở vòng 31 | Chơi ván mới | Về phòng chờ, số vòng về 0; vào ván thì vòng 1 | YC-52, YC-39 | Unit | Pass (23-12-2026) |

## 4. Quy tắc riêng
- **BR-CN24-01**: Từ vòng 30 trở đi, thuê lô và thuê phà nhân 2, sau mọi cách tính khác (đủ khu, cấp nhà, số phà). (nguồn: YC-52)
- **BR-CN24-02**: Cách đếm vòng theo BR-CN17-01; vòng đầu là 1, chưa vào ván là 0. (nguồn: YC-52)
- **BR-CN24-03**: Khoản thuê tính theo vòng lúc đứng vào ô. Đang nợ từ vòng 29 mà sang vòng 30 thì số nợ không đổi. (quyết định của Claude)
- **BR-CN24-04**: Ván đang dở khi lên bản mới cũng theo luật này, đếm tiếp từ số vòng máy chủ đã ghi. (quyết định của Claude)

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
