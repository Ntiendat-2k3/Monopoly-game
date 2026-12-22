# CN-14 · Chọn nhân vật và chân dung 2D: Plan

> Spec: spec.md · Branch: feature/CN-14-chon-nhan-vat-va-chan-dung-2d · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Mỗi nhân vật có chân dung đổi nét theo việc trong ván, tiền thuê bay giữa hai chân dung, huy hiệu chủ trên mép ô.

**Architecture:** `moods.ts` thuần: nét thường từ trạng thái, phản ứng từ hai ảnh chụp liền nhau. `usePlayback` trong `App.tsx` hẹn giờ phản ứng khi quân tới nơi. `Portrait.tsx` vẽ SVG; `Owners.tsx` vẽ gộp vạch và huy hiệu.

**Tech Stack:** React 19, SVG, Web Animations API, three `InstancedMesh`, Playwright.

## Global Constraints
- Không đổi giao thức, không đổi luật. Chân dung không chặn nút nào (BR-12).
- Mọi tài nguyên mới ghi vào `docs/tai-nguyen.md` (BR-14).

## Review Focus
1. Việc mới tới khi phản ứng cũ chưa hết: hẹn giờ cũ phải huỷ.
2. Danh sách người chơi đang ẩn ở thẻ khác: không có tiền bay.
3. Vào lại ván: không diễn lại việc cũ.
4. Ô ở bốn cạnh bàn: huy hiệu không chạm quân ở cả bốn chỗ đứng.
5. Bốn người trên điện thoại dọc: danh sách cuộn được, không tràn ngang.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | E2E | P1.1 | apps/web/e2e/portraits.spec.ts |
| AC-02 | E2E | P1.1 | apps/web/e2e/portraits.spec.ts |
| AC-03 | E2E | P1.1 | apps/web/e2e/portraits.spec.ts |
| AC-04 | E2E | P1.1 | apps/web/e2e/portraits.spec.ts |
| AC-05 | E2E | P1.1 | apps/web/e2e/portraits.spec.ts |

## Phase 1 · Chân dung và huy hiệu

### Task P1.1: Nét mặt, chân dung, tiền bay, huy hiệu chủ lô
**Phủ:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12

**Files:**
- Mới: `apps/web/src/moods.ts`, `face.ts`, `Portrait.tsx`, `docs/tai-nguyen.md`
- Sửa: `apps/web/src/App.tsx`, `Lobby.tsx`, `characters.tsx`, `index.css`, `board/Owners.tsx`, `board/layout.ts`, `board/placement.ts`
- Test: `apps/web/e2e/portraits.spec.ts`

**Interfaces:**
- Tạo ra: `restingMood(s, id): Mood`, `reactions(prev, next, roll, reduced): Reaction | null`, `<Portrait character mood size hop>`, `ownerMarks(owners, players): OwnerMark[]`

- [x] **Bước 1:** `moods.ts`, `face.ts`, `Portrait.tsx`; xem đủ 28 hình.
- [x] **Bước 2:** Phòng chờ, danh sách người chơi, tiền bay.
- [x] **Bước 3:** Vạch và huy hiệu chủ lô.
- [x] **Bước 4:** Năm test; chơi hai trang, một trang cỡ điện thoại.
- [x] **Bước 5:** `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm e2e`.
