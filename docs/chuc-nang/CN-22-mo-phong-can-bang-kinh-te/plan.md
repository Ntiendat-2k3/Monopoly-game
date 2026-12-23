# CN-22 · Mô phỏng cân bằng kinh tế: Plan

> Spec: spec.md · Branch: feature/CN-22-mo-phong-can-bang-kinh-te · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** `pnpm mo-phong` cho máy tự chơi hàng nghìn ván và in báo cáo cân bằng.

**Architecture:** `apps/server/src/sim/` chỉ dùng hàm luật của `packages/rules`. Không chạm máy chủ game.

**Tech Stack:** TypeScript, tsx, Vitest.

## Global Constraints
- Không sửa luật, giá, giao thức. Không thêm thư viện.

## Review Focus
1. Sổ tiền và kho nhà khớp sau mỗi lượt.
2. Bảng giá thử không rò ra ngoài lần chạy.
3. Ván dừng ngay khi còn một người, kể cả đang được tung tiếp.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | apps/server/src/sim/sim.test.ts |
| AC-02 | Unit | P1.1 | apps/server/src/sim/sim.test.ts |
| AC-03 | Unit | P1.1 | apps/server/src/sim/sim.test.ts |
| AC-04 | Unit | P1.1 | apps/server/src/sim/sim.test.ts |

## Phase 1 · Công cụ và báo cáo

### Task P1.1: Ván máy chơi và thử mức giá
**Phủ:** AC-01, AC-02, AC-03, AC-04
- [x] **Bước 1:** `simulate`, `withTweaks` và test.

### Task P1.2: Lệnh và báo cáo
**Phủ:** AC-05, AC-06, AC-07
- [x] **Bước 1:** `report`, `run`; chạy các kịch bản; viết `docs/can-bang-kinh-te.md`.
