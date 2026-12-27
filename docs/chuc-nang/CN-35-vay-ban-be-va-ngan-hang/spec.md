# CN-35 · Vay bạn bè và ngân hàng: Spec

> Wiki: ../../wiki.md › CN-35 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (đổi giao thức, state công khai và luật phá sản)

## 1. Mục tiêu và phạm vi
Kẹt tiền thì vay bạn hay vay ngân hàng, tới hạn chưa có thì xin khất, không đủ tiền thuê thì năn nỉ chủ nhà.
- **Nguồn:** YC-127, YC-129, YC-170, YC-171, YC-172; BR-01, BR-02, BR-03, BR-05, BR-08
- **Phụ thuộc:** CN-08 (trả nợ), CN-10 (bản lưu), CN-13 (bot), CN-34 (đề nghị, trả giá)
- **Không làm:** người cho vay tự mời vay; trả góp từng phần; bán lại khoản nợ; bot đi vay hay cho vay.

## 2. Luồng chính
1. Kính 300 CR mở Vay nợ, hỏi Mực 200 CR, lãi 10%, trả sau 3 vòng, làm tin ô 39.
2. Mực ra điều kiện lãi 50%. Kính gật: Kính +200, Mực −200, sổ nợ ghi Kính nợ Mực 300 CR, hẹn vòng 7.
3. Đầu lượt của Kính ở vòng 7, máy trừ 300. Thiếu thì vào bảng Thiếu tiền: bán bớt, vay chỗ khác hoặc xin khất. Bán hết phần còn lại vẫn thiếu thì ô 39 về Mực, Kính chơi tiếp.
4. Kính vào nhà Mực mà bán hết cũng không đủ thuê: bấm Năn nỉ. Mực lấy nửa, cho ghi nợ, hay đòi đủ.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-35/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Vay 200 lãi 20% | Tính số phải trả | 240; 110 lãi 10% là 121; số lẻ làm tròn lên | YC-127 | Unit | Pass (26-12-2026) |
| AC-02 | Ngoại lệ | Kính hỏi vay Mực đang có 1.000 | Vay 205, lãi 60%, hạn 4 vòng, vay chính mình, vay 1.010, làm tin ô người khác hay ô đã làm tin | `bad-loan`, `not-enough-credits`, `not-owner`, `tile-pledged` | YC-127 | Unit | Pass (26-12-2026) |
| AC-03 | Chính | Kính chỉ có ô 01 giá 60 | Hỏi mức ngân hàng cho vay | 30; nhiều đất thì trần 500 ở vòng 1; đang nợ ngân hàng thì 0; sai lãi hay hạn thì `bad-loan` | YC-170 | Unit | Pass (26-12-2026) |
| AC-04 | Chính | Hai khoản hẹn vòng 8 và 9 | Xét ở vòng 7, vòng 9 | Vòng 7 chưa khoản nào; vòng 9 lấy khoản hẹn vòng 8 trước | YC-127 | Unit | Pass (26-12-2026) |
| AC-05 | Chính | Ô 39 đang làm tin | Tính phần bán được | Không có ô 39 | YC-127 | Unit | Pass (26-12-2026) |
| AC-06 | Ngoại lệ | Kính nợ Mực, Mực và Song nợ Kính | Kính ra khỏi ván | Nợ của Kính xoá; ai nợ Kính thì nợ người nhận tài sản, người đó nợ chính mình thì xoá | YC-127 | Unit | Pass (26-12-2026) |
| AC-07 | Chính | Kính 100 CR có ô 39, Mực 2.000 | Hỏi vay 200, 20%, 5 vòng, làm tin ô 39; Mực gật | Kính 300, Mực 1.800, sổ ghi 240 hẹn vòng 6, nhật ký `loan` 200 | YC-127 | Unit | Pass (26-12-2026) |
| AC-08 | Chính | Kính hỏi vay 200 không lãi | Mực `counterLoan` 100 lãi 50% 3 vòng, Kính gật | Kính nợ 150 hẹn vòng 4; `counterTrade` với lời hỏi vay trả `no-trade` | YC-127, YC-126 | Unit | Pass (26-12-2026) |
| AC-09 | Chính | Kính chỉ có ô 39 | Vay ngân hàng đúng mức, rồi vay nữa; Mực vay ngoài lượt | Nhận tiền ngay; `bank-limit`; `not-your-turn` | YC-170 | Unit | Pass (26-12-2026) |
| AC-10 | Chính | Kính 2.000 nợ Mực 240 hẹn vòng 2 | Tới lượt Kính ở vòng 2 | Kính 1.760, Mực 2.240, hết nợ, bước `roll` | YC-127 | Unit | Pass (26-12-2026) |
| AC-11 | Ngoại lệ | Kính 0 CR có ô 39, tới hạn 100 | Tới lượt; bán ô 39 | Bước `debt` lý do `repay`; bán xong trả 100 rồi `roll` | YC-127 | Unit | Pass (26-12-2026) |
| AC-12 | Ngoại lệ | Kính 50 CR, ô 39 cấp 2 làm tin cho khoản 240 | Tới hạn | Ô 39 cấp 2 về Mực, Kính còn 50 và chơi tiếp, hết nợ | YC-127 | Unit | Pass (26-12-2026) |
| AC-13 | Ngoại lệ | Ô 14 làm tin cho khoản 60 | Đem đổi, đem bán; Mực mua lại ô | `tile-pledged`; mua lại thì tiền trả khoản 60 trước, phần dư về Kính | YC-127 | Unit | Pass (26-12-2026) |
| AC-14 | Chính | Kính nợ Mực và ngân hàng | Xin khất từng khoản; xin lần hai; xin lúc tới hạn không có tiền | Mực gật thì thêm 2 vòng; `bank-loan`; `already-extended`; đang trong bảng nợ thì tung tiếp | YC-129 | Unit | Pass (26-12-2026) |
| AC-15 | Chính | Kính 60 CR, thuê 100, không có gì bán | Năn nỉ, Mực lấy nửa | Kính 10, Mực 2.050, bước `end` | YC-129 | Unit | Pass (26-12-2026) |
| AC-16 | Chính | Như AC-15 | Mực cho ghi nợ | Kính vẫn 60, sổ ghi 100 không lãi, hẹn thêm 5 vòng | YC-129 | Unit | Pass (26-12-2026) |
| AC-17 | Ngoại lệ | Như AC-15, Mực đòi đủ | Năn nỉ lại; vay 40 của Mực; hay không bán gì | `already-begged`; vay đủ thì tự trả; không bán gì thì phá sản | YC-129, YC-127 | Unit | Pass (26-12-2026) |
| AC-18 | Ngoại lệ | Chủ nhà có bot đánh thay | Kính bán hết vẫn thiếu thuê | Phá sản ngay như cũ | YC-129 | Unit | Pass (26-12-2026) |
| AC-19 | Ngoại lệ | Kính nợ Mực làm tin ô 39, Song nợ Kính | Kính bỏ cuộc | Ô 39 về Mực, ô khác vô chủ, Song nợ ngân hàng | YC-127 | Unit | Pass (26-12-2026) |
| AC-20 | Chính | Kính nợ Mực 240 hẹn vòng 9 | Kính trả luôn; Mực gửi thay | Trả đủ 240, hết nợ; Mực nhận `not-your-turn` | YC-127 | Unit | Pass (26-12-2026) |
| AC-21 | Trạng thái | Ván có sổ nợ; bản lưu từ trước CN-35 | Lưu rồi mở lại | Sổ nợ còn nguyên; bản cũ mở được, chưa ai nợ ai | YC-127, BR-07 | Unit | Pass (26-12-2026) |
| AC-22 | Chính | Hai trang | Kính hỏi vay 200 lãi 10%, Mực ra điều kiện 50%, Kính gật | Trang Kính "Bạn nợ Muc 300 CR", trang Mực "Kinh nợ bạn 300 CR", có vòng hẹn và ô làm tin | YC-127 | E2E | Pass (26-12-2026) |
| AC-23 | Chính | Kính có ô 01 | Vay ngân hàng 200, rồi 30, rồi Trả luôn | Ghi mức tối đa 30 và khoá nút; vay 30 thì ví 330; trả thì 294 | YC-170 | E2E | Pass (26-12-2026) |
| AC-24 | Chính | Kính thiếu thuê, bán hết không đủ | Bấm Năn nỉ, Mực bấm Lấy nửa | Kính trả nửa, bảng Thiếu tiền đóng, còn nút Kết thúc lượt | YC-129 | E2E | Pass (26-12-2026) |
| AC-25 | Ngoại lệ | Như AC-24 | Mực đòi đủ, Kính bấm Chịu thua | Nút năn nỉ khoá; Chịu thua phải bấm hai lần mới phá sản | YC-129 | E2E | Pass (26-12-2026) |
| AC-26 | Trạng thái | Kính là bot hay để hết giờ khi thiếu tiền | Tới giờ | Bán ô không làm tin để trả; không đủ thì phá sản; không vay, không năn nỉ | YC-127, YC-129 | Không (Demo) | |
| AC-27 | Chính | Kính có năm khách sạn, nửa giá trị hơn 3.000 CR | Hỏi mức vay ở vòng 29, 30, 35, 40; người chỉ có ô 01 hỏi ở vòng 40 | 500, 1.000, 1.500, 2.500; người kia vẫn 30; vay 510 ở vòng 29 là `bank-limit`, ở vòng 30 thì được | YC-170 | Unit | Pass (27-12-2026) |
| AC-28 | Ngoại lệ | Kính 0 CR, không có gì để bán, tới hạn ngân hàng 240 | Vay Mực 240; được Mực lì xì đủ khoản 50; chịu thua; Mực là bot | Bước `debt`, chưa phá sản, xin khất trả `bank-loan`; vay hay được lì xì đủ thì tự trả rồi `roll`; chịu thua thì phá sản; Mực là bot thì phá sản ngay | YC-171 | Unit | Pass (27-12-2026) |
| AC-29 | Chính | Kính nợ, hẹn vòng 9 | Xét ở vòng 7, 8, 9 | Vòng 7 chưa nhắc; vòng 8, 9 nhắc; nợ của Mực không nhắc cho Kính | YC-172 | Unit | Pass (27-12-2026) |
| AC-30 | Chính | Vòng 29, Kính 200 CR nợ ngân hàng 240 hẹn vòng 30 | Nhìn góc trên bàn, bấm vào lời nhắc | Trang Kính ghi "Vòng sau trả ngân hàng 240 CR, thiếu 40 CR", trang Mực không có; bấm vào mở bảng Vay nợ | YC-172 | E2E | Pass (27-12-2026) |
| AC-31 | Chính | Vòng 30, Kính 100 CR, ô 01, tới hạn ngân hàng 240 | Bấm Đi vay, Mực gật | Bảng Thiếu tiền ghi Bán đất +60, không có nút xin khất; số vay điền sẵn 140; Mực gật thì bảng đóng, chơi tiếp | YC-171, YC-169 | E2E | Pass (27-12-2026) |

## 4. Quy tắc riêng
- **BR-CN35-01**: Vay bạn trong lượt mình ở bước `roll`, `end`, `debt`. Số tiền là bội của 10; lãi 0, 10, 20 hay 50%; hạn 3, 5 hay 8 vòng; làm tin tối đa một ô. Số phải trả là gốc cộng lãi, làm tròn lên, không đổi theo thời gian. (nguồn: YC-127)
- **BR-CN35-02**: Ngân hàng cho vay tối đa nửa giá trị nhà đất không làm tin, trần 500 nhân mức thuê của vòng (1.000 từ vòng 30, 1.500 từ 35, 2.500 từ 40); lãi 20%, hạn 5 vòng, mỗi người một khoản, nhận tiền ngay. (nguồn: YC-170)
- **BR-CN35-03**: Ô làm tin vẫn thu thuê và xây được, nhưng không bán, không đổi. Có người mua lại thì tiền trả khoản đó trước; còn thiếu thì phần còn lại thành khoản không có ô làm tin. (nguồn: YC-127)
- **BR-CN35-04**: Tới vòng hẹn, đầu lượt người vay máy trừ cả khoản. Thiếu thì vào bảng trả nợ. Bán hết phần không làm tin vẫn thiếu mà khoản có ô làm tin: ô đó cùng nhà về người cho vay, hết nợ. Trả sớm được, vẫn đủ cả lãi. (nguồn: YC-127)
- **BR-CN35-05**: Mỗi khoản của người chơi khất được một lần, thêm 2 vòng. Ngân hàng không cho khất. (nguồn: YC-129)
- **BR-CN35-06**: Bán hết vẫn thiếu tiền thuê, hay thiếu khoản vay của người chơi chưa khất: chưa phá sản ngay mà chờ người nợ năn nỉ, xin khất hay đi vay; bấm Chịu thua hoặc hết giờ thì phá sản. Khoản vay ngân hàng tới hạn cũng vậy, miễn trong ván còn người chơi khác không phải bot để hỏi vay; tiền phạt và tiền thẻ thì vẫn phá sản ngay. Chủ nợ hay người nợ là bot thì phá sản ngay. Tiền thuê ghi nợ không lãi, hạn 5 vòng. (nguồn: YC-129, YC-171)
- **BR-CN35-07**: Người ra khỏi ván: ô làm tin về đúng người cho vay trước, phần còn lại chia theo CN-08. Ai nợ họ thì chuyển sang nợ người nhận tài sản, hoặc ngân hàng. (nguồn: YC-127)
- **BR-CN35-08**: Mọi khoản mình nợ, của bạn hay ngân hàng, được nhắc từ một vòng trước hạn tới lúc trả; nhiều khoản thì cộng lại. (nguồn: YC-172)

## 5. Màn hình
- Nút **Vay nợ** nằm cạnh Giao dịch. Bảng có sổ nợ cả bàn cùng thấy, khoản của mình trên cùng, rồi phần hỏi vay. Đã có sổ nợ thì phần hỏi vay thu lại sau nút Vay thêm.
- Lời hỏi vay hiện như đề nghị giao dịch: Cho vay, Ra điều kiện, Từ chối.
- Bảng Thiếu tiền thêm hàng nút: Năn nỉ, Xin khất, Đi vay, Chịu thua (bấm hai lần).
- Lời nhắc sắp tới hạn nằm ngay dưới số vòng, chỉ người nợ thấy, chạm vào thì mở bảng Vay nợ.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| YC-170 | Lãi, hạn, trần ngân hàng | Giữ 20%, 5 vòng; trần tăng theo tiền thuê (mục 7) |
| YC-169 | Nâng giá bán hay hạ tiền thuê | Nâng giá bán: hạ thuê làm ván dài thêm nhiều mà ít cứu được người (mục 7) |
| YC-127 | Không trả nổi mà có ô làm tin thì có thua không | Mất ô đó, chơi tiếp (quyết định của Claude) |
| YC-127 | Ô làm tin bị người khác mua lại | Tiền trả nợ trước (quyết định của Claude) |
| YC-127 | Người cho vay ra khỏi ván | Nợ chuyển theo tài sản của họ (quyết định của Claude) |
| YC-129 | Trước đây thiếu là phá sản ngay, không kịp năn nỉ | Thêm một nhịp chờ khi chủ nợ là người chơi (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
- Luật ở `packages/rules/src/loan.ts`. State thêm `loans[]`; `debt` thêm `loan`, `begged`, `broke`.
- Hỏi vay, xin khất, năn nỉ dùng chung chỗ đề nghị `state.trade` với `kind`, nên đồng hồ 30 giây, tạm dừng, vào lại ván dùng lại của CN-09.
- Lệnh mới `askLoan`, `counterLoan`, `repayLoan`, `askExtend`, `begRent`; `acceptTrade` thêm `how` cho lời năn nỉ. `PROTOCOL_VERSION` 24. `SAVE_VERSION` giữ 10 vì trường mới có giá trị mặc định.
- Mô phỏng 1.500 ván mỗi cột, cùng hạt giống:

| Số người | Vòng giữa, không vay → có vay | Có người ra trước vòng 20 |
| --- | --- | --- |
| 2 | 45 → 48 | 0,20% → 0,07% |
| 3 | 48 → 53 | 0,87% → 0,27% |
| 4 | 52 → 59 | 2,13% → 0,67% |

**DY-52**, 1.000 ván mỗi cột, trước → sau (trần theo tiền thuê và bán đủ giá từ vòng 30):

| Số người | Vòng giữa | Vào nhà người khác mà thua, vòng 30–34 | Vòng 35–39 | Từ vòng 40 |
| --- | --- | --- | --- | --- |
| 2 | 62 → 68 | 1,1% → 0,6% | 2,6% → 1,5% | 15,0% → 12,9% |
| 3 | 76 → 80 | 2,1% → 0,9% | 5,4% → 3,6% | 16,3% → 15,2% |
| 4 | 91 → 92 | 2,5% → 1,5% | 6,4% → 4,5% | 18,3% → 15,9% |

Các cách khác đã thử (400 ván): thuê ×1,5/×2/×3 làm ván dài thêm 17 đến 21 vòng; bán theo đúng mức thuê (tới 3,3 lần giá mua) thêm 13 đến 29 vòng và bán thành có lời.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
| Thay đổi | Nơi bị ảnh hưởng | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thiếu thuê chưa phá sản ngay | `GameRoom.ts` `charge`, `payDebt`; CN-08/AC-26 | Cao | AC-15 → AC-18; sửa CN-08/AC-26 |
| Việc đầu lượt chạy sau mỗi lần chuyển lượt | `endTurn`, `declareBankrupt` | Cao | AC-10 → AC-12, AC-19 |
| Giao thức, state, bản lưu | `useGame.ts`, `Game.tsx`, `save.ts` | Vừa | AC-21 |
| Ván dài thêm | `sim/` | Vừa | Bảng mô phỏng ở mục 7 |

## 9. Lịch sử thay đổi
- 26-12-2026: Tạo spec (DY-33), chủ dự án duyệt plan trong chat.
- 27-12-2026 · DY-52: trần ngân hàng theo tiền thuê, chờ xoay tiền khi nợ ngân hàng, nhắc trước một vòng; sửa AC-03, thêm AC-27 → AC-31.
