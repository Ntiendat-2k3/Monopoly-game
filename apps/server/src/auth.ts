import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'

/** Không xác minh được người vào phòng (CN-11, mã `auth-failed`). */
export class AuthError extends Error {
  constructor() {
    super('auth-failed')
  }
}

export type Identity = { uid: string }

export type Verifier = {
  /** Không có `SUPABASE_URL`: chế độ thử, tài khoản là `dev:<name>` (BR-CN11-06). */
  dev: boolean
  verify(token: string | undefined, name?: string): Promise<Identity>
}

/**
 * Xác minh token Supabase bằng JWKS của dự án (chữ ký, `iss`, `aud`, hạn) (BR-CN11-01).
 * Test truyền `jwks` là khoá ký thử.
 */
export function createVerifier(env: { SUPABASE_URL?: string }, jwks?: JWTVerifyGetKey): Verifier {
  const url = env.SUPABASE_URL?.replace(/\/+$/, '')
  if (!url) {
    return {
      dev: true,
      async verify(_token, name) {
        const n = typeof name === 'string' ? name.trim().slice(0, 24) : ''
        if (!n) throw new AuthError()
        return { uid: `dev:${n}` }
      },
    }
  }
  const issuer = `${url}/auth/v1`
  const keys = jwks ?? createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`))
  return {
    dev: false,
    async verify(token) {
      if (!token) throw new AuthError()
      try {
        const { payload } = await jwtVerify(token, keys, { issuer, audience: 'authenticated' })
        if (!payload.sub) throw new AuthError()
        return { uid: payload.sub }
      } catch {
        throw new AuthError()
      }
    },
  }
}
