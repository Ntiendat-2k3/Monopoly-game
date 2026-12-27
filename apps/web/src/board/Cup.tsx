import { LatheGeometry, Vector2 } from 'three'
import { GLAZE, painted } from './parts'
import { pinned } from './pinned'

/** Bán kính lòng đĩa và chiều cao cốc: đủ chỗ cho hai viên xúc xắc. */
export const CUP_HEIGHT = 1.5
const RIM = 1.06

const lathe = (points: [number, number][]) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 40)

const GOLD = '#FFB829'

const PLATE = pinned(painted([
  [lathe([[0, -0.06], [0.8, -0.06], [1.36, 0.06], [1.4, 0.1], [1.33, 0.1], [1.1, 0.01], [0, 0]]), '#FFF6E6'],
  [lathe([[1.33, 0.1], [1.4, 0.1], [1.42, 0.12], [1.38, 0.14], [1.32, 0.12], [1.33, 0.1]]), GOLD],
]))

const CUP = pinned(painted([
  [lathe([[RIM - 0.07, 0], [RIM, 0], [RIM - 0.04, 0.3], [0.84, 1.1], [0.74, CUP_HEIGHT - 0.1], [0.62, CUP_HEIGHT], [0, CUP_HEIGHT]]), '#E8356D'],
  [lathe([[RIM + 0.005, 0], [RIM + 0.05, 0.03], [RIM + 0.05, 0.12], [RIM - 0.01, 0.15]]), GOLD],
  [lathe([[0.98, 0.52], [1.0, 0.54], [0.97, 0.66], [0.94, 0.66]]), GOLD],
  // đế cốc: vành rỗng giữa
  [lathe([[0.46, CUP_HEIGHT - 0.02], [0.43, CUP_HEIGHT + 0.12], [0.35, CUP_HEIGHT + 0.12], [0.34, CUP_HEIGHT]]), GOLD],
]))

/** Đĩa sứ viền vàng, mặt đĩa ở cao độ 0. */
export const Plate = () => <mesh geometry={PLATE} material={GLAZE} castShadow receiveShadow dispose={null} />

/** Cốc úp, miệng ở cao độ 0. */
export const Cup = () => <mesh geometry={CUP} material={GLAZE} castShadow dispose={null} />
