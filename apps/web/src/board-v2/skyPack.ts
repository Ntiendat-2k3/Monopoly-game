import { useEffect, useSyncExternalStore } from 'react'

/** Cảnh trên trời là một gói riêng (CN-41): chỉ ai chơi tới gần vòng 20 mới tải. */
type SkyPack = typeof import('../board-sky/pack')

let pack: SkyPack | null = null
let loading = false
const readers = new Set<() => void>()

/** Tải lỗi thì thôi: đảo vẫn nằm trên biển với đủ 48 ô, ván chơi tiếp được; lần sau cần tới thì tải lại. */
export function loadSky(): void {
  if (pack || loading) return
  loading = true
  import('../board-sky/pack')
    .then((loaded) => {
      pack = loaded
      readers.forEach((read) => read())
    })
    .catch((err: unknown) => console.warn('Không tải được cảnh đảo bay', err))
    .finally(() => (loading = false))
}

const subscribe = (read: () => void) => {
  readers.add(read)
  return () => void readers.delete(read)
}
export function useSkyPack(wanted: boolean): SkyPack | null {
  useEffect(() => {
    if (wanted) loadSky()
  }, [wanted])
  return useSyncExternalStore(subscribe, () => pack)
}
