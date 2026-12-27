import { BufferAttribute, type BufferGeometry } from 'three'

/**
 * Đảo vỡ bốn thì bộ hình mới dời cả đảo ngay trong shader (`board-v2/split.ts`, CN-39). Vật đặt theo chỗ thật (quân, trộm, vali,
 * đĩa xúc xắc, viền chọn ô) không được dời lần nữa: thuộc tính này nói cho shader biết, kể cả ở lượt vẽ bóng.
 */
export function pinned<T extends BufferGeometry>(shape: T): T {
  const at = new Float32Array(shape.attributes.position!.count * 3)
  for (let i = 2; i < at.length; i += 3) at[i] = -100
  shape.setAttribute('aAnchor', new BufferAttribute(at, 3))
  return shape
}

/** Dùng làm `ref` cho hình khai báo trong JSX. */
export const pin = (shape: BufferGeometry | null) => {
  if (shape) pinned(shape)
}
