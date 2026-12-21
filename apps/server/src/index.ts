import { defineRoom, defineServer, listen, matchMaker } from 'colyseus'
import { ROOM_NAME } from '@benden/protocol'
import { GameRoom } from './GameRoom'
import { createStore } from './store'

// Lưu ván vào PostgreSQL khi có DATABASE_URL (CN-10); không có thì chạy không lưu.
const store = createStore()
await store.ensureSchema()
GameRoom.store = store

const server = defineServer({
  rooms: {
    [ROOM_NAME]: defineRoom(GameRoom),
  },
})

const port = Number(process.env.PORT ?? 2567)
await listen(server, port)

// Dựng lại các ván chưa kết thúc, đúng mã ván cũ, trước khi người chơi vào lại (CN-10).
for (const restore of await store.loadUnfinished()) {
  await matchMaker.createRoom(ROOM_NAME, { restore })
  console.log(`Khôi phục ván ${restore.gameId} (phiên bản ${restore.state.stateVersion})`)
}
console.log(`Bến Đèn server: ws://localhost:${port}`)
