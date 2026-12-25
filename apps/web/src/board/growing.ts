import { useEffect, useRef, useState } from 'react'
import { MAX_HOUSES_PER_LOT } from '@benden/rules'
import { houseShift, type PlacedBuilding } from './placement'

/* Nhà mọc lên, thu lại, dịch sang nhường chỗ. Chỉ có số, không vẽ gì: mỗi bộ hình tự vẽ theo mô hình của mình. */

/** Nhà cũ thu lại, rồi nhà mới bật lên. */
const SHRINK_MS = 160
export const GROW_MS = 420

export type Mode = 'still' | 'in' | 'out'
export type Shown = { item: PlacedBuilding; mode: Mode; start: number }

/** Cỡ lúc `now`: [ngang, cao]. Nhà mới bật quá một chút rồi lún về đúng cỡ. */
export function growth(mode: Mode, start: number, now: number): [number, number] {
  if (mode === 'still') return [1, 1]
  const t = Math.min(1, Math.max(0, (now - start) / (mode === 'in' ? GROW_MS : SHRINK_MS)))
  if (mode === 'out') return [1 - t * 0.3, 1 - t]
  const back = 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
  return [0.7 + 0.3 * Math.min(1, t * 2), back]
}

/**
 * Nhà đang hiện, gồm cả nhà đang thu lại. Chỉ có hiệu ứng khi ván đang chạy từ trước (`live`):
 * vào lại ván thì nhà có sẵn hiện ngay.
 */
export function useShown(placed: PlacedBuilding[], live: boolean, reduced: boolean): Shown[] {
  const [shown, setShown] = useState<Shown[]>(() => placed.map((item) => ({ item, mode: 'still', start: 0 })))
  const last = useRef({ placed, live })
  useEffect(() => {
    const before = last.current
    last.current = { placed, live }
    if (before.placed === placed) return
    if (!live || !before.live || reduced) {
      setShown(placed.map((item) => ({ item, mode: 'still', start: 0 })))
      return
    }
    const now = performance.now()
    const keep = new Set(placed.map((b) => b.key))
    const had = new Set(before.placed.map((b) => b.key))
    const gone = before.placed.filter((b) => !keep.has(b.key))
    const changing = new Set(gone.map((b) => b.tile))
    setShown((current) => [
      ...placed.map((item): Shown => {
        // Dãy nhà thêm hay bớt nhà thì vẫn là dãy đó: nhận số nhà mới, `Row` tự diễn.
        if (had.has(item.key)) return { ...(current.find((s) => s.item.key === item.key && s.mode !== 'out') ?? { mode: 'still', start: 0 }), item }
        return { item, mode: 'in', start: now + (changing.has(item.tile) ? SHRINK_MS : 0) }
      }),
      ...gone.map((item): Shown => ({ item, mode: 'out', start: now })),
    ])
  }, [placed, live, reduced])
  return shown
}

export type Slot = { size: number; x: number }
const target = (count: number, now: Slot[]): Slot[] =>
  now.map((slot, i) => (i < count ? { size: 1, x: houseShift(i, count) } : { size: 0, x: slot.x }))
const EMPTY: Slot[] = Array.from({ length: MAX_HOUSES_PER_LOT }, () => ({ size: 0, x: 0 }))

export type RowState = { slots: Slot[]; from: Slot[]; to: Slot[]; start: number; done: boolean; count: number; seen: Shown }

/** Nhận danh sách dãy nhà mới: dãy nào đổi thì ghi chỗ bắt đầu và chỗ phải tới. */
export function syncRows(known: Map<number, RowState>, rows: readonly Shown[], reduced: boolean) {
  const now = performance.now()
  for (const row of rows) {
    const { item, mode } = row
    const old = known.get(item.tile)
    const count = mode === 'out' ? 0 : item.level
    if (old && old.count === count && old.seen.mode === mode && old.seen.start === row.start) continue
    // Vào lại ván hay bật giảm chuyển động: hiện ngay.
    const snap = reduced || (!old && mode !== 'in')
    const from = old?.slots ?? EMPTY.map((_, i) => ({ size: 0, x: houseShift(i, count) }))
    const to = target(count, from)
    known.set(item.tile, { slots: from, from: snap ? to : from, to, start: snap ? -Infinity : Math.max(row.start, now), done: false, count, seen: row })
  }
  for (const [tile, state] of known) {
    if (rows.some((r) => r.item.tile === tile)) continue
    if (state.count === 0 && state.done) known.delete(tile)
    else if (state.count > 0) Object.assign(state, { count: 0, from: state.slots, to: target(0, state.slots), start: -Infinity, done: false })
  }
}

/** Tính lại cỡ và chỗ của từng nhà trong dãy ở lúc này. Trả về dãy còn đang chuyển động không. */
export function stepRow(r: RowState): boolean {
  const past = performance.now() - r.start
  const grow = Math.min(1, Math.max(0, past / GROW_MS))
  const slide = 1 - (1 - grow) ** 3
  r.slots = r.from.map((a, i) => {
    const b = r.to[i]!
    const rate = b.size > a.size ? 1 + 2.4 * (grow - 1) ** 3 + 1.4 * (grow - 1) ** 2 : Math.min(1, Math.max(0, past / SHRINK_MS))
    return { size: a.size + (b.size - a.size) * rate, x: a.size === 0 ? b.x : a.x + (b.x - a.x) * slide }
  })
  r.done = grow >= 1
  return !r.done
}
