# CN-18 · Mô hình phà, ô sự kiện, ô đặc biệt và bến cảng: Plan

> Spec: spec.md · Branch: feature/CN-18-mo-hinh-pha-o-su-kien-o-dac-biet-va · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Chín ô không phải lô có mô hình riêng nhận ra được, giữa bàn là bến cảng.

**Architecture:** Tách bộ dựng khối của CN-16 thành `modelkit.py`, script mới dựng 7 mẫu. `placement.ts` xếp chín mô hình, `Scenery.tsx` vẽ chúng và bến cảng; phần làm mờ của khách sạn tách ra `fade.ts` để dùng chung.

**Tech Stack:** Blender 5.3 (Python), three r187, R3F 9, drei `useGLTF`, `useProgress`, Playwright.

## Global Constraints
- Mỗi mẫu tối đa 5.000 tam giác, vật liệu `Palette`, `Signal`, `Pulse`, gốc giữa đáy; mẫu ô có đế 2,40 × 2,04, bến cảng tối đa 5,00 × 5,00.
- Tối đa 30 lệnh vẽ thêm. Ô 18 là phà ô 06 lật gương. Bến cảng tải sau cùng.

## Review Focus
1. Phà lật gương: mặt không bị lộn trong ra ngoài.
2. Quân đứng sau mô hình ô: mô hình mờ đi, quân đi khỏi thì rõ lại.
3. Kéo để xoay bàn trên mô hình ô: không chọn ô.
4. Một mẫu ô tải lỗi: bến cảng vẫn tải, ô có khối thay thế.
5. 10 GLB của CN-16 không đổi sau khi tách bộ dựng khối.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | E2E | P1.1 | apps/web/e2e/scenery.spec.ts |
| AC-02 | E2E | P2.1 | apps/web/e2e/scenery.spec.ts |
| AC-03 | E2E | P2.1 | apps/web/e2e/scenery.spec.ts |

## Phase 1 · Mô hình

### Task P1.1: Bộ dựng khối chung và 7 mẫu
**Phủ:** AC-01, AC-04

**Files:**
- Mới: `art/source/modelkit.py`, `art/source/scenery/build.py`, `scenery.blend`, `art/export/scenery/*.glb`, `apps/web/src/assets/models/scenery/*.glb`, `apps/web/e2e/glb.ts`
- Sửa: `art/source/buildings/build.py`, `apps/web/e2e/buildings.spec.ts`
- Test: `apps/web/e2e/scenery.spec.ts`

- [x] **Bước 1:** Tách `modelkit.py`, dựng lại 10 mẫu vào thư mục tạm, so từng byte.
- [x] **Bước 2:** Dựng 7 mẫu, xem ảnh trước và sau.
- [x] **Bước 3:** Test AC-01 đọc thẳng từng GLB.

## Phase 2 · Trên bàn

### Task P2.1: Xếp, vẽ, tải sau cùng
**Phủ:** AC-02, AC-03, AC-05, AC-06, AC-07, AC-08, AC-09

**Files:**
- Mới: `apps/web/src/board/Scenery.tsx`, `Fallback.tsx`, `fade.ts`
- Sửa: `apps/web/src/board/placement.ts`, `Board.tsx`, `Buildings.tsx`

**Interfaces:**
- Tạo ra: `placeTileModels(): PlacedTileModel[]`, `fadingMaterial(source, from, perInstance)`, `hides(camera, b, volume, points)`

- [x] **Bước 1:** `placeTileModels`, `Scenery`, khối thay thế, bến cảng tải sau cùng.
- [x] **Bước 2:** Làm mờ khi che quân; chụp bốn hướng.
- [x] **Bước 3:** Test AC-02, AC-03.
- [x] **Bước 4:** `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm e2e`.
