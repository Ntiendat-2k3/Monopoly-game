---
name: qt-spec
description: "Viết spec cho một hoặc nhiều chức năng CN-xx trong wiki: bảng case nghiệm thu AC có cột Kiểm bằng, quy tắc riêng, thiết kế kỹ thuật theo code.md, phạm vi ảnh hưởng. Dùng trước khi làm một CN, khi sửa spec theo một lần đổi yêu cầu, hoặc khi chuyển một CN từ Demo sang Thật."
argument-hint: "CN-xx [CN-yy …]"
---

# Spec của chức năng

**Bước 0, làm trước mọi việc khác:** dùng tool Read đọc hết `.claude/quy-trinh/quy-tac-chung.md`. Câu trả lời đầu tiên bắt đầu bằng dòng `quy-trinh Bến Đèn 1.0.0 · qt-spec`. Sau đó làm các bước dưới đây, lần lượt cho từng CN trong `$ARGUMENTS`.

Đầu ra là `docs/chuc-nang/CN-xx-<slug>/spec.md` theo khuôn `.claude/quy-trinh/mau/spec.md`. Bảng case nghiệm thu là phần quan trọng nhất: test chỉ sinh từ bảng này, và lệnh soát AC đọc nó. Tiêu đề bảng giữ đúng nguyên văn:

```
| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
```

## Chế độ
| | Thật | Demo |
| --- | --- | --- |
| Số AC | Đủ: luồng chính, từng ngoại lệ, từng người không được phép, trạng thái mất kết nối / đang chờ / lỗi | Vẫn đủ như Thật, mỗi AC một dòng ngắn: AC là nguồn sinh test khi chuyển sang Thật |
| "Kiểm bằng" | Theo bảng "Test theo rủi ro" trong chú thích mục 3 của khuôn | AC loại `Chính`: `Unit` (ưu tiên) hoặc `E2E`. Mọi AC khác: `Không (Demo)`, kể cả AC rủi ro cao |

## 1. Chuẩn bị
- Branch tài liệu theo quy tắc chung mục 5 (`docs/<đợt>`). CN `đang làm` hay `đã merge` thì vẫn sửa spec trên branch tài liệu, không sửa trên branch code.
- Tìm dòng của CN trong bảng chức năng của `docs/wiki.md`. Không có thì báo người dùng và bỏ qua CN này.
- Đọc: YC nguồn, BR chung và vai trò trong wiki; các Q-xx đang chặn CN; `docs/code.md`; spec của các CN mà CN này phụ thuộc; code ở những chỗ CN sẽ chạm.
- Thư mục: `docs/chuc-nang/CN-xx-<slug>/`, với `<slug>` là kết quả của `node scripts/quy-trinh/ten-branch.mjs slug "<Tên CN trong wiki>"`.
- Spec đã có: sửa spec đó, không tạo file mới. Ghi một dòng vào mục 9. Mục 10 của wiki có dòng DY chạm CN này mà mục 9 của spec chưa có mã đó: làm theo bước 7.
- Thấy CN cần một CN khác mà cột Phụ thuộc trong wiki chưa ghi: sửa cột đó và nêu khi trình.

## 2. Bảng case nghiệm thu (mục 3)
- Mỗi AC có cột Nguồn: YC-xx, BR-xx, "Wiki mục Vai trò", Q-xx, hoặc `[Suy luận]`. YC ghi ở Nguồn phải đang hiệu lực; mỗi YC hiệu lực trong cột YC nguồn của CN có ít nhất một AC ghi nó.
- Then ghi giá trị cụ thể kiểm được: số CR, mã ô, `reason` của `commandResult`, chữ hiển thị nguyên văn, `data-testid`. Test lấy giá trị mong đợi từ đây. Con số còn chờ Q-xx thì ghi giá trị đề xuất và `[Giả định] (chờ Q-xx)` ở mục 6.
- "Kiểm bằng" theo bảng ở mục Chế độ. Giá trị kiểm tự động phải nằm trong `automatedChecks` của `.claude/quy-trinh.json` (`Unit`, `E2E`). Loại chưa có công cụ test thì ghi `Tay`, kèm bước kiểm tay ngay dưới bảng.
- Mã AC đánh từ `AC-01`, liên tục.

## 3. Quyết định thiết kế còn để mở
Trước khi viết mục 7, xếp mỗi quyết định CN cần vào một trong ba loại:

| Loại | Là gì | Ví dụ | Ai chốt |
| --- | --- | --- | --- |
| **Phạm vi** | Thêm hành vi wiki không nêu cho CN này | Thêm hoàn tác lượt, thêm chat | Ghi vào "Không làm" ở mục 1 của spec, đề nghị thêm Q-xx vào wiki |
| **Quyết định để mở** | Cách làm một hành vi đã có trong wiki, mà cách đó đổi điều người chơi nhận được hay đổi chi phí, công cụ; và wiki, `docs/code.md`, code hiện có không chọn sẵn | Đấu giá chạy đồng hồ hay chờ đủ người; lưu ván bảng nào; thêm thư viện; cách hiện cấp nhà | Người dùng, qua `superpowers:brainstorming` |
| **Chi tiết kỹ thuật** | Làm theo quy ước đã có | Tên lệnh, tên hàm luật, chỗ đặt file, `reason` theo kiểu đang dùng | Claude tự chốt, ghi `(quyết định của Claude)` ở mục 6 |

- **Không có quyết định để mở:** viết thẳng mục 7, không gọi `brainstorming`. Ghi trong tin trình: "Không có quyết định thiết kế để mở."
- **Có:** gọi `superpowers:brainstorming` chỉ cho các quyết định đó, với các điểm phủ lên:
  - Chỉ bàn các quyết định đã liệt kê. Phạm vi và AC đã có, không hỏi lại.
  - Quyết định trùng một Q-xx chưa trả lời: nêu Q-xx đó. Chốt tạm thì ghi `[Giả định] (chờ Q-xx)` ở mục 6.
  - Kết quả ghi vào mục 7 của `spec.md` (cách đã chọn, và vì sao không chọn cách kia). Không tạo file trong `docs/superpowers/`.
  - Người dùng duyệt spec là xong. Không gọi `superpowers:writing-plans`: plan là việc của `/qt-plan`.

## 4. Viết spec
Theo khuôn, kèm các điều sau:
- Dòng `> Loại:` là `Gọn` khi có đủ mọi bằng chứng liệt kê trên dòng đó của khuôn; thiếu một điều thì `Đầy đủ`. Spec Gọn vẫn bắt buộc có bảng AC.
- Mục 8: đo phạm vi ảnh hưởng theo quy tắc chung mục 7 cho những file có sẵn mà CN sẽ sửa. Cột "Nơi bị ảnh hưởng" lấy `file:dòng` từ kết quả đo. Chạm vùng dùng chung của `docs/code.md` thì rủi ro ít nhất là Vừa.
- Điền cột Spec của CN trong bảng chức năng của wiki: `chuc-nang/CN-xx-<slug>/spec.md`.

## 5. Kiểm bảng AC
Chạy `node scripts/quy-trinh/soat-ac.mjs CN-xx`:
- Thoát 1, chỉ có các dòng `THIẾU`: đúng như mong đợi, vì chưa có test.
- Có `YC THIẾU` hoặc `YC CŨ`: bảng AC chưa khớp wiki. Thêm AC cho YC còn thiếu, sửa Nguồn khỏi YC đã thay hoặc đã bỏ, rồi chạy lại cho tới khi hết hai loại này.
- `ĐÃ BỎ`: AC đã bỏ mà còn test. Ghi AC đó là `Chờ (bỏ)` theo bước 7.
- Thoát 0: đúng khi CN không có AC nào kiểm tự động.
- Thoát 2: bảng AC hoặc tiêu đề cột sai. Sửa rồi chạy lại.

## 6. Chuyển một CN từ Demo sang Thật
Người dùng đã đổi cờ chế độ trong wiki thành `Thật` (hoặc bảo chuyển riêng CN này).
- Đổi mỗi AC `Không (Demo)` thành `Chờ (<giá trị theo bảng rủi ro>)`, ví dụ `Chờ (Unit)`.
- Không đổi các AC đã có giá trị tự động, không đánh số lại AC. Sửa dòng `Chế độ:` đầu spec.
- Ghi một dòng vào mục 9. Lần `/qt-code` tiếp theo của CN viết các test này rồi đổi `Chờ (X)` thành `X`.

## 7. Sửa spec theo một lần đổi yêu cầu
`DY-xx` lấy ở dòng của nó trong mục 10 của wiki.
1. Đọc dòng đó: YC thêm, sửa, bỏ. Xác định lại tình trạng CN theo quy tắc chung mục 8.
2. Sửa bảng AC. Không xóa dòng, không đánh lại số:
   - AC có Nguồn là YC bị sửa: sửa Given/When/Then cho khớp YC mới, đổi Nguồn sang YC mới, xóa ô Kết quả.
   - YC mới chưa có AC: thêm AC, đánh tiếp số.
   - AC chỉ phục vụ YC bị bỏ: bỏ AC đó.
3. "Kiểm bằng" của các AC vừa thêm, sửa, bỏ theo bảng cuối quy tắc chung mục 8.
4. Mục 9: `- <DD-MM-YYYY> · DY-xx: thêm AC-05, sửa AC-02, bỏ AC-03`.
5. Sửa cột "AC bị ảnh hưởng" của dòng `DY-xx` ở mục 10 trong wiki cho khớp đúng bước 4: lúc chạy `qt-wiki` cột này chỉ là dự đoán.
6. Kiểm theo bước 5: không còn `YC THIẾU`, `YC CŨ`.

## 8. Trình người dùng, rồi commit
Một tin, mỗi CN một khối:
- đường dẫn spec, loại (Đầy đủ / Gọn);
- số AC theo từng loại, số AC kiểm tự động / kiểm tay / `Không (Demo)`;
- các chỗ `(quyết định của Claude)` và `[Giả định]` để soát;
- quyết định thiết kế: đã chốt qua brainstorming, hoặc "Không có quyết định thiết kế để mở";
- kết quả lệnh soát AC;
- khi sửa theo đổi yêu cầu: AC thêm, sửa, bỏ kèm "Kiểm bằng" mới, và việc tiếp.

Rồi hỏi commit theo quy tắc chung mục 5, gồm các `spec.md` và `docs/wiki.md`. Message `CN-xx: spec <Tên>` (nhiều CN: `docs: spec CN-xx, CN-yy`). Bước kế: đưa branch tài liệu vào `baseBranch` (quy tắc chung mục 5), rồi `/qt-plan CN-xx`.
