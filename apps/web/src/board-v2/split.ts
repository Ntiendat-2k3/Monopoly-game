import { BufferAttribute, ShaderLib, type BufferGeometry, type Matrix4 } from 'three'
import { GAP } from '../board/layout'
import './holy'
import { FOLD_GLSL, fold } from '../board/fold'
import { sag } from '../board/sinking'
import { CAPE, WATER_Y } from './shore'
import { SEAM_GLSL, seam } from './seam'

/*
 * Đảo chìm và vỡ làm bốn (CN-39). Mọi vật liệu dựng sẵn của three đi qua cùng một phép dời trong shader, nên nhà, cây, ô đất, chữ
 * đều theo mảnh của mình mà không phải dựng lại. Khai báo `FIXED` hay hình đã `pinned` thì đứng yên.
 */

const { abs, hypot } = Math

/** Uniform `uIsland`. `x`: chìm bao sâu; `y`: đã vỡ thì là 1; `z`, `w`: nghiêng theo x, z. */
export const island = { x: 0, y: 0, z: 0, w: 0 }
/** Màu nước sâu, chép từ `shared.uDeep` mỗi khung. */
export const murk = { x: 0.0015, y: 0.051, z: 0.144 }
/** Mảnh ngập lún chừng này: nước quá mắt cá, vẫn đọc được số trên ô. */
export const SAG_DEEP = 0.6
/** Ngoài vòng này là đảo nhỏ và biển khơi: không chìm, không dạt. */
const REACH = 13.2

/**
 * Nước dâng (CN-39): mảnh chở điểm `p` của đảo cũ đang lún bao sâu. Mỏm cát rồng gác đầu thì không lún, kẻo đầu rồng lơ lửng.
 */
export const SAG_GLSL = /* glsl */ `
float sagOf(vec2 p, vec2 piece) {
  float s = piece.x > 0.0 ? (piece.y > 0.0 ? uSag.x : uSag.w) : (piece.y > 0.0 ? uSag.y : uSag.z);
  return s * smoothstep(-0.9, 0.1, length(vec2(p.x - clamp(p.x, ${CAPE.from.toFixed(2)}, ${CAPE.to.toFixed(2)}), p.y - ${CAPE.z.toFixed(2)})) - ${CAPE.r.toFixed(2)});
}`

/** Rồng nằm quanh đảo thì giãn mềm theo bốn mảnh, không gãy khúc. */
export const spread = (v: number) => (island.y ? v + (GAP * v) / hypot(v, 1.4) : v)

const HEAD = /* glsl */ `uniform vec4 uIsland, uSag, uFold;
attribute vec3 aAnchor;
${SEAM_GLSL}
${SAG_GLSL}
${FOLD_GLSL}
`
const move = (depth: boolean) => /* glsl */ `#include <project_vertex>
#ifndef FIXED
  vec4 islandAt = vec4(transformed, 1.0), islandRoot = vec4(0.0, 0.0, 0.0, 1.0);
  #ifdef USE_INSTANCING
    islandRoot = modelMatrix * instanceMatrix[3];
    islandAt = instanceMatrix * islandAt;
  #endif
  islandAt = modelMatrix * islandAt;
  #ifndef USE_INSTANCING
    islandRoot = aAnchor.z > 50.0 ? modelMatrix * vec4(aAnchor.x, 0.0, aAnchor.y, 1.0) : islandAt;
  #endif
  // Bàn đang mở ra thành chữ U (CN-42).
  if (uFold.x > 0.0 && aAnchor.z > -50.0) islandAt.xyz = foldAt(islandAt.xyz, islandRoot.xz);
  bool onIsland = aAnchor.z > -50.0 && length(islandRoot.xz) < ${REACH.toFixed(1)};
  #ifdef KHE
    vKhe = islandAt.xyz;
  #endif
  float sagged = uIsland.y > 0.5 && onIsland ? sagOf(islandRoot.xz, pieceOf(islandRoot.xz)) : 0.0;
  if (uIsland.y > 0.5 && onIsland) islandAt.xz += pieceOf(islandRoot.xz) * ${GAP.toFixed(2)};
  vec4 islandNow = islandAt;
  ${depth ? '' : 'if (onIsland) islandNow.y += uIsland.z * islandAt.x + uIsland.w * islandAt.z - uIsland.x - sagged;'}
  #ifdef VO
    if (aAnchor.z > -50.0) islandNow.xyz += broken(islandRoot.xyz);
  #endif
  mvPosition = viewMatrix * islandNow;
  gl_Position = projectionMatrix * mvPosition;
  ${depth ? '' : 'vSunk = vec2(islandNow.y, uIsland.x + sagged);'}
#endif`
// Bóng đổ tính theo chỗ đã dạt nhưng chưa chìm: vật đổ bóng và chỗ nhận bóng khớp nhau.
const SHADE = /* glsl */ `#include <worldpos_vertex>
#if !defined(FIXED) && defined(USE_SHADOWMAP)
  worldPosition = islandAt;
#endif`
const DROWN = /* glsl */ `#ifndef FIXED
if (vSunk.y > 0.001 && vSunk.x < ${WATER_Y.toFixed(2)}) {
  float under = ${WATER_Y.toFixed(2)} - vSunk.x;
  gl_FragColor.rgb = gl_FragColor.rgb * exp(-under * vec3(1.7, 0.6, 0.5)) + mix(vec3(0.007, 0.22, 0.22), uMurk, smoothstep(0.1, 2.6, under)) * (1.0 - exp(-under));
  // Nước dâng tuy nông mà phải nhìn ra ngay, cả khi nhìn từ trên xuống ở điện thoại.
  if (uIsland.x < 0.001) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.01, 0.25, 0.42), 0.42 * smoothstep(0.0, 0.2, under));
}
#endif
#include <tonemapping_fragment>`

for (const lib of new Set(Object.values(ShaderLib))) {
  if (!lib.vertexShader.includes('#include <project_vertex>') || lib.vertexShader.includes('uIsland')) continue
  const depth = lib === ShaderLib.depth
  if (!depth && !lib.fragmentShader.includes('#include <tonemapping_fragment>')) continue
  lib.vertexShader = HEAD + (depth ? '' : 'varying vec2 vSunk;\n') + lib.vertexShader.replace('#include <project_vertex>', move(depth)).replace('#include <worldpos_vertex>', SHADE)
  if (!depth) lib.fragmentShader = `uniform vec4 uIsland;\nuniform vec3 uMurk;\nvarying vec2 vSunk;\n${lib.fragmentShader.replace('#include <tonemapping_fragment>', DROWN)}`
  Object.assign(lib.uniforms, { uIsland: { value: island }, uSag: { value: sag }, uFold: { value: fold }, uMurk: { value: murk } })
}

/** Đồ gộp chung một lưới: ghi gốc của từng món để cả món đi theo một mảnh, không bị xẻ đôi. */
export function anchored(shape: BufferGeometry, items: readonly (readonly [{ position: ArrayLike<number> }, Matrix4, unknown?])[]): BufferGeometry {
  const at = new Float32Array(shape.attributes.position!.count * 3)
  let n = 0
  for (const [part, matrix] of items) {
    const { elements } = matrix
    for (let i = 0; i < part.position.length / 3; i++) at.set([elements[12]!, elements[14]!, 100], n++ * 3)
  }
  shape.setAttribute('aAnchor', new BufferAttribute(at, 3))
  return shape
}

/** Cắt lưới theo hai đường nứt để bốn mảnh rời hẳn nhau. */
export const cutApart = (shape: BufferGeometry) => slice(slice(shape, 'x'), 'z')

/** Đỉnh nằm ngay đường nứt thì nhích sang một bên chừng này. */
const HAIR = 0.004

function slice(shape: BufferGeometry, along: 'x' | 'z'): BufferGeometry {
  const pos = shape.attributes.position as BufferAttribute
  const order = shape.index!
  const flat = along === 'x'
  /** Đường nứt ở chỗ đỉnh `i`, và đỉnh cách nó bao xa. */
  const line = (p: BufferAttribute, i: number) => (flat ? seam(p.getX(i)) : -seam(p.getZ(i)))
  const put = (p: BufferAttribute, i: number, v: number) => (flat ? p.setZ(i, v) : p.setX(i, v))
  const off = (i: number) => (flat ? pos.getZ(i) : pos.getX(i)) - line(pos, i)
  for (let i = 0; i < pos.count; i++) {
    const f = off(i)
    if (abs(f) < HAIR) put(pos, i, line(pos, i) + (f < 0 ? -HAIR : HAIR))
  }
  const far = Float32Array.from({ length: pos.count }, (_, i) => off(i))
  const index: number[] = []
  /** Đỉnh mới trên cạnh a–b: ở phần nào của cạnh, thuộc bên nào. */
  const extra: [a: number, b: number, t: number, side: number][] = []
  const add = (a: number, b: number, side: number) => {
    extra.push([a, b, far[a]! / (far[a]! - far[b]!), side])
    return pos.count + extra.length - 1
  }
  for (let i = 0; i < order.count; i += 3) {
    const t = [order.getX(i), order.getX(i + 1), order.getX(i + 2)]
    const up = t.map((v) => far[v]! > 0)
    const n = up.filter(Boolean).length
    if (n === 0 || n === 3) {
      index.push(...t)
      continue
    }
    // Một đỉnh đứng riêng một bên: tam giác thành một tam giác nhỏ và một tứ giác.
    const k = up.findIndex((u) => u === (n === 1))
    const [a, b, c] = [t[k]!, t[(k + 1) % 3]!, t[(k + 2) % 3]!]
    const side = n === 1 ? 1 : -1
    index.push(a, add(a, b, side), add(a, c, side))
    const [p, q] = [add(a, b, -side), add(a, c, -side)]
    index.push(p, b, c, p, c, q)
  }
  if (extra.length === 0) return shape
  for (const name of Object.keys(shape.attributes)) {
    const from = shape.attributes[name] as BufferAttribute
    const size = from.itemSize
    const Kind = from.array.constructor as Float32ArrayConstructor
    const to = new BufferAttribute(new Kind((pos.count + extra.length) * size), size, from.normalized)
    to.array.set(from.array)
    extra.forEach(([a, b, t], i) => {
      for (let c = 0; c < size; c++) to.setComponent(pos.count + i, c, from.getComponent(a, c) * (1 - t) + from.getComponent(b, c) * t)
    })
    if (name === 'position') extra.forEach(([, , , side], i) => put(to, pos.count + i, line(to, pos.count + i) + side * HAIR))
    shape.setAttribute(name, to)
  }
  shape.setIndex(index)
  return shape
}

