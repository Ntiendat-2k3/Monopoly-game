# CN-40 · Ma cháy túi: Plan

> Spec: spec.md · Branch: feature/CN-40-ma-chay-tui · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Người cháy túi thành ma, ám được ba ô, hù trúng thì người đó rơi 20 CR cho người nghèo nhất.

**Architecture:** Luật ở `packages/rules/src/ghost.ts`; `GameRoom` nhận lệnh `haunt` ngoài lượt như Lì xì và hù trong `arrive`; web diễn qua hàng đợi `acts.ts`.

**Tech Stack:** TypeScript, Colyseus, React, R3F, Vitest, Playwright.

## Global Constraints
- 20 CR; vùng ám ba ô; trừ ô 10 và ô 30; mỗi vòng dời một lần.
- `reason`: `not-ghost`, `already-haunted`, `bad-target`, `bad-command`.
- `PROTOCOL_VERSION` 31; `SAVE_VERSION` giữ 10.

## Review Focus
1. Ma dời chỗ giữa lúc người khác đang xóc hay đang diễn cảnh: không cắt ngang cảnh, không chạy lại đồng hồ.
2. Người vừa cháy túi khi đang đi: quân đi tới nơi rồi mới hóa ma.

## Phạm vi ảnh hưởng
- Điểm sửa: `GameRoom.ts` (`arrive`, lệnh mới), `state.ts`, `log.ts`, `ending.ts`, `sim/game.ts`, `Game.tsx`, `Tokens.tsx`, `acts.ts`, `Hud.tsx`
- Vùng ảnh hưởng: hơn 3 module (luật, giao thức, máy chủ, web, bàn 3D)
- CN bị ảnh hưởng: CN-08, CN-10, CN-19, CN-22, CN-25, CN-28, CN-38
- Vùng dùng chung: giao thức, state schema
- Contract: đổi (lệnh `haunt`, state ghế, `lastScare`)
- Test sẽ chạy: toàn bộ Vitest, Playwright
- Đo bằng: graphify

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01, AC-02, AC-03, AC-12 | Unit | P1.1 | packages/rules/src/ghost.test.ts |
| AC-08 | Unit | P1.1 | packages/rules/src/ending.test.ts |
| AC-04, AC-05, AC-06, AC-07, AC-11 | Unit | P1.2 | apps/server/src/GameRoom.test.ts |
| AC-09 | Unit | P2.1 | apps/web/src/board/acts.test.ts |
| AC-10 | E2E | P2.2 | apps/web/e2e/ghost.spec.ts |

## Phase 1 · Luật, máy chủ, mô phỏng

### Task P1.1: Luật của ma và danh hiệu
**Phủ:** AC-01, AC-02, AC-03, AC-08, AC-12

- [x] `ghost.ts`: `hauntedTiles`, `canHaunt`, `ghostAt`, `scare`, `hauntOdds`; danh hiệu `ghost` ở `ending.ts`; test.

### Task P1.2: Lệnh `haunt`, hù khi quân tới nơi
**Phủ:** AC-04, AC-05, AC-06, AC-07, AC-11

- [x] Giao thức 31, state, bản lưu, `GameRoom.haunt`, `GameRoom.arrive`, số liệu cuối ván; test.

### Task P1.3: Mô phỏng
**Phủ:** —

- [x] Ma trong `sim/game.ts`, cờ `--khong ma`; chạy có và không có ma, ghi bảng vào mục 8 của spec.

## Phase 2 · Trên màn hình

### Task P2.1: Ma trên bàn, cảnh hù
**Phủ:** AC-09

- [x] `board/Ghosts.tsx`, `acts.ts`, tiếng hú, thẻ báo, nhật ký; test.

### Task P2.2: Nút Đi ám, luật chơi, chơi thử ba trang
**Phủ:** AC-10

- [x] `Haunt.tsx`, nút chính, mẹo, trang Luật chơi; E2E; chụp hình trên điện thoại.
