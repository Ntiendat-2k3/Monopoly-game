# CN-32 · v2: rồng quanh đảo: Plan

> Spec: spec.md · Branch: feature/CN-32-v2-rong-quanh-dao · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Quanh đảo của v2 có một con rồng đen ánh tím và ngọc: lâu lâu lượn qua, có chuyện lớn trong ván thì trồi lên gầm.

**Tech Stack:** three r187, React Three Fiber 9, Vitest

## Global Constraints
- v1 không đổi; mọi thứ nằm sau `?v2`.
- Chất liệu CC0, ghi nguồn ở `art/source/v2/README.md`.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | apps/web/src/board-v2/dragonSwim.test.ts |
| AC-02 | Unit | P1.1 | apps/web/src/board-v2/dragonSwim.test.ts |
| AC-03 | Unit | P1.2 | apps/web/src/board/omens.test.ts |
| AC-04 | Unit | P1.2 | apps/web/src/board-v2/dragonSwim.test.ts |
| AC-05 | Unit | P1.1 | apps/web/src/board-v2/dragonSwim.test.ts |

## Phạm vi ảnh hưởng
Như mục 8 của spec.

## Phase 1 · Rồng

### Task P1.1: Rồng lượn quanh đảo
**Phủ:** AC-01, AC-02, AC-05

- [x] Gói `rong.bin`, dựng hình, vật liệu, đường bơi, bọt và sương.
- [x] Test AC-01, AC-02, AC-05.

### Task P1.2: Rồng theo chuyện trong ván
**Phủ:** AC-03, AC-04

- [x] Báo chuyện lớn, gầm, lặn, ngọc bay vào ô, quấn hải đăng, tiếng, góc nhìn, màn kết.
- [x] So ảnh, đo khung hình, cập nhật `docs/code.md`.
- [x] Test AC-03, AC-04.
