import { DRIFTS, tetDay, type Isle, type TetKey } from '@benden/rules'

// Chữ của map Tết (CN-42). Vali dạt bờ ở map khác thì trên map này là cành lộc, phần thưởng cùng một bảng.

/** Món trong cành lộc, theo đúng thứ tự `DRIFTS`. */
const BUDS: readonly { name: string; text: string }[] = [
  { name: 'Túi hạt dưa', text: 'Cắn hết mới thấy còn ít tiền lẻ.' },
  { name: 'Cặp bánh chưng', text: 'Ăn một cái, bán một cái.' },
  { name: 'Bao lì xì ai đánh rơi', text: 'Không ghi tên, coi như của mình.' },
  { name: 'Mâm ngũ quả', text: 'Cầu vừa đủ xài, được đúng như vậy.' },
  { name: 'Cành mai nhà đại gia', text: 'Hoa thì ít, tiền treo thì nhiều.' },
  { name: 'Hũ vàng của bà Hai', text: 'Bà Hai mừng tuổi cả làng.' },
  { name: 'Thẻ thông hành', text: 'Treo sẵn trên cành. Bị bắt thì giơ ra.' },
  { name: 'Thùng gạch khai xuân', text: 'Gạch của ai không biết, nhà thì của mình.' },
  { name: 'Ổ kiến lửa', text: 'Thò tay vào mới biết ai ở trong.' },
  { name: 'Vảy rồng', text: 'Lần trả thuê kế tiếp được miễn.' },
]
export const driftItem = (isle: Isle, item: number): { name: string; text: string } | undefined => (isle === 'tet' ? BUDS[item] : DRIFTS[item])

export const driftTitle = (isle: Isle, tile: string): string => (isle === 'tet' ? `Cành lộc nảy ở ${tile}` : `Sóng đánh vali lên ${tile}`)
export const driftGot = (isle: Isle, name: string, what: string): string => (isle === 'tet' ? `${name} hái lộc được ${what}` : `${name} nhặt được ${what}`)
/** Trúng món xui. */
export const driftBad = (isle: Isle, name: string, what: string): string => (isle === 'tet' ? `${name} hái lộc trúng ${what}` : `${name} mở trúng ${what}`)
/** Dòng nhật ký; `ants`: trúng ổ kiến lửa. */
export const driftLog = (isle: Isle, name: string, tile: string, ants: boolean): string =>
  isle === 'tet' ? (ants ? `${name} hái lộc ở ${tile}, trúng ổ kiến lửa` : `${name} hái được cành lộc ở ${tile}`) : ants ? `${name} mở vali ở ${tile}, trúng ổ kiến lửa` : `${name} nhặt được vali ở ${tile}`

/** Thẻ báo ngày mới: việc trong ngày, và một câu về ngày đó. */
const DAY: Record<TetKey, readonly [title: string, sub: string]> = {
  chap25: ['Cả làng về ăn Tết', 'Nhà ai nấy giữ. Quét sân, dựng cây nêu, dọn đình.'],
  chap28: ['28 tháng Chạp, bắc lồng đèn', 'Đèn treo từ hai dãy phố về giữa sân.'],
  'giao-thua': ['30 Tết, chờ giao thừa', 'Cả làng ra sân xem pháo hoa.'],
  mung1: ['Mùng Một, lân ra sân', 'Từ hôm nay mỗi vòng lân tới một nhà, một người được lì xì.'],
  mung2: ['Mùng Hai, chúc Tết họ hàng', 'Nhà nào cũng mở cửa đón khách.'],
  mung3: ['Mùng Ba, tảo mộ, tết thầy', 'Thắp nén hương cho ông bà, rồi qua nhà thầy.'],
  mung7: ['Mùng Bảy, hạ cây nêu', 'Hết Tết mà chưa hết vui.'],
  'hoi-xuan': ['Hội xuân mở ở sân đình', 'Đu tiên, cờ người, kéo co.'],
  ram: ['Rằm tháng Giêng, rước kiệu', 'Trăng tròn, cả làng thắp đèn đi quanh sân.'],
}
export const dayTitle = (round: number): string => DAY[tetDay(round).key][0]
export const dayNote = (round: number): string => DAY[tetDay(round).key][1]

/** "Vòng 24, mùng Một" trên map Tết; map khác chỉ có số vòng. */
export const roundName = (round: number, isle: Isle): string => (isle === 'tet' ? `Vòng ${round}, ${tetDay(round).name}` : `Vòng ${round}`)
