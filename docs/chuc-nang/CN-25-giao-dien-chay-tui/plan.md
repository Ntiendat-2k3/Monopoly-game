# CN-25 · Giao diện Cháy Túi: Plan

> Spec: spec.md · Branch: feature/CN-25-giao-dien-chay-tui · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Đưa bản mẫu đã duyệt vào game, điện thoại dọc trước.

**Architecture:** Chỉ sửa `apps/web` và nguồn hình ở `art/source/nhan-vat`. Máy chủ, luật, giao thức giữ nguyên.

**Tech Stack:** React 19, R3F 9, three r187, Playwright.

## Global Constraints
- Màn đầu không kéo theo three (CN-17). Nút và số tiền ghi thẳng nghĩa.

## Review Focus
1. Mọi việc đang chờ bấm luôn thấy ở 390 × 844.
2. Mất ngữ cảnh WebGL thì đèn, bóng, chữ trên ô có lại đủ.
3. Không có lời nào sai người trả, người nhận hay số tiền.

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | E2E | P3.1 | apps/web/e2e/mobile.spec.ts |
| AC-02 | E2E | P3.1 | apps/web/e2e/mobile.spec.ts |
| AC-03 | E2E | P2.2 | apps/web/e2e/mobile.spec.ts |
| AC-04 | E2E | P2.2 | apps/web/e2e/mobile.spec.ts |
| AC-05 | E2E | P3.2 | apps/web/e2e/voice.spec.ts |
| AC-07 | E2E | P3.2 | apps/web/e2e/mobile.spec.ts |
| AC-10 | E2E | P4.1 | apps/web/e2e/mobile.spec.ts |
| AC-11 | E2E | P4.1 | apps/web/e2e/mobile.spec.ts |
| AC-12 | E2E | P4.1 | apps/web/e2e/mobile.spec.ts |
| AC-13 | E2E | P4.1 | apps/web/e2e/mobile.spec.ts |
| AC-17 | E2E | P5.1 | apps/web/e2e/voice.spec.ts |
| AC-18 | E2E | P5.1 | apps/web/e2e/voice.spec.ts |
| AC-22 | E2E | P5.2 | apps/web/e2e/voice.spec.ts |
| AC-23 | E2E | P5.3 | apps/web/e2e/voice.spec.ts |
| AC-20 | E2E | P4.1 | apps/web/e2e/voice.spec.ts |
| AC-21 | E2E | P4.1 | apps/web/e2e/lobby.spec.ts |

## Phase 1 · Nhân vật

### Task P1.1: Nguồn vẽ, bảy nét mặt, xuất ảnh
**Phủ:** AC-05
- [x] **Bước 1:** `art/source/nhan-vat`, ảnh WebP, `Portrait.tsx`, `characters.tsx`.

## Phase 2 · Bàn

### Task P2.1: Ánh sáng, biển, cầu gỗ, chữ trên ô, quân, xúc xắc
**Phủ:** AC-09
- [x] **Bước 1:** `board/*`; so với bản mẫu; đo khung hình.

### Task P2.2: Camera
**Phủ:** AC-03, AC-04, AC-08
- [x] **Bước 1:** `View.tsx`: toàn bàn, phóng vào ô, nút đổi.

## Phase 3 · Các màn

### Task P3.1: Đăng nhập, sảnh, phòng chờ
**Phủ:** AC-01, AC-02
- [x] **Bước 1:** `Home.tsx`, `Lobby.tsx`.

### Task P3.2: Trong ván, giao dịch, lời nhân vật
**Phủ:** AC-05, AC-06, AC-07
- [x] **Bước 1:** `App.tsx`, `Trade.tsx`, `voice.ts`, `index.css`.
- [x] **Bước 2:** Sửa e2e theo bố cục mới, chạy trọn.

## Phase 4 · Màn trong ván bản gọn (DY-13)

### Task P4.1: Góc nhìn thẳng, một hàng trên, hai hàng dưới
**Phủ:** AC-03, AC-04, AC-10, AC-11, AC-12, AC-13
- [x] **Bước 1:** `board/View.tsx`: toàn bàn màn dọc nhìn thẳng, bớt lệch lên.
- [x] **Bước 2:** `Hud.tsx`, `Game.tsx`, `index.css`: thẻ một hàng, nút đóng bảng; so ảnh với bản mẫu; màn máy tính không đổi.
- [x] **Bước 3:** e2e ở `mobile.spec.ts`.

## Phase 5 · Giọng nói (DY-24)

### Task P5.1: Lời đọc, công cụ thu, phần phát
**Phủ:** AC-17, AC-18

**Files:**
- Mới: `apps/web/src/lines.ts`, `talk.ts`, `scripts/giong-noi/`
- Sửa: `voice.ts`, `Hud.tsx`, `Overlays.tsx`, `Game.tsx`, `settings.ts`, `sound.ts`, `characters.tsx`
- Test: `apps/web/e2e/voice.spec.ts`

- [x] **Bước 1:** Tách lời và câu đọc, viết công cụ thu, phần phát, nút Giọng nói.
- [x] **Bước 2:** Viết test theo Then của spec, chạy cả bộ.

### Task P5.2: Thu đủ 273 câu bằng VieNeu-TTS
**Phủ:** AC-17, AC-22
- [x] **Bước 1:** Chủ dự án nghe so, chọn VieNeu-TTS; thay công cụ thu, thêm câu trêu và câu ra đôi.
- [x] **Bước 2:** `pnpm thu-giong` tới khi `pnpm thu-giong --kiem` báo đủ.

### Task P5.3: Ngồi cạnh nhau thì một máy nói (DY-30)
**Phủ:** AC-22, AC-23

**Files:**
- Sửa: `settings.ts`, `voice.ts`, `talk.ts`, `Hud.tsx`, `EndScreen.tsx`, `Game.tsx`
- Test: `apps/web/e2e/voice.spec.ts`

- [x] **Bước 1:** Ba mức giọng nói, hàm `voiced` chọn máy được nói.
- [x] **Bước 2:** Viết test theo Then của spec, chạy cả bộ.
