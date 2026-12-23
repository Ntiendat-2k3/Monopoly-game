import { describe, expect, it } from 'vitest'
import { readMailLink, sendFailure } from './mailLink'

describe('CN-11/AC-20: link trong thư đăng nhập', () => {
  it('CN-11/AC-20: đọc được mã trong link, không cần biết mở ở trình duyệt nào', () => {
    expect(readMailLink('#token_hash=abc123&type=email')).toEqual({ tokenHash: 'abc123' })
  })
  it('CN-11/AC-20: link hết hạn thì báo hỏng; địa chỉ thường hay link Google thì bỏ qua', () => {
    expect(readMailLink('#error=access_denied&error_code=otp_expired')).toEqual({ failed: true })
    expect(readMailLink('')).toBeNull()
    expect(readMailLink('#access_token=x&type=magiclink')).toBeNull()
    expect(readMailLink('#token_hash=abc&type=recovery')).toBeNull()
  })
  it('CN-11/AC-20: không gửi được thư thì nói rõ vì sao', () => {
    expect(sendFailure('email_address_not_authorized')).toContain('Google')
    expect(sendFailure('over_email_send_rate_limit')).toContain('chờ một lát')
    expect(sendFailure(undefined)).toBe('Chưa gửi được link, thử lại')
  })
})
