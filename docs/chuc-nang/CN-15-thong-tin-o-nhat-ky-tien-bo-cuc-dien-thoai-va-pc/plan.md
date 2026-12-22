# CN-15 · Thông tin ô, nhật ký tiền, bố cục điện thoại và PC: Plan

> Spec: spec.md · Branch: feature/CN-15-thong-tin-o-nhat-ky-tien-bo-cuc · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Chạm ô thấy đủ thông tin, mọi khoản tiền có trong nhật ký, chơi được trên điện thoại dọc.

**Architecture:** `tileInfo` là hàm thuần trong rules; nhật ký là mảng trong state công khai, ghi ở máy chủ cùng lệnh làm đổi tiền; web chỉ hiện. Bố cục đổi bằng CSS, thẻ chỉ có ở màn hình dọc hẹp.

**Tech Stack:** `@colyseus/schema` 5, React 19, R3F 9, drei; không thêm thư viện.

## Global Constraints
- `LOG_LIMIT = 100`; `PROTOCOL_VERSION = 14`; `SAVE_VERSION = 5`, đọc được 3 và 4.
- Mỗi dòng nhật ký là một khoản từ một bên sang một bên; ngân hàng là chuỗi rỗng; dòng 0 CR chỉ cho đổi vị trí và rời ván.
- Ô xây được: `#7CFF6B`. Nhịp sáng 0,4 giây; giảm chuyển động thì không có nhịp.
- Giữ mọi `data-testid` đang có.

## Review Focus
1. Lưu lỗi rồi hoàn tác: nhật ký quay về cùng ván (P1.2).
2. Quá 100 dòng: trình duyệt và máy chủ vẫn giống nhau (kịch bản tạm ở P1.2).
3. Trả nợ, phá sản có chủ nợ, giao dịch CR hai chiều: tổng khớp số dư (kịch bản tạm ở P1.2).
4. Đấu giá mở khi đang ở thẻ Nhật ký trên điện thoại: khung bỏ giá vẫn thấy (P2.2).
5. Máy không cho dùng `localStorage`: nút Giảm chuyển động vẫn chạy trong phiên (P2.1).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01, AC-02, AC-03 | Unit | P1.1 | packages/rules/src/info.test.ts |
| AC-04 | Unit | P1.2 | apps/server/src/log.test.ts |
| AC-05, AC-06, AC-07 | E2E | P2.3 | apps/web/e2e/layout.spec.ts |
| AC-08, AC-09 | Không (Demo) | P1.2 | kịch bản tạm |
| AC-10 … AC-16 | Không (Demo) | P2.1, P2.2 | đi tay |

## Phase 1 · Luật và máy chủ

### Task P1.1: Thông tin ô
**Phủ:** AC-01, AC-02, AC-03

**Files:**
- Mới: `packages/rules/src/info.ts`, `info.test.ts`; sửa `index.ts`

**Interfaces:**
- Tạo ra: `tileInfo(input: { tile; me; credits; owners; levels; mortgaged }): TileInfo | null`

- [x] **Bước 1: Viết code** theo spec 7.3, dùng `rentOf`, `BUILD_COST`.
- [x] **Bước 2: Test AC-01, 02, 03**, `pnpm --filter @benden/rules test` pass.
- [x] **Bước 3: Commit** `CN-15 P1.1: thông tin ô`.

### Task P1.2: Nhật ký ở máy chủ
**Phủ:** AC-04, AC-08, AC-09

**Files:**
- Mới: `apps/server/src/log.ts`, `log.test.ts`
- Sửa: `packages/protocol/src/index.ts`, `apps/server/src/{state,save,GameRoom}.ts`, `save.test.ts`

**Interfaces:**
- Tạo ra: `LogEntry`, `LogReason`, `GameSnapshot.log`; `addLog(state, entry: Omit<LogEntry, 'seq'>)`, `LOG_LIMIT`

- [x] **Bước 1: Viết code**, ghi ở mọi chỗ gán `credits` và lúc vào ô 09.
- [x] **Bước 2: Test AC-04**, `pnpm --filter @benden/server test` pass.
- [x] **Bước 3: Kịch bản tạm:** nhiều ván ngẫu nhiên, sau mỗi lệnh cộng nhật ký và so với CR từng người.
- [x] **Bước 4: Commit** `CN-15 P1.2: nhật ký tiền, giao thức 14`.

## Phase 2 · Giao diện

### Task P2.1: Bàn: chọn ô, ô xây được, toàn bàn, giảm chuyển động
**Phủ:** AC-10, AC-11, AC-12, AC-13, AC-14, AC-15

**Files:**
- Mới: `apps/web/src/settings.ts`, `apps/web/src/board/View.tsx`, `board/Labels.tsx`; sửa `board/Board.tsx`, `board/layout.ts`

**Interfaces:**
- Tạo ra: `useReduceMotion(): [boolean, (v: boolean) => void]`, `<View fitKey reduced onZoom />`, `<Board levels selected buildable reduced onSelect />`, `<LabelLayer layer ownerBadge compact />`, `<LabelTracker layer />`

- [x] **Bước 1: Viết code**
- [x] **Bước 2: `pnpm typecheck`** không lỗi.

### Task P2.2: Bảng thông tin ô, nhật ký, bố cục
**Phủ:** AC-16

**Files:**
- Mới: `apps/web/src/TilePanel.tsx`, `LogPanel.tsx`; sửa `App.tsx`, `index.css`, `index.html`

- [x] **Bước 1: Viết code**
- [x] **Bước 2: `pnpm typecheck`, `pnpm build`** không lỗi.

### Task P2.3: E2E và đi tay
**Phủ:** AC-05, AC-06, AC-07

**Files:**
- Mới: `apps/web/e2e/layout.spec.ts`

- [x] **Bước 1: Viết test**, chạy cả bộ e2e.
- [x] **Bước 2: Chụp màn hình** PC và điện thoại, soát AC-10 đến AC-16.
- [x] **Bước 3: Commit** `CN-15 P2: …`, ghi kết quả vào spec, sửa `docs/code.md`.

## Phạm vi ảnh hưởng
Như khối ở mục 8 của spec.

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Sót một chỗ đổi CR | Kịch bản tạm ở P1.2 cộng lại toàn bộ |
| Đổi cột bên làm hỏng test cũ | Giữ `data-testid`, chạy cả bộ e2e |
