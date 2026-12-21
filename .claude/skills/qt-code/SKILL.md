---
name: qt-code
description: "Làm việc code theo quy trình: xếp làn Nhỏ/Vừa/Lớn theo phạm vi ảnh hưởng, làm tiếp plan của một CN (test theo AC, commit theo task, soát AC), hoặc làm việc lẻ không cần plan (sửa lỗi, đổi nhỏ); cuối cùng tóm tắt và hỏi đưa vào nhánh gốc. Dùng khi người dùng nói làm tiếp, code tiếp, sửa lỗi, đổi nhỏ, hoặc nhắn CN-xx / P1.2."
argument-hint: "[CN-xx | P1.2 | mô tả việc lẻ]"
---

# Làm việc: xếp làn, test, code, đưa vào nhánh gốc

**Bước 0, làm trước mọi việc khác:** dùng tool Read đọc hết `.claude/quy-trinh/quy-tac-chung.md`. Câu trả lời đầu tiên bắt đầu bằng dòng `quy-trinh Bến Đèn 1.0.0 · qt-code`.

Skill này gọi các skill `superpowers` ở đúng các bước ghi dưới đây, với các điểm phủ lên ghi ngay tại bước đó. Việc đồ hoạ, three.js, R3F, GLB, Blender: nạp thêm `router` theo `CLAUDE.md` để có skill chuyên môn.

**Không tự đưa vào nhánh gốc**: merge hay mở PR chỉ sau khi người dùng đồng ý (quy tắc chung mục 5).

## Chế độ
| | Thật | Demo |
| --- | --- | --- |
| Làn Lớn | `superpowers:executing-plans` (kèm TDD, gỡ lỗi, review cả nhánh) | Tự làm từng task theo plan; không dùng `executing-plans`, `test-driven-development` |
| Thứ tự trong task | Test trước, thấy fail đúng lý do, rồi code | Code trước, test luồng chính sau; giá trị mong đợi vẫn lấy từ AC |
| Cuối phase | `pnpm typecheck`, test của phase | `pnpm typecheck`, `pnpm build` |
| Cuối CN | `pnpm test`, `pnpm e2e` khi CN có AC `E2E`, soát AC chặt, checklist kiểm tay | `pnpm test`, soát AC, chạy app với hai trình duyệt và đi tay luồng chính một lượt |

## 1. Xác định việc
- `$ARGUMENTS` là `CN-xx`: CN đó. `P<x>.<y>`: task đó trong `plan.md` của branch hiện tại.
- Trống, branch hiện tại là `feature/CN-xx-…` có `plan.md`: task đầu tiên còn bước `- [ ]`.
- Còn lại (mô tả lỗi, đổi nhỏ, câu tự do): việc lẻ.
- Việc làm theo một lần đổi yêu cầu (mục 10 của wiki có `DY-xx` mà việc tiếp trỏ tới CN này): ghi nhớ `DY-xx`.

## 2. Xếp làn
| Việc | Làn |
| --- | --- |
| CN có spec và `plan.md` | Lớn. Có spec mà chưa có plan thì dừng: "Gọi `/qt-plan CN-xx` trước." Chưa có spec thì: "Gọi `/qt-spec CN-xx` trước." |
| Việc lẻ | Đo rồi xếp theo bảng ba làn ở mục "Quy trình làm việc" của `CLAUDE.md` |

Việc lẻ:
- Đọc `docs/code.md`, và spec của CN liên quan nếu có (CN có module bị chạm).
- Đo theo quy tắc chung mục 7 (luôn `graphify update .` trước). Nói làn kèm khối "Phạm vi ảnh hưởng", rồi làm tiếp; người dùng phản đối thì đổi.
- Việc có `DY-xx`, hay spec có AC `Chờ (…)`: việc chạm hành vi mà AC mô tả, nên ít nhất là làn Vừa.
- Vượt dấu hiệu làn Vừa (hành vi mới, đổi contract, hơn 3 module, còn quyết định thiết kế để mở): dừng trước khi sửa code, không commit. Nêu dấu hiệu bị vượt kèm khối phạm vi, đề nghị chuyển sang làn Lớn (`/qt-wiki` nếu cần CN mới, `/qt-spec`, `/qt-plan`).
- Giữa chừng phải sửa thêm file ngoài điểm sửa đã đo: đo lại cho file đó. Vượt làn đang làm thì dừng như trên; phần đã sửa để nguyên, không commit thêm.

## 3. Làn Lớn
### 3.1 Branch và task
- Đứng trên branch `feature/CN-xx-…`. Working tree còn thay đổi của việc khác thì hỏi trước khi đổi branch.
- Đọc `plan.md`, spec và `docs/code.md`. Task cần làm: task được chỉ định, hoặc task đầu tiên còn bước `- [ ]`.

### 3.2 Chế độ Thật
Chạy plan bằng `superpowers:executing-plans`. Người dùng muốn mỗi task có người soát riêng thì dùng `superpowers:subagent-driven-development`. Các điểm phủ lên:
- Làm ngay trên branch của CN. Không tạo worktree.
- Mỗi task: thay dòng todo của các AC trong task bằng test thật, giá trị mong đợi lấy từ Then của AC; chạy, thấy fail đúng lý do; viết code; chạy lại cho pass.
- Commit: dòng đầu `CN-xx P1.2: <tóm tắt>`, thân `Phủ: AC-…` (và `Theo: DY-xx` nếu có). Đánh dấu các bước `- [x]` trong `plan.md` và commit cùng.
- Hết mỗi phase thì dừng (một lý do được dừng của `executing-plans`): chạy kiểm cuối phase theo bảng Chế độ, báo kết quả, hỏi làm tiếp phase sau không.
- Lượt review cả nhánh của `executing-plans` vẫn chạy, ở bước 3.4, trước soát AC chặt. Lượt review đối chiếu từng test mang mã AC với Then của AC đó: số CR, mã ô, `reason`, chữ hiển thị phải đúng như spec.
- Không dùng `finishing-a-development-branch`: xong thì sang bước 3.5.

### 3.3 Chế độ Demo
Tự làm từng task theo thứ tự trong plan, không gọi `executing-plans` và `test-driven-development`. Code trước, rồi test cho AC loại `Chính`. Lệnh cho kết quả lạ thì dùng `superpowers:systematic-debugging`; trước khi báo phase xong thì dùng `superpowers:verification-before-completion`. Commit, đánh dấu plan và dừng cuối phase như chế độ Thật.

### 3.4 Cuối CN
- Chế độ Thật: lượt review cả nhánh. Lỗi nặng thì sửa xong mới đi tiếp.
- AC còn ghi `Chờ (X)` mà đã có test: đổi "Kiểm bằng" thành `X`. AC `Chờ (bỏ)` đã gỡ test: đổi thành `Không (bỏ, DY-xx)`.
- Chạy lệnh cuối CN theo bảng Chế độ, rồi `node scripts/quy-trinh/soat-ac.mjs CN-xx` (chặt: còn todo là lỗi; còn dòng `CHỜ` thì chưa xong).
- Đi qua checklist kiểm tay của spec cùng người dùng (chế độ Demo: chạy `pnpm dev:server` và `pnpm dev:web`, mở hai tab `?name=…`, đi tay luồng chính). Có thể dùng `web-game-playtest` hoặc Playwright MCP để chụp bằng chứng.
- Ghi `Pass (<DD-MM-YYYY>)` vào cột Kết quả của spec cho từng AC đã kiểm (tự động hay tay).
- Thêm module mới thì sửa `docs/code.md`. Đổi lệnh, giao thức, quy ước thì sửa khối tay của `docs/code.md`. Commit `CN-xx: hoàn tất`.

### 3.5 Đưa vào nhánh gốc
Viết tóm tắt theo `.claude/quy-trinh/mau/tom-tat-nhanh.md`, mục Truy vết dán nguyên văn `node scripts/quy-trinh/soat-ac.mjs --ma-tran CN-xx`. Rồi làm theo quy tắc chung mục 5 (PR nếu có remote GitHub, hỏi merge nếu không).

## 4. Làn Nhỏ, Vừa (việc lẻ)
1. Branch từ nhánh gốc: `node scripts/quy-trinh/ten-branch.mjs <fix|feature> "<tóm tắt việc>"` (làn Vừa chạm một CN thì thêm `CN-xx` sau tiền tố). Working tree còn thay đổi chưa commit thì hỏi trước.
2. Lỗi: tìm nguyên nhân gốc bằng `superpowers:systematic-debugging` trước khi sửa.
3. Test, chế độ Thật (`superpowers:test-driven-development`):
   - Nhỏ, sửa lỗi: một test tái hiện, đặt tên theo hành vi (không mang mã AC), chạy thấy fail rồi mới sửa.
   - Nhỏ, đổi chữ, giao diện, cấu hình, mô hình: không bắt viết test mới; chạy lệnh kiểm của dự án.
   - Vừa: test mang mã AC (`CN-xx/AC-yy: …`), thấy fail trước khi sửa. AC chưa có thì thêm vào bảng của spec trước (đánh tiếp số, "Kiểm bằng" là giá trị thật) và một dòng ở mục 9.
   - Theo lần đổi: AC `Chờ (X)` đổi thành X và có test thấy fail trước; AC `Chờ (bỏ)` thì gỡ test rồi ghi `Không (bỏ, DY-xx)`.
4. Chế độ Demo: chỉ viết test khi việc chạm một AC loại `Chính`; còn lại chạy app và đi tay đúng luồng bị lỗi. Code trước, test sau.
5. Chạy `pnpm typecheck` và `pnpm test`. Làn Vừa chạy thêm "test sẽ chạy" của khối phạm vi, và `node scripts/quy-trinh/soat-ac.mjs CN-xx` khi chạm AC. Sửa một mục của "Vùng dùng chung" thì hỏi người dùng trước khi sửa. Trước khi báo xong: `superpowers:verification-before-completion`.
6. Commit theo quy tắc chung mục 4: Nhỏ `fix: …` / `feat: …`; Vừa `CN-xx: …` thân `Phủ: AC-yy`; theo lần đổi thêm `Theo: DY-xx`. Thêm module mới thì sửa `docs/code.md`.
7. Đưa vào nhánh gốc: tóm tắt theo `.claude/quy-trinh/mau/tom-tat-nhanh.md` (làn Vừa chạm AC thì có mục Truy vết), rồi quy tắc chung mục 5.

## 5. Góp ý review và CI
- Người dùng dán góp ý, hoặc PR có góp ý chưa xử lý (`gh pr view --comments`): dùng `superpowers:receiving-code-review` để kiểm từng ý với code và spec trước khi sửa. Ý trái với spec thì nêu ra kèm lý do, không sửa theo.
- CI đỏ: đọc log (`gh pr checks`, `gh run view --log-failed`), tìm nguyên nhân bằng `superpowers:systematic-debugging`.
- Mỗi lần sửa là một commit mới. Không sửa lịch sử đã push.
