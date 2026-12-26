# CN-19 · Xúc xắc, quân đi từng ô và âm thanh: Plan

> Spec: spec.md · Branch: feature/CN-19-xuc-xac-quan-di-tung-o-va-am-thanh · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Mỗi lần tung thấy xúc xắc lăn, quân đi từng ô, nghe được các việc chính.

**Architecture:** `motion.ts` thuần: so hai ảnh chụp trạng thái liền nhau ra lần tung, đường đi, tiếng cần phát. `App.tsx` giữ lần tung đang diễn trong một ref; `Dice.tsx`, `Tokens.tsx` đọc ref đó mỗi khung vẽ. `sound.ts` tổng hợp tiếng.

**Tech Stack:** three r187, R3F 9, drei `RoundedBox`, Web Audio, Playwright.

## Global Constraints
- Không đổi giao thức, không đổi luật. Kết quả luôn là của máy chủ (BR-13).
- Xúc xắc 0,8 giây, mỗi ô 0,16 giây. Hoạt ảnh không chặn nút nào (BR-12).

## Review Focus
1. Ra đúng hai mặt như lần trước: vẫn lăn lại.
2. Đôi lần thứ ba mà số bước vừa khéo tới ô 09 hay 22: vẫn chuyển thẳng.
3. Đang đi mà có lần tung mới: quân trước về đích ngay.
4. Quân đi qua sau khách sạn: khách sạn mờ theo chỗ quân đang đứng.
5. Tắt âm thanh giữa lúc quân đang đi: im ngay.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | E2E | P1.1 | apps/web/e2e/motion.spec.ts |
| AC-02 | E2E | P1.1 | apps/web/e2e/motion.spec.ts |
| AC-03 | E2E | P1.1 | apps/web/e2e/motion.spec.ts |
| AC-04 | E2E | P1.1 | apps/web/e2e/motion.spec.ts |
| AC-05 | E2E | P1.1 | apps/web/e2e/motion.spec.ts |
| AC-12 | E2E | P3.1 | apps/web/e2e/two-players.spec.ts |
| AC-13 | Unit | P3.1 | apps/server/src/GameRoom.test.ts |
| AC-16 | E2E | P4.1 | apps/web/e2e/motion.spec.ts |
| AC-18 | Unit | P5.1 | apps/web/src/board/surf.test.ts |
| AC-20 | E2E | P6.1 | apps/web/e2e/two-players.spec.ts, apps/web/src/stage.test.ts |
| AC-21 | Unit | P6.1 | apps/web/src/stage.test.ts |

## Phase 1 · Diễn lại lần tung

### Task P1.1: So trạng thái, xúc xắc, quân đi, âm thanh
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11

**Files:**
- Mới: `apps/web/src/board/motion.ts`, `apps/web/src/board/Dice.tsx`, `apps/web/src/sound.ts`
- Sửa: `apps/web/src/App.tsx`, `apps/web/src/board/Tokens.tsx`, `apps/web/src/settings.ts`
- Test: `apps/web/e2e/motion.spec.ts`

**Interfaces:**
- Tạo ra: `compare(prev, next)`, `cues(prev, next, roll, reduced): Cue[]`, `placeMoving(target, move, seat, t)`, `restingFace(target, value, yaw)`, `play(cues)`, `useSound()`

- [x] **Bước 1:** `motion.ts` và năm test.
- [x] **Bước 2:** Xúc xắc, quân đi; phần làm mờ theo chỗ quân đang đứng.
- [x] **Bước 3:** Âm thanh, nút Âm thanh nhớ lựa chọn.
- [x] **Bước 4:** Chơi thử hai trang: chụp lúc lăn, lúc đi, giảm chuyển động, tắt tiếng, tab ẩn, không có Web Audio.
- [x] **Bước 5:** `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm e2e`.

## Phase 3 · Cốc úp đĩa (DY-11)

### Task P3.1: Xóc 3 giây, giữ kín kết quả
**Phủ:** AC-12, AC-13
- [x] Làm chung trong nhánh CN-16 (phase 3).

## Phase 4 · Xe chở ra tù (DY-23)

### Task P4.1: Đường nhựa, xe cảnh sát và tiếng còi
**Phủ:** AC-02, AC-05, AC-16

**Files:**
- Mới: `apps/web/src/board/ride.ts`, `PoliceCar.tsx`
- Sửa: `motion.ts`, `pose.ts`, `Tokens.tsx`, `townShape.ts`, `Game.tsx`, `apps/web/src/sound.ts`, `apps/server/src/GameRoom.ts`
- Test: `apps/web/e2e/motion.spec.ts`

**Interfaces:**
- Tạo ra: `carAt(tile, t)`, `rideMs(tile)`, `placeRiding(...)`, `Move.ride`.

- [x] **Bước 1:** Viết code, chụp bàn dọc và ngang lúc xe chạy.
- [x] **Bước 2:** Viết test theo Then của spec, chạy cả bộ, commit.

## Phase 5 · Sóng to vỗ bờ (DY-35)

### Task P5.1: Tiếng sóng và bọt tràn bờ
**Phủ:** AC-18

**Files:**
- Mới: `apps/web/src/board/surf.ts`
- Sửa: `apps/web/src/sound.ts`, `board/motion.ts`, `Game.tsx`, `board-v2/Water.tsx`, `board-v2/Ground.tsx`, `board-v2/shared.ts`
- Test: `apps/web/src/board/surf.test.ts`

**Interfaces:**
- Tạo ra: `surf.at`, `swell(t)`, `surfWait(first)`, tiếng `wave`.

- [x] **Bước 1:** Viết code, đo độ to của tiếng, chụp bàn dọc và ngang lúc sóng vào.
- [x] **Bước 2:** Viết test theo Then của spec, chạy cả bộ, commit.

## Phase 6 · Xong việc trên bàn mới hiện kết quả (DY-38)

### Task P6.1: Màn hình đi sau bàn
**Phủ:** AC-12, AC-20, AC-21

**Files:**
- Mới: `apps/web/src/stage.ts`
- Sửa: `apps/web/src/Game.tsx`, `Overlays.tsx`, `board/acts.ts`, `board/Frame.tsx`
- Test: `apps/web/src/stage.test.ts`, `apps/web/e2e/two-players.spec.ts`

**Interfaces:**
- Tạo ra: `stagedOf(held, live, open)`, `purseOf(s)`, `purseAfter(purse, act, prev, next)`, `Act.hit`, `Act.open`.

- [x] **Bước 1:** Viết code, ghi lại từng mốc chữ đổi trên hai trang lúc tung, mắc nợ, lật lá, sang vòng.
- [x] **Bước 2:** Viết test theo Then của spec, chạy cả bộ, commit.
