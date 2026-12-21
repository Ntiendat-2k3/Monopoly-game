# CN-xx · <Tên chức năng>: Plan

> Spec: spec.md · Branch: feature/CN-xx-<slug> · Chế độ: Thật / Demo
> Thực hiện bằng /qt-code

<!--
Khuôn này phủ lên superpowers:writing-plans. Giữ cách viết của writing-plans (bản đồ file,
Interfaces, mỗi bước một việc kiểm được, tự soát), với các điểm sau:
- Tối đa 6 phase. Mỗi phase là một phần chạy được và kiểm được. Tiêu đề phase: `## Phase <n> · <tên>`.
- Tiêu đề task: `### Task P<phase>.<n>: <việc>`. Chữ "Task" giữ tiếng Anh, vì script của superpowers
  và lệnh soát AC chỉ nhận dạng này. Ngay dưới tiêu đề là dòng `**Phủ:** AC-…` (task không phủ AC
  nào thì ghi `**Phủ:** —`).
- Chế độ Thật: bước viết test (thay dòng todo của AC bằng test thật) đứng trước bước viết code.
  Chế độ Demo: viết code trước, cuối phase chạy typecheck và build; test chỉ cho AC loại `Chính`, viết sau.
- Giá trị mong đợi trong test lấy từ cột Then của spec, không lấy từ code.
- Không có đoạn hỏi chọn cách thực hiện ở cuối: bước sau luôn là /qt-code.
-->

**Goal:** <một câu: xong plan này thì CN-xx làm được gì>

**Architecture:** <2–3 câu: cách làm, theo spec mục 7 và docs/code.md>

**Tech Stack:** <thư viện, công cụ chính>

## Global Constraints
- <ràng buộc chép nguyên giá trị từ spec và CLAUDE.md: số CR, mã ô, `reason`, chữ hiển thị, giới hạn>

## Review Focus
1. <đầu vào hay tình huống spec ngụ ý nhưng chưa task nào test, và hành vi người chơi mong đợi>

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/<file>.test.ts |
| AC-04 | E2E | P2.1 | apps/web/e2e/<file>.spec.ts |

## Phase 1 · <tên phase>

### Task P1.1: <việc>
**Phủ:** AC-01

**Files:**
- Sửa: `<đường dẫn>`
- Mới: `<đường dẫn>`
- Test: `<đường dẫn file test>`

**Interfaces:**
- Dùng: <hàm, kiểu từ task trước, ghi đúng chữ ký>
- Tạo ra: <hàm, kiểu task sau sẽ dùng, ghi đúng chữ ký>

- [ ] **Bước 1: Viết test hỏng.** Thay dòng `it.todo('CN-xx/AC-01: …')` bằng test thật, giá trị mong đợi lấy từ Then của AC-01:

```ts
it('CN-xx/AC-01: <Then rút gọn>', () => {
  // gọi đúng thứ AC mô tả, so với giá trị trong cột Then
})
```

- [ ] **Bước 2: Chạy, thấy fail.** Lệnh: `pnpm --filter @benden/rules exec vitest run <file>`. Mong đợi: FAIL vì <lý do>.
- [ ] **Bước 3: Viết code.** `<chữ ký hàm>` trong `<file>`.
- [ ] **Bước 4: Chạy, thấy pass.** Lệnh: `<lệnh>`. Mong đợi: PASS.
- [ ] **Bước 5: Commit.** `CN-xx P1.1: <tóm tắt>`, thân có dòng `Phủ: AC-01`.

### Task P1.2: <việc> (bản chế độ Demo)
**Phủ:** AC-02

**Files:**
- Sửa: `<đường dẫn>`
- Test: `<đường dẫn file test>` (chỉ khi AC-02 là AC loại `Chính`)

- [ ] **Bước 1: Viết code.** `<chữ ký hàm>` trong `<file>`.
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [ ] **Bước 3: Viết test luồng chính.** Thay dòng todo của AC-02 bằng test thật, giá trị lấy từ Then của AC-02.
- [ ] **Bước 4: Chạy, thấy pass.** Lệnh: `<lệnh>`. Mong đợi: PASS.
- [ ] **Bước 5: Commit.** `CN-xx P1.2: <tóm tắt>`, thân có dòng `Phủ: AC-02`.

## Phase 2 · <tên phase>

### Task P2.1: <việc>
**Phủ:** AC-04

…

## Phạm vi ảnh hưởng
<Khối "Phạm vi ảnh hưởng" theo quy tắc chung mục 7.>

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
