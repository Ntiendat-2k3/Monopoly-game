import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferGeometry, Float32BufferAttribute, type MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three'
import { BOARD, priceOf, type Tile } from '@benden/rules'
import { dusk } from './dusk'
import { DISTRICT_COLOR, STRIP_DEPTH, TILE_DEPTH, isCorner, isTurned, onTile, tilePlacement, type BoardShape } from './layout'
import { paint } from './look'

/** Ảnh chung: 36 ô cạnh xếp 9 × 4, bốn góc nằm hàng cuối. Đơn vị là bề rộng một ô cạnh. */
const COLUMNS = 9
const ROWS = 4
const WIDTH = COLUMNS
const HEIGHT = ROWS * TILE_DEPTH + TILE_DEPTH
/** Điểm ảnh trên một đơn vị bàn: tên và giá cần nét khi phóng gần, số ô thì chữ to và bàn đang nhỏ. */
const NAME_PIXELS = 300
const NUMBER_PIXELS = 128
/** Mặt in nhỏ hơn ô, chừa viền kem của đế. */
const INSET = 0.09
const FACE_Y = 0.0415

/** Chỗ của một ô trong ảnh chung: trái, trên. */
function cell(id: number): [number, number] {
  if (isCorner(id)) return [(id / 10) * TILE_DEPTH, ROWS * TILE_DEPTH]
  const n = id - Math.floor(id / 10) - 1
  return [n % COLUMNS, Math.floor(n / COLUMNS) * TILE_DEPTH]
}

const BACKGROUND: Record<Exclude<Tile['kind'], 'lot'>, string> = {
  station: '#E3DEF7',
  utility: '#D5EFF7',
  event: '#FFEFC9',
  fee: '#FBD9E2',
  salary: '#FFD78A',
  signalLost: '#FFD78A',
  festival: '#FFD78A',
  transfer: '#FFD78A',
}

function wrap(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && g.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

const H = 768
/** Vẽ một mặt ô theo khung 512 × 768 (góc 768 × 768) của bản mẫu. */
function drawFace(g: CanvasRenderingContext2D, tile: Tile, numbers: boolean, shape: BoardShape) {
  const corner = isCorner(tile.id)
  const W = corner ? H : 512
  const lot = tile.kind === 'lot'
  // Chữ xoay ngược thì dải màu nằm dưới, để trên bàn vẫn ở mép trong.
  const turned = isTurned(tile.id, shape)
  const strip = Math.round((STRIP_DEPTH / (TILE_DEPTH - INSET)) * H)
  g.fillStyle = lot ? '#FFFBF2' : BACKGROUND[tile.kind]
  g.fillRect(0, 0, W, H)
  if (lot) {
    g.fillStyle = DISTRICT_COLOR[tile.district]
    g.fillRect(0, turned ? H - strip : 0, W, strip)
  }
  g.textAlign = 'center'
  g.fillStyle = '#2B2350'
  if (numbers) {
    g.font = `600 ${corner ? 230 : 240}px Fredoka, sans-serif`
    g.fillText(String(tile.id).padStart(2, '0'), W / 2, corner ? 690 : turned ? 340 : 600)
    return
  }
  g.font = `600 ${corner ? 96 : 82}px Fredoka, sans-serif`
  let y = corner ? 690 : turned ? 262 : 355
  const lines = wrap(g, tile.name, W - 36)
  // Ba dòng thì nhích lên cho khỏi chạm dòng giá.
  if (lines.length > 2) y -= 40
  for (const line of lines) {
    g.fillText(line, W / 2, y)
    y += corner ? 100 : 84
  }
  const price = priceOf(tile.id)
  if (price) {
    g.font = '500 78px Fredoka, sans-serif'
    g.fillText(String(price), W / 2, turned ? H - strip - 30 : H - 44)
  }
}

const drawAll = (numbers: boolean, pixels: number, shape: BoardShape) =>
  paint(WIDTH * pixels, HEIGHT * pixels, (g) => {
    for (const tile of BOARD) {
      const [x, y] = cell(tile.id)
      const { width } = tilePlacement(tile.id, 'vuong')
      g.save()
      g.beginPath()
      g.rect(x * pixels, y * pixels, width * pixels, TILE_DEPTH * pixels)
      g.clip()
      g.translate(x * pixels, y * pixels)
      g.scale((width * pixels) / (isCorner(tile.id) ? H : 512), (TILE_DEPTH * pixels) / H)
      drawFace(g, tile, numbers, shape)
      g.restore()
    }
  })

/** Mặt in của 40 ô gộp thành một lưới, mỗi ô lấy một phần của ảnh chung. */
function faceGeometry(shape: BoardShape) {
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (const { id } of BOARD) {
    const { width, depth } = tilePlacement(id, 'vuong')
    const { inner, outer } = tilePlacement(id, shape)
    const [left, top] = cell(id)
    const flip = isTurned(id, shape) ? -1 : 1
    /** Bốn góc: dọc theo ô, từ giữa ra mép ngoài, và chỗ lấy trong ảnh của ô. */
    const quad = (...corners: (readonly [along: number, out: number, u: number, v: number])[]) => {
      const base = position.length / 3
      for (const [along, out, u, v] of corners) {
        const p = onTile(id, along, out, shape)
        position.push(p.x, FACE_Y, p.z)
        normal.push(0, 1, 0)
        uv.push((left + u * width) / WIDTH, 1 - (top + (1 - v) * depth) / HEIGHT)
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
    const [w, d] = [(width - INSET) / 2, (depth - INSET) / 2]
    quad(...([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([u, v]) => [(2 * u - 1) * w * flip, (1 - 2 * v) * d * flip, u, v] as const))
    if (inner === undefined || outer === undefined) continue
    // Ô ở khúc cong xòe ra ngoài: chữ giữ nguyên ở giữa, hai bên bù bằng màu ở mép ảnh.
    const [near, far] = [(inner - INSET) / 2, (outer - INSET) / 2]
    for (const side of [-1, 1]) {
      const u = side < 0 ? 0.015 : 0.985
      const rim = [[side * w, d, u, 0], [side * far, d, u, 0], [side * near, -d, u, 1], [side * w, -d, u, 1]] as const
      quad(...(side < 0 ? [...rim].reverse() : rim))
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}

/** Chất của mặt ô, đế ô ở mỗi bộ hình. */
export type Finish = Pick<MeshStandardMaterialParameters, 'color' | 'roughness' | 'envMapIntensity'> & { defines?: Record<string, unknown> }
const PLAIN: Finish = { roughness: 0.8 }
const NIGHT_GLOW = 0.42

/** Mặt in của ô: dải màu khu, tên, giá; bàn nhỏ thì chỉ còn số ô (CN-15/AC-15). */
export function TileFaces({ numbers, shape, finish = PLAIN }: { numbers: boolean; shape: BoardShape; finish?: Finish }) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const geometry = useMemo(() => faceGeometry(shape), [shape])
  useEffect(() => () => geometry.dispose(), [geometry])
  const blank = useMemo(
    () =>
      paint(4, 4, (g) => {
        g.fillStyle = '#FFFBF2'
        g.fillRect(0, 0, 4, 4)
      }),
    [],
  )
  const [ready, setReady] = useState(false)
  // Vẽ khi đã có Fredoka, không thì chữ ra font hệ thống.
  useEffect(() => {
    let alive = true
    const done = () => alive && setReady(true)
    Promise.all([document.fonts.load('600 20px Fredoka', 'Bến'), document.fonts.load('600 20px Fredoka', 'ệ')]).then(done, done)
    return () => {
      alive = false
    }
  }, [])
  // Vẽ sẵn cả hai: camera phóng vào hay lùi ra chỉ đổi ảnh đang dùng, không phải vẽ lại chữ giữa lúc bay.
  const textures = useMemo(() => (ready ? ([drawAll(false, NAME_PIXELS, shape), drawAll(true, NUMBER_PIXELS, shape)] as const) : null), [ready, shape])
  useEffect(() => {
    textures?.forEach((texture) => gl.initTexture(texture))
    invalidate()
    return () => textures?.forEach((texture) => texture.dispose())
  }, [textures, gl, invalidate])
  useEffect(() => invalidate(), [numbers, invalidate])
  // Đêm Tết tối trời: mặt ô tự hắt sáng cho đọc được tên, như có đèn lồng rọi vào (CN-42/AC-19).
  const material = useRef<MeshStandardMaterial>(null)
  useFrame(() => {
    if (shape === 'u' && material.current) material.current.emissiveIntensity = dusk.value * NIGHT_GLOW
  })
  const map = textures?.[numbers ? 1 : 0] ?? blank
  return (
    <mesh geometry={geometry} frustumCulled={false} receiveShadow>
      <meshStandardMaterial ref={material} map={map} {...(shape === 'u' && { emissiveMap: map, emissive: '#FFD9A8', emissiveIntensity: 0 })} {...finish} />
    </mesh>
  )
}
