import { BoxGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, Shape, SphereGeometry, TorusGeometry, type BufferGeometry, type ColorRepresentation } from 'three'
import { BOARD } from '@benden/rules'
import { onTile, tilePlacement, type BoardShape } from './layout'
import { Kit } from './townShape'

/*
 * Mô hình nhỏ trên các ô không phải đất. Cùng nét với thị trấn: khối tròn trịa, màu phẳng ở đỉnh, gộp hết vào một lưới.
 * Mỗi mẫu dựng quanh gốc, mặt tiền +Z; ô cạnh cho phép rộng 0,9 sâu 0,46, góc rộng 1,2 sâu 0,8.
 */

const CREAM = '#FFF6E6'
const GOLD = '#FFC93C'
const INK = '#3B3166'

/** Hình phẳng có bề dày, đứng thẳng quay mặt ra +Z. */
function plate(k: Kit, points: readonly (readonly [number, number])[], thick: number, color: ColorRepresentation, x: number, y: number, z: number) {
  const s = new Shape()
  points.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)))
  k.put(new ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }), color, x, y, z - thick / 2)
}
const BOLT = [[0.03, 0.17], [-0.075, 0.0], [-0.012, 0.0], [-0.04, -0.15], [0.075, 0.035], [0.012, 0.035]] as const
function heart(k: Kit, size: number, color: string, x: number, y: number, z: number) {
  const s = new Shape()
  s.moveTo(0, -size)
  s.bezierCurveTo(-size * 1.5, -size * 0.1, -size * 0.9, size * 1.1, 0, size * 0.42)
  s.bezierCurveTo(size * 0.9, size * 1.1, size * 1.5, -size * 0.1, 0, -size)
  k.put(new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 6 }), color, x, y, z - 0.025)
}

/** 00 Lãnh Lương: cây rút tiền nhả tờ bạc, hai chồng xu. */
function payday(k: Kit) {
  k.box(1.14, 0.03, 0.74, '#F2B84B', 0, 0, 0)
  k.box(0.46, 0.62, 0.3, '#2FA66A', -0.16, 0.03, -0.1)
  k.box(0.52, 0.07, 0.36, '#1F7F4E', -0.16, 0.65, -0.1)
  k.box(0.32, 0.18, 0.02, '#BDF3FF', -0.16, 0.4, 0.055)
  k.box(0.34, 0.05, 0.08, '#176B40', -0.16, 0.28, 0.07)
  k.box(0.22, 0.015, 0.2, '#B9F0B2', -0.16, 0.27, 0.16, 0.35)
  k.put(new CylinderGeometry(0.13, 0.13, 0.05, 18), GOLD, -0.16, 0.84, -0.1, Math.PI / 2)
  k.put(new CylinderGeometry(0.085, 0.085, 0.06, 18), '#FFE48A', -0.16, 0.84, -0.1, Math.PI / 2)
  const pile = (x: number, z: number, n: number) => {
    for (let i = 0; i < n; i++) k.pole(0.1, 0.1, 0.042, i % 2 ? '#FFD85E' : '#F2A91E', x + (i % 3) * 0.008, 0.03 + i * 0.044, z, 14)
  }
  pile(0.24, -0.12, 9)
  pile(0.44, 0.02, 5)
  pile(0.22, 0.14, 3)
}

/** 10 Đảo Mất Sóng: nhà tù có song sắt, chòi canh, cột phát sóng gãy. */
function jail(k: Kit) {
  k.box(1.2, 0.03, 0.8, '#E9D9A8', 0, 0, 0)
  // Buồng giam mở mặt trước, song sắt.
  k.box(0.74, 0.46, 0.05, '#8D8AA8', -0.16, 0.03, -0.3)
  for (const x of [-0.505, 0.185]) k.box(0.05, 0.46, 0.5, '#A5A2BF', x, 0.03, -0.07)
  k.box(0.64, 0.02, 0.44, '#6E6A8C', -0.16, 0.03, -0.07)
  k.box(0.8, 0.07, 0.58, '#77739A', -0.16, 0.49, -0.07)
  for (let i = 0; i < 6; i++) k.pole(0.014, 0.014, 0.46, '#4A4668', -0.42 + i * 0.104, 0.03, 0.16, 6)
  k.box(0.66, 0.03, 0.03, '#4A4668', -0.16, 0.26, 0.16)
  k.box(0.3, 0.1, 0.03, '#E8476A', -0.16, 0.57, 0.18)
  k.box(0.22, 0.03, 0.032, CREAM, -0.16, 0.605, 0.182)
  // Chòi canh có đèn pha.
  for (const x of [-0.08, 0.08]) for (const z of [-0.08, 0.08]) k.pole(0.014, 0.018, 0.56, '#8A5A3C', 0.42 + x, 0.03, -0.12 + z, 6)
  k.box(0.26, 0.12, 0.26, '#B9794E', 0.42, 0.57, -0.12)
  k.put(new ConeGeometry(0.24, 0.17, 4), '#E2574C', 0.42, 0.9, -0.12, 0, Math.PI / 4)
  for (const x of [-0.1, 0.1]) k.pole(0.01, 0.01, 0.14, '#8A5A3C', 0.42 + x, 0.68, -0.02, 5)
  k.put(new SphereGeometry(0.05, 8, 6), '#FFE98A', 0.42, 0.75, 0.0)
  k.put(new TorusGeometry(0.06, 0.018, 5, 12), '#C9C6DE', 0.36, 0.05, 0.24, Math.PI / 2)
  k.put(new TorusGeometry(0.06, 0.018, 5, 12), '#C9C6DE', 0.5, 0.05, 0.27, Math.PI / 2)
}

/** 20 Hội Chợ Quẩy: vòng ngựa gỗ dưới mái sọc. */
function carousel(k: Kit) {
  k.pole(0.5, 0.52, 0.07, '#E8476A', 0, 0, 0, 20)
  k.pole(0.46, 0.46, 0.02, CREAM, 0, 0.07, 0, 20)
  k.pole(0.07, 0.07, 0.5, GOLD, 0, 0.08, 0, 10)
  for (let i = 0; i < 12; i++) k.put(new ConeGeometry(0.54, 0.28, 1, 1, false, (i * Math.PI) / 6, Math.PI / 6), i % 2 ? '#E8476A' : CREAM, 0, 0.72, 0)
  k.pole(0.54, 0.54, 0.05, GOLD, 0, 0.55, 0, 12)
  k.put(new SphereGeometry(0.05, 8, 6), GOLD, 0, 0.89, 0)
  const coats = ['#8FD6E8', '#FF9DB0', '#C9B6F2', '#7BD389', '#FFD27A', '#FFF6E6']
  coats.forEach((coat, i) =>
    k.at(0, 0, (i * Math.PI) / 3, 1, () => {
      const y = i % 2 ? 0.2 : 0.27
      k.pole(0.01, 0.01, 0.47, '#F2B632', 0.33, 0.08, 0, 5)
      k.box(0.07, 0.08, 0.17, coat, 0.33, y, 0)
      k.box(0.05, 0.1, 0.05, coat, 0.33, y + 0.06, 0.09, -0.4)
      k.box(0.04, 0.05, 0.09, coat, 0.33, y + 0.13, 0.13)
      for (const a of [-1, 1]) k.box(0.02, 0.08, 0.02, '#8A5A3C', 0.33, y - 0.07, a * 0.06)
    }),
  )
}

/** 30 Bị Tóm: xe công an nháy đèn, rào chắn. */
function police(k: Kit) {
  k.box(1.16, 0.02, 0.76, '#7D7A96', 0, 0, 0)
  k.at(-0.02, -0.12, 0.12, 1, () => {
    k.box(0.86, 0.17, 0.4, CREAM, 0, 0.08, 0)
    k.box(0.87, 0.06, 0.41, '#2F5BD0', 0, 0.12, 0)
    k.box(0.46, 0.17, 0.35, CREAM, -0.03, 0.25, 0)
    k.box(0.38, 0.12, 0.36, '#4C86B8', -0.03, 0.27, 0)
    k.box(0.47, 0.11, 0.28, '#4C86B8', -0.03, 0.275, 0)
    k.box(0.05, 0.05, 0.3, '#4A4668', -0.03, 0.42, 0)
    k.box(0.09, 0.07, 0.13, '#FF3B4E', -0.03, 0.44, 0.08)
    k.box(0.09, 0.07, 0.13, '#3C7BFF', -0.03, 0.44, -0.08)
    for (const x of [-0.27, 0.27]) for (const z of [-0.19, 0.19]) k.put(new CylinderGeometry(0.085, 0.085, 0.07, 12), INK, x, 0.1, z, Math.PI / 2)
    for (const z of [-0.13, 0.13]) k.box(0.02, 0.06, 0.08, '#FFE98A', 0.43, 0.15, z)
  })
  for (let i = 0; i < 6; i++) k.box(0.13, 0.08, 0.035, i % 2 ? CREAM : '#E8476A', -0.33 + i * 0.13, 0.13, 0.31)
  for (const x of [-0.32, 0.31]) k.box(0.04, 0.2, 0.08, '#B9794E', x, 0.02, 0.31)
}

/** 04 Phạt Nguội: camera trên cột, đèn giao thông. */
function camera(k: Kit) {
  k.box(0.78, 0.02, 0.4, '#8D8AA8', 0, 0, 0)
  for (let i = 0; i < 4; i++) k.box(0.09, 0.006, 0.36, CREAM, -0.27 + i * 0.18, 0.02, 0)
  k.pole(0.022, 0.028, 0.54, '#5B5780', -0.24, 0.02, -0.08)
  k.box(0.3, 0.03, 0.03, '#5B5780', -0.1, 0.53, -0.08)
  k.box(0.17, 0.12, 0.2, CREAM, 0.03, 0.42, -0.04, 0.25)
  k.put(new CylinderGeometry(0.05, 0.05, 0.05, 12), INK, 0.03, 0.455, 0.075, Math.PI / 2 + 0.25)
  k.put(new CylinderGeometry(0.028, 0.028, 0.06, 10), '#FF3B4E', 0.03, 0.45, 0.08, Math.PI / 2 + 0.25)
  k.pole(0.018, 0.022, 0.2, '#5B5780', 0.29, 0.02, -0.02)
  k.box(0.12, 0.29, 0.1, INK, 0.29, 0.2, -0.02)
  ;['#FF3B4E', '#FFC93C', '#48C774'].forEach((c, i) => k.put(new SphereGeometry(0.036, 8, 6), c, 0.29, 0.43 - i * 0.085, 0.03))
}

/** 38 Mùa Cưới: cổng hoa có tim, phong bì mừng. */
function wedding(k: Kit) {
  k.box(0.8, 0.02, 0.42, '#FFE3EA', 0, 0, 0)
  k.box(0.2, 0.006, 0.4, '#E8476A', 0, 0.02, 0.01)
  for (const s of [-1, 1]) k.pole(0.022, 0.022, 0.32, CREAM, s * 0.24, 0.02, -0.06)
  k.put(new TorusGeometry(0.24, 0.026, 6, 14, Math.PI), CREAM, 0, 0.34, -0.06)
  for (let i = 0; i < 11; i++) {
    const a = (i / 10) * Math.PI
    k.put(new IcosahedronGeometry(i % 2 ? 0.05 : 0.042, 0), ['#FF7FA6', '#FFFDF6', '#FFB3C8'][i % 3]!, Math.cos(a) * 0.24, 0.34 + Math.sin(a) * 0.24, -0.04)
  }
  heart(k, 0.085, '#E8304F', 0, 0.42, -0.05)
  k.box(0.17, 0.12, 0.03, '#E8304F', 0.31, 0.02, 0.1, -0.25)
  k.box(0.05, 0.05, 0.034, GOLD, 0.31, 0.06, 0.105, -0.25)
  for (const [y, r] of [[0.02, 0.09], [0.09, 0.066], [0.15, 0.042]] as const) k.pole(r, r, 0.07, y === 0.09 ? '#FFB3C8' : '#FFFDF6', -0.31, y, 0.09, 12)
}

/** 12 Điện Chập Chờn: trạm biến áp, tia sét. */
function power(k: Kit) {
  k.box(0.82, 0.025, 0.42, '#C9C6DE', 0, 0, 0)
  k.box(0.34, 0.26, 0.24, '#5E93B8', -0.2, 0.025, -0.02)
  for (let i = 0; i < 4; i++) k.box(0.03, 0.2, 0.27, '#477796', -0.32 + i * 0.08, 0.05, -0.02)
  for (const x of [-0.29, -0.2, -0.11]) {
    k.pole(0.022, 0.03, 0.05, CREAM, x, 0.285, -0.02, 8)
    k.pole(0.03, 0.022, 0.05, '#E08A3A', x, 0.335, -0.02, 8)
  }
  for (const s of [-1, 1]) {
    k.put(new BoxGeometry(0.022, 0.56, 0.022), '#6B678F', 0.2 + s * 0.065, 0.3, -0.06, 0, 0, s * 0.15)
    k.put(new BoxGeometry(0.018, 0.2, 0.018), '#6B678F', 0.2, 0.2, -0.06, 0, 0, s * 0.8)
  }
  k.box(0.34, 0.022, 0.022, '#6B678F', 0.2, 0.46, -0.06)
  k.box(0.24, 0.022, 0.022, '#6B678F', 0.2, 0.55, -0.06)
  for (const x of [0.06, 0.34]) k.pole(0.014, 0.014, 0.05, '#E08A3A', x, 0.41, -0.06, 6)
  plate(k, BOLT, 0.05, '#FFD02E', 0.2, 0.22, 0.09)
}

/** 28 Nước Nhỏ Giọt: tháp nước, vòi rỉ từng giọt. */
function water(k: Kit) {
  k.box(0.8, 0.025, 0.42, '#C9C6DE', 0, 0, 0)
  for (const x of [-0.1, 0.1]) for (const z of [-0.1, 0.1]) k.pole(0.014, 0.018, 0.24, '#6B678F', -0.16 + x, 0.025, -0.03 + z, 6)
  k.pole(0.18, 0.18, 0.2, '#5CB7E8', -0.16, 0.25, -0.03, 16)
  for (const y of [0.29, 0.39]) k.pole(0.186, 0.186, 0.02, '#3E8EBF', -0.16, y, -0.03, 16)
  k.put(new ConeGeometry(0.21, 0.11, 16), '#E2574C', -0.16, 0.505, -0.03)
  k.pole(0.03, 0.03, 0.26, '#8D8AA8', 0.24, 0.025, -0.08, 8)
  k.box(0.05, 0.05, 0.2, '#8D8AA8', 0.24, 0.26, 0.0)
  k.box(0.13, 0.025, 0.03, '#E8476A', 0.24, 0.33, -0.05)
  k.put(new SphereGeometry(0.036, 8, 6), '#48B9E4', 0.24, 0.17, 0.09)
  k.put(new ConeGeometry(0.03, 0.06, 8), '#48B9E4', 0.24, 0.215, 0.09)
  k.pole(0.09, 0.09, 0.012, '#48B9E4', 0.24, 0.025, 0.09, 14)
}

/** Bến xe: chiếc xe khách và biển bến, mỗi bến một màu. */
function bus(k: Kit, color: string, trim: string) {
  k.box(0.88, 0.02, 0.42, '#8D8AA8', 0, 0, 0)
  k.box(0.62, 0.25, 0.26, color, -0.1, 0.075, -0.03)
  k.box(0.6, 0.035, 0.24, CREAM, -0.1, 0.325, -0.03)
  k.box(0.625, 0.045, 0.265, trim, -0.1, 0.12, -0.03)
  k.box(0.52, 0.095, 0.27, '#BFEAFA', -0.13, 0.205, -0.03)
  for (const x of [-0.27, -0.13, 0.01]) k.box(0.02, 0.095, 0.275, color, x, 0.205, -0.03)
  k.box(0.02, 0.12, 0.22, '#BFEAFA', 0.205, 0.18, -0.03)
  for (const x of [-0.28, 0.08]) for (const z of [-0.15, 0.09]) k.put(new CylinderGeometry(0.06, 0.06, 0.05, 12), INK, x, 0.075, z, Math.PI / 2)
  k.box(0.3, 0.06, 0.12, '#C98A58', -0.15, 0.36, -0.03)
  k.box(0.1, 0.08, 0.1, '#E8476A', 0.04, 0.36, -0.03)
  k.pole(0.012, 0.012, 0.4, '#5B5780', 0.34, 0.02, 0.02, 6)
  k.put(new CylinderGeometry(0.085, 0.085, 0.025, 16), '#3E6BD8', 0.34, 0.46, 0.02, Math.PI / 2)
  k.box(0.08, 0.05, 0.03, CREAM, 0.34, 0.435, 0.024)
}

/** Hên Xui: hộp quà nơ vàng. */
function gift(k: Kit) {
  k.box(0.32, 0.23, 0.3, '#E8304F', 0, 0.02, 0)
  k.box(0.37, 0.07, 0.35, '#C81F40', 0, 0.25, 0)
  k.box(0.07, 0.305, 0.36, GOLD, 0, 0.02, 0)
  k.box(0.38, 0.305, 0.07, GOLD, 0, 0.02, 0)
  for (const s of [-1, 1]) k.put(new TorusGeometry(0.06, 0.024, 6, 12), GOLD, s * 0.07, 0.37, 0, 0, 0, s * 0.5)
  k.box(0.13, 0.07, 0.13, '#3E8EE0', 0.3, 0.02, 0.08, 0, 0.4)
  k.box(0.04, 0.075, 0.135, CREAM, 0.3, 0.02, 0.08, 0, 0.4)
  for (const [x, z] of [[-0.31, 0.1], [-0.25, 0.14]] as const) k.pole(0.055, 0.055, 0.022, GOLD, x, 0.02, z, 12)
}

/** Trời Ơi: mây giông thả tia sét. */
function storm(k: Kit) {
  for (const [x, y, z, r] of [[-0.17, 0.42, 0, 0.105], [0, 0.46, -0.02, 0.145], [0.17, 0.42, 0, 0.11], [0.06, 0.39, 0.06, 0.1], [-0.08, 0.39, 0.05, 0.1]] as const)
    k.put(new IcosahedronGeometry(r, 1), y > 0.45 ? '#8E88B5' : '#7A74A4', x, y, z)
  plate(k, BOLT.map(([a, b]) => [a * 1.15, b * 1.05] as const), 0.05, '#FFD02E', 0.02, 0.2, 0.03)
  for (const [x, y] of [[-0.2, 0.2], [-0.13, 0.12], [0.2, 0.22], [0.14, 0.11]] as const) k.put(new ConeGeometry(0.018, 0.07, 6), '#5CB7E8', x, y, 0.02)
  k.pole(0.17, 0.17, 0.014, '#5CB7E8', 0, 0.015, 0.02, 16)
}

const BUSES: Record<number, readonly [string, string]> = { 5: ['#FF8A5C', '#C9573E'], 15: ['#4FB6E8', '#2F7FA8'], 25: ['#FFC93C', '#E08A3A'], 35: ['#7BD389', '#3C8F63'] }

/** Mọi mô hình của các ô không phải đất. */
export function buildProps(shape: BoardShape = 'vuong'): BufferGeometry {
  const k = new Kit()
  for (const tile of BOARD) {
    if (tile.kind === 'lot') continue
    const corner = tile.id % 10 === 0
    const p = onTile(tile.id, 0, corner ? -0.2 : -0.47, shape)
    k.at(p.x, p.z, tilePlacement(tile.id, shape).rotation, 1, () => {
      if (tile.kind === 'salary') payday(k)
      else if (tile.kind === 'signalLost') k.at(0, -0.08, Math.PI / 2, 0.86, () => jail(k)) // song sắt quay về người xem
      else if (tile.kind === 'festival') k.at(0, -0.1, 0, 0.8, () => carousel(k)) // nhỏ lại cho thấy tên ô phía sau
      else if (tile.kind === 'transfer') police(k)
      else if (tile.kind === 'fee') (tile.id === 4 ? camera : wedding)(k)
      else if (tile.kind === 'utility') (tile.id === 12 ? power : water)(k)
      else if (tile.kind === 'station') bus(k, ...BUSES[tile.id]!)
      else if (tile.kind === 'event') (tile.deck === 'hen-xui' ? gift : storm)(k)
    })
  }
  return k.merge()
}
