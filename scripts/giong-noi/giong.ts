import type { Kind } from '../../apps/web/src/lines.ts'

/** Mẫu giọng của Google, xem https://aistudio.google.com/docs/speech-generation */
export const MODEL = process.env.GIONG_MODEL || 'gemini-3.8-flash-tts'

type Actor = { /** Giọng đang dùng, đứng đầu; các giọng sau là phương án để nghe thử */ voices: readonly [string, ...string[]]; style: string }

const VN = 'người Việt trẻ nói chuyện tự nhiên với bạn bè, đúng thanh điệu, không đọc như phát thanh viên'

export const ACTORS: Record<string, Actor> = {
  kinh: { voices: ['Leda', 'Zephyr'], style: `cô gái mọt sách lanh lợi, tính tiền rất nhanh, hơi đắc ý; ${VN}` },
  muc: { voices: ['Laomedeia', 'Autonoe'], style: `cô gái cá tính, liều lĩnh, nói nhanh và máu lửa; ${VN}` },
  song: { voices: ['Callirrhoe', 'Achernar'], style: `cô gái lơ đãng, uể oải, hay giả vờ không nghe thấy; ${VN}` },
  lua: { voices: ['Despina', 'Sulafat'], style: `cô bán khăn khéo miệng, ngọt ngào kiểu chào hàng, hơi lươn lẹo; ${VN}` },
  'cai-nguc': { voices: ['Algenib', 'Fenrir'], style: `ông cai ngục giọng khàn, quát nạt kiểu hài hước, không đáng sợ thật; ${VN}` },
}

/** Tâm trạng theo từng loại câu; không có thì nói bình thường. */
export const MOODS: Partial<Record<Kind | 'quote' | 'cop', string>> = {
  roll: 'hồi hộp', toss: 'năn nỉ xúc xắc', open: 'reo lên', wait: 'trêu chọc', gotLot: 'khoái chí', took: 'đắc thắng, giả vờ an ủi', taken: 'tiếc của, hờn dỗi',
  hotel: 'hãnh diện', late: 'lo lắng', festival: 'rao như ở hội chợ', rentIn: 'hí hửng', rentInBig: 'vỡ òa sung sướng', rentOut: 'cười gượng', rentOutBig: 'sốc, đau khổ kiểu kịch',
  salary: 'mừng rồi xụi lơ', cardGood: 'mừng rỡ', cardBad: 'hối hận', fee: 'thở dài', build: 'tự hào', refuse: 'bực bội, ấm ức', refuseBroke: 'buông xuôi, mếu máo', jail: 'tự an ủi',
  debt: 'cuống lên', out: 'buồn cười trong nước mắt', win: 'chiến thắng, cười lớn', lose: 'hậm hực', cop: 'quát, dọa nạt mà buồn cười', quote: 'câu cửa miệng, duyên dáng',
}
