import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { IcosahedronGeometry, MeshStandardMaterial, Object3D, PlaneGeometry, type Group, type InstancedMesh, type Mesh } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { LOTUS_BASE, SKY_TILES, type SkyTile } from '@benden/rules'
import { SKY_COLOR, SKY_SIZE, placeNow, split } from './layout'
import { paint } from './look'
import { SKY_ART, SKY_INK } from './skyArt'
import { useCompiled } from './warm'

/** Tám ô mây và mười hai ô sen của đảo bay (CN-41); hai bộ hình dùng chung. */

const { sin, cos, min, max, PI } = Math
/** Mặt ô ngang mặt các ô đất. */
const REST_Y = -0.04
const POP_SECONDS = 0.7
const POP_GAP = 0.09
const PETALS = 10
const LOTUS = SKY_TILES.filter((t) => t.kind === 'lotus')
const own = <T extends MeshStandardMaterial>(material: T, more: Record<string, unknown> = {}): T => Object.assign(material, { defines: { ...OWN, ...more } })
/** Giữ màu riêng của ô: đảo bay nhuộm màu cả bàn, xem `board-v2/holy.ts`. */
const OWN = { STANDARD: '', RIENG: 1 }

function drawFace(g: CanvasRenderingContext2D, tile: SkyTile, small: boolean) {
  const color = SKY_COLOR[tile.power]
  g.fillStyle = '#F1E4C8'
  g.fillRect(0, 0, 512, 512)
  g.fillStyle = color
  g.fillRect(0, 0, 512, 64)
  g.save()
  // Bàn nhỏ thì bỏ tên, hình to hết ô.
  g.translate(256, small ? 290 : 230)
  g.scale(small ? 1.75 : 1.22, small ? 1.75 : 1.22)
  g.strokeStyle = SKY_INK
  g.fillStyle = color
  g.lineWidth = 15
  g.lineJoin = g.lineCap = 'round'
  SKY_ART[tile.power](g)
  g.restore()
  if (!small) {
    g.fillStyle = SKY_INK
    g.textAlign = 'center'
    g.font = '700 84px Fredoka, sans-serif'
    g.fillText(tile.name, 256, 460, 476)
  }
  g.strokeStyle = '#D9A13A'
  g.lineWidth = 20
  g.strokeRect(10, 10, 492, 492)
}

const at = new Object3D()
at.rotation.order = 'YXZ'
/** Chữ ở cạnh trên thì in xuôi với người ngồi trước bàn. */
const turnOf = (tile: SkyTile) => {
  const { rotation } = placeNow(tile.id)
  return tile.kind === 'cloud' && Math.abs(rotation) > 3 ? 0 : rotation
}
const popped = (t: number) => (t <= 0 ? 0 : 1 + 2.2 * (min(1, t) - 1) ** 3 + 1.2 * (min(1, t) - 1) ** 2)

export const SkyTiles = memo(function SkyTiles({ on, compact, shiny }: { on: boolean; compact: boolean; shiny: boolean }) {
  const holder = useRef<Group>(null)
  const shown = useRef<Group>(null)
  const slabs = useRef<InstancedMesh>(null)
  const petals = useRef<InstancedMesh>(null)
  const faces = useRef<(Mesh | null)[]>([])
  /** Mọc lên từ lúc nào; vào lại giữa ván thì đã mọc sẵn */
  const born = useRef(on ? -Infinity : NaN)
  const invalidate = useThree((s) => s.invalidate)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    const done = () => alive && setReady(true)
    document.fonts.load('700 20px Fredoka', 'Đào Tiên ệ').then(done, done)
    return () => {
      alive = false
    }
  }, [])
  const made = useMemo(
    () => ({
      slab: new RoundedBoxGeometry(SKY_SIZE, 0.16, SKY_SIZE, 3, 0.05),
      gold: own(new MeshStandardMaterial(shiny ? { color: '#c9973a', metalness: 0.7, roughness: 0.35 } : { color: '#F2BE4A', roughness: 0.45 })),
      petal: new IcosahedronGeometry(1, 2).scale(0.2, 0.05, 0.36),
      pink: own(new MeshStandardMaterial({ color: '#f3a9d6', roughness: 0.6, emissive: '#a4488f', emissiveIntensity: 0.45 })),
      face: new PlaneGeometry(SKY_SIZE - 0.08, SKY_SIZE - 0.08).rotateX(-PI / 2),
      // Nhiều ô sen cùng tên: mỗi phép một tấm hình là đủ.
      paper: new Map(SKY_TILES.map((t) => [t.power, own(new MeshStandardMaterial({ roughness: 0.6, emissive: '#fff', emissiveIntensity: 0.16 }), { HOLY: 1, MATO: 1 })])),
    }),
    [shiny],
  )
  useEffect(() => {
    if (!ready) return
    const size = compact ? 160 : 384
    const maps = [...made.paper].map(([power, paper]) => {
      const tile = SKY_TILES.find((t) => t.power === power)!
      const map = paint(size, size, (g) => {
        g.scale(size / 512, size / 512)
        drawFace(g, tile, compact)
      })
      Object.assign(paper, { map, emissiveMap: map, needsUpdate: true })
      return map
    })
    invalidate()
    return () => maps.forEach((map) => map.dispose())
  }, [made, ready, compact, invalidate])
  useEffect(
    () => () => {
      for (const x of [made.slab, made.gold, made.petal, made.pink, made.face, ...made.paper.values()]) x.dispose()
    },
    [made],
  )
  useCompiled(holder)
  useEffect(() => invalidate(), [on, invalidate])
  useFrame(() => {
    shown.current!.visible = on && ready
    if (!on) {
      born.current = NaN
      return
    }
    const now = performance.now() / 1000
    if (Number.isNaN(born.current)) born.current = now
    SKY_TILES.forEach((tile, k) => {
      const cloud = tile.kind === 'cloud'
      // Ô mây theo bốn góc đang rời ra; ô sen bật lên lần lượt sau đó.
      const q = max(1e-3, popped(cloud ? (split.part - 0.5) / 0.5 - k * 0.04 : (now - born.current - 1.6 - (k - 8) * POP_GAP) / POP_SECONDS))
      const { x, z, y = 0 } = placeNow(tile.id)
      at.position.set(x, y + REST_Y, z)
      at.rotation.set(0, turnOf(tile), 0)
      at.scale.setScalar(q)
      at.updateMatrix()
      slabs.current!.setMatrixAt(k, at.matrix)
      const face = faces.current[k]
      if (face) {
        face.position.set(x, y + REST_Y + 0.085 * q, z)
        face.rotation.y = turnOf(tile)
        face.scale.setScalar(q)
      }
      if (cloud) return
      for (let j = 0; j < PETALS; j++) {
        const a = (j / PETALS) * 2 * PI
        const low = j % 2
        const r = SKY_SIZE * (low ? 0.6 : 0.5)
        at.position.set(x + sin(a) * r, y + REST_Y - 0.13 - 0.05 * low, z + cos(a) * r)
        at.rotation.set(low ? -0.3 : -0.6, a, 0)
        at.scale.setScalar(q * SKY_SIZE)
        at.updateMatrix()
        petals.current!.setMatrixAt((tile.id - LOTUS_BASE) * PETALS + j, at.matrix)
      }
    })
    slabs.current!.instanceMatrix.needsUpdate = true
    petals.current!.instanceMatrix.needsUpdate = true
    if (now - born.current < 4) invalidate()
  })
  return (
    <group ref={holder}>
      <group ref={shown} visible={false}>
        <instancedMesh ref={slabs} args={[made.slab, made.gold, SKY_TILES.length]} frustumCulled={false} castShadow receiveShadow raycast={() => null} dispose={null} />
        <instancedMesh ref={petals} args={[made.petal, made.pink, LOTUS.length * PETALS]} frustumCulled={false} raycast={() => null} dispose={null} />
        {SKY_TILES.map((tile, k) => (
          <mesh
            key={tile.id}
            ref={(m) => {
              faces.current[k] = m
            }}
            geometry={made.face}
            material={made.paper.get(tile.power)!}
            receiveShadow
            raycast={() => null}
            dispose={null}
          />
        ))}
      </group>
    </group>
  )
})
