import { CanvasTexture, SRGBColorSpace } from 'three'

/** Mức hình: 2 đủ bóng và quầng sáng; 1,5 vẽ ít điểm ảnh hơn, viền làm mịn bằng FXAA; 1 bỏ quầng sáng toàn màn; 0 bỏ cả bóng (máy vẽ bằng CPU). */
export type Quality = 0 | 1 | 1.5 | 2
export const LOWER: Record<Quality, Quality> = { 2: 1.5, 1.5: 1, 1: 0, 0: 0 }

export const NIGHT = '#10244D'
/** Hướng nhìn ban đầu của bản mẫu; bàn nằm ở gốc. */
export const EYE = [12, 14.5, 12] as const

export function paint(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Đốm sáng tròn mờ dần, dùng cho quầng đèn và vệt sáng trên mặt bàn. */
export function glowTexture() {
  return paint(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(0.25, 'rgba(255,255,255,.38)')
    r.addColorStop(0.6, 'rgba(255,255,255,.08)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
  })
}
