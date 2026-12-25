# CN-36 · Lì xì, lá chỉ mặt, danh hiệu đối xử: Plan

> Spec: spec.md · Branch: feature/CN-36-li-xi-la-chi-mat-danh-hieu-doi-xu · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Lì xì, bốn lá chỉ mặt và bốn danh hiệu theo cách đối xử với nhau.

**Architecture:** Luật thuần ở `packages/rules`; máy chủ thêm bước `point` và lệnh `giveGift`; web thêm `Social.tsx`.

**Tech Stack:** TypeScript, Colyseus 0.18, React 19, Vitest, Playwright

## Global Constraints
- Lì xì 20, 50, 100, 200; bốn câu. Lá chỉ mặt 150, 150, 200 (chia đôi), 150. Danh hiệu từ 100, 100, 50 CR, 2 lần.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01, AC-02, AC-03 | Unit | P1.1 | packages/rules/src/{cards,ending,gift}.test.ts |
| AC-04 → AC-09 | Unit | P1.1 | apps/server/src/GameRoom.test.ts |
| AC-10 | Unit | P1.1 | apps/server/src/save.test.ts |
| AC-11, AC-12, AC-13 | E2E | P1.2 | apps/web/e2e/social.spec.ts |

## Phạm vi ảnh hưởng
- Điểm sửa: `cards.ts`, `gift.ts`, `ending.ts`, `bot.ts`, `protocol/index.ts`, `state.ts`, `log.ts`, `GameRoom.ts`, `sim/game.ts`, `Social.tsx`, `Game.tsx`, `Hud.tsx`, `text.ts`
- CN bị ảnh hưởng: CN-07, CN-13, CN-14, CN-15, CN-22, CN-28
- Vùng dùng chung: giao thức, state, `data-testid`
- Contract: lệnh `pointAt`, `giveGift`; bước `point`; `lastGift`, `lastCard.target`, số liệu từng người
- Test sẽ chạy: toàn bộ Vitest, toàn bộ E2E
- Đo bằng: Grep

## Phase 1 · Chơi với nhau

### Task P1.1: Luật, giao thức, máy chủ, mô phỏng
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10

- [x] Bốn lá, bước `point`, lì xì, số liệu danh hiệu.
- [x] Test, chạy lại mô phỏng.

### Task P1.2: Bảng chỉ mặt, bảng Lì xì, màn kết thúc
**Phủ:** AC-11, AC-12, AC-13

- [x] `Social.tsx`, thẻ báo, nhật ký, Luật chơi.
- [x] Test, so ảnh.
