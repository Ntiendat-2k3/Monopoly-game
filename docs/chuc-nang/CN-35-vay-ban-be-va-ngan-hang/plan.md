# CN-35 · Vay bạn bè và ngân hàng: Plan

> Spec: spec.md · Branch: feature/CN-35-vay-ban-be-va-ngan-hang · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Vay bạn, vay ngân hàng, xin khất và năn nỉ tiền thuê, có sổ nợ cả bàn cùng thấy.

**Architecture:** Luật thuần ở `loan.ts`; máy chủ giữ sổ nợ và dùng chung chỗ đề nghị của giao dịch; web thêm bảng Vay nợ.

**Tech Stack:** TypeScript, Colyseus 0.18, React 19, Vitest, Playwright

## Global Constraints
- Lãi 0, 10, 20, 50%; hạn 3, 5, 8 vòng; ngân hàng 20%, 5 vòng, trần 500; khất 1 lần, 2 vòng; thuê ghi nợ 5 vòng không lãi.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 → AC-06 | Unit | P1.1 | packages/rules/src/loan.test.ts |
| AC-07 → AC-20 | Unit | P1.2 | apps/server/src/GameRoom.test.ts |
| AC-21 | Unit | P1.2 | apps/server/src/save.test.ts |
| AC-22 → AC-25 | E2E | P1.3 | apps/web/e2e/loan.spec.ts |

## Phạm vi ảnh hưởng
- Điểm sửa: `loan.ts`, `protocol/index.ts`, `state.ts`, `save.ts`, `GameRoom.ts`, `sim/`, `Loans.tsx`, `Land.tsx`, `Game.tsx`, `Trade.tsx`, `Hud.tsx`
- CN bị ảnh hưởng: CN-08, CN-09, CN-10, CN-13, CN-22, CN-25, CN-28
- Vùng dùng chung: giao thức, state, `data-testid`
- Contract: 5 lệnh mới, `loans`, trường mới trong `trade`, `debt`
- Test sẽ chạy: toàn bộ Vitest, toàn bộ E2E
- Đo bằng: Grep

## Phase 1 · Vay nợ

### Task P1.1: Luật vay và mô phỏng
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06

- [x] `loan.ts`; vay trong `sim/game.ts`; chạy mô phỏng 2, 3, 4 người rồi chốt số.

### Task P1.2: Giao thức, máy chủ, bản lưu
**Phủ:** AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20, AC-21

- [x] Sổ nợ, đầu lượt tự trừ, đề nghị vay, khất, năn nỉ.
- [x] Test.

### Task P1.3: Bảng Vay nợ, bảng Thiếu tiền, Luật chơi
**Phủ:** AC-22, AC-23, AC-24, AC-25

- [x] `Loans.tsx`, hàng nút trong bảng Thiếu tiền, thẻ báo, nhật ký, Luật chơi.
- [x] Test, so ảnh dọc, ngang và máy tính.
