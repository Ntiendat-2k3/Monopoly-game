import { describe, expect, it } from 'vitest'
import groundPack from '../assets/v2/dat.bin?inline'
import townPack from '../assets/v2/pho.bin?inline'
import dragonPack from '../assets/v2/rong.bin?inline'
import { bytes, packModels } from './readPack.testing'

describe('CN-17: gói hình', () => {
  it('CN-17/AC-24: ba gói hình cộng lại không quá 3.000 KB, gói thị trấn không quá 1.750 KB', () => {
    const [ground, town, dragon] = [groundPack, townPack, dragonPack].map((inline) => bytes(inline).length / 1024)
    expect(town).toBeLessThanOrEqual(1750)
    expect(ground! + town! + dragon!).toBeLessThanOrEqual(3000)
  })
  it('CN-17/AC-24: mở gói ra đủ hình, mọi tam giác trỏ vào đỉnh có thật', async () => {
    const models = await packModels()
    expect(Object.keys(models)).toHaveLength(58)
    let triangles = 0
    for (const parts of Object.values(models))
      for (const { position, normal, index } of parts) {
        triangles += index.length / 3
        let last = 0
        for (const i of index) last = Math.max(last, i)
        expect(last).toBe(position.length / 3 - 1)
        // Pháp tuyến dài chừng 1: đọc lệch một byte là sai ngay.
        for (let i = 0; i < normal.length; i += 3) expect(Math.abs(Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!) - 1)).toBeLessThan(0.05)
      }
    expect(triangles).toBe(103_447)
  })
})
