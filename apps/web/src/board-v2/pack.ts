import { ClampToEdgeWrapping, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture } from 'three'

/** Đọc gói nhiều tệp (`art/source/v2/goi.mjs`): uint32 độ dài JSON, JSON {tên: [đầu, dài]}, rồi dữ liệu. */
export async function loadPack(url: string): Promise<Record<string, ArrayBuffer>> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Không tải được ${url}: ${response.status}`)
  const data = await response.arrayBuffer()
  const size = new DataView(data).getUint32(0, true)
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))) as Record<string, [number, number]>
  return Object.fromEntries(Object.entries(index).map(([name, [at, length]]) => [name, data.slice(4 + size + at, 4 + size + at + length)]))
}

/**
 * Giải mã ảnh ngoài luồng chính. Ảnh `_d` là màu; `_n`, `song`, `bot`, `troi` là số liệu nên để nguyên. Trời chỉ lặp theo chiều ngang.
 */
export async function toTexture(name: string, data: ArrayBuffer): Promise<Texture> {
  const image = await createImageBitmap(new Blob([data], { type: 'image/webp' }), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const texture = new Texture(image)
  // Đã lật lúc giải mã; three không lật được ImageBitmap.
  texture.flipY = false
  texture.wrapS = RepeatWrapping
  texture.wrapT = name === 'troi' ? ClampToEdgeWrapping : RepeatWrapping
  texture.anisotropy = name === 'troi' ? 1 : 4
  texture.colorSpace = name.endsWith('_d') ? SRGBColorSpace : NoColorSpace
  texture.needsUpdate = true
  return texture
}
