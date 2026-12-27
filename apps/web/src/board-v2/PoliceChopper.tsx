import { PoliceChopper as Any } from '../board/PoliceChopper'
import { useModels } from './loadModels'
import { materialOf } from './materials'

const paint = () => materialOf('gop')

/** Sơn cùng vật liệu với phố. Gói hình đang tải thì để trống: xin vật liệu trước khi có ảnh là hỏng cả bộ; tải lỗi thì sơn thường. */
export function PoliceChopper() {
  const models = useModels()
  return models && <Any paint={models === 'lỗi' ? undefined : paint} />
}
