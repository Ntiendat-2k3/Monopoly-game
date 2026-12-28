import { memo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Points,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type MeshStandardMaterialParameters,
  type OrthographicCamera,
  type Texture,
  type Object3D,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { moved } from '../board/rest'
import { crown } from '../board-v2/crown'
import { toGeometry } from '../board-v2/models'
import { ringMesh, square } from '../board-v2/rings'
import { WHITE, shared } from '../board-v2/shared'
import { BURST_AT } from '../board/skyShow'
import { kid } from './kid'
import { WATER, bankStones, brooks } from './brook'
import { CORNERS, LIP, edge, inGap, shoreAt, soil } from './isle'
import { NEST_TOP } from './flight'
import { WIPE_GLSL, town, wipe } from '../board-v2/holy'
import { show, smooth } from './show'

/*
 * Vườn địa đàng: cổng trời quét qua tới đâu thì phố lặn xuống, cỏ hoa mọc lên tới đó. Cây nào cũng tự lớn trong shader theo chỗ đứng,
 * nên không tốn công tính mỗi khung.
 */
const { sin, cos, abs, max, min, hypot, atan2, PI } = Math
const TAU = PI * 2
let seed = 41
const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const flat = (g: BufferGeometry) => {
  const f = g.index ? g.toNonIndexed() : g
  for (const k of Object.keys(f.attributes)) if (!['position', 'normal', 'color'].includes(k)) f.deleteAttribute(k)
  return f
}
export const join = (list: BufferGeometry[]) => mergeGeometries(list.map(flat))
export const tint = (g: BufferGeometry, c: string) => {
  const k = new Color(c),
    n = g.attributes.position!.count,
    a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) k.toArray(a, i * 3)
  g.setAttribute('color', new BufferAttribute(a, 3))
  return g
}

/** Vật liệu của cây cỏ: lớn dần khi cổng quét qua gốc, đung đưa theo gió, tự sáng `glow` lần màu của nó. */
function living(p: MeshStandardMaterialParameters, { glow = 0, sway = 0, root = null as Vector3 | null, flap = 0 } = {}) {
  const m = new MeshStandardMaterial({ roughness: 0.65, side: DoubleSide, ...p })
  m.defines = { ...m.defines, HOLY: 1, RIENG: 1, TROI: 1 }
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.uTime
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      ${
        root
          ? `vec3 root = vec3(${root
              .toArray()
              .map((x) => x.toFixed(3))
              .join(', ')});`
          : 'vec3 root = instanceMatrix[3].xyz;'
      }
      float grown = smoothstep(0.0, 20.0, passed(root)); grown *= 1.0 + 0.3 * sin(grown * 3.1416);
      ${flap ? `float beat = sin(uTime * 9.0 + root.x * 40.0); transformed.y += abs(position.x) * beat * ${flap.toFixed(2)}; transformed.x *= 1.0 - 0.35 * abs(beat);` : ''}
      ${sway ? `float gust = uTime * 1.3 + root.x * 1.7 + root.z * 2.3; transformed.xz += ${sway.toFixed(3)} * vec2(sin(gust), 0.6 * cos(gust * 0.8)) * position.y;` : ''}
      transformed = ${root ? 'root + (transformed - root) * grown' : 'transformed * grown'};`,
    )
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * ${glow.toFixed(2)};`)
  }
  m.customProgramCacheKey = () => `vuon-${glow}-${sway}-${flap}-${root ? root.x : ''}`
  return m
}
/** Chỉ hiện khi góc đảo đã vỡ. */
const late = <T extends Mesh | Points>(m: T) => {
  m.userData.late = true
  return m
}
type Plant = { x: number; y: number; z: number; size: number; turn?: number; lean?: number; color?: string | Color }
const q = new Quaternion(),
  e = new Euler(),
  at = new Vector3(),
  one = new Vector3()
function many(g: BufferGeometry, m: MeshStandardMaterial, list: Plant[], shadow = false) {
  const mesh = new InstancedMesh(g, m, list.length)
  list.forEach((p, i) => {
    mesh.setMatrixAt(i, new Matrix4().compose(at.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.lean ?? 0, p.turn ?? 0, 0, 'YXZ')), one.setScalar(p.size)))
    if (p.color) mesh.setColorAt(i, new Color(p.color))
  })
  mesh.frustumCulled = false
  mesh.castShadow = shadow
  return mesh
}

/* ---------- Hoa ---------- */
const HUES = ['#8fe9ff', '#ff9fd8', '#ffe08a', '#c9a6ff', '#ffffff', '#7cf5d0']
/** Hoa cánh nhọn sáu cánh hai lớp, tâm ở độ cao 1. */
function lily() {
  const p: number[] = [],
    add = (...v: number[][]) => v.forEach((x) => p.push(...x))
  for (const [n, long, rise, wide, off] of [
    [6, 0.62, 0.22, 0.2, 0],
    [5, 0.4, 0.42, 0.15, 0.4],
  ] as const)
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + off,
        c = cos(a),
        s = sin(a),
        tip = [c * long, 1 + rise, s * long],
        l = [c * long * 0.55 - s * wide, 1 + rise * 0.75, s * long * 0.55 + c * wide],
        r = [c * long * 0.55 + s * wide, 1 + rise * 0.75, s * long * 0.55 - c * wide],
        o = [0, 1, 0]
      add(o, l, tip, o, tip, r)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}
/** Cuống và hai lá của hoa. */
function stalk() {
  const p: number[] = []
  for (const a of [0, 2.1, 4.2]) p.push(cos(a) * 0.03, 0, sin(a) * 0.03, cos(a + 2.1) * 0.03, 0, sin(a + 2.1) * 0.03, 0, 1, 0)
  for (const a of [0.4, 2.6, 4.6]) {
    const c = cos(a),
      s = sin(a)
    p.push(
      0,
      0.05,
      0,
      c * 0.3 - s * 0.1,
      0.42,
      s * 0.3 + c * 0.1,
      c * 0.62,
      0.5,
      s * 0.62,
      0,
      0.05,
      0,
      c * 0.62,
      0.5,
      s * 0.62,
      c * 0.3 + s * 0.1,
      0.42,
      s * 0.3 - c * 0.1,
    )
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}
/** Hoa chuông: cuống cong như cần câu, chuông rủ xuống. */
function bell() {
  const curve = new CatmullRomCurve3(
    [
      [0, 0, 0],
      [0.03, 0.6, 0],
      [0.16, 1.05, 0],
      [0.42, 1.16, 0],
      [0.6, 1.0, 0],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
  )
  const cup = new LatheGeometry(
    [
      [0.02, 0],
      [0.09, -0.05],
      [0.12, -0.17],
      [0.13, -0.28],
      [0.21, -0.38],
    ].map(([x, y]) => new Vector2(x, y)),
    10,
  )
  return {
    stem: join([new TubeGeometry(curve, 14, 0.018, 4)]),
    cup: join([cup.translate(0.61, 1.0, 0), new SphereGeometry(0.05, 6, 5).translate(0.61, 0.66, 0)]),
  }
}
function flowers() {
  const out: Plant[] = []
  for (let guard = 0; out.length < 250 && guard < 9000; guard++) {
    // bãi cỏ quanh bàn và mỏm phía sau, mọc thành cụm
    const x = (next() * 2 - 1) * 8.4,
      z = next() * 19.6 - 11.2
    if (max(abs(x), abs(z)) < 6.42 || edge(x, z) > -0.2 || inGap(x, z)) continue
    const hue = Math.floor(next() * 6)
    for (let k = 0; k < 4; k++) {
      const u = x + (next() - 0.5) * 0.8,
        v = z + (next() - 0.5) * 0.8
      if (max(abs(u), abs(v)) > 6.36 && edge(u, v) < -0.12 && !inGap(u, v))
        out.push({
          x: u,
          y: soil(u, v) - 0.01,
          z: v,
          size: 0.13 + 0.14 * next(),
          turn: next() * 6,
          lean: (next() - 0.5) * 0.4,
          color: HUES[next() < 0.75 ? hue : 4]!,
        })
    }
  }
  for (let guard = 0, n = 0; n < 90 && guard < 4000; guard++) {
    const x = (next() * 2 - 1) * 3.85,
      z = (next() * 2 - 1) * 3.85
    if (hypot(x, z) < 3.2 || min(abs(x), abs(z)) < 0.32) continue
    n++
    out.push({ x, y: -0.01, z, size: 0.1 + 0.12 * next(), turn: next() * 6, lean: (next() - 0.5) * 0.4, color: HUES[Math.floor(next() * 6)]! })
  }
  // Sen trên dòng nước vòng quanh vườn.
  const lotus: Plant[] = Array.from({ length: 20 }, (_, i) => {
    const t = ((i * 0.618) % 1) * 7.6 - 3.8,
      w = 4.24 + (next() - 0.5) * 0.16,
      [x, z] = (
        [
          [t, w],
          [w, t],
          [t, -w],
          [-w, t],
        ] as const
      )[i % 4]!
    return { x, y: -0.13, z, size: 0.15 + 0.05 * next(), turn: next() * 6, color: i % 3 ? '#ffb3e0' : '#ffffff' }
  })
  const petals = living({ color: '#ffffff', roughness: 0.5 }, { glow: 0.55, sway: 0.09 }),
    green = living({ color: '#1f7d5a' }, { glow: 0.12, sway: 0.09 })
  const b = bell(),
    tall: Plant[] = [
      [-6.9, 2.9],
      [-7.2, 4.9],
      [-7.0, -2.2],
      [-6.9, -4.4],
      [6.9, 2.4],
      [7.1, 4.6],
      [6.85, -2.0],
      [7.0, -4.8],
      [-2.6, -6.95],
      [-4.9, -7.0],
      [5.4, -7.6],
      [0.9, -9.8],
      [5.6, -9.2],
      [3.5, 3.0],
      [-3.5, 3.0],
      [-3.1, -3.6],
      [3.1, -3.6],
    ]
      .filter(([x, z]) => !inGap(x!, z!) && edge(x!, z!) < -0.25)
      .map(([x, z], i) => ({
        x: x!,
        y: soil(x!, z!) - 0.02,
        z: z!,
        size: abs(x!) < 4 && abs(z!) < 4 ? 0.62 : 0.85 + 0.35 * next(),
        turn: next() * 6,
        color: HUES[i % 4]!,
      }))
  return [many(lily(), petals, [...out, ...lotus]), many(stalk(), green, out), many(b.cup, petals, tall), many(b.stem, green, tall)]
}

/* ---------- Dây leo rủ quanh mép đảo ---------- */
function vine() {
  const p: number[] = [],
    buds: BufferGeometry[] = [],
    line = (y: number) => [0.05 * sin(y * 9), 0.05 * cos(y * 7)] as const
  for (let k = 0; k < 16; k++) {
    const y0 = -k / 16,
      y1 = -(k + 1) / 16,
      [a, b] = line(y0),
      [c, d] = line(y1)
    p.push(a - 0.008, y0, b, a + 0.008, y0, b, c, y1, d)
  }
  for (let k = 0; k < 26; k++) {
    const y = -0.02 - (k / 26) * 0.95,
      [a, b] = line(y),
      t = k * 2.4,
      c = cos(t),
      s = sin(t),
      l = 0.085 * (1 - 0.5 * (k / 26))
    p.push(
      a,
      y,
      b,
      a + c * l * 0.6 - s * l * 0.4,
      y - l * 0.3,
      b + s * l * 0.6 + c * l * 0.4,
      a + c * l * 1.3,
      y - l,
      b + s * l * 1.3,
      a,
      y,
      b,
      a + c * l * 1.3,
      y - l,
      b + s * l * 1.3,
      a + c * l * 0.6 + s * l * 0.4,
      y - l * 0.3,
      b + s * l * 0.6 - c * l * 0.4,
    )
  }
  for (const y of [-0.3, -0.52, -0.74, -0.99]) {
    const [a, b] = line(y)
    buds.push(new IcosahedronGeometry(0.026, 1).translate(a + 0.03, y, b))
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return { leaf: g, bud: join(buds) }
}

/* ---------- Cây sự sống và cây trái ---------- */
const LIFE = new Vector3(2.7, 0, -8.7)
function trees() {
  // Thân xoắn từ nhiều nhánh: rễ bò ra đất, thắt lại ở eo rồi tỏa thành cành.
  const limbs: BufferGeometry[] = [],
    tips: Vector3[] = [],
    N = 9
  for (let k = 0; k < N; k++) {
    const a = (k / N) * TAU,
      b = a + 1.7,
      wide = 1.45 + 0.75 * ((k * 0.618) % 1),
      high = 3.5 + 1.25 * ((k * 0.382) % 1),
      P = (r: number, t: number, y: number) => new Vector3(LIFE.x + cos(t) * r, y, LIFE.z + sin(t) * r)
    const curve = new CatmullRomCurve3([
      P(1.55, a - 0.35, -0.16),
      P(0.95, a - 0.1, 0.12),
      P(0.42, a + 0.25, 0.62),
      P(0.27, a + 0.85, 1.5),
      P(0.42, a + 1.35, 2.35),
      P(wide * 0.62, b, 3.0),
      P(wide, b + 0.12, high),
    ])
    const g = new TubeGeometry(curve, 34, 0.17, 7),
      pos = g.attributes.position as BufferAttribute,
      c = new Vector3(),
      v = new Vector3()
    for (let i = 0; i < pos.count; i++) {
      const u = Math.floor(i / 8) / 34
      curve.getPointAt(min(1, u), c)
      v.fromBufferAttribute(pos, i)
        .sub(c)
        .multiplyScalar(u < 0.2 ? 0.45 + u * 3.4 : 1.13 - 0.85 * (u - 0.2))
        .add(c)
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    limbs.push(g)
    tips.push(P(wide, b + 0.12, high))
  }
  const leaf = toGeometry(crown()),
    ink = leaf.attributes.color as BufferAttribute
  for (let i = 0; i < ink.count; i++) {
    const l = ink.getY(i) / 0.2
    ink.setXYZ(i, l, l, l)
  } // giữ sáng tối của tán, màu thì theo từng cây
  leaf.translate(0, -0.7, 0)
  const crowns: Plant[] = [],
    fruit: Plant[] = [],
    strands: Plant[] = [],
    teal = ['#2fd6a4', '#48e0c0', '#7fe9a0', '#37b9c9']
  for (const [i, t] of tips.entries()) {
    crowns.push({ x: t.x, y: t.y + 0.25, z: t.z, size: 2.5 + 0.5 * next(), turn: next() * 6, color: teal[i % 4]! })
  }
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4,
      r = 1.35 * (k / 11) ** 0.5
    crowns.push({
      x: LIFE.x + cos(a) * r,
      y: 5.35 - 0.45 * r + 0.2 * next(),
      z: LIFE.z + sin(a) * r,
      size: 2.6 + 0.5 * next(),
      turn: next() * 6,
      color: teal[(k + 1) % 4]!,
    })
  }
  for (let k = 0; k < 34; k++) {
    const a = k * 2.4,
      r = 2.75 * ((k + 1) / 34) ** 0.5
    fruit.push({
      x: LIFE.x + cos(a) * r,
      y: 3.35 + 0.95 * (1 - (r / 2.75) ** 2) + 0.4 * next(),
      z: LIFE.z + sin(a) * r,
      size: 0.12 + 0.05 * next(),
      color: k % 4 ? '#ff9a24' : '#ff5a3c',
    })
  }
  for (let k = 0; k < 30; k++) {
    const a = k * 2.4 + 1,
      r = 1.1 + 1.6 * ((k + 1) / 30) ** 0.5
    strands.push({ x: LIFE.x + cos(a) * r, y: 3.75 + 0.5 * next(), z: LIFE.z + sin(a) * r, size: 1.2 + 1.1 * next(), turn: next() * 6 })
  }
  // Cây trái: góc vườn, hai bên và phía sau; phía trước để trống cho dễ nhìn bàn.
  const trunks: Plant[] = [],
    grove = [
      [-3.55, -3.55, 0.95],
      [3.55, -3.55, 0.95],
      [3.6, 3.6, 0.75],
      [-3.6, 3.6, 0.75],
      [-7.3, -2.9, 1.25],
      [-3.3, -7.3, 1.2],
      [-7.05, -0.9, 1.0],
      [7.3, -3.0, 1.15],
      [7.0, -0.95, 0.95],
      [-1.5, -7.1, 1.05],
      [-2.6, -7.9, 0.8],
      [-0.4, -9.6, 0.9],
      [-7.15, 3.9, 0.85],
      [7.15, 3.6, 0.85],
    ] as const
  const hue = ['#9b7bff', '#ff8fc8', '#52d8b0', '#7aa8ff']
  grove.forEach(([x, z, s], i) => {
    const y = soil(x, z) - 0.02
    trunks.push({ x, y, z, size: s, turn: next() * 6 })
    crowns.push({ x, y: y + 0.86 * s, z, size: 1.12 * s, turn: next() * 6, color: hue[i % 4]! })
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4 + i,
        r = 0.33 * s
      fruit.push({ x: x + cos(a) * r, y: y + (0.66 + 0.09 * (k % 4)) * s, z: z + sin(a) * r, size: 0.05 * s, color: ['#ffc04a', '#ff6b5e'][i % 2]! })
    }
  })
  const rim: Plant[] = Array.from({ length: 150 }, (_, i) => {
    const a = (i / 150) * TAU + 0.05 * next(),
      r = shoreAt(a) + 0.02
    return { x: cos(a) * r, y: soil(cos(a) * (r - 0.1), sin(a) * (r - 0.1)) - 0.03, z: sin(a) * r, size: 0.9 + 2.4 * next() ** 1.6, turn: next() * 6 }
  }).filter(({ x, z }) => abs(abs(x) - abs(z)) > 1.5 || min(abs(x), abs(z)) < 4.4)
  const v = vine(),
    bark = living({ color: '#8d6f63', roughness: 0.8 }, { root: LIFE, glow: 0.1 }),
    post = new CylinderGeometry(0.05, 0.1, 0.7, 7, 4)
  {
    const p = post.attributes.position as BufferAttribute
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.05 * sin(p.getY(i) * 7))
    post.translate(0, 0.33, 0)
    post.computeVertexNormals()
  }
  const trunk = new Mesh(join(limbs), bark)
  trunk.castShadow = true
  trunk.frustumCulled = false
  const leaves = living({ color: '#ffffff', vertexColors: true, roughness: 0.6 }, { glow: 0.3, sway: 0.02 }),
    bright = living({ color: '#ffffff', roughness: 0.3 }, { glow: 0.75, sway: 0.05 }),
    vines = living({ color: '#2a8f68' }, { glow: 0.18, sway: 0.045 })
  const aura = new Mesh(
    new SphereGeometry(1, 24, 16),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: shared.uTime, uThanh: { value: wipe } },
      vertexShader:
        'varying float v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); v = pow(max(0.0, dot(normalize(normalMatrix * normal), normalize(-p.xyz))), 3.0); gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying float v; uniform float uTime; ${WIPE_GLSL} void main() { gl_FragColor = vec4(vec3(0.30, 0.85, 0.65) * v * (0.2 + 0.04 * sin(uTime * 0.9)) * smoothstep(4.0, 24.0, passed(vec3(${LIFE.x}, 0.0, ${LIFE.z}))), 1.0); }`,
    }),
  )
  aura.position.set(LIFE.x, 4.3, LIFE.z)
  aura.scale.set(5.2, 4.4, 5.2)
  aura.renderOrder = 10
  return [
    aura,
    trunk,
    many(leaf, leaves, crowns, true),
    many(new IcosahedronGeometry(1, 2), bright, fruit),
    many(flat(post), living({ color: '#8d6f63', roughness: 0.85 }), trunks, true),
    many(v.leaf, vines, strands),
    many(
      v.bud,
      bright,
      strands.map((p) => ({ ...p, color: '#ffd77a' })),
    ),
    late(many(v.leaf, vines, rim)),
    late(
      many(
        v.bud,
        bright,
        rim.map((p, i) => ({ ...p, color: HUES[i % 4]! })),
      ),
    ),
  ]
}

/* ---------- Hươu trắng sừng sáng, bướm ---------- */
function animals() {
  const bone = (a: number[], b: number[], r0: number, r1: number) => {
    const p = new Vector3(...a),
      d = new Vector3(...b).sub(p),
      g = new CylinderGeometry(r1, r0, d.length(), 6)
    g.translate(0, d.length() / 2, 0)
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize()))
    return g.translate(p.x, p.y, p.z)
  }
  const ball = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, tilt = 0) =>
    new SphereGeometry(r, 12, 9).scale(sx, sy, sz).rotateX(tilt).translate(x, y, z)
  const deer = (graze: boolean) => {
    const h = graze ? [0, 0.24, 0.66] : [0, 0.93, 0.5],
      parts = [
        ball(0.2, 0.92, 1.02, 1.85, 0, 0.6, 0),
        ball(0.06, 0.7, 1, 0.8, 0, 0.7, -0.36),
        bone([0, 0.68, 0.26], h, 0.15, 0.075),
        ball(0.1, 0.8, 0.85, 1.6, h[0]!, h[1]!, h[2]! + 0.06, graze ? 1 : 0.35),
      ]
    for (const x of [-0.09, 0.09]) {
      for (const z of [-0.24, 0.22]) parts.push(bone([x, 0.56, z], [x, 0, z + (z > 0 ? 0.02 : -0.03)], 0.05, 0.022))
      parts.push(ball(0.05, 0.5, 1, 0.4, x * 0.9, h[1]! + 0.09, h[2]! - 0.03))
    }
    const horn: BufferGeometry[] = []
    if (!graze)
      for (const s of [-1, 1]) {
        const A = [s * 0.04, h[1]! + 0.06, h[2]!],
          B = [s * 0.2, h[1]! + 0.3, h[2]! - 0.08],
          C = [s * 0.17, h[1]! + 0.52, h[2]! - 0.02]
        horn.push(
          bone(A, B, 0.018, 0.014),
          bone(B, C, 0.014, 0.005),
          bone(B, [s * 0.34, h[1]! + 0.44, h[2]! - 0.05], 0.012, 0.004),
          bone([s * 0.12, h[1]! + 0.18, h[2]! - 0.04], [s * 0.13, h[1]! + 0.32, h[2]! + 0.12], 0.012, 0.004),
        )
      }
    return { body: join(parts), horn: horn.length ? join(horn) : null }
  }
  const spot = (x: number, z: number, turn: number, size: number): Plant => ({ x, y: soil(x, z), z, size, turn }),
    up = deer(false),
    down = deer(true),
    coat = living({ color: '#f1e6d2', roughness: 0.75 }, { glow: 0.12 })
  const stand = [spot(0.85, -8.0, 0.5, 0.72), spot(-6.95, 1.35, 1.2, 0.66), spot(6.95, 1.2, -1.5, 0.62), spot(-2.75, 3.35, 2.4, 0.42)],
    eat = [spot(3.95, -7.05, -2.2, 0.62), spot(-7.05, 2.2, 0.4, 0.6), spot(2.85, 3.3, -0.9, 0.42), spot(-3.9, -6.75, 0.8, 0.56)]
  const wing = new BufferGeometry()
  wing.setAttribute(
    'position',
    new Float32BufferAttribute(
      [-1, 1].flatMap((s) => [
        0,
        0,
        0.12,
        s * 0.62,
        0,
        0.55,
        s * 0.72,
        0,
        0.05,
        0,
        0,
        0.12,
        s * 0.72,
        0,
        0.05,
        s * 0.1,
        0,
        -0.1,
        0,
        0,
        0,
        s * 0.5,
        0,
        -0.12,
        s * 0.34,
        0,
        -0.6,
      ]),
      3,
    ),
  )
  wing.computeVertexNormals()
  const flies: Plant[] = Array.from({ length: 46 }, (_, i) => {
    const a = i * 2.4,
      near = i % 3 === 0,
      r = near ? 3.2 + next() : 6.6 + 1.5 * next()
    return {
      x: (near ? 0 : i % 3 === 1 ? 0 : LIFE.x) + cos(a) * (i % 3 === 2 ? 2.6 * next() + 0.4 : r),
      y: 0.45 + 1.3 * next(),
      z: (i % 3 === 2 ? LIFE.z : 0) + sin(a) * (i % 3 === 2 ? 2.6 * next() + 0.4 : r),
      size: 0.13 + 0.07 * next(),
      turn: next() * 6,
      lean: -0.3,
      color: HUES[i % 4]!,
    }
  })
  const swarm = many(wing, living({ color: '#fff', roughness: 0.5 }, { glow: 0.9, flap: 0.9 }), flies),
    m = new Matrix4(),
    move = (t: number) => {
      flies.forEach((f, i) => {
        const k = t * (0.35 + 0.02 * (i % 7)) + i,
          dx = cos(k) * 0.5,
          dz = sin(k * 1.3) * 0.5
        swarm.setMatrixAt(
          i,
          m.compose(
            at.set(f.x + dx, f.y + 0.22 * sin(k * 2.1), f.z + dz),
            q.setFromEuler(e.set(-0.3, atan2(-sin(k), cos(k * 1.3) * 1.3), 0, 'YXZ')),
            one.setScalar(f.size),
          ),
        )
      })
      swarm.instanceMatrix.needsUpdate = true
    }
  return {
    list: [many(up.body, coat, stand, true), many(up.horn!, living({ color: '#ffd98a' }, { glow: 1.2 }), stand), many(down.body, coat, eat, true), swarm],
    move,
  }
}

/* ---------- Bốn dòng suối chảy ra từ ổ, thành thác ở mép đảo ---------- */
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>'
function rivers() {
  const uniforms = { ...shared, uThanh: { value: wipe } }
  const pond = new Mesh(
    ringMesh([() => 2.7, square(4.7)], () => 0.006),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; ${WATER} void main() { vec2 p = vW.xz; float r = length(p), edge = max(abs(p.x), abs(p.y)), run = abs(p.x) > abs(p.y) ? p.y : p.x, wob = 0.03 * sin(run * 5.0) + 0.02 * sin(edge * 9.0);
      float ring = abs(edge - 4.24 + wob) / 0.21, arm = abs(run + 0.05 * sin(edge * 7.0)) / 0.2; if (edge > 4.3) arm = 9.0; float moat = abs(r - 2.98) / 0.22;
      float pool = length(abs(p) - 4.02) / 0.62; ring = min(ring, pool); float side = min(min(ring, arm), moat); if (side > 1.0) discard; vec2 flow = side == ring ? vec2(edge, run * sign(p.x * p.y + 0.001) + 9.0) : side == arm ? vec2(run, edge) : vec2(r, atan(p.y, p.x) * 3.0);
      gl_FragColor = water(vec2(flow.x * 1.5, flow.y * 2.6), 0.12, side, 1.0 - side * side, vW); ${OUT}\n }`,
    }),
  )
  // Bụi nước bay quanh cột thác.
  const from: number[] = [],
    who: number[] = []
  for (let i = 0; i < 260; i++) {
    const [sx, sz] = CORNERS[i % 4]!
    from.push(sx * (LIP + 0.1 + 1.1 * next()), -0.5, sz * (LIP + 0.1 + 1.1 * next()))
    who.push(next())
  }
  const dust = new BufferGeometry()
  dust.setAttribute('position', new Float32BufferAttribute(from, 3))
  dust.setAttribute('aSeed', new Float32BufferAttribute(who, 1))
  const mist = late(
    new Points(
      dust,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { ...uniforms, ...lens },
        vertexShader: `attribute float aSeed; varying float vA; uniform float uTime, uPixels, uFocus, uFall; void main() { float f = fract(aSeed + uTime * 0.09); vec3 p = position; p.y -= 26.0 * f * f + 1.5 * f; p.xz *= 1.0 + 0.16 * f; vA = sin(f * 3.1416) * smoothstep(0.3, 0.9, uFall); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = uPixels * (0.6 + 2.6 * f) * uFocus / gl_Position.w; }`,
        fragmentShader:
          'varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.55, 0.8, 0.95) * smoothstep(1.0, 0.0, r) * vA * 0.11, 1.0); }',
      }),
    ),
  )
  pond.renderOrder = 4
  mist.renderOrder = 9
  return [pond, ...brooks({ ...uniforms, ...lens }, OUT).map(late), mist, ...rubble()]
}
const lens = { uPixels: { value: 30 }, uFocus: { value: 200 }, uFall: { value: 0 } }
/** Đá vỡ ở bốn góc: hòn to rơi xuống lúc nứt, hòn nhỏ ở lại lơ lửng quanh ô mây. */
const chips = { list: [] as { x: number; y: number; z: number; size: number; stay: boolean; k: number; bank?: boolean }[], mesh: null as InstancedMesh | null }
function rubble() {
  const g = new IcosahedronGeometry(1, 2),
    p = g.attributes.position as BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      k = 1 + 0.22 * sin(x * 4 + y * 3) + 0.18 * sin(z * 5 - x * 2)
    p.setXYZ(i, x * k, min(0.45, y * k), z * k)
  }
  g.computeVertexNormals()
  const c: number[] = [],
    n = g.attributes.normal!
  for (let i = 0; i < p.count; i++) {
    const top = smooth(0.35, 0.8, n.getY(i))
    c.push(0.27 - 0.1 * top, 0.27 - 0.01 * top, 0.35 - 0.16 * top)
  }
  g.setAttribute('color', new Float32BufferAttribute(c, 3))
  chips.list = []
  for (const [sx, sz] of CORNERS)
    for (let k = 0; k < 20; k++) {
      const stay = k < 9
      chips.list.push({
        x: sx * (stay ? 4.95 + 3.4 * next() : 4.7 + 3.2 * next()),
        y: stay ? -1.1 - 2.4 * next() : -0.5 - next(),
        z: sz * (stay ? 4.95 + 3.4 * next() : 4.7 + 3.2 * next()),
        size: stay ? 0.1 + 0.2 * next() : 0.35 + 0.6 * next(),
        stay,
        k: next() * 6,
      })
    }
  chips.list.push(...bankStones)
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, emissive: '#2a2c48', emissiveIntensity: 0.8 })
  chips.mesh = late(new InstancedMesh(g, mat, chips.list.length))
  return [chips.mesh]
}
function tumble(time: number) {
  const s = show.phase === 'len' ? max(0, show.t - 17.5) : 99,
    m = new Matrix4()
  chips.list.forEach((c, i) => {
    const drop = c.stay ? 0 : 4.2 * max(0, s - 0.12 * c.k * 0.6) ** 2,
      turn = c.bank ? c.k : c.stay ? time * 0.12 + c.k : s * 1.5 + c.k
    chips.mesh!.setMatrixAt(
      i,
      m.compose(
        at.set(c.x, c.y - drop + (c.stay && !c.bank ? 0.08 * sin(time * 0.9 + c.k) : 0), c.z),
        q.setFromEuler(e.set(c.stay ? 0 : turn * 0.7, turn, 0, 'YXZ')),
        one.setScalar(max(0.0001, c.size * (1 - smooth(4.2, 7.2, drop - c.y)))),
      ),
    )
  })
  chips.mesh!.instanceMatrix.needsUpdate = true
}

export const Garden = memo(function Garden() {
  const [v] = useState(() => {
    seed = 41
    const life = animals(),
      all = new Group().add(...flowers(), ...trees(), ...life.list, ...rivers())
    all.traverse((o) => {
      o.raycast = () => {}
      o.frustumCulled = false
    })
    return { all, life, contact: null as Texture | null, gone: false, split: null as boolean | null }
  })
  useFrame(({ camera, gl }) => {
    v.all.visible = wipe.x > -14
    lens.uPixels.value = (camera as OrthographicCamera).zoom * gl.getPixelRatio()
    lens.uFocus.value = (camera.userData.far as number) ?? 200
    if (v.all.visible) v.life.move(shared.uTime.value)
    lens.uFall.value = show.fall
    const split = show.vo > 0
    if (split !== v.split) {
      v.split = split
      v.all.traverse((o) => {
        if (o.userData.late) o.visible = split
      })
    }
    if (split) tumble(shared.uTime.value)
    // Phố lặn xuống lòng đất nhường chỗ cho vườn, cùng lúc bỏ vệt bóng của nhà in trên cỏ.
    const k = smooth(-9, 14, wipe.x),
      gone = k >= 1
    for (const o of town.list) {
      o.position.y = (o.userData.y ??= o.position.y) - 1.9 * k
      o.visible = !gone
    }
    town.gone = k > 0.5
    if (gone && shared.tContact.value !== WHITE) {
      v.contact = shared.tContact.value
      shared.tContact.value = WHITE
    } else if (!gone && v.contact) {
      shared.tContact.value = v.contact
      v.contact = null
    }
    if (gone !== v.gone) {
      v.gone = gone
      moved()
    }
  })
  return <primitive object={v.all} />
})

/* ---------- Ổ ấp và quả trứng rồng ---------- */
/** Quả trứng: đầu nhọn ở trên, vảy viền vàng, bên trong có mạch sáng đập như tim. */
/** Vỏ trứng chia thành mảnh: nứt theo mép mảnh, nở thì mảnh trên văng ra, nửa dưới ở lại thành cái chén. */
const crackU = { uCrack: { value: 0 }, uShell: { value: 0 }, uHot: { value: 0 } }
function egg() {
  const N = 40,
    HIGH = 1.95,
    profile = Array.from({ length: N + 1 }, (_, i) => {
      const t = (i / N) * PI,
        y = -cos(t)
      return new Vector2(max(0.0001, 0.74 * sin(t) * (1 - 0.17 * y)), (y * 0.5 + 0.5) * HIGH)
    })
  const g = new LatheGeometry(profile, 56).toNonIndexed(),
    m = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.22, metalness: 0.25, envMapIntensity: 0.8, side: DoubleSide })
  // Mỗi tam giác thuộc mảnh có tâm gần nó nhất.
  let r = 11
  const f = () => (r = (r * 16807) % 2147483647) / 2147483647,
    p = g.attributes.position!,
    T = p.count / 3,
    seeds: Vector3[] = Array.from({ length: 34 }, () => {
      const a = f() * TAU,
        y = 0.08 + 0.9 * f(),
        w = 0.74 * Math.sqrt(max(0, 1 - (y * 2 - 1) ** 2))
      return new Vector3(cos(a) * w, y * HIGH, sin(a) * w)
    })
  const v = (i: number) => new Vector3().fromBufferAttribute(p, i),
    cell = new Int16Array(T),
    side = new Map<string, number[]>(),
    name = (a: Vector3, b: Vector3) =>
      [a, b]
        .map((q) =>
          q
            .toArray()
            .map((x) => Math.round(x * 2000))
            .join(),
        )
        .sort()
        .join('|')
  for (let t = 0; t < T; t++) {
    const c = v(t * 3)
      .add(v(t * 3 + 1))
      .add(v(t * 3 + 2))
      .divideScalar(3)
    let best = 9
    seeds.forEach((q, k) => {
      const d = q.distanceTo(c) + 0.05 * sin(c.x * 21 + c.y * 17) * sin(c.z * 19)
      if (d < best) {
        best = d
        cell[t] = k
      }
    })
    for (let k = 0; k < 3; k++) {
      const n = name(v(t * 3 + ((k + 1) % 3)), v(t * 3 + ((k + 2) % 3)))
      side.set(n, [...(side.get(n) ?? []), t])
    }
  }
  const bary = new Float32Array(T * 9),
    rim = new Float32Array(T * 9),
    home = new Float32Array(T * 12)
  for (let t = 0; t < T; t++) {
    const c = v(t * 3)
        .add(v(t * 3 + 1))
        .add(v(t * 3 + 2))
        .divideScalar(3),
      off = abs(((atan2(c.z, c.x) - 1.55 + 3 * PI) % TAU) - PI),
      order = off < 0.62 && c.y > 0.7 ? 1 : off < 1.35 && c.y > 0.45 ? 2 : 3,
      q = seeds[cell[t]!]!
    const edges = [0, 1, 2].map((k) => {
      const pair = side.get(name(v(t * 3 + ((k + 1) % 3)), v(t * 3 + ((k + 2) % 3))))!
      return pair.length > 1 && cell[pair[0]!] !== cell[pair[1]!] ? order : 0
    })
    for (let k = 0; k < 3; k++) {
      bary[(t * 3 + k) * 3 + k] = 1
      rim.set(edges, (t * 3 + k) * 3)
      home.set([q.x, q.y, q.z, (cell[t]! * 0.618) % 1], (t * 3 + k) * 4)
    }
  }
  g.setAttribute('aBary', new BufferAttribute(bary, 3))
  g.setAttribute('aRim', new BufferAttribute(rim, 3))
  g.setAttribute('aHome', new BufferAttribute(home, 4))
  m.defines!.USE_UV = ''
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.uTime
    Object.assign(s.uniforms, crackU)
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vEgg; varying vec3 vBary, vRim; attribute vec3 aBary, aRim; attribute vec4 aHome; uniform float uShell;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vEgg = uv; vBary = aBary; vRim = aRim;
if (uShell > 0.0 && aHome.y > 0.72 + 0.3 * aHome.w) { float t = uShell, a = t * (4.0 + 7.0 * aHome.w), c = cos(a), z = sin(a); vec3 q = transformed - aHome.xyz; q.xy = mat2(c, z, -z, c) * q.xy; q.yz = mat2(c, -z, z, c) * q.yz; vec3 d = normalize(vec3(aHome.x, 0.25, aHome.z) + 0.001); transformed = aHome.xyz + q * smoothstep(2.6, 1.6, t) + d * t * (2.6 + 2.4 * aHome.w) + vec3(0.0, t * (3.4 + 2.4 * aHome.w) - 4.4 * t * t, 0.0); }`,
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vEgg; varying vec3 vBary, vRim;\nuniform float uTime, uCrack, uShell, uHot;\nfloat rimE, coreE, heart, split;',
      )
      .replace(
        '#include <map_fragment>',
        `float wide = max(0.25, sin(vEgg.y * 3.1416));
        rimE = 0.0; coreE = 0.0; float best = -1.0;
        for (int k = 0; k < 2; k++) { float row = floor(vEgg.y * 13.0) + float(k), odd = mod(row, 2.0) * 0.5; vec2 c = vec2(fract(vEgg.x * 14.0 + odd) - 0.5, row - vEgg.y * 13.0); float d = length(vec2(c.x * 1.75, c.y * 0.92)); if (d < 1.0 && best < 0.0) { best = d; rimE = smoothstep(0.8, 0.95, d); coreE = 1.0 - d; } }
        heart = pow(0.5 + 0.5 * sin(uTime * 2.1), 3.0) * 0.6 + pow(0.5 + 0.5 * sin(uTime * 2.1 - 0.9), 6.0) * 0.4;
        vec3 shell = mix(vec3(0.02, 0.07, 0.50), vec3(0.26, 0.04, 0.55), vEgg.y) * (0.45 + 0.7 * coreE); diffuseColor.rgb = mix(shell, vec3(1.0, 0.66, 0.2), rimE);
        // Vết nứt chạy theo mép mảnh, từ phía trước lan ra khắp vỏ.
        split = 0.0; for (int k = 0; k < 3; k++) { float o = vRim[k]; if (o > 0.5) split = max(split, smoothstep(0.42, 0.16, vBary[k]) * smoothstep(o - 1.0, o - 0.4, uCrack)); }
        float bark = split; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.0, 0.03), bark); if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.75, 0.55, 0.62);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        'if (gl_FrontFacing) totalEmissiveRadiance += (vec3(0.08, 0.42, 1.0) * coreE * coreE * (0.3 + 1.2 * heart) + vec3(1.0, 0.55, 0.15) * (rimE * 0.3 + smoothstep(0.55, 0.0, vEgg.y) * (0.25 + 0.6 * heart))) * (1.0 - split); totalEmissiveRadiance += vec3(2.6, 1.35, 0.32) * smoothstep(0.35, 1.0, split) * (0.7 + 0.5 * heart + 2.0 * uHot) + vec3(1.0, 0.5, 0.9) * uHot * 0.35;',
      )
  }
  return new Mesh(g, m)
}
/** Trứng lắc mỗi khi vừa nứt, và rung bần bật trước lúc nở. */
export function stirEgg(shell: Object3D) {
  const t = shared.uTime.value,
    soon = kid.no > 0 && !kid.born ? smooth(0.2, BURST_AT, kid.no) : 0,
    k = 0.09 * (kid.cracks - kid.crack) + 0.075 * soon
  crackU.uCrack.value = kid.crack
  crackU.uShell.value = kid.born ? min(3, kid.shell) : 0
  crackU.uHot.value = soon * soon
  shell.rotation.set(k * sin(t * 31), 0, k * sin(t * 37 + 1))
  shell.position.y = NEST_TOP - 0.02 + 0.06 * soon * abs(sin(t * 17))
}
export function nest() {
  const all = new Group(),
    rock = new MeshStandardMaterial({ color: '#a89fb4', roughness: 0.8, emissive: '#2a2050', emissiveIntensity: 0.25 }),
    moss = new MeshStandardMaterial({ color: '#2c8a63', roughness: 0.95, emissive: '#0c4a3a', emissiveIntensity: 0.35 }),
    gold = new MeshStandardMaterial({ color: '#ffb02e', roughness: 0.28, metalness: 0.9, emissive: '#7a3f00', emissiveIntensity: 0.5, envMapIntensity: 1.3 }),
    twig = new MeshStandardMaterial({ color: '#b58a52', roughness: 0.75, emissive: '#5a2c08', emissiveIntensity: 0.4 })
  const add = (g: BufferGeometry, m: MeshStandardMaterial) => {
    const x = new Mesh(g, m)
    x.castShadow = x.receiveShadow = true
    all.add(x)
  }
  // Gò rêu tròn, bệ đá thấp loe ra như gốc cây.
  add(join([new CylinderGeometry(2.72, 2.86, 0.3, 64).translate(0, -0.08, 0)]), moss)
  const foot = new LatheGeometry(
      [
        [1.25, 0.05],
        [0.98, 0.16],
        [0.74, 0.34],
        [0.68, 0.52],
        [0.8, 0.7],
        [1.0, 0.82],
        [0.95, 0.88],
        [0, 0.88],
      ].map(([x, y]) => new Vector2(x, y * (NEST_TOP / 0.88))),
      64,
    ),
    p = foot.attributes.position as BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const a = atan2(p.getZ(i), p.getX(i)),
      k = 1 + 0.06 * sin(a * 9) * (p.getY(i) < 0.75 ? 1 : 0)
    p.setX(i, p.getX(i) * k)
    p.setZ(i, p.getZ(i) * k)
  }
  foot.computeVertexNormals()
  add(foot, rock)
  add(
    join([
      new TorusGeometry(0.97, 0.05, 8, 56).rotateX(PI / 2).translate(0, NEST_TOP - 0.04, 0),
      new TorusGeometry(2.76, 0.035, 8, 72).rotateX(PI / 2).translate(0, 0.08, 0),
    ]),
    gold,
  )
  // Tổ bện bằng cành vàng ôm chân trứng.
  let r = 7
  const f = () => (r = (r * 16807) % 2147483647) / 2147483647,
    twigs: BufferGeometry[] = []
  for (let k = 0; k < 30; k++) {
    const a = f() * TAU,
      span = 1.1 + f(),
      base = 0.68 + 0.3 * f(),
      y = NEST_TOP + 0.02 + (0.36 * (base - 0.68)) / 0.3 + 0.08 * f(),
      tilt = (f() - 0.5) * 0.3
    twigs.push(
      new TubeGeometry(
        new CatmullRomCurve3(
          Array.from({ length: 6 }, (_, j) => {
            const t = a + span * (j / 5)
            return new Vector3(cos(t) * (base + 0.05 * sin(j * 2 + k)), y + tilt * (j / 5 - 0.5), sin(t) * (base + 0.05 * sin(j * 2 + k)))
          }),
        ),
        12,
        0.028 + 0.02 * f(),
        5,
      ),
    )
  }
  add(join(twigs), twig)
  const shell = egg()
  shell.name = 'trung'
  shell.position.y = NEST_TOP - 0.02
  shell.castShadow = true
  all.add(shell)
  // Hơi ấm tỏa từ tổ.
  const warm = new Mesh(
    new SphereGeometry(1, 24, 16),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: shared.uTime },
      vertexShader:
        'varying float v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); v = pow(max(0.0, dot(normalize(normalMatrix * normal), normalize(-p.xyz))), 2.5); gl_Position = projectionMatrix * p; }',
      fragmentShader:
        'varying float v; uniform float uTime; void main() { gl_FragColor = vec4(vec3(1.0, 0.6, 0.25) * v * (0.16 + 0.12 * pow(0.5 + 0.5 * sin(uTime * 2.1), 3.0)), 1.0); }',
    }),
  )
  warm.position.y = NEST_TOP + 0.75
  warm.scale.set(1.7, 1.6, 1.7)
  warm.renderOrder = 10
  warm.name = 'am'
  all.add(warm)
  all.traverse((x) => {
    x.raycast = () => {}
    x.frustumCulled = false
  })
  all.visible = false
  return all
}
