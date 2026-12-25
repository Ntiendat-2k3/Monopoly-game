# CN-17 · Hiệu năng, tải dần và chỉ số trên thiết bị thật: Plan

> Spec: spec.md · Branch: feature/CN-17-hieu-nang-tai-dan-va-chi-so-tren-thi · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Màn đầu không chờ phần 3D, ván sống qua mất ngữ cảnh WebGL, đo được số thật trên điện thoại, mỗi ván để lại chỉ số kinh tế.

**Architecture:** Cảnh 3D thành gói riêng `board/Scene.tsx`, `BoardFrame.tsx` nạp và dựng lại nó. `perf.ts` giữ số đo, `board/Meter.tsx` đếm khung. Máy chủ so hai bản lưu liền nhau bằng hàm thuần `trackEconomy`.

**Tech Stack:** React 19, R3F 9, three r187, Colyseus 0.18, Vitest, Playwright.

## Global Constraints
- Không đổi giao thức, không đổi luật. Bàn 3D không chặn nút nào (BR-12).
- Gói màn đầu không quá 250 KB sau nén.

## Review Focus
1. Bản lưu 5 của ván đang dở: khôi phục được, chỉ số bắt đầu từ lúc đó.
2. Ghi lỗi hay lệnh trùng: chỉ số không đếm hai lần.
3. Mất ngữ cảnh khi tab ẩn: chờ mở lại tab rồi mới dựng khung mới.
4. Khung vẽ cũ bị gỡ cũng báo mất ngữ cảnh: không tính là lần mất mới.
5. Bấm ô sau khi vẽ gộp: đúng ô, kéo xoay thì không chọn.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | E2E | P1.1 | apps/web/e2e/performance.spec.ts |
| AC-02 | Unit | P1.3 | apps/server/src/economy.test.ts |
| AC-03 | E2E | P1.1 | apps/web/e2e/performance.spec.ts |
| AC-04 | E2E | P1.2 | apps/web/e2e/performance.spec.ts |
| AC-13 | E2E | P2.1 | apps/web/e2e/performance.spec.ts |
| AC-14 | E2E | P2.2 | apps/web/e2e/performance.spec.ts |
| AC-16 | E2E | P2.3 | apps/web/e2e/performance.spec.ts |
| AC-17 | E2E | P3.1 | apps/web/e2e/performance.spec.ts |
| AC-18 | Unit | P3.2, P4.2 | apps/web/src/board/pace.test.ts |
| AC-22 | Unit | P4.2 | apps/web/src/board/pace.test.ts |

## Phase 1 · Tải dần, phục hồi, số đo

### Task P1.1: Gói 3D riêng, thông báo ở chỗ bàn, dựng lại khi mất ngữ cảnh
**Phủ:** AC-01, AC-03, AC-05, AC-06, AC-09, AC-10

**Files:**
- Mới: `apps/web/src/BoardFrame.tsx`, `board/Scene.tsx`, `board/pose.ts`, `board/LabelTracker.tsx`
- Sửa: `apps/web/src/App.tsx`, `index.css`, `board/{Board,motion,Dice,Tokens,Labels}`, `e2e/motion.spec.ts` (đường import)
- Test: `apps/web/e2e/performance.spec.ts`

- [x] **Bước 1:** Tách `pose.ts`, `LabelTracker.tsx`, `Scene.tsx`; `BoardFrame` nạp cảnh.
- [x] **Bước 2:** Mất ngữ cảnh: chờ 2 giây rồi dựng khung mới, tối đa 3 lần trong một phút.
- [x] **Bước 3:** Vẽ gộp nền ô và dải màu.

### Task P1.2: Bảng đo `?do=1`
**Phủ:** AC-04, AC-07, AC-08, AC-12

**Files:**
- Mới: `apps/web/src/perf.ts`, `MeterPanel.tsx`, `board/Meter.tsx`

- [x] **Bước 1:** Mốc bấm được, số byte, p95, bản chữ để chép.
- [x] **Bước 2:** Đo 10 giây, 30 phút với bàn tự xoay.

### Task P1.3: Chỉ số kinh tế
**Phủ:** AC-02, AC-11, AC-12

**Files:**
- Mới: `apps/server/src/economy.ts`, `economy.test.ts`
- Sửa: `apps/server/src/save.ts`, `GameRoom.ts`

**Interfaces:**
- Tạo ra: `trackEconomy(stats: EconomyStats | null, prev: GameSnapshot | null, next: GameSnapshot): EconomyStats`

- [x] **Bước 1:** `trackEconomy`; ghi vào bản lưu 6.
- [x] **Bước 2:** `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm e2e`; đo trước và sau.

## Phase 2 · Mở trang nhanh, bấm là phản hồi (DY-10)

### Task P2.1: Màn đầu nhẹ, tải trước đúng thứ cần
**Phủ:** AC-13
- [x] Tách `Game.tsx` khỏi `App.tsx`; `load.ts` giữ thứ tự tải ngầm; `auth-js` thay `supabase-js`.
- [x] `index.html` vẽ sẵn nền, khai tải sớm; ảnh nhân vật thêm cỡ 720.
- [x] Đo tải trước và sau; đăng nhập, quay về từ link, Google, email chạy như bản cũ.

### Task P2.2: Phản hồi ngay, hết khựng do biên dịch
**Phủ:** AC-14
- [x] `pending` trong `useGame.ts`; nút "Đang tung…"; xúc xắc lắc tại chỗ.
- [x] `warm.ts`, `Spares.tsx`, hai tấm chữ vẽ sẵn, nhớ mức hình.
- [x] Đo trong ván trước và sau.

### Task P2.3: Một vòng xoay cho mọi lúc chờ (DY-11)
**Phủ:** AC-16
- [x] Làm chung trong nhánh CN-16 (phase 3).

## Phase 3 · Giảm tải CPU, GPU (DY-12)

### Task P3.1: Mỗi khung ít việc hơn
**Phủ:** AC-17
- [x] Gộp mẫu GLB, vật liệu chung; giữ bóng và nhãn khi chỉ camera chuyển động; quầng sáng gộp lượt; đèn cột vẽ sẵn.
- [x] Bàn chỉ dựng lại khi nội dung đổi; bỏ dò tam giác khi rê tay.
- [x] So ảnh trước và sau; đo khung hình và ván chơi.

### Task P3.2: Hạ mức hình đúng lúc
**Phủ:** AC-18
- [x] `pace.ts`, mức 1,5; máy rất chậm cũng được hạ mức.

## Phase 4 · Chuyển động đều nhịp (DY-31)

### Task P4.1: Bớt việc mỗi khung
**Phủ:** AC-17, AC-20
- [x] Vật liệu riêng cho vật vẽ gộp; nhà con gộp theo khu; xúc xắc, cốc, đĩa, mây, hải âu gộp hình.
- [x] Bóng dựng cách khung; viên lát ô thôi đổ bóng; đất và biển vẽ sau cùng.
- [x] So ảnh và đo trước, sau.

### Task P4.2: Đều nhịp, hạ mức đúng lúc
**Phủ:** AC-18, AC-21, AC-22
- [x] Cảnh nền canh theo nhịp màn hình; ngưỡng 45 khung ở mức cao nhất; `sharpness`.
