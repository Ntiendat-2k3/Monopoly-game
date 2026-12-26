import { memo, useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Group, Mesh, type OrthographicCamera } from 'three'
import dragonPack from '../assets/v2/rong.bin?url'
import { characterStyle } from '../characters'
import { tilePlacement } from '../board/layout'
import { lake } from '../board/lake'
import { omens } from '../board/omens'
import { useCompiled } from '../board/warm'
import { pause } from '../steps'
import { createRise } from './dragonRise'
import { dragonShapes } from './dragonShape'
import { bend, dragonSkins, skin } from './dragonSkin'
import { createSpray } from './dragonSpray'
import { FACING, createSwim } from './dragonSwim'
import { readModels } from './models'
import { gunzip } from './pack'
import { SEA_DEEP, SUN, pack, shared } from './shared'
import { smooth } from './shore'

const loadDragon = pack(dragonPack)

async function build() {
  const { mau } = await loadDragon()
  const shapes = await dragonShapes(await readModels(await gunzip(mau!)))
  const skins = dragonSkins()
  const beast = new Group()
  for (const part of ['body', 'carved', 'hair', 'mouth'] as const) {
    const mesh = new Mesh(shapes[part], skins[part])
    mesh.frustumCulled = false
    // Sau đất và đáy biển, trước mặt nước.
    mesh.renderOrder = 3
    beast.add(mesh)
  }
  await pause()
  const spray = createSpray()
  await pause()
  const rise = createRise()
  const all = new Group().add(beast, spray.group, rise.group)
  all.traverse((o) => void (o.raycast = () => {}))
  return { all, beast, spray, rise }
}

type Built = Awaited<ReturnType<typeof build>>
let building: Promise<Built> | null = null

/** Rồng nằm quấn quanh đảo (CN-32). Tải sau cùng, lỗi thì không có rồng, ván vẫn chơi được. */
export const Dragon = memo(function Dragon() {
  const [built, setBuilt] = useState<Built | null>(null)
  useEffect(() => {
    let alive = true
    building ??= build()
    building.then(
      (b) => alive && setBuilt(b),
      (err: unknown) => {
        building = null
        console.warn('Không dựng được rồng', err)
      },
    )
    return () => {
      alive = false
    }
  }, [])
  return built && <Life built={built} />
})

const EXPOSURE = 0.92
const DEEP = new Color(SEA_DEEP)
const SUNLIGHT = new Color(SUN.color).multiplyScalar(SUN.power)
/** Có người cháy túi thì trời biển tối đi chừng này giây. */
const GLOOM_SECONDS = 7
/** Có chuyện thì cảnh nền chạy ít nhất chừng này, đủ cho viên ngọc bay tới nơi và nước lặng lại. */
const STIR_MS = 6000

function Life({ built }: { built: Built }) {
  const holder = useRef<Group>(null)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const portrait = useThree((s) => s.size.width < s.size.height)
  const [swim] = useState(() => createSwim())
  const clock = useRef({ last: shared.uTime.value, gloom: Infinity, dim: false, until: 0 })
  useCompiled(holder)
  useEffect(() => swim.face(portrait), [swim, portrait])

  useEffect(
    () =>
      omens.listen((omen) => {
        clock.current.until = performance.now() + STIR_MS
        lake.busy = true
        invalidate()
        if (omen.kind === 'roar') swim.roar()
        else if (omen.kind === 'dive') {
          swim.dive()
          clock.current.gloom = 0
        } else if (omen.kind === 'pearl') {
          const { x, z } = tilePlacement(omen.tile)
          built.spray.throwPearl(x, z, swim.state.mode === 'rest' && swim.state.visible)
        } else if (omen.kind === 'coil') {
          skin.uCrown.value.set(characterStyle(omen.winner).color)
          swim.coil()
        } else if (omen.kind === 'spray' || omen.kind === 'demand' || omen.kind === 'snatch') {
          lake.rising = swim.fountain(omen.kind, omen.kind === 'demand' || (omen.kind === 'spray' && !!omen.stay))
          if (omen.kind === 'snatch') built.spray.offer((omen.from ?? []).map(tilePlacement), lake.rising + 0.25)
        }
        else if (omen.kind === 'storm') clock.current.gloom = 0
        else swim.calm()
        return true
      }),
    [swim, built, invalidate],
  )
  // Bỏ rồng giữa lúc trời đang tối thì trả lại ánh sáng.
  useEffect(
    () => () => {
      Object.assign(lake, { clear: 0, quake: 0, rising: 0, wanted: false, busy: false })
      gl.toneMappingExposure = EXPOSURE
      shared.uDeep.value.copy(DEEP)
      shared.uSunLight.value.copy(SUNLIGHT)
    },
    [gl],
  )

  useFrame(({ camera }) => {
    const c = clock.current
    const time = shared.uTime.value
    const dt = Math.min(0.1, Math.max(0, time - c.last))
    c.last = time
    if (lake.wanted) swim.yield()
    lake.wanted = false
    swim.step(dt)
    const busy = swim.awake() || c.gloom <= GLOOM_SECONDS || performance.now() < c.until
    // Vừa có việc mà cảnh nền đang nghỉ thì gọi nó chạy lại.
    if (busy && !lake.busy) invalidate()
    lake.busy = busy
    const { visible, jaw, mode, clear, rage, size, stir } = swim.state
    lake.clear = clear
    built.beast.visible = visible
    if (visible) {
      bend(swim.place, mode === 'lake' ? FACING : null)
      skin.uRage.value = rage
      skin.uSize.value = size
      // Nằm yên thì luồng sáng dọc thân trôi thật chậm.
      skin.uFlow.value += dt * (0.35 + 1.4 * stir)
      skin.uJaw.value = jaw
      skin.uCrowned.value = mode === 'coil' ? Math.min(1, skin.uCrowned.value + dt * 0.6) : 0
    }
    const pixels = (camera as OrthographicCamera).zoom * gl.getPixelRatio()
    built.spray.update(dt, time, swim, pixels)
    built.rise.update(dt, swim, pixels)
    const rise = built.rise.state
    lake.quake = rise.quake

    // Trời tối lại: có người cháy túi, bão, hay rồng trồi lên giữa hồ; sét thì loé trắng.
    if (c.gloom > GLOOM_SECONDS && rise.dark === 0 && !c.dim) return
    c.gloom += dt
    const dark = Math.max(smooth(0, 1.2, c.gloom) * (1 - smooth(GLOOM_SECONDS - 2.5, GLOOM_SECONDS, c.gloom)), 1.25 * rise.dark)
    c.dim = dark > 0
    gl.toneMappingExposure = EXPOSURE * (1 - 0.38 * dark + 0.5 * rise.flash)
    shared.uDeep.value.copy(DEEP).multiplyScalar(1 - 0.55 * dark)
    shared.uSunLight.value.copy(SUNLIGHT).multiplyScalar(1 - 0.5 * dark)
  })
  return (
    <group ref={holder}>
      <primitive object={built.all} />
    </group>
  )
}
