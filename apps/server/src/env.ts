import { PROTOCOL_VERSION } from '@benden/protocol'

/** Bản thật không có chế độ thử, không chạy không lưu (CN-21, BR-CN21-01). */
export function checkProductionEnv(env: Record<string, string | undefined>): void {
  if (env.NODE_ENV !== 'production') return
  for (const name of ['SUPABASE_URL', 'DATABASE_URL']) {
    if (!env[name]) throw new Error(`Thiếu ${name} khi chạy thật`)
  }
}

/** Thân của `GET /health`: Railway chỉ chuyển lưu lượng sang bản mới khi đường này trả 200. */
export function healthBody(): { ok: true; protocolVersion: number } {
  return { ok: true, protocolVersion: PROTOCOL_VERSION }
}
