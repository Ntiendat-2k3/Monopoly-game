import type { Kind } from '../../apps/web/src/lines.ts'

/** Phần mềm đọc tiếng Việt chạy trên máy (Apache 2.0): https://github.com/pnnbao97/VieNeu-TTS */
export const ENGINE = 'vieneu==3.9.1'

/** Giọng dựng sẵn của từng người. Đổi giọng thì chạy lại `pnpm thu-giong`. */
export const VOICES: Record<string, string> = {
  kinh: 'Trúc Ly',
  muc: 'Đoan Trang',
  song: 'Ngọc Trân',
  lua: 'Kim Thanh',
  'cai-nguc': 'Adam bựa',
}

/** Tiếng cười, thở dài chèn trước câu; chỉ dùng cho vài việc lớn để khỏi nhàm. */
export const CUES: Partial<Record<Kind | 'quote' | 'taunt' | 'cop', string>> = {
  win: '[cười]',
  rentInBig: '[cười]',
  cardBad: '[thở dài]',
  fee: '[thở dài]',
}
