import { CylinderGeometry, InstancedMesh, Matrix4, Object3D, Vector3 } from 'three'
import { STILL, dealer, quiet, smooth } from './matter'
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
    /** `count` đồng từ `from` tới `to`, đồng đầu bay lúc `start` (giây của cảnh). */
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
