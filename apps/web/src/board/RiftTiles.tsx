import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CylinderGeometry, MeshStandardMaterial, Object3D, PlaneGeometry, type Group, type InstancedMesh, type Material, type Mesh } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RIFTS } from '@benden/rules'
import { RIFT_COLOR, placeNow } from './layout'
import { paint } from './look'
import { pinned } from './pinned'
import { RIFT_INK, drawRift } from './riftArt'
import { TILE_GAP, flood } from './sinking'
import { useCompiled } from './warm'

/** Tám ô ở khe sau khi đảo vỡ (CN-39): bệ vàng nổi trên nước, mặt in hình. Hai bộ hình dùng chung. */

const { sin, min, PI } = Math
/** Mặt ô ngang mặt các ô đất: quân bước qua không phải nhấc chân. */
const REST_Y = -0.018
const POP_SECONDS = 0.8

/** Mỗi cạnh bàn hai ô; ở cạnh trước và sau thì ô đứng (dọc), hai cạnh bên thì ô nằm. Chữ luôn xuôi với người ngồi trước bàn. */
const upright = (k: number) => (k >> 1) % 2 === 0
/** Khổ vẽ của một ô: cạnh dài, cạnh ngắn. */
const [LONG, SHORT] = [768, 512]
const cellOf = (k: number) => {
  const nth = (k >> 2) * 2 + (k % 2)
  return upright(k) ? { x: nth * SHORT, y: 0, w: SHORT, h: LONG } : { x: (nth % 2) * LONG, y: LONG + (nth >> 1) * SHORT, w: LONG, h: SHORT }
}
const [SHEET_W, SHEET_H] = [4 * SHORT, LONG + 2 * SHORT]

function drawFace(g: CanvasRenderingContext2D, k: number, small: boolean) {
  const { w, h } = cellOf(k)
  const side = k >> 1
  const tall = upright(k)
  const light = g.createLinearGradient(0, 0, 0, h)
  light.addColorStop(0, '#FFFBF2')
  light.addColorStop(1, '#F3E6CB')
  g.fillStyle = light
  g.fillRect(0, 0, w, h)
  // Dải màu ở mép trong của bàn, như ô đất.
  g.fillStyle = RIFT_COLOR[k]!
  if (side === 0) g.fillRect(0, 0, w, 90)
  else if (side === 1) g.fillRect(w - 90, 0, 90, h)
  else if (side === 2) g.fillRect(0, h - 90, w, 90)
  else g.fillRect(0, 0, 90, h)
  const x = side === 1 ? w / 2 - 40 : side === 3 ? w / 2 + 40 : w / 2
  const top = side === 0 ? 90 : 0
  g.save()
  if (small) {
    // Bàn nhỏ thì bỏ tên, hình to hết ô.
    g.translate(x, top + (h - (side % 2 === 0 ? 90 : 0)) / 2)
    g.scale(1.95, 1.95)
  } else {
    g.translate(x, top + (tall ? 200 : 180))
    g.scale(tall ? 1.55 : 1.3, tall ? 1.55 : 1.3)
  }
  drawRift(g, k)
  g.restore()
  if (!small) {
    const { name } = RIFTS[k]!
    g.fillStyle = RIFT_INK
    g.textAlign = 'center'
    g.font = `700 ${tall ? 132 : 116}px Fredoka, sans-serif`
    ;(tall ? name.split(' ') : [name]).forEach((word, i) => g.fillText(word, x, tall ? top + 480 + i * 130 : 450, w - 60))
  }
  g.strokeStyle = '#E9B949'
  g.lineWidth = 24
  g.strokeRect(12, 12, w - 24, h - 24)
}

const drawSheet = (small: boolean, scale: number) =>
  paint(SHEET_W * scale, SHEET_H * scale, (g) => {
    g.scale(scale, scale)
    RIFTS.forEach((_, k) => {
      const { x, y, w, h } = cellOf(k)
      g.save()
      g.beginPath()
      g.rect(x, y, w, h)
      g.clip()
      g.translate(x, y)
      drawFace(g, k, small)
      g.restore()
    })
  })

function faceShape(k: number) {
  const { x, y, w, h } = cellOf(k)
  const shape = new PlaneGeometry(...(upright(k) ? ([0.89, 1.4] as const) : ([1.4, 0.89] as const))).rotateX(-PI / 2)
  const uv = shape.attributes.uv!
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / SHEET_W, 1 - (y + (1 - uv.getY(i)) * h) / SHEET_H)
  return pinned(shape)
}

/** Chân đá dưới bệ, chìm trong nước. */
function pierShape() {
  const shape = new CylinderGeometry(0.4, 0.44, 0.62, 8, 3).translate(0, -0.39, 0)
  const at = shape.attributes.position!
  for (let i = 0; i < at.count; i++) {
    const k = 1 + 0.12 * sin(at.getY(i) * 5 + at.getX(i) * 9)
    at.setXYZ(i, at.getX(i) * k * 1.35, at.getY(i), at.getZ(i) * k)
  }
  shape.computeVertexNormals()
  return pinned(shape)
}

/** Ô bật lên, quá đà một chút rồi nằm yên. */
function popped(seconds: number) {
  const t = min(1, Math.max(0, seconds / POP_SECONDS))
  return t === 0 ? 0 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
}

const at = new Object3D()
at.rotation.order = 'YXZ'

export const RiftTiles = memo(function RiftTiles({ broken, compact, shiny, stone }: { broken: boolean; compact: boolean; /** Bộ hình có phản chiếu: bệ là vàng thật */ shiny: boolean; /** Đá ướt của bộ hình, cho chân bệ */ stone?: () => Material }) {
  const holder = useRef<Group>(null)
  const shown = useRef<Group>(null)
  const parts = useRef<(InstancedMesh | null)[]>([])
  const faces = useRef<(Mesh | null)[]>([])
  const invalidate = useThree((s) => s.invalidate)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    const done = () => alive && setReady(true)
    document.fonts.load('700 20px Fredoka', 'Vảy Rồng ệ').then(done, done)
    return () => {
      alive = false
    }
  }, [])
  const made = useMemo(() => {
    const gold = new MeshStandardMaterial(shiny ? { color: '#e2ae45', metalness: 0.75, roughness: 0.3 } : { color: '#F2BE4A', roughness: 0.45 })
    const glow = new MeshStandardMaterial({ color: '#0d3a44', emissive: '#2fe0ff', emissiveIntensity: shiny ? 1.5 : 0.8 })
    return {
      layers: [
        [pinned(new RoundedBoxGeometry(1.45, 0.12, 0.94, 3, 0.04)), gold],
        [pinned(new RoundedBoxGeometry(1.36, 0.05, 0.86, 2, 0.02).translate(0, -0.075, 0)), glow],
        [pierShape(), stone?.() ?? new MeshStandardMaterial({ color: '#8F8672', roughness: 0.9 })],
      ] as const,
      faces: RIFTS.map((_, k) => faceShape(k)),
      paper: new MeshStandardMaterial({ roughness: 0.45, emissive: '#fff', emissiveIntensity: 0.14 }),
    }
  }, [shiny, stone])
  const sheet = useMemo(() => (ready ? drawSheet(compact, compact ? 0.4 : 0.75) : null), [ready, compact])
  useEffect(() => {
    made.paper.map = made.paper.emissiveMap = sheet
    made.paper.needsUpdate = true
    invalidate()
    return () => sheet?.dispose()
  }, [made, sheet, invalidate])
  useEffect(
    () => () => {
      for (const [shape, material] of made.layers) {
        shape.dispose()
        material.dispose()
      }
      for (const shape of made.faces) shape.dispose()
      made.paper.dispose()
    },
    [made],
  )
  useCompiled(holder)
  useEffect(() => invalidate(), [broken, invalidate])
  useFrame(() => {
    shown.current!.visible = broken && flood.tiles > 0
    if (!shown.current!.visible) return
    const now = performance.now() / 1000
    RIFTS.forEach(({ id }, k) => {
      const { x, z } = placeNow(id)
      const up = popped(flood.tiles - k * TILE_GAP)
      const wave = flood.surge
      const y = REST_Y - 2.6 * (1 - up) - wave * (0.62 + 0.1 * sin(now * 5 + k * 2))
      const spin = (1 - min(1, up)) * 0.8
      const tilt = 0.12 * wave * sin(now * 4 + k)
      at.position.set(x, y, z)
      at.rotation.set(0, spin + (upright(k) ? PI / 2 : 0), 0)
      at.scale.setScalar(up > 0 ? 1 : 0.001)
      at.updateMatrix()
      for (const part of parts.current) part?.setMatrixAt(k, at.matrix)
      const face = faces.current[k]
      if (!face) return
      face.visible = up > 0
      face.position.set(x, y + 0.0625, z)
      face.rotation.set(0, spin, tilt * 0.4)
    })
    for (const part of parts.current) if (part) part.instanceMatrix.needsUpdate = true
  })
  return (
    <group ref={holder}>
      <group ref={shown} visible={false}>
        {made.layers.map(([shape, material], i) => (
          <instancedMesh
            key={i}
            ref={(m) => {
              parts.current[i] = m
            }}
            args={[shape, material, RIFTS.length]}
            frustumCulled={false}
            receiveShadow
            renderOrder={i === 2 ? 2 : 0}
            raycast={() => null}
            dispose={null}
          />
        ))}
        {made.faces.map((shape, k) => (
          <mesh
            key={k}
            ref={(m) => {
              faces.current[k] = m
            }}
            geometry={shape}
            material={made.paper}
            receiveShadow
            raycast={() => null}
            dispose={null}
          />
        ))}
      </group>
    </group>
  )
})
