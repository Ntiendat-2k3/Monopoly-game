import { memo, useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Group, Mesh, Vector3, type OrthographicCamera } from 'three'
import dragonPack from '../assets/v2/rong.bin?url'
import { characterStyle } from '../characters'
import { placeNow, split } from '../board/layout'
import { EMERGE, lake } from '../board/lake'
import { isSky, isTet, omens } from '../board/omens'
import { moved } from '../board/rest'
import { SINK_SECONDS, flood } from '../board/sinking'
import { useCompiled } from '../board/warm'
import { pause } from '../steps'
import { createBreath } from './dragonBreath'
import { createRise } from './dragonRise'
import { dragonShapes } from './dragonShape'
import { bend, poseLegs, shadowMaterial, skin, skinMaterial } from './dragonSkin'
import { createSpray } from './dragonSpray'
import { FACING, createSwim } from './dragonSwim'
import { flight } from './flight'
import { readModels } from './models'
import { gunzip } from './pack'
import { SEA_DEEP, SUN, pack, shared } from './shared'
import { smooth } from './shore'
import { setApart, sink, splash, startSink, stepSink, stopSink, syncMurk } from './sink'
import { island } from './split'

const loadDragon = pack(dragonPack)

async function build() {
  const { mau } = await loadDragon()
  const shapes = await dragonShapes(await readModels(await gunzip(mau!)))
  const beast = new Group()
  for (const part of ['body', 'carved', 'spikes', 'mouth'] as const) {
    const mesh = new Mesh(shapes[part], skinMaterial(part))
    mesh.customDepthMaterial = shadowMaterial(part)
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    // Sau đất và đáy biển, trước mặt nước.
    mesh.renderOrder = 3
    beast.add(mesh)
  }
  await pause()
  const spray = createSpray()
  await pause()
  const rise = createRise()
  const breath = createBreath()
  setApart(island.y > 0)
  const all = new Group().add(beast, breath.points, spray.group, rise.group)
  all.traverse((o) => void (o.raycast = () => {}))
  return { all, beast, breath, spray, rise }
}

type Built = Awaited<ReturnType<typeof build>>
let building: Promise<Built> | null = null

/** Rồng ngủ quanh đảo, đầu gác lên mỏm cát (CN-32). Tải sau cùng, lỗi thì không có rồng, ván vẫn chơi được. */
export const Dragon = memo(function Dragon() {
  const [built, setBuilt] = useState<Built | null>(null)
  useEffect(() => {
    let alive = true
    omens.coming = true
    building ??= build()
    building.then(
      (b) => alive && setBuilt(b),
      (err: unknown) => {
        building = null
        omens.coming = false
        console.warn('Không dựng được rồng', err)
      },
    )
    return () => {
      alive = false
      omens.coming = false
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
/** Lưng ngả về đâu khi thân dựng đứng: ở hồ thì cả con, trên mỏm cát thì chỉ khúc cổ đang ngẩng. */
const LAKE_LEAN = { x: -0.4 * FACING.x, z: -0.4 * FACING.z }
const lean = { x: 0, z: 0 }
const NECK_LEAN = { x: 0, z: 0 }
/** Giữa hồ rồng nhìn hơi lệch khỏi người xem, cho thấy cả một bên mặt. */
const SIDELONG = 0.3
/** Điểm máy đang ngắm. */
const aim = new Vector3()
const NECK = 4
/** Giữa hồ, trên hải đăng: hai tay buông xuống trước ngực, vuốt xoè ra. */
const REACH = 0.85
const ORIGIN = new Vector3()
const [nape, snout] = [new Vector3(), new Vector3()]

function Life({ built }: { built: Built }) {
  const holder = useRef<Group>(null)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const [swim] = useState(() => createSwim())
  const clock = useRef({ last: shared.uTime.value, seen: 0, gloom: Infinity, dim: false, until: 0 })
  useCompiled(holder)

  useEffect(
    () =>
      omens.listen((omen) => {
        if (isTet(omen)) return false
        // Còn đang biên dịch thì chưa ai thấy rồng: coi như chưa có, khỏi gầm suông (CN-32/AC-18).
        if (!holder.current?.visible) return false
        clock.current.until = performance.now() + STIR_MS
        lake.busy = true
        invalidate()
        if (isSky(omen)) return false
        if (omen.kind === 'sink') {
          clock.current.until = performance.now() + SINK_SECONDS * 1000
          startSink(swim)
          return true
        }
        if (sink.on) stopSink(swim)
        if (omen.kind === 'roar') {
          swim.roar()
          if (omen.angry) clock.current.gloom = 0
        }
        else if (omen.kind === 'dive') {
          swim.dive()
          clock.current.gloom = 0
        } else if (omen.kind === 'pearl') {
          const { x, z } = placeNow(omen.tile)
          built.spray.throwPearl(x, z, swim.state.mode === 'rest' && swim.state.visible)
        } else if (omen.kind === 'coil') {
          skin.uCrown.value.set(characterStyle(omen.winner).color)
          swim.coil()
        } else if (omen.kind === 'spray' || omen.kind === 'demand' || omen.kind === 'snatch') {
          lake.rising = swim.fountain(omen.kind, omen.kind === 'demand' || (omen.kind === 'spray' && !!omen.stay))
          if (omen.kind === 'snatch') built.spray.offer((omen.from ?? []).map(placeNow), lake.rising + 0.25)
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
      stopSink(null)
      flood.surge = 0
      Object.assign(lake, { clear: 0, quake: 0, rising: 0, wanted: false, busy: false })
      gl.toneMappingExposure = EXPOSURE
      shared.uDeep.value.copy(DEEP)
      shared.uSunLight.value.copy(SUNLIGHT)
    },
    [gl],
  )

  useFrame(({ camera, controls }) => {
    if (omens.coming && holder.current?.visible) omens.coming = false
    aim.copy((controls as { target?: Vector3 } | null)?.target ?? ORIGIN)
    const c = clock.current
    const time = shared.uTime.value
    const dt = Math.min(0.1, Math.max(0, time - c.last))
    c.last = time
    if (lake.wanted) swim.yield()
    lake.wanted = false
    // Tiếng và thẻ báo chạy theo đồng hồ thật: máy khựng hay tab vừa ẩn thì rồng đi bù cho kịp, không diễn trễ.
    const now = performance.now()
    let left = c.seen > 0 && lake.busy ? Math.min(sink.on ? SINK_SECONDS : 12, Math.max(dt, (now - c.seen) / 1000)) : dt
    c.seen = now
    swim.face(Math.atan2(camera.position.x - aim.x, camera.position.z - aim.z) + SIDELONG, left)
    for (; left > 0; left -= 0.1) {
      const step = Math.min(0.1, left)
      swim.step(step)
      if (sink.on) stepSink(step, swim)
    }
    if (sink.on) moved()
    // Đảo đã vỡ: rồng phá nước giữa hồ thì sóng dội ra bốn khe, tám ô nhấp nhô (CN-39).
    const wave = split.on && !sink.on ? swim.state.lake : Infinity
    const surge = smooth(EMERGE - 0.15, EMERGE + 0.35, wave) * (1 - smooth(EMERGE + 1.85, EMERGE + 3.4, wave))
    if (surge > 0 && flood.surge === 0) splash.fill(time, 2)
    flood.surge = surge
    if (!sink.on) shared.uWhirlpool.value = 0.75 * surge
    const busy = sink.on || swim.awake() || c.gloom <= GLOOM_SECONDS || performance.now() < c.until
    // Vừa có việc mà cảnh nền đang nghỉ thì gọi nó chạy lại.
    if (busy && !lake.busy) invalidate()
    lake.busy = busy
    const { visible, jaw, mode, rage, size, lid, breath, wake, adrift } = flight.on ? flight.state : swim.state
    lake.clear = Math.max(swim.state.clear, sink.clear)
    built.beast.visible = visible
    if (visible) {
      const resting = mode === 'rest'
      Object.assign(NECK_LEAN, { x: -0.55 * wake, z: -0.75 * wake })
      if (mode === 'lake') {
        Object.assign(lean, LAKE_LEAN)
        swim.turned(lean)
        bend(swim.place, lean)
      }
      else if (mode === 'flight') bend(flight.place, flight.lean)
      else bend(swim.place, NECK_LEAN, resting ? NECK : 0)
      poseLegs(mode, time)
      skin.uRage.value = rage
      skin.uSize.value = size
      skin.uLid.value = lid
      skin.uBreath.value = breath
      skin.uPlant.value = 1 - adrift
      skin.uReach.value = resting ? 0 : REACH + 0.09 * Math.sin(time * 2.1)
      // Nằm trên cát thì có bóng; giữa hồ thì thôi, khỏi vẽ cả con lần thứ hai ở mỗi khung.
      for (const part of built.beast.children) part.castShadow = resting && adrift < 1
      if (resting && (wake > 0 || (adrift > 0 && adrift < 1))) moved()
      skin.uJaw.value = jaw
      skin.uCrowned.value = mode === 'coil' ? Math.min(1, skin.uCrowned.value + dt * 0.6) : 0
    }
    const pixels = (camera as OrthographicCamera).zoom * gl.getPixelRatio()
    // Ngủ thì hơi thở phả ra từ hai lỗ mũi.
    built.breath.points.visible = visible && mode === 'rest' && lid > 0.5
    if (built.breath.points.visible) {
      const { uFrom, uDir, uPixels } = built.breath.uniforms
      swim.place(0.9, nape)
      swim.place(1.3, snout)
      uDir.value.subVectors(nape, snout).normalize()
      uFrom.value.copy(nape).addScaledVector(uDir.value, 2.55)
      uFrom.value.y += 0.12
      uPixels.value = pixels
    }
    built.spray.update(dt, time, swim, pixels)
    built.rise.update(dt, swim, pixels)
    const rise = built.rise.state
    lake.quake = Math.max(rise.quake, Math.min(1, sink.quake * 0.6))

    // Trời tối lại: có người cháy túi, bão, hay rồng trồi lên giữa hồ; sét thì loé trắng.
    if (c.gloom > GLOOM_SECONDS && rise.dark === 0 && sink.dark === 0 && !c.dim) return syncMurk()
    c.gloom += dt
    const dark = Math.max(smooth(0, 1.2, c.gloom) * (1 - smooth(GLOOM_SECONDS - 2.5, GLOOM_SECONDS, c.gloom)), 1.25 * rise.dark, 1.15 * sink.dark)
    c.dim = dark > 0
    gl.toneMappingExposure = EXPOSURE * (1 - 0.38 * dark + 0.5 * rise.flash + 0.75 * sink.flash)
    shared.uDeep.value.copy(DEEP).multiplyScalar(1 - 0.55 * dark)
    shared.uSunLight.value.copy(SUNLIGHT).multiplyScalar(1 - 0.5 * dark)
    syncMurk()
  })
  return (
    <group ref={holder}>
      <primitive object={built.all} />
    </group>
  )
}
