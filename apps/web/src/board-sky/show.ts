import { shared } from '../board-v2/shared'

/** Chín trụ, chín rồng. */
export const N = 9
export const sea = shared
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Trạng thái cảnh trên trời; ai vẽ gì thì đọc ở đây mỗi khung. Chỉ `Director` ghi. */
export const show = {
  /** 'yen' đảo nằm trên biển, 'len' đang bay lên, 'troi' đã thành đảo bay */
  phase: 'yen' as 'yen' | 'len' | 'troi',
  t: 0,
  /** Rồng trụ thứ i đã trườn lên tới đâu */
  rise: new Float32Array(N),
  /** Trụ đá mọc, xích quấn quanh trụ */
  pillars: 0,
  tight: 0,
  /** Rồng mẹ: 0 dưới đáy hồ, 1 vươn khỏi hồ, 2 bay phía trước kéo đảo, 3 về ổ ấp trứng */
  hero: 0,
  /** Xích kéo đảo: đã căng tới đâu; kéo nặng tới đâu */
  tow: 0,
  pull: 0,
  /** Hóa thánh quang tới đâu; cánh xòe tới đâu */
  grace: 0,
  wings: 0,
  /** Trời đổi sang đêm sao tới đâu */
  holy: 0,
  /** Ổ rồng mọc lên */
  altar: 0,
  /** Cổng trời đang ở đâu theo hướng nhìn; đã bay được bao xa; sương che tới đâu */
  gate: -900,
  way: 0,
  mist: 0,
  /** Chuyến thưởng phạt: kiểu nào, tới đâu, bắt đầu lúc nào; đầu rồng nhìn về cạnh nào (và cạnh kế tiếp) */
  paid: false,
  flight: '' as '' | 'thuong' | 'phat',
  fly: 0,
  since: 0,
  tiles: [] as readonly number[],
  side: 0,
  next: 0,
  /** Rồng mẹ còn chúc phúc cạnh đang nhìn; hết rồi thì đầu nó vẫn quay về `side` */
  bless: true,
  anger: 0,
  /** Bốn góc vỡ tới đâu; thác đổ xuống tới đâu */
  vo: 0,
  fall: 0,
  /** Chín rồng trụ: 0 gác đầu lên trụ, 1 ngẩng cao; đang phun lửa tới đâu */
  alert: 0,
  fire: 0,
  /** Thân nhún theo nhịp vỗ cánh */
  bob: 0,
  up: 0,
  quake: 0,
  flash: 0,
  pour: 0,
  cloud: 78,
  burst: -99,
}
