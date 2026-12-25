import { memo, useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Group, Mesh, type OrthographicCamera } from 'three'
import dragonPack from '../assets/v2/rong.bin?url'
import { characterStyle } from '../characters'
import { tilePlacement } from '../board/layout'
import { omens } from '../board/omens'
import { useCompiled } from '../board/warm'
import { dragonShapes } from './dragonShape'
import { bend, dragonSkins, skin } from './dragonSkin'
import { createSpray } from './dragonSpray'
import { createSwim } from './dragonSwim'
import { readModels } from './models'
import { gunzip } from './pack'
import { SEA_DEEP, SUN, pack, shared } from './shared'
import { smooth } from './shore'

const loadDragon = pack(dragonPack)

async function build() {
  const { mau } = await loadDragon()
  const shapes = await dragonShapes(readModels(await gunzip(mau!)))
  const skins = dragonSkins()
  const beast = new Group()
  for (const part of ['body', 'carved', 'hair', 'mouth'] as const) {
    const mesh = new Mesh(shapes[part], skins[part])
    mesh.frustumCulled = false
    // Sau đất và đáy biển, trước mặt nước.
    mesh.renderOrder = 3
    beast.add(mesh)
  }
  const spray = createSpray()
  const all = new Group().add(beast, spray.group)
  all.traverse((o) => void (o.raycast = () => {}))
  return { all, beast, spray }
}

type Built = Awaited<ReturnType<typeof build>>
let building: Promise<Built> | null = null

/** Rồng quanh đảo (CN-32). Tải sau cùng, lỗi thì không có rồng, ván vẫn chơi được. */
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

function Life({ built }: { built: Built }) {
  const holder = useRef<Group>(null)
  const gl = useThree((s) => s.gl)
  const get = useThree((s) => s.get)
  const [swim] = useState(() => createSwim())
  const clock = useRef({ last: shared.uTime.value, gloom: Infinity })
  useCompiled(holder)

  useEffect(
    () =>
      omens.listen((omen) => {
        const { width, height } = get().size
        if (omen.kind === 'roar') swim.roar(width < height)
        else if (omen.kind === 'dive') {
          swim.dive()
          clock.current.gloom = 0
        } else if (omen.kind === 'pearl') {
          const { x, z } = tilePlacement(omen.tile)
          built.spray.throwPearl(x, z, swim.state.mode === 'visit')
        } else if (omen.kind === 'coil') {
          skin.uCrown.value.set(characterStyle(omen.winner).color)
          swim.coil()
        } else if (omen.kind === 'spray' || omen.kind === 'snatch') swim.fountain(omen.kind)
        else if (omen.kind === 'storm') clock.current.gloom = 0
        else swim.calm()
        return true
      }),
    [swim, built, get],
  )
  // Bỏ rồng giữa lúc trời đang tối thì trả lại ánh sáng.
  useEffect(
    () => () => {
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
    swim.step(dt)
    const { visible, jaw, mode } = swim.state
    built.beast.visible = visible
    if (visible) {
      bend(swim.place)
      skin.uJaw.value = jaw
      skin.uCrowned.value = mode === 'coil' ? Math.min(1, skin.uCrowned.value + dt * 0.6) : 0
    }
    built.spray.update(dt, time, swim, (camera as OrthographicCamera).zoom * gl.getPixelRatio())

    if (c.gloom > GLOOM_SECONDS) return
    c.gloom += dt
    const dark = smooth(0, 1.2, c.gloom) * (1 - smooth(GLOOM_SECONDS - 2.5, GLOOM_SECONDS, c.gloom))
    gl.toneMappingExposure = EXPOSURE * (1 - 0.38 * dark)
    shared.uDeep.value.copy(DEEP).multiplyScalar(1 - 0.55 * dark)
    shared.uSunLight.value.copy(SUNLIGHT).multiplyScalar(1 - 0.5 * dark)
  })
  return (
    <group ref={holder}>
      <primitive object={built.all} />
    </group>
  )
}
