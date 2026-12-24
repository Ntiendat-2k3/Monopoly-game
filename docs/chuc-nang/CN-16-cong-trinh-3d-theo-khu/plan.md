# CN-16 · Công trình 3D theo khu: Plan

> Spec: spec.md · Branch: feature/CN-16-cong-trinh-3d-theo-khu · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Mỗi khu có nhà và khách sạn riêng, đếm được, không che mất quân hay tên ô.

**Architecture:** Script Blender dựng 10 mẫu. `placement.ts` đổi cấp lô thành chỗ đứng, `Buildings.tsx` vẽ mỗi cặp (mẫu, vật liệu) bằng một `InstancedMesh`.

**Tech Stack:** Blender 5.3 (Python), three r187, R3F 9, drei `useGLTF`, Playwright.

## Global Constraints
- NODE tối đa 1.200 tam giác, HOTEL tối đa 5.000; đế 2,40 × 2,04; gốc giữa đáy; vật liệu `Palette`, `Signal`, `Pulse`.
- Tối đa 30 lệnh vẽ cho công trình. Không ghi đè file trong `art/source/cypherpunk`.

## Review Focus
1. Vào lại ván: công trình có sẵn hiện ngay, không mọc lại.
2. Bán khách sạn về 4 nhà: khách sạn thu lại rồi nhà mọc lên.
3. Kéo để xoay bàn trên công trình: không chọn ô.
4. Mẫu tải lỗi: có khối thay thế, bàn vẫn dùng được.
5. State mới mà cấp nhà không đổi: không chạy lại hiệu ứng.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | E2E | P1.1 | apps/web/e2e/buildings.spec.ts |
| AC-02 | E2E | P2.1 | apps/web/e2e/buildings.spec.ts |

## Phase 1 · Mô hình

### Task P1.1: 10 mẫu theo khu
**Phủ:** AC-01, AC-03

**Files:**
- Mới: `art/source/buildings/build.py`, `buildings.blend`, `art/export/buildings/*.glb`, `apps/web/src/assets/models/buildings/*.glb`
- Test: `apps/web/e2e/buildings.spec.ts`

- [x] **Bước 1:** Viết `build.py`, chạy Blender nền, xem ảnh trước và sau.
- [x] **Bước 2:** Test AC-01 đọc thẳng từng GLB.

## Phase 2 · Trên bàn

### Task P2.1: Xếp và vẽ gộp
**Phủ:** AC-02, AC-04, AC-08, AC-09, AC-10

**Files:**
- Mới: `apps/web/src/board/placement.ts`, `apps/web/src/board/Buildings.tsx`
- Sửa: `apps/web/src/board/Board.tsx`, `layout.ts`, `Labels.tsx`, `Tokens.tsx`, `apps/web/src/App.tsx`

**Interfaces:**
- Tạo ra: `placeBuildings(levels: Levels): PlacedBuilding[]`, `labelAnchor(id)`, `tokenPlacement(tile, i)`

- [x] **Bước 1:** `placeBuildings`, `InstancedMesh`, khối thay thế.
- [x] **Bước 2:** Test AC-02.

### Task P2.2: Hiệu ứng và làm mờ
**Phủ:** AC-05, AC-06, AC-07

**Files:**
- Sửa: `apps/web/src/board/Buildings.tsx`

- [x] **Bước 1:** Mọc, thu trong 0,3 giây; bỏ khi giảm chuyển động.
- [x] **Bước 2:** Đục lưới điểm phần trên sảnh khi che quân hay tên ô; chụp bốn hướng.
- [x] **Bước 3:** `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm e2e`.

## Phase 3 · Nhà riêng từng ô, cốc xóc xúc xắc, vòng chờ (DY-11)

### Task P3.1: 75 mẫu nhà theo ô và cấp
**Phủ:** AC-01, AC-02
- [x] `art/source/buildings/nha.py`: thân theo khu và cấp, vật biểu tượng theo ô.
- [x] `placement.ts`, `Buildings.tsx`: mỗi ô một nhà, tải mẫu khi cần, tải trước cấp kế tiếp.

### Task P3.2: Cốc úp đĩa, giữ kín kết quả (CN-19/AC-06, AC-12)
- [x] `Cup.tsx`, `Dice.tsx`, tiếng xóc; bảng dừng ở trạng thái trước tới khi mở cốc; bot chờ xóc xong.

### Task P3.3: Một vòng xoay, nút và bảng êm (CN-17/AC-16)
- [x] `Waiting.tsx`; nút lún, bảng trượt.

## Phase 4 · Nhà con, huy hiệu chủ ô, hình nét (DY-15)

### Task P4.1: Nhà con và khách sạn trên dải màu
**Phủ:** AC-01, AC-02, AC-04, AC-05, AC-06
- [x] `art/source/buildings/nha_con.py`: 5 mẫu nhà con; gỡ 60 mẫu cấp 1–4 khỏi bản web.
- [x] `placement.ts`, `Buildings.tsx`: dãy nhà con vẽ một lệnh mỗi ô, nhà mới bật lên, nhà cũ dịch sang.

### Task P4.2: Huy hiệu mặt nhân vật (CN-14/AC-05)
- [x] `Owners.tsx`, `layout.ts`: bốn mặt chung một ảnh, xoay cùng chiều với chữ trên ô.

### Task P4.3: Giữ nét trên điện thoại (CN-17/AC-18, AC-19)
- [x] `pace.ts`, `look.ts`, `Scene.tsx`: bỏ quầng sáng trước, giảm độ nét sau.
