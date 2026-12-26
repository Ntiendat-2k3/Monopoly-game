import { describe, expect, it } from 'vitest'
import { RateLimit, clientIp, guardMatchmaking } from './limits'

describe('CN-21: chặn gọi dồn dập', () => {
  it('CN-21/AC-13: quá số lần cho phép trong một phút thì chặn; hết phút thì được lại; người khác không bị vạ lây', () => {
    let now = 0
    const limit = new RateLimit(3, 60_000, () => now)
    expect([1, 2, 3, 4].map(() => limit.take('ke-xau'))).toEqual([true, true, true, false])
    expect(limit.take('nguoi-khac')).toBe(true)
    now = 60_000
    expect(limit.take('ke-xau')).toBe(true)
  })

  it('CN-21/AC-13: địa chỉ cũ được dọn, không giữ mãi trong bộ nhớ', () => {
    let now = 0
    const limit = new RateLimit(3, 60_000, () => now)
    for (let i = 0; i < 5000; i++) limit.take(`ip-${i}`)
    now = 120_000
    limit.take('moi')
    expect(limit.size).toBeLessThan(10)
  })

  it('CN-21/AC-14: chỉ còn tạo phòng, vào theo mã, nối lại; vào phòng ngẫu nhiên của người lạ thì không', async () => {
    const calls: string[] = []
    const controller = {
      exposedMethods: ['joinOrCreate', 'create', 'join', 'joinById', 'reconnect'],
      invokeMethod: async (method: string) => void calls.push(method),
    }
    guardMatchmaking(controller, { create: new RateLimit(1), any: new RateLimit(3) })
    expect(controller.exposedMethods).toEqual(['create', 'joinById', 'reconnect'])
    const call = (method: string, ip?: string) => (controller.invokeMethod as (...a: unknown[]) => Promise<unknown>)(method, 'game', {}, { ip })
    await call('create', '1.1.1.1')
    await expect(call('create', '1.1.1.1')).rejects.toMatchObject({ code: 429, message: 'too-many' })
    await call('joinById', '1.1.1.1')
    await expect(call('joinById', '1.1.1.1')).rejects.toMatchObject({ code: 429 })
    await call('create', '2.2.2.2')
    // Chạy ở máy mình thì không có địa chỉ: không chặn, không dồn mọi người vào một chỗ đếm.
    for (let i = 0; i < 5; i++) await call('create')
    expect(calls).toHaveLength(8)
  })

  it('CN-21/AC-13: địa chỉ người gọi lấy từ tiêu đề Railway đặt', () => {
    expect(clientIp({ 'x-real-ip': '9.9.9.9', 'x-forwarded-for': '1.2.3.4' })).toBe('9.9.9.9')
    expect(clientIp({})).toBeUndefined()
  })
})
