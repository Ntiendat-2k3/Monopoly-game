---
name: qt-code-md
description: "Tạo hoặc làm mới docs/code.md: bản đồ thư mục của repo, module nào thuộc CN nào, quy ước đặt file, helper dùng lại, vùng dùng chung, lệnh chạy và test, ghi chú kỹ thuật. Dùng sau khi dựng khung, khi thêm gói hay module, hoặc khi code.md lệch với code."
---

# Bản đồ code `docs/code.md`

**Bước 0, làm trước mọi việc khác:** dùng tool Read đọc hết `.claude/quy-trinh/quy-tac-chung.md`. Câu trả lời đầu tiên bắt đầu bằng dòng `quy-trinh Bến Đèn 1.0.0 · qt-code-md`. Skill này không gọi skill `superpowers` nào.

`docs/code.md` là chỗ `qt-spec`, `qt-plan` và `qt-code` tra để biết code nằm đâu, nên đặt file mới ở đâu, và sửa chỗ nào thì ảnh hưởng rộng. Mọi dòng trong đó phải đúng với code thật: chỉ ghi điều đã thấy trong file, không ghi điều đoán.

## 1. Branch
Theo quy tắc chung mục 5: `docs/<đợt>`. Đang làm một CN mà thêm module thì sửa `docs/code.md` ngay trên branch đó (skill `qt-code` nhắc việc này); khi đó bỏ qua bước này và không commit riêng.

## 2. Đọc code
- Danh sách file: `git ls-files` cộng `git ls-files -o --exclude-standard`. Bỏ file sinh ra và file khóa: `dist/`, `node_modules/`, `pnpm-lock.yaml`, `graphify-out/`, file `.min.*`, file nhị phân (`.glb`, `.blend`, ảnh).
- Gom thành cây thư mục sâu 2–3 cấp, mỗi thư mục có ý nghĩa ghi một dòng vai trò.
- Mỗi tầng (luật, protocol, room, hook mạng, component 3D, component HTML, test, e2e) đọc 1–2 file tiêu biểu, để rút ra quy ước đặt tên và đặt file.
- Helper dùng lại được: hàm, hằng hay component được import từ nhiều nơi (đếm bằng Grep theo tên).
- Vùng dùng chung (mục 5): code mà sửa một chỗ thì nhiều module bị ảnh hưởng.
  - Ứng viên: có graphify thì chạy `graphify update .` (chạy trọn), lấy mục "God Nodes" trong `graphify-out/GRAPH_REPORT.md`; cộng các helper ở mục 4; không có graphify thì Grep các symbol được import từ nhiều file.
  - Bỏ thư viện ngoài, file `*.md`, file test, `scripts/quy-trinh/`.
  - Giữ: ứng viên được dùng từ 2 module trở lên, không kể module chứa nó. Kiểm bằng `graphify affected <file> --depth 1` hoặc Grep nơi import.
  - Luôn có các contract mà phía khác đọc: `packages/protocol` (web và server cùng đọc), state schema của room (web đọc qua đồng bộ), `packages/rules` (server gọi, web đọc hằng số), quy ước mô hình GLB (Blender xuất, web nạp).
  - Cột "Vì sao chung": các module dùng nó, hoặc `contract: <ai đọc>`.
- Lệnh lấy từ `commands` trong `.claude/quy-trinh.json` và `package.json`.
- Cột "Chức năng (CN)": lấy từ bảng CN trong `docs/wiki.md` và mục 7 của các `spec.md`. Module không khớp CN nào thì ghi `(chưa có CN)` và nêu lý do ở cột Ghi chú. Không gán CN theo phỏng đoán.

## 3a. Chưa có `docs/code.md`: tạo mới
Viết theo khuôn `.claude/quy-trinh/mau/code.md`, đủ 7 mục. Nội dung kỹ thuật chuyển từ wiki cũ (nguyên tắc kiến trúc, giao thức, quy ước mô hình 3D, xử lý sự cố) đặt vào khối tay ở mục 7.

## 3b. Đã có `docs/code.md`: làm mới
Mục tiêu: `git diff docs/code.md` chỉ chạm những dòng lệch với code.
1. So từng mục với kết quả bước 2, liệt kê các điểm lệch.
2. Sửa từng điểm bằng Edit trên đúng dòng đó. Không viết lại cả file, không sắp lại thứ tự dòng, không sửa câu chữ của dòng vẫn còn đúng.
3. Dòng mới thêm vào cuối bảng của nó; với cây thư mục thì đặt đúng vị trí theo tên.
4. Khối tay, từ dòng `<!-- tay -->` tới dòng `<!-- /tay -->`, giữ nguyên từng byte. Thấy trong đó có điều đã sai với code thì báo người dùng, không tự sửa.
5. Sửa dòng `> Cập nhật:` thành ngày hôm nay.
6. Không có điểm lệch nào thì báo "docs/code.md đã khớp code", không sửa gì, không commit.

## 4. Trình người dùng, rồi commit
- Gửi danh sách điểm lệch đã sửa, cùng `git diff --stat docs/code.md` (file mới thì số dòng).
- Module không gán được CN thì nêu ra để người dùng quyết.
- Ghi mục 5 đã lập bằng graphify hay Grep. Nhắc soát mục này: `qt-code` dựa vào nó để xếp làn.
- Hỏi commit theo quy tắc chung mục 5, message `docs: làm mới docs/code.md` (lần đầu: `docs: tạo docs/code.md`).
