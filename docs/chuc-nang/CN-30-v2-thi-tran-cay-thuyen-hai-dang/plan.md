# CN-30 · v2: thị trấn, cây, thuyền, hải đăng: Plan

> Spec: spec.md · Branch: feature/CN-30-v2-thi-tran-cay-thuyen-hai-dang · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Đảo v2 có phố nhà ống, làng mái ngói, chợ, hội chợ, hải đăng, cầu tàu, cây, thuyền giống bản mẫu "Đảo thật và rồng".

**Tech Stack:** three r187, React Three Fiber 9, Vitest

## Global Constraints
- v1 không đổi; mọi thứ nằm sau `?v2`.
- Chất liệu CC0, ghi nguồn ở `art/source/v2/README.md`.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | apps/web/src/board-v2/town.test.ts |
| AC-02 | Unit | P1.2 | apps/web/src/board-v2/town.test.ts |

## Phạm vi ảnh hưởng
Như mục 8 của spec.

## Phase 1 · Thị trấn và cảnh động

### Task P1.1: Gói mô hình và vật liệu
**Phủ:** AC-01

- [x] Xuất GLB, nén thành `pho.bin`, đọc và gộp trong game.
- [x] Test AC-01.

### Task P1.2: Bố trí, cảnh động, bóng tiếp đất
**Phủ:** AC-02

- [x] Chuyển bố trí từ bản mẫu, dựng cây, thuyền, xe, đu quay, hải âu.
- [x] So ảnh với bản mẫu, đo khung hình, cập nhật `docs/code.md`.
- [x] Test AC-02.
