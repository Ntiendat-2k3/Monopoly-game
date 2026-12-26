# Nguồn hình v2

- `chat-lieu/`: ảnh WebP đã thu nhỏ. `node art/source/v2/goi.mjs` (chạy ở gốc repo) gói lại thành `apps/web/src/assets/v2/*.bin`.
- Tất cả ảnh gốc lấy từ Poly Haven, giấy phép CC0:

| Tệp | Nguồn |
| --- | --- |
| `cat_*` | aerial_beach_01 |
| `co_*` | leafy_grass |
| `gach_d` | floor_pavement |
| `nhua_d` | asphalt_04 |
| `da_*` | cobblestone_floor_08 |
| `vua_*` | painted_plaster_wall |
| `ngoi_*` | clay_roof_tiles_02 |
| `go_*` | weathered_planks |
| `ton_*` | corrugated_iron_02 |
| `betong_*` | concrete_wall_008 |
| `la_*` | reed_roof_04 |
| `dua_d` | palm_tree_bark |
| `than_d`, mẫu `cay0_than` | jacaranda_tree |
| `da0_*`, `da1_*` | namaqualand_boulder_04, namaqualand_boulder_05 |
| `phao_d` | lifebuoy |
| `tau_*` | dutch_ship_medium |
| `troi` | kloofendal_48d_partly_cloudy_puresky (HDR nén bằng `sqrt(x / (1 + x))`) |
| `song`, `bot` | tự tính: phổ sóng gió, vệt nắng dưới đáy, bọt |
| `vay_*`, `rong_*` | tự tính: vảy rồng; đầu và chân rồng nướng từ `dung/rong.py`. `rong2_*`: con rồng của DY-48, nướng từ `dung/rong2.py`; hai bộ ảnh này không còn dùng. Từ DY-49 đầu và tay lấy từ `dung/rong3.py`, tô bằng màu đỉnh |

`_d` là màu, `_n` là pháp tuyến.

## Mô hình
`dung/`: script Blender, chạy `blender -b --python <tệp>`. `tai.mjs` tải ảnh và mẫu gốc từ Poly Haven; `nha.py` dựng nhà, xe, thuyền, đu quay…; `cay.py` dựng dừa, cỏ, giảm tam giác đá, tàu, thân cây; `o.py` dựng khách sạn, nhà nhỏ và mô hình trên các ô (ghi thẳng ra `art/export/v2/o.glb`); `nhe.py` làm bản ít tam giác hơn nữa; `rong.py` (dùng `sdf.py`) nặn đầu, hàm, chân rồng; `tex.py` thu nhỏ ảnh, tính sóng và bọt. Các script ghi vào thư mục `web/a` cạnh nó; chép GLB sang `art/export/v2/` rồi chạy `goi.mjs`.
