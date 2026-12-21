# Quy tắc chung của các skill `qt-*`

Bản riêng của Bến Đèn, rút từ plugin `quy-trinh` 0.1.1 (github.com/datnt-dev-web/wf-claude). Đã bỏ phần giao việc: không TaskFlow, không story hay task con, không mã `TF-<id>`. Một người làm cùng Claude; người dùng vừa là chủ dự án (người đặt yêu cầu) vừa là người duyệt.

Mọi skill `/qt-*` đọc file này trước bước đầu tiên của mình. Mỗi quy tắc dưới đây áp dụng khi điều kiện của nó đúng.

## 1. Dòng đầu tiên
Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh Bến Đèn 1.0.0 · <tên skill>`.

## 2. Cấu hình dự án
- Đọc `.claude/quy-trinh.json` ở gốc repo (`git rev-parse --show-toplevel`).
- `baseBranch` là nhánh gốc. `commands` là các lệnh cài, typecheck, build, test, e2e. `automatedChecks` là các giá trị "Kiểm bằng" được kiểm tự động. `testFiles` là nơi đặt test và mẫu dòng todo.
- Khuôn tài liệu nằm ở `.claude/quy-trinh/mau/`. Lệnh soát AC: `node scripts/quy-trinh/soat-ac.mjs`. Tên branch: `node scripts/quy-trinh/ten-branch.mjs`.

## 3. Chế độ Thật / Demo
- Cờ chế độ là dòng `> Chế độ: Thật` hoặc `> Chế độ: Demo` ở đầu `docs/wiki.md`. Thiếu dòng này, hoặc chưa có wiki, thì coi là Thật.
- Skill làm theo cột của chế độ đó trong bảng ở mục "Chế độ" của skill.
- Chỉ người dùng được đổi chế độ. Chuyển Demo sang Thật làm theo `/qt-spec` mục 6.

## 4. Mã và tên
Thay cho mã `TF-<id>` của bản gốc, quy trình này dùng chính mã trong tài liệu:

| Mã | Là gì | Ở đâu |
| --- | --- | --- |
| `YC-xx` | Một ý yêu cầu của chủ dự án | Mục 3 của wiki |
| `CN-xx` | Một chức năng trọn vẹn, chơi thử được | Mục 4 của wiki; thư mục `docs/chuc-nang/CN-xx-<slug>/` |
| `BR-xx` | Quy tắc dùng cho nhiều CN | Mục 5 của wiki |
| `Q-xx` | Câu hỏi cho chủ dự án | Mục 7 của wiki |
| `DY-xx` | Một lần đổi yêu cầu (Đổi Yêu cầu) | Mục 10 của wiki |
| `AC-yy` | Case nghiệm thu của một CN | Bảng mục 3 của spec; tên test mang `CN-xx/AC-yy` |
| `P<n>.<m>` | Task trong plan | `plan.md` |

- Mã không xóa, không đánh lại số. Mã mới đánh tiếp số lớn nhất đang có.
- **Branch** (lấy bằng `ten-branch.mjs`): làm một CN theo plan `feature/CN-xx-<slug>`; việc lẻ sửa lỗi `fix/<slug>`; việc lẻ khác `feature/<slug>`; tài liệu `docs/<slug>`.
- **Commit**: dòng đầu `CN-xx P1.2: <tóm tắt>` (làn Lớn), `CN-xx: <tóm tắt>` (làn Vừa, hoặc tài liệu của một CN), `fix: <tóm tắt>` / `feat: <tóm tắt>` / `docs: <tóm tắt>` (làn Nhỏ, tài liệu chung). Thân có dòng `Phủ: AC-02, AC-03` khi commit phủ AC, và dòng `Theo: DY-xx` khi làm theo một lần đổi yêu cầu.
- Branch mới tạo từ `baseBranch` đã cập nhật. Có remote thì `git fetch origin` rồi `git switch --no-track -c <branch> origin/<baseBranch>`; chưa có remote thì `git switch -c <branch> <baseBranch>`. Working tree còn thay đổi chưa commit thì hỏi người dùng xử lý trước khi đổi branch.

## 5. Commit, đưa vào nhánh gốc
- Trước khi commit: liệt kê file kèm tóm tắt thay đổi, rồi hỏi "Commit các file này vào `<branch>`?". Người dùng đồng ý mới commit. Commit chỉ gồm các file skill vừa tạo hoặc sửa.
- **Tài liệu** (`qt-wiki`, `qt-code-md`, `qt-spec`): làm trên branch `docs/<đợt>`. Xong đợt, người dùng duyệt thì đưa vào `baseBranch` như dưới. Spec phải có trên `baseBranch` trước khi `/qt-plan` dùng nó.
- **Đưa vào nhánh gốc**, không bao giờ tự làm khi chưa hỏi:
  - Repo có remote GitHub và `gh` chạy được: hỏi rồi `git push -u origin <branch>` và `gh pr create --base <baseBranch>`. Không merge PR.
  - Không có remote: tóm tắt nhánh (commit, lệnh kiểm đã chạy, kết quả), hỏi "Merge `<branch>` vào `<baseBranch>`?". Đồng ý thì `git switch <baseBranch>` rồi `git merge --no-ff <branch>`.
- Không sửa lịch sử đã đưa vào nhánh gốc. Không `--no-verify`.

## 6. Skill `superpowers`
- Chỉ gọi skill `superpowers` ở bước mà `SKILL.md` của skill đang chạy ghi rõ, và gọi bằng tên đầy đủ (`superpowers:<tên>`).
- Khi gọi, áp các điểm phủ lên ghi ngay tại bước đó. Mục "Khi dùng superpowers trong dự án này" trong `CLAUDE.md` ghi cùng các điểm đó.
- Không thấy skill `superpowers:<tên>`: dừng và báo "Thiếu plugin superpowers: chạy `claude plugin install superpowers@claude-plugins-official`, rồi mở lại phiên."
- Việc đồ hoạ, three.js, R3F, GLB, Blender: sau khi xếp làn, nạp skill `router` theo `CLAUDE.md` để chọn skill chuyên môn. Skill chuyên môn quyết định cách viết code, quy trình này quyết định thứ tự làm, test và commit.

## 7. Đo phạm vi ảnh hưởng (khi skill đang chạy ghi bước đo)
Cỡ của một việc đo bằng phạm vi ảnh hưởng, không bằng số dòng sửa: một dòng sửa trong `packages/protocol` hay `packages/rules` có thể làm hỏng cả web lẫn server. Skill `qt-code` dùng mục này để xếp làn, `qt-plan` để lập bản đồ file và chọn test hồi quy, `qt-spec` để điền mục 8 của spec.

1. **Công cụ.** Chạy `graphify --version`. Có lệnh thì dùng graphify. Không có thì dùng Grep theo tên symbol và đọc nơi gọi. Không tự cài công cụ. Không chạy `/graphify` đầy đủ: bước đọc tài liệu của nó gọi model, tốn token.
2. **Làm mới đồ thị.** Trước mỗi lần đo, chạy `graphify update .` ở gốc repo. Chạy trọn lệnh, không cắt output bằng `head`: lệnh bị ngắt giữa chừng thì không ghi đồ thị. Lệnh này chỉ đọc cấu trúc code, không gọi model. `graphify-out/` không commit (đã có trong `.gitignore`).
3. **Tìm điểm sửa.** Dùng `graphify query "<mô tả việc>"` và `graphify def <tên>`, rồi đọc đúng các dòng chúng trỏ tới. Điểm sửa là các file và hàm sẽ đổi.
4. **Đo.**
   - Mỗi file sẽ sửa: `graphify affected <file> --depth 2`.
   - Mỗi hàm sẽ đổi chữ ký hay hành vi: `graphify callers <file>:<tên> --depth 2`. Tính cả các dòng lệnh này báo "graph-miss" (rg thấy mà đồ thị thiếu). Lệnh báo "ambiguous" thì chạy lại với đúng `<file>:<tên>` nó liệt kê.
5. **Quy đổi.**
   - Đếm theo file, bỏ trùng.
   - File test trong kết quả thành danh sách "test sẽ chạy", không tính vào vùng ảnh hưởng.
   - Mỗi file còn lại gán vào một module theo bảng "Module ↔ chức năng" của `docs/code.md`. File không thuộc dòng nào tính là một module riêng, ghi "chưa có trong code.md".
   - CN bị ảnh hưởng lấy từ cột CN của các module đó.
   - Đối chiếu mục "Vùng dùng chung" của `docs/code.md` với điểm sửa và vùng ảnh hưởng.
   - Contract: việc có đổi dạng lệnh hay kết quả lệnh, state công khai (`GameSnapshot`, schema Colyseus), kiểu dùng chung trong `packages/protocol`, schema DB, hay quyền không. Đổi contract thì tăng `PROTOCOL_VERSION`.
6. **Kết quả.** Một khối đúng các dòng sau. Dòng nào không có gì thì ghi "không", không bỏ dòng:

```
Phạm vi ảnh hưởng
- Điểm sửa: <file:dòng, tên hàm>
- Vùng ảnh hưởng: <N> file, <M> module (<tên module>)
- CN bị ảnh hưởng: <CN-xx, …> / không
- Vùng dùng chung: <mục bị chạm> / không
- Contract: không đổi / đổi <gì>
- Test sẽ chạy: <file test> / không có
- Đo bằng: graphify / Grep
```

Đo bằng Grep thì kết quả kém chắc hơn đồ thị: nói rõ điều đó với người dùng.

## 8. Đổi yêu cầu và tình trạng CN
- **Mỗi lần chủ dự án đổi yêu cầu** (thêm, sửa, bỏ một YC đã có) là một mã `DY-xx` và một dòng ở mục 10 của wiki. Mã này dùng ở mọi chỗ: cột Nguồn và Trạng thái của YC, "Kiểm bằng" và mục 9 của spec, dòng `Theo: DY-xx` trong commit.
- Trả lời một Q-xx đúng phương án đề xuất đã ghi thì không phải đổi yêu cầu.
- **Tình trạng một CN** lấy từ repo, không ghi tay:

| Tình trạng | Dấu hiệu |
| --- | --- |
| `chưa spec` | Cột Spec của CN trong bảng chức năng trống |
| `đã spec` | Có spec, chưa có `plan.md` trên nhánh nào |
| `đang làm` | Có branch `feature/CN-xx-…` chứa `plan.md`, mà `git cat-file -e <baseBranch>:docs/chuc-nang/CN-xx-<slug>/plan.md` báo không có |
| `đã merge` | `plan.md` đã có trên `baseBranch` (plan vào nhánh gốc cùng code của CN) |

- "Kiểm bằng" của AC theo tình trạng:

| Tình trạng CN | AC thêm hoặc sửa | AC bỏ |
| --- | --- | --- |
| `chưa spec`, `đã spec`, `đang làm` | Giá trị thật theo mục Chế độ của `/qt-spec` | `Không (bỏ, DY-xx)` |
| `đã merge` | `Chờ (<giá trị>)`: lần làm tiếp theo của CN viết test rồi đổi thành giá trị đó | `Chờ (bỏ)`: lần làm tiếp gỡ test rồi đổi thành `Không (bỏ, DY-xx)` |
