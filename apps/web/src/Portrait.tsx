import type { ReactNode } from 'react'
import type { CharacterId } from '@benden/rules'
import { Badge, characterStyle } from './characters'
import type { Mood } from './moods'

// Ảnh xuất từ art/source/nhan-vat bằng xuat.mjs; khoá là đường dẫn nguồn.
const FACES = import.meta.glob<string>('./assets/nhan-vat/mat/*.webp', { query: '?url', import: 'default', eager: true })
const BIG = import.meta.glob<string>('./assets/nhan-vat/*.webp', { query: '?url', import: 'default', eager: true })

/** Ảnh chân dung vuông của một nét mặt. */
export const portraitUrl = (character: CharacterId, mood: Mood) => FACES[`./assets/nhan-vat/mat/${character}-${mood}.webp`]!

type Pose = 'nghi' | 'vui' | 'lo'
type Layer = 'l1' | 'l2' | 'l3' | 'l4' | 'l3nham'

/** Hình lớn có ba dáng cho bảy nét. */
const POSE: Record<Mood, Pose> = { idle: 'nghi', turn: 'nghi', buy: 'vui', collect: 'vui', pay: 'lo', trouble: 'lo', win: 'vui' }

export function artUrl(character: CharacterId, part: Pose | Layer) {
  return BIG[`./assets/nhan-vat/${character}-${part}.webp`]!
}

const srcSet = (id: CharacterId, part: Pose | Layer) => `${BIG[`./assets/nhan-vat/${id}-${part}-nho.webp`]} 720w, ${artUrl(id, part)} 950w`
/** Bề rộng hình trên màn hình, gần đúng; index.html khai cùng giá trị cho ảnh tải sớm. */
const SIZES = '(orientation: portrait) 60vw, 30vw'

/** Hình lớn nửa người, theo nét mặt. */
export function Figure({ character, mood = 'idle', className }: { character: string; mood?: Mood; className?: string }) {
  const { id, nick } = characterStyle(character)
  return <img className={className ? `figure ${className}` : 'figure'} src={artUrl(id, POSE[mood])} srcSet={srcSet(id, POSE[mood])} sizes={SIZES} alt={nick} data-character={id} draggable={false} />
}

/** Hình lớn tách lớp cho màn chọn nhân vật: thở, chớp mắt, nghiêng theo tay (`--x`, `--y` từ -0,5 tới 0,5 ở phần tử bọc). */
export function LivingFigure({ character }: { character: string }): ReactNode {
  const { id, nick } = characterStyle(character)
  return (
    <span className="living" role="img" aria-label={nick}>
      {(['l1', 'l2', 'l3', 'l3nham', 'l4'] as const).map((l) => (
        <img key={l} className={l} src={artUrl(id, l)} srcSet={srcSet(id, l)} sizes={SIZES} alt="" draggable={false} />
      ))}
    </span>
  )
}

/** Chân dung vuông, bảy nét mặt (CN-14), huy hiệu ở góc. */
export function Portrait({ character, mood = 'idle', size, hop = false }: { character: string; mood?: Mood; size: number; hop?: boolean }) {
  const { id, face } = characterStyle(character)
  return (
    <span className={hop ? 'portrait hop' : 'portrait'} style={{ width: size, height: size, background: face }} data-testid="portrait" data-character={id} data-mood={mood}>
      <img src={portraitUrl(id, mood)} width={size} height={size} alt="" draggable={false} />
      <Badge character={id} size={Math.round(size / 4)} />
    </span>
  )
}
