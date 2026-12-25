import { ClampToEdgeWrapping, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture } from 'three'

/** Đọc gói nhiều tệp (`art/source/v2/goi.mjs`): uint32 độ dài JSON, JSON {tên: [đầu, dài]}, rồi dữ liệu. */
export async function loadPack(url: string): Promise<Record<string, ArrayBuffer>> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Không tải được ${url}: ${response.status}`)
  return openPack(await response.arrayBuffer())
}

export function openPack(data: ArrayBuffer): Record<string, ArrayBuffer> {
  const size = new DataView(data).getUint32(0, true)
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))) as Record<string, [number, number]>
  return Object.fromEntries(Object.entries(index).map(([name, [at, length]]) => [name, data.slice(4 + size + at, 4 + size + at + length)]))
}

/** Mở gzip ngay trong trình duyệt: tệp `.bin` không được máy chủ nén hộ. */
export const gunzip = (data: ArrayBuffer): Promise<ArrayBuffer> =>
  new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()

/** Ảnh của mô hình xuất theo glTF: gốc ảnh ở trên. */
const TOP_FIRST = /^(da\d|phao|tau|than|rong)_/

/**
 * Giải mã ảnh ngoài luồng chính. Ảnh `_d` là màu; `_n`, `_m`, `song`, `bot`, `troi` là số liệu nên để nguyên.
 * Trời chỉ lặp theo chiều ngang.
 */
export async function toTexture(name: string, data: ArrayBuffer): Promise<Texture> {
  const image = await createImageBitmap(new Blob([data], { type: 'image/webp' }), {
    imageOrientation: TOP_FIRST.test(name) ? 'from-image' : 'flipY',
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  })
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
