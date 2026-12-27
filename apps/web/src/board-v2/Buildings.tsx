import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Group, InstancedBufferAttribute, InstancedMesh, Object3D, type Material } from 'three'
import { HOTEL_LEVEL } from '@benden/rules'
import { Block, Buildings as OldBuildings, type BuildingsProps } from '../board/Buildings'
import { fadingMaterial, hides, type Volume } from '../board/fade'
import { GROW_MS, growth, stepRow, syncRows, useShown, type RowState } from '../board/growing'
import { shiftOf } from '../board/layout'
import { ROW_SHADOW } from '../board/parts'
import { HOUSE_GAP, placeBuildings, type Levels } from '../board/placement'
import { moved } from '../board/rest'
import { useCompiled } from '../board/warm'
import { blend } from './blend'
import { HOTEL_SIZE, HOUSE_MODELS, HOUSE_SIZE, LOTS, MOST_HOUSES, hotelWall, houseModel } from './homes'
import { useModels } from './loadModels'
import { materialOf } from './materials'
import { toGeometry, type Models, type Part } from './models'
import { TILE_Y } from './tileLayout'

/** Phần mờ đi khi che quân, theo mét của mẫu: tầng trên của nhà, khối tháp của khách sạn. */
const HOUSE: Volume = { wide: 1.45, deep: 1.6, from: 1.9, top: 4.8 }
const HOTEL: Volume = { wide: 4.7, deep: 3.9, from: 4.1, top: 28 }

const made = new Map<string, Material>()
function homeMaterial(name: string, from: number) {
  const key = `${name}:${from}`
  let material = made.get(key)
  if (!material) made.set(key, (material = fadingMaterial(materialOf(name, true), from, true)))
  return material
}

/** Chỉ tường và mái đổ bóng: cửa, lan can nằm trong bóng của chúng. */
const CASTS = new Set(['vua', 'ngoi'])

/** Một mẫu vẽ gộp, mỗi vật liệu một lệnh. Chỉ xếp những chiếc đang có; `tiles[i]` là ô của chiếc thứ i. */
type Batch = { meshes: InstancedMesh[]; fade: InstancedBufferAttribute; tiles: number[]; painted: InstancedMesh | null }

function batch(all: readonly Part[], most: number, from: number, paint = false): Batch {
  const parts = blend(all)
  const fade = new InstancedBufferAttribute(new Float32Array(most), 1)
  const tiles: number[] = []
  const white = new Color(1, 1, 1)
  const meshes = parts.map((part) => {
    const shape = toGeometry(part)
    shape.setAttribute('aFade', fade)
    const mesh = new InstancedMesh(shape, homeMaterial(part.material, from), most)
    for (let i = 0; i < most; i++) mesh.setColorAt(i, white)
    mesh.count = 0
    mesh.castShadow = CASTS.has(part.material)
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.customDepthMaterial = ROW_SHADOW
    mesh.userData.tiles = tiles
    return mesh
  })
  return { meshes, fade, tiles, painted: paint ? meshes[parts.findIndex((p) => p.material === 'vua')]! : null }
}

const at = new Object3D()
const wall = new Color()
/** Thêm một chiếc vào mẫu gộp. */
function add({ meshes, tiles, painted }: Batch, tile: number, x: number, z: number, yaw: number, wide: number, high: number) {
  if (wide < 1e-3 || high < 1e-3) return
  at.position.set(x, TILE_Y, z)
  at.rotation.set(0, yaw, 0)
  at.scale.set(wide, high, wide)
  at.updateMatrix()
  for (const mesh of meshes) mesh.setMatrixAt(tiles.length, at.matrix)
  const [r, g, b] = hotelWall(tile)
  painted?.setColorAt(tiles.length, wall.setRGB(r, g, b))
  tiles.push(tile)
}
function finish({ meshes, tiles, painted }: Batch) {
  for (const mesh of meshes) {
    mesh.count = tiles.length
    mesh.instanceMatrix.needsUpdate = true
    // Three giữ hình bao cũ sau khi đổi ma trận: chạm sẽ trượt.
    mesh.boundingSphere = null
  }
  if (painted?.instanceColor) painted.instanceColor.needsUpdate = true
}
/** Đánh dấu chiếc nào đang che quân. */
function fadeOut({ fade, tiles }: Batch, hiding: ReadonlySet<number>) {
  tiles.forEach((tile, i) => {
    const hidden = Number(hiding.has(tile))
    if (fade.getX(i) === hidden) return
    fade.setX(i, hidden)
    fade.needsUpdate = true
  })
}

/** Nhà và khách sạn của v2 (CN-31). Đang tải lâu thì hiện khối, tải lỗi thì dùng nhà của v1. */
export function Buildings(props: BuildingsProps) {
  const models = useModels()
  const key = JSON.stringify(props.levels)
  const placed = useMemo(() => placeBuildings(JSON.parse(key) as Levels), [key])
  if (models === 'lỗi') return <OldBuildings {...props} />
  if (!models) return placed.map((item) => <Block key={item.key} item={item} onPick={props.onPick} />)
  return <Homes models={models} placed={placed} {...props} />
}

function Homes({ models, placed, live, reduced, tokens, onPick }: BuildingsProps & { models: Models; placed: ReturnType<typeof placeBuildings> }) {
  const invalidate = useThree((s) => s.invalidate)
  const shown = useShown(placed, live, reduced)
  const built = useMemo(() => {
    const houses = HOUSE_MODELS.map((name) => batch(models[name]!, MOST_HOUSES, HOUSE.from))
    const hotels = batch(models.khachsan!, LOTS.length, HOTEL.from, true)
    return { houses, hotels, all: new Group().add(...houses.flatMap((b) => b.meshes), ...hotels.meshes) }
  }, [models])
  useEffect(() => () => built.all.traverse((o) => void (o instanceof InstancedMesh && (o.geometry.dispose(), o.dispose()))), [built])
  const holder = useRef<Group>(null)
  useCompiled(holder)

  const rows = useRef(new Map<number, RowState>())
  /** Có gì đổi thì xếp lại tất cả, tối đa 88 nhà: rẻ hơn giữ chỗ cho cả nhà chưa có. */
  const dirty = useRef(true)
  useLayoutEffect(() => {
    syncRows(rows.current, shown.filter((s) => s.item.level < HOTEL_LEVEL), reduced)
    dirty.current = true
    invalidate()
  }, [shown, reduced, built, invalidate])

  useFrame(({ camera }) => {
    const { houses, hotels } = built
    const batches = [...houses, hotels]
    if (dirty.current) {
      let busy = false
      for (const b of batches) b.tiles.length = 0
      for (const [tile, row] of rows.current) {
        const { item } = row.seen
        if (!row.done) busy = stepRow(row) || busy
        row.slots.forEach((s, i) => add(houses[houseModel(tile, i)]!, tile, item.x + s.x * Math.cos(item.yaw), item.z - s.x * Math.sin(item.yaw), item.yaw, HOUSE_SIZE * s.size, HOUSE_SIZE * s.size))
      }
      const now = performance.now()
      for (const { item, mode, start } of shown) {
        if (item.level !== HOTEL_LEVEL) continue
        const [wide, high] = growth(mode, start, now)
        add(hotels, item.tile, item.x, item.z, item.yaw, HOTEL_SIZE * wide, HOTEL_SIZE * high)
        busy ||= mode !== 'still' && now < start + GROW_MS
      }
      batches.forEach(finish)
      moved()
      dirty.current = busy
      if (busy) invalidate()
    }
    const hiding = new Set<number>()
    for (const { item, mode } of shown) {
      if (mode === 'out') continue
      const hotel = item.level === HOTEL_LEVEL
      const volume = hotel ? HOTEL : { ...HOUSE, wide: HOUSE.wide + ((item.level - 1) * HOUSE_GAP) / 2 / HOUSE_SIZE }
      // Nhà dạt theo mảnh đảo của nó, quân thì đứng ở chỗ thật.
      const [dx, dz] = shiftOf(item.tile)
      if (hides(camera, { x: item.x + dx, z: item.z + dz, yaw: item.yaw, scale: hotel ? HOTEL_SIZE : HOUSE_SIZE }, volume, tokens)) hiding.add(item.tile)
    }
    for (const b of batches) fadeOut(b, hiding)
  })
  return (
    <group ref={holder}>
      <primitive
        object={built.all}
        onClick={(e: Parameters<typeof onPick>[0]) => {
          const tile = e.instanceId === undefined ? undefined : (e.object.userData.tiles as number[] | undefined)?.[e.instanceId]
          if (tile !== undefined) onPick(e, tile)
        }}
      />
    </group>
  )
}
