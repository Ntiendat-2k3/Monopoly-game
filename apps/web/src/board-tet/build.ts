import { Group, InstancedMesh, Mesh, MeshDepthMaterial } from 'three'
import { pause } from '../steps'
import { curtain, dome, petals } from './air'
import { days } from './days'
import { ground } from './ground'
import { hall, street } from './homes'
import { fireworks } from './fireworks'
import { drawFloor, halo, makeKit, type Kit } from './kit'
import { lanterns, posts } from './lamps'
import { detail } from './matter'
import { loadModels, thinner } from './models'
import { lions } from './lions'
import { coins, envelope } from './money'
import { dragon, palanquin } from './parade'
import { yard } from './yard'

export type Village = {
  root: Group
  kit: Kit
  /** Cờ trên cây đèn bung ra tới đâu */
  unfurl: (open: number) => void
  /** Vòm trời, chỉ hiện lúc máy quay lên hình */
  sky: Mesh
  /** Hoa đào che màn; nằm ngoài `root` vì hiện cả lúc còn bàn vuông */
  curtain: Mesh
  night: ReturnType<typeof fireworks>
  coins: ReturnType<typeof coins>
  envelope: ReturnType<typeof envelope>
  /** Lân, sư tử, rồng: có từ mùng Một */
  troupe: Group
  lions: ReturnType<typeof lions>
  /** Nhìn cả bàn thì dùng bản ít tam giác hơn */
  thin: (thin: boolean) => void
  /** Vật tự chuyển động theo giờ của cảnh */
  move: (t: number) => void
}

/** Bóng cũng đứng yên lúc các ô bay sang chữ U, như vật (`matter`). */
const SHADOW = new MeshDepthMaterial()
SHADOW.defines = { FIXED: 1 }

/** Dựng cả làng, mỗi nhịp một phần: ván đang chơi không đứng hình. */
async function make(light: boolean): Promise<Village> {
  await Promise.all([loadModels(), document.fonts.load('700 60px Fredoka', 'ĐÌNH LÀNG'), document.fonts.load('600 60px Fredoka', 'ĐÌNH LÀNG')])
  detail.light = light
  const kit = makeKit()
  ground(kit)
  await pause()
  const puppets = await yard(kit)
  await pause()
  hall(kit)
  await pause()
  street(kit)
  await pause()
  const unfurl = posts(kit)
  await pause()
  lanterns(kit)
  await pause()
  const props = await days(kit)
  kit.layer('always').add(petals())
  for (const [name, list] of kit.glows) {
    const points = halo(list)
    points.userData.free = true
    kit.layer(name).add(points)
  }
  drawFloor(kit, new Set())
  await pause()
  const [sky, night, money, lucky] = [dome(), fireworks(), coins(), envelope()]
  const [pride, long, shrine] = [lions(), dragon(), palanquin()]
  const troupe = new Group().add(pride.root, long.root)
  troupe.visible = false
  kit.layer('palanquin').add(...shrine.parts)
  const root = new Group().add(...kit.layers.values(), sky, night.root, money.mesh, lucky.mesh, troupe)
  root.traverse((o) => {
    if (o instanceof Mesh && o.castShadow) o.customDepthMaterial ??= SHADOW
  })
  return {
    root,
    kit,
    sky,
    curtain: curtain(),
    night,
    coins: money,
    envelope: lucky,
    troupe,
    lions: pride,
    unfurl,
    thin: thinner(root),
    move: (t) => {
      puppets(t)
      props(t)
      if (troupe.visible) {
        long.move(t)
        pride.move(t, performance.now())
      }
      if (kit.layers.get('palanquin')!.visible) shrine.move(t)
    },
  }
}

let made: { light: boolean; village: Promise<Village> } | null = null
/** Gọi nhiều lần chỉ dựng một lần; đổi mức nhẹ thì dựng lại, xong lượt trước mới tới lượt sau. */
export function village(light: boolean): Promise<Village> {
  if (made?.light === light) return made.village
  const before = made?.village
  const village = (async () => {
    const old = await before?.catch(() => null)
    const next = await make(light)
    old?.root.traverse((o) => void (o instanceof InstancedMesh && o.dispose()))
    return next
  })()
  made = { light, village }
  village.catch(() => {
    if (made?.village === village) made = null
  })
  return village
}
