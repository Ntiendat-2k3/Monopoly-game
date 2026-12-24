# CN-05 · Xây nhà và khách sạn: Spec

> Wiki: ../../wiki.md › CN-05 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (lệnh mới được xử lý, đổi state công khai và `PROTOCOL_VERSION`; chạm 4 module: rules, protocol, server, web)

## 1. Mục tiêu và phạm vi
Xong chức năng này, ai có đủ cả khu thì xây nhà trong lượt mình, xây đều từng lớp, tối đa 4 nhà mỗi lô, rồi đổi 4 nhà lấy 1 khách sạn. Kho chung có 32 nhà và 12 khách sạn. Thuê tăng theo số nhà. Nhà và khách sạn hiện thật trên bàn 3D của mọi người.
- **Nguồn:** YC-11, YC-63; BR-01, BR-02, BR-03, BR-04, BR-10; Q-01 (phí xây, thuê có nhà), Q-08, Q-09
- **Phụ thuộc:** CN-04 (`rentOf`, `lastRent`), CN-03 (`owners`), CN-02 (lượt, `turnStep`), CN-16 (mô hình NODE, HOTEL và 4 khe trên dải trong của ô, đã có code)
- **Không làm:**
  - Bán công trình nửa giá, thế chấp, chuộc (YC-19): CN-08.
  - Khu có lô thế chấp không xây được (BR-09): CN-08 thêm điều kiện này khi có thế chấp.
  - Xây ngoài lượt mình hay trong lúc trả nợ: CN-08 (bảng trả nợ). CN-05 chỉ trong lượt mình.
  - Đấu giá nhà khi kho khan hiếm (Q-09 phương án B): không làm.
  - Mô hình riêng của từng khu (10 mẫu NODE, HOTEL): CN-16. CN-05 dùng hai GLB đang có.
  - Bảng thông tin ô (giá, thuê theo số nhà): CN-15.

## 2. Luồng chính
1. Kính có đủ ba lô khu Chợ Tín Hiệu (01, 02, 04). Tới lượt Kính, lúc chưa tung hoặc đã tung xong (`turnStep` là `roll` hoặc `end`).
2. Mục "Xây" ở bảng bên liệt kê lô của các khu Kính đã đủ. Mỗi dòng ghi tên lô, cấp hiện tại và nút "Xây (50 CR)"; không xây được thì nút tắt kèm lý do.
3. Kính bấm "Xây" ở ô 01. Trình duyệt gửi `build { tile: 1 }`. Máy chủ kiểm luật, trừ 50 CR, lấy 1 nhà từ kho, ô 01 lên cấp 1.
4. Mọi người thấy một nhà trong khe đầu của ô 01 trên bàn 3D, kho còn 31 nhà, CR của Kính còn 1.450.
5. Xây đều: ô 01 phải chờ 02 và 04 lên cấp 1 rồi mới lên cấp 2. Khi cả ba lô có 4 nhà, xây thêm ở một lô thì lô đó thành khách sạn: trả 50 CR, lấy 1 khách sạn, trả 4 nhà về kho.
6. Ai đứng ô có nhà thì trả thuê theo số nhà (CN-04 tính theo bảng mới).

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-05/AC-yy`. Test Unit gọi hàm luật thuần (BR-04), `owners`, `levels`, kho truyền vào.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Kính 2.000 CR, có ô 01 đất trống, không có ô 03 | Kính dừng lại ở ô 01, xây 1 cấp | Bước `build` mở ra; ô 01 cấp 1; Kính 1.950 CR (phí 50); sang bước `end`, hoặc `roll` nếu vừa ra đôi | YC-69 | Unit | Pass (24-12-2026) |
| AC-02 | Chính | Kính dừng lại ở ô 01 của mình, cấp 4 | Kính xây 1 cấp | Ô 01 cấp 5 (khách sạn); Kính trả 50 | YC-69, YC-63 | Unit | Pass (24-12-2026) |
| AC-03 | Chính | Mực có ô 14 cấp 2 và ô 39 cấp 5, vòng 1 | Kính đứng ô 14; Kính đứng ô 39 | Thuê 180 CR ở ô 14; 1.500 CR ở ô 39 | YC-09, YC-67, YC-69, YC-99 | Unit | Pass (24-12-2026) |
| AC-04 | Chính | Hai trình duyệt, Kính dừng lại nhiều lần ở một ô của mình | Kính xây tới khách sạn | Trên cả hai tab: ô có thêm nhà con sau mỗi lần xây, tới 4 nhà; cấp 5 là một khách sạn thay cả bốn | YC-69, YC-63 | Tay | Pass (24-12-2026) |
| AC-05 | Ngoại lệ | 01 cấp 1, 02 và 04 cấp 0 | Kính xây ở ô 01 | `reason` = `uneven`; dòng ô 01 không có nút, chữ "Xây đều: xây Hẻm Ăng-ten trước" | YC-11 | Không (bỏ, DY-17) | |
| AC-06 | Ngoại lệ | Kính có 01, 02, thiếu 04 | Kính xây ở ô 01 | `reason` = `need-district`; ô 01 không có nút xây | YC-11 | Không (bỏ, DY-17) | |
| AC-07 | Ngoại lệ | Kính 150 CR dừng lại ở ô 01 cấp 1; lần khác Kính 80 CR | Kính xây 2 cấp ở lần đầu; lần sau cũng vậy | Lần đầu: trả 100, cấp 3. Lần sau: `reason` = `not-enough-credits`, chỉ chọn được "Thêm 1 nhà" | YC-69, BR-03 | Unit | Pass (24-12-2026) |
| AC-08 | Ngoại lệ | Kho 0 nhà; lần khác: kho 0 khách sạn, lô đủ cấp 4 | Kính xây | `reason` = `no-houses` / `no-hotels`; không có nút, chữ "Hết nhà trong kho" / "Hết khách sạn trong kho" | YC-11, Q-09 | Không (bỏ, DY-17) | |
| AC-09 | Ngoại lệ | Ô 01 của Kính đã là khách sạn; lần khác Kính không đủ tiền xây 1 cấp | Kính dừng lại ở ô 01 | Không mở bước `build`, lượt đi tiếp | YC-69 | Không (Demo) | |
| AC-10 | Quyền | Tới lượt Kính, bước `build` | Mực xây | `reason` = `not-your-turn` | Q-08, Wiki mục Vai trò | Không (Demo) | |
| AC-11 | Quyền | Kính ở bước `build` tại ô 01 | Kính gửi xây ở ô 14 cũng của mình; ở ô của Mực; ở bến xe 05 | `reason` = `not-standing` cho cả ba | YC-69 | Unit | Pass (24-12-2026) |
| AC-12 | Trạng thái | Kính ở bước `buy` | Kính gửi `build` | `reason` = `must-decide` | YC-69 | Unit | Pass (24-12-2026) |
| AC-13 | Trạng thái | Bước `roll` hoặc `end` | Kính xây | `reason` = `no-build` (bước `takeover`: `must-decide`, `festival`: `must-pick-festival`); muốn xây phải dừng đúng ô của mình | YC-69 | Không (Demo) | |
| AC-14 | Ngoại lệ | Kính ở bước `build` | Gửi hai lần cùng `commandId` cho `build` | Lần hai nhận kết quả cũ kèm `duplicate: true`; chỉ trừ phí một lần | BR-02 | Không (Demo) | |
| AC-15 | Trạng thái | Mực đủ Xóm Cuối Tháng, ô 01 cấp 1 | Kính đứng ô 01 | Thuê 20 CR (theo bảng nhà, không gấp đôi) | YC-09, BR-CN04-02 | Unit | Pass (24-12-2026) |
| AC-16 | Trạng thái | Kính có nhà ở ô 01 | Kính tải lại trang (nối lại) | Thấy đúng cấp của mọi ô; đang ở bước `build` thì vẫn ở bước đó | BR-06 | Không (Demo) | |
| AC-17 | Chính | Kính có 06 cấp 2, 08 trống, 14 cấp 1; chưa ai mua 09; vòng 1 | Kính bấm "Đất của tôi", rồi bấm Ngõ Trà Đá | Có câu "Muốn xây, bạn phải đi trúng ô của mình. Mỗi lần xây thêm tối đa 2 cấp."; Phố Ăn Vặt ghi "2/3 ô", Quán Bún Quát "Chưa ai mua, giá 120"; Ngõ Trà Đá "2 nhà", khách trả 90 CR; mở ra có đủ 6 mức thuê, mức hiện tại nổi bật, và "Ai muốn mua lại ô này phải trả bạn 400 CR" | YC-84 | E2E | Pass (24-12-2026) |
| AC-18 | Chính | Kính dừng lại ở ô 14 Phố Tan Ca của mình, cấp 1, 390 × 844 | Nhìn thẻ xây, chọn từng cách | "Đất của bạn, 1 nhà"; "Thêm 1 nhà" 100 CR, khách trả 180 CR và "Thêm 2 nhà" 200 CR, khách trả 375 CR; "Hiện khách trả 60 CR. Có khách sạn thì không ai mua lại được ô này nữa."; nút "Xây thêm 100 CR" hoặc "Xây thêm 200 CR", cạnh nút "Để sau" | YC-69, YC-85 | E2E | Pass (24-12-2026) |
| AC-19 | Chính | Kính 2.000 CR dừng lại ở ô 14 cấp 1 | Kính xây 2 cấp | Ô 14 cấp 3; Kính 1.800 CR | YC-69 | Unit | Pass (24-12-2026) |
| AC-20 | Ngoại lệ | Kính ở bước `build`, ô cấp 4; lần khác ô cấp 1 | Kính xây 2 cấp ở lần đầu; 3 cấp ở lần sau | `max-level`; `bad-command`. Ô cấp 4 chỉ có một cách "Lên khách sạn" | YC-69 | Không (Demo) | |
| AC-21 | Trạng thái | Kính ở bước `build` | Kính bấm "Để sau" | Không xây, không mất CR, lượt đi tiếp | YC-69 | Không (Demo) | |

**Kiểm tay AC-04** (chưa có công cụ test cảnh 3D, và đủ khu do xúc xắc mới có): chạy `pnpm dev:server`, `pnpm dev:web`, mở hai tab `?name=Kinh` và `?name=Muc`, cả hai mua mọi lô gặp được tới khi một người đủ một khu (hai người mua hết thì khoảng 3/4 ván có người đủ khu; không có thì mở ván mới). Người đó xây lần lượt tới khách sạn ở một lô. Trên cả hai tab: mỗi lần xây nhà đổi sang hình cấp mới, cấp 5 là khách sạn; dòng kho đổi đúng; xoay bàn vẫn thấy.

## 4. Quy tắc riêng
- **BR-CN05-01**: Phí mỗi lần xây (nhà hay khách sạn), CR: Chợ Tín Hiệu 50, Phố Bí Danh 50, Bến Cáp 100, Khu Chuyển Tiếp 100, Thượng Tầng 120. (nguồn: Q-01, chốt 21-12-2026; Thượng Tầng từ 150 xuống 120 theo DY-06)
- **BR-CN05-02**: Thuê theo cấp (1 / 2 / 3 / 4 nhà / khách sạn), CR: 01 = 10 / 30 / 90 / 160 / 250; 02 = 20 / 60 / 180 / 320 / 450; 04, 05, 07 = 30 / 90 / 270 / 400 / 550; 08 = 40 / 100 / 300 / 450 / 600; 10, 11 = 50 / 150 / 450 / 625 / 750; 13 = 60 / 180 / 500 / 700 / 900; 14, 16 = 70 / 200 / 550 / 750 / 950; 17 = 80 / 220 / 600 / 800 / 1.000; 19, 21 = 90 / 250 / 700 / 875 / 1.050; 23 = 110 / 330 / 800 / 975 / 1.150. Gấp đôi khi đủ khu (BR-CN04-02) chỉ áp cho lô cấp 0. (nguồn: Q-01, chốt 21-12-2026)
- **BR-CN05-03**: Xây được khi: là lô (không phải phà), người xây là chủ của mọi lô trong khu, lô đang ở cấp thấp nhất của khu (xây đều), cấp < 5, đủ CR, kho còn nhà (cấp 0–3 → +1 nhà) hoặc còn khách sạn (cấp 4 → 5). Lên cấp 5 thì trả 4 nhà về kho. (nguồn: YC-11)
- **BR-CN05-04**: Chỉ người tới lượt, khi `turnStep` là `roll` hoặc `end`; mỗi lệnh xây một cấp. Hết kho thì chờ có công trình trả về. (nguồn: Q-08 A, Q-09 A, chốt 21-12-2026)

### 4.1 Luật mới (DY-17, DY-19)
Chỗ nào ở mục 1, 2, 4 đến 8 trái với mục này hoặc với bảng nghiệm thu thì theo mục này.
- **BR-CN05-L1**: Thay BR-CN05-01 đến BR-CN05-04. Chỉ xây ở ô đất đang đứng: lúc vừa mua (tối đa 1 cấp, CN-03) hoặc lúc dừng lại ô của mình (tối đa 2 cấp). Không cần đủ khu, không cần xây đều, không có kho nhà. (nguồn: YC-69)
- **BR-CN05-L2**: Phí xây và thuê theo bảng "Bàn 40 ô" của wiki. (nguồn: YC-67)
- **BR-CN05-L3**: `build` là `{ tile, levels: 1 | 2 }`, thêm lệnh `skipBuild`, bước lượt `build`. Bỏ `bank` khỏi state và màn hình.
- **BR-CN05-L4**: Màn "Đất của tôi" chỉ để xem, thay bảng Xây nhà; `data-testid` mới `land-panel`, `land-row`. Bỏ `build-list`, `build-row`, `bank`. (nguồn: YC-84)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Bảng Xây nhà (`build-list`) | Người có ít nhất một ô màu, khi không nợ | Mỗi khu một thẻ `district-<khu>`, khu đủ lên đầu. Thiếu ô: từng ô kèm ai giữ và việc cần làm. Đủ khu: mỗi ô một dòng `build-row` có số nhà, tiền thuê hiện tại và sau khi xây | `ask-trade` "Đổi với <tên>" (trong lượt mình, người giữ không phải bot); `build` "Xây (phí) CR", cấp 4 là "Khách sạn (phí) CR". Không xây được thì thay nút bằng lý do: "Chờ lượt", "Đang mua hoặc đấu giá", "Xây đều: xây <ô> trước", "Không đủ tiền, cần <phí> CR", "Chuộc ô đang thế chấp trước", "Hết nhà trong kho", "Hết khách sạn trong kho" | AC-05 → AC-09, AC-17, AC-18 |
| Dòng `bank` ở bảng bên | Mọi người | "Kho: <N> nhà · <M> khách sạn" | — | AC-01, AC-02, AC-04 |
| Dòng người chơi (`owned`) | Mọi người | Tên lô kèm cấp khi có nhà: "Chợ Đêm (2 nhà)", "Sạp Linh Kiện (khách sạn)" | — | AC-04 |
| Dòng `last-rent` | Mọi người | Thêm " · <N> nhà" hoặc " · khách sạn" khi lô có công trình | — | AC-15 |
| Bàn 3D | Mọi người | Nhà, khách sạn theo cấp máy chủ gửi, mỗi ô một nhà (CN-16) | — | AC-04 |
| "Xem thử nhà (chỉ trên máy này)" | Mọi người | Chỉ hiện khi chưa vào ván (đang chọn người đi trước); khi đang chơi bàn theo máy chủ | — | AC-04 |

`data-testid` mới: `build-list`, `build-row`, `build`, `bank`.

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-01 | Phí xây, thuê có nhà | BR-CN05-01, BR-CN05-02, người dùng duyệt 21-12-2026. Còn giá thế chấp (CN-08) |
| Q-08 | Khi nào được xây | A: trong lượt mình, người dùng chốt 21-12-2026 (BR-CN05-04) |
| Q-09 | Hết nhà trong kho | A: chờ có nhà trả về, người dùng chốt 21-12-2026 |
| YC-11 | "Trả phí" khi đổi lấy khách sạn bao nhiêu | Bằng phí xây một nhà của khu (BR-CN05-01) (quyết định của Claude, theo C1009) |
| YC-11 | Đủ khu gấp đôi khi lô đã có nhà | Không: có nhà thì theo bảng nhà (quyết định của Claude, theo C1009) |
| — | Bước nào trong lượt được xây | `roll` (chưa tung) và `end` (đã tung xong); không xây giữa `buy`, `auction` (quyết định của Claude) |
| — | Mỗi lệnh xây mấy cấp | Một cấp; muốn lên nhiều cấp thì bấm nhiều lần (quyết định của Claude) |
| — | Bàn 3D khi đang chơi | Theo `levels` của máy chủ; danh sách "Xem thử nhà" chỉ còn trước khi vào ván (quyết định của Claude) |
| — | Tên `reason` mới | `not-a-lot`, `not-owner`, `need-district`, `uneven`, `max-level`, `no-houses`, `no-hotels` (cùng `not-enough-credits` đã có) (quyết định của Claude) |
| — | Kiểm hình nhà trên bàn | `Tay` như AC-20 của CN-03: web chưa có công cụ test cảnh 3D; đủ khu phụ thuộc xúc xắc nên không viết E2E (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. Ba quyết định để mở đã chốt với người dùng qua brainstorming ngày 21-12-2026:

**Quyết định 1: phí xây và thuê có nhà (Q-01).**
- Đã chọn: tỷ lệ C1009 khớp giá mua và thuê đất trống đã chốt (BR-CN05-01, BR-CN05-02).
- Không chọn: thuê có nhà ×0,6 (ván dài hơn). Bảng nằm trong `packages/rules`, cân lại được sau khi chơi thử.

**Quyết định 2: khi nào xây, hết kho thì sao (Q-08, Q-09).**
- Đã chọn: chỉ trong lượt mình (lúc chưa tung hay đã tung xong); hết kho thì chờ.
- Không chọn: xây bất kỳ lúc nào (qua mạng hai người tranh nhau nhà cuối cùng, thứ tự lệnh khó đoán).

**Quyết định 3: cách bấm xây.**
- Đã chọn: mục "Xây" ở bảng bên, mỗi lô một dòng, nút tắt kèm lý do (BR-10: nút ở HTML).
- Không chọn: bấm ô trên bàn 3D (cần bắt chạm trong cảnh, khó bấm trên điện thoại; bảng thông tin ô là CN-15).

### 7.1 Gói, tầng, chiều phụ thuộc
`packages/rules` (bảng phí, bảng thuê nhà, luật xây, thuê theo cấp) ← `apps/server` (lệnh `build`, kho, cấp) → đồng bộ → `apps/web` (mục Xây, kho, bàn 3D theo cấp). Không có chiều phụ thuộc mới.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
`PROTOCOL_VERSION` tăng lên **5**. `build` đã khai báo, nay xử lý.

| Lệnh | Payload | `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `build` | `CommandBase & { tile: number }` (số nguyên) | `bad-command`, `not-your-turn`, `stale-state`, `must-decide`, `auction-running`, `not-a-lot`, `not-owner`, `need-district`, `uneven`, `max-level`, `no-houses`, `no-hotels`, `not-enough-credits` | AC-01, AC-02, AC-05 → AC-14 |

`GameSnapshot` thêm: `levels: Record<string, number>` (mã ô → cấp 1–5; không có khoá là cấp 0); `bank: { houses: number; hotels: number }`. `RentSnapshot` thêm `level: number` (cấp lô lúc thu; 0 với phà).

### 7.3 Luật (`packages/rules`)
- `board.ts`: lô thêm `houseRent: readonly [number, number, number, number, number]` theo BR-CN05-02; `BUILD_COST: Record<DistrictId, number>` theo BR-CN05-01.
- File mới `src/build.ts`: `type Levels = Readonly<Record<string, number>>`; `type Bank = { houses: number; hotels: number }`; `checkBuild(tileId: number, builder: string, credits: number, owners: Owners, levels: Levels, bank: Bank): { ok: true; cost: number; level: number; bank: Bank } | { ok: false; reason: BuildReason }` (`level` là cấp mới, `bank` là kho sau khi xây; thứ tự kiểm: `not-a-lot`, `not-owner`, `need-district`, `max-level`, `uneven`, `no-houses`/`no-hotels`, `not-enough-credits`).
- `rent.ts`: `rentOf(tileId, owners, levels = {})`: lô cấp > 0 lấy `houseRent[cấp − 1]`, không gấp đôi; kết quả thêm `level`.
- Kho đầu ván: `BANK_HOUSES` 32, `BANK_HOTELS` 12 (đã có).

### 7.4 State và lưu trữ
Schema `GameState` thêm `levels: t.map('uint8')` và `bank` (schema con `BankState { houses: t.uint8(), hotels: t.uint8() }`, khởi tạo 32 / 12); `RentState` thêm `level: t.uint8()`. Chưa lưu PostgreSQL (CN-10).

### 7.5 Quyền và chống trùng
`build`: kiểm dạng (`tile` số nguyên 0–23, sai thì `bad-command`), rồi `checkTurn` (`not-your-turn`, `stale-state`), `pendingDecision` (`must-decide`, `auction-running`), rồi `checkBuild`. Đi qua bảng `handled` (BR-02). Không đổi `turnStep`.

### 7.6 Giao diện và 3D
- `useGame`: thêm `build(tile: number)`.
- `App.tsx`: mục "Xây" và dòng kho theo mục 5; lý do tắt nút tính bằng `checkBuild` phía web (chỉ để hiện chữ, máy chủ vẫn kiểm lại); `owned` kèm cấp; `rentText` thêm cấp.
- Bàn 3D: khi `phase` là `playing`, `<Board levels>` nhận cấp từ `snapshot.levels` (đổi khoá chuỗi sang số); "Xem thử nhà" chỉ hiện khi chưa vào ván. `Board.tsx` đã vẽ 1–4 nhà trong 4 khe và khách sạn ở cấp 5 (CN-16), không phải sửa.
- Skill chuyên môn: không cần (không đổi cảnh 3D).

### 7.7 Thư viện mới
Không.

### 7.8 Chỗ dễ sai
- Xây đều: cấp thấp nhất tính trên mọi lô trong khu; khách sạn (5) cũng là cấp; lô cấp 5 không chặn lô khác lên 5.
- Lên khách sạn: trả 4 nhà về kho trước khi xét kho nhà của lần xây sau.
- Kho là `uint8`: không bao giờ âm vì kiểm `no-houses`/`no-hotels` trước khi trừ.
- `levels` khoá chuỗi trong state, `Board` dùng khoá số: đổi đúng một chỗ trong `App.tsx`.
- `rentOf` thêm tham số `levels` có mặc định `{}`: test CN-04 giữ nguyên ý nghĩa.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại: `lotsIn()` và hằng số kho ở `packages/rules/src/board.ts`; `rentOf` ở `packages/rules/src/rent.ts`; `checkTurn`, `pendingDecision`, `handle`, `collectRent` ở `apps/server/src/GameRoom.ts:302`, `:310`; `Board` vẽ cấp 1–5 ở `apps/web/src/board/Board.tsx:17`; `Levels` ở `apps/web/src/board/Board.tsx:15`; lệnh `build` đã khai báo ở `packages/protocol/src/index.ts:23`.

```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/board.ts (Tile, BOARD, BUILD_COST), packages/rules/src/build.ts (mới), packages/rules/src/rent.ts (rentOf), packages/rules/src/index.ts, packages/protocol/src/index.ts (GameSnapshot, RentSnapshot, PROTOCOL_VERSION), apps/server/src/GameRoom.ts (messages, collectRent :310), apps/web/src/net/useGame.ts, apps/web/src/App.tsx:199, :219, :286
- Vùng ảnh hưởng: 11 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-01, CN-02, CN-03, CN-04, CN-16
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; BOARD và hằng số công trình; data-testid
- Contract: xử lý lệnh build, reason mới; GameSnapshot thêm levels, bank; RentSnapshot thêm level; PROTOCOL_VERSION 4 → 5
- Test sẽ chạy: packages/rules/src/board.test.ts, packages/rules/src/rent.test.ts, packages/rules/src/turn.test.ts, packages/rules/src/auction.test.ts, apps/web/e2e/two-players.spec.ts, apps/web/e2e/auction.spec.ts, apps/web/e2e/rent.spec.ts
- Đo bằng: graphify
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| `rentOf` thêm `levels` | `apps/server/src/GameRoom.ts:311` (`collectRent`), `packages/rules/src/rent.test.ts` | Vừa | Tham số có mặc định; test CN-04 chạy lại không sửa |
| Thêm `houseRent` vào kiểu `Tile` lô | `apps/web/src/App.tsx`, `apps/web/src/board/Board.tsx:2`, `apps/web/src/board/layout.ts:1`, `apps/server/src/GameRoom.ts:3` | Vừa | Trường thêm; `pnpm typecheck` |
| Bàn 3D theo máy chủ khi đang chơi | `apps/web/src/App.tsx:199`, `:219`, `:286` | Vừa | "Xem thử nhà" vẫn dùng được trước khi vào ván; kiểm tay AC-04 |
| Kho chung và xây đều | `apps/server/src/GameRoom.ts` | Vừa | Luật trong hàm thuần `checkBuild`, máy chủ chỉ áp kết quả |

## 9. Lịch sử thay đổi
- 24-12-2026 (DY-16): bảng Xây nhà xếp theo khu. Sửa chữ ở AC-05 → AC-08; thêm AC-17, AC-18.
- 24-12-2026 (DY-15): AC-04 theo YC-63, 1–4 nhà con rồi khách sạn. Vẫn chờ kiểm tay trên hai trình duyệt.
- 23-12-2026 (DY-11): AC-04 theo YC-57, mỗi ô một nhà đổi hình theo cấp thay cho 4 khe.
- 21-12-2026: Tạo spec. Ba quyết định để mở (phí xây và thuê có nhà Q-01; khi nào xây và hết kho Q-08, Q-09; cách bấm xây) chốt với người dùng.
- 21-12-2026: Kết quả lúc hoàn tất. AC-01 → 03 bằng Unit; AC-04 kiểm tay trên hai trang Edge (cấp 1, 4, 5, xoay bàn). AC-09, 10, 13, 14 thấy qua hai client thật (`max-level`, dòng "Khách sạn" không có nút, `not-your-turn`, xây ở bước `roll` và `end`, gửi trùng `commandId`). Chưa ghi: AC-05, 07, 08 (chưa thấy chữ lý do trên nút; `uneven`, `not-enough-credits` đã đúng ở máy chủ), AC-06 (`need-district` chỉ kiểm ở hàm luật), AC-11 (chưa thử lô vô chủ), AC-12 (chưa gặp `auction-running` khi xây), AC-15 (thuê có nhà đúng bảng, ví dụ ô 07 có 4 nhà thu 400 CR, nhưng chưa gặp đúng ô 01 có 1 nhà), AC-16 (chưa tải lại trang khi có nhà).
- 23-12-2026 · DY-06: sửa AC-07 và BR-CN05-01 (phí xây Thượng Tầng 150 → 120).
- 23-12-2026: Kiểm nốt case còn trống. AC-05, AC-06, AC-07, AC-08, AC-11, AC-12, AC-15 bằng Unit (`apps/server/src/GameRoom.test.ts`). AC-16 trên trang thật với máy chủ thật.
- 24-12-2026 · DY-17, DY-19: thêm AC-19, AC-20, AC-21; sửa AC-01, AC-02, AC-03, AC-04, AC-07, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18; bỏ AC-05, AC-06, AC-08. Thêm mục 4.1.
- 24-12-2026 · sửa AC-13: bước `takeover`, `festival` trả lý do của bước đó, cho khớp CN-27/AC-08.
- 24-12-2026 · DY-26: thuê 3, 4 nhà và khách sạn giảm 25%; sửa AC-03, AC-18. Bảng giá: mục 6 của wiki.
