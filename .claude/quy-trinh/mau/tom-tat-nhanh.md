<!--
Tóm tắt một nhánh trước khi đưa vào nhánh gốc: thân PR (có remote GitHub) hoặc tin hỏi merge (không có remote).
Tiêu đề: `CN-xx <Tên chức năng>` (làn Lớn) · `CN-xx: <tóm tắt>` (làn Vừa) · `fix: <tóm tắt>` / `feat: <tóm tắt>` (làn Nhỏ).
Bỏ mục không áp dụng.
-->
Nhánh: `<branch>` · Làn: Nhỏ / Vừa / Lớn · Chế độ: Thật / Demo

## Việc
<Làn Lớn: CN-xx · <Tên>, spec `docs/chuc-nang/CN-xx-<slug>/spec.md`, plan `plan.md`.
Làn Nhỏ, Vừa: một câu về việc; sửa lỗi thì nguyên nhân gốc ở file:dòng nào.>

## Phạm vi ảnh hưởng
<Khối "Phạm vi ảnh hưởng" đã đo khi xếp làn; đo lại nếu đã sửa thêm file.>

## Đã sửa
- `<file>`: <đổi gì, vì sao>

## Truy vết
<Làn Lớn, và làn Vừa có chạm AC: dán nguyên văn kết quả `node scripts/quy-trinh/soat-ac.mjs --ma-tran CN-xx`.>

## AC đã thêm hoặc sửa
<Làn Vừa: các dòng AC trong spec đã thêm hoặc sửa, và dòng mục 9 đi kèm.>

## Kiểm tay
- AC-xx: <các bước đã làm, kết quả> (chế độ Demo: một lượt đi tay luồng chính với hai trình duyệt)

## Lệnh đã chạy
| Lệnh | Kết quả |
| --- | --- |
| `pnpm typecheck` | xanh |
| `pnpm test` | <số test> pass |
| `node scripts/quy-trinh/soat-ac.mjs CN-xx` | Soát AC: 1 CN, đạt |

## `docs/code.md`
Có đổi / Không đổi (<module mới nếu có>)
