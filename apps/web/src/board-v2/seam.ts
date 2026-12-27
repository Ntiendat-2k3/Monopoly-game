/*
 * Hai đường nứt bắt chéo qua hồ, xoay như chong chóng: giữa ô 05 và 06, 15 và 16, 25 và 26, 35 và 36 (CN-39). Đường ngang là
 * z = seam(x), đường dọc là x = -seam(z). Qua hàng ô thì thẳng, không xẻ đôi ô nào. Một bản cho lưới, một bản cho điểm ảnh.
 */
const { sin, abs, min, max } = Math
const smooth = (from: number, to: number, x: number) => {
  const t = min(1, max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export const seam = (x: number) =>
  0.5 * min(1, max(-1, x / 1.2)) + (0.26 * sin(x * 2.1 + 0.6) + 0.1 * sin(x * 5.3)) * (1 - smooth(3.5, 4.3, abs(x))) + 0.3 * sin(x * 3.7) * smooth(6.15, 6.8, abs(x))

/** `pieceOf`: điểm này thuộc mảnh nào, mỗi trục 1 hay -1. */
export const SEAM_GLSL = /* glsl */ `
float seam(float x) { return 0.5 * clamp(x / 1.2, -1.0, 1.0) + (0.26 * sin(x * 2.1 + 0.6) + 0.1 * sin(x * 5.3)) * (1.0 - smoothstep(3.5, 4.3, abs(x))) + 0.3 * sin(x * 3.7) * smoothstep(6.15, 6.8, abs(x)); }
vec2 pieceOf(vec2 p) { return vec2(p.x + seam(p.y) > 0.0 ? 1.0 : -1.0, p.y - seam(p.x) > 0.0 ? 1.0 : -1.0); }`
export const pieceOf = (x: number, z: number): readonly [number, number] => [x + seam(z) > 0 ? 1 : -1, z - seam(x) > 0 ? 1 : -1]
