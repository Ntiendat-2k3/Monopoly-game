---
name: qt-wiki
description: "Lập hoặc cập nhật wiki yêu cầu của dự án (docs/wiki.md): chế độ Demo/Thật, YC, bảng chức năng CN, quy tắc BR, câu hỏi Q-xx, lộ trình theo đợt, đổi yêu cầu DY-xx. Dùng khi có tài liệu yêu cầu hay thiết kế mới, khi người dùng đổi hoặc thêm yêu cầu, trả lời câu hỏi Q-xx, hoặc muốn sửa wiki."
argument-hint: "[file yêu cầu | lời yêu cầu mới]"
---

# Wiki yêu cầu của dự án

**Bước 0, làm trước mọi việc khác:** dùng tool Read đọc hết `.claude/quy-trinh/quy-tac-chung.md`. Câu trả lời đầu tiên bắt đầu bằng dòng `quy-trinh Bến Đèn 1.0.0 · qt-wiki`.

Skill này không gọi skill `superpowers` nào: nó phân tích yêu cầu và đặt câu hỏi, còn `brainstorming` tự dẫn sang plan.

Vai của bạn là BA. Người dùng là chủ dự án: quyết phạm vi, ưu tiên, chế độ. Câu hỏi nghiệp vụ còn mở thì **không chặn công việc**: ghi thành Q-xx trong wiki với phương án đề xuất, và đặt `[Giả định]` tạm.

Đầu ra là `docs/wiki.md` theo khuôn `.claude/quy-trinh/mau/wiki.md`. Giữ đúng thứ tự mục, và giữ đúng nguyên văn tiêu đề bảng YC và bảng chức năng, vì lệnh soát AC đọc hai bảng này:

```
| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |
| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec |
```

**Wiki chỉ chứa yêu cầu.** Cách chạy, cây thư mục, giao thức, quy ước code, xử lý sự cố thuộc `docs/code.md` (`/qt-code-md`). Thấy loại nội dung đó trong wiki thì chuyển sang `docs/code.md`, không xoá mất.

## 1. Đọc đầu vào
- Đầu vào là file trong `$ARGUMENTS`, hoặc lời trong tin nhắn. Mặc định của dự án này: `ThietKe-CoTyPhu-3D-Cypherpunk.md`, cùng các quyết định đã chốt trong `CLAUDE.md`. Đọc hết, không đọc lướt.
- Đọc `CLAUDE.md` và `docs/code.md` (nếu có) để biết những gì đã có code, tránh đặt CN làm lại thứ đã có.
- Đã có `docs/wiki.md` đúng khuôn (có bảng YC và bảng CN): chuyển sang bước 6.

## 2. Hỏi chế độ (chỉ khi lập wiki lần đầu)
Chưa có wiki đúng khuôn thì hỏi người dùng **một câu riêng**, trừ khi tin nhắn đã nói rõ "Demo" hay "Thật":

> Dự án này làm ở chế độ nào?
> - **Thật**: test đầy đủ theo từng case nghiệm thu AC.
> - **Demo**: làm nhanh, chỉ test luồng chính. Chuyển sang Thật sau được.

Không suy chế độ từ tài liệu: chữ "thử" hay "demo" trong tài liệu thường là một mốc trình diễn, ghi vào lộ trình. Ghi câu trả lời vào dòng `> Chế độ:` ở đầu wiki.

## 3. Branch tài liệu
Theo quy tắc chung mục 4 và 5: `docs/<đợt>`.

## 4. Phân tích
- **Không bịa nghiệp vụ.** Mỗi điều ghi vào wiki thuộc một trong ba loại: lời trong tài liệu (trích nguyên văn), `[Suy luận]` (bạn rút ra, có lý do), `[Giả định]` (tạm, luôn kèm một Q-xx).
- **YC** (mục 3): tách từng ý thành một YC. Một câu có thể thành nhiều YC; nhiều câu cùng một ý thì gộp. Mỗi YC ghi trích lời, nghĩa kỹ thuật, loại, độ rõ, Nguồn (`<tài liệu> · <ngày>`) và Trạng thái `Hiệu lực`.
- **Q-xx** (mục 7): mỗi chỗ Mơ hồ hoặc Thiếu thành một câu hỏi đóng, nêu 2–3 phương án và phương án đề xuất. Cột "Chặn CN" chỉ ghi các CN không làm được khi chưa có câu trả lời; câu hỏi mà phương án đề xuất dùng tạm được thì ghi `—`. Rà những điều hay bị bỏ sót: ai được làm gì, ở bước nào; con số (giá, tiền thuê, phí, giới hạn); hết giờ, mất mạng, đóng tab; bằng nhau, hết kho; điện thoại hay PC; lưu bao lâu; nhật ký.
- **CN** (mục 4): mỗi CN là một phần trọn vẹn người chơi thấy và kiểm được, gồm đủ các tầng (luật, máy chủ, giao diện), cỡ 2–8 ngày công.
  - Không tách theo tầng (không có CN "chỉ luật" hay "chỉ giao diện").
  - Quá 8 ngày thì tách theo luồng chơi. Dưới 2 ngày thì gộp vào CN gần nhất.
  - Phần đã có code trước khi áp quy trình thành một CN riêng, ghi rõ ở lộ trình.
  - Kiểm thử nằm trong từng CN; chỉ thêm CN kiểm thử riêng cho thứ xuyên nhiều CN (hiệu năng, thiết bị thật).
  - Cột Phụ thuộc ghi đủ. Cột Spec để trống.
- **BR** (mục 5): chỉ quy tắc dùng cho nhiều CN, kèm nguồn.
- **Lộ trình** (mục 8): nền móng trước; CN không phụ thuộc nhau thì ghi "làm song song được"; CN bị chặn bởi Q-xx vào dòng "Chờ xác nhận".

## 5. Tự rà trước khi trình
- [ ] Mọi YC hiệu lực thuộc ít nhất một CN, hoặc nằm ở "Không làm" kèm lý do. YC đã thay hoặc đã bỏ không còn trong cột YC nguồn.
- [ ] Mọi CN có YC nguồn.
- [ ] Mọi `[Giả định]` có Q-xx tương ứng.
- [ ] Phụ thuộc giữa các CN không tạo vòng.
- [ ] Tiêu đề hai bảng đúng nguyên văn ở trên; dòng `> Chế độ:` có giá trị `Thật` hoặc `Demo`.
- [ ] Không còn nội dung kỹ thuật (cách chạy, cấu trúc code, giao thức) trong wiki.

## 6. Cập nhật wiki đã có
- Mã YC, CN, BR, Q, DY đánh tiếp số cũ. Không xóa, không đánh lại số.
- Q đã có câu trả lời: điền cột Trả lời, bỏ các `[Giả định]` đã chốt, chuyển CN hết bị chặn ra khỏi dòng "Chờ xác nhận". Trả lời đúng phương án đề xuất thì không phải đổi yêu cầu.
- Lời mới thêm, sửa hay bỏ một YC đã có: làm theo 6a.
- Không đổi dòng `> Chế độ:` trong lúc cập nhật, trừ khi người dùng bảo.
- Ghi một dòng vào mục 9.

### 6a. Đổi yêu cầu
1. Mã lần đổi `DY-xx` đánh tiếp số trong mục 10.
2. **Sửa YC** (mục 3):
   - Thêm: YC mới, Nguồn `DY-xx · <kênh> · <DD-MM-YYYY>`, Trạng thái `Hiệu lực`.
   - Sửa: giữ dòng cũ, Trạng thái `Thay bởi YC-<mới> (DY-xx)`, rồi thêm YC mới như trên.
   - Bỏ: Trạng thái `Bỏ (DY-xx)`.
   - Cột YC nguồn của mục 4: YC sửa thì đổi sang YC mới; YC bỏ thì gỡ ra. CN không còn YC nào thì hỏi người dùng chuyển CN sang "Không làm" hay giữ.
3. **Lần theo**, cho mỗi CN có YC nguồn bị đổi:
   - Tình trạng CN theo quy tắc chung mục 8.
   - CN có spec: chạy `node scripts/quy-trinh/soat-ac.mjs --ma-tran CN-xx`, lấy các AC có cột Nguồn chứa YC bị đổi, cùng task và file test của chúng.
   - CN `đang làm` hoặc `đã merge`: đo phạm vi ảnh hưởng của các file code, test đó theo quy tắc chung mục 7. Dòng "CN bị ảnh hưởng" có thể kéo thêm CN khác: đưa cả chúng vào mục 10.
4. **Mục 10:** thêm một dòng `| DY-xx | <ngày> | "<lời>" | <YC thêm, sửa, bỏ> | <CN-xx · tình trạng>, … | <AC bị ảnh hưởng (dự đoán)> | <việc tiếp> |`.
5. **Việc tiếp theo tình trạng CN:**

| Tình trạng | Việc tiếp |
| --- | --- |
| `chưa spec` | Không cần gì; spec viết sau theo wiki mới |
| `đã spec` | `/qt-spec CN-xx` để sửa AC |
| `đang làm` | `/qt-spec CN-xx`, rồi trên branch của CN: `git merge <baseBranch>` và `/qt-plan CN-xx` thêm phase mới |
| `đã merge` | `/qt-spec CN-xx` (AC ghi `Chờ (…)`), rồi `/qt-code` theo làn đo được; làn Lớn thì `/qt-plan CN-xx` trước |

6. Không tự gọi `qt-spec`: báo ở bước 7.

## 7. Trình người dùng, rồi commit
Gửi một tin gồm:
- số YC, số CN, số Q-xx, và các CN đang bị chặn;
- 3 rủi ro lớn nhất;
- các Q-xx cần người dùng trả lời sớm nhất (chặn đợt gần nhất);
- bước kế: `/qt-code-md` nếu chưa có `docs/code.md`, rồi `/qt-spec CN-xx` cho các CN của đợt gần nhất không bị chặn;
- khi đổi yêu cầu: mã DY; YC thêm, sửa, bỏ; mỗi CN bị ảnh hưởng một dòng gồm tình trạng, AC, file test bị chạm, và việc tiếp;
- câu hỏi commit theo quy tắc chung mục 5. Đồng ý thì commit `docs: wiki <tóm tắt>` (đổi yêu cầu: `docs: wiki DY-xx <tóm tắt>`).
