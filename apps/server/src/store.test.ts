import { describe, it } from 'vitest'

describe('CN-10 kho PostgreSQL', () => {
  it.todo('CN-10/AC-02: lưu c1 ở 12 rồi c2 ở 13: một dòng games state_version 13, hai dòng commands')
  it.todo('CN-10/AC-03: lưu lại (g1, c1) trả kết quả cũ, không ghi đè, state_version vẫn 12')
  it.todo('CN-10/AC-04: loadUnfinished chỉ trả ván đang chơi, bỏ ván ended và bản lưu cũ')
})
