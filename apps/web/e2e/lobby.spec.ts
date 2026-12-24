import { expect } from '@playwright/test'
import { openTwoPlayers, test } from './helpers'

test('CN-20/AC-03: chọn nhân vật, khách sẵn sàng rồi chủ phòng bấm Vào game thì ván bắt đầu', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  for (const p of [a, b]) {
    await expect(p.getByTestId('phase')).toHaveText('Phòng chờ')
    await expect(p.getByTestId('empty-seat')).toHaveText(['Ghế trống', 'Ghế trống'])
  }

  await b.getByTestId('pick-song').click()
  for (const p of [a, b]) await expect(p.getByTestId('player').filter({ hasText: 'Muc' })).toContainText('Sóng')

  for (const p of [a, b]) {
    await expect(p.getByTestId('player').filter({ hasText: 'Kinh' })).toContainText('chủ phòng')
    await expect(p.getByTestId('lobby-hint')).toHaveText('Chờ mọi người sẵn sàng (0/1)')
  }
  await expect(a.getByTestId('ready')).toHaveCount(0)
  await expect(b.getByTestId('start-game')).toHaveCount(0)
  await expect(a.getByTestId('start-game')).toHaveText('Vào game')
  await expect(a.getByTestId('start-game')).toBeDisabled()

  await b.getByTestId('ready').click()
  await expect(a.getByTestId('start-game')).toBeEnabled()
  await expect(b.getByTestId('lobby-hint')).toHaveText('Chờ Kinh vào game')
  for (const p of [a, b]) await expect(p.getByTestId('phase')).toHaveText('Phòng chờ')

  await a.getByTestId('start-game').click()
  for (const p of [a, b]) await expect(p.getByTestId('phase')).toHaveText('Đang chọn người đi trước')
})
