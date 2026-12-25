import townPack from '../assets/v2/pho.bin?inline'
import { readModels, type Part } from './models'
import { gunzip, openPack } from './pack'

/** Nội dung tệp nhúng dạng `data:`. */
export const bytes = (inline: string) => Uint8Array.from(atob(inline.slice(inline.indexOf(',') + 1)), (c) => c.charCodeAt(0))

/** Mô hình trong gói thật, cho test. */
export const packModels = async (inline: string = townPack) => readModels(await gunzip(openPack(bytes(inline).buffer).mau!))

export const triangles = (parts: readonly Part[]) => parts.reduce((sum, p) => sum + p.index.length / 3, 0)

/** Hình chiếu của mẫu xuống đất, đã xoay và đổi cỡ, tính từ tâm: [x nhỏ nhất, x lớn nhất, z nhỏ nhất, z lớn nhất]. */
export function footprint(parts: readonly Part[], turn: number, size: number): [number, number, number, number] {
  const box: [number, number, number, number] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const { position } of parts)
    for (let i = 0; i < position.length; i += 3) {
      const x = (position[i]! * Math.cos(turn) + position[i + 2]! * Math.sin(turn)) * size
      const z = (position[i + 2]! * Math.cos(turn) - position[i]! * Math.sin(turn)) * size
      box[0] = Math.min(box[0], x)
      box[1] = Math.max(box[1], x)
      box[2] = Math.min(box[2], z)
      box[3] = Math.max(box[3], z)
    }
  return box
}
