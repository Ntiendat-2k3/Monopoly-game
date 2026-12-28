/** Bảng màu đêm sao của vườn địa đàng. Uniform dạng `{ value }` để mọi vật liệu dùng chung một bản. */
const c = (x: number, y: number, z: number) => ({ value: { x, y, z } })
export const look = {
  cloudLow: c(0.04, 0.05, 0.16),
  cloudHigh: c(0.34, 0.36, 0.62),
  puffLow: c(0.2, 0.22, 0.42),
  puffHigh: c(0.5, 0.53, 0.76),
  gapLow: c(0.008, 0.014, 0.06),
  gapHigh: c(0.03, 0.05, 0.16),
  top: c(0.03, 0.04, 0.14),
  mid: c(0.13, 0.15, 0.36),
  air: c(0.24, 0.26, 0.48),
  ray: c(0.6, 0.66, 1),
  sun: c(0.72, 0.8, 1),
  stone: c(0.4, 0.42, 0.62),
  grass: c(0.05, 0.33, 0.27),
  leafLow: c(0.02, 0.2, 0.22),
  leafHigh: c(0.3, 0.95, 0.72),
  roof: c(0.95, 0.55, 0.16),
  tile: c(0.72, 0.74, 0.92),
}
/** Nắng, ánh sáng nền, độ sáng cả hình, sao. */
export const mood = { power: { value: 1.7 }, ambient: { value: 0.5 }, expo: { value: 0.95 }, star: { value: 1 } }
