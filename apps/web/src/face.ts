import type { Mood } from './moods'

export type Face = { brows: string; eyes: string; mouth: string; open?: boolean; teeth?: boolean; sweat?: boolean; spark?: boolean }

const DOTS = 'M25 30.5v.1M39 30.5v.1'

/** Nét vẽ của từng trạng thái, khung 64 × 64, dùng chung cho bốn nhân vật. */
export const FACE: Readonly<Record<Mood, Face>> = {
  idle: { brows: 'M22 25.5h6M36 25.5h6', eyes: DOTS, open: true, mouth: 'M29 40h6' },
  turn: { brows: 'M22 24.5l6-1.5M42 24.5l-6-1.5', eyes: DOTS, open: true, mouth: 'M28 39q4 3 8 0' },
  buy: { brows: 'M22 24.5q3-3 6-1M42 24.5q-3-3-6-1', eyes: 'M22.5 31.5q2.5-3.5 5 0M39 29.8v1.6', mouth: 'M27 38.5h10q-1 5-5 5t-5-5Z', teeth: true },
  collect: { brows: 'M22 24q3-2.5 6-.5M42 24q-3-2.5-6-.5', eyes: 'M22.5 31.5q2.5-3.5 5 0M36.5 31.5q2.5-3.5 5 0', mouth: 'M26.5 38.5q5.5 6 11 0' },
  pay: { brows: 'M22 24.5l6 2M42 24.5l-6 2', eyes: 'M22.5 29l4.5 1.5-4.5 1.5M41.5 29l-4.5 1.5 4.5 1.5', mouth: 'M27.5 41l2.3-2 2.2 2 2.2-2 2.3 2' },
  trouble: { brows: 'M22 26.5l6-3M42 26.5l-6-3', eyes: DOTS, open: true, mouth: 'M28 42q4-4.5 8 0', sweat: true },
  win: { brows: 'M22 23q3-3 6-1M42 23q-3-3-6-1', eyes: 'M22.5 31.5q2.5-3.5 5 0M36.5 31.5q2.5-3.5 5 0', mouth: 'M26 37.5h12q-1 7-6 7t-6-7Z', teeth: true, spark: true },
}
