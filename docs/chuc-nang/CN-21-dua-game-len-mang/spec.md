# CN-21 · Đưa game lên mạng: Spec

> Wiki: ../../wiki.md › CN-21 · Plan: plan.md · Chế độ: Demo
> Loại: Đầy đủ (thêm nơi chạy Vercel, Railway, Railway Postgres, dự án Supabase; thêm đường `GET /health`, kiểm biến môi trường khi chạy thật, đổi cách nạp GLB; chạm server, web, cấu hình triển khai)

## 1. Mục tiêu và phạm vi
Xong chức năng này, người chơi mở một link HTTPS trên Vercel, đăng nhập Supabase (Google hoặc link email), tạo phòng và gửi link mời cho bạn ở máy khác, mạng khác; hai người chơi được với máy chủ Colyseus trên Railway qua WSS, ván lưu ở Railway Postgres. Mỗi lần merge vào `main` thì web và máy chủ tự triển khai lại; ván đang chơi khôi phục sau khi máy chủ khởi động lại.
- **Nguồn:** YC-40; YC-26 (kiểm AC-06 của CN-11 trên bản thật); BR-01; Q-17 (trả lời: A)
- **Phụ thuộc:** CN-01; dùng lại CN-10 (lưu, khôi phục ván) và CN-11 (đăng nhập, link mời). Cột Phụ thuộc trong wiki chỉ ghi CN-01: thêm CN-10, CN-11.
- **Không làm:**
  - Tên miền riêng: dùng tên miền mặc định `*.vercel.app` và `*.up.railway.app`. Đề nghị thêm Q-xx nếu cần.
  - Đăng nhập trên bản xem trước (preview) của Vercel cho từng PR: Supabase chỉ nhận địa chỉ quay về của bản chính.
  - Nhiều tiến trình máy chủ, Redis, cân bằng tải: thiết kế mục 3 nói chưa cần.
  - Kho tệp, CDN riêng cho GLB (S3, R2): Vercel đã có CDN; GLB đi kèm bản build với mã phiên bản (mục 7).
  - Đo tải, khung hình trên thiết bị thật: CN-17.
  - Sao lưu định kỳ Postgres, giám sát, cảnh báo: ngoài phạm vi đợt B.

## 2. Luồng chính
```mermaid
flowchart LR
  GH[GitHub main] -- merge --> V[Vercel: build apps/web]
  GH -- merge --> R[Railway: máy chủ Colyseus]
  R --- PG[(Railway Postgres)]
  B[Trình duyệt] -- HTTPS --> V
  B -- WSS + HTTPS /games/mine --> R
  B -- đăng nhập --> SB[Supabase Auth]
  R -- JWKS --> SB
```
1. Người dùng (chủ dự án) tạo dự án Supabase, Vercel, Railway (kèm Postgres) và nối Vercel, Railway với repo GitHub (mục 7.4). Claude chuẩn bị cấu hình trong repo và đặt biến môi trường.
2. Merge vào `main`: Vercel build `apps/web` với `VITE_SERVER_URL` là địa chỉ Railway; Railway cài và chạy máy chủ, kiểm `GET /health` trước khi chuyển lưu lượng sang bản mới.
3. Kính mở `https://<tên>.vercel.app`, đăng nhập Google, tạo phòng, chép link mời gửi Mực.
4. Mực mở link trên điện thoại (mạng khác), đăng nhập bằng link email, quay về đúng phòng; hai người chơi qua WSS.
5. Có bản mới merge giữa ván: máy chủ khởi động lại, khôi phục ván từ Postgres (CN-10); hai trang nối lại và chơi tiếp.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-21/AC-yy`.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | `NODE_ENV=production` | `checkProductionEnv(env)` với env thiếu `SUPABASE_URL`, hoặc thiếu `DATABASE_URL` | Ném lỗi nêu đúng tên biến thiếu: "Thiếu SUPABASE_URL khi chạy thật" / "Thiếu DATABASE_URL khi chạy thật". Đủ cả hai, hoặc `NODE_ENV` khác `production`: không ném | YC-40, BR-CN11-06 | Unit | Pass (22-12-2026) |
| AC-02 | Chính | Máy chủ đang chạy | Gọi `GET /health` | HTTP 200, thân `{ "ok": true, "protocolVersion": <PROTOCOL_VERSION hiện hành> }` | YC-40 | Unit | Pass (22-12-2026) |
| AC-03 | Chính | Bản thật đã triển khai, hai thiết bị ở hai mạng khác nhau | Kính mở link Vercel, đăng nhập Google, tạo phòng, gửi link mời; Mực mở link, đăng nhập bằng link email | Cả hai vào đúng phòng (`?room=<mã>` giữ qua đăng nhập), thấy 2 người, chọn thứ tự và đi một lượt; kết nối là `wss://<máy chủ>.up.railway.app`, trang là `https://` | YC-40, YC-26 | Tay | |
| AC-04 | Chính | Ván AC-03 đang chơi | Merge một commit vào `main` | Vercel và Railway tự triển khai bản mới; máy chủ log "Khôi phục ván <mã>"; hai trang nối lại (hoặc tải lại) và chơi tiếp đúng ghế, tiền, ô như trước | YC-40, YC-22 | Tay | |
| AC-05 | Ngoại lệ | Railway chưa đặt `SUPABASE_URL` hay `DATABASE_URL` | Máy chủ khởi động ở `NODE_ENV=production` | Tiến trình thoát với lỗi của AC-01; Railway giữ bản đang chạy vì `GET /health` của bản mới không lên | BR-CN11-06 | Không (Demo) | |
| AC-06 | Ngoại lệ | Build web ở chế độ production | Thiếu `VITE_SERVER_URL` | Build dừng với lỗi "Thiếu VITE_SERVER_URL khi build bản thật"; không có bản web trỏ về `localhost` | [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-07 | Trạng thái | Bản thật, máy chủ Railway đang khởi động lại | Trang đang mở | Dòng `status` "Mất mạng, đang nối lại…", rồi "Đã kết nối" khi máy chủ lên lại; không mất ghế | YC-40, YC-23 | Không (Demo) | |
| AC-08 | Trạng thái | GLB đã build | Tải trang bản thật | URL GLB có mã băm nội dung (`/assets/NhaPho-<băm>.glb`), header `Cache-Control` có `immutable`; đổi file GLB thì mã băm đổi | YC-40 | Không (Demo) | Pass (22-12-2026) |
| AC-09 | Quyền | Bản thật | Đọc bản build web và repo | Chỉ có khoá publishable của Supabase trong JS; không có `DATABASE_URL`, khoá service role hay khoá bí mật nào trong repo hay bundle | BR-07, [Suy luận] | Không (Demo) | Pass (22-12-2026) |
| AC-10 | Quyền | Bản thật | Trang mở bằng địa chỉ Vercel gọi `GET /games/mine` với token | HTTP 200 kèm `Access-Control-Allow-Origin`; không có token thì 401 `auth-failed` | YC-26 | Không (Demo) | Pass (22-12-2026) |
| AC-11 | Trạng thái | Bản thật | Mở link mời khi chưa đăng nhập trên thiết bị mới | Màn đăng nhập; sau Google hay link email quay về `https://<tên>.vercel.app/?room=<mã>`, không về `localhost` | YC-26 | Không (Demo) | |
| AC-12 | Ngoại lệ | Bản thật | Mở trang trong lúc máy chủ không chạy | Màn đầu vẫn hiện; tạo phòng hay mở link mời thì `status` "Không kết nối được máy chủ" | [Suy luận] | Không (Demo) | |
| AC-13 | Quyền | Một địa chỉ mạng | Trong một phút gọi tạo phòng quá 20 lần, cửa vào phòng quá 90 lần, hay `/games/mine` quá 60 lần | Lần vượt nhận 429 `too-many`; trang báo "Bạn vào phòng dồn dập quá, chờ một phút rồi thử lại"; hết phút thì được lại; địa chỉ khác không bị ảnh hưởng | YC-145 | Unit | Pass (26-12-2026) |
| AC-14 | Quyền | Chưa đăng nhập, hay không có mã phòng | Gọi `create`, `joinOrCreate`, `join` | Thiếu token thì bị từ chối `auth-failed` trước khi phòng được tạo; `join`, `joinOrCreate` không còn, không vào được phòng của người lạ | YC-145 | Unit | Pass (26-12-2026) |
| AC-15 | Quyền | Đang trong ván | Gửi lệnh có `commandId` giả mã của máy chủ (`timer:trade:…`, `join:…`), có dấu cách, rỗng hay dài quá 64 | `bad-command`, ván không đổi; hẹn giờ của ván vẫn chạy | YC-145 | Unit | Pass (26-12-2026) |
| AC-16 | Ngoại lệ | Phòng chờ | Vào với tên không phải chữ, hay có ký tự ẩn, ký tự đảo chiều | Tên thành "Ẩn danh", hay bỏ các ký tự đó; người khác trong phòng không bị ảnh hưởng | YC-145 | Unit | Pass (26-12-2026) |
| AC-17 | Quyền | Đang trong ván | Một kết nối gửi quá 20 tin một giây; hay ghi lại nhiều lần tung để đoán lần sau | Kết nối bị ngắt; xúc xắc, bộ bài, trộm, bão lấy số từ bộ sinh mật mã nên không đoán được | YC-145 | Unit | Pass (26-12-2026) |
| AC-18 | Quyền | Bản web thật | Đọc tiêu đề phản hồi; nhúng trang vào khung của trang khác | Có `Content-Security-Policy` chỉ cho mã của chính trang và gọi tới máy chủ game, Supabase; có `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; trang khác không nhúng được | YC-145 | Không (Demo) | Pass (26-12-2026) |

**Kiểm tay** (chỉ AC có "Kiểm bằng" là `Tay`):
- AC-03: hai người, một máy tính (Edge, mạng nhà) và một điện thoại (4G). Các bước: 1. Mở `https://<tên>.vercel.app`, đăng nhập Google. 2. Tạo phòng, chép link mời, gửi qua tin nhắn. 3. Điện thoại mở link, nhập email, mở link trong thư. 4. Hai bên tung chọn thứ tự, người tới lượt tung và Kết thúc lượt. Bằng chứng: ảnh chụp hai màn hình; tab Network của Edge thấy `wss://…up.railway.app`.
- AC-04: tiếp AC-03. Các bước: 1. Ghi tiền, ô của hai người. 2. Merge một commit nhỏ vào `main`. 3. Chờ Railway báo bản mới chạy. 4. Hai trang tải lại nếu chưa tự nối. Bằng chứng: log Railway có "Khôi phục ván <mã>", ảnh chụp hai trang trước và sau.

## 4. Quy tắc riêng
- **BR-CN21-01**: Bản thật (`NODE_ENV=production`) không khởi động khi thiếu `SUPABASE_URL` hay `DATABASE_URL`: không có chế độ thử, không chạy không lưu trên mạng. (nguồn: BR-CN11-06, YC-40)
- **BR-CN21-02**: Web bản thật luôn được build với `VITE_SERVER_URL` (HTTPS của Railway) và `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. (nguồn: YC-40, [Suy luận])
- **BR-CN21-03**: Bí mật (`DATABASE_URL`, mật khẩu Postgres, khoá OAuth Google) chỉ nằm trong biến môi trường của Railway, Supabase, Google Cloud; không vào repo, không vào bundle web. (nguồn: BR-07, `CLAUDE.md` về `.env`)
- **BR-CN21-04**: Triển khai lại khi merge vào `main`; bản mới chỉ nhận lưu lượng khi `GET /health` trả 200. (nguồn: người dùng chọn khi lập spec, mục 7)
- **BR-CN21-05**: Đăng nhập bằng token trong tiêu đề, không dùng cookie, nên trang lạ không giả lệnh được (CSRF). Thêm cookie đăng nhập thì phải xét lại, và phải thôi trả `Access-Control-Allow-Origin` cho mọi trang. (nguồn: YC-145)
- **BR-CN21-06**: Địa chỉ mạng lấy từ `X-Real-IP` do Railway đặt, không tin `X-Forwarded-For`. Đổi địa chỉ máy chủ hay Supabase thì sửa `connect-src` trong `vercel.json`. (nguồn: YC-145)

## 5. Màn hình
| Màn / vùng | Ai thấy | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |
| Các màn của CN-11 trên địa chỉ Vercel | Mọi người | Không đổi giao diện; link mời mang địa chỉ Vercel | Như CN-11 | AC-03, AC-11 |
| Dòng `status` | Người trong phòng | "Mất mạng, đang nối lại…", "Đã kết nối", "Không kết nối được máy chủ" | — | AC-07, AC-12 |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |
| Q-17 | Đưa game lên đâu | A: web Vercel, máy chủ Railway (người dùng chọn 22-12-2026) |
| Cơ sở dữ liệu | Postgres bản thật ở đâu | Railway Postgres cùng dự án, nối qua mạng nội bộ (người dùng chọn) |
| Đăng nhập | Bản thật có bắt buộc Supabase | Có; kiểm AC-06 của CN-11 trong AC-03 (người dùng chọn) |
| Triển khai | Tự động hay bấm tay | Tự động khi `main` đổi (người dùng chọn) |
| AC-08 | "GLB có mã phiên bản ở kho tệp" | GLB nạp bằng `import … from './…glb?url'` để Vite gắn mã băm nội dung vào tên file; Vercel phục vụ `/assets/*` với `Cache-Control: public, max-age=31536000, immutable`. Không dựng kho tệp riêng (quyết định của Claude) |
| AC-02 | Railway biết bản mới đã sẵn sàng | `GET /health` trả `{ ok, protocolVersion }`; khai báo `healthcheckPath` trong `railway.json` (quyết định của Claude) |
| Chạy máy chủ | Build TypeScript hay chạy thẳng | Chạy thẳng bằng `tsx src/index.ts` như máy phát triển; chuyển `tsx` sang `dependencies` để bản cài production có nó (quyết định của Claude) |
| Vùng | Đặt Railway ở đâu | Vùng châu Á gần Việt Nam nhất mà Railway có (Singapore) (quyết định của Claude) |

## 7. Thiết kế kỹ thuật
Người dùng chốt khi lập spec (22-12-2026):
- **Web trên Vercel, máy chủ trên Railway** (Q-17 phương án A). Không chọn cả hai trên Railway: web tĩnh trên Vercel có CDN toàn cầu, miễn phí. Không chọn VPS: phải tự lo HTTPS, khởi động lại, cập nhật.
- **Railway Postgres cạnh máy chủ**: `DATABASE_URL` do Railway điền qua tham chiếu biến, nối qua mạng nội bộ. Không chọn Postgres của Supabase: máy chủ phải nối ra mạng công khai, thêm một nơi giữ dữ liệu ván.
- **Bắt buộc Supabase trên bản thật**, kiểm luôn AC-06 của CN-11. Không chọn chế độ thử trên mạng: ai biết link và đặt đúng tên là lấy được ghế.
- **Tự triển khai khi `main` đổi**: Vercel và Railway nối repo GitHub. Không chọn bấm tay: dễ để bản trên mạng cũ hơn `main`.

### 7.1 Gói, tầng, chiều phụ thuộc
- `apps/server/src/env.ts` (mới): `checkProductionEnv(env)` (AC-01), gọi đầu `index.ts`.
- `apps/server/src/index.ts`: đường `GET /health` (AC-02); hàm thân trả về tách ra `healthBody()` để test.
- `apps/server/package.json`: `tsx` sang `dependencies`.
- `apps/web/vite.config.ts`: build production thiếu `VITE_SERVER_URL` thì dừng (AC-06).
- `apps/web/src/board/Board.tsx`: GLB nạp qua `?url` (AC-08); file GLB chuyển từ `public/models/` vào `src/` hay giữ nguyên chỗ và import theo đường dẫn tương đối (plan chọn).
- Mới ở gốc repo: `railway.json` (lệnh build, start, `healthcheckPath`), `vercel.json` (thư mục, lệnh build, header cache cho `/assets/*`).
- Không đổi `packages/protocol`, `packages/rules`, state công khai.

### 7.2 Lệnh và sự kiện (`packages/protocol`)
| Lệnh / sự kiện | Payload | Kết quả / `reason` | Phục vụ (AC) |
| --- | --- | --- | --- |
| `GET /health` | — | `200 { ok: true, protocolVersion: 11 }` | AC-02, AC-05 |
| Lệnh trong ván, vào phòng, `/games/mine` | không đổi | không đổi | AC-03, AC-10 |

Không đổi `PROTOCOL_VERSION`.

### 7.3 Luật (`packages/rules`)
Không đổi.

### 7.4 State và lưu trữ
- Không đổi state, không đổi `SaveData`; bảng `games`, `commands` tạo bằng `ensureSchema()` khi máy chủ bật lần đầu trên Railway Postgres.
- Biến môi trường:

| Biến | Nơi đặt | Giá trị |
| --- | --- | --- |
| `NODE_ENV` | Railway | `production` |
| `DATABASE_URL` | Railway (máy chủ) | Tham chiếu `${{Postgres.DATABASE_URL}}` |
| `SUPABASE_URL` | Railway (máy chủ) | `https://<ref>.supabase.co` |
| `PORT` | Railway tự đặt | — |
| `VITE_SERVER_URL` | Vercel | `https://<máy chủ>.up.railway.app` |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Vercel | Của dự án Supabase |

- Việc người dùng làm trên các trang quản trị (Claude không tự tạo tài khoản):
  1. Supabase: tạo dự án; Authentication bật Email và Google (Client ID, Secret từ Google Cloud, redirect `https://<ref>.supabase.co/auth/v1/callback`); URL Configuration: Site URL `https://<tên>.vercel.app`, Redirect URLs thêm `https://<tên>.vercel.app/**` và `http://localhost:5173/**`.
  2. Railway: tạo dự án từ repo GitHub (dịch vụ máy chủ) và thêm Postgres; tạo tên miền công khai cho máy chủ.
  3. Vercel: nhập repo GitHub, Root Directory là gốc repo (cấu hình đọc từ `vercel.json`).
  4. Đưa cho Claude: địa chỉ Railway, địa chỉ Vercel, `SUPABASE_URL`, khoá publishable. Claude đặt biến bằng CLI hoặc hướng dẫn đặt trên trang.

### 7.5 Quyền và chống trùng
Không đổi so với CN-10, CN-11. `GET /health` không cần token, không trả dữ liệu ván.

### 7.6 Giao diện và 3D
Không đổi giao diện. Board nạp GLB theo URL có mã băm; không thêm `data-testid`.

### 7.7 Thư viện mới
Không thêm thư viện. Dùng CLI `vercel` và `railway` (plugin đã có, theo `ChuanBi-CongNghe.md`) để đặt biến và xem log khi cần.

### 7.8 Chỗ dễ sai
- Monorepo pnpm trên Railway: phải cài ở gốc (`pnpm install --frozen-lockfile`) để có các gói workspace, rồi chạy `pnpm --filter @benden/server start`; `NODE_ENV=production` làm pnpm bỏ `devDependencies`, nên `tsx` phải ở `dependencies`.
- Railway gửi `SIGTERM` khi thay bản: Colyseus đóng phòng; ván đã lưu sau mỗi lệnh nên khôi phục được, chỉ ván đang chọn thứ tự (không lưu) bị mất.
- Redirect của Supabase: thiếu địa chỉ Vercel trong Redirect URLs thì đăng nhập quay về Site URL mặc định (`localhost`), mất `?room=`.
- Vercel build cả monorepo: lệnh build chỉ build web (`pnpm --filter @benden/web build`), thư mục ra `apps/web/dist`.
- Node trên Railway và Vercel phải ≥ 22 (`engines` ở `package.json` gốc).

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Dùng lại: `listen(server, port)` đọc `PORT` (`apps/server/src/index.ts`), đường `express` của `defineServer` (`apps/server/src/index.ts`), `createStore()` đọc `DATABASE_URL` (`apps/server/src/store.ts`), `createVerifier(process.env)` (`apps/server/src/auth.ts`), `SERVER_URL` từ `VITE_SERVER_URL` (`apps/web/src/net/useGame.ts:19`, `apps/web/src/Home.tsx:64`), CI kiểm tra (`.github/workflows/kiem-tra.yml`).

```
Phạm vi ảnh hưởng
- Điểm sửa: apps/server/src/index.ts, apps/server/package.json, apps/web/vite.config.ts, apps/web/src/board/Board.tsx (NODE_URL, HOTEL_URL :5-8); mới: apps/server/src/env.ts, railway.json, vercel.json
- Vùng ảnh hưởng: 4 file có sẵn, 3 module (server index, web board, cấu hình build)
- CN bị ảnh hưởng: CN-01 (khung, nạp GLB), CN-05 và CN-16 (mô hình nhà), CN-10, CN-11 (biến môi trường)
- Vùng dùng chung: quy ước mô hình (đường dẫn GLB trong apps/web)
- Contract: không đổi giao thức, state, SaveData; thêm GET /health
- Test sẽ chạy: apps/server/src/env.test.ts (mới), health trong index; apps/web/e2e (bàn nạp GLB)
- Đo bằng: graphify cộng Grep
```

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |
| Đổi cách nạp GLB | `apps/web/src/board/Board.tsx:5-8`, `App.tsx:27` | Vừa | e2e chạy lại; kiểm ảnh bàn sau build |
| Máy chủ từ chối chạy khi thiếu biến | `apps/server/src/index.ts` | Vừa | Chỉ áp ở `NODE_ENV=production`; test AC-01 |
| Phụ thuộc ba dịch vụ ngoài (Vercel, Railway, Supabase) | cấu hình | Vừa | Người dùng tạo tài khoản; Claude chỉ đặt cấu hình trong repo và biến môi trường |
| Chi phí Railway | — | Thấp | Gói Hobby; một dịch vụ máy chủ và một Postgres |

## 9. Lịch sử thay đổi
- 22-12-2026: Tạo spec. Người dùng chốt 4 quyết định ở mục 7 (Q-17 phương án A: Vercel và Railway; Railway Postgres; bắt buộc Supabase; tự triển khai khi `main` đổi).
- 22-12-2026: Pass AC-01, 02 (Unit; `/health` của bản thật trả đúng), 06 (build thiếu biến thì dừng), 08, 09 (GLB có mã băm và `immutable`; bundle không có bí mật), 10 (log Railway: `/games/mine` 200 khi có token, 401 khi không). Đăng nhập Google trên bản thật quay về đúng địa chỉ Vercel. Chưa kiểm: AC-03, AC-04 (cần hai thiết bị); AC-05 (tiến trình thoát đúng lỗi khi chạy ở máy, chưa thử trên Railway); AC-07, AC-11 (chưa thử với `?room=`), AC-12.
- 22-12-2026: AC-02 so với `PROTOCOL_VERSION` hiện hành thay cho số 11 (CN-20 tăng lên 12).
- 26-12-2026 · DY-38: thêm AC-13 → AC-18, BR-CN21-05, BR-CN21-06 (rà bảo mật).
