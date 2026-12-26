# CN-38 · Chuyện bất ngờ trong ván: Plan

> Spec: spec.md · Branch: feature/CN-38-chuyen-bat-ngo-trong-van · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Năm chuyện bất ngờ: rồng đòi cống, tên trộm, vali dạt bờ, bão, bà con thương; cân tiền bằng mô phỏng.

**Architecture:** Luật thuần ở `packages/rules`; máy chủ gọi lúc sang vòng và lúc quân tới nơi; web diễn lần lượt theo nhật ký.

**Tech Stack:** TypeScript, Colyseus 0.18, React 19, three r187, Vitest, Playwright

## Global Constraints
- Cống: vòng chia hết cho 5, 50 CR mỗi nhà, chọn 0 / 50 / 100, 30 giây. Trộm: từ vòng 3, 20 CR mỗi quân. Tặng: trần 80.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 → AC-03 | Unit | P1.1 | packages/rules/src/dragon.test.ts |
| AC-04 → AC-11 | Unit | P1.1 | packages/rules/src/happenings.test.ts |
| AC-26 | Unit | P1.1 | packages/rules/src/ending.test.ts |
| AC-12 → AC-21 | Unit | P1.2 | apps/server/src/GameRoom.test.ts |
| AC-25 | Unit | P2.1 | apps/web/src/board/acts.test.ts |
| AC-22 → AC-24 | E2E | P2.2 | apps/web/e2e/happenings.spec.ts |

## Phạm vi ảnh hưởng
- Điểm sửa: `dragon.ts`, `happenings.ts`, `ending.ts`, `bot.ts`, `protocol/index.ts`, `GameRoom.ts`, `save.ts`, `sim/`, `Game.tsx`, `Hud.tsx`, `Tribute.tsx`, `board/`
- CN bị ảnh hưởng: CN-10, CN-13, CN-19, CN-22, CN-28, CN-32, CN-37
- Vùng dùng chung: giao thức, `data-testid`, `NEWS` của `Game.tsx`
- Contract: giao thức 27
- Test sẽ chạy: toàn bộ Vitest, toàn bộ E2E
- Đo bằng: Grep

## Phase 1 · Luật và máy chủ

### Task P1.1: Luật và mô phỏng
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-26

- [x] Hàm thuần cho năm chuyện; `pnpm mo-phong --khong <chuyện>` để so; chốt số bằng mô phỏng.

### Task P1.2: Máy chủ
**Phủ:** AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20, AC-21

- [x] Bước `tribute`, đồng hồ, bot, bản lưu, bỏ cuộc giữa lúc góp.

## Phase 2 · Trên bàn

### Task P2.1: Xếp cảnh và vẽ
**Phủ:** AC-25

- [x] Hàng đợi cảnh, tên trộm, vali theo sóng, mây bão; tiếng.

### Task P2.2: Bảng góp cống, thẻ báo, Luật chơi
**Phủ:** AC-22, AC-23, AC-24

- [x] Bảng góp, bảng lật, thẻ báo, nhật ký; xem ảnh điện thoại và máy tính.
