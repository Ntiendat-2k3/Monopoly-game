import type { ReactNode } from 'react'
import type { CharacterId } from '@benden/rules'
import { Badge, characterStyle } from './characters'
import { FACE, type Face } from './face'
import type { Mood } from './moods'

const SKIN: Record<CharacterId, string> = { kinh: '#C99A86', muc: '#8E6457', song: '#B9805F', lua: '#D9B3A4' }
const HAIR: Record<CharacterId, string> = { kinh: '#27365E', muc: '#1B1430', song: '#5A3327', lua: '#8D93B8' }

/** Tóc và áo phía sau gương mặt: mỗi người một bóng dáng riêng. */
function Back({ id, glow }: { id: CharacterId; glow: string }): ReactNode {
  const hair = HAIR[id]
  switch (id) {
    case 'kinh': // tóc bob cụt, cổ áo dựng
      return (
        <>
          <path d="M14 40V24Q14 7 32 7T50 24V40Q42 44 32 44T14 40Z" fill={hair} />
          <path d="M8 64 12 51 26 46 32 52 38 46 52 51 56 64Z" fill="#1D2747" />
          <path d="M26 46 32 52 38 46" stroke={glow} strokeWidth="1.6" fill="none" />
        </>
      )
    case 'muc': // áo trùm có mũ nhọn
      return (
        <>
          <path d="M32 2Q56 12 54 42L60 64H4L10 42Q8 12 32 2Z" fill="#2B1E45" />
          <path d="M32 8Q49 15 48 40Q42 48 32 48T16 40Q15 15 32 8Z" fill="#130D22" />
          <path d="M32 8Q49 15 48 40M32 8Q15 15 16 40" stroke={glow} strokeWidth="1.4" fill="none" />
        </>
      )
    case 'song': // tóc xoăn lượn sóng rộng
      return (
        <>
          <path d="M12 46Q4 42 9 35 3 28 10 23 9 13 19 12 24 3 33 6 44 3 47 12 56 14 54 24 61 29 55 36 60 43 51 47Z" fill={hair} />
          <path d="M9 64Q10 50 24 48H40Q54 50 55 64Z" fill="#17384A" />
          <path d="M14 58q4-4 8 0t8 0 8 0 8 0 6 0" stroke={glow} strokeWidth="1.5" fill="none" />
        </>
      )
    case 'lua': // tóc dài thẳng, khăn choàng
      return (
        <>
          <path d="M13 62Q9 30 17 17 24 6 32 6T47 17Q55 30 51 62Z" fill={hair} />
          <path d="M12 64Q14 51 25 48H39Q50 51 52 64Z" fill="#3A3F63" />
          <path d="M20 50Q32 59 45 49L47 54Q33 64 19 55Z" fill={glow} opacity=".85" />
          <path d="M42 53 50 64H43L38 56Z" fill={glow} opacity=".6" />
        </>
      )
  }
}

/** Tóc mái và phụ kiện sáng phía trước gương mặt. */
function Front({ id, glow }: { id: CharacterId; glow: string }): ReactNode {
  const hair = HAIR[id]
  switch (id) {
    case 'kinh': // kính phát sáng
      return (
        <>
          <path d="M18 27Q18 13 32 13T46 27Q39 20 33 21 24 20 18 27Z" fill={hair} />
          <g stroke={glow} strokeWidth="1.5" fill={glow} fillOpacity=".14">
            <rect x="19.5" y="26" width="11" height="8.5" rx="2.5" />
            <rect x="33.5" y="26" width="11" height="8.5" rx="2.5" />
            <path d="M30.5 29H33.5" />
          </g>
        </>
      )
    case 'muc': // vệt mực sáng dưới mắt, tóc mái xéo
      return (
        <>
          <path d="M18 28Q18 14 32 14T46 26L38 19 35 24 28 18 25 25Z" fill={hair} />
          <path d="M22.5 35.5 24 41 25.5 35.5Z" fill={glow} />
          <path d="M20 37.5 20.8 40.5 21.6 37.5Z" fill={glow} />
        </>
      )
    case 'song': // tai nghe
      return (
        <>
          <path d="M18 28Q16 14 32 14T46 28Q43 21 38 23 34 17 29 23 23 19 18 28Z" fill={hair} />
          <path d="M15 31V26Q15 8 32 8T49 26V31" stroke={glow} strokeWidth="2.2" fill="none" />
          <rect x="12.5" y="27" width="5.5" height="10" rx="2.5" fill={glow} />
          <rect x="46" y="27" width="5.5" height="10" rx="2.5" fill={glow} />
        </>
      )
    case 'lua': // trâm cài tam giác
      return (
        <>
          <path d="M18 33Q17 14 32 13 47 14 46 33 44 21 32 15 20 21 18 33Z" fill={hair} />
          <path d="M44 9 50 20H38Z" fill={glow} />
        </>
      )
  }
}

function Features({ face }: { face: Face }) {
  return (
    <g stroke="#160F1E" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={face.brows} />
      <path d={face.eyes} strokeWidth={face.open ? 3 : 1.8} />
      <path d={face.mouth} fill={face.teeth ? '#F4F1EC' : 'none'} />
      {face.sweat && <path d="M46 20Q49.5 25 46 26.5 42.5 25 46 20Z" fill="#8FDBFF" stroke="none" />}
      {face.spark && <path d="M11 12l1.6 4 4 1.6-4 1.6L11 23.2l-1.6-4-4-1.6 4-1.6ZM53 8l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#FFE27A" stroke="none" />}
    </g>
  )
}

/** Chân dung tĩnh vẽ vector (CN-14, Q-13), huy hiệu ở góc. Không dùng `id` SVG: nhiều chân dung cùng trang. */
export function Portrait({ character, mood = 'idle', size, hop = false }: { character: string; mood?: Mood; size: number; hop?: boolean }) {
  const { id, color } = characterStyle(character)
  return (
    <span className={hop ? 'portrait hop' : 'portrait'} style={{ width: size, height: size }} data-testid="portrait" data-character={id} data-mood={mood}>
      <svg viewBox={size < 50 ? '7 4 50 50' : '0 0 64 64'} width={size} height={size} aria-hidden="true">
        <rect width="64" height="64" fill="#0B0E1E" />
        <circle cx="32" cy="30" r="27" fill={color} opacity=".13" />
        <Back id={id} glow={color} />
        <path d="M27 40H37V50Q32 54 27 50Z" fill={SKIN[id]} />
        <path d="M18 27Q18 15 32 15T46 27Q46 39 39 44 32 48 25 44 18 39 18 27Z" fill={SKIN[id]} />
        <path d="M46 27Q46 39 39 44 36 46 33 46.5 42 40 42 24Z" fill={color} opacity=".3" />
        <Features face={FACE[mood]} />
        <Front id={id} glow={color} />
      </svg>
      <Badge character={id} size={Math.round(size / 3.4)} />
    </span>
  )
}
