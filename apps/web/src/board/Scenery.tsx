import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF, useProgress } from '@react-three/drei'
import type { Group, Material, Mesh, Vector3 } from 'three'
import { brighten } from './look'
import { useCompiled } from './warm'
import { fadingMaterial, hides, type Volume } from './fade'
import { Fallback } from './Fallback'
import { placeTileModels, type PlacedTileModel, type TileModel } from './placement'

// Vite trả đường dẫn có mã băm nội dung (CN-21); khoá là đường dẫn nguồn.
const URLS = import.meta.glob<string>('../assets/models/scenery/*.glb', { query: '?url', import: 'default', eager: true })
const urlOf = (name: TileModel | 'ben-cang') => URLS[`../assets/models/scenery/${name}.glb`]!

const PLACED = placeTileModels()
for (const model of new Set(PLACED.map((p) => p.model))) useGLTF.preload(urlOf(model))

/** Phần trên đế của mẫu ô, mờ đi khi che quân (AC-05). */
const UPPER: Volume = { wide: 1, deep: 0.7, from: 0.42, top: 2.25 }

/** Mặt kè của bến ngang mặt ô (đế mẫu cao 0,11). */
const HARBOR_Y = -0.11
const HARBOR_SIZE = 4.92

/** Màu khối thay thế, theo gờ đế của từng mẫu. */
const MODEL_COLOR: Record<TileModel, string> = {
  pha: '#19C6D8',
  'phong-bi': '#FF177F',
  'nhan-luong': '#FFCA34',
  'mat-tin-hieu': '#D8432F',
  'phi-ha-tang': '#FF9A3D',
  'dieu-chuyen': '#8C7CFF',
}

/** Các mesh của một mẫu; hình học và vật liệu dùng chung giữa mọi chỗ đặt mẫu đó. */
function useParts(name: TileModel | 'ben-cang') {
  const { scene } = useGLTF(urlOf(name))
  const invalidate = useThree((s) => s.invalidate)
  const parts = useMemo(() => {
    const list: Mesh[] = []
    brighten(scene)
    scene.traverse((o) => {
      if ((o as Mesh).isMesh) list.push(o as Mesh)
    })
    return list
  }, [scene])
  useEffect(() => invalidate(), [parts, invalidate])
  return parts
}

// Hình học và vật liệu gốc là của bộ nhớ đệm `useGLTF`: gỡ khỏi bàn thì không huỷ (`dispose={null}`).

function HarborModel() {
  const parts = useParts('ben-cang')
  const group = useRef<Group>(null)
  useCompiled(group)
  return (
    <group ref={group}>
      {parts.map((p) => (
        <mesh key={p.uuid} geometry={p.geometry} material={p.material} receiveShadow castShadow dispose={null} />
      ))}
    </group>
  )
}

/** Mô hình một ô; che quân thì đổi sang vật liệu đục lưới điểm. */
function Model({ item, tokens }: { item: PlacedTileModel; tokens: readonly Vector3[] }) {
  const parts = useParts(item.model)
  const meshes = useRef<(Mesh | null)[]>([])
  const group = useRef<Group>(null)
  useCompiled(group)
  const faded = useMemo(() => parts.map((p) => fadingMaterial(p.material as Material, UPPER.from, false)), [parts])
  useEffect(() => () => faded.forEach((m) => m.dispose()), [faded])
  useFrame(({ camera }) => {
    const hiding = hides(camera, item, UPPER, tokens)
    meshes.current.forEach((m, i) => {
      if (m) m.material = hiding ? faded[i]! : parts[i]!.material
    })
  })
  return (
    <group ref={group}>
      {parts.map((p, i) => (
        <mesh
          key={p.uuid}
          ref={(m) => {
            meshes.current[i] = m
          }}
          geometry={p.geometry}
          material={p.material}
          castShadow
          receiveShadow
          dispose={null}
        >
          {/* Bản ẩn dùng vật liệu mờ: biên dịch cùng lúc, tới khi che quân thì đổi không khựng. */}
          <mesh visible={false} geometry={p.geometry} material={faded[i]!} receiveShadow dispose={null} />
        </mesh>
      ))}
    </group>
  )
}

function Block({ item }: { item: PlacedTileModel }) {
  return (
    <mesh position={[0, 0.7, 0]}>
      <boxGeometry args={[1.8, 1.4, 1.4]} />
      <meshStandardMaterial color={MODEL_COLOR[item.model]} />
    </mesh>
  )
}

function Water() {
  return (
    <mesh position={[0, 0.025, 0]}>
      <boxGeometry args={[HARBOR_SIZE, 0.05, HARBOR_SIZE]} />
      <meshStandardMaterial color="#123A66" />
    </mesh>
  )
}

/** Bến cảng là cảnh nền: chỉ tải khi mọi mô hình khác đã xong hoặc lỗi (YC-36). */
function Harbor() {
  const settled = useProgress((s) => !s.active && s.total > 0)
  const [wanted, setWanted] = useState(false)
  useEffect(() => {
    if (!settled) return
    useGLTF.preload(urlOf('ben-cang'))
    setWanted(true)
  }, [settled])
  return (
    <group position={[0, HARBOR_Y, 0]}>
      {wanted ? (
        <Fallback fallback={<Water />}>
          <Suspense fallback={<Water />}>
            <HarborModel />
          </Suspense>
        </Fallback>
      ) : (
        <Water />
      )}
    </group>
  )
}

/** Mô hình chín ô không phải lô và bến cảng giữa bàn (CN-18). Không đổi theo ván. */
export function Scenery({
  tokens,
  onPick,
}: {
  /** Chỗ đứng của các quân, để mô hình ô không che */
  tokens: readonly Vector3[]
  onPick: (e: ThreeEvent<MouseEvent>, tile: number) => void
}) {
  return (
    <>
      {PLACED.map((item) => (
        <group
          key={item.tile}
          position={[item.x, 0.01, item.z]}
          rotation={[0, item.yaw, 0]}
          // Tỷ lệ X âm là lật gương; three tự đổi chiều mặt cho mesh thường.
          scale={[item.mirrored ? -item.scale : item.scale, item.scale, item.scale]}
          onClick={(e: ThreeEvent<MouseEvent>) => onPick(e, item.tile)}
        >
          <Fallback fallback={<Block item={item} />}>
            <Suspense fallback={<Block item={item} />}>
              <Model item={item} tokens={tokens} />
            </Suspense>
          </Fallback>
        </group>
      ))}
      <Harbor />
    </>
  )
}
