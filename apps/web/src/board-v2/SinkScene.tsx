import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry, Points, ShaderMaterial, type OrthographicCamera } from 'three'
import { RIFTS } from '@benden/rules'
import { tilePlacement } from '../board/layout'
import { useCompiled } from '../board/warm'
import { blast, bolt, own, shock } from './dragonRise'
import { BREACH_SPOT, flight } from './flight'
import { shared } from './shared'
import { smooth } from './shore'
import { sink, splash, strikes } from './sink'

/** Giông bão, cú đâm, nước toé và bóng rồng của cảnh dìm đảo (CN-39). Giờ giấc do `sink.ts`. */

const { sin, cos, PI, floor } = Math
const OUTPUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'

const RAIN = 520
function rain() {
  const position: number[] = []
  const phase: number[] = []
  for (let i = 0; i < RAIN; i++) {
    const [x, z] = [(((i * 0.618) % 1) - 0.5) * 44, (((i * 0.7548) % 1) - 0.5) * 44]
    for (const end of [0, 1]) {
      position.push(x, end, z)
      phase.push((i * 0.5698) % 1)
    }
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute(position, 3))
  shape.setAttribute('aPhase', new Float32BufferAttribute(phase, 1))
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...shared, uRain: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      varying float vEnd;
      void main() {
        float k = fract(aPhase + uTime * (0.9 + 0.3 * aPhase));
        vEnd = position.y;
        vec3 p = vec3(position.x + 3.0 * k - 0.15 * position.y, 17.0 * (1.0 - k) + position.y * 0.95, position.z);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: 'uniform float uRain; varying float vEnd; void main() { gl_FragColor = vec4(vec3(0.72, 0.84, 1.0), uRain * 0.42 * vEnd); }',
  })
  const lines = new LineSegments(shape, material)
  lines.frustumCulled = false
  lines.renderOrder = 9
  return { lines, material }
}

/** Nước toé: rồng phá biển phóng lên, đảo khuất hẳn, rồi từng ô khe trồi lên hay bị sóng dội. */
function drops() {
  const from: number[] = []
  const go: number[] = []
  const wave: number[] = []
  const put = (which: number, x: number, z: number, reach: number, wide: number, high: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const random = (k: number) => {
        const v = sin(i * k + which * 7.7) * 43758.5453
        return v - floor(v)
      }
      const a = random(12.9898) * PI * 2
      const r = random(78.233) ** 0.6
      from.push(x + cos(a) * reach * r, -0.25, z + sin(a) * reach * r)
      go.push(cos(a) * wide * r, high * (0.25 + 0.75 * random(37.719)), sin(a) * wide * r)
      wave.push(which)
    }
  }
  put(0, ...BREACH_SPOT, 0.9, 3, 10, 260)
  put(1, 0, 0, 5, 3.2, 7, 340)
  RIFTS.forEach(({ id }, i) => {
    const { x, z } = tilePlacement(id)
    put(2 + i, x, z, 0.6, 1.3, 4.2, 70)
  })
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(from), 3))
  shape.setAttribute('aGo', new BufferAttribute(new Float32Array(go), 3))
  shape.setAttribute('aWave', new BufferAttribute(new Float32Array(wave), 1))
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...shared, uPixels: { value: 30 }, uAt: { value: splash } },
    vertexShader: /* glsl */ `
      attribute vec3 aGo;
      attribute float aWave;
      uniform float uTime, uPixels, uAt[10];
      varying float vShown;
      void main() {
        float t = uTime - uAt[int(aWave + 0.5)];
        vec3 p = position + aGo * t;
        p.y -= 6.5 * t * t;
        vShown = step(0.0, t) * smoothstep(1.7, 0.3, t) * step(-0.6, p.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        gl_PointSize = vShown > 0.0 ? uPixels * (0.09 + 0.2 * t) : 0.0;
      }`,
    fragmentShader: `varying float vShown; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.8, 0.93, 1.0) * smoothstep(1.0, 0.0, r) * vShown * 0.45, 1.0);\n${OUTPUT}\n}`,
  })
  const points = new Points(shape, material)
  points.frustumCulled = false
  points.renderOrder = 7
  return { points, material }
}

/** Bóng con rồng đang lượn, vẽ sẵn thành ảnh rồi xoay theo đầu. */
function shadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const g = canvas.getContext('2d')!
  const [middle, reach] = [256, 128]
  g.filter = 'blur(9px)'
  g.lineCap = 'round'
  for (let i = 0; i < 90; i++) {
    const a = -i * 0.05
    g.lineWidth = 20 * smooth(0, 10, i + 4) * (1 - smooth(45, 90, i)) + 3
    g.beginPath()
    g.arc(middle, middle, reach + 10 * sin(i * 0.3), a - 0.06, a)
    g.stroke()
  }
  g.beginPath()
  g.ellipse(middle + reach, middle + 14, 15, 27, 0, 0, 7)
  g.fill()
  g.lineWidth = 8
  for (const i of [9, 26])
    for (const side of [1, -1]) {
      const a = -i * 0.05
      g.beginPath()
      g.moveTo(middle + cos(a) * reach, middle + sin(a) * reach)
      g.lineTo(middle + cos(a + 0.12) * (reach + side * 30), middle + sin(a + 0.12) * (reach + side * 30))
      g.stroke()
    }
  const material = new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, opacity: 0.5, depthWrite: false, color: '#000' })
  material.defines = { FIXED: 1 }
  const mesh = new Mesh(new PlaneGeometry(26, 26).rotateX(-PI / 2), material)
  mesh.position.y = 0.07
  mesh.renderOrder = 4
  return mesh
}

export const SinkScene = memo(function SinkScene() {
  const holder = useRef<Group>(null)
  const gl = useThree((s) => s.gl)
  const made = useMemo(() => {
    const parts = { rain: rain(), drops: drops(), shadow: shadow(), water: blast(), wave: shock(), bolts: [bolt(-5.4, -4.4), bolt(5.6, -3.2), bolt(-1.6, -7.2)] }
    parts.wave.scale.setScalar(1.35)
    const all = new Group().add(parts.rain.lines, parts.drops.points, parts.shadow, parts.water, parts.wave, ...parts.bolts)
    all.traverse((o) => void (o.raycast = () => {}))
    return { ...parts, all }
  }, [])
  useCompiled(holder)
  useEffect(
    () => () => {
      made.all.traverse((o) => {
        const { geometry, material } = o as Mesh
        geometry?.dispose()
        for (const m of [material ?? []].flat()) m.dispose()
      })
      ;(made.shadow.material as MeshBasicMaterial).map?.dispose()
    },
    [made],
  )
  useFrame(({ camera }) => {
    const now = shared.uTime.value
    const pixels = (camera as OrthographicCamera).zoom * gl.getPixelRatio()
    made.rain.lines.visible = sink.rain > 0.01
    made.rain.material.uniforms.uRain!.value = sink.rain
    made.drops.points.visible = splash.some((at) => now - at < 1.7)
    made.drops.material.uniforms.uPixels!.value = pixels
    const t = now - sink.hit
    made.water.visible = t >= 0 && t < 3
    made.wave.visible = t >= 0 && t < 2.4
    if (made.water.visible) {
      Object.assign(own.uPixels, { value: pixels })
      own.uBoom.value = t * 0.8
      own.uPower.value = 2.6
      own.uCrown.value = 0.6
      own.uShock.value = 1.6
      own.uHole.value.set(0, 0, 0)
    }
    made.bolts.forEach((b, i) => {
      const since = now - strikes[i]!
      b.visible = since >= 0 && since < 0.22
    })
    made.shadow.visible = flight.circling()
    if (made.shadow.visible) made.shadow.rotation.y = -flight.angle(3)
  })
  return (
    <group ref={holder}>
      <primitive object={made.all} />
    </group>
  )
})
