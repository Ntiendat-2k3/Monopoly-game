import { useEffect, useState } from 'react'
import townPack from '../assets/v2/pho.bin?url'
import { readModels, type Models } from './models'
import { gunzip } from './pack'
import { pack } from './shared'

const loadTown = pack(townPack)
let loading: Promise<Models> | null = null

/** Mô hình của phố, của nhà trên ô, cùng ảnh của chúng. Gọi nhiều lần chỉ tải và đọc một lần. */
export function loadModels(): Promise<Models> {
  loading ??= loadTown()
    .then(({ mau }) => gunzip(mau!))
    .then(readModels)
    .catch((err: unknown) => {
      loading = null
      throw err
    })
  return loading
}

/** Mô hình cho một phần của cảnh: null là đang tải, 'lỗi' thì dùng hình của v1. */
export function useModels(): Models | null | 'lỗi' {
  const [models, setModels] = useState<Models | null | 'lỗi'>(null)
  useEffect(() => {
    let alive = true
    loadModels().then(
      (m) => alive && setModels(m),
      () => alive && setModels('lỗi'),
    )
    return () => {
      alive = false
    }
  }, [])
  return models
}
