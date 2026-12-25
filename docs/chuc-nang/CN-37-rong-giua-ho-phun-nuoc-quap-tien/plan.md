# CN-37 · Rồng giữa hồ phun nước, quắp tiền: Plan

> Spec: spec.md · Branch: feature/CN-37-rong-phun-nuoc · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Rồng tặng tiền mỗi 3 vòng, quắp tiền mỗi 5 vòng; bỏ tiền mặt ở màn Giao dịch.

**Architecture:** Luật thuần ở `packages/rules`; máy chủ gọi lúc sang vòng; web thêm thẻ báo và cảnh rồng giữa hồ.

**Tech Stack:** TypeScript, Colyseus 0.18, React 19, three r187, Vitest, Playwright

## Global Constraints
- Vòng 1: 50. Vòng chia hết cho 3: vòng × 10, trần 100. Vòng chia hết cho 5: quắp 100.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01, AC-02 | Unit | P1.1 | packages/rules/src/dragon.test.ts |
| AC-03 → AC-06 | Unit | P1.1 | apps/server/src/GameRoom.test.ts |
| AC-07 | E2E | P1.2 | apps/web/e2e/dragon.spec.ts |
| AC-08, AC-10 | Unit | P1.3 | apps/web/src/board-v2/dragonSwim.test.ts, apps/web/src/board/omens.test.ts |
| AC-09 | E2E | P1.3 | apps/web/e2e/dragon.spec.ts |

## Phạm vi ảnh hưởng
- Điểm sửa: `dragon.ts`, `protocol/index.ts`, `GameRoom.ts`, `sim/`, `Trade.tsx`, `Hud.tsx`, `omens.ts`, `dragonSwim.ts`, `dragonSpray.ts`
- CN bị ảnh hưởng: CN-02, CN-22, CN-25, CN-32, CN-34
- Vùng dùng chung: giao thức, `data-testid`
- Contract: `LogReason` thêm `spray`, `snatch`
- Test sẽ chạy: toàn bộ Vitest, toàn bộ E2E
- Đo bằng: Grep

## Phase 1 · Rồng giữa hồ

### Task P1.1: Luật, máy chủ, mô phỏng
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06

- [x] `sprayAt`, `snatchAt`, gọi lúc sang vòng; chọn mức bằng mô phỏng.

### Task P1.2: Bỏ tiền mặt ở màn Giao dịch
**Phủ:** AC-07

- [x] Giá riêng cho thẻ, gợi ý dồn phần chênh vào giá ô.

### Task P1.3: Thẻ báo và cảnh rồng
**Phủ:** AC-08, AC-09, AC-10

- [x] Rồng cuộn quanh cốc, cột nước, mưa; xem ảnh điện thoại và máy tính.
