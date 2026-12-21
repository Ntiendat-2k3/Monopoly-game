import { defineRoom, defineServer, listen } from 'colyseus'
import { ROOM_NAME } from '@benden/protocol'
import { GameRoom } from './GameRoom'

const server = defineServer({
  rooms: {
    [ROOM_NAME]: defineRoom(GameRoom),
  },
})

const port = Number(process.env.PORT ?? 2567)
await listen(server, port)
console.log(`Bến Đèn server: ws://localhost:${port}`)
