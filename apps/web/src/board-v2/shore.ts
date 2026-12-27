import { SEAM_GLSL } from './seam'
import { coast as square, coastAlong as squareAlong } from '../board/islandShape'

/*
 * Bờ, cao độ đất và sóng của đảo (CN-29). Mỗi thứ có một bản cho lưới (TypeScript) và một bản cho điểm ảnh (GLSL), sinh từ cùng
 * bảng số. Đảo lớn giữ nguyên đường bờ của v1 vì 40 ô, cầu tàu, bãi cát đều dựa vào đó; riêng phía sau có thêm mỏm cát cho rồng gác đầu.
 */

export const WATER_Y = -0.3
/** Đảo nhỏ ngoài khơi: x, z, bán kính bờ. Xa hơn v1 một chút để chừa chỗ cho nước sâu. */
export const ISLETS = [[-12.6, -7.4, 1.15], [11.2, -10.9, 1.35], [-11.6, 11.4, 0.95]] as const

const { sin, min, max, hypot } = Math

/** Chuyển mềm từ 0 sang 1, giống `smoothstep` của GLSL. */
export const smooth = (from: number, to: number, x: number) => {
  const t = min(1, max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Mỏm cát phía sau đảo, chỗ rồng gác đầu ngủ (YC-157): dải bo tròn từ `from` tới `to` theo x, nối mềm vào đảo. */
export const CAPE = { from: 0.5, to: 4.5, z: -8.75, r: 2.25, blend: 1.7 }
export const capeEdge = (x: number, z: number) => hypot(x - min(CAPE.to, max(CAPE.from, x)), z - CAPE.z) - CAPE.r
const join = (a: number, b: number) => min(a, b) - max(CAPE.blend - Math.abs(a - b), 0) ** 2 / (4 * CAPE.blend)

/** Cách bờ đảo lớn bao xa. */
export const coast = (x: number, z: number) => join(square(x, z), capeEdge(x, z))
function coastAlong(angle: number): (r: number) => number {
  const off = squareAlong(angle)
  const [x, z] = [Math.cos(angle), sin(angle)]
  return (r) => join(off(r), capeEdge(x * r, z * r))
}

/** Cách bờ gần nhất bao xa, tính cả đảo nhỏ: âm là trên cạn. */
export const shore = (x: number, z: number) => min(coast(x, z), ...ISLETS.map(([a, b, r]) => hypot(x - a, z - b) - r))

/** Cao độ mặt đất theo khoảng cách tới bờ: bãi cát thoải, xuống nước thì dốc dần. */
export function landHeight(d: number): number {
  if (d < -1.15) return 0
  if (d < -0.05) return (-0.27 * smooth(-1.35, 0.1, d)) / smooth(-1.35, 0.1, -0.05)
  return -0.27 - 0.36 * (d + 0.05) - 0.13 * max(0, d) ** 2
}

/** Đáy biển gần phẳng: dốc thật thì sườn đảo che mất chỗ nước nông ở góc nhìn xiên. */
export const seabedHeight = (d: number) => -0.31 - 0.24 * (1 - Math.exp(-max(0, d) * 1.3))

/** Đi từ tâm đảo theo góc `angle` tới chỗ cách bờ đúng `d`. */
export function rayTo(angle: number, d: number): number {
  const off = coastAlong(angle)
  let near = 5
  let far = 40
  for (let i = 0; i < 22; i++) {
    const middle = (near + far) / 2
    if (off(middle) < d) near = middle
    else far = middle
  }
  return near
}

/** Bốn lớp sóng: hướng x, hướng z, số sóng, độ cao, tốc độ. */
const WAVES = [
  [0.8, 0.6, 1.25, 0.052, 1.15],
  [0.35, 0.94, 1.95, 0.03, 1.5],
  [-0.55, 0.83, 2.9, 0.017, 1.9],
  [0.98, -0.2, 4.1, 0.009, 2.4],
] as const

/** Mặt nước nhô lên bao nhiêu ở một điểm; sát bờ thì lặng. */
export function waveHeight(x: number, z: number, t: number): number {
  let h = 0
  for (const [a, b, k, high, speed] of WAVES) h += high * sin((a * x + b * z) * k - speed * t)
  return h * smooth(0.1, 3, shore(x, z))
}

const f = (n: number, digits = 3) => n.toFixed(digits)

/** Cần `uniform float uTime`. `wave()` trả độ dốc theo x, z và độ cao. */
export const SHORE_GLSL = /* glsl */ `
uniform float uTime;
// Vật liệu nào thuộc biển, đáy biển thì ghi hai số này trước khi gọi shore(): bờ rút vào bao xa, đảo đã vỡ chưa.
float gGone = 0.0, gApart = 0.0;
${SEAM_GLSL}
float cape(vec2 p) { return length(vec2(p.x - clamp(p.x, ${f(CAPE.from)}, ${f(CAPE.to)}), p.y - ${f(CAPE.z)})) - ${f(CAPE.r)}; }
float shore(vec2 w) {
  vec2 p = w;
  float channel = -99.0;
  if (gApart > 0.5) {
    // Quy về toạ độ đảo cũ; hai khe chéo nhau và lòng hồ cũ là nước.
    vec2 old = sign(w) * max(abs(w) - 1.0, 0.0), crack = vec2(-seam(old.y), seam(old.x)), from = w - crack;
    p = crack + sign(from) * max(abs(from) - 1.0, 0.0);
    float pond = 2.24 - length(p);
    channel = max(max(1.0 - abs(from.x), 1.0 - abs(from.y)), max(min(pond, 3.25 - length(w)), min(pond, 0.3)));
  }
  vec2 q = abs(p) - vec2(4.85);
  float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 3.1;
  float a = atan(p.y, p.x);
  float d = box - 0.2 * sin(a * 3.0 + 1.0) - 0.14 * sin(a * 5.0 + 2.3) - 0.07 * sin(a * 11.0);
  float c = cape(p), k = max(${f(CAPE.blend)} - abs(d - c), 0.0);
  d = min(d, c) - k * k / ${f(4 * CAPE.blend)};
  d = max(d, channel) + gGone;
  ${ISLETS.map(([x, z, r]) => `d = min(d, length(w - vec2(${f(x)}, ${f(z)})) - ${f(r)});`).join('\n  ')}
  return d;
}
vec3 wave(vec2 p) {
  vec3 sum = vec3(0.0);
  float at;
  ${WAVES.map(([a, b, k, high, speed]) => `at = dot(vec2(${f(a)}, ${f(b)}), p) * ${f(k)} - ${f(speed)} * uTime;
  sum += vec3(vec2(${f(a)}, ${f(b)}) * ${f(k * high, 4)} * cos(at), ${f(high, 4)} * sin(at));`).join('\n  ')}
  return sum;
}`
