import { ServerError } from 'colyseus'
import { JOIN_ERROR_CODES } from '@benden/protocol'

/** Đếm số lần gọi của từng địa chỉ trong từng quãng; quá `max` thì chặn tới hết quãng (CN-21/AC-13). */
export class RateLimit {
  private hits = new Map<string, { count: number; until: number }>()
  private sweepAt = 0

  constructor(
    private max: number,
    private windowMs = 60_000,
    private now: () => number = Date.now,
  ) {}

  get size() {
    return this.hits.size
  }

  take(key: string): boolean {
    const now = this.now()
    if (now >= this.sweepAt) {
      for (const [k, h] of this.hits) if (now >= h.until) this.hits.delete(k)
      this.sweepAt = now + this.windowMs
    }
    const hit = this.hits.get(key)
    if (!hit || now >= hit.until) {
      this.hits.set(key, { count: 1, until: now + this.windowMs })
      return this.max >= 1
    }
    hit.count++
    return hit.count <= this.max
  }
}

/** Địa chỉ người gọi: Railway đặt `X-Real-IP`; chạy ở máy mình thì không có. */
export function clientIp(headers: Record<string, string | string[] | undefined>): string | undefined {
  const ip = headers['x-real-ip']
  return (Array.isArray(ip) ? ip[0] : ip) || undefined
}

/**
 * Số lần gọi mỗi phút từ một địa chỉ. Cả nhà chung một mạng là chung địa chỉ, nên để rộng tay:
 * bốn người chơi tải lại liên tục vẫn không tới.
 */
export const LIMITS = { create: 20, any: 90, myGames: 60 }

type Controller = { exposedMethods: string[]; invokeMethod: (...args: never[]) => Promise<unknown> }

/**
 * Cửa vào phòng của Colyseus: chỉ để lại ba cách trang dùng, và chặn gọi dồn dập. `join`, `joinOrCreate` cho người lạ
 * vào phòng chờ bất kỳ mà không cần mã; gọi `joinById` liên tục thì dò được mã phòng (CN-21/AC-14).
 */
export function guardMatchmaking(controller: Controller, limits = { create: new RateLimit(LIMITS.create), any: new RateLimit(LIMITS.any) }) {
  const invoke = controller.invokeMethod as (method: string, room: string, options: unknown, auth?: { ip?: string }) => Promise<unknown>
  controller.exposedMethods = ['create', 'joinById', 'reconnect']
  controller.invokeMethod = (async (method: string, room: string, options: unknown, auth?: { ip?: string }) => {
    const ip = auth?.ip
    if (ip && (!limits.any.take(ip) || (method === 'create' && !limits.create.take(ip)))) throw new ServerError(JOIN_ERROR_CODES['too-many'], 'too-many')
    return invoke.call(controller, method, room, options, auth)
  }) as Controller['invokeMethod']
}
