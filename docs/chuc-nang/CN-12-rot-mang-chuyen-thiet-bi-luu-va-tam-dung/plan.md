# CN-12 · Rớt mạng, chuyển thiết bị, Lưu và tạm dừng: Plan

> Spec: spec.md · Branch: feature/CN-12-rot-mang-tam-dung · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Người vắng quá 90 giây thì ván tạm dừng chờ; chuyển thiết bị được; cả nhóm lưu và tạm dừng được; có Bỏ cuộc và cho rời ván.

**Architecture:** Luật tạm dừng và phiếu là hàm thuần ở `packages/rules/src/pause.ts`. `GameRoom` giữ hẹn giờ vắng, chặn lệnh khi tạm dừng ở `handle`, dừng và chạy lại đồng hồ. Web thêm `Pause.tsx`.

**Tech Stack:** Colyseus 0.18, React 19, Vitest, Playwright. Không thêm thư viện.

## Global Constraints
- `PROTOCOL_VERSION = 13`, `SAVE_VERSION = 4` (đọc được 3), chờ 90 giây, đồng hồ chạy lại còn ít nhất 5 giây.
- `reason`: `paused`, `already-paused`, `vote-pending`, `no-vote`, `not-absent`, `not-paused`, `seat-absent`, `bankrupt`, `wrong-phase`, `no-seat`.
- Chữ: "Lưu và tạm dừng", "Đồng ý", "Không", "Chơi tiếp", "Bỏ cuộc", "Bỏ cuộc thật", "Cho rời ván", "Ván đã lưu và tạm dừng", "Tạm dừng: chờ <tên> vào lại", "Chờ đủ người: <tên>", "Ghế của bạn đang được dùng ở nơi khác", "Chơi ở đây".
- Không ai bị loại tự động (BR-06).

## Review Focus
Chế độ Demo: kiểm bằng lần chạy thử nhiều client với PostgreSQL ở P2.2.
1. Người ngoài lượt bỏ cuộc khi người khác đang nợ hay đấu giá (AC-17).
2. Tab cũ rớt sau khi ghế đã sang máy mới (AC-20).
3. Mọi người rời khi đã lưu, rồi vào lại (AC-11).
4. Đồng hồ đấu giá khi dừng và chạy lại (AC-10).
5. Ghi lỗi đúng lúc hẹn giờ vắng nổ: ván vẫn tạm dừng được sau đó.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | packages/rules/src/pause.test.ts |
| AC-02 | Unit | P1.1 | packages/rules/src/pause.test.ts |
| AC-15 | Unit | P1.1 | packages/rules/src/pause.test.ts |
| AC-03 | Unit | P2.1 | apps/server/src/seats.test.ts |
| AC-21 | Unit | P2.1 | apps/server/src/save.test.ts |
| AC-04 | E2E | P3.1 | apps/web/e2e/pause.spec.ts |
| AC-05 | E2E | P3.1 | apps/web/e2e/pause.spec.ts |
| AC-06 | E2E | P3.1 | apps/web/e2e/pause.spec.ts |

## Phase 1 · Luật

### Task P1.1: Tạm dừng, phiếu, cho rời ván
**Phủ:** AC-01, AC-02, AC-15

**Files:**
- Mới: `packages/rules/src/pause.ts`; Sửa: `packages/rules/src/index.ts`
- Test: `packages/rules/src/pause.test.ts`

**Interfaces:**
- Tạo ra: `PauseReason`, `pauseAfter`, `voteResult`, `canRemove` theo mục 7.3 của spec.

- [x] **Bước 1: Viết code.**
- [x] **Bước 2: Viết test** với giá trị ở cột Then.
- [x] **Bước 3: Chạy.** `pnpm --filter @benden/rules exec vitest run src/pause.test.ts` → PASS.
- [x] **Bước 4: Commit.** `CN-12 P1.1: luật tạm dừng và phiếu`.

## Phase 2 · Máy chủ

### Task P2.1: Giao thức 13, state, bản lưu 4, nhận ghế
**Phủ:** AC-03, AC-21

**Files:**
- Sửa: `packages/protocol/src/index.ts`, `apps/server/src/{state,save,store,seats,lobby}.ts`
- Test: `apps/server/src/{seats,save,store}.test.ts`
- Sửa: spec CN-11 (Then của AC-02, AC-03), spec CN-10 (AC-12), mỗi spec một dòng mục 9

**Interfaces:**
- Tạo ra: `PauseSnapshot`, `VoteSnapshot`, `PlayerSnapshot.absent`, `BankruptSnapshot.reason`, `SEAT_MOVED_CODE = 4409`; `readableSave(version: number): boolean`; `decideJoin` không nhận `connected`.

- [x] **Bước 1: Viết code.**
- [x] **Bước 2: Viết test** AC-03, AC-21.
- [x] **Bước 3: Chạy.** `pnpm --filter @benden/server exec vitest run` → PASS.

### Task P2.2: `GameRoom`: vắng, chuyển ghế, phiếu, bỏ cuộc
**Phủ:** —

**Files:**
- Sửa: `apps/server/src/GameRoom.ts`

- [x] **Bước 1: Viết code** theo mục 7 của spec.
- [x] **Bước 2: Chạy thử hai, ba client với PostgreSQL**: script tạm đi qua AC-07 → AC-20, không commit.
- [x] **Bước 3: Commit** P2.1 và P2.2.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm build`.

## Phase 3 · Giao diện

### Task P3.1: Dải tạm dừng, phiếu, Bỏ cuộc, tab mất quyền
**Phủ:** AC-04, AC-05, AC-06

**Files:**
- Mới: `apps/web/src/Pause.tsx`
- Sửa: `apps/web/src/{App,Home}.tsx`, `apps/web/src/net/useGame.ts`, `apps/web/src/index.css`
- Test: `apps/web/e2e/pause.spec.ts`

- [x] **Bước 1: Viết code** theo mục 5 và 7.6 của spec.
- [x] **Bước 2: Viết test** AC-04, AC-05, AC-06.
- [x] **Bước 3: Chạy.** `pnpm --filter @benden/web e2e` → tất cả PASS.
- [x] **Bước 4: Commit.** `CN-12 P3.1: giao diện tạm dừng`.

### Task P3.2: Soi màn hình, cập nhật tài liệu
**Phủ:** —

- [x] **Bước 1: Chụp dải tạm dừng, phiếu, màn kết thúc.**
- [x] **Bước 2: Ghi kết quả AC; sửa `docs/code.md`.**
- [x] **Bước 3: Commit.** `CN-12: hoàn tất`.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm test`, `pnpm build`, `node scripts/quy-trinh/soat-ac.mjs CN-12`.

## Phạm vi ảnh hưởng
Như mục 8 của spec.

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Triển khai lại khi có ván đang chơi | `SAVE_VERSION` 4 đọc được bản 3; trang cũ phải tải lại |
