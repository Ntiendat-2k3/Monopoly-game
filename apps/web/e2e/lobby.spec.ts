import { expect, test } from '@playwright/test'
import { openTwoPlayers } from './helpers'

test('CN-20/AC-03: chọn nhân vật, cả hai sẵn sàng thì ván bắt đầu', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  for (const p of [a, b]) {
    await expect(p.getByTestId('phase')).toHaveText('Phòng chờ')
    await expect(p.getByTestId('empty-seat')).toHaveText(['Ghế trống', 'Ghế trống'])
  }

  await b.getByTestId('pick-song').click()
  for (const p of [a, b]) await expect(p.getByTestId('player').filter({ hasText: 'Muc' })).toContainText('Sóng')

  await a.getByTestId('ready').click()
  for (const p of [a, b]) {
    await expect(p.getByTestId('player').filter({ hasText: 'Kinh' })).toContainText('Sẵn sàng')
    await expect(p.getByTestId('lobby-hint')).toHaveText('Ván bắt đầu khi mọi người sẵn sàng (1/2)')
    await expect(p.getByTestId('phase')).toHaveText('Phòng chờ')
  }

  await b.getByTestId('ready').click()
  for (const p of [a, b]) await expect(p.getByTestId('phase')).toHaveText('Đang chọn người đi trước')
})
