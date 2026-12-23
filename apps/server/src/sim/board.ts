import { BOARD, BUILD_COST, DISTRICTS, type DistrictId } from '@benden/rules'

/** Thử một mức giá: nhân giá mua, tiền thuê hay phí xây của một khu với hệ số. */
export type Tweak = { district: DistrictId; what: 'gia' | 'thue' | 'xay'; factor: number }

/** Đọc `thuong-tang.thue=1.2`; sai dạng thì ném lỗi nói rõ sai gì. */
export function parseTweak(text: string): Tweak {
  const m = /^([a-z-]+)\.(gia|thue|xay)=(\d+(?:\.\d+)?)$/.exec(text)
  if (!m) throw new Error(`"${text}": cần dạng <khu>.<gia|thue|xay>=<hệ số>, ví dụ thuong-tang.thue=1.2`)
  const district = DISTRICTS.find((d) => d === m[1])
  if (!district) throw new Error(`"${m[1]}": không có khu này. Các khu: ${DISTRICTS.join(', ')}`)
  const factor = Number(m[3])
  if (factor <= 0) throw new Error(`"${text}": hệ số phải lớn hơn 0`)
  return { district, what: m[2] as Tweak['what'], factor }
}

type Lot = { price: number; rent: number; houseRent: number[] }

/** Chạy `job` với bảng giá đã chỉnh rồi trả bảng giá về như cũ, kể cả khi `job` lỗi. Chỉ dùng trong mô phỏng. */
export function withTweaks<T>(tweaks: readonly Tweak[], job: () => T): T {
  const undo: (() => void)[] = []
  try {
    for (const { district, what, factor } of tweaks) {
      if (what === 'xay') {
        const old = BUILD_COST[district]
        undo.push(() => (BUILD_COST[district] = old))
        // Số chẵn chục, để nửa phí khi bán vẫn là số nguyên.
        BUILD_COST[district] = Math.max(10, Math.round((old * factor) / 10) * 10)
        continue
      }
      for (const tile of BOARD) {
        if (tile.kind !== 'lot' || tile.district !== district) continue
        const lot = tile as unknown as Lot
        const { price, rent, houseRent } = lot
        undo.push(() => Object.assign(lot, { price, rent, houseRent }))
        if (what === 'gia') lot.price = Math.max(10, Math.round((price * factor) / 10) * 10)
        else {
          lot.rent = Math.max(1, Math.round(rent * factor))
          lot.houseRent = houseRent.map((r) => Math.round(r * factor))
        }
      }
    }
    return job()
  } finally {
    for (const f of undo.reverse()) f()
  }
}
