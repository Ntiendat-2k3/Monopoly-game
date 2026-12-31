# Mẫu 3D map Tết (CN-42)

Mọi mẫu của map Tết dựng bằng script Blender trong thư mục này, không lấy mô hình của ai.

| Tệp | Mẫu | Nguồn |
| --- | --- | --- |
| `chung.py` | Hàm chung: khối, ống, mái, ảnh ghi vào màu đỉnh | Tự viết |
| `dinh.py` | Đình, trụ biểu, lư hương, cột đèn, dãy phố, nhà nhỏ | Tự dựng |
| `cay.py` | Đào, mai, quất, cây đa, chậu hoa, cây nêu | Tự dựng |
| `lan.py` | Lân, sư tử, lân xanh | Tự dựng |
| `hoi.py` | Người đi hội, trống, dây pháo, đèn lồng, thủy đình, kệ hoa, lan can | Tự dựng |
| `ngay.py` | Đồ của từng ngày: bếp bánh chưng, bàn ông đồ, mâm cỗ, đu, niêu, kiệu, cờ người, mộ | Tự dựng |
| `xuat.py` | Lấy lại từ mẫu v2 của dự án: sạp hàng, sen, đầu rồng | `art/export/v2/pho.glb`, `rong3.glb`; nguồn gốc ở `art/source/v2/README.md` |

Ảnh gỗ, đá, ngói dùng để lấy màu là ảnh Poly Haven (CC0) ở `art/source/v2/chat-lieu`.

## Xuất lại

Chạy ở gốc repo, `<nhóm>` là `dinh`, `nha`, `cay`, `lan`, `hoi`, `ngay`, `v2`:

```
blender -b -P art/source/tet/xuat.py -- <nhóm>
node art/source/tet/goi.mjs
```

- `xuat.py` ghi `art/export/tet/<nhóm>.bin` và `.json`: bản đủ tam giác, là tệp trung gian, không đưa vào git.
- `goi.mjs` làm ba bản cho mỗi mẫu (thường; nhẹ cho vật ở xa hay máy yếu; xa cho máy yếu lúc nhìn cả bàn), rồi gói thành `apps/web/src/assets/tet/tet.bin`. Mức giảm của từng mẫu ở bảng `KEEP` và `FAR`, mẫu cần giữ nét nhỏ ở bảng `FINE`.
