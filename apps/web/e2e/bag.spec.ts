import { expect } from '@playwright/test'
import { openGame, stage, test } from './helpers'

test('CN-25/AC-30: balo ghi số món đang giữ, mở ra thấy từng món làm được gì và người khác đang giữ gì', async ({ browser }) => {
  const { a, b } = await openGame(browser, { players: { Kinh: { cards: ['hen-xui-6'], scale: true }, Muc: { credits: 1000 } } })
  await expect(a.getByTestId('bag-count')).toHaveText('2')
  await a.getByTestId('tab-bag').click()
  await expect(a.getByTestId('bag-pass')).toContainText('Thẻ thông hành')
  await expect(a.getByTestId('bag-pass')).toContainText('Đang ở Đảo Mất Sóng thì dùng để ra')
  await expect(a.getByTestId('bag-scale')).toContainText('Lần trả thuê kế tiếp được miễn')
  // Chưa bị nhốt thì chưa có gì để dùng; không ai khác giữ gì thì không có mục đó.
  await expect(a.getByTestId('bag-use')).toHaveCount(0)
  await expect(a.getByTestId('bag-others')).toHaveCount(0)

  await expect(b.getByTestId('bag-count')).toHaveCount(0)
  await b.getByTestId('tab-bag').click()
  await expect(b.getByTestId('bag-empty')).toContainText('Balo đang trống')
  await expect(b.getByTestId('bag-others')).toContainText('Thẻ thông hành, Vảy Rồng')
})

test('CN-25/AC-31: đang ở Đảo Mất Sóng thì dùng Thẻ thông hành ngay trong balo; hết thẻ thì balo trống', async ({ browser }) => {
  const { a } = await openGame(browser, { players: { Kinh: { cards: ['hen-xui-6'], signalLost: true, position: 10 }, Muc: { credits: 1000 } } })
  await a.getByTestId('tab-bag').click()
  await a.getByTestId('bag-use').click()
  await expect(a.getByTestId('panel-bag')).toHaveCount(0)
  await expect(a.getByTestId('bag-count')).toHaveCount(0)
  await expect(a.getByTestId('use-card')).toHaveCount(0)
  await stage(a, { players: { Kinh: { scale: true } } })
  await expect(a.getByTestId('bag-count')).toHaveText('1')
})
