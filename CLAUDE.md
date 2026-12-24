# Bến Đèn 3D · Cypherpunk

For any game-development task, load the `router` skill first and follow the skill it points to.

- Yêu cầu: `docs/wiki.md` (YC, chức năng CN, quy tắc BR, câu hỏi Q-xx, lộ trình; sửa bằng `/qt-wiki`). Kỹ thuật: `docs/code.md` (cấu trúc, module ↔ CN, vùng dùng chung, lệnh, giao thức, quy ước, xử lý sự cố; sửa bằng `/qt-code-md` hoặc trong nhánh đổi code). Thiết kế gốc: `ThietKe-CoTyPhu-3D-Cypherpunk.md`. Công nghệ, MCP, skill, danh mục mô hình: `ChuanBi-CongNghe.md`.
- Monorepo pnpm: `apps/web` (Vite 8, React 19, R3F 9, three r187), `apps/server` (Colyseus 0.18, @colyseus/schema 5 dùng `schema()` + `t.*`, không dùng decorator), `packages/rules` (luật thuần TS, Vitest), `packages/protocol`.
- Máy chủ giữ quyền: trình duyệt chỉ gửi lệnh (mã lệnh, phiên bản trạng thái), không gửi kết quả xúc xắc hay số dư.
- Luật mới viết test trước trong `packages/rules`. Lệnh: `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm dev:web`, `pnpm dev:server`, `pnpm --filter @benden/web e2e` (Playwright, 2 người chơi; dùng Edge có sẵn, tự bật server).
- Công trình (YC-63): cấp 1–4 là 1–4 nhà con xếp trên dải màu của ô, mẫu theo khu `nha/con-<khu>.glb`, dựng bằng `art/source/buildings/nha_con.py`; cấp 5 là khách sạn riêng từng ô `nha/<số ô>-5.glb`, dựng bằng `nha.py`. Gốc giữa đáy, Y lên, mặt tiền +Z, 3 vật liệu chung `Palette`/`Signal`/`Pulse`.
- File gốc Blender ở `art/source`, GLB xuất ở `art/export`, bản dùng trong web ở `apps/web/src/assets/models` (nạp bằng `?url` để có mã băm). Không ghi đè file nguồn trong `art/source`.
- Blender MCP: mở Blender 5.3, trong sidebar (N) tab BlenderMCP bấm Start MCP Server trước khi dùng.

## Quy trình làm việc (`qt-*`)

Bản riêng rút từ plugin `quy-trinh` (datnt-dev-web/wf-claude), bỏ phần giao việc. Quy tắc đầy đủ: `.claude/quy-trinh/quy-tac-chung.md`. Chế độ dự án ghi ở dòng `> Chế độ:` đầu `docs/wiki.md`.

**Chọn làn trước khi làm.** Chỉ làn Lớn đi trọn vòng wiki → spec → plan → code.

| Làn | Dấu hiệu | Tài liệu | Lệnh |
| --- | --- | --- | --- |
| **Nhỏ** | Phải đủ hết: không thêm hành vi mới; không đổi contract (lệnh, `commandResult`, state công khai, `packages/protocol`, schema DB); sửa tối đa 3 file code (không kể test); vùng ảnh hưởng gọn trong một module; không chạm vùng dùng chung của `docs/code.md`; không chạm hành vi mà một AC mô tả | Không có | `/qt-code <mô tả>` |
| **Vừa** | Như làn Nhỏ về hành vi, contract và số file, nhưng có ít nhất một điều: chạm hành vi mà một AC mô tả; vùng ảnh hưởng lan sang module khác, tối đa 3 module; chạm vùng dùng chung | Khi chạm AC: sửa hoặc thêm đúng các dòng AC trong `spec.md`, kèm một dòng ở mục 9, trong cùng nhánh | `/qt-code <mô tả>` |
| **Lớn** | Có ít nhất một điều: CN mới (hành vi mới); đổi contract; vùng ảnh hưởng hơn 3 module; còn quyết định thiết kế để mở | Wiki, spec, plan | `/qt-spec CN-xx`, `/qt-plan CN-xx`, rồi `/qt-code` |

Claude xếp làn theo khối "Phạm vi ảnh hưởng" đo bằng graphify (`graphify update .`, rồi `graphify affected` và `graphify callers` cho từng chỗ sửa, quy ra module theo `docs/code.md`). Khối này đi kèm câu nói làn và vào bản tóm tắt nhánh. Máy chưa có graphify thì đo bằng Grep và ghi rõ. Việc vượt làn đang làm (lúc đầu hoặc giữa chừng) thì dừng trước khi sửa tiếp, nêu dấu hiệu bị vượt và đề nghị chuyển làn.

**Lệnh**
| Lệnh | Khi nào |
| --- | --- |
| `/qt-wiki [file / lời mới]` | Có yêu cầu mới, đổi yêu cầu (`DY-xx`), trả lời Q-xx |
| `/qt-code-md` | Thêm gói hay module, `docs/code.md` lệch code |
| `/qt-spec CN-xx` | Trước khi làm một CN; sửa AC theo đổi yêu cầu; chuyển Demo sang Thật |
| `/qt-plan CN-xx` | Spec đã vào `main`, bắt đầu làm CN |
| `/qt-code [CN-xx \| P1.2 \| mô tả]` | "làm tiếp", "code tiếp", sửa lỗi, đổi nhỏ |

**Quy tắc mã**
- Branch: `feature/CN-xx-<slug>` (làm CN theo plan), `fix/<slug>`, `feature/<slug>`, `docs/<slug>`; lấy tên bằng `node scripts/quy-trinh/ten-branch.mjs`.
- Commit: `CN-xx P1.2: <tóm tắt>` (làn Lớn), `CN-xx: <tóm tắt>` (làn Vừa), `fix:` / `feat:` / `docs:` (làn Nhỏ, tài liệu chung). Thân có `Phủ: AC-…` khi phủ AC, `Theo: DY-xx` khi làm theo lần đổi yêu cầu.
- Làn Vừa và Lớn: tên test chứa `CN-xx/AC-yy`. Không có AC thì không viết test: thấy thiếu test thì thêm AC vào spec trước. Làn Nhỏ: test tái hiện lỗi đặt tên theo hành vi.
- YC, CN, AC, Q, DY không xóa, không đánh lại số.
- Soát AC: `node scripts/quy-trinh/soat-ac.mjs [--plan | --ma-tran] [CN-xx]`.
- Không tự merge hay mở PR: tóm tắt nhánh rồi hỏi người dùng.

### Khi dùng superpowers trong dự án này
Các điểm dưới đây đè lên cách làm mặc định của `superpowers`:
- Spec ở `docs/chuc-nang/CN-xx-<slug>/spec.md`, plan ở `…/plan.md`; không lưu vào `docs/superpowers/`.
- `brainstorming` (gọi trong `/qt-spec` khi CN còn quyết định thiết kế để mở): ghi kết quả vào mục 7 của `spec.md`; không gọi `writing-plans` sau khi duyệt, vì plan là việc của `/qt-plan`.
- `writing-plans` (gọi trong `/qt-plan`): tối đa 6 phase `## Phase <n> · <tên>`; task `### Task P1.2: <việc>` kèm dòng `**Phủ:** AC-…`; không hỏi chọn cách thực hiện ở cuối, bước sau là `/qt-code`.
- `executing-plans` hoặc `subagent-driven-development` (gọi trong `/qt-code`, chế độ Thật): làm ngay trên branch của CN, không tạo worktree; commit theo quy tắc mã và đánh dấu `- [x]` trong `plan.md`; dừng cuối mỗi phase; vẫn chạy lượt review cả nhánh, đối chiếu từng test mang mã AC với Then của AC.
- Làn Nhỏ, Vừa: không dùng `writing-plans`, `executing-plans` và lượt review cả nhánh. Chỉ dùng `systematic-debugging` khi là lỗi, `test-driven-development` cho test tái hiện (chế độ Thật) và `verification-before-completion`.
- Không dùng `finishing-a-development-branch`: đưa vào nhánh gốc theo `/qt-code` (hỏi trước).
- Chế độ Demo: `/qt-code` không dùng `executing-plans` và `test-driven-development`; code trước, test luồng chính sau.
- Việc đồ hoạ: quy trình `qt-*` quyết định thứ tự làm, test và commit; `router` chọn skill chuyên môn cho cách viết code.
