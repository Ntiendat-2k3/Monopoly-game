# CN-33 · v2 thành mặc định, chọn hình cũ hay mới: Plan

> Spec: spec.md · Branch: feature/CN-33-v2-thanh-mac-dinh-chon-hinh-cu-hay-moi · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Ai mở game cũng thấy hình mới; đổi về hình cũ được trong Tuỳ chọn.

**Tech Stack:** React 19, React Three Fiber 9, Vitest, Playwright

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | apps/web/src/settings.test.ts |
| AC-02 | E2E | P1.1 | apps/web/e2e/look.spec.ts |
| AC-06 | E2E | P1.2 | apps/web/e2e/performance.spec.ts |

## Phạm vi ảnh hưởng
Như mục 8 của spec.

## Phase 1 · Mặc định và chọn hình

### Task P1.1: Hình mới là mặc định, đổi được trong Tuỳ chọn
**Phủ:** AC-01, AC-02

- [ ] `chosenLook`, `useLook`, nút "Hình ảnh", nạp gói theo lựa chọn, mức hình nhớ riêng.
- [ ] Test AC-01, AC-02.

### Task P1.2: Màu nút hợp cảnh mới, trần số lệnh vẽ
**Phủ:** AC-06

- [ ] Biến màu theo `data-look`, so ảnh hai khổ, cập nhật `docs/code.md`.
- [ ] Test AC-06.
