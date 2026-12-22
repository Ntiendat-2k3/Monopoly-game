# CN-13 · Bot thay tạm: Plan

> Spec: spec.md · Branch: feature/CN-13-bot-thay-tam · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Người vắng quá 90 giây có bot đánh thay khi những người có mặt đồng ý; bot chỉ tung và trả nợ tối thiểu.

**Architecture:** `botMove` trong `packages/rules` chọn việc. `GameRoom` hẹn 2 giây một việc, chạy qua đúng hàm xử lý lệnh của người chơi và ghi như một hẹn giờ. Bật bằng phiếu `bot` của CN-12.

**Tech Stack:** Colyseus 0.18, React 19, Vitest, Playwright.

## Global Constraints
- `PROTOCOL_VERSION = 15`, `SAVE_VERSION = 7`, đọc được bản lưu 3 đến 7.
- Bot không mua, không trả giá, không xây, không chuộc, không giao dịch.

## Review Focus
1. Người vắng vào lại đúng lúc hẹn giờ của bot đang xếp hàng: bot không được làm thêm việc nào.
2. Mọi người thật rớt hết: bot chờ; có người vào lại thì đánh tiếp.
3. Lưu và tạm dừng khi có bot: Chơi tiếp không chờ người vắng.
4. Bot phá sản hay được cho rời ván: cờ bot tắt, lượt sang người kế.
5. Khôi phục sau khi máy chủ khởi động lại: bot còn đó, đánh tiếp khi có người vào.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/bot.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/bot.test.ts |
| AC-03 | Unit | P1.1 | packages/rules/src/bot.test.ts |
| AC-04 | Unit | P1.1 | packages/rules/src/bot.test.ts |

## Phase 1 · Bot đánh thay

### Task P1.1: Luật chọn việc của bot
**Phủ:** AC-01, AC-02, AC-03, AC-04

**Files:**
- Mới: `packages/rules/src/bot.ts`, `bot.test.ts`

- [x] **Bước 1:** `botMove`, `canUseBot` và test.

### Task P1.2: Máy chủ và giao thức
**Phủ:** AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13

**Files:**
- Sửa: `packages/protocol/src/index.ts`, `apps/server/src/{state,lobby,save,GameRoom}.ts`, `save.test.ts`

- [x] **Bước 1:** Lệnh `requestBot`, phiếu `bot`, cờ `PlayerState.bot`, bản lưu 7.
- [x] **Bước 2:** Nhịp của bot, tắt khi người đó vào lại.

### Task P1.3: Giao diện
**Phủ:** AC-05

**Files:**
- Sửa: `apps/web/src/Pause.tsx`, `App.tsx`, `net/useGame.ts`

- [x] **Bước 1:** Nút Cho bot đánh thay, dòng bot, chữ cạnh tên, bỏ ghế bot khỏi giao dịch.
- [x] **Bước 2:** `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm e2e`; chạy thử với client thật và hai trình duyệt.
