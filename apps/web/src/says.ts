import { SAY_LINES } from '@benden/protocol'
import { GIFT_LINES } from '@benden/rules'
import { TAUNTS } from './lines'
import type { Mood } from './moods'

/** Nét mặt lúc nói từng câu trong `TAUNTS`. */
const MOODS: readonly Mood[] = ['collect', 'buy', 'win', 'win', 'idle', 'turn', 'pay', 'trouble']
if (TAUNTS.length !== SAY_LINES || MOODS.length !== SAY_LINES) throw new Error('Số câu trêu lệch SAY_LINES')
/** Câu trêu nhau có sẵn (YC-109), kèm nét mặt lúc nói. */
export const SAYS: readonly { text: string; mood: Mood }[] = TAUNTS.map((text, i) => ({ text, mood: MOODS[i]! }))
/** Câu gửi kèm lì xì (CN-36). */
export const GIFT_SAYS = ['Cầm lấy uống trà đá.', 'Thương tình cho bạn đó.', 'Khỏi cảm ơn, nhớ mặt là được.', 'Mai mốt giàu nhớ trả lại nha.'] as const
if (GIFT_SAYS.length !== GIFT_LINES) throw new Error('Số câu lì xì lệch GIFT_LINES')
/** Câu hiện trên đầu người nói chừng này. */
export const SAID_MS = 4000
