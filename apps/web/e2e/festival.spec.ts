import { expect } from '@playwright/test'
import { openGame, test } from './helpers'

test('CN-26/AC-08: tới Hội Chợ Quẩy thì chọn ô, hai trang cùng thấy hội chợ mở ở đâu', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'festival', owners: { 1: 'Kinh' }, players: { Kinh: { position: 20 } } })
  await expect(a.getByTestId('festival-pick')).toContainText('Mở hội chợ ở đâu?')
  await expect(b.getByTestId('festival-wait')).toHaveText('Kinh đang chọn chỗ mở hội chợ')
  await a.getByTestId('festival-option-1').click()
  await a.getByTestId('pick-festival').click()
  for (const p of [a, b]) await expect(p.getByTestId('festival-now')).toHaveText('Hội chợ ở Xóm Mì Gói: thuê gấp đôi')
})
