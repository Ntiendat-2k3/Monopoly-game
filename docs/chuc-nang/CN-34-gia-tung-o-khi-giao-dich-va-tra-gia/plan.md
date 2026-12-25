# CN-34 · Giá từng ô khi giao dịch và trả giá: Plan

> Spec: spec.md · Branch: feature/CN-34-gia-tung-o-khi-giao-dich-va-tra-gia · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Mỗi ô trong giao dịch có giá chỉnh được trên dòng của nó, và người được rủ trả giá lại được.

**Architecture:** Luật tính khoản bù ở `packages/rules/src/trade.ts`; máy chủ thêm lệnh `counterTrade`; web dùng lại màn Giao dịch cho việc trả giá.

**Tech Stack:** TypeScript, Colyseus 0.18, React 19, Vitest, Playwright

## Global Constraints
- Giá là số nguyên từ 0; bước chỉnh 10 CR; mặc định là đất cộng tiền xây.
- Trả giá tối đa 3 lần, mỗi lần 30 giây; quá thì `counter-limit`.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 → AC-04 | Unit | P1.1 | packages/rules/src/trade.test.ts |
| AC-05 → AC-09 | Unit | P1.1 | apps/server/src/GameRoom.test.ts |
| AC-10 | Unit | P1.1 | apps/server/src/save.test.ts |
| AC-11, AC-12, AC-13 | E2E | P1.2 | apps/web/e2e/trade.spec.ts |

## Phạm vi ảnh hưởng
- Điểm sửa: `trade.ts`, `protocol/index.ts`, `state.ts`, `GameRoom.ts` (giao dịch), `Trade.tsx`, `Game.tsx` (dòng đề nghị), `text.ts`
- CN bị ảnh hưởng: CN-09, CN-10, CN-22, CN-23, CN-25, CN-28
- Vùng dùng chung: giao thức, state, `data-testid`
- Contract: thêm lệnh `counterTrade`, thêm trường trong `trade`
- Test sẽ chạy: toàn bộ Vitest, toàn bộ E2E
- Đo bằng: graphify

## Phase 1 · Giá từng ô và trả giá

### Task P1.1: Luật, giao thức, máy chủ
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10

- [x] `tradeNet`, `prices`, `TRADE_COUNTERS`; `counterTrade`, `openTrade`; state và bản lưu.
- [x] Test.

### Task P1.2: Màn Giao dịch, dòng đề nghị, Luật chơi
**Phủ:** AC-11, AC-12, AC-13

- [x] Giá trên dòng, câu bù trừ, nút Trả giá, Điền sẵn theo giá mới.
- [x] Test, so ảnh dọc, ngang và điện thoại ngang.
