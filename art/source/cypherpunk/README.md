# Bến Đèn · Cypherpunk

Mở `Cypherpunk.blend` trong Blender 4.3.2 trở lên. Collection NhaPho và KhachSan chứa các bộ phận có thể chỉnh sửa, Studio chứa camera, đèn và mặt nền. Dùng chế độ Rendered hoặc phím F12 để xem đèn neon. Ảnh Cypherpunk.png được render từ cảnh này.

| File | Vai trò | Tam giác | Byte |
|---|---|---:|---:|
| NhaPho.glb | Trạm NODE | 3.356 | 242.932 |
| KhachSan.glb | Khách sạn HOTEL | 5.040 | 374.944 |

## Nạp vào Three.js

Tên hai GLB được giữ giống bản trước. Đặt chúng trong thư mục riêng `public/models/cypherpunk` để giữ cả hai phong cách. Mỗi tệp có một mesh gồm ba primitive, dùng màu đỉnh và hai vật liệu phát sáng. Không có texture ngoài. Trục Y hướng lên và mặt tiền hướng +Z. Tâm đáy đế là gốc mô hình.

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
const directory = '/models/cypherpunk/'
const [node, hotel] = await Promise.all(
  ['NhaPho.glb', 'KhachSan.glb'].map(name => loader.loadAsync(directory + name))
)

export function placeBuilding(scene, isHotel, x, z, yaw = 0) {
  const model = (isHotel ? hotel : node).scene.clone(true)
  model.position.set(x, 0, z)
  model.rotation.y = yaw
  model.scale.setScalar(0.34)
  scene.add(model)
  return model
}
```

Đoạn mẫu giả định cảnh đã có đèn, camera và ô vuông cạnh 1. Giữ cả cây đối tượng của GLTFLoader để không bỏ sót các phần phát sáng. Với nhiều bản sao, gom theo từng cặp geometry và material. Vật liệu của các bản sao được dùng chung. Nếu cần thay màu theo người chơi, đặt huy hiệu riêng trên lô đất.

## Ánh sáng

Vỏ dùng màu đỉnh Palette. Signal là đèn xanh ngọc, Pulse là đèn hồng. Cả hai dùng KHR_materials_emissive_strength. Phát sáng không tự tạo quầng sáng quanh biển. Trên điện thoại, thử tắt bloom và sàn phản chiếu trước. Hình trong game phụ thuộc vào ánh sáng, phơi sáng và hậu kỳ của cảnh.

## Xuất lại sau khi sửa

1. Sao chép collection cần chỉnh và đưa đối tượng gốc của bản sao về vị trí 0, 0, 0.
2. Chọn các mesh con, bỏ liên kết cha và giữ nguyên biến đổi thế giới. Gộp lưới của bản sao. Đặt gốc giữa đáy và giữ đủ ba vật liệu.
3. Xuất glTF Binary, Selected Objects, +Y Up, normals, active vertex colors. Loại camera, nền và đèn studio.
4. Mở lại GLB và kiểm tra cả hai màu đèn. Thử ở kích thước 64 px và kiểm tra che khuất khi xoay bàn.

Hai GLB đã được kiểm tra trong Blender 4.3.2 và Godot 4.8. Chưa đo hiệu năng trên trình duyệt hoặc thiết bị thật.
