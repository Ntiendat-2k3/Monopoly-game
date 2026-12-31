import { useEffect, useSyncExternalStore } from 'react'

/** Cảnh làng ăn Tết là một gói riêng (CN-42): chỉ ai chơi tới gần vòng 20 mới tải. */
type TetPack = typeof import('../board-tet/pack')

let pack: TetPack | null = null
let loading = false
const readers = new Set<() => void>()

/** Tải lỗi thì thôi: bàn chữ U nằm trên nền trơn, ván chơi tiếp được; lần sau cần tới thì tải lại (CN-42/AC-22). */
export function loadTet(): void {
  if (pack || loading) return
  loading = true
  import('../board-tet/pack')
    .then((loaded) => {
      pack = loaded
      readers.forEach((read) => read())
    })
    .catch((err: unknown) => console.warn('Không tải được cảnh Tết', err))
    .finally(() => (loading = false))
}

const subscribe = (read: () => void) => {
  readers.add(read)
  return () => void readers.delete(read)
}
export function useTetPack(wanted: boolean): TetPack | null {
  useEffect(() => {
    if (wanted) loadTet()
  }, [wanted])
  return useSyncExternalStore(subscribe, () => pack)
}
