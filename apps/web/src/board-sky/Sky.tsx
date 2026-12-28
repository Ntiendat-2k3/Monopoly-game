import { memo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  SRGBColorSpace,
  ShaderMaterial,
  TorusGeometry,
  type Material,
  type OrthographicCamera,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { moved } from '../board/rest'
import { ringMesh } from '../board-v2/rings'
import { rayTo } from '../board-v2/shore'
import { UNDERWATER_GLSL, shared, texture } from '../board-v2/shared'
import { DEPTHS, rockAt } from './flight'
import { TOWARD } from '../board-v2/holy'
import { look } from './look'
import { shoreAt, soil, wallAt } from './isle'
import { kid } from './kid'
import { nest, stirEgg } from './Garden'
import { holy as holyMaterial, town } from '../board-v2/holy'
import { sea, show, smooth } from './show'

const { sin, cos, max, min, PI } = Math
const quiet = (o: { raycast: unknown }) => {
  o.raycast = () => {}
}

/* ---------- Đá dưới bụng đảo, nước chảy ở mép ---------- */
function rock() {
  const rings = [
    (a: number) => rayTo(a, 0.22),
    (a: number) => rayTo(a, 0.7),
    ...DEPTHS.slice(0, -1).map(
      ([y], j) =>
        (a: number) =>
          rockAt(a, y) * (1 + 0.05 * sin(a * 7 + j * 1.3) + 0.04 * sin(a * 17 + j * 2.1) + 0.03 * sin(a * 29 - j)),
    ),
    () => 0.02,
  ]
  const shape = ringMesh(rings, (x, z, j) => {
    const a = Math.atan2(z, x)
    if (j < 2) return j ? -0.72 : -0.42
    const y = DEPTHS[j - 2]![0]
    return y - 0.45 + (j > 3 ? 0.42 * sin(a * 6 + j) + 0.3 * sin(a * 13 + j * 2.2) + 0.2 * sin(a * 23 - j) : 0)
  })
  // Vách của đảo đã vỡ góc: bám theo đường bờ mới, càng xuống sâu càng thu vào.
  const jag = (a: number, j: number) => 1 + 0.05 * sin(a * 7 + j * 1.3) + 0.04 * sin(a * 17 + j * 2.1) + 0.03 * sin(a * 29 - j),
    split = ringMesh(
      [
        shoreAt,
        (a) => shoreAt(a) + 0.03,
        ...DEPTHS.slice(0, -1).map(
          ([y], j) =>
            (a: number) =>
              min(
                shoreAt(a) + 0.02 - 0.2 * j,
                max(wallAt(a), wallAt(a) + (shoreAt(a) - wallAt(a)) * (0.94 - 0.42 * j)) + 0.12 - 0.05 * j,
                rockAt(a, y) * jag(a, j) * (wallAt(a) / rayTo(a, 0) + (1 - wallAt(a) / rayTo(a, 0)) * 0.1 * j) + (j < 2 ? 9 : 0),
              ),
        ),
        () => 0.3,
      ],
      (x, z, j) => {
        const a = Math.atan2(z, x)
        if (j < 2) return soil(x, z) - 0.3 * j
        return (
          DEPTHS[j - 2]![0] - 0.25 + min(1, (x * x + z * z) / 6) * (j > 3 ? 0.42 * sin(a * 6 + j) + 0.3 * sin(a * 13 + j * 2.2) + 0.2 * sin(a * 23 - j) : 0)
        )
      },
    )
  const plaza = (a: number) => 4.4 / max(Math.abs(cos(a)), Math.abs(sin(a))),
    land = ringMesh(
      [
        () => 2.3,
        plaza,
        ...[0.2, 0.4, 0.6, 0.75, 0.88, 1].map((k) => (a: number) => {
          const p = min(plaza(a), shoreAt(a) - 0.05)
          return p + (shoreAt(a) - p) * k
        }),
      ],
      (x, z) => soil(x, z),
    )
  const mat = holyMaterial(new MeshStandardMaterial({ side: DoubleSide, roughness: 0.93, transparent: true }))
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { tRock: { value: texture('da_d') }, tRockN: { value: texture('da_n') } })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;')
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vAt;\nuniform sampler2D tRock, tRockN, tFoam;\nuniform float uTime;\n${UNDERWATER_GLSL}\nfloat vein;`,
      )
      .replace(
        '#include <map_fragment>',
        `float a = atan(vAt.z, vAt.x); vec2 q = vec2(a * 1.5, vAt.y * 0.2);
        vec3 stone = mix(texture2D(tRock, q).rgb, texture2D(tRock, vAt.xz * 0.16).rgb, smoothstep(0.75, 0.95, abs(normalize(cross(dFdx(vAt), dFdy(vAt))).y)));
        float n = texture2D(tFoam, q * 0.35).g, lay = 0.5 + 0.5 * sin(vAt.y * 7.0 + n * 7.0);
        diffuseColor.rgb = stone * mix(vec3(1.5, 1.2, 0.98), vec3(2.6, 2.15, 1.65), lay) * (0.65 + 0.7 * n);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.24, 0.07) * (0.6 + n), smoothstep(-2.6 - 2.4 * n, -0.7, vAt.y) * smoothstep(0.38, 0.62, n) * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.53, 0.36) * (0.75 + 0.4 * n), smoothstep(-0.95, -0.6, vAt.y));
        vein = smoothstep(0.035, 0.0, abs(texture2D(tFoam, q * 0.22 + 0.4).g - 0.5)) * smoothstep(-1.8, -3.4, vAt.y);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.17, 0.26) * smoothstep(-2.5, -6.0, vAt.y) + vec3(0.10, 0.72, 0.95) * vein * (0.9 + 0.5 * sin(uTime * 1.6 + vAt.y * 1.5));',
      )
      .replace(
        '#include <tonemapping_fragment>',
        'gl_FragColor.rgb = underwater(gl_FragColor.rgb, vAt);\ngl_FragColor.a = 1.0 - smoothstep(0.7, 2.1, uSea - vAt.y);\n#include <tonemapping_fragment>',
      )
  }
  return { shape, split, land, mat }
}
const pour = { uPour: { value: 0 } }
function falls() {
  const shape = ringMesh(
    [(a) => rayTo(a, 0.62), (a) => rayTo(a, 0.95), (a) => rayTo(a, 1.02), (a) => rayTo(a, 0.95)],
    (_x, _z, j) => [-0.62, -1.2, -4, -8.5][j]!,
  )
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { ...shared, ...pour },
    vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 at; uniform sampler2D tFoam; uniform float uTime, uPour, uSea;
      void main() { float a = atan(at.z, at.x) * 5.0; float n = texture2D(tFoam, vec2(a * 0.9, at.y * 0.09 + uTime * 0.55)).r, g = texture2D(tFoam, vec2(a * 0.21, 0.3)).g, k = texture2D(tFoam, vec2(a * 2.3, at.y * 0.05 + uTime * 0.8)).g;
        float alpha = smoothstep(0.62 - 0.55 * uPour, 1.0 - 0.3 * uPour, g * 0.6 + n * 0.35 + k * 0.25) * smoothstep(-8.5, -1.5, at.y) * uPour * step(uSea, at.y);
        gl_FragColor = vec4(vec3(0.82, 0.93, 1.0) * 1.15, alpha * 0.85);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return { shape, mat }
}

/* ---------- Mây: nhiều lớp mỏng chồng lên nhau thành khối bồng ---------- */
const cloud = {
  uThick: { value: 0 },
  uShow: { value: 0 },
  uHoly: { value: 0 },
  uStyle: { value: 0 },
  uLow: look.cloudLow,
  uHigh: look.cloudHigh,
  uGapLow: look.gapLow,
  uGapHigh: look.gapHigh,
}
/** Mười hai lớp mây vẽ thành ba tấm, mỗi tấm tính bốn lớp trong một lần tô: vẽ rời từng lớp thì điện thoại phải tô cả màn hình mười hai lượt (CN-17/AC-28). */
const LAYERS = 12,
  SLABS = 3,
  EACH = LAYERS / SLABS,
  /** Hai lớp cách nhau bao xa. */
  APART = 0.2
function clouds() {
  const position: number[] = [],
    layer: number[] = [],
    index: number[] = []
  for (let i = 0; i < SLABS; i++) {
    const n = i * 4
    for (const [x, z] of [
      [-1600, -1600],
      [1600, -1600],
      [1600, 1600],
      [-1600, 1600],
    ]) {
      // Tấm nằm ở lớp trên cùng của nó: nhìn từ trên xuống thì gặp lớp đó trước.
      position.push(x!, (i * EACH + EACH - 1) * APART, z!)
      layer.push(i * EACH)
    }
    index.push(n, n + 2, n + 1, n, n + 3, n + 2)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('aLayer', new Float32BufferAttribute(layer, 1))
  g.setIndex(index)
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { ...shared, ...cloud },
    vertexShader:
      'attribute float aLayer; varying float vL; varying vec3 vW; void main() { vL = aLayer; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying float vL; varying vec3 vW; uniform sampler2D tFoam; uniform float uTime, uThick, uShow, uHoly, uNear, uReachAir; uniform vec3 uSunFrom, uAir, uLow, uHigh, uGapLow, uGapHigh; uniform float uStyle; uniform vec2 uWay;
      float soft = 0.0;
      float wide(vec2 p) { return texture2D(tFoam, p * 0.0125, soft).g * 0.6 + texture2D(tFoam, p * 0.036 + 0.31, soft).g * 0.26; }
      float need(float l) { return 0.5 + 0.2 * l * l + 0.05 * (1.0 - l) * (1.0 - l) - uThick * 0.5; }
      void main() {
        // Xuống mỗi lớp thì tia nhìn lệch đi chừng này.
        vec3 look = vW - cameraPosition;
        vec2 slip = look.xz / look.y * ${APART.toFixed(1)}, top = vW.xz - uWay + uTime * vec2(0.22, 0.09), low = top - slip * ${(EACH - 1).toFixed(1)};
        // Nhìn là là sát chân trời thì các lớp cách nhau xa: đọc ảnh nhòe hơn cho khỏi thành sọc.
        soft = clamp(length(slip) * 0.8 - 0.4, 0.0, 3.0);
        float far = clamp((length(look) - uNear) / uReachAir, 0.0, 1.0);
        far = 1.0 - (1.0 - far) * (1.0 - far);
        // Mây to thì hai lớp sát nhau gần như một: chỉ đọc ở lớp trên cùng và dưới cùng của tấm.
        float nTop = wide(top), nLow = wide(low), first = floor(vL + 0.5);
        if (first > 0.0 && far <= 0.0 && max(nTop, nLow) + 0.17 <= need(first / ${(LAYERS - 1).toFixed(1)})) discard;
        vec2 mid = (top + low) * 0.5;
        float lit = texture2D(tFoam, (mid + uSunFrom.xz * 1.6) * 0.036 + 0.31).g * 0.4 + texture2D(tFoam, (mid + uSunFrom.xz * 3.0) * 0.0125).g * 0.6;
        vec3 sum = vec3(0.0);
        float left = 1.0;
        for (int i = 0; i < ${EACH}; i++) {
          float down = float(i), l = (first + ${(EACH - 1).toFixed(1)} - down) / ${(LAYERS - 1).toFixed(1)}, y = vW.y - down * ${APART.toFixed(1)};
          vec2 p = top - slip * down;
          float n = mix(nTop, nLow, down / ${(EACH - 1).toFixed(1)}) + texture2D(tFoam, p * 0.075 + vec2(l * 0.11, l * 0.07), soft).g * 0.17;
          float hump = mix(1.0 - (l - 0.35) * (l - 0.35) * 1.4, 1.0, 0.7), rim = need(l);
          float a = smoothstep(rim, rim + 0.14, n) * mix(0.42, 0.5, l);
          vec3 c = mix(vec3(0.40, 0.58, 0.86), vec3(1.9, 1.9, 1.88), clamp(0.12 + l * 1.05 + (0.5 - lit) * 1.3 + uThick * 0.4, 0.0, 1.0)) * hump;
          float glow = clamp(0.1 + l * 0.95 + (0.5 - lit) * 1.5, 0.0, 1.0);
          c = mix(c, mix(vec3(0.60, 0.70, 0.95), vec3(2.6, 2.36, 1.95), glow) * hump, uHoly * (1.0 - uStyle));
          c = mix(c, mix(uLow, uHigh, glow) * hump, uStyle);
          if (l < 0.01) { float gap = smoothstep(0.3, 0.75, n); c = mix(c, mix(mix(vec3(0.05, 0.27, 0.66), vec3(0.42, 0.74, 1.05), gap), mix(uGapLow, uGapHigh, gap), uStyle), uHoly); a = max(a, uHoly * 0.96); }
          // Bóng của đảo in lên mây.
          vec2 s = vW.xz - slip * down + uSunFrom.xz / uSunFrom.y * (y + 1.0);
          c *= 1.0 - 0.38 * smoothstep(12.0, 6.5, length(s)) * step(y, -2.0);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          a = mix(a * uShow, uShow, far);
          sum += mix(gl_FragColor.rgb, uAir, far) * a * left;
          left *= 1.0 - a;
        }
        if (left > 0.999) discard;
        gl_FragColor = vec4(sum / (1.0 - left), 1.0 - left);
      }`,
  })
  return { g, mat }
}

/* ---------- Nước bắn: hồ vỡ tung lúc rồng trồi lên ---------- */
const spray = { uPixels: { value: 30 }, uFocus: { value: 200 }, uBurst: { value: -99 } }
function drops() {
  const COUNT = 700,
    from: number[] = [],
    to: number[] = []
  for (let j = 0; j < COUNT; j++) {
    const f = (n: number) => {
        const x = sin(j * n) * 43758.5453
        return x - Math.floor(x)
      },
      b = f(12.9898) * 2 * PI,
      k = f(78.233) ** 0.5
    from.push(cos(b) * 1.9 * k, -0.1, sin(b) * 1.9 * k)
    to.push(cos(b) * 3.4 * k, 6 + 8 * f(37.719), sin(b) * 3.4 * k)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(from, 3))
  g.setAttribute('aGo', new Float32BufferAttribute(to, 3))
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...shared, ...spray },
    vertexShader: `attribute vec3 aGo; uniform float uTime, uPixels, uBurst, uFocus; varying float vA;
      void main() { float t = uTime - uBurst; vec3 p = position + aGo * t; p.y -= 6.5 * t * t; vA = step(0.0, t) * smoothstep(2.0, 0.3, t) * step(-0.4, p.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = vA > 0.0 ? uPixels * (0.2 + 0.42 * t) * uFocus / gl_Position.w : 0.0; }`,
    fragmentShader:
      'varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.8, 0.93, 1.0) * smoothstep(1.0, 0.0, r) * vA * 0.5, 1.0); }',
  })
  const p = new Points(g, mat)
  p.frustumCulled = false
  p.renderOrder = 7
  quiet(p)
  return p
}

/* ---------- Bụi vàng bay lên và các cột nắng trên đảo thánh quang ---------- */
const holy = { uHoly: { value: 0 }, uRay: look.ray }
function motes() {
  const at: number[] = [],
    seed: number[] = []
  for (let j = 0; j < 420; j++) {
    const a = j * 2.39996,
      r = 17 * ((j * 0.618) % 1) ** 0.5
    at.push(cos(a) * r, 0, sin(a) * r)
    seed.push((j * 0.7548) % 1)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(at, 3))
  g.setAttribute('aSeed', new Float32BufferAttribute(seed, 1))
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...shared, ...spray, ...holy },
    vertexShader: `attribute float aSeed; uniform float uTime, uPixels, uHoly, uFocus; varying float vA;
      void main() { float f = fract(aSeed + uTime * (0.035 + 0.03 * aSeed)); vec3 p = position; p.y = -4.0 + 15.0 * f; p.x += 0.6 * sin(uTime * 0.5 + aSeed * 40.0); p.z += 0.6 * cos(uTime * 0.4 + aSeed * 60.0);
        vA = uHoly * smoothstep(0.0, 0.15, f) * smoothstep(1.0, 0.7, f) * (0.55 + 0.45 * sin(uTime * 2.0 + aSeed * 90.0));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = uPixels * (0.12 + 0.16 * aSeed) * uFocus / gl_Position.w; }`,
    fragmentShader:
      'varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.76, 0.32) * (smoothstep(1.0, 0.0, r) * 0.5 + smoothstep(0.35, 0.0, r)) * vA * 0.9, 1.0); }',
  })
  const p = new Points(g, mat)
  p.frustumCulled = false
  p.renderOrder = 10
  quiet(p)
  return p
}
function shafts() {
  const parts = [
    [-9, -6, 2.6],
    [-3, -11, 3.4],
    [4.5, -9, 2.2],
    [9, -9, 4.2],
    [11, 1, 2.4],
    [-11, 3, 2.8],
  ].map(([x, z, w], i) => {
    const g = new PlaneGeometry(w!, 26)
    g.translate(0, 9, 0)
    g.rotateY(Math.atan2(TOWARD.x, TOWARD.z))
    g.translate(x!, 0, z!)
    g.setAttribute('aWho', new Float32BufferAttribute(new Array(4).fill(i), 1))
    return g
  })
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { ...shared, ...holy },
    vertexShader:
      'attribute float aWho; varying vec2 v; varying float w; void main() { v = uv; w = aWho; vec3 p = position; p.x -= (p.y + 4.0) * 0.22; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader:
      'varying vec2 v; varying float w; uniform vec3 uRay; uniform float uTime, uHoly; void main() { float x = abs(v.x - 0.5) * 2.0; float a = pow(1.0 - x, 1.6) * smoothstep(0.0, 0.35, v.y) * smoothstep(1.0, 0.6, v.y) * (0.6 + 0.4 * sin(uTime * 0.4 + w * 2.1)); gl_FragColor = vec4(uRay * a * uHoly * 0.075, 1.0); }',
  })
  const m = new Mesh(mergeGeometries(parts), mat)
  m.frustumCulled = false
  m.renderOrder = 10
  quiet(m)
  return m
}

/* ---------- Đá trắng và vàng của trời ---------- */
const LAMP = new MeshBasicMaterial({ color: '#ffedb5', toneMapped: false })
type Heap = Map<Material, BufferGeometry[]>
const put = (heap: Heap, m: Material, g: BufferGeometry, x = 0, y = 0, z = 0) => {
  const f = g.index ? g.toNonIndexed() : g
  f.translate(x, y, z)
  const list = heap.get(m) ?? []
  list.push(f)
  heap.set(m, list)
}
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d)
const rod = (top: number, low: number, h: number, sides = 24) => new CylinderGeometry(top, low, h, sides)
const ring = (r: number, t: number, sides = 48) => new TorusGeometry(r, t, 8, sides).rotateX(PI / 2)
function melt(heap: Heap, shadows = false) {
  const g = new Group()
  for (const [m, list] of heap) {
    const mesh = new Mesh(mergeGeometries(list), m)
    mesh.castShadow = shadows
    mesh.receiveShadow = shadows
    mesh.frustumCulled = false
    quiet(mesh)
    g.add(mesh)
  }
  return g
}
/** Mái cong: giữa phẳng, hai đầu vểnh lên. */
function roof(wide: number, deep: number, high: number, curl: number) {
  const NX = Math.round(wide * 9),
    NZ = 10,
    p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (let i = 0; i <= NX; i++)
    for (let j = 0; j <= NZ; j++) {
      const u = (i / NX) * 2 - 1,
        v = (j / NZ) * 2 - 1,
        e = Math.abs(v)
      p.push(
        u * wide * 0.5 * (1 - 0.13 * (1 - e)),
        high * (1 - e) ** 1.5 + curl * Math.abs(u) ** 5 * (0.35 + 0.65 * e) + 0.1 * curl * e * e + 0.09 * Math.abs(sin(u * wide * 0.5 * 4.2)),
        v * deep * 0.5,
      )
      uv.push(u, v)
    }
  for (let i = 0; i < NX; i++)
    for (let j = 0; j < NZ; j++) {
      const a = i * (NZ + 1) + j
      index.push(a, a + 1, a + NZ + 1, a + 1, a + NZ + 2, a + NZ + 1)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/* ---------- Cổng trời ---------- */
/** Nửa bề rộng lòng cổng, độ cao xà, chân cổng; hai hàng cột cách nhau. */
const HALF = 14,
  BEAM = 16.6,
  BASE = -9,
  ROW = 3.4,
  GRAND = 1.5
const G_MARBLE = new MeshStandardMaterial({
  color: '#fff1d8',
  roughness: 0.5,
  metalness: 0.02,
  emissive: '#ffcf8a',
  emissiveIntensity: 0.1,
  vertexColors: true,
  envMapIntensity: 0.9,
})
const G_GOLD = new MeshStandardMaterial({
  color: '#ffb638',
  roughness: 0.27,
  metalness: 0.95,
  emissive: '#6a3600',
  emissiveIntensity: 0.35,
  envMapIntensity: 1.4,
  vertexColors: true,
})
const G_TILE = new MeshStandardMaterial({
  color: '#e08a1c',
  roughness: 0.3,
  metalness: 0.55,
  emissive: '#5c2400',
  emissiveIntensity: 0.25,
  side: DoubleSide,
  envMapIntensity: 1.3,
  vertexColors: true,
})
const G_RED = new MeshStandardMaterial({ color: '#a3201c', roughness: 0.42, metalness: 0.1, emissive: '#3c0503', emissiveIntensity: 0.4, vertexColors: true })
const G_JADE = new MeshStandardMaterial({ color: '#2f9c86', roughness: 0.3, metalness: 0.2, emissive: '#0c4a3e', emissiveIntensity: 0.5, vertexColors: true })
const G_ROCK = new MeshStandardMaterial({ roughness: 0.92, vertexColors: true })
/** Tối dần ở mặt dưới và khoảng ngay dưới mái, cho khối nổi lên. */
function shade(g: BufferGeometry, eaves: number[]) {
  const p = g.attributes.position!,
    n = g.attributes.normal!,
    c: number[] = []
  for (let i = 0; i < p.count; i++) {
    let k = 0.8 + 0.2 * n.getY(i)
    if (n.getY(i) < -0.4) k *= 0.55
    for (const e of eaves) {
      const d = e - p.getY(i)
      if (d > 0.1 && d < 4.5) k *= 0.62 + 0.38 * (d / 4.5)
    }
    k *= 0.75 + 0.25 * smooth(BASE, BASE + 9, p.getY(i))
    c.push(k, k * (0.94 + 0.06 * k), k * (0.86 + 0.14 * k))
  }
  g.setAttribute('color', new Float32BufferAttribute(c, 3))
  return g
}
function plaque() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#7d1420'
  g.fillRect(0, 0, 1024, 256)
  g.strokeStyle = '#ffcf5e'
  g.lineWidth = 18
  g.strokeRect(16, 16, 992, 224)
  g.lineWidth = 5
  g.strokeRect(38, 38, 948, 180)
  g.fillStyle = '#ffe08a'
  g.font = '700 158px Fredoka'
  g.textAlign = 'center'
  g.fillText('CỔNG TRỜI', 512, 186)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
function gate() {
  const h: Heap = new Map(),
    low: Heap = new Map(),
    tall = BEAM - BASE
  /** Hàng đấu củng: từng chồng gỗ loe ra đỡ mái. */
  const brackets = (x0: number, x1: number, y: number, step: number) => {
    const n = Math.round((x1 - x0) / step)
    for (let k = 0; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n
      for (const e of [-1, 1])
        for (let j = 0; j < 3; j++) {
          put(h, j % 2 ? G_GOLD : G_JADE, box(0.42 + 0.26 * j, 0.3, 0.75), x, y + 0.34 * j, e * (ROW + 0.55 + 0.5 * j))
        }
    }
  }
  const ridge = (wide: number, y: number, z = 0) => {
    put(h, G_GOLD, box(wide, 0.5, 0.6), 0, y, z)
    for (const e of [-1, 1])
      for (let j = 0; j < 7; j++) {
        const b = box(0.62 - j * 0.06, 0.62, 0.62 - j * 0.06)
        b.rotateZ(-e * j * 0.24)
        put(h, G_GOLD, b, e * (wide / 2 + 0.34 * j - 0.02 * j * j), y + 0.1 + 0.075 * j * j, z)
      }
  }
  for (const e of [-1, 1]) {
    for (const [x, r, top] of [
      [HALF, 1.05, BEAM + 1.4],
      [HALF + 6.4, 0.8, BEAM - 4.4],
    ] as const)
      for (const z of [-ROW, ROW]) {
        put(h, G_MARBLE, rod(r * 0.9, r, top - BASE, 36), e * x, (top + BASE) / 2, z)
        for (const y of [-2.2, 3.4, 9]) put(h, G_GOLD, ring(r * 1.0, 0.15), e * x, min(top - 1.4, y), z)
        put(h, G_GOLD, rod(r * 1.5, r * 0.92, 1.1), e * x, top - 0.55, z)
        put(h, G_MARBLE, rod(r * 1.35, r * 1.9, 0.8, 32), e * x, BASE + 5.4, z)
        put(h, G_GOLD, ring(r * 1.42, 0.16), e * x, BASE + 5.9, z)
        put(h, G_MARBLE, box(r * 4.2, 0.9, r * 4.2), e * x, BASE + 4.6, z)
        // Rồng cuộn quanh cột, chạm nổi bằng vàng: thân thuôn, có vây lưng.
        if (z > 0 || x === HALF) {
          const pts: BufferGeometry[] = [],
            M = 150
          for (let k = 0; k < M; k++) {
            const u = k / M,
              a = k * 0.2,
              y = BASE + 6.6 + (top - BASE - 9.4) * u,
              fat = 0.36 * sin(PI * min(1, 0.08 + u * 0.95)) ** 0.5 + 0.05
            const b = new IcosahedronGeometry(fat, 1)
            b.translate(cos(a) * (r + 0.12), y, sin(a) * (r + 0.12))
            pts.push(b)
            if (k % 3 === 0) {
              const s = new CylinderGeometry(0, fat * 0.5, fat * 1.5, 4)
              s.rotateZ(-PI / 2)
                .rotateY(-a)
                .translate(cos(a) * (r + 0.12 + fat * 1.3), y, sin(a) * (r + 0.12 + fat * 1.3))
              pts.push(s)
            }
          }
          put(h, G_GOLD, mergeGeometries(pts.map((b) => (b.index ? b.toNonIndexed() : b))), e * x, 0, z)
        }
      }
    // Xà ngang nối hàng cột trước với hàng cột sau: nhìn chéo thấy bề dày của cổng.
    for (const [x, y] of [
      [HALF, BEAM - 0.2],
      [HALF + 6.4, BEAM - 5.4],
      [HALF, BEAM - 5.4],
    ] as const) {
      put(h, G_RED, box(0.8, 1.1, ROW * 2), e * x, y)
      put(h, G_GOLD, box(0.9, 0.14, ROW * 2), e * x, y - 0.6)
    }
    for (const z of [-ROW, ROW]) {
      put(h, G_RED, box(6.6, 1.2, 0.8), e * (HALF + 3.2), BEAM - 5.4, z)
      put(h, G_GOLD, box(6.6, 0.16, 0.95), e * (HALF + 3.2), BEAM - 4.75, z)
      put(h, G_JADE, box(6.4, 0.8, 0.5), e * (HALF + 3.2), BEAM - 7, z)
    }
    brackets(...(e > 0 ? ([HALF + 1, HALF + 7] as const) : ([-HALF - 7, -HALF - 1] as const)), BEAM - 4.5, 1.5)
    put(h, G_TILE, roof(11.5, 12.5, 2.6, 1.5), e * (HALF + 3.6), BEAM - 3.5)
    put(h, G_GOLD, box(9.4, 0.45, 0.6), e * (HALF + 3.6), BEAM - 0.8)
    // Chuông treo ở đầu mái.
    for (const z of [-5.6, 5.6]) {
      put(h, G_GOLD, rod(0.18, 0.42, 0.7, 12), e * (HALF + 8.9), BEAM - 3.6, z)
      put(h, G_GOLD, rod(0.03, 0.03, 0.9, 6), e * (HALF + 8.9), BEAM - 2.8, z)
    }
    // Bệ đá nổi dưới hai chân cổng.
    const base = new CylinderGeometry(9.6, 2.2, 9, 30, 6),
      p = base.attributes.position as BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        a = Math.atan2(p.getZ(i), p.getX(i)),
        k = y > 4.4 ? 1 : 1 + 0.14 * sin(a * 5 + y * 1.7) + 0.1 * sin(a * 11 - y * 2.3)
      p.setX(i, p.getX(i) * k)
      p.setZ(i, p.getZ(i) * k * 0.86)
    }
    base.computeVertexNormals()
    {
      const uv = base.attributes.uv as BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 2)
    }
    put(low, G_ROCK, base, e * (HALF + 3.2), BASE - 0.8)
    for (let j = 0; j < 3; j++) put(h, G_MARBLE, box(16.4 - j * 0.9, 0.34, 13.4 - j * 1.1), e * (HALF + 3.2), BASE + 3.4 + j * 0.34)
    // Hàng cột đèn dẫn lối, càng xa càng nhỏ lại.
    for (let j = 1; j <= 4; j++) {
      const z = 8 + j * 15,
        x = e * (HALF + 3)
      put(h, G_MARBLE, rod(0.62, 0.78, 15, 24), x, BASE + 6, z)
      put(h, G_MARBLE, rod(1.1, 1.5, 0.9, 8), x, BASE + 3.6, z)
      put(h, G_GOLD, rod(1.25, 0.6, 0.9, 24), x, BASE + 13.7, z)
      put(h, LAMP, new IcosahedronGeometry(0.85, 2), x, BASE + 15.1, z)
      for (const y of [6, 9.5]) put(h, G_GOLD, ring(0.7, 0.12), x, BASE + y, z)
    }
  }
  for (const z of [-ROW, ROW]) {
    put(h, G_RED, box(HALF * 2 + 1.6, 1.7, 0.95), 0, BEAM - 0.1, z)
    for (const y of [0.8, -1.05]) put(h, G_GOLD, box(HALF * 2 + 1.8, 0.22, 1.15), 0, BEAM + y, z)
    put(h, G_JADE, box(HALF * 2, 1, 0.6), 0, BEAM - 2.1, z)
    put(h, G_GOLD, box(HALF * 2, 0.16, 0.8), 0, BEAM - 2.7, z)
  }
  brackets(-HALF - 0.6, HALF + 0.6, BEAM + 1.15, 1.75)
  put(h, G_TILE, roof(HALF * 2 + 9, 15.5, 3.4, 2.4), 0, BEAM + 2.2)
  put(h, G_RED, box(17, 3, 5), 0, BEAM + 6.2)
  for (let k = -5; k <= 5; k++) for (const e of [-1, 1]) put(h, k % 2 ? G_GOLD : G_JADE, box(0.7, 0.9, 0.4), k * 1.5, BEAM + 7, e * 2.7)
  put(h, G_TILE, roof(22.5, 11, 2.9, 2), 0, BEAM + 7.8)
  ridge(15.5, BEAM + 10.8)
  put(h, G_GOLD, rod(0.5, 0.9, 0.9), 0, BEAM + 11.3)
  put(h, LAMP, new IcosahedronGeometry(0.95, 3), 0, BEAM + 12.7)
  put(h, G_GOLD, new TorusGeometry(1.5, 0.12, 8, 48), 0, BEAM + 12.7)
  for (const list of h.values()) for (const g of list) shade(g, [BEAM + 2.2, BEAM - 3.5, BEAM + 7.8])
  for (const list of low.values()) for (const g of list) shade(g, [])
  G_ROCK.map = texture('da_d')
  G_ROCK.normalMap = texture('da_n')
  G_ROCK.color.setRGB(3, 2.7, 2.3)
  const all = melt(h).add(...melt(low).children)
  const sign = new Mesh(new PlaneGeometry(9.2, 2.3), new MeshBasicMaterial({ map: plaque() }))
  sign.scale.setScalar(1.15)
  sign.position.set(0, BEAM - 0.15, ROW + 1.1)
  quiet(sign)
  const veil = new Mesh(
    new PlaneGeometry(HALF * 2 - 1.6, tall),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { ...shared, ...far },
      vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 v; uniform sampler2D tFoam; uniform float uTime, uVeil; void main() { float r = length(v * vec2(1.0, 0.9)), a = atan(v.y, v.x);
      float n = texture2D(tFoam, vec2(a * 0.32 + r * 0.02, r * 0.045 - uTime * 0.09)).g, m = texture2D(tFoam, v * 0.03 + uTime * 0.02).g;
      float edge = smoothstep(10.0, 13.2, abs(v.x)) + smoothstep(9.0, 12.8, v.y); float g = 0.10 + 0.55 * smoothstep(0.42, 0.75, n) * m + 0.2 * edge;
      gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.30), vec3(1.0, 0.95, 0.8), g) * g * uVeil * smoothstep(-12.6, -6.0, v.y), 1.0); }`,
    }),
  )
  veil.position.set(0, (BEAM + BASE) / 2, 0)
  veil.renderOrder = 9
  veil.frustumCulled = false
  quiet(veil)
  // Quầng sáng sau cổng, đứng từ rất xa đã thấy.
  const halo = new Mesh(
    new PlaneGeometry(120, 120),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { ...shared, ...far },
      vertexShader: 'varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 v; uniform float uTime, uGate; void main() { float r = length(v), a = atan(v.y, v.x); float ray = 0.6 + 0.4 * sin(a * 14.0 + uTime * 0.2) * sin(a * 9.0 - uTime * 0.13); gl_FragColor = vec4(vec3(1.0, 0.8, 0.45) * (exp(-r * r * 9.0) * 0.75 + exp(-r * 3.2) * 0.4 * ray) * smoothstep(1.0, 0.5, r) * uGate, 1.0); }',
    }),
  )
  halo.position.set(0, 8, -14)
  halo.renderOrder = 7
  halo.frustumCulled = false
  quiet(halo)
  all.scale.setScalar(GRAND)
  all.add(sign, veil, halo)
  all.rotation.y = Math.atan2(TOWARD.x, TOWARD.z)
  all.visible = false
  return all
}

const far = { uGate: { value: 0.5 }, uVeil: { value: 1 } }

export const Rock = memo(function Rock() {
  const [r] = useState(rock),
    g = useRef<Group>(null)
  const old = useRef<Mesh>(null),
    now = useRef<Mesh>(null),
    top = useRef<Mesh>(null),
    was = useRef(false)
  useFrame(() => {
    g.current!.visible = sea.uSea.value < -0.32
    const split = show.vo > 0
    old.current!.visible = !split
    now.current!.visible = split
    top.current!.visible = split
    if (town.island) town.island.visible = !split
    if (town.land && top.current!.material !== town.land) top.current!.material = town.land
    if (split !== was.current) {
      was.current = split
      moved()
    }
  })
  return (
    <>
      <group ref={g}>
        <mesh ref={old} geometry={r.shape} material={r.mat} renderOrder={2} raycast={() => null} />
        <mesh ref={now} geometry={r.split} material={r.mat} renderOrder={2} raycast={() => null} />
      </group>
      <mesh ref={top} geometry={r.land} renderOrder={2} receiveShadow visible={false} raycast={() => null} />
    </>
  )
})
/** Ổ ấp trồi lên từ hồ. */
export const Altar = memo(function Altar() {
  const [a] = useState(nest),
    last = useRef(0),
    shell = a.getObjectByName('trung')!,
    warm = a.getObjectByName('am')!
  useFrame(() => {
    const k = show.altar
    a.visible = k > 0
    if (k > 0) {
      stirEgg(shell)
      warm.visible = !kid.born
    }
    if (k !== last.current) {
      last.current = k
      a.position.y = -3.6 * (1 - k)
      a.rotation.y = (1 - k) * 1.6
      moved()
    }
  })
  return <primitive object={a} />
})
export const Sky = memo(function Sky() {
  const [w] = useState(falls),
    [c] = useState(clouds),
    [d] = useState(drops),
    [m] = useState(motes),
    [s] = useState(shafts),
    [g] = useState(gate),
    veil = useRef<Group>(null),
    water = useRef<Group>(null)
  useFrame(({ camera, gl }) => {
    spray.uPixels.value = (camera as OrthographicCamera).zoom * gl.getPixelRatio()
    spray.uFocus.value = (camera.userData.far as number) ?? 200
    spray.uBurst.value = show.burst
    d.visible = shared.uTime.value - show.burst < 2.2
    veil.current!.visible = show.cloud < 3
    veil.current!.position.y = show.cloud
    cloud.uThick.value = 0.12 + 0.1 * show.holy
    cloud.uShow.value = smooth(3, -6, show.cloud)
    cloud.uHoly.value = Math.max(show.holy, 0.75)
    cloud.uStyle.value = show.holy
    pour.uPour.value = show.pour
    water.current!.visible = show.pour > 0.01
    holy.uHoly.value = show.holy
    m.visible = s.visible = show.holy > 0.01
    far.uVeil.value = 0.85 - 0.75 * smooth(-30, 8, show.gate)
    far.uGate.value = 0.38 * (1 - smooth(-110, -25, show.gate))
    g.visible = show.gate > -800 && show.gate < 130
    g.position
      .copy(TOWARD)
      .multiplyScalar(show.gate)
      .setY(show.cloud + 8)
  })
  return (
    <>
      <group ref={water}>
        <mesh geometry={w.shape} material={w.mat} renderOrder={4} frustumCulled={false} raycast={() => null} />
      </group>
      <group ref={veil}>
        <mesh geometry={c.g} material={c.mat} renderOrder={8} frustumCulled={false} raycast={() => null} />
      </group>
      <primitive object={d} />
      <primitive object={m} />
      <primitive object={s} />
      <primitive object={g} />
    </>
  )
})
