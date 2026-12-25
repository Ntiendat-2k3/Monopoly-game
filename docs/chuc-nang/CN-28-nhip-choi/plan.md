# CN-28 · Nhịp chơi: đồng hồ, báo lượt, trêu nhau, mẹo ván đầu: Plan

> Spec: spec.md · Branch: feature/CN-28-nhip-choi · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Ván không treo vì một người bỏ đi, ai cũng biết khi nào tới lượt và nên bấm gì.

**Architecture:** Đồng hồ nằm ở máy chủ, hết giờ thì đi đúng đường của bot (CN-13). Trang chỉ hiện số giây, báo lượt và mẹo. Câu trêu là tin phát, không đụng state.

**Tech Stack:** Colyseus, React, Vitest, Playwright

## Global Constraints
- 45 giây mỗi việc, 15 giây cho người ngủ quên, hiện khi còn 20 giây.
- Lần xóc của mình vẫn 3 giây.
- Mẹo không mách trước hậu quả bất ngờ (BR-CN28-06).

## Review Focus
1. Lệnh tới đúng lúc hết giờ: chỉ một trong hai được làm.
2. Đang chờ trả lời giao dịch thì không ai bị đánh thay.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/clock.test.ts |
| AC-02 | Unit | P1.1 | apps/server/src/GameRoom.test.ts |
| AC-03 | Unit | P1.1 | apps/server/src/GameRoom.test.ts |
| AC-04 | Unit | P1.1 | apps/server/src/GameRoom.test.ts |
| AC-05 | Unit | P1.1 | apps/server/src/GameRoom.test.ts |
| AC-06 | Unit | P1.1 | apps/server/src/GameRoom.test.ts |
| AC-07 | E2E | P1.2 | apps/web/e2e/pace.spec.ts |
| AC-08 | E2E | P1.2 | apps/web/e2e/pace.spec.ts |
| AC-09 | E2E | P1.2 | apps/web/e2e/pace.spec.ts |
| AC-10 | E2E | P1.2 | apps/web/e2e/pace.spec.ts |
| AC-11 | E2E | P1.3 | apps/web/e2e/pace.spec.ts |
| AC-12 | E2E | P1.3 | apps/web/e2e/pace.spec.ts |
| AC-13 | E2E | P1.3 | apps/web/e2e/pace.spec.ts |
| AC-14 | E2E | P1.3 | apps/web/e2e/pace.spec.ts |
| AC-15 | E2E | P2.1 | apps/web/e2e/pace.spec.ts |
| AC-16 | Unit, E2E | P2.2 | apps/server/src/GameRoom.test.ts, apps/web/e2e/pace.spec.ts |
| AC-17 | E2E | P2.3 | apps/web/e2e/pace.spec.ts |
| AC-19 | Unit | P3.1 | packages/rules/src/ending.test.ts |
| AC-20 | Unit | P3.1 | packages/rules/src/ending.test.ts |
| AC-21 | Unit | P3.1 | apps/server/src/GameRoom.test.ts |
| AC-22 | E2E | P3.2 | apps/web/e2e/pace.spec.ts |

## Phase 1 · Nhịp ván

### Task P1.1: Đồng hồ ở máy chủ
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06

**Files:**
- `packages/rules/src/clock.ts`, `apps/server/src/{GameRoom,state,save,lobby,e2e}.ts`, `packages/protocol/src/index.ts`

- [x] **Bước 1: Viết code.** `thinkingMs`, `armClock`, `timeOut`, `wake`.
- [x] **Bước 2: Test và typecheck.** `pnpm typecheck`, test mang mã AC ở trên. Mong đợi: PASS.

### Task P1.2: Báo lượt, đồng hồ, xóc nhanh, tự kết thúc
**Phủ:** AC-07, AC-08, AC-09, AC-10

**Files:**
- `apps/web/src/{turnClock.ts,Game.tsx,Hud.tsx,sound.ts,settings.ts}`, `board/{motion.ts,Dice.tsx}`

- [x] **Bước 1: Viết code.** `useTurnClock`, `useCall`, `useAutoEnd`, `Roll.skip`.
- [x] **Bước 2: Test và typecheck.** `pnpm typecheck`, test mang mã AC ở trên. Mong đợi: PASS.

### Task P1.3: Thẻ báo, Luật chơi, Về màn đầu, tên đối thủ
**Phủ:** AC-11, AC-12, AC-13, AC-14

**Files:**
- `apps/web/src/{Game,Hud,Home,Lobby,LogPanel}.tsx`

- [x] **Bước 1: Viết code.** `newsOf` thêm giao dịch và phá sản; `goHome(leave)`.
- [x] **Bước 2: Test và typecheck.** `pnpm typecheck`, test mang mã AC ở trên. Mong đợi: PASS.

## Phase 2 · Dễ bấm, dễ vui, dễ hiểu

### Task P2.1: Điện thoại xoay ngang
**Phủ:** AC-15

**Files:**
- `apps/web/src/{settings.ts,index.css}`

- [x] **Bước 1: Viết code.** Mức phóng 0,78, nút từ 44 px.
- [x] **Bước 2: Test và typecheck.** `pnpm typecheck`, test mang mã AC ở trên. Mong đợi: PASS.

### Task P2.2: Trêu cả bàn
**Phủ:** AC-16

**Files:**
- `apps/web/src/{says.ts,Hud.tsx,Game.tsx}`, `net/useGame.ts`, `apps/server/src/GameRoom.ts`

- [x] **Bước 1: Viết code.** Lệnh `say`, tin `said`, `SayPanel`.
- [x] **Bước 2: Test và typecheck.** `pnpm typecheck`, test mang mã AC ở trên. Mong đợi: PASS.

### Task P2.3: Mẹo ván đầu
**Phủ:** AC-17

**Files:**
- `apps/web/src/Tip.tsx`, `Game.tsx`

- [x] **Bước 1: Viết code.** `Tip({ id })`, nhớ trong `localStorage` khoá `benden.tips`.
- [x] **Bước 2: Test và typecheck.** `pnpm typecheck`, test mang mã AC ở trên. Mong đợi: PASS.

## Phase 3 · Màn kết thúc, màu chủ ô (DY-29)

### Task P3.1: Số liệu cả ván, xếp hạng, danh hiệu
**Phủ:** AC-19, AC-20, AC-21

**Files:**
- `packages/rules/src/ending.ts`, `apps/server/src/{log,state,save,lobby,GameRoom}.ts`, `packages/protocol/src/index.ts`

- [x] **Bước 1: Viết code.** `netWorth`, `ranking`, `awardTitles`; `addLog` cộng số liệu.
- [x] **Bước 2: Test và typecheck.** Mong đợi: PASS.

### Task P3.2: Màn kết thúc, ảnh khoe, màu chủ ô
**Phủ:** AC-22

**Files:**
- `apps/web/src/{EndScreen.tsx,shareEnd.ts,voice.ts,Game.tsx,index.css}`, `board/{Owners,Tokens,Scene}.tsx`

- [x] **Bước 1: Viết code.** `EndScreen`, `shareEnd(rows, round)`, lớp viền và nền trong `Owners`.
- [x] **Bước 2: Test và typecheck.** Mong đợi: PASS.

## Phạm vi ảnh hưởng
Xem spec.md mục 8.

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Đánh thay lúc người chơi còn đang nghĩ | 45 giây tính sau khi quân dừng; đồng hồ hiện trước 20 giây |
