# CN-29 · v2: biển, bãi cát và ánh sáng thật: Plan

> Spec: spec.md · Branch: feature/CN-29-v2-bien-bai-cat-va-anh-sang-that · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Mở `?v2` là thấy đảo cát, biển sóng, nắng thật và chơi được đủ ván; link thường vẫn là v1.

**Architecture:** Tách khung vẽ chung khỏi `Scene.tsx` thành `Frame.tsx`, v1 và v2 mỗi bên đưa phần nhìn của mình vào. `load.ts` chọn gói theo `newLook()`. Cảnh mới chuyển từ bản mẫu (`canh.js`) sang TypeScript trong `board-v2/`.

**Tech Stack:** three r187, React Three Fiber 9, GLSL qua `onBeforeCompile` và `ShaderMaterial`, Vitest, Playwright

## Global Constraints
- v1 không đổi hành vi, không tải thêm gói hay chất liệu của v2.
- Khoá nhớ: `chaytui.v2`; `?v2` bật, `?v2=0` tắt; link mời không kèm.
- Mặt nước ở -0,3; cảnh nền 30 khung mỗi giây; mức 0 và giảm chuyển động thì đứng yên.
- Chất liệu Poly Haven, CC0, ghi nguồn ở `art/source/v2/README.md`.
- File ngoài `board/`, `board-v2/` không import three.

## Review Focus
1. Gói chất liệu tải lỗi giữa chừng: ván vẫn có bàn v1.
2. Mất ngữ cảnh WebGL: phản chiếu và ảnh phải còn.
3. Vật tự sáng (viền chọn, dấu chủ) không ngả màu vì ACES.
4. Trình duyệt chặn `localStorage`: `?v2` vẫn dùng được trong lần mở đó.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | E2E | P1.1 | apps/web/e2e/look.spec.ts |
| AC-02 | E2E | P2.2 | apps/web/e2e/look.spec.ts |
| AC-03 | Unit | P1.1 | apps/web/src/settings.test.ts |
| AC-04 | Unit | P1.2 | apps/web/src/board-v2/shore.test.ts |

## Phạm vi ảnh hưởng
Như mục 8 của spec.

## Phase 1 · Đường vào v2 và mặt đất

### Task P1.1: Công tắc `?v2` và khung vẽ chung
**Phủ:** AC-01, AC-03

**Files:**
- Sửa: `apps/web/src/settings.ts`, `load.ts`, `BoardFrame.tsx`, `board/Scene.tsx`, `board/Island.tsx`
- Mới: `apps/web/src/board/Frame.tsx`, `board/ambient.ts`, `board-v2/Scene.tsx`
- Test: `apps/web/src/settings.test.ts`, `apps/web/e2e/look.spec.ts`

**Interfaces:**
- Tạo ra: `newLook(search: string, store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): boolean`; `Frame(props: SceneProps & Events & { look: Look })` với `Look = { name: 'v1' | 'v2'; tone: boolean; sea: string; Backdrop: ComponentType<{ quality; alive; playing; onLit }>; Tiles: ComponentType<{ numbers }> }`; `useAmbient(alive: boolean, draw: (t: number) => void)`.

- [ ] Tách `Frame.tsx`, `ambient.ts`; v1 chạy như cũ.
- [ ] `newLook`, chọn gói trong `loadScene`, lỗi thì về v1; `data-look` trên khung bàn.
- [ ] Test AC-01, AC-03.

### Task P1.2: Đường bờ, mặt đất, gói chất liệu
**Phủ:** AC-04

**Files:**
- Mới: `apps/web/src/board-v2/{shore,pack,water,Ground}.ts(x)`, `apps/web/src/assets/v2/dat.bin`, `art/source/v2/`
- Test: `apps/web/src/board-v2/shore.test.ts`

**Interfaces:**
- Tạo ra: `shore(x, z)`, `landHeight(d)`, `rayTo(angle, d)`, `waveHeight(x, z, t)`, `SHORE_GLSL`; `loadPack(url): Promise<Record<string, Blob>>`; `shared` là các uniform dùng chung; `UNDERWATER_GLSL`.

- [ ] Chuyển mã, đóng gói chất liệu, viết README nguồn.
- [ ] Test AC-04.

## Phase 2 · Biển, nắng, so với bản mẫu

### Task P2.1: Biển, hồ, nắng và phản chiếu
**Phủ:** —

**Files:**
- Mới: `apps/web/src/board-v2/{Water,Stage,Tiles}.tsx`

- [ ] Chuyển mã; mức 0 dùng bản nhẹ bằng `#define LITE`.
- [ ] Chụp cùng góc với bản mẫu, chỉnh tới khi giống (AC-06), xem AC-07, AC-08, AC-11.

### Task P2.2: Chơi thử hai người, đo, tài liệu
**Phủ:** AC-02

**Files:**
- Sửa: `docs/code.md`
- Test: `apps/web/e2e/look.spec.ts`

- [ ] Test AC-02; đo khung hình; chạy `pnpm typecheck`, `pnpm build`, `pnpm test`, E2E; soát AC; ghi kết quả vào spec.
