import { CylinderGeometry, DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, type Quaternion, Vector3 } from 'three'
import { placeNow } from '../board/layout'
import { STILL, dealer, drawing, quiet, smooth } from './matter'
import { tinted } from './kit'

const MOST = 120
type Coin = { from: Vector3; to: Vector3; start: number; high: number; spin: number }
const NOWHERE = new Matrix4().makeScale(0, 0, 0)

/** Xu bay từ chỗ này sang chỗ kia theo vòng cung. */
export function coins() {
  const mesh = quiet(new InstancedMesh(tinted(new CylinderGeometry(0.1, 0.1, 0.03, 14).rotateX(Math.PI / 2), '#ffc63a', { rough: 0.3, metal: 0.55, shine: 0.25 }), STILL, MOST))
  mesh.frustumCulled = false
  mesh.visible = false
  const random = dealer(17)
  const o = new Object3D()
  let flying: Coin[] = []
  return {
    mesh,
    /** `count` đồng từ `from` tới `to`, đồng đầu bay lúc `start`, giây theo `performance.now()`. */
    toss(from: Vector3, to: Vector3, start: number, count: number, spread = 0.25) {
      const near = (p: Vector3) => p.clone().add(new Vector3((random() - 0.5) * 2 * spread, 0, (random() - 0.5) * 2 * spread))
      for (let i = 0; i < count && flying.length < MOST; i++) flying.push({ from: near(from), to: near(to), start: start + i * 0.08 + random() * 0.05, high: 1.2 + random() * 0.8, spin: random() * 6 })
    },
    clear() {
      flying = []
      mesh.visible = false
    },
    /** Trả về còn đồng nào đang bay không. */
    set(t: number, seconds = 1.05): boolean {
      let left = false
      flying.forEach(({ from, to, start, high, spin }, i) => {
        const k = (t - start) / seconds
        left ||= k < 1.15
        if (k <= 0 || k >= 1.15) return mesh.setMatrixAt(i, NOWHERE)
        const e = Math.min(1, k)
        o.position.lerpVectors(from, to, smooth(0, 1, e))
        o.position.y += from.y > 4 ? 0 : 4 * e * (1 - e) * high
        o.rotation.set(0.4, spin + t * 7, 0)
        o.scale.setScalar(1.5 * smooth(0, 0.12, k) * (1 - smooth(1, 1.15, k)))
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
      })
      mesh.count = Math.max(1, flying.length)
      mesh.instanceMatrix.needsUpdate = true
      mesh.visible = left
      return left
    },
  }
}

/** Bao lì xì bay từ đình tới người được lì xì, mở ra tiền. */
export function envelope() {
  const map = drawing(256, 384, (g) => {
    g.fillStyle = '#d81a14'
    g.fillRect(0, 0, 256, 384)
    g.strokeStyle = '#ffd24a'
    g.lineWidth = 12
    g.strokeRect(14, 14, 228, 356)
    g.fillStyle = '#ffd24a'
    g.beginPath()
    g.arc(128, 150, 66, 0, 7)
    g.fill()
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#c0160f'
    g.font = '700 74px Fredoka'
    g.fillText('LỘC', 128, 156, 116)
    g.fillStyle = '#ffd24a'
    g.font = '700 54px Fredoka'
    g.fillText('LÌ XÌ', 128, 290)
  })
  const mesh = quiet(new Mesh(new PlaneGeometry(0.62, 0.93), new MeshBasicMaterial({ map, side: DoubleSide, toneMapped: false, depthTest: false, transparent: true })))
  mesh.renderOrder = 15
  mesh.visible = false
  let [start, tile] = [-Infinity, 0]
  return {
    mesh,
    send(to: number, now: number) {
      tile = to
      start = now
    },
    /** Trả về còn đang bay không. */
    set(now: number, facing: Quaternion, from: Vector3): boolean {
      const t = (now - start) / 1000
      mesh.visible = t < 2.9
      if (!mesh.visible) return false
      const { x, z } = placeNow(tile)
      const k = smooth(0, 1.5, t)
      mesh.position.set(from.x + (x - from.x) * k, from.y + (1.5 - from.y) * k + 4 * k * (1 - k) * 2.2, from.z + (z - from.z) * k)
      mesh.quaternion.copy(facing)
      mesh.rotateZ(0.5 * (1 - k) * Math.sin(t * 7) + 0.08 * Math.sin(t * 5))
      mesh.scale.setScalar(1.7 * (0.5 + 0.5 * k) * smooth(0, 0.2, t) * (1 - smooth(2.6, 2.9, t)))
      return true
    },
  }
}
