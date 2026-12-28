import { ShaderChunk, ShaderLib, Vector3, type Material, type Object3D } from 'three'

/*
 * Đảo bay thánh quang (CN-41): phần nằm trong bộ hình của đảo. Mặc định không làm gì, `board-sky/` ghi các số này lúc đảo bay lên.
 * Vật liệu khai báo `HOLY` thì đổi màu khi mặt phẳng của cổng trời quét qua; thêm `RIENG` thì giữ màu của mình, chỉ bắt viền sáng.
 */

/** Hướng cổng trời quét, từ xa về phía người xem. */
const VIEWER = Math.atan2(22, 14)
export const TOWARD = new Vector3(Math.cos(VIEWER), 0, Math.sin(VIEWER))
/** Chưa có cổng trời. */
export const NO_GATE = -900
/** `x`: cổng đang ở đâu dọc hướng nhìn; `y`: viền sáng đậm tới đâu. */
export const wipe = { x: NO_GATE, y: 0, z: 0, w: 0 }
/** Bốn góc vỡ: ô góc trôi ra bao xa, nhấp nhô bao nhiêu, cây đá ở góc rơi sâu bao nhiêu. */
export const broke = { x: 0, y: 0, z: 0 }
/** Biển và đảo nhỏ ở lại phía sau: trôi về đâu, thấp hơn lúc thường bao nhiêu. */
export const left = { x: 0, y: 0, z: 0 }
/** Phố xá lặn xuống nhường chỗ cho vườn; `sea`: còn thấy biển không. */
export const town = { list: [] as Object3D[], gone: false, sea: true, island: null as Object3D | null, land: null as Material | null }

const c = (r: number, g: number, b: number) => `vec3(${[r, g, b].map((v) => v.toFixed(3)).join(', ')})`

/** Mặt phẳng của cổng trời đã qua khỏi điểm `w` bao xa. */
export const WIPE_GLSL = /* glsl */ `
uniform vec4 uThanh;
float passed(vec3 w) { return uThanh.x - dot(w.xz, vec2(${TOWARD.x.toFixed(4)}, ${TOWARD.z.toFixed(4)})); }`

ShaderChunk.common += /* glsl */ `
#ifdef VO
uniform vec3 uVo, uLeft;
#ifdef KHE
varying vec3 vKhe;
#endif
/** Vật có gốc ở \`w\` thì dời đi đâu. \`VO\` là 2: cây, đá trồng ở góc thì rơi. */
vec3 broken(vec3 w) {
  float low = min(abs(w.x), abs(w.z)), high = max(abs(w.x), abs(w.z));
  if (high > 10.0 && length(w.xz) > 13.2) return uLeft;
  #if VO == 2
  if (low > 4.45) return vec3(0.0, -uVo.z, 0.0);
  #else
  if (low > 4.501 && high < 6.6) return vec3(sign(w.x) * uVo.x, uVo.y, sign(w.z) * uVo.x);
  #endif
  return vec3(0.0);
}
#endif
#ifdef HOLY
${WIPE_GLSL}
vec3 thanhQuang(vec3 c, vec3 w) {
  if (uThanh.x < -800.0) return c;
  float d = passed(w), k = smoothstep(-0.5, 0.7, d);
  #ifndef RIENG
  float lum = dot(c, vec3(0.3, 0.59, 0.11)), top = max(c.r, max(c.g, c.b)), low = min(c.r, min(c.g, c.b)), sat = (top - low) / (top + 0.02);
  float green = clamp((c.g - max(c.r, c.b)) / (c.g + 0.01) * 3.2, 0.0, 1.0), warm = clamp((c.r - c.g * 1.25) / (c.r + 0.01) * 2.2, 0.0, 1.0);
  // Cỏ cây thành bạch ngọc, mái đỏ thành vàng, xám thành cẩm thạch.
  #ifdef DAT
  vec3 jade = ${c(0.05, 0.33, 0.27)} * (0.5 + 1.9 * lum);
  #else
  vec3 jade = mix(${c(0.02, 0.2, 0.22)}, ${c(0.3, 0.95, 0.72)}, smoothstep(0.02, 0.3, lum)) * (0.35 + 1.7 * pow(lum, 0.7));
  #endif
  vec3 gold = ${c(0.95, 0.55, 0.16)} * (0.2 + 2.1 * lum);
  vec3 marble = ${c(0.4, 0.42, 0.62)} * (0.14 + 1.45 * pow(lum, 0.7));
  #ifdef DAT
  marble *= vec3(0.96, 0.9, 0.8);
  #endif
  vec3 h = mix(c * 1.08, marble, 1.0 - smoothstep(0.12, 0.5, sat));
  h = mix(h, marble, 0.35);
  h = mix(h, gold, warm);
  h = mix(h, jade, green);
  c = mix(c, h, k * 0.94);
  #endif
  #ifdef MATO
  c *= mix(vec3(1.0), ${c(0.72, 0.74, 0.92)}, k);
  #endif
  #ifdef TROI
  return c;
  #endif
  float edge = exp(-abs(d) * 1.5) + 0.35 * exp(-abs(d) * 0.45);
  return c + vec3(1.5, 1.05, 0.45) * edge * uThanh.y;
}
#endif
`
ShaderChunk.alphatest_fragment += /* glsl */ `
#ifdef KHE
  // Khe suối cắt chéo qua góc trong của hai ô kề góc vỡ.
  if (uVo.x > 0.0) {
    vec2 k = abs(vKhe.xz);
    float far = min(k.x, k.y);
    if (max(k.x, k.y) < 6.1 && far > 3.8 && min(k.x, k.y) < 4.502 && abs(k.x - k.y) * 0.7071 < (0.3 + 0.04 * sin(far * 23.0) + 0.03 * sin(far * 51.0)) * smoothstep(0.0, 0.5, uVo.x)) discard;
  }
#endif
`
ShaderChunk.tonemapping_fragment = /* glsl */ `
#ifdef HOLY
  gl_FragColor.rgb = thanhQuang(gl_FragColor.rgb, (-vViewPosition - viewMatrix[3].xyz) * mat3(viewMatrix));
#endif
${ShaderChunk.tonemapping_fragment}`
for (const lib of [ShaderLib.standard, ShaderLib.physical]) Object.assign(lib.uniforms, { uVo: { value: broke }, uLeft: { value: left }, uThanh: { value: wipe } })

/** Khai báo cho vật liệu đổi màu theo cổng trời. `defines` không có trong tham số của vật liệu three nên ghi sau khi tạo. */
export const holy = <T extends { defines?: Record<string, unknown> }>(material: T, more: Record<string, unknown> = {}): T => {
  material.defines = { ...material.defines, HOLY: 1, ...more }
  return material
}
