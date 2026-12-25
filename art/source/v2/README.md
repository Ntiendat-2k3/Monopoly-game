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
| `troi` | kloofendal_48d_partly_cloudy_puresky (HDR nén bằng `sqrt(x / (1 + x))`) |
| `song`, `bot` | tự tính: phổ sóng gió, vệt nắng dưới đáy, bọt |

`_d` là màu, `_n` là pháp tuyến.
