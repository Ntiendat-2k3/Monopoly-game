import { CanvasTexture, SRGBColorSpace } from 'three'

/** Mức đồ họa: 2 đủ nét, đủ bóng; 1 bớt điểm ảnh; 0 bỏ cả bóng, cảnh nền đứng yên (máy vẽ bằng CPU luôn ở mức này). Mức nào cũng đủ mọi vật trên bàn. */
export type Quality = 0 | 1 | 2

/** Biển khơi quanh đảo. */
export const SEA = '#1C78B4'
/** Hướng nhìn ban đầu của bản mẫu; bàn nằm ở gốc. */
export const EYE = [14, 22, 22] as const

export function paint(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 16
  return texture
}

