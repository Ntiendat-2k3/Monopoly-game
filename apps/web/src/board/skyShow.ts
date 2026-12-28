/**
 * Đảo bay thánh quang (CN-41): các mốc của màn diễn, giây kể từ lúc bắt đầu. Không import three: `acts.ts`, tiếng, camera và cảnh 3D cùng đọc.
 */

/** Cả cảnh rồng kéo đảo lên trời; bốn góc vỡ ra, bàn thành 48 ô lúc `SPLIT_AT`. */
export const LIFT_SECONDS = 29
export const SPLIT_AT = 17.5
/** Trứng nở: vỏ vỡ lúc `BURST_AT`. */
export const HATCH_SECONDS = 8.9
export const BURST_AT = 4.6
/** Rồng mẹ rời ổ bay một vòng thưởng hay đòi cống rồi về; tiền bắt đầu rơi, hay bị hút lên, lúc `COINS_AT`. */
export const FLIGHT_SECONDS = 8.5
export const COINS_AT = 1.9
/** Rồng con ăn; tiền bay khỏi túi lúc `BITE_AT`. */
export const FEED_SECONDS = 4.2
export const BITE_AT = 0.8
/** Rồng con hóa lớn rồi thu nhỏ đậu xuống nóc nhà; lần đầu bay lâu hơn cho cả bàn xem. */
export const PERCH_SECONDS = { first: 8.4, next: 4.6 }
/** Rồng mẹ ngẩng đầu gầm lúc đòi cống. */
export const REAR_MS = 1300
