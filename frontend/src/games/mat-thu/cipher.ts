import type { Cipher, ColorId, SymbolId } from './contracts'
export const SYMBOL_LABEL: Record<SymbolId, string> = { sun: 'Mặt trời', moon: 'Trăng', star: 'Sao', flower: 'Hoa' }
export const COLOR_LABEL: Record<ColorId, string> = { red: 'Đỏ', green: 'Xanh lá', yellow: 'Vàng', purple: 'Tím' }
export const COLOR_HEX: Record<ColorId, string> = { red: '#d63b2f', green: '#2e9e57', yellow: '#e8b923', purple: '#7d4bc2' }
export const CIPHER_LABEL: Record<Cipher, string> = { plain: 'Thư thường', reversed: 'Thư đọc ngược', swapped: 'Thư tráo khoá' }
export const CIPHER_HINT: Record<Cipher, string> = {
  plain: 'Đọc to mảnh của mình cho cả đội.',
  reversed: 'Phương án bị đảo thứ tự từ: đọc từ phải sang trái.',
  swapped: 'Nút mở khoá là màu. Bảng đổi màu nằm ở máy người đọc.',
}
export const isSymbol = (key: string): key is SymbolId => key in SYMBOL_LABEL
export const keyLabel = (key: string) => isSymbol(key) ? SYMBOL_LABEL[key] : COLOR_LABEL[key as ColorId] ?? key
export function chestState(t: { submitted?: boolean; backup?: boolean; result?: { correct: boolean; golden: boolean } }, phase: string) {
  if (phase === 'reveal' && t.result) return t.result.golden ? 'golden' : t.result.correct ? 'open' : 'locked'
  if (t.submitted) return 'sent'
  if (t.backup) return 'backup'
  return phase === 'solve' ? 'solving' : 'idle'
}
export const CHEST_LABEL: Record<string, string> = { golden: 'Rương vàng!', open: 'Đã mở', locked: 'Khoá chặt', sent: 'Đã gửi khoá', backup: 'Xin mảnh dự phòng', solving: 'Đang giải', idle: 'Chờ thư' }
export function nameList(ids: string[], names: Map<string, string>) { return ids.map(id => names.get(id) || 'Người chơi').join(', ') }
