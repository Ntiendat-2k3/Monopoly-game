/** Tăng khi đổi hình dạng lệnh hoặc sự kiện công khai. */
export const PROTOCOL_VERSION = 2

/**
 * Lệnh trình duyệt gửi lên. Không bao giờ chứa kết quả xúc xắc hay số dư mới:
 * máy chủ tự tính (xem mục 3 thiết kế).
 */
export type CommandBase = {
  gameId: string
  /** Mã lệnh duy nhất, dùng chống xử lý hai lần. */
  commandId: string
  /** Phiên bản trạng thái mà người chơi đang nhìn thấy. */
  stateVersion: number
}

export type Command =
  | (CommandBase & { type: 'orderRoll' })
  | (CommandBase & { type: 'roll' })
  | (CommandBase & { type: 'buy' })
  | (CommandBase & { type: 'decline' })
  | (CommandBase & { type: 'bid'; auctionId: string; amount: number })
  | (CommandBase & { type: 'passBid'; auctionId: string })
  | (CommandBase & { type: 'build'; tile: number })
  | (CommandBase & { type: 'sellBuilding'; tile: number })
  | (CommandBase & { type: 'mortgage'; tile: number })
  | (CommandBase & { type: 'unmortgage'; tile: number })
  | (CommandBase & { type: 'payJail' })
  | (CommandBase & { type: 'useCard'; cardId: string })
  | (CommandBase & { type: 'endTurn' })

export type CommandType = Command['type']

/** Tên phòng Colyseus cho một ván. */
export const ROOM_NAME = 'game'

/** Thông điệp server trả riêng cho người gửi lệnh. */
export type CommandResult = { commandId: string; ok: boolean; reason?: string; duplicate?: boolean }
export const COMMAND_RESULT = 'commandResult'

/** Ván đang chọn người đi trước, hay đã chơi theo lượt. */
export type GamePhase = 'order' | 'playing'
/** Bước trong lượt: chờ tung, hay đã tung xong và chờ Kết thúc lượt. */
export type TurnStep = 'roll' | 'end'

/** Ảnh chụp trạng thái công khai (dạng JSON của GameState trên server). */
export type PlayerSnapshot = {
  name: string
  position: number
  credits: number
  connected: boolean
  /** Tổng lần tung chọn thứ tự; 0 là chưa tung. */
  orderRoll: number
  /** Đang bằng tổng cao nhất, phải tung chọn thứ tự lại. */
  mustReroll: boolean
  /** Số lần ra đôi liên tiếp trong lượt hiện tại. */
  doubles: number
  /** Đang ở trạng thái Mất tín hiệu (ô 09). */
  signalLost: boolean
}
export type GameSnapshot = {
  protocolVersion: number
  stateVersion: number
  phase: GamePhase
  turn: string
  turnStep: TurnStep
  /** sessionId theo thứ tự lượt, có khi phase là 'playing'. */
  order: string[]
  lastRoll: number[]
  players: Record<string, PlayerSnapshot>
}
