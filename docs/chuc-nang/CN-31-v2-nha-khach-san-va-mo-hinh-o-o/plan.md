# CN-31 · v2: nhà, khách sạn và mô hình ở ô: Plan

> Spec: spec.md · Branch: feature/CN-31-v2-nha-khach-san-va-mo-hinh-o-o · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Trên bàn v2, nhà, khách sạn, mô hình ở các ô không phải đất và xe cảnh sát cùng kiểu giống thật như phố quanh hồ.

**Tech Stack:** three r187, React Three Fiber 9, Vitest

## Global Constraints
- v1 không đổi; mọi thứ nằm sau `?v2`.
- Chất liệu CC0, ghi nguồn ở `art/source/v2/README.md`.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | apps/web/src/board-v2/homes.test.ts |
| AC-02 | Unit | P1.1 | apps/web/src/board-v2/homes.test.ts |
| AC-03 | Unit | P1.2 | apps/web/src/board-v2/homes.test.ts |

## Phạm vi ảnh hưởng
Như mục 8 của spec.

## Phase 1 · Nhà, khách sạn, mô hình ô

### Task P1.1: Mô hình các ô không phải đất
**Phủ:** AC-01, AC-02

- [x] Dựng mẫu bằng Blender, thêm vào gói, xếp lên ô.
- [x] Test AC-01, AC-02.

### Task P1.2: Nhà, khách sạn, xe cảnh sát
**Phủ:** AC-03

- [x] Tách `growing.ts`, vẽ gộp nhà và khách sạn, mờ khi che quân, chạm chọn ô, dùng nhà v1 khi gói lỗi.
- [x] Xe bán tải cảnh sát.
- [x] So ảnh, đo khung hình, cập nhật `docs/code.md`.
- [x] Test AC-03.
