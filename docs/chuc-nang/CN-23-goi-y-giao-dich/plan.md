# CN-23 · Gợi ý giao dịch: Plan

> Spec: spec.md · Branch: feature/CN-23-goi-y-giao-dich · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Bảng giao dịch gợi ý cách đủ khu và điền sẵn đề nghị.

**Architecture:** `suggestTrades` trong `packages/rules`, web và mô phỏng cùng gọi. Máy chủ không đổi: đề nghị vẫn đi qua `proposeTrade` và `checkTrade`.

**Tech Stack:** TypeScript, React 19, Vitest, Playwright.

## Global Constraints
- Không đổi giao thức. Không tự gửi đề nghị.

## Review Focus
1. Điền gợi ý sang người khác không bị xoá phần "Lấy".
2. Gộp công thức không làm đổi kết quả mô phỏng.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/suggest.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/suggest.test.ts |
| AC-03 | Unit | P1.1 | packages/rules/src/suggest.test.ts |
| AC-04 | Unit | P1.1 | packages/rules/src/suggest.test.ts |

## Phase 1 · Phí xây và gợi ý

### Task P1.1: Luật gợi ý và phí xây
**Phủ:** AC-01, AC-02, AC-03, AC-04
- [x] **Bước 1:** `suggestTrades` và test; mô phỏng dùng chung; phí xây Thượng Tầng 120, chạy lại mô phỏng.

### Task P1.2: Giao diện
**Phủ:** AC-05, AC-06, AC-07
- [x] **Bước 1:** Dòng gợi ý, nút "Điền sẵn"; thử trên hai trang thật.
