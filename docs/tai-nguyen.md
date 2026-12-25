# Nguồn và quyền của tài nguyên

Mọi tranh, mô hình, âm thanh đưa vào game đều ghi ở đây (YC-45, BR-14). Thêm tài nguyên mới thì thêm một dòng trong cùng nhánh.

| Tài nguyên | Nằm ở | Nguồn | Quyền |
| --- | --- | --- | --- |
| Kính, Mực, Sóng, Lụa: chân dung bảy nét, hình lớn, hình tách lớp, quân cờ; huy hiệu | `art/source/nhan-vat/` (nguồn), `apps/web/src/assets/nhan-vat/` (WebP), `characters.tsx` | Vẽ vector bằng code cho dự án (CN-14, CN-25); chạy `node art/source/nhan-vat/xuat.mjs` để xuất lại. Không dùng tranh, rig hay mẫu của LangCore, LivLiv, Live2D | Của dự án |
| Cai ngục | `art/source/cai-nguc/cai-nguc.svg` (nguồn), `apps/web/src/assets/nhan-vat/cai-nguc.svg` | Vẽ vector bằng code cho dự án (CN-06) | Của dự án |
| Mô hình ở 18 ô không phải đất, xe cảnh sát | `apps/web/src/board/propsShape.ts`, `PoliceCar.tsx` | Hình khối dựng bằng code (CN-18) | Của dự án |
| Ảnh nền màn đăng nhập, màn đầu | `apps/web/src/assets/nen-doc.webp`, `nen-ngang.webp` | Chụp từ chính bàn 3D của dự án (CN-25) | Của dự án |
| Nhà theo ô và cấp (75 GLB) | `apps/web/src/assets/models/nha`, nguồn `art/source/buildings/nha.py` | Dựng bằng script Blender của dự án (CN-16) | Của dự án |
| Phà, ô sự kiện, ô đặc biệt, bến cảng (7 GLB) | `apps/web/src/assets/models/scenery`, nguồn `art/source/scenery` | Dựng bằng script Blender của dự án (CN-18) | Của dự án |
| Xúc xắc, quân cờ, vạch và huy hiệu chủ lô | `apps/web/src/board` | Hình khối dựng bằng code | Của dự án |
| Tiếng hiệu ứng | `apps/web/src/sound.ts` | Tổng hợp bằng Web Audio (CN-19), không có file âm thanh | Của dự án |
| Giọng nói của nhân vật và cai ngục | `apps/web/src/assets/giong`, lời ở `apps/web/src/lines.ts` | Tạo bằng [VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS) v3 Turbo qua `scripts/giong-noi` (CN-25), dùng giọng dựng sẵn của phần mềm, không bắt chước ai; tệp tiếng có dấu chìm nhận biết giọng máy | Apache 2.0 (phần mềm và mô hình, xem 25-12-2026) |
| Hai mẫu Cypherpunk ban đầu (Nhà phố, Khách sạn) | `art/source/cypherpunk`, `art/export/cypherpunk` | Đi kèm gói thiết kế `BenDen-Cypherpunk-3D.zip` | Chưa có ghi chú về quyền trong gói; bản web không dùng |
