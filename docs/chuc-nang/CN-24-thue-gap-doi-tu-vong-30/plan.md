# CN-24 · Thuê gấp đôi từ vòng 30: Plan

> Spec: spec.md · Branch: feature/CN-24-thue-gap-doi-tu-vong-30 · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Hiện số vòng; từ vòng 30 thuê gấp đôi, có báo trước.

**Architecture:** Luật thuần trong `packages/rules`; máy chủ giữ `round` trong state công khai; web và mô phỏng gọi cùng hàm thuê.

**Tech Stack:** TypeScript, Colyseus 0.18, React 19, Vitest, Playwright.

## Global Constraints
- Máy chủ tính vòng và thuê; web chỉ hiển thị. Bản lưu cũ vẫn đọc được.

## Review Focus
1. Vòng không tăng thừa hay thiếu khi có người bị loại.
2. Hoàn tác khi ghi lỗi đưa cả số vòng về đúng, kể cả với bản lưu cũ.
3. Bảng thông tin ô và khoản thu thật cùng một số.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/rent.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/turn.test.ts |
| AC-03 | Unit | P1.1 | packages/rules/src/info.test.ts |
| AC-04 | Unit | P1.2 | apps/server/src/save.test.ts |
| AC-05 | Unit | P1.2 | apps/server/src/sim/sim.test.ts |
| AC-06 | E2E | P1.3 | apps/web/e2e/two-players.spec.ts |
| AC-09 | Unit | P1.2 | apps/server/src/lobby.test.ts |

## Phase 1 · Luật, máy chủ, giao diện

### Task P1.1: Luật thuê theo vòng
**Phủ:** AC-01, AC-02, AC-03
- [x] **Bước 1:** `rentFactor`, `rentOf`, `startsNewRound`, `tileInfo` và test.

### Task P1.2: Máy chủ, bản lưu, mô phỏng
**Phủ:** AC-04, AC-05, AC-09
- [x] **Bước 1:** `round`, `lastRent.late`, tăng vòng, `savedRound`; mô phỏng theo luật mới, chạy lại số liệu.

### Task P1.3: Giao diện
**Phủ:** AC-06, AC-07, AC-08
- [x] **Bước 1:** Dòng vòng, ghi chú thuê, bảng thông tin ô; e2e; thử tay ván ở vòng 29 sang 30.

## Phase 2 · Chỉnh dòng tiền, màn Luật chơi (DY-26)

### Task P2.1: Số mới trong luật và màn đọc luật
**Phủ:** AC-01, AC-03, AC-05

Làm chung nhánh với phần sửa của CN-02, 05, 07, 08, 13, 15, 20, 22, 25, 26.
- [x] **Bước 1:** `board.ts`, `turn.ts`, `rent.ts`, `debt.ts`, `cards.ts` và test theo Then mới.
- [x] **Bước 2:** `apps/web/src/Rules.tsx`: mọi con số đọc từ `packages/rules`.
- [x] **Bước 3:** Chạy lại mô phỏng, cập nhật `docs/can-bang-kinh-te.md`.
