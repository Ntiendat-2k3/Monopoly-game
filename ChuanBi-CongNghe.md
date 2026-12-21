# Chuẩn bị công nghệ · Bến Đèn 3D Cypherpunk

Kiểm tra ngày 20/12/2026. Bổ sung cho `ThietKe-CoTyPhu-3D-Cypherpunk.md`.

## 1. Máy hiện tại

| Công cụ | Có sẵn | Ghi chú |
|---|---|---|
| Node.js | 26.12.1 | Đủ cho Vite 8, Colyseus 0.18, Playwright |
| pnpm | 10.34.9 | Dùng cho monorepo `apps/*`, `packages/*` |
| git | 2.56 | Thư mục dự án **chưa** là repo git |
| Blender | 5.3 | Bản thiết kế ghi 4.3.2, mở `.blend` bằng 5.3 được nhưng không lưu đè bản gốc |
| uv / uvx | Có | Đủ để chạy Blender MCP |
| Python | Chỉ có alias WindowsApps | uvx tự lo Python, không cần cài thêm |

## 2. Phiên bản thư viện (npm, 20/12/2026)

| Gói | Bản | Lưu ý so với tài liệu thiết kế |
|---|---|---|
| `colyseus` / `@colyseus/sdk` | 0.18.12 / 0.18.10 | Client đổi từ `colyseus.js` sang `@colyseus/sdk` (từ 0.17). 0.18 bắt buộc `@colyseus/schema` 5.x. Có tự nối lại phía client, server vẫn gọi `allowReconnection()` trong `onLeave`. |
| `@colyseus/schema` | 5.0.53 | |
| `three` | 0.187.0 | |
| `@react-three/fiber` | 9.8.2 (stable) | v10 còn beta, mặc định WebGPU. **Dùng v9** + WebGL 2 như thiết kế. |
| `@react-three/drei` | 10.7.9 | `useGLTF`, `OrthographicCamera`, `Html` |
| `react` | 19.3.1 | |
| `vite` | 8.4.4 | |
| `typescript` | 7.1.2 | Bản 7 là trình biên dịch mới viết bằng Go; nếu công cụ nào chưa hợp thì ghim 5.x cho gói đó. |
| `vitest` | 5.1.2 | Kiểm thử `packages/rules` |
| `@playwright/test` | 1.66.1 | Mốc B: hai trình duyệt cùng phòng |
| `@supabase/supabase-js` | 2.120.1 | Xác minh token ở server bằng `auth.getClaims()` |
| `@gltf-transform/cli` | 4.5.1 | Nén Meshopt cho GLB |
| `zustand` | 5.1.0 | Trạng thái giao diện phía client (không phải trạng thái ván) |

## 3. MCP nên dùng

| MCP | Dùng cho | Cài |
|---|---|---|
| **Blender MCP** (`mcp-for-blender`, tên mới của `blender-mcp`) | Dựng thêm Phà Đông/Tây, ô sự kiện, quân cờ theo lệnh mẫu ở mục 5 thiết kế | `uvx mcp-for-blender setup` (cài addon), rồi `claude mcp add blender uvx mcp-for-blender`. Chưa thấy xác nhận hỗ trợ Blender 5.x, cần thử. |
| **Playwright MCP** | Mở game, chụp màn hình, chạy kịch bản 2 tab | `claude mcp add playwright npx @playwright/mcp@latest` |
| **Supabase MCP** (remote, OAuth) | Tạo bảng ván/lệnh, xem log Auth | `claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<ref>"` — thêm `read_only=true` nếu chỉ muốn đọc |
| Claude in Chrome | Đã có sẵn | Kiểm tra trên Chrome thật |
| Railway / Vercel | Đã có plugin, chưa đăng nhập | Web tĩnh → Vercel; server Colyseus WebSocket lâu dài → Railway hợp hơn |

## 4. Skill

Đã có: `superpowers` (brainstorming, writing-plans, TDD, systematic-debugging), `dataviz`, `run`, `code-review`.

Nên thêm bộ [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills): Apache-2.0, 82 skill cộng một skill `router`, hỗ trợ Claude Code. Chỉ cần gói **web-engines** (three.js r187) và vài skill chuyên môn.

```
# cả bundle web (threejs-scene-setup, threejs-gltf-loading, threejs-materials-lighting, web-game-playtest, phaser, pixi)
claude plugin marketplace add gamedev-skills/awesome-gamedev-agent-skills
claude plugin install web-engines@awesome-gamedev-agent-skills
claude plugin install router@awesome-gamedev-agent-skills
# hoặc từng skill vào .claude/skills của dự án
npx skills add gamedev-skills/awesome-gamedev-agent-skills --skill web-game-playtest
```

Kèm dòng trong `CLAUDE.md`: *"For any game-development task, load the `router` skill first and follow the skill it points to."*

| Skill | Dùng ở đâu |
|---|---|
| `threejs-gltf-loading` | Nạp GLB, Meshopt/Draco/KTX2, clone |
| `threejs-materials-lighting` | Ánh sáng neon, emissive, tone mapping |
| `threejs-scene-setup` | Tham khảo; renderer do Canvas của R3F quản lý |
| `web-game-playtest` | Chơi thử bằng thao tác thật, chụp màn hình desktop và cảm ứng |
| `performance-optimization`, `game-feel`, `game-visuals` (disciplines) | Draw call, cảm giác bấm, hiệu ứng |

Bộ này **không có** skill cho R3F, Blender, sinh mô hình AI, LOD, multiplayer web hay nâng cấp công trình. Phần đó tự xử lý theo mục 7.

## 5. Cấu trúc repo (giữ theo thiết kế)

```
ben-den/
├─ apps/web            Vite + React + R3F 9, frameloop="demand"
├─ apps/server         Colyseus 0.18, xác minh Supabase, lưu Postgres
├─ packages/rules      Luật thuần TS (reducer), Vitest — làm TRƯỚC
├─ packages/protocol   Kiểu lệnh/sự kiện, phiên bản giao thức
├─ art/source          Cypherpunk.blend (di chuyển từ BenDen-Cypherpunk-3D/)
├─ art/export          NhaPho.glb, KhachSan.glb → apps/web/public/models/cypherpunk
├─ pnpm-workspace.yaml
└─ .mcp.json           MCP dùng chung cho dự án
```

## 6. Thứ tự đề nghị

1. `git init`, dựng monorepo pnpm.
2. Mốc A: `packages/rules` với bản đồ 24 ô, TDD từng tình huống trong bảng luật.
3. Mốc B: server Colyseus bọc reducer, Playwright mở 2 tab.
4. Mốc C: bàn 3D R3F với hai GLB có sẵn, ảnh tĩnh cho nhân vật.
5. Cài Blender MCP khi bắt đầu làm thêm mô hình.

## 7. Mô hình công trình: 4 nhà riêng mỗi lô, mỗi khu một kiểu

Đã chốt 21/12/2026: mỗi lần xây đặt thêm **một căn nhà riêng** lên lô (tối đa 4). Khi nâng lên khách sạn, 4 căn biến mất và **một khách sạn** thế chỗ. Mỗi khu có kiến trúc riêng cho cả nhà lẫn khách sạn. Lựa chọn này thay cho ý "1–4 vạch sáng" trong thiết kế gốc.

### Danh mục mô hình

| Nhóm | Số GLB | Ghi chú |
|---|---:|---|
| Nhà NODE theo khu | 5 | Một mẫu mỗi khu, cả 3 lô trong khu dùng chung |
| Khách sạn HOTEL theo khu | 5 | Một mẫu mỗi khu |
| Bến phà (06, 18) | 1–2 | Một mẫu lật gương, hoặc Đông/Tây riêng |
| Trạm phong bì sự kiện (03, 12, 20) | 1 | Dùng lại 3 lần |
| Ô đặc biệt 00, 09, 15, 22 | 4 | Nhận lương, Mất tín hiệu, Phí hạ tầng, Điều chuyển |
| Bến cảng giữa bàn | 1 | Cảnh nền, tải sau cùng |
| **Tổng** | **17–18** | Ô đất, quân cờ huy hiệu và xúc xắc dựng bằng code |

Gợi ý hướng kiến trúc, lấy từ tên ô trong thiết kế:

| Khu | NODE | HOTEL |
|---|---|---|
| Chợ tín hiệu | Sạp mái tôn, ăng-ten, thùng linh kiện | Chợ đêm nhiều tầng, biển treo |
| Phố bí danh | Nhà ống cửa kín, biển mặt nạ | Tòa thư tín, ô cửa phong bì |
| Bến cáp | Kho container, cuộn dây | Xưởng nổi trên phao, cầu quang |
| Khu chuyển tiếp | Trạm sóng, đĩa thu nhỏ | Đài rơ-le, mái kính |
| Thượng tầng | Nhà vườn mái, đèn lồng | Tháp vọng cao nhất bàn |

`NhaPho.glb` và `KhachSan.glb` hiện có làm mẫu chuẩn về tỷ lệ, vật liệu và độ chi tiết. Có thể gán chúng cho một khu, ví dụ Khu chuyển tiếp.

### Kích thước và bố trí trên ô

- Ô đất cạnh 1. Công trình nằm trên dải phía trong bàn, sâu khoảng 0,35.
- 4 khe nhà mỗi khe rộng khoảng 0,22. Nhà mới chiếm khe trống tiếp theo theo thứ tự cố định.
- Khách sạn chiếm cả dải, rộng khoảng 0,90.
- Dựng trong Blender với **đế chuẩn chung** cho mọi khu: nhà 2,40 × 2,04 thu theo hệ số khe, khách sạn giữ hệ số 0,34 như hiện tại. Gốc giữa đáy, Y lên, mặt tiền +Z (−Y trong Blender).
- Kiểm tra ở 64 px: phải đếm được 1, 2, 3 hay 4 nhà và phân biệt được nhà với khách sạn.

### Ngân sách hiệu năng (bàn đầy theo luật: 32 nhà, 12 khách sạn)

| Loại | Tam giác/mẫu | Tối đa trên bàn |
|---|---:|---:|
| NODE | ≤ 1.200 | 32 × 1.200 ≈ 38.400 |
| HOTEL | ≤ 5.000 | 12 × 5.000 = 60.000 |
| Tổng công trình | | ≈ 100.000 |

`NhaPho.glb` hiện có 3.356 tam giác. Ở kích thước khe nhỏ cần làm bản nhẹ khoảng 1.000 tam giác.

Mỗi mẫu dùng ba vật liệu chung `Palette`, `Signal`, `Pulse`. Mỗi cặp (mẫu, vật liệu) là một `InstancedMesh`: 10 mẫu × 3 = **tối đa 30 lệnh vẽ** cho mọi công trình, dù bàn có bao nhiêu nhà. Đặt căn mới bằng cách tăng `count` và ghi ma trận vào khe. Hiệu ứng: nhà trồi lên khoảng 300 ms. Khi lên khách sạn, 4 căn thu lại rồi tháp mọc lên. Bật giảm chuyển động thì đổi ngay.

### Công cụ và quy trình

Vì mỗi căn là một vật thể trọn vẹn, không phải xếp tầng, **AI có thể sinh nguyên cả căn**. Sau đó chỉ cần giảm số mặt và gắn lại vật liệu.

| Bước | Công cụ | Việc |
|---|---|---|
| 1. Ảnh mẫu | Công cụ tạo ảnh bất kỳ, hoặc vẽ tay | 3 góc (trước, bên, sau) cho mỗi mẫu, cùng góc nhìn và bảng màu 6 màu |
| 2. Sinh mô hình | **Tripo P2.0** (low-poly tốt, khoảng 20 USD/tháng) hoặc **Meshy** (MCP chính thức, có gói miễn phí) | Image-to-3D theo nhiều góc, đặt số mặt mục tiêu |
| 3. Sửa và chuẩn hoá | **Blender 5.3 + Blender MCP** | Đưa về đế chuẩn, decimate về ngân sách, gộp mesh, gán 3 vật liệu chung, tô màu đỉnh |
| 4. Xuất và nén | glTF Binary + `gltf-transform` (Meshopt) | `art/export/buildings/<khu>-node.glb`, `<khu>-hotel.glb` |
| 5. Kiểm tra | Trang xem thử trong `apps/web` + Playwright MCP | Ảnh 64/128 px, xoay bốn hướng, bàn đầy 32+12 |

Phương án dự phòng không dùng AI: dựng blockout bằng Blender MCP từ đế chuẩn, sau đó thêm chi tiết bằng addon tạo nhà theo tham số (Nodee Buildings, Flexi Building, Buildify) rồi giảm số mặt.

Lưu ý về dịch vụ: model `lowpoly` của Meshy đã ngừng ngày 30/10/2026, `meshy-7` ngừng tạo 3D sau 31/12/2026. MCP của Tripo (`tripo-mcp`) còn alpha và đi qua addon Blender. Hunyuan3D dùng giấy phép cộng đồng Tencent, xem điều khoản trước khi dùng thương mại.

**Thử trước khi mua gói:** làm một khu (ví dụ Chợ tín hiệu, gồm 1 NODE và 1 HOTEL) bằng Tripo và Meshy, mỗi công cụ ba lần. Chấm theo thang 100 điểm ở mục 5 thiết kế, so với bản Blender thủ công.
