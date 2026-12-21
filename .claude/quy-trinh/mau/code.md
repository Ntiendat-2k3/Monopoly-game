# Cấu trúc code: <Tên dự án>

> Cập nhật: <DD-MM-YYYY> bởi `/qt-code-md`. Ai thêm module thì sửa file này trong cùng nhánh.

<!--
`/qt-code-md` viết lại phần ngoài khối tay khi làm mới.
Khối tay nằm giữa hai dòng chú thích HTML "tay" và "/tay" (mục 7): phần người dùng viết tay, skill giữ nguyên, không ghi đè.
-->

## 1. Cây thư mục
```
<repo>/
├── <thư mục>/        <vai trò>
└── …
```

## 2. Module ↔ chức năng
| Module / thư mục | Chức năng (CN) | Ghi chú |
| --- | --- | --- |

## 3. Quy ước đặt file
| Loại | Đặt ở | Ví dụ |
| --- | --- | --- |
| Test | … | … |

## 4. Helper dùng lại được
| Helper | File | Dùng khi |
| --- | --- | --- |

## 5. Vùng dùng chung
Sửa một thứ ở đây thì nhiều module bị ảnh hưởng: việc chạm mục này ít nhất là làn Vừa.
| Thứ dùng chung | File | Vì sao chung |
| --- | --- | --- |

## 6. Lệnh chạy và test
| Việc | Lệnh |
| --- | --- |
| Cài | … |
| Chạy | … |
| Test | … |
| Soát AC | `node scripts/quy-trinh/soat-ac.mjs [--plan \| --ma-tran] [CN-xx]` |

## 7. Ghi chú kỹ thuật
<!-- tay -->
<Phần viết tay: nguyên tắc kiến trúc, giao thức, quy ước riêng, chỗ dễ sai, xử lý sự cố.>
<!-- /tay -->
