/** Lâu lâu có một con sóng to vỗ vào bờ (CN-19/AC-18): tiếng ở `sound.ts`, bọt ở `board-v2`, cùng tính từ một lúc. */

/** Sóng chạm bờ sau chừng này giây, và rút hết sau chừng này giây. */
export const CRASH_SECONDS = 2.6
export const SURF_SECONDS = 7.5

const { min, max } = Math
const ease = (from: number, to: number, x: number) => {
  const t = min(1, max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** Bao lâu nữa có sóng to, mili giây. Lần đầu sớm hơn. */
export const surfWait = (first: boolean, random: () => number = Math.random) => (first ? 8_000 + random() * 7_000 : 20_000 + random() * 25_000)

/**
 * Con sóng ở giây thứ `t`. `off`: đầu sóng còn cách bờ bao xa; `force`: bọt dày bao nhiêu, 0 tới 1;
 * `run`: nước tràn lên cát bao xa, không tới cỏ.
 */
export function swell(t: number): { off: number; force: number; run: number } {
  if (t < 0 || t >= SURF_SECONDS) return { off: 0, force: 0, run: 0 }
  return {
    off: 1.7 * (1 - (min(t, CRASH_SECONDS) / CRASH_SECONDS) ** 1.6),
    force: ease(0, 1.4, t) * (1 - ease(CRASH_SECONDS + 1.6, SURF_SECONDS, t)),
    run: 0.62 * ease(CRASH_SECONDS - 0.2, CRASH_SECONDS + 1, t) * (1 - ease(CRASH_SECONDS + 1.2, SURF_SECONDS, t)),
  }
}

/** Con sóng mới nhất bắt đầu lúc nào (`performance.now()`); cảnh có vẽ sóng thì đọc ở đây. */
export const surf = { at: -Infinity }
