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
