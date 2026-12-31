import { BEND, BEND_Z, HALF_BOARD, PER_SIDE, TILE_DEPTH, TIP_Z, tilePlacement, type Spot } from './layout'

/*
 * Bàn vuông mở ra thành chữ U (CN-42/AC-16): mỗi ô nhấc lên, bay từ chỗ cũ sang chỗ mới, chở theo nhà, huy hiệu và quân. Mọi thứ đã
 * dựng ở chỗ mới; lúc bay thì shader (`board-v2/split.ts`) dời ngược về chỗ cũ, quân dời bằng `folded` ở đây.
 */

/** Uniform `uFold`. `x`: giây kể từ đầu cảnh; 0 là không bay. */
export const fold = { x: 0, y: 0, z: 0, w: 0 }
/** Một ô bay trong bao lâu, giây. */
const AIR = 1.9
/** Cạnh phía đình nhấc lên trước, rồi các cạnh còn lại lần lượt theo. */
const leave = (i: number) => (i >= 20 && i <= 30 ? 2.2 + 0.13 * (i - 20) : 4.3 + 0.075 * (i > 30 ? i - 31 : i + 9))
/** Ô cuối cùng đáp xuống. */
export const FOLDED = leave(19) + AIR

const { PI, sin, cos } = Math
const ARM = BEND + TILE_DEPTH / 2
const EDGE = HALF_BOARD - TILE_DEPTH / 2
const SIDE = 2 * HALF_BOARD - TILE_DEPTH
const f = (v: number) => v.toFixed(5)

/** `p`: điểm của vật trên bàn chữ U; `r`: gốc của vật, để biết vật thuộc ô nào. */
export const FOLD_GLSL = /* glsl */ `
vec3 foldAt(vec3 p, vec2 r) {
  bool low = r.y > ${f(BEND_Z)};
  float s = low ? 15.0 + atan(r.y - ${f(BEND_Z)}, r.x) * ${f(BEND)} : r.x > 0.0 ? r.y - (${f(TIP_Z)}) : ${f(BEND_Z + 28.5)} - r.y;
  float o = (low ? length(r - vec2(0.0, ${f(BEND_Z)})) : abs(r.x)) - ${f(BEND)};
  if (o < -0.15 || o > ${f(TILE_DEPTH + 0.15)} || s < 0.0 || s > 42.0) return p;
  float side = floor(s / ${f(SIDE)}), m = s - side * ${f(SIDE)}, n = m < 1.5 ? 0.0 : floor(m - 0.5), id = side * 10.0 + n;
  float c = side * ${f(SIDE)} + (n < 0.5 ? 0.75 : n + 1.0), a = (c - 15.0) / ${f(BEND)}, q = side * 1.5707963;
  vec2 b = c < 15.0 ? vec2(${f(ARM)}, ${f(TIP_Z)} + c) : c > 28.5 ? vec2(-${f(ARM)}, ${f(BEND_Z + 28.5)} - c) : vec2(0.0, ${f(BEND_Z)}) + ${f(ARM)} * vec2(cos(a), sin(a));
  float turn = c < 15.0 ? 1.5707963 : c > 28.5 ? -1.5707963 : 1.5707963 - a, l = n < 0.5 ? ${f(EDGE)} : 5.0 - n;
  vec2 from = vec2(l * cos(q) - ${f(EDGE)} * sin(q), l * sin(q) + ${f(EDGE)} * cos(q));
  float t = uFold.x - (id > 19.5 && id < 30.5 ? 2.2 + 0.13 * (id - 20.0) : 4.3 + 0.075 * (id > 30.5 ? id - 31.0 : id + 9.0));
  float k = smoothstep(0.0, 1.0, t / ${f(AIR)}), h = 4.0 * k * (1.0 - k), d = turn + q;
  d -= 6.2831853 * floor(d / 6.2831853 + 0.5);
  float w = d * (k - 1.0) + 0.35 * sin(k * 3.1415927) * (mod(id, 2.0) > 0.5 ? 1.0 : -1.0);
  vec2 v = p.xz - b;
  p.xz = mix(from, b, k) + vec2(v.x * cos(w) + v.y * sin(w), v.y * cos(w) - v.x * sin(w));
  p.y += h * (1.7 + 0.5 * mod(id, 4.0));
  return p;
}`

/** Điểm `p` của ô `id` trên bàn chữ U đang ở đâu lúc này. Cùng phép tính với `FOLD_GLSL`. */
export function folded(p: Spot, id: number): Required<Spot> {
  const y = p.y ?? 0
  if (fold.x <= 0 || id >= 4 * PER_SIDE) return { x: p.x, y, z: p.z }
  const [a, b] = [tilePlacement(id, 'vuong'), tilePlacement(id, 'u')]
  const t = Math.min(1, Math.max(0, (fold.x - leave(id)) / AIR))
  const k = t * t * (3 - 2 * t)
  let d = b.rotation - a.rotation
  d -= 2 * PI * Math.floor(d / (2 * PI) + 0.5)
  const w = d * (k - 1) + 0.35 * sin(k * PI) * (id % 2 ? 1 : -1)
  const [vx, vz] = [p.x - b.x, p.z - b.z]
  return { x: a.x + (b.x - a.x) * k + vx * cos(w) + vz * sin(w), y: y + 4 * k * (1 - k) * (1.7 + 0.5 * (id % 4)), z: a.z + (b.z - a.z) * k + vz * cos(w) - vx * sin(w) }
}
