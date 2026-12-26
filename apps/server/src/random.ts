import { randomInt } from 'node:crypto'

const STEPS = 2 ** 47

/** Như `Math.random` (từ 0 tới dưới 1) nhưng lấy từ bộ sinh mật mã: thấy bao nhiêu lần tung cũng không đoán được lần sau. */
export const secureRandom = (): number => randomInt(STEPS) / STEPS
