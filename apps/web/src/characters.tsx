import { CHARACTERS, type CharacterId } from '@benden/rules'

export type BadgeShape = 'diamond' | 'square' | 'circle' | 'triangle'

type Style = {
  /** Màu trên bàn: quân, vạch chủ lô */
  color: string
  shape: BadgeShape
  /** Nền màn chọn nhân vật, đĩa tròn sau lưng, màu chữ trên nền đó */
  back: string
  disc: string
  ink: string
  /** Nền chân dung nhỏ */
  face: string
  nick: string
  about: string
  quote: string
}

/** Màu, huy hiệu (YC-28, YC-32), biệt danh và lời giới thiệu (YC-53) của từng nhân vật. */
const STYLES: Record<CharacterId, Style> = {
  kinh: { color: '#10D5E8', shape: 'diamond', back: '#0E7A9E', disc: '#2BA6C9', ink: '#fff', face: '#0E7A9E', nick: 'Kính Coong', about: 'Cận 8 độ, nhìn ra tiền từ xa', quote: 'Kính coong! Thu tiền nhà đây.' },
  muc: { color: '#FF3D8E', shape: 'square', back: '#B81F63', disc: '#E04A8C', ink: '#fff', face: '#C9246F', nick: 'Mực Một Nắng', about: 'Giao thư thì chậm, đòi nợ thì nhanh', quote: 'Khô máu luôn chứ sợ gì.' },
  song: { color: '#FFC02E', shape: 'circle', back: '#F5A81C', disc: '#FFC95C', ink: '#2B2350', face: '#E08A00', nick: 'Sóng Yếu', about: 'Đeo tai nghe để khỏi nghe đòi nợ', quote: 'Alo? Tiền thuê hả? Sóng yếu quá!' },
  lua: { color: '#C9C2FF', shape: 'triangle', back: '#5F57B5', disc: '#8C85DB', ink: '#fff', face: '#6F67C4', nick: 'Lụa Đảo', about: 'Bán khăn thật, lời hứa thì không chắc', quote: 'Tin chị đi, kèo này em lời.' },
}

export function characterStyle(id: string) {
  const known: CharacterId = id in STYLES ? (id as CharacterId) : 'kinh'
  return { id: known, ...STYLES[known] }
}

export function characterName(id: string) {
  return CHARACTERS.find((c) => c.id === id)?.name ?? '?'
}

/** Huy hiệu hình học của nhân vật, dùng cạnh tên người chơi. */
export function Badge({ character, size = 12 }: { character: string; size?: number }) {
  const { color, shape } = characterStyle(character)
  return (
    <svg className="badge" width={size} height={size} viewBox="0 0 12 12" fill={color} aria-hidden="true">
      {shape === 'diamond' && <path d="M6 0 12 6 6 12 0 6Z" />}
      {shape === 'square' && <path d="M1 1H11V11H1Z" />}
      {shape === 'circle' && <circle cx="6" cy="6" r="5.5" />}
      {shape === 'triangle' && <path d="M6 .5 12 11.5H0Z" />}
    </svg>
  )
}
