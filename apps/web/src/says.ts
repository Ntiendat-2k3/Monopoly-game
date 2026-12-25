import { SAY_LINES } from '@benden/protocol'
import type { Mood } from './moods'

/** Câu trêu nhau có sẵn (YC-109), kèm nét mặt lúc nói. Thêm bớt thì sửa cả `SAY_LINES`. */
export const SAYS: readonly { text: string; mood: Mood }[] = [
  { text: 'Trả tiền đi bạn ơi!', mood: 'collect' },
  { text: 'Nhà đẹp quá, bán hông?', mood: 'buy' },
  { text: 'Đỏ dữ ta!', mood: 'win' },
  { text: 'Cháy túi chưa?', mood: 'win' },
  { text: 'Lẹ lên, mì nguội rồi.', mood: 'idle' },
  { text: 'Khoan, để mình tính.', mood: 'turn' },
  { text: 'Xui thôi, ai khóc đâu.', mood: 'pay' },
  { text: 'Thương nhau, bớt chút đi.', mood: 'trouble' },
]
if (SAYS.length !== SAY_LINES) throw new Error('Số câu ở SAYS lệch SAY_LINES')
/** Câu hiện trên đầu người nói chừng này. */
export const SAID_MS = 4000
