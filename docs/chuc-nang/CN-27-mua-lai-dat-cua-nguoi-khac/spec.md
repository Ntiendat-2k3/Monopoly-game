# CN-27 · Mua lại đất của người khác: Spec

> Wiki: ../../wiki.md › CN-27 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (thêm lệnh, bước lượt, nhật ký)

## 1. Mục tiêu và phạm vi
Trả thuê xong, người chơi có thể mua lại ngay ô đất đó với giá gấp đôi số tiền chủ cũ đã bỏ ra, nhà giữ nguyên.
- **Nguồn:** YC-70, YC-85; BR-01, BR-02, BR-03, BR-08
- **Phụ thuộc:** CN-03 (chủ ô), CN-04 (thu thuê), CN-05 (cấp nhà), CN-08 (nợ), CN-10 (bản lưu)
- **Không làm:** mua lại bến xe, công ty (Q-20); chủ cũ trả giá hay từ chối (YC-70).

## 2. Luồng chính
1. Kính dừng ở ô đất của Mực, máy chủ thu thuê.
2. Ô chưa là khách sạn và Kính còn đủ tiền: mở bước `takeover`, thẻ ghi giá và cách tính.
3. Kính bấm "Mua lại" hoặc "Thôi"; lượt đi tiếp.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-27/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Mực có ô 27 Phố Bóc Phốt cấp 2 (giá 260, phí xây 150), vòng 1; Kính 1.870 CR | Kính đứng ô 27 rồi mua lại | Trả thuê 330, rồi trả Mực 1.120 (2 × (260 + 300)): Kính 420 CR; ô 27 của Kính, vẫn cấp 2; Mực nhận cả hai khoản | YC-70 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Như AC-01 | Kính bấm "Thôi" | Ô 27 vẫn của Mực; Kính 1.540 CR; sang bước `end` | YC-70 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Ô của Mực là khách sạn; bến xe; công ty; ô đất nhưng Kính không đủ tiền sau khi trả thuê | Kính đứng ô đó | Trả thuê xong thì đi tiếp, không mở bước `takeover` | YC-70, Q-20 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Hai trình duyệt, Kính ở bước `takeover` tại ô 27 như AC-01, 390 × 844 | Kính nhìn thẻ rồi bấm mua lại | Thẻ: "Của Mực, 2 nhà"; "Bạn vừa trả Mực 330 CR tiền thuê. Muốn mua lại ô này không?"; "Mua lại, giữ cả 2 nhà" 1.120 CR; "Giá gấp đôi tiền Mực đã bỏ ra: (đất 260 + 2 nhà 300) × 2. Mực không từ chối được."; nút "Mua lại 1.120 CR" và "Thôi". Trang Mực thấy "Kính mua lại Phố Bóc Phốt", "+1.120 CR" | YC-70, YC-85 | E2E | Pass (24-12-2026) |
| AC-05 | Trạng thái | Kính vừa mua lại ô 27 | Nhìn bước kế tiếp | Không được xây thêm trong lần đó; lần sau dừng lại mới xây | YC-70, Q-20 | Không (Demo) | |
| AC-06 | Quyền | Kính ở bước `takeover` | Mực gửi `takeOver` hoặc `declineTakeOver` | `reason` = `not-your-turn` | Wiki mục Vai trò | Không (Demo) | |
| AC-07 | Ngoại lệ | Kính không ở bước `takeover` | Kính gửi `takeOver` | `reason` = `no-takeover` | BR-01 | Không (Demo) | |
| AC-08 | Ngoại lệ | Kính ở bước `takeover` | Kính gửi `roll`, `endTurn`, `build` | `reason` = `must-decide` | YC-70 | Không (Demo) | |
| AC-09 | Ngoại lệ | Kính vừa mua lại | Gửi lại cùng `commandId` | Kết quả cũ kèm `duplicate: true`; tiền và ô chuyển một lần | BR-02 | Không (Demo) | |
| AC-10 | Trạng thái | Kính nợ tiền thuê ô 27, bán nhà đất rồi trả đủ | Trả xong nợ | Còn đủ tiền mua lại thì mở bước `takeover`, không thì đi tiếp | YC-70, YC-169 | Không (Demo) | |
| AC-11 | Trạng thái | Mực mất kết nối hoặc đang Mất tín hiệu | Kính mua lại ô của Mực | Vẫn mua được, Mực vẫn nhận tiền | YC-70 | Không (Demo) | |
| AC-12 | Trạng thái | Kính ở bước `takeover` | Kính tải lại trang; máy chủ khởi động lại | Vẫn ở bước đó, giá như cũ | YC-22, BR-06 | Không (Demo) | |
| AC-13 | Trạng thái | Vòng 30, ô 27 đang có hội chợ | Kính đứng ô 27 | Thuê tăng theo vòng và hội chợ; giá mua lại không đổi | YC-70 | Không (Demo) | |

## 4. Quy tắc riêng
- **BR-CN27-01**: Giá mua lại = 2 × (giá đất + phí xây một cấp × số cấp). Không nhân theo vòng hay hội chợ. (nguồn: YC-70)
- **BR-CN27-02**: Chỉ mở sau khi trả đủ thuê, ở ô đất cấp 0–4 của người khác, khi còn đủ CR. (nguồn: YC-70; "đủ CR mới hỏi" là quyết định của Claude)
- **BR-CN27-03**: Ghi hai dòng nhật ký riêng: thuê, rồi mua lại. (nguồn: BR-08)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Thẻ mua lại | Người tới lượt | Mẫu "Trả thuê xong: mua lại" và "Máy tính: mua lại" | "Mua lại", "Thôi" | AC-01, AC-02, AC-04 |
| Dòng báo | Chủ cũ | Mẫu "Người bị mua lại thấy gì" | Không | AC-04 |

`data-testid` mới: `takeover`, `decline-takeover`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-20 | Giá, xây thêm, bến xe và công ty | A (chủ dự án, 24-12-2026) |
| YC-70 | Không đủ tiền thì có hỏi không | Không hỏi, để lượt khỏi thêm một lần bấm (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Không có quyết định thiết kế để mở.
### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules/src/takeover.ts` (mới); `GameRoom.ts` thêm bước sau khi thu thuê; `Hud.tsx` dùng chung thẻ lựa chọn với CN-03, CN-05.
### 7.2 Lệnh và sự kiện (`packages/protocol`)
| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `takeOver`, `declineTakeOver` | không thêm gì | `not-your-turn`, `no-takeover`, `not-enough-credits` | AC-01, 02, 06, 07 |
| Nhật ký `takeover` | người mua trả chủ cũ, mã ô | | BR-CN27-03 |

`TurnStep` thêm `takeover`. Dùng chung `PROTOCOL_VERSION` 17 của đợt E.
### 7.3 Luật (`packages/rules`)
`takeOverPrice(tile, level)`; `canTakeOver({ tile, player, credits, owners, levels })` → giá hoặc `null`.
### 7.4 State và lưu trữ
Không thêm trường: giá tính lại từ ô và cấp. Bước lượt đã nằm trong bản lưu.
### 7.5 Quyền và chống trùng
Như `buy`: đúng người tới lượt, đúng bước, `commandId` chưa dùng, `stateVersion` khớp.
### 7.6 Giao diện và 3D
Huy hiệu chủ ô đổi ngay khi máy chủ chốt.
### 7.7 Thư viện mới
Không có.
### 7.8 Chỗ dễ sai
- Thu thuê có thể mở nợ: chỉ xét mua lại sau khi nợ trả xong.
- Tung đôi: dùng lại `rollAgainAfterDecision`.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules (takeover.ts mới), packages/protocol/src/index.ts, apps/server/src/GameRoom.ts (resolveLanding, charge, finishLanding), apps/web/src/{Game,Hud,text,voice,LogPanel}
- Vùng ảnh hưởng: rules, protocol, server, web
- CN bị ảnh hưởng: CN-04, CN-08, CN-13, CN-14, CN-22
- Vùng dùng chung: giao thức, TurnStep, data-testid
- Contract: thêm lệnh và bước lượt; PROTOCOL_VERSION 17
- Test sẽ chạy: toàn bộ Vitest và Playwright
- Đo bằng: graphify (đã đo cho CN-26, cùng điểm sửa)
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Thêm bước sau khi thu thuê | `apps/server/src/GameRoom.ts:719` | Vừa | Test cả đường trả ngay và đường qua nợ |

## 9. Lịch sử thay đổi
- 24-12-2026 · DY-17, DY-19: Tạo spec.
- 24-12-2026 · DY-25: sửa AC-02: vừa ra đôi thì không trả thuê nên không có bước mua lại (BR-CN04-L5).
