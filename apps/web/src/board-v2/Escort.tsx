import { split } from '../board/layout'
import { PoliceChopper } from './PoliceChopper'
import { useSkyPack } from './skyPack'

/** Ai chở quân vào tù và ra tù khi đường đã đứt: trên trời là rồng cai ngục, dưới biển là trực thăng cảnh sát. */
export function Escort() {
  const pack = useSkyPack(false)
  return pack && split.sky ? <pack.Guard /> : <PoliceChopper />
}
