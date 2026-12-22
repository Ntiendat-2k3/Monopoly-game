import { describe, expect, it } from 'vitest'
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type CryptoKey } from 'jose'
import { createVerifier } from './auth'

const URL_THU = 'https://thu.supabase.co'

async function keyPair() {
  const { publicKey, privateKey } = await generateKeyPair('ES256')
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'ES256' }
  return { privateKey, jwks: createLocalJWKSet({ keys: [jwk] }) }
}

function sign(key: CryptoKey, claims: { iss?: string; exp?: number } = {}) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: 'k1' })
    .setSubject('u-kinh')
    .setIssuer(claims.iss ?? `${URL_THU}/auth/v1`)
    .setAudience('authenticated')
    .setIssuedAt()
    .setExpirationTime(claims.exp ?? Math.floor(Date.now() / 1000) + 3600)
    .sign(key)
}

describe('CN-11 xác minh tài khoản', () => {
  it('CN-11/AC-01: token hợp lệ trả uid u-kinh; hết hạn, sai iss, sai chữ ký, không token thì auth-failed', async () => {
    const { privateKey, jwks } = await keyPair()
    const other = await keyPair()
    const verifier = createVerifier({ SUPABASE_URL: URL_THU }, jwks)

    expect(verifier.dev).toBe(false)
    expect(await verifier.verify(await sign(privateKey))).toEqual({ uid: 'u-kinh' })

    const bad = [
      await sign(privateKey, { exp: Math.floor(Date.now() / 1000) - 60 }),
      await sign(privateKey, { iss: 'https://khac.supabase.co/auth/v1' }),
      await sign(other.privateKey),
      undefined,
    ]
    for (const token of bad) await expect(verifier.verify(token, 'Kinh')).rejects.toThrow('auth-failed')

    // Chế độ thử: thiếu SUPABASE_URL thì tài khoản là dev:<tên>.
    const dev = createVerifier({})
    expect(dev.dev).toBe(true)
    expect(await dev.verify(undefined, 'Kinh')).toEqual({ uid: 'dev:Kinh' })
  })
})
