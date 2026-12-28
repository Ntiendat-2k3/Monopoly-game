/** Mốc giờ và vị trí, nối nhau êm: không khựng ở mốc, không vọt quá. */
export function glide(keys: readonly (readonly [number, number])[], t: number): number {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1]![0]) i++
  const [a, b] = [keys[i]!, keys[i + 1]!]
  const w = b[0] - a[0]
  const x = Math.min(1, Math.max(0, (t - a[0]) / w))
  const slope = (j: number) => {
    const [p, q, n] = [keys[j - 1], keys[j]!, keys[j + 1]]
    if (!p || !n) return 0
    const [l, r] = [(q[1] - p[1]) / (q[0] - p[0]), (n[1] - q[1]) / (n[0] - q[0])]
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r)
  }
  const [x2, x3] = [x * x, x ** 3]
  return a[1] * (2 * x3 - 3 * x2 + 1) + slope(i) * w * (x3 - 2 * x2 + x) + b[1] * (3 * x2 - 2 * x3) + slope(i + 1) * w * (x3 - x2)
}
