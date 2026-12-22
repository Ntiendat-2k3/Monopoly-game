import { CHARACTERS, type CharacterId } from '@benden/rules'

export type BadgeShape = 'diamond' | 'square' | 'circle' | 'triangle'

/** Màu và hình huy hiệu của từng nhân vật (YC-28, YC-32); tranh ở `Portrait.tsx`. */
const STYLES: Record<CharacterId, { color: string; shape: BadgeShape }> = {
  kinh: { color: '#10F5FF', shape: 'diamond' },
  muc: { color: '#FF177F', shape: 'square' },
  song: { color: '#FFCA34', shape: 'circle' },
  lua: { color: '#E3EFF9', shape: 'triangle' },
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
