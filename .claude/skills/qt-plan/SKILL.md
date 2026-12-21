---
name: qt-plan
description: "Lập plan cho một chức năng CN-xx đã có spec trên nhánh gốc: tạo branch feature/CN-xx, viết plan.md theo khuôn (tối đa 6 phase, task phủ AC), sinh khung test todo cho các AC, soát AC. Dùng khi bắt đầu làm một CN, hoặc thêm phase sau một lần đổi yêu cầu."
argument-hint: "CN-xx"
---

# Lập plan cho một chức năng

**Bước 0, làm trước mọi việc khác:** dùng tool Read đọc hết `.claude/quy-trinh/quy-tac-chung.md`. Câu trả lời đầu tiên bắt đầu bằng dòng `quy-trinh Bến Đèn 1.0.0 · qt-plan`.

Skill này gọi `superpowers:writing-plans` ở bước 3, với các điểm phủ lên ghi ngay tại bước đó.

## Chế độ
| | Thật | Demo |
| --- | --- | --- |
| Thứ tự bước trong task | Test trước (thấy fail), rồi code | Code trước, rồi test |
| AC có khung test | Mọi AC có "Kiểm bằng" thuộc `automatedChecks` | Chỉ AC loại `Chính` có "Kiểm bằng" thuộc `automatedChecks` |
| Kiểm cuối phase | `pnpm typecheck` và test của phase | `pnpm typecheck` và `pnpm build` |

## 1. Đọc spec
- Mã CN lấy từ `$ARGUMENTS`. Không có thì lấy từ tên branch hiện tại (`feature/CN-xx-…`); vẫn không có thì hỏi.
- Tìm spec: cột Spec của CN trong `docs/wiki.md`. Trống thì dừng: "CN-xx chưa có spec: gọi `/qt-spec CN-xx` trước."
- Spec phải có trên nhánh gốc: `git show <baseBranch>:docs/chuc-nang/CN-xx-<slug>/spec.md` (có remote thì `git fetch origin` và dùng `origin/<baseBranch>`). Lệnh lỗi thì dừng: "Spec chưa vào `<baseBranch>`: đưa branch tài liệu vào nhánh gốc trước."
- Mục 10 của wiki có `DY-xx` chạm CN này mà spec trên nhánh gốc đã có dòng `DY-xx` ở mục 9: plan làm theo lần đổi đó. Ghi nhớ `DY-xx` cho bước 3 và 9.
- CN phụ thuộc chưa `đã merge`: nhắc tên và tình trạng của chúng, nhưng không chặn.
- Đọc spec (bản trên nhánh gốc), `docs/code.md`, các BR ở mục 5 của wiki, và chế độ theo quy tắc chung mục 3.

## 2. Branch
- Tên: `node scripts/quy-trinh/ten-branch.mjs feature CN-xx "<Tên CN>"`.
- Branch đã có (gọi lại, hoặc sau đổi yêu cầu): `git switch <branch>`; có `DY-xx` thì thêm `git merge <baseBranch>` để lấy spec mới, xung đột thì dừng và báo.
- Chưa có: tạo từ nhánh gốc theo quy tắc chung mục 4.

## 3. Viết `plan.md`
Đường dẫn: `docs/chuc-nang/CN-xx-<slug>/plan.md`, cùng thư mục với spec.

**Đã có `plan.md`:** không viết lại. So plan với spec:
- AC kiểm tự động chưa có task nào trong bảng "Phủ AC" thì thêm task cho nó.
- Có `DY-xx`: đọc dòng `DY-xx` ở mục 9 của spec để biết AC thêm, sửa, bỏ. Thêm **một phase mới** gồm các task cho đúng các AC đó, không sửa phase đã có. AC sửa: task sửa test đang có cho khớp Then mới. AC thêm: task như AC thường. AC ghi `Chờ (X)`: bước cuối của task đổi "Kiểm bằng" thành `X`. AC `Chờ (bỏ)`: task gỡ test mang mã đó rồi đổi thành `Không (bỏ, DY-xx)`.
- Sau đó sang bước 4.

**Chưa có `plan.md`:** gọi `superpowers:writing-plans` để viết, với các điểm phủ lên (mục "Khi dùng superpowers trong dự án này" của `CLAUDE.md` ghi cùng các điểm này):
- Lưu ở `docs/chuc-nang/CN-xx-<slug>/plan.md`. Không tạo file nào trong `docs/superpowers/`.
- Theo khuôn `.claude/quy-trinh/mau/plan.md`; câu "For agentic workers" đổi thành "Thực hiện bằng `/qt-code`".
- Chia **tối đa 6 phase**. Mỗi phase là một phần chạy được và kiểm được. Tiêu đề `## Phase <n> · <tên>`.
- Mỗi task có tiêu đề `### Task P<phase>.<n>: <việc>`, ngay dưới là dòng `**Phủ:** AC-…` (không phủ AC nào thì `**Phủ:** —`), rồi Files, Interfaces và các bước `- [ ]`.
- Thứ tự bước theo bảng Chế độ. Giá trị mong đợi trong test lấy từ cột Then của spec, không lấy từ code.
- Luật mới nằm trong `packages/rules` dưới dạng hàm thuần, test Vitest đặt cạnh file (`*.test.ts`). Lệnh qua mạng đi qua `packages/protocol` và room ở `apps/server`. Việc đồ hoạ thì task ghi rõ skill chuyên môn sẽ dùng (qua `router`).
- Bảng "Phủ AC": mỗi AC kiểm tự động có ít nhất một task. AC `Chờ (X)` tính như AC có "Kiểm bằng" là X. AC `Không (…)` không đưa vào. AC kiểm tay ghi "kiểm tay cuối CN".
- Đo phạm vi ảnh hưởng theo quy tắc chung mục 7 cho các file plan sẽ sửa. Test của module khác trong vùng ảnh hưởng đưa vào bước kiểm cuối phase chạm module đó. Khối kết quả ghi vào mục "Phạm vi ảnh hưởng" của plan.
- Global Constraints chép nguyên giá trị từ spec. Review Focus theo `writing-plans`. Mục nào cần test mà chưa có AC thì thêm AC vào bảng của spec (đánh tiếp số) và một dòng ở mục 9 `- <DD-MM-YYYY>: thêm AC-yy (Review Focus khi lập plan)`, rồi mới cho task test AC đó. Không viết test không mang mã AC.
- Bỏ đoạn hỏi chọn cách thực hiện ở cuối `writing-plans`: bước sau luôn là `/qt-code`.

## 4. Tự soát, trình người dùng
- Tự soát theo `writing-plans`, kiểm thêm: mỗi AC kiểm tự động có task; mọi file trong khối Files có thật, hoặc là file mới đặt đúng quy ước của `docs/code.md`; không quá 6 phase.
- Trình tóm tắt: số phase, mỗi phase một dòng (tên, các task, AC phủ), khối "Phạm vi ảnh hưởng", AC thêm vào spec (nếu có). Hỏi người dùng có duyệt plan không. Sửa thì sửa rồi trình lại.

## 5. Khung test
- Với mỗi AC có khung test theo bảng Chế độ (kể cả `Chờ (X)`), mà chưa có test mang `CN-xx/AC-yy`: thêm một dòng theo mẫu `testFiles[].todo` của `.claude/quy-trinh.json`, thay `{name}` bằng `CN-xx/AC-yy: <Then rút gọn>`. Vitest: `it.todo('…')` trong `describe` của file; Playwright: `test.fixme('…', async () => {})`.
- Thêm vào file test mà task phủ AC đó ghi ở khối Files. File chưa có thì tạo, đường dẫn khớp `glob` của mẫu, phần import chép theo một file test cùng loại đã có.
- AC sửa đã có test: không thêm todo, task ở bước 3 sửa test đó.

## 6. Soát
Chạy `node scripts/quy-trinh/soat-ac.mjs --plan CN-xx` (todo tính là đã phủ). Phải thoát 0, không có dòng `THIẾU`, `THỪA`, `ĐÃ BỎ`, `YC THIẾU`, `YC CŨ`; dòng `CHỜ` là nhắc. Chạy thêm `pnpm test` để chắc khung test không làm hỏng bộ test. Có lỗi thì sửa rồi chạy lại.

## 7. Commit
- Liệt kê file (plan, khung test, spec nếu đã thêm AC) kèm tóm tắt, rồi hỏi "Commit các file này vào `<branch>`?".
- Đồng ý thì commit `CN-xx: lập plan` (gọi lại: `CN-xx: cập nhật plan`), thân thêm `Theo: DY-xx` nếu có.
- Báo: branch, số phase, số dòng todo, kết quả soát. Bước sau: `/qt-code` để làm task đầu tiên.
