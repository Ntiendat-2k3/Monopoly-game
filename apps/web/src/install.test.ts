import { describe, expect, it } from 'vitest'
import manifest from '../public/manifest.webmanifest?raw'
import { installWay, isApple } from './install'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 Chrome/142.0.0.0 Mobile Safari/537.36'

describe('CN-25: cài game vào máy', () => {
  it('CN-25/AC-28: tệp khai báo cho mở như ứng dụng, không còn thanh địa chỉ', () => {
    expect(JSON.parse(manifest)).toMatchObject({ id: '/', start_url: '/', scope: '/', display: 'standalone' })
  })
  it('CN-25/AC-29: trình duyệt mời cài thì có nút, iPhone thì chỉ cách thêm, đã cài hay không cài được thì không hiện', () => {
    expect(installWay({ installed: false, asked: true, apple: false })).toBe('ask')
    expect(installWay({ installed: false, asked: false, apple: true })).toBe('guide')
    expect(installWay({ installed: false, asked: false, apple: false })).toBeNull()
    expect(installWay({ installed: true, asked: true, apple: true })).toBeNull()
  })
  it('CN-25/AC-29: nhận ra iPhone, iPad; máy Mac và Android thì không', () => {
    expect(isApple({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true)
    expect(isApple({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true)
    expect(isApple({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false)
    expect(isApple({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false)
  })
})
