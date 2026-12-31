# CN-39 · Đảo vỡ bốn: Plan

> Spec: spec.md · Branch: feature/CN-39-dao-vo-bon · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Vòng 21 đảo chìm rồi vỡ bốn, bàn thành 48 ô với tám ô mới.

**Architecture:** Luật thuần ở `packages/rules`; máy chủ giữ cờ `broken`; web giữ hình cũ tới giữa cảnh chìm rồi đổi.

**Tech Stack:** TypeScript, Colyseus 0.18, React 19, three r187, Vitest, Playwright

## Global Constraints
- Vòng 20 báo, vòng 21 chìm. Lùi 3 ô. Mã ô mới 40–47. `PROTOCOL_VERSION` 30.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 → AC-09 | Unit | P1.1 | packages/rules/src/rift.test.ts |
| AC-10 → AC-16 | Unit | P1.2 | apps/server/src/GameRoom.test.ts |
| AC-17 | Unit | P2.1 | apps/web/src/board/acts.test.ts |
| AC-18 | Unit | P2.1 | apps/web/src/board/layout.test.ts |
| AC-19, AC-20, AC-21 | E2E | P4.1 | apps/web/e2e/rift.spec.ts |

## Phạm vi ảnh hưởng
- Điểm sửa: `packages/rules/src/`, `packages/protocol/src/index.ts`, `GameRoom.ts`, `state.ts`, `sim/`, `Game.tsx`, `board/`, `board-v2/`, `Decide.tsx`, `Rules.tsx`, `text.ts`
- CN bị ảnh hưởng: CN-02, CN-07, CN-13, CN-19, CN-22, CN-26, CN-28, CN-32, CN-37, CN-38
- Vùng dùng chung: giao thức, `BOARD`, `NEWS` của `Game.tsx`, `data-testid`
- Contract: giao thức 30
- Test sẽ chạy: toàn bộ Vitest, toàn bộ E2E
- Đo bằng: Grep

## Phase 1 · Luật và máy chủ

### Task P1.1: Đường đi và tám ô
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09

- [x] Hàm thuần, test, mô phỏng `--khong vo-dao`.

### Task P1.2: Máy chủ
**Phủ:** AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16

- [x] Chìm lúc sang vòng, sóng đẩy, tám ô, bot, đồng hồ, giao thức 30.

## Phase 2 · Màn hình

### Task P2.1: Diễn lại và chữ
**Phủ:** AC-17, AC-18

- [x] Đường 48 ô trong `motion.ts`, cảnh `anger`, `sink`, `wave`; bảng chọn người, chọn ô; tên ô, nhật ký, Luật chơi.

## Phase 3 · Đảo thật

### Task P3.1: Đảo chìm và vỡ
**Phủ:** —

- [x] Đưa phép dời, khe nước, vách đá, tám ô của bản mẫu vào `board-v2`; bộ hình cũ có tám bè.

## Phase 4 · Kiểm

### Task P4.1: E2E và xem hình
**Phủ:** AC-19, AC-20, AC-21

- [x] Hai trang; ảnh điện thoại, máy tính, ba mức đồ họa, giảm chuyển động.

## Phase 5 · Nước dâng (DY-60)

### Task P5.1: Luật, máy chủ, mô phỏng
**Phủ:** AC-25, AC-26, AC-27, AC-28

- [x] `floodAt`, `isFlooded` trong `rift.ts`; máy chủ đổi mảnh ngập mỗi lần rồng tới; chọn vòng 60 rút nước theo mô phỏng.

### Task P5.2: Cảnh và chữ
**Phủ:** AC-29, AC-30

- [x] Mảnh ngập lún trong shader, quân đeo phao; thẻ báo, nhật ký, thẻ ô, trang Luật chơi.
