/**
 * Lời thoại của game: chữ trên màn hình và câu thu tiếng (YC-53, YC-92). Không import gì, vì script thu giọng chạy thẳng tệp này bằng Node.
 * Câu có chỗ điền thì kèm câu đọc riêng, không có tên và số: `[chữ, câu đọc]`. Câu còn lại đọc đúng như chữ.
 * `{ai}` là người kia, `{tien}` là số CR (hay điểm tung), `{o}` là tên ô, `{lan}` là hệ số thuê.
 * Sửa câu nào thì chạy lại `pnpm thu-giong` để thu lại câu đó.
 */
export type Line = string | readonly [show: string, say: string]

export const LINES = {
  order: ['Tung đi, ai to hơn người đó đi trước.', 'Đi trước hay đi sau thì cũng cháy túi thôi.'],
  roll: ['Tới mình rồi, xúc xắc ơi thương chị!', ['Tung nhẹ thôi, đừng vào nhà {ai}.', 'Tung nhẹ thôi, đừng vào nhà người ta.'], 'Lượt này mà vào Phạt Nguội là mình khóc.'],
  toss: [['Tung nhẹ thôi, đừng vào nhà {ai}!', 'Nhẹ tay thôi, nhẹ tay thôi!']],
  open: [['{tien} điểm! Tới {o} luôn.', 'Mở rồi! Đi luôn!']],
  end: ['Xong phần mình, ai xui thì tới lượt.', 'Thôi nghỉ, tiêu nữa là cháy túi thật.'],
  wait: [
    ['{ai} cứ từ từ, tiền nhà mình không chạy đi đâu.', 'Cứ từ từ, tiền nhà mình không chạy đi đâu.'],
    ['Mời {ai}, nhà mình mở cửa 24/7.', 'Mời ghé chơi, nhà mình mở cửa cả ngày lẫn đêm.'],
    ['Ngồi im chờ {ai} mang tiền tới.', 'Ngồi im chờ người ta mang tiền tới.'],
  ],
  gotLot: [['{o} là của mình rồi, ai vào thì thu!', 'Chỗ này là của mình rồi, ai vào thì thu!'], ['Có {o}, từ nay gọi mình là chủ nhà.', 'Từ nay gọi mình là chủ nhà.']],
  took: [['{o} đổi chủ rồi nha, {ai} đừng buồn.', 'Nhà này đổi chủ rồi nha, đừng buồn.'], ['Mất {tien} CR mà có {o}, vẫn lời.', 'Mất tiền mà có nhà, vẫn lời.']],
  taken: [['{ai} giật mất {o} rồi, được {tien} CR mà vẫn đau.', 'Giật mất nhà mình rồi, được tiền mà vẫn đau.'], ['Có {tien} CR đây, mà {o} của mình đâu?', 'Tiền thì có đây, mà nhà của mình đâu?']],
  hotel: [['{o} lên khách sạn rồi, hết ai giật được!', 'Lên khách sạn rồi, hết ai giật được!']],
  late: [['Thuê nhân {lan} rồi, đi đứng cẩn thận nha.', 'Tiền thuê tăng rồi, đi đứng cẩn thận nha.'], ['Từ vòng này thuê nhân {lan}, ví ơi ráng lên.', 'Từ vòng này thuê tăng, ví ơi ráng lên.']],
  festival: [['Hội chợ ở {o}, ai ghé thì trả gấp đôi!', 'Mở hội chợ đây, ai ghé thì trả gấp đôi!']],
  rentIn: [['Cảm ơn {ai}, {tien} CR này mình tiêu hộ.', 'Cảm ơn nha, tiền này mình tiêu hộ.'], ['{ai} ghé chơi mà còn mang quà {tien} CR.', 'Ghé chơi mà còn mang quà nữa.']],
  rentInBig: [['{tien} CR! {ai} ơi, mình thương {ai} nhất!', 'Trời ơi nhiều tiền quá! Mình thương bạn nhất!'], ['{ai} vừa nuôi mình cả tháng: {tien} CR!', 'Vừa có người nuôi mình cả tháng!']],
  rentOut: [['{tien} CR, coi như mời {ai} ăn sáng.', 'Thôi, coi như mời ăn sáng.'], ['Có {tien} CR thôi mà, đau có chút xíu.', 'Có nhiêu đó thôi mà, đau có chút xíu.']],
  rentOutBig: [
    ['{tien} CR một đêm? {ai} xây khách sạn mấy sao vậy?', 'Một đêm mà nhiêu đó tiền? Khách sạn mấy sao vậy?'],
    ['{tien} CR! {ai} ơi, tình bạn mình tới đây thôi.', 'Bạn ơi, tình bạn mình tới đây thôi.'],
    ['Mất {tien} CR cho {ai}. Mình cần ngồi xuống một chút.', 'Mất nhiều tiền quá. Mình cần ngồi xuống một chút.'],
  ],
  spare: [
    ['{ai} ra đôi hả? Thôi cho ngủ nhờ một đêm, miễn phí.', 'Ra đôi hả? Thôi cho ngủ nhờ một đêm, miễn phí.'],
    ['Ơ kìa {ai}, ngắm nhà xong rồi đi luôn hả?', 'Ơ kìa, ngắm nhà xong rồi đi luôn hả?'],
    ['Hên đó {ai}, máy quẹt thẻ nhà mình đang hư.', 'Hên đó, máy quẹt thẻ nhà mình đang hư.'],
    ['Đi lẹ đi {ai}, đứng thêm chút là mình tính tiền ghế.', 'Đi lẹ đi, đứng thêm chút là mình tính tiền ghế.'],
    ['{ai} thoát lần này thôi, {o} nhớ mặt rồi đó.', 'Thoát lần này thôi, nhà này nhớ mặt rồi đó.'],
  ],
  salary: ['Lương về, giàu được đúng một lượt.', ['Có {tien} CR, trả nợ xong còn cái nịt.', 'Có lương rồi, trả nợ xong còn cái nịt.']],
  cardGood: [['Rút lá được {tien} CR, đúng là người tốt số!', 'Rút lá được tiền, đúng là người tốt số!']],
  cardBad: [['Rút lá mất {tien} CR, biết vậy khỏi rút.', 'Rút lá mất tiền, biết vậy khỏi rút.']],
  fee: [['{o} lấy mất {tien} CR, đúng là của đi thay người.', 'Mất tiền rồi, đúng là của đi thay người.']],
  build: ['Xây xong rồi, mời cả nhà ghé thăm.', ['Nhà mới ở {o}, chỉ chờ khách quý.', 'Nhà mới đây, chỉ chờ khách quý.']],
  refuse: [
    ['Ơ, nói có một câu mà bay {tien} CR!', 'Ơ, nói có một câu mà bay cả mớ tiền!'],
    ['Mất {tien} CR nữa rồi, cãi mà cũng tính phí hả?', 'Mất tiền nữa rồi, cãi mà cũng tính phí hả?'],
    ['Lại {tien} CR! Cai ngục gì như trạm thu phí.', 'Lại mất tiền! Cai ngục gì như trạm thu phí.'],
    ['Miệng làm ví chịu, đi tong {tien} CR.', 'Miệng làm ví chịu, đi tong tiền rồi.'],
  ],
  refuseBroke: ['Hết sạch tiền rồi, phạt nữa cũng chỉ còn cái nịt.'],
  jail: ['Mất sóng rồi, coi như nghỉ mát.', 'Ở đây khỏi trả tiền nhà, cũng hay.'],
  tradeIn: [['{ai} rủ đổi kìa, đọc kỹ rồi hãy gật.', 'Có người rủ đổi kìa, đọc kỹ rồi hãy gật.']],
  tradeOut: [['Gửi rồi, mong {ai} đang vui.', 'Gửi rồi, mong người ta đang vui.']],
  debt: ['Bán gì bây giờ, trừ lòng tự trọng ra?', 'Bình tĩnh, còn nhà là còn bán được.'],
  out: ['Mình cháy túi rồi, ngồi xem mấy bạn cháy tiếp.'],
  win: ['Giàu nhất bàn! Bạn bè tính sau.'],
  lose: [['{ai} thắng. Ván sau mình đòi lại hết.', 'Thua rồi. Ván sau mình đòi lại hết.']],
  paused: ['Tạm nghỉ, đừng ai lén đếm tiền của mình.'],
} as const satisfies Record<string, readonly Line[]>

export type Kind = keyof typeof LINES

/** Câu cửa miệng của từng nhân vật. */
export const QUOTES = {
  kinh: 'Kính coong! Thu tiền nhà đây.',
  muc: 'Khô máu luôn chứ sợ gì.',
  song: 'Alo? Tiền thuê hả? Sóng yếu quá!',
  lua: 'Tin chị đi, kèo này em lời.',
} as const

/** Câu trêu cả bàn (YC-109); nhân vật nào cũng nói được. Thêm bớt thì sửa cả `SAY_LINES` và `says.ts`. */
export const TAUNTS = [
  'Trả tiền đi bạn ơi!',
  'Nhà đẹp quá, bán hông?',
  'Đỏ dữ ta!',
  'Cháy túi chưa?',
  'Lẹ lên, mì nguội rồi.',
  'Khoan, để mình tính.',
  'Xui thôi, ai khóc đâu.',
  'Thương nhau, bớt chút đi.',
] as const

/** Cai ngục nói gì sau mỗi lần bị từ chối; hết câu thì quay lại câu thứ hai. */
export const COP = [
  'Mày đi theo tao vào tù, nhanh!',
  'Còn cãi hả? Đi!',
  'Tao đứng đây tới sáng cũng được.',
  'Cứ cãi đi, tao đang thiếu tiền cà phê.',
  'Lì hả? Tao còn lì hơn.',
] as const

export const shown = (line: Line) => (typeof line === 'string' ? line : line[0])
export const spoken = (line: Line) => (typeof line === 'string' ? line : line[1])

/** Mọi câu cần thu; `id` là tên câu mà lúc chơi dùng để tìm tệp tiếng. */
export function script(): { who: string; id: string; kind: Kind | 'quote' | 'taunt' | 'cop'; text: string }[] {
  const own = Object.entries(QUOTES).flatMap(([who, quote]) => [
    ...Object.entries(LINES).flatMap(([kind, list]) => (list as readonly Line[]).map((line, i) => ({ who, id: `${kind}-${i}`, kind: kind as Kind, text: spoken(line) }))),
    ...TAUNTS.map((text, i) => ({ who, id: `taunt-${i}`, kind: 'taunt' as const, text })),
    { who, id: 'quote', kind: 'quote' as const, text: quote },
  ])
  return [...own, ...COP.map((text, i) => ({ who: 'cai-nguc', id: `cop-${i}`, kind: 'cop' as const, text }))]
}
