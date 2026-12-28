# CN-41 · Đảo bay thánh quang: Plan

> Spec: spec.md · Branch: feature/CN-41-dao-bay-thanh-quang · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Vòng 21 chủ phòng chọn đảo vỡ hay đảo bay; đảo bay có ô mây, vòng sen, trứng rồng, rồng con, Chúc Phúc, không có trộm và bão.

**Architecture:** Luật ở `packages/rules/src/sky.ts`; `GameRoom` thêm bước `isle` cả bàn chờ và các bước của ô mây; web diễn qua hàng đợi `acts.ts`, cảnh 3D ở `board-sky/` tách gói riêng.

**Tech Stack:** TypeScript, Colyseus, React, R3F, Vitest, Playwright.

## Global Constraints
- `PROTOCOL_VERSION` 32; `SAVE_VERSION` giữ 10, bản lưu cũ `broken` đọc thành `isle`.
- Ô mây 48–55, ô sen 56–67. 20 giây chọn kiểu đảo. Trứng 3 vết, ăn 50 CR, trưởng thành vòng 40, chúc phúc 200 CR.
- `reason` mới: `no-isle`, `not-host`, `must-wait-isle`, `must-steer`, `no-steer`, `must-pick-tile`, `no-pick`, `no-climb`.

## Review Focus
1. Chủ phòng mất mạng, rời ván hay cháy túi đúng lúc cả bàn chờ chọn: ván không bao giờ kẹt.
2. Người bị kéo, bị gió đưa ngoài lượt: quân đi đúng một lần, không diễn xúc xắc lại.
3. Điện thoại yếu: không tải cảnh đảo bay khi ván chưa tới gần vòng 20.

## Phạm vi ảnh hưởng
- Điểm sửa: `board.ts`, `sky.ts`, `GameRoom.ts`, `state.ts`, `save.ts`, `sim/game.ts`, `acts.ts`, `motion.ts`, `Frame.tsx`, `Game.tsx`, `Decide.tsx`
- Vùng ảnh hưởng: hơn 3 module (luật, giao thức, máy chủ, web, bàn 3D)
- CN bị ảnh hưởng: CN-10, CN-19, CN-22, CN-25, CN-28, CN-32, CN-37, CN-38, CN-39, CN-40
- Vùng dùng chung: giao thức, state schema, đường đi
- Contract: đổi (giao thức 32)
- Test sẽ chạy: toàn bộ Vitest, Playwright
- Đo bằng: Grep (mọi nơi dùng `broken`)

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01, AC-02, AC-03 | Unit | P1.1 | packages/rules/src/sky.test.ts |
| AC-08, AC-09, AC-10, AC-11, AC-13 | Unit | P1.1, P1.2 | packages/rules/src/sky.test.ts, apps/server/src/GameRoom.test.ts |
| AC-04, AC-05, AC-06, AC-07, AC-12, AC-14, AC-15, AC-16 | Unit | P1.2 | apps/server/src/GameRoom.test.ts |
| AC-17 | Unit | P2.1 | apps/web/src/board/acts.test.ts |
| AC-18 | Unit | P2.1 | apps/web/src/board/layout.test.ts |
| AC-19, AC-20 | E2E | P2.3 | apps/web/e2e/sky.spec.ts |

## Phase 1 · Luật, máy chủ, mô phỏng

### Task P1.1: Luật của đảo bay
**Phủ:** AC-01, AC-02, AC-03, AC-08, AC-09, AC-10, AC-11, AC-13

- [x] `Isle` thay `broken` ở mọi hàm đường đi; `sky.ts`; test.

### Task P1.2: Giao thức 32, máy chủ
**Phủ:** AC-04, AC-05, AC-06, AC-07, AC-12, AC-14, AC-15, AC-16

- [x] Bước chờ chủ phòng, ô mây, vòng sen, trứng, rồng con, giảm thuê, bot, đồng hồ, bản lưu cũ; test.

### Task P1.3: Mô phỏng
**Phủ:** —

- [x] Đảo bay trong `sim/game.ts`, cờ `--dao vo|bay`; ghi bảng vào mục 8 của spec.

## Phase 2 · Trên màn hình

### Task P2.1: Hàng đợi cảnh, chỗ đứng của ô mới
**Phủ:** AC-17, AC-18

- [ ] `acts.ts`, `motion.ts`, `layout.ts`; bộ hình cũ vẽ được ô mây, ô sen; test.

### Task P2.2: Chữ, bảng chọn, balo, luật chơi
**Phủ:** AC-19, AC-20

- [ ] Bảng chọn kiểu đảo, chọn ô khóa, chọn bến, lên vòng sen, chọn số ô; nhật ký, thẻ báo, balo, trang Luật chơi.

### Task P2.3: Chơi thử hai trang
**Phủ:** AC-19, AC-20

- [ ] `e2e/sky.spec.ts`.

## Phase 3 · Cảnh 3D

### Task P3.1: Đưa bản mẫu vào game
**Phủ:** AC-21

- [ ] `board-sky/`: đảo, vườn, suối, rồng thánh quang, chín trụ, mây, cổng trời; tách gói riêng.

### Task P3.2: Cảnh đảo bay lên, trứng nở, rồng con
**Phủ:** AC-21

- [ ] Nối với hàng đợi cảnh; rồng nhỏ chở vào tù; giảm chuyển động; ba mức đồ họa; chụp hình điện thoại và máy tính.
