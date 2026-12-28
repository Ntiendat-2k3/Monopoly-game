import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, Points, ShaderMaterial } from 'three'
import { CORNERS, LIP } from './isle'
import { WIPE_GLSL } from '../board-v2/holy'
import { smooth } from './show'

/*
 * Suối ở bốn khe vỡ: lòng đá trũng, nước đổ qua hai bậc rồi trào khỏi gờ thành thác. Suối và thác là một dải lưới liền. Toạ độ dọc dòng
 * tính bằng giây trôi (không phải mét), nên chỗ nào chảy nhanh thì vân nước tự kéo dài ra, chỗ nào phẳng thì vân tự co lại.
 */
const { sin, cos, abs, max, min, exp, sqrt, PI } = Math
const H = Math.SQRT1_2
let seed = 977
const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
/** Mặt nước cao bao nhiêu khi cách tâm d (theo mỗi trục): vũng, bậc một, lòng chảo, bậc hai, gờ. */
const level = (d: number) => 0.014 - 0.15 * smooth(4.6, 4.76, d) - 0.02 * smooth(4.76, 5.02, d) - 0.2 * smooth(5.04, 5.18, d) - 0.03 * smooth(5.18, LIP, d)
/** Dòng lượn chứ không thẳng băng. */
const bend = (d: number) => 0.075 * sin((d - 4.45) * 6.2) * smooth(4.55, 4.9, d)
const breadth = (d: number) => 0.36 - 0.13 * smooth(3.9, 4.45, d) + 0.2 * smooth(4.7, 4.95, d) + 0.1 * smooth(5.15, LIP, d) + 0.025 * sin(d * 17)
/** Đá tảng giữa dòng: cách tâm, lệch ngang, to. */
const STONES = [
  [4.71, 0.13, 0.085],
  [4.93, -0.26, 0.1],
  [5.08, 0.22, 0.11],
  [5.13, -0.1, 0.075],
  [5.33, -0.36, 0.12],
  [5.5, 0.2, 0.105],
  [5.52, -0.22, 0.08],
] as const
/** Đá trên hai bờ và đá giữa dòng, để phần vẽ đá rơi vẽ chung một lần. */
export const bankStones = CORNERS.flatMap(([sx, sz], c) => {
  const put = (d: number, w: number, y: number, size: number) => ({ x: sx * (d + w * H), y, z: sz * (d - w * H), size, stay: true, k: next() * 6, bank: true })
  const flip = c % 2 ? -1 : 1,
    mid = STONES.map(([d, w, r]) => put(d, w * flip + bend(d), level(d) - 0.01, r))
  const side = [-1, 1].flatMap((e) =>
    Array.from({ length: 13 }, (_, k) => {
      const d = 4.56 + k * 0.082 + 0.03 * next(),
        r = (0.055 + 0.085 * next()) * (0.7 + 0.5 * smooth(4.6, 5.2, d))
      return put(d, bend(d) + e * (breadth(d) + 0.05 + r * 0.55 + 0.1 * next() * smooth(4.7, 5.1, d)), level(d) + 0.035 + 0.03 * next(), r)
    }),
  )
  return [...mid, ...side]
})

/** Lòng suối: một tảng đá trũng giữa, có thành hai bên và mặt trước ăn xuống vách. */
function bed() {
  const position: number[] = [],
    color: number[] = [],
    index: number[] = [],
    ACROSS = 26,
    ROWS = 44,
    UNDER = [
      [0.05, 0.1, 1],
      [0.03, 0.42, 0.97],
      [-0.12, 0.95, 0.86],
      [-0.42, 1.7, 0.62],
      [-0.8, 2.5, 0.3],
    ] as const
  const rough = (x: number, z: number) => 0.022 * sin(x * 19 + z * 7) + 0.018 * sin(z * 27 - x * 11) + 0.012 * sin((x + z) * 41)
  for (const [sx, sz] of CORNERS) {
    const base = position.length / 3
    for (let j = 0; j <= ROWS + UNDER.length; j++) {
      const low = j > ROWS ? UNDER[j - ROWS - 1]! : null,
        d = low ? LIP + low[0] : 4.22 + (LIP - 4.22) * (j / ROWS),
        top = min(d, LIP),
        wide = (0.36 + 1.02 * max(0, top - 4.5)) * (low ? low[2] : 1),
        water = level(top),
        w0 = breadth(top)
      for (let i = 0; i <= ACROSS; i++) {
        const u = (i / ACROSS) * 2 - 1,
          w = u * wide,
          off = abs(w - bend(top)),
          rise = smooth(w0 - 0.06, w0 + 0.12, off),
          out = smooth(0.72, 1, abs(u)),
          x = d + w * H,
          z = d - w * H,
          n = rough(sx * x, sz * z)
        let y = water - 0.1 + rise * (0.17 + 0.08 * smooth(4.6, 5, top)) + n * (0.6 + rise) - 0.34 * out * smooth(4.7, 5, top)
        if (top < 4.62) y = min(y, 0.036)
        if (low) y = water - 0.1 - low[1] + n * 3
        position.push(sx * x, y, sz * z)
        // Sát nước thì đá ướt sẫm, lên bờ thì phủ rêu.
        const wet = 1 - rise,
          moss = low ? 0 : rise * (0.55 + 0.35 * sin(x * 9 + z * 5)) * (1 - out),
          k = 0.85 + 5 * n
        color.push(
          (0.2 + 0.1 * rise - 0.13 * moss - 0.1 * wet) * k,
          (0.21 + 0.1 * rise + 0.05 * moss - 0.07 * wet) * k,
          (0.31 + 0.1 * rise - 0.2 * moss - 0.1 * wet) * k,
        )
        if (j < ROWS + UNDER.length && i < ACROSS) {
          const a = base + j * (ACROSS + 1) + i
          index.push(
            ...(sx * sz > 0
              ? [a, a + 1, a + ACROSS + 1, a + 1, a + ACROSS + 2, a + ACROSS + 1]
              : [a, a + ACROSS + 1, a + 1, a + 1, a + ACROSS + 1, a + ACROSS + 2]),
          )
        }
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute(
    'color',
    new Float32BufferAttribute(
      color.map((c) => max(0.01, c)),
      3,
    ),
  )
  g.setIndex(index)
  g.computeVertexNormals()
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, flatShading: true, side: DoubleSide, emissive: '#2c3158', emissiveIntensity: 0.55 })
  const mesh = new Mesh(g, m)
  mesh.receiveShadow = true
  return mesh
}

/**
 * Màu nước dùng chung cho suối trong vườn, suối ở khe và thác. `f` là toạ độ (ngang, giây trôi), `foam` là độ sủi bọt, `side` 0 giữa
 * dòng tới 1 sát bờ, `deep` là nước sâu cỡ nào.
 */
export const WATER = `uniform sampler2D tFoam; uniform float uTime; ${WIPE_GLSL}
  vec2 tone(vec2 q) { return texture2D(tFoam, q).rg; }
  vec4 water(vec2 f, float foam, float side, float deep, vec3 w) {
    float t = f.y - uTime; vec2 mean = texture2D(tFoam, vec2(0.5), 14.0).rg;
    vec2 a = tone(vec2(f.x * 0.55, t * 0.17)) - mean, b = tone(vec2(f.x * 1.15 + 0.37, t * 0.29 + uTime * 0.05)) - mean, c = tone(vec2(f.x * 2.3 + 0.1, t * 0.52)) - mean;
    float wave = a.r * 0.9 + b.g * 0.7 + c.r * 0.45;
    // Độ nghiêng mặt nước lấy từ chính vân sóng, để trăng loé trên gợn.
    vec3 px = dFdx(w), pz = dFdy(w); vec3 up = normalize(cross(px, pz)); if (dot(up, cameraPosition - w) < 0.0) up = -up;
    float hx = tone(vec2(f.x * 1.15 + 0.41, t * 0.29 + uTime * 0.05)).g - mean.g - b.g, hy = tone(vec2(f.x * 1.15 + 0.37, t * 0.29 + uTime * 0.05 + 0.03)).g - mean.g - b.g;
    vec3 n = normalize(up + vec3(hx, 0.0, hy) * 0.9), eye = normalize(cameraPosition - w), moon = normalize(vec3(-0.35, 0.75, 0.45));
    float fres = pow(1.0 - max(0.0, dot(n, eye)), 4.0), spec = pow(max(0.0, dot(n, normalize(eye + moon))), 90.0);
    vec3 col = mix(vec3(0.05, 0.25, 0.28), vec3(0.015, 0.13, 0.21), deep) * (1.0 + 0.9 * wave); col = mix(col, vec3(0.20, 0.25, 0.46), 0.10 + 0.55 * fres) + spec * vec3(0.9, 0.95, 1.0) * 0.8;
    // Bọt: chỗ êm chỉ lác đác ven bờ, chỗ đổ thì trắng xoá.
    float line = 0.34 * smoothstep(0.72, 0.97, side + 0.25 * b.r), froth = smoothstep(0.50, 1.12, foam * 0.98 + line + wave * (0.45 + 0.45 * foam));
    vec3 white = mix(vec3(0.30, 0.50, 0.62), vec3(0.84, 0.95, 1.0), clamp(0.55 + 1.5 * (c.g + b.r), 0.0, 1.0)); col = mix(col, white, froth);
    float alpha = mix(mix(0.50, 0.86, deep), 0.97, froth) * smoothstep(1.0, 0.9, side + 0.12 * b.g);
    return vec4(col, alpha * smoothstep(0.0, 6.0, passed(w)));
  }`

/** Nước: từ vũng góc vườn ra khe, qua hai bậc, khỏi gờ rồi rơi. */
function stream(uniforms: Record<string, { value: unknown }>, out: string) {
  const position: number[] = [],
    flow: number[] = [],
    look: number[] = [],
    index: number[] = [],
    drop: number[] = [],
    ACROSS = 26,
    RUN = 84,
    DROP = 72,
    DEEP = 58,
    FROM = 3.86
  const y0 = level(LIP),
    lipW = breadth(LIP),
    falls = [
      [4.6, 4.8],
      [5.04, 5.22],
    ] as const
  CORNERS.forEach(([sx, sz], corner) => {
    const base = position.length / 3,
      flip = corner % 2 ? -1 : 1
    let time = corner * 7.3,
      py = level(FROM),
      pd = FROM
    for (let j = 0; j <= RUN + DROP; j++) {
      const run = j <= RUN,
        d = run ? FROM + (LIP + 0.03 - FROM) * (j / RUN) : LIP + 0.03,
        k = run ? 0 : (j - RUN) / DROP,
        down = DEEP * k ** 2.3,
        y = run ? level(d) - 0.035 * smooth(LIP - 0.07, LIP + 0.03, d) : y0 - 0.035 - down
      const step = run ? Math.hypot((d - pd) * 1.414, y - py) : py - y,
        tilt = run ? (py - y) / max(1e-4, (d - pd) * 1.414) : 0,
        speed = run ? 0.34 + 1.5 * min(1, tilt * 1.2) + 0.5 * smooth(5.3, LIP, d) : min(9, sqrt(0.7 + 9 * down))
      if (j) time += step / speed
      py = y
      pd = d
      // Rơi thì văng ra phía trước, rồi khép lại thành cột nước tròn dẹt.
      const close = run ? 0 : smooth(0.05, 2.6, down),
        ahead = run ? 0 : 0.62 * (1 - exp(-1.5 * sqrt(down))),
        A = lipW * (1 - 0.12 * smooth(0, 3, down)) + 0.55 * k,
        B = 0.36 + 0.5 * k
      for (let i = 0; i <= ACROSS; i++) {
        const u = (i / ACROSS) * 2 - 1,
          wide = run ? breadth(d) : lipW,
          flat = bend(d) + wide * u,
          turn = u * (PI - 0.12),
          w = flat + (bend(LIP) + A * sin(turn) - flat) * close,
          crown = run ? 0 : 0.1 * (1 - u * u) * smooth(0, 0.3, down),
          f = d + ahead * H * 1.414 + (crown * (1 - close) + B * cos(turn) * close) * H
        let foam = 0,
          swell = 0
        if (run) {
          for (const [a, b] of falls) {
            foam = max(foam, smooth(a, a + 0.07, d) * (1 - smooth(b - 0.02, b + 0.2, d)))
            swell += 0.018 * exp(-(((d - b - 0.02) / 0.05) ** 2))
          }
          foam = max(foam, 0.75 * smooth(5.42, LIP, d))
          for (const [sd, sw, r] of STONES) {
            const gone = Math.hypot((d - sd) * 1.414, flat - sw * flip - bend(sd)),
              wake = d > sd ? 1.9 : 1.25
            foam = max(foam, 0.8 * (1 - smooth(r * 0.9, r * wake + 0.03, gone)))
            swell += 0.02 * (1 - smooth(r, r * 1.5, gone))
          }
        }
        position.push(sx * (f + w * H), y + swell + (run ? 0.012 * (1 - u * u) : 0), sz * (f - w * H))
        flow.push(run ? flat * 1.5 + corner * 3.1 : u * 1.15 * (1 - close) * lipW * 1.3 + u * 1.5 * close + corner * 3.1, time, abs(u))
        look.push(foam, down, u * flip)
        if (j < RUN + DROP && i < ACROSS) {
          const n = base + j * (ACROSS + 1) + i
          ;(j < RUN ? index : drop).push(n, n + 1, n + ACROSS + 1, n + 1, n + ACROSS + 2, n + ACROSS + 1)
        }
      }
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('aFlow', new Float32BufferAttribute(flow, 3))
  g.setAttribute('aLook', new Float32BufferAttribute(look, 3))
  g.setIndex([...index, ...drop])
  g.computeVertexNormals()
  const part = (from: number, count: number) => {
    const p = new BufferGeometry()
    for (const k of ['position', 'normal', 'aFlow', 'aLook']) p.setAttribute(k, g.attributes[k]!)
    p.setIndex([...index, ...drop].slice(from, from + count))
    return p
  }
  const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms,
      vertexShader:
        'attribute vec3 aFlow, aLook; varying vec3 vFlow, vLook, vW, vN; void main() { vFlow = aFlow; vLook = aLook; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vFlow, vLook, vW, vN; uniform float uFall; ${WATER}
      void main() { float down = vLook.y;
        if (down <= 0.0001) { gl_FragColor = water(vFlow.xy, vLook.x, vFlow.z, 1.0 - vFlow.z * vFlow.z, vW); gl_FragColor.a *= smoothstep(0.0, 0.12, uFall) * smoothstep(3.86, 4.1, max(abs(vW.x), abs(vW.z))); }
        else {
          float t = vFlow.y - uTime, x = vFlow.x; vec2 mean = texture2D(tFoam, vec2(0.5), 14.0).rg;
          // Ba lớp: màng nước, chùm nước rơi từng đợt, sợi mảnh.
          float sheet = tone(vec2(x * 0.7, t * 0.16)).r - mean.r, clump = tone(vec2(x * 0.45 + 0.3, t * 0.33)).g - mean.g, thread = tone(vec2(x * 1.9, t * 0.13)).r - mean.r, fine = tone(vec2(x * 3.6 + 0.2, t * 0.4)).g - mean.g;
          float far = smoothstep(0.0, 40.0, down), near = smoothstep(2.2, 0.0, down), body = clamp(0.60 + 0.7 * sheet + 0.75 * clump + 0.6 * thread + 0.4 * fine, 0.0, 1.0);
          float edge = mix(vFlow.z, 0.0, smoothstep(0.3, 2.6, down)); // đã khép thành cột thì không còn mép
          vec3 eye = normalize(cameraPosition - vW); float face = abs(dot(normalize(vN), eye)), rim = mix(1.0, smoothstep(0.04, 0.55, face + 0.5 * (thread + sheet)), smoothstep(0.6, 3.0, down));
          // Đá ở gờ chẻ màng nước ra mấy khe.
          float cleft = max(exp(-pow((vLook.z - 0.30) / 0.09, 2.0)), exp(-pow((vLook.z + 0.36) / 0.07, 2.0))) * exp(-down * 0.75);
          float tear = 0.08 + 0.26 * far + 0.5 * cleft + 0.35 * smoothstep(0.7, 1.0, edge), alpha = smoothstep(tear, tear + 0.30, body) * smoothstep(1.0, 0.88, edge + 0.3 * thread) * rim;
          vec3 col = mix(vec3(0.16, 0.36, 0.50), vec3(0.80, 0.92, 1.0), smoothstep(0.22, 0.98, body + 0.08 * near)); col = mix(col, vec3(0.36, 0.46, 0.68), 0.3 * far) * (0.78 + 0.3 * face);
          gl_FragColor = vec4(col, alpha * mix(0.97, 0.7, far) * (1.0 - smoothstep(44.0, 58.0, down)) * smoothstep(0.0, 3.0, uFall * 62.0 - down)); }
        ${out} }`,
    }),
    near = new Mesh(part(0, index.length), mat),
    far = new Mesh(part(index.length, drop.length), mat)
  near.renderOrder = 4.6
  far.renderOrder = 8.5
  return [near, far]
}

/** Giọt nước bắn lên ở chân hai bậc và ở gờ. */
function spray(uniforms: Record<string, { value: unknown }>) {
  const from: number[] = [],
    toss: number[] = [],
    who: number[] = []
  CORNERS.forEach(([sx, sz]) => {
    for (let i = 0; i < 90; i++) {
      const at = i % 3,
        d = [4.79, 5.2, LIP + 0.04][at]!,
        w = bend(d) + (next() * 2 - 1) * breadth(d) * 0.85,
        a = next() * 2 * PI,
        v = 0.12 + 0.3 * next()
      from.push(sx * (d + w * H), level(min(d, LIP)) + 0.02, sz * (d - w * H))
      toss.push(cos(a) * v + sx * 0.18, 0.45 + 0.6 * next(), sin(a) * v + sz * 0.18)
      who.push(next(), 0.55 + 0.9 * next())
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(from, 3))
  g.setAttribute('aToss', new Float32BufferAttribute(toss, 3))
  g.setAttribute('aWho', new Float32BufferAttribute(who, 2))
  const m = new Points(
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms,
      vertexShader:
        'attribute vec3 aToss; attribute vec2 aWho; varying float vA; uniform float uTime, uPixels, uFocus, uFall; void main() { float t = fract(aWho.x + uTime * 1.25 * aWho.y) * 0.62; vec3 p = position + aToss * t; p.y -= 2.4 * t * t; vA = smoothstep(0.62, 0.3, t) * smoothstep(0.3, 0.9, uFall); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = max(1.0, uPixels * 0.055 * aWho.y * uFocus / gl_Position.w); }',
      fragmentShader:
        'varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.65, 0.82, 0.95) * smoothstep(1.0, 0.2, r) * vA * 0.6, 1.0); }',
    }),
  )
  m.renderOrder = 9
  return m
}
export const brooks = (uniforms: Record<string, { value: unknown }>, out: string) => [bed(), ...stream(uniforms, out), spray(uniforms)]
