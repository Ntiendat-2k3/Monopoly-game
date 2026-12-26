# CN-21 · Đưa game lên mạng: Plan

> Spec: spec.md · Branch: feature/CN-21-dua-game-len-mang · Chế độ: Demo
> Thực hiện bằng /qt-code

**Goal:** Game chạy trên mạng: web trên Vercel (HTTPS), máy chủ Colyseus trên Railway (WSS) với Railway Postgres, đăng nhập Supabase bắt buộc, tự triển khai khi `main` đổi.

**Architecture:** Máy chủ thêm `env.ts` (`checkProductionEnv`, `healthBody`) và đường `GET /health`; chạy thẳng bằng `tsx`. Web dừng build production khi thiếu `VITE_SERVER_URL` và nạp GLB qua `?url` để có mã băm. `railway.json` và `vercel.json` ở gốc repo mô tả lệnh build, chạy, kiểm sức khoẻ, header cache. Người dùng tạo tài khoản và dự án trên Supabase, Railway, Vercel; Claude đặt biến môi trường và kiểm bản thật.

**Tech Stack:** Colyseus 0.18 (`defineServer({ express })`), Vite 8, Vitest 5.1, Vercel, Railway (Nixpacks/Railpack, Postgres), Supabase Auth.

## Global Constraints
- Lỗi thiếu biến khi `NODE_ENV=production`: "Thiếu SUPABASE_URL khi chạy thật", "Thiếu DATABASE_URL khi chạy thật" (BR-CN21-01). `NODE_ENV` khác `production` thì không kiểm.
- `GET /health` → 200 `{ "ok": true, "protocolVersion": 11 }`, không cần token, không trả dữ liệu ván.
- Build web production thiếu `VITE_SERVER_URL`: dừng với "Thiếu VITE_SERVER_URL khi build bản thật".
- GLB có mã băm nội dung trong URL (`/assets/NhaPho-<băm>.glb`); `/assets/*` trả `Cache-Control: public, max-age=31536000, immutable`.
- Biến: Railway `NODE_ENV=production`, `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `SUPABASE_URL`; Vercel `VITE_SERVER_URL=https://<máy chủ>.up.railway.app`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Bí mật không vào repo, không vào bundle (BR-CN21-03).
- Railway: cài `pnpm install --frozen-lockfile` ở gốc, chạy `pnpm --filter @benden/server start`, `healthcheckPath` `/health`, vùng Singapore. `tsx` ở `dependencies` của `apps/server`.
- Vercel: build `pnpm --filter @benden/web build`, thư mục ra `apps/web/dist`.
- Node ≥ 22. Không đổi `PROTOCOL_VERSION`, state, `SaveData`.

## Review Focus
Chế độ Demo: các mục dưới đây có AC `Không (Demo)`; kiểm khi triển khai ở P3.1 và P3.2.
1. Railway thiếu biến: bản mới không lên, bản cũ vẫn chạy (AC-05).
2. Supabase thiếu địa chỉ Vercel trong Redirect URLs: đăng nhập quay về `localhost`, mất `?room=` (AC-11).
3. Bundle web không chứa `DATABASE_URL` hay khoá bí mật nào (AC-09): `grep` thư mục `dist` sau build.
4. `/games/mine` gọi từ địa chỉ Vercel qua CORS với header `Authorization` (AC-10).
5. GLB sau đổi cách nạp vẫn hiện đúng trên bàn (e2e và ảnh chụp bản thật) (AC-08).

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | Unit | P1.1 | apps/server/src/env.test.ts |
| AC-02 | Unit | P1.1 | apps/server/src/env.test.ts |
| AC-03 | Tay | P3.2 | kiểm tay cuối CN |
| AC-04 | Tay | P3.2 | kiểm tay cuối CN |
| AC-13, AC-14 | Unit | P4.1 | apps/server/src/limits.test.ts |
| AC-15, AC-16, AC-17 | Unit | P4.1 | apps/server/src/GameRoom.test.ts |

## Phase 1 · Máy chủ sẵn sàng chạy thật

### Task P1.1: Kiểm biến môi trường, `GET /health`
**Phủ:** AC-01, AC-02

**Files:**
- Mới: `apps/server/src/env.ts`
- Sửa: `apps/server/src/index.ts` (gọi `checkProductionEnv(process.env)` trước `createStore()`; thêm `app.get('/health', …)` trong `express`)
- Sửa: `apps/server/package.json` (`tsx` từ `devDependencies` sang `dependencies`)
- Test: `apps/server/src/env.test.ts`

**Interfaces:**
- Tạo ra: `checkProductionEnv(env: Record<string, string | undefined>): void` (ném `Error` với chữ ở Global Constraints, kiểm `SUPABASE_URL` trước `DATABASE_URL`); `healthBody(): { ok: true; protocolVersion: number }` (dùng `PROTOCOL_VERSION`).

- [x] **Bước 1: Viết code.** Theo Interfaces; `index.ts` trả `res.json(healthBody())`.
- [x] **Bước 2: Typecheck.** Lệnh: `pnpm typecheck`. Mong đợi: không lỗi.
- [x] **Bước 3: Viết test luồng chính.** AC-01: `{ NODE_ENV: 'production', DATABASE_URL: 'postgres://x' }` ném "Thiếu SUPABASE_URL khi chạy thật"; `{ NODE_ENV: 'production', SUPABASE_URL: 'https://x.supabase.co' }` ném "Thiếu DATABASE_URL khi chạy thật"; đủ hai biến không ném; `{}` và `{ NODE_ENV: 'development' }` không ném. AC-02: `healthBody()` bằng `{ ok: true, protocolVersion: 11 }`.
- [x] **Bước 4: Chạy, thấy pass.** Lệnh: `pnpm --filter @benden/server test`. Mong đợi: PASS.
- [x] **Bước 5: Chạy thử.** `PORT=2600 pnpm --filter @benden/server start`, `curl http://localhost:2600/health` → `{"ok":true,"protocolVersion":11}`; `NODE_ENV=production` không biến → tiến trình thoát với "Thiếu SUPABASE_URL khi chạy thật".
- [x] **Bước 6: Commit.** `CN-21 P1.1: kiểm biến khi chạy thật, đường /health`, thân `Phủ: AC-01, AC-02`.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm build`.

## Phase 2 · Bản build và cấu hình triển khai

### Task P2.1: Web build bản thật, GLB có mã băm
**Phủ:** —

**Files:**
- Sửa: `apps/web/vite.config.ts` (dùng `defineConfig(({ mode }) => …)` và `loadEnv`; `mode === 'production'` thiếu `VITE_SERVER_URL` thì ném lỗi; bỏ qua khi chạy e2e và `pnpm dev` vì là mode `development`)
- Chuyển: `apps/web/public/models/cypherpunk/{NhaPho,KhachSan}.glb` → `apps/web/src/assets/models/cypherpunk/` (`git mv`; `public/` phát file không băm nên không giữ bản ở đó)
- Sửa: `apps/web/src/board/Board.tsx:5-8` (`import nodeUrl from '../assets/models/cypherpunk/NhaPho.glb?url'`, tương tự `KhachSan`)
- Sửa: `CLAUDE.md` (dòng "bản dùng trong web ở `apps/web/public/models`" thành `apps/web/src/assets/models`)
- Sửa: `apps/web/src/vite-env.d.ts` nếu cần khai báo kiểu `*.glb?url` (Vite đã có cho `?url` qua `vite/client`)
- Sửa: `docs/code.md` (đường dẫn GLB trong web) ở P3.2

- [x] **Bước 1: Viết code.** Theo Files; giữ tên `NhaPho.glb`, `KhachSan.glb`.
- [x] **Bước 2: Typecheck, build.** `pnpm typecheck`; `VITE_SERVER_URL=https://x pnpm --filter @benden/web build` → `dist/assets/NhaPho-<băm>.glb`, `KhachSan-<băm>.glb`; `pnpm --filter @benden/web build` không có biến → lỗi "Thiếu VITE_SERVER_URL khi build bản thật".
- [x] **Bước 3: E2E.** `pnpm --filter @benden/web e2e`: 6 PASS (bàn vẫn nạp được nhà).
- [x] **Bước 4: Commit.** `CN-21 P2.1: build bản thật cần VITE_SERVER_URL, GLB có mã băm`.

### Task P2.2: `railway.json`, `vercel.json`
**Phủ:** —

**Files:**
- Mới: `railway.json` (`build.buildCommand` `pnpm install --frozen-lockfile`, `deploy.startCommand` `pnpm --filter @benden/server start`, `deploy.healthcheckPath` `/health`, `deploy.healthcheckTimeout` 60, `deploy.restartPolicyType` `ON_FAILURE`)
- Mới: `vercel.json` (`installCommand` `pnpm install --frozen-lockfile`, `buildCommand` `pnpm --filter @benden/web build`, `outputDirectory` `apps/web/dist`, `headers` cho `/assets/(.*)` theo Global Constraints)
- Sửa: CI `.github/workflows/kiem-tra.yml` bước Build đặt `VITE_SERVER_URL: https://ci.invalid` (build production giờ bắt buộc biến này)

- [x] **Bước 1: Viết cấu hình.** Theo Files; đối chiếu khoá với tài liệu hiện hành của Railway (`railway.json` schema `https://railway.com/railway.schema.json`) và Vercel (`https://openapi.vercel.sh/vercel.json`).
- [x] **Bước 2: Kiểm.** `pnpm build` ở gốc với `VITE_SERVER_URL=https://x`; `node -e "JSON.parse(require('fs').readFileSync('railway.json'))"` và tương tự `vercel.json`.
- [x] **Bước 3: Commit.** `CN-21 P2.2: cấu hình Railway, Vercel`.

- [x] **Cuối phase:** `pnpm typecheck`, `pnpm build` (có `VITE_SERVER_URL`), `pnpm test`; đẩy branch để CI chạy với biến mới.

## Phase 3 · Triển khai và kiểm trên bản thật

### Task P3.1: Tạo dịch vụ, đặt biến, triển khai lần đầu
**Phủ:** —

**Files:**
- Không đổi code. Ghi kết quả (địa chỉ, nơi đặt biến) vào `docs/code.md` ở P3.2.

- [x] **Bước 1: Người dùng tạo tài khoản và dự án** theo spec mục 7.4: Supabase (Google, Email, Site URL, Redirect URLs), Railway (dự án từ repo, Postgres, tên miền công khai, vùng Singapore), Vercel (nhập repo). Branch CN-21 phải vào `main` trước, hoặc trỏ dịch vụ vào branch này để thử.
- [x] **Bước 2: Đặt biến.** Railway: `NODE_ENV`, `DATABASE_URL` (tham chiếu Postgres), `SUPABASE_URL`. Vercel: `VITE_SERVER_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Dùng CLI `railway variables` và `vercel env add` khi người dùng đã đăng nhập CLI, không thì hướng dẫn đặt trên trang.
- [x] **Bước 3: Triển khai và kiểm nhanh.** `curl https://<máy chủ>.up.railway.app/health` → `{"ok":true,"protocolVersion":11}`; log Railway không có "Đăng nhập thử theo tên"; mở `https://<tên>.vercel.app` thấy màn đăng nhập; `curl -I` một GLB → `Cache-Control` có `immutable`; `grep -r "postgres://" apps/web/dist` không ra gì.
- [ ] **Bước 4: Thiếu biến (AC-05).** Xoá tạm `SUPABASE_URL` trên Railway, triển khai lại: bản mới không lên, bản cũ vẫn trả `/health`; đặt lại biến.

### Task P3.2: Kiểm tay AC-03, AC-04, cập nhật tài liệu
**Phủ:** AC-03, AC-04

**Files:**
- Sửa: `docs/code.md` (nơi chạy, biến môi trường bản thật, `railway.json`, `vercel.json`, `/health`, đường dẫn GLB, xử lý sự cố triển khai)
- Sửa: `docs/chuc-nang/CN-21-dua-game-len-mang/spec.md` (cột Kết quả)
- Sửa: `docs/chuc-nang/CN-11-dang-nhap-link-moi-va-choi-tiep/spec.md` (Kết quả AC-06, AC-07, AC-12, AC-19 nếu thấy trên bản thật; một dòng mục 9)

- [ ] **Bước 1: Kiểm tay AC-03** theo các bước dưới bảng AC của spec; chụp ảnh hai thiết bị, ảnh tab Network có `wss://`.
- [ ] **Bước 2: Kiểm tay AC-04**: merge một commit nhỏ vào `main` giữa ván, xem log Railway "Khôi phục ván <mã>", hai trang chơi tiếp.
- [ ] **Bước 3: Ghi `Pass (<ngày>)`** cho các AC đã thấy ở CN-21 và CN-11.
- [x] **Bước 4: Cập nhật `docs/code.md`.**
- [ ] **Bước 5: Commit.** `CN-21 P3.2: kiểm tay bản thật, cập nhật code.md`, thân `Phủ: AC-03, AC-04`.

## Phạm vi ảnh hưởng
```
Phạm vi ảnh hưởng
- Điểm sửa: apps/server/src/index.ts, apps/server/package.json, apps/web/vite.config.ts, apps/web/src/board/Board.tsx (NODE_URL, HOTEL_URL :5-8), .github/workflows/kiem-tra.yml; mới: apps/server/src/env.ts, railway.json, vercel.json
- Vùng ảnh hưởng: 5 file có sẵn, 4 module (server index, web board, cấu hình build, CI)
- CN bị ảnh hưởng: CN-01 (khung, nạp GLB), CN-05 và CN-16 (mô hình nhà), CN-10, CN-11 (biến môi trường)
- Vùng dùng chung: quy ước mô hình (đường dẫn GLB trong apps/web)
- Contract: không đổi giao thức, state, SaveData; thêm GET /health
- Test sẽ chạy: apps/server/src/env.test.ts; apps/web/e2e (bàn nạp GLB); packages/rules (hồi quy)
- Đo bằng: graphify cộng Grep
```

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
| Build production bắt buộc `VITE_SERVER_URL` làm CI đỏ | Đặt biến giả ở bước Build của CI trong P2.2 |
| Railway không tìm thấy gói workspace hay `tsx` | Cài ở gốc, `tsx` ở `dependencies`; xem log build lần đầu |
| Chuyển GLB làm hỏng nạp mô hình | e2e ở P2.1; ảnh chụp bàn trên bản thật ở P3.1 |
| Chưa có tài khoản dịch vụ khi tới Phase 3 | Phase 1, 2 không cần tài khoản; dừng trước Phase 3 để người dùng chuẩn bị |

## Phase 4 · Rà bảo mật (DY-38)

### Task P4.1: Chặn gọi dồn, giả lệnh, chèn mã
**Phủ:** AC-13, AC-14, AC-15, AC-16, AC-17

**Files:**
- Mới: `apps/server/src/limits.ts`, `random.ts`
- Sửa: `apps/server/src/GameRoom.ts`, `index.ts`, `lobby.ts`, `auth.ts`, `packages/protocol/src/index.ts`, `apps/web/src/Home.tsx`, `vercel.json`
- Test: `apps/server/src/limits.test.ts`, `GameRoom.test.ts`

**Interfaces:**
- Tạo ra: `RateLimit`, `guardMatchmaking(controller)`, `clientIp(headers)`, `secureRandom()`, `cleanName(raw)`, `GameRoom.random`, lỗi vào phòng `too-many`.

- [x] **Bước 1:** Viết test tái hiện từng lỗ, thấy fail.
- [x] **Bước 2:** Vá, gửi dồn thử vào máy chủ thử, mở bản build với đúng tiêu đề của `vercel.json`, commit.
