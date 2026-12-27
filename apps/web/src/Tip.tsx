import { useEffect, useRef, useState } from 'react'
import { markTip, readTips } from './tips'

/** Mẹo cho ván đầu (YC-110), mỗi mẹo hiện một lần. Không mách trước hậu quả bất ngờ (BR-CN28-06). */
const TIPS = {
  roll: 'Bấm nút vàng để xóc. Ra đôi thì xong việc còn được xóc tiếp.',
  buy: 'Mua rồi thì ai ghé ô này cũng phải trả bạn. Có nhà thì thu nhiều hơn.',
  build: 'Mỗi lần ghé lại đất của mình là một lần được xây thêm.',
  takeover: 'Trả gấp đôi vốn là lấy được ô này, trừ khi nó đã có khách sạn.',
  debt: 'Bấm Bán ở từng món tới khi đủ, rồi bấm nút vàng để trả.',
  ghost: 'Cháy túi thì thành ma! Bấm Đi ám, chọn ô nào bạn bè sắp đi tới.',
  look: 'Trong lúc chờ, chạm một ô trên bàn để xem giá thuê.',
  slow: 'Máy vẽ hơi chậm. Vào Tuỳ chọn, hạ Đồ họa xuống cho mượt.',
} as const
export type TipId = keyof typeof TIPS

/** Mẹo của việc đang chờ; đã xem hay bấm Đã hiểu thì thôi. `slow`: máy vẽ chậm, nhắc chuyện đó trước. */
export function Tip({ id: task, slow }: { id: TipId | null; slow: boolean }) {
  const [seen, setSeen] = useState(readTips)
  const id = slow && !seen.includes('slow') ? 'slow' : task
  const mark = (done: string) => {
    markTip(done)
    setSeen((was) => (was.includes(done) ? was : [...was, done]))
  }
  // Qua việc khác là coi như đã đọc.
  const last = useRef<TipId | null>(null)
  useEffect(() => {
    if (last.current && last.current !== id) mark(last.current)
    last.current = id
    // Chuyện máy chậm chỉ nhắc một lần trong đời: hiện ra là ghi luôn, kể cả khi người chơi mở bảng khác thay vì bấm Đã hiểu.
    if (id === 'slow') markTip(id)
  }, [id])
  if (!id || seen.includes('all') || seen.includes(id)) return null
  return (
    <div className="tip" role="note" data-testid="tip">
      <p>{TIPS[id]}</p>
      <button onClick={() => mark(id)}>Đã hiểu</button>
    </div>
  )
}
