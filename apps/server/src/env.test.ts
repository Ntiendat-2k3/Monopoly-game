import { describe, expect, it } from 'vitest'
import { PROTOCOL_VERSION } from '@benden/protocol'
import { checkProductionEnv, healthBody } from './env'

describe('CN-21 chạy thật', () => {
  it('CN-21/AC-01: NODE_ENV=production thiếu SUPABASE_URL hay DATABASE_URL thì ném "Thiếu … khi chạy thật"', () => {
    expect(() => checkProductionEnv({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x' })).toThrow('Thiếu SUPABASE_URL khi chạy thật')
    expect(() => checkProductionEnv({ NODE_ENV: 'production', SUPABASE_URL: 'https://x.supabase.co' })).toThrow('Thiếu DATABASE_URL khi chạy thật')
    expect(() => checkProductionEnv({ NODE_ENV: 'production', SUPABASE_URL: 'https://x.supabase.co', DATABASE_URL: 'postgres://x' })).not.toThrow()
    expect(() => checkProductionEnv({})).not.toThrow()
    expect(() => checkProductionEnv({ NODE_ENV: 'development' })).not.toThrow()
  })

  it('CN-21/AC-02: GET /health trả { ok: true, protocolVersion } của giao thức hiện hành', () => {
    expect(healthBody()).toEqual({ ok: true, protocolVersion: PROTOCOL_VERSION })
  })
})
