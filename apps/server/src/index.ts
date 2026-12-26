import { defineRoom, defineServer, getBearerToken, listen, matchMaker } from 'colyseus'
import { MY_GAMES_PATH, ROOM_NAME, type MyGamesResponse } from '@benden/protocol'
import { GameRoom } from './GameRoom'
import { AuthError } from './auth'
import { checkProductionEnv, healthBody } from './env'
import { LIMITS, RateLimit, clientIp, guardMatchmaking } from './limits'
import { createStore } from './store'

// Bản thật thiếu biến thì dừng ngay, không chạy thử, không chạy không lưu (CN-21).
checkProductionEnv(process.env)

// Lưu ván vào PostgreSQL khi có DATABASE_URL (CN-10); không có thì chạy không lưu.
const store = createStore()
await store.ensureSchema()
GameRoom.store = store
if (GameRoom.verifier.dev) console.warn('Đăng nhập thử theo tên: thiếu SUPABASE_URL')

/** Các ván chưa kết thúc mà tài khoản có ghế, ván có lệnh gần nhất trước (CN-11). */
async function gamesOf(uid: string): Promise<MyGamesResponse> {
  const found = []
  for (const listing of await matchMaker.query({ name: ROOM_NAME })) {
    const room = matchMaker.getLocalRoomById(listing.roomId) as GameRoom | undefined
    const game = room?.gameOf(uid)
    if (game) found.push(game)
  }
  found.sort((a, b) => b.updatedAt - a.updatedAt)
  return { games: found.map(({ gameId, phase }) => ({ gameId, phase })) }
}

guardMatchmaking(matchMaker.controller)
const myGames = new RateLimit(LIMITS.myGames)

/** Phần của Express mà đường HTTP dùng (máy chủ không cài `@types/express`). */
type Req = { headers: Record<string, string | undefined>; query: Record<string, unknown> }
type Res = {
  set(name: string, value: string): Res
  status(code: number): Res
  json(body: unknown): void
  sendStatus(code: number): void
}

const server = defineServer({
  rooms: {
    [ROOM_NAME]: defineRoom(GameRoom),
  },
  express: (app) => {
    app.disable('x-powered-by')
    app.get('/health', (_req: Req, res: Res) => res.json(healthBody()))
    app.get(MY_GAMES_PATH, async (req: Req, res: Res) => {
      // Web chạy ở cổng hay tên miền khác máy chủ.
      res.set('Access-Control-Allow-Origin', '*')
      const ip = clientIp(req.headers)
      if (ip && !myGames.take(ip)) return res.status(429).json({ error: 'too-many' })
      try {
        const token = req.headers.authorization ? getBearerToken(req.headers.authorization) : undefined
        const name = typeof req.query.name === 'string' ? req.query.name : undefined
        const { uid } = await GameRoom.verifier.verify(token || undefined, name)
        res.json(await gamesOf(uid))
      } catch (err) {
        if (!(err instanceof AuthError)) console.error('Lỗi /games/mine:', err)
        res.status(err instanceof AuthError ? 401 : 500).json({ error: 'auth-failed' })
      }
    })
    app.options(MY_GAMES_PATH, (_req: Req, res: Res) => {
      res.set('Access-Control-Allow-Origin', '*')
      res.set('Access-Control-Allow-Headers', 'Authorization')
      res.sendStatus(204)
    })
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
