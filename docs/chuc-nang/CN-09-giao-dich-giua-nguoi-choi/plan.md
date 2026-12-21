# CN-09 · Giao dịch giữa người chơi: Plan

> Spec: spec.md · Branch: feature/CN-09-giao-dich-giua-nguoi-choi · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Trong lượt mình, người chơi gửi một đề nghị đổi lô, phà, CR, Thẻ thông hành với một người khác; đồng ý thì chuyển hết một lần, từ chối, huỷ hay hết 30 giây thì không gì đổi.

**Architecture:** Kiểm và áp đề nghị là hàm thuần `checkTrade`, `applyTrade` trong `packages/rules/src/trade.ts`. Máy chủ giữ một đề nghị trong state (`trade`), hẹn 30 giây bằng `clock.setTimeout` như đấu giá, khoá mọi lệnh khác của người đề nghị bằng `trade-pending`, đồng ý thì kiểm lại, áp, rồi `trySettleDebt`. Web thêm `TradePanel`, dòng `trade-offer`, `last-trade`.

**Tech Stack:** TypeScript, Vitest, Colyseus 0.18 (@colyseus/schema 5 `schema()` + `t.*`), React 19.

## Global Constraints
- Đề nghị gồm hai bên `give`, `get`, mỗi bên `{ tiles: number[], credits: number, cards: string[] }`; CR số nguyên ≥ 0; chỉ Thẻ thông hành; không hứa trả sau (BR-CN09-01).
- Lô thuộc khu còn công trình không đưa vào được, cả hai bên; phà luôn được (BR-CN09-02).
- Lô, phà thế chấp chuyển nguyên trạng, không phí (BR-CN09-03).
- Chỉ người đang tới lượt, bước `roll`, `end`, `debt`, gửi cho một người khác chưa phá sản; mỗi lúc một đề nghị (BR-CN09-04).
- Chờ tối đa 30 giây; trong lúc chờ người đề nghị chỉ huỷ được, lệnh khác nhận `trade-pending`; hết giờ là từ chối (BR-CN09-05).
- Đồng ý: kiểm lại rồi chuyển một lần; người đề nghị đang nợ thì tự trả nợ nếu đủ (BR-CN09-06).
- `reason` mới: `trade-pending`, `bad-trade`, `no-trade`, `not-trade-target`, `not-trade-owner`, `trade-invalid`; dùng lại `not-owner`, `has-buildings`, `not-enough-credits`, `no-card`. Thứ tự kiểm của `checkTrade`: `bad-trade` → `not-owner` → `has-buildings` → `no-card` → `not-enough-credits`.
- `PROTOCOL_VERSION = 9`; lệnh `proposeTrade { to, give, get }`, `acceptTrade { tradeId }`, `declineTrade { tradeId }`, `cancelTrade { tradeId }`; `GameSnapshot` + `trade { id, from, to, giveTiles, giveCredits, giveCards, getTiles, getCredits, getCards, deadline }`, `lastTrade { id, from, to, result: '' | 'accepted' | 'declined' | 'cancelled' | 'expired' | 'invalid' }`.
- Chữ: `trade-offer` "Kinh đề nghị Muc: đưa Phòng Thư, 50 CR · lấy Phà Đông · còn 30 giây"; nút `accept-trade` "Đồng ý", `decline-trade` "Từ chối", `cancel-trade` "Huỷ đề nghị", `propose-trade` "Gửi đề nghị"; `last-trade` "Muc đồng ý giao dịch với Kinh" / "Muc từ chối giao dịch với Kinh" / "Kinh huỷ đề nghị" / "Đề nghị của Kinh hết giờ" / "Giao dịch của Kinh không còn hợp lệ". `data-testid`: `trade-panel`, `trade-to`, `trade-give`, `trade-get`, `trade-give-credits`, `trade-get-credits`.

## Review Focus
Chế độ Demo: các mục dưới đây có AC `Không (Demo)`; kiểm khi chạy thử bằng client thật ở P2.2.
1. Đề nghị đang chờ thì người đề nghị không tung, không kết thúc lượt được (AC-10); hết 30 giây thì làm tiếp được (AC-11).
2. Đồng ý khi người đề nghị đang nợ: tự trả nợ, lượt đi tiếp (AC-15).
3. Người thứ ba hay `tradeId` cũ không đồng ý được (AC-14); gửi trùng `acceptTrade` chỉ chuyển một lần (AC-17).
4. Thẻ thông hành đổi người giữ: dòng người chơi hai bên cập nhật, thẻ dùng được ở người mới.
5. Tổng CR của hai người không đổi sau giao dịch; CR không âm.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/trade.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/trade.test.ts |
| AC-03 | Unit | P1.1 | packages/rules/src/trade.test.ts |
| AC-04 | Unit | P1.1 | packages/rules/src/trade.test.ts |
| AC-05 | Unit | P1.1 | packages/rules/src/trade.test.ts |
| AC-06 | Unit | P1.1 | packages/rules/src/trade.test.ts |
| AC-07 | Tay | P3.2 | kiểm tay cuối CN |

## Phase 1 · Luật giao dịch

### Task P1.1: Kiểm và áp đề nghị
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06

**Files:**
- Mới: `packages/rules/src/trade.ts`
- Sửa: `packages/rules/src/index.ts`
- Test: `packages/rules/src/trade.test.ts`

**Interfaces:**
- Dùng: `BOARD`, `lotsIn` (`board.ts`); `Levels`, `levelOf` (`build.ts`); `Owners` (`rent.ts`); `Mortgaged` (`debt.ts`); `cardKind` (`cards.ts`).
- Tạo ra: `type TradeSide = { tiles: number[]; credits: number; cards: string[] }`; `type TradeOffer = { from: string; to: string; give: TradeSide; get: TradeSide }`; `type TradeAssets = { owners: Owners; levels: Levels; credits: Readonly<Record<string, number>>; cards: Readonly<Record<string, readonly string[]>>; active: readonly string[] }`; `checkTrade(offer: TradeOffer, a: TradeAssets): { ok: true } | { ok: false; reason: 'bad-trade' | 'not-owner' | 'has-buildings' | 'no-card' | 'not-enough-credits' }`; `applyTrade(offer: TradeOffer, a: TradeAssets): { owners: Record<string, string>; credits: Record<string, number>; cards: Record<string, string[]> }` (không kiểm, không đổi `levels`, `mortgaged`).

- [ ] **Bước 1: Viết code.** Theo Global Constraints. `bad-trade` khi `from === to`, `to` không trong `active`, hai bên đều rỗng, ô trùng trong cả đề nghị, ô ngoài 0–23 hay không mua được, CR không phải số nguyên ≥ 0, thẻ không phải Thẻ thông hành hay trùng.
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm --filter @benden/rules typecheck`. Mong đợi: không lỗi.
- [ ] **Bước 3: Viết test luồng chính.** Thay sáu dòng todo AC-01 → AC-06 bằng test thật, giá trị theo Then (AC-01: ô 08 của `muc`, ô 06 của `kinh`, CR 150 / 150; AC-03: `mortgaged` không đổi vì `applyTrade` không đụng; AC-04: thẻ sang `muc`, Kính +20, Mực −20).
- [ ] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm --filter @benden/rules exec vitest run src/trade.test.ts`. Mong đợi: PASS.
- [ ] **Bước 5: Commit.** `CN-09 P1.1: kiểm và áp đề nghị giao dịch`, thân `Phủ: AC-01, AC-02, AC-03, AC-04, AC-05, AC-06`.

Cuối phase: `pnpm typecheck` và `pnpm build`.

## Phase 2 · Giao thức và máy chủ

### Task P2.1: Giao thức bản 9
**Phủ:** —

**Files:**
- Sửa: `packages/protocol/src/index.ts`

**Interfaces:**
- Tạo ra: theo dòng giao thức trong Global Constraints; `TradeSnapshot`, `LastTradeSnapshot`; thêm bốn lệnh vào `Command`.

- [ ] **Bước 1: Viết code.**
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi (web có thể cần giá trị mặc định cho trường mới).
- [ ] **Bước 3: Commit.** `CN-09 P2.1: giao thức bản 9 (giao dịch)`.

### Task P2.2: Lệnh giao dịch ở máy chủ
**Phủ:** — (AC-08 → AC-18 phía máy chủ)

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

**Interfaces:**
- Dùng: `checkTrade`, `applyTrade` (P1.1); `checkTurn`, `pendingDecision(true)`, `trySettleDebt`, `applyHoldings`/MapSchema `owners`, `players[].cards`.
- Tạo ra: schema `TradeState`, `LastTradeState`, `GameState.trade`, `GameState.lastTrade`; message `proposeTrade`, `acceptTrade`, `declineTrade`, `cancelTrade`; hàm riêng `tradeAssets()`, `closeTrade(result)`, hẹn giờ `tradeTimer`.

- [ ] **Bước 1: Viết code.** `proposeTrade`: `checkTurn` → `trade-pending` nếu có đề nghị → `pendingDecision(true)` → `checkTrade` → ghi `trade`, `deadline = now + 30000`, hẹn giờ chốt `expired` theo `trade.id`. Mọi handler của người đang tới lượt (trừ `cancelTrade`) trả `trade-pending` khi `trade.id` khác rỗng (kiểm ngay sau `checkTurn`). `acceptTrade`/`declineTrade`: không kiểm `stateVersion`, kiểm `tradeId` (`no-trade`), người gửi là `to` (`not-trade-target`); đồng ý thì `checkTrade` lại (`trade-invalid` → `closeTrade('invalid')`), áp, `closeTrade('accepted')`, `trySettleDebt()`. `cancelTrade`: người gửi là `from` (`not-trade-owner`). `closeTrade` xoá `trade`, ghi `lastTrade`, huỷ hẹn giờ, `stateVersion++`.
- [ ] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [ ] **Bước 3: Chạy thử hai và ba client.** Script tạm trong `apps/web`, chạy bằng `../server/node_modules/.bin/tsx` (xoá sau khi chạy), máy chủ `pnpm --filter @benden/server start`. Kiểm theo Review Focus: đồng ý chuyển đúng, tổng CR không đổi; từ chối, huỷ, hết 30 giây không đổi gì; `trade-pending`, `not-trade-target`, `no-trade`, trùng lệnh; đồng ý khi đang nợ thì tự trả.
- [ ] **Bước 4: Commit.** `CN-09 P2.2: lệnh giao dịch ở máy chủ`.

Cuối phase: `pnpm typecheck`, `pnpm build`, `pnpm --filter @benden/web e2e`.

## Phase 3 · Giao diện và kiểm tay

### Task P3.1: Mục Giao dịch, dòng đề nghị, dòng kết quả
**Phủ:** AC-07 (kiểm tay cuối CN)

**Files:**
- Sửa: `apps/web/src/net/useGame.ts`, `apps/web/src/App.tsx`, `apps/web/src/index.css`

**Interfaces:**
- Dùng: `snapshot.trade`, `snapshot.lastTrade` (P2.1); `checkTrade` (P1.1).
- Tạo ra: `useGame()` trả thêm `proposeTrade(offer)`, `acceptTrade(id)`, `declineTrade(id)`, `cancelTrade(id)`; component `TradePanel` trong `App.tsx`.

- [ ] **Bước 1: Viết code.** Chữ và `data-testid` theo Global Constraints và mục 5 của spec. `TradePanel` hiện khi tới lượt mình, bước `roll`, `end`, `debt`, không có đề nghị chờ; ô thuộc khu còn công trình tắt kèm "Khu còn nhà"; nút gửi tắt kèm lý do khi `checkTrade` không đạt. Đồng hồ đếm theo `trade.deadline`.
- [ ] **Bước 2: Typecheck và build.** Lệnh: `pnpm typecheck` rồi `pnpm build`. Mong đợi: không lỗi.
- [ ] **Bước 3: Commit.** `CN-09 P3.1: mục Giao dịch, dòng đề nghị và kết quả`.

### Task P3.2: Kiểm tay luồng chính
**Phủ:** AC-07

**Files:** không đổi code.

- [ ] **Bước 1: Kiểm tay AC-07** theo bước dưới bảng AC của spec: hai trang Edge (Playwright, script tạm trong `apps/web/e2e/`, xoá sau khi chạy), đồng ý / từ chối / hết giờ, chụp ảnh hai trang mỗi bước.
- [ ] **Bước 2: Chạy cuối CN.** Lệnh: `pnpm test`, `pnpm --filter @benden/web e2e`, `node scripts/quy-trinh/soat-ac.mjs CN-09`. Mong đợi: xanh, soát đạt.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: packages/rules/src/trade.ts (mới), packages/rules/src/index.ts, packages/protocol/src/index.ts, apps/server/src/GameRoom.ts (messages, pendingDecision, checkAssetTurn), apps/web/src/net/useGame.ts, apps/web/src/App.tsx, apps/web/src/index.css
- Vùng ảnh hưởng: 9 file, 4 module (rules, protocol, server, web)
- CN bị ảnh hưởng: CN-02 … CN-08 (GameRoom, App, giao thức)
- Vùng dùng chung: Command/GameSnapshot/PROTOCOL_VERSION; state schema GameRoom; data-testid
- Contract: đổi: bốn lệnh giao dịch; reason trade-pending, bad-trade, no-trade, not-trade-target, not-trade-owner, trade-invalid; trade, lastTrade; PROTOCOL_VERSION 8 → 9
- Test sẽ chạy: packages/rules/src/*.test.ts, apps/web/e2e/*.spec.ts
- Đo bằng: graphify
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Quên khoá một lệnh khi có đề nghị chờ, tài sản đổi giữa chừng | Kiểm một chỗ chung sau `checkTurn`; đồng ý vẫn `checkTrade` lại |
| Hẹn giờ chốt nhầm đề nghị mới | So `trade.id` trong callback, huỷ hẹn giờ khi đóng |
| Thẻ chuyển sai trong `ArraySchema` | Xoá theo mã rồi `push`; chạy thử kiểm thẻ dùng được ở người mới |
