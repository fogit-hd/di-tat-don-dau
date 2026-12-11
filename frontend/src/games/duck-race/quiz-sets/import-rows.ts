import type { QuestionInput, QuestionType } from './types'

export const IMPORT_HEADERS = ['loai', 'cau_hoi', 'A', 'B', 'C', 'D', 'E', 'F', 'dap_an', 'giai_thich']
const TYPE_NAMES: Record<string, QuestionType> = {
  trac_nghiem: 'SINGLE', 'trắc nghiệm': 'SINGLE', dung_sai: 'TRUE_FALSE', 'đúng/sai': 'TRUE_FALSE',
  chon_nhieu: 'MULTI', 'chọn nhiều': 'MULTI', go_dap_an: 'TEXT', 'gõ đáp án': 'TEXT',
}
export interface ImportRow {
  line: number
  type: string
  prompt: string
  answer: string
  question?: QuestionInput
  error?: string
}

function parseQuestion(type: QuestionType | undefined, prompt: string, explanation: string, optionTexts: string[], answer: string): QuestionInput {
  if (!type) throw new Error('Dạng câu hỏi không hợp lệ.')
  if (!prompt) throw new Error('Chưa có câu hỏi.')
  if (prompt.length > 500) throw new Error('Câu hỏi dài quá 500 ký tự.')
  if (explanation.length > 500) throw new Error('Giải thích dài quá 500 ký tự.')
  const common = { prompt, ...(explanation ? { explanation } : {}) }
  if (type === 'TRUE_FALSE') {
    const value = answer.toLocaleLowerCase('vi')
    if (['đúng', 'dung', 'true', 'd'].includes(value)) return { ...common, type, answer: { value: true } }
    if (['sai', 'false', 's'].includes(value)) return { ...common, type, answer: { value: false } }
    throw new Error('Đáp án phải là Đúng hoặc Sai.')
  }
  if (type === 'TEXT') {
    const accepted = answer.split('|').map(value => value.trim())
    if (accepted.some(value => !value)) throw new Error('Chưa có đáp án chữ.')
    if (accepted.length > 10 || accepted.some(value => value.length > 100)) throw new Error('Tối đa 10 cách viết, mỗi cách tối đa 100 ký tự.')
    return { ...common, type, answer: { accepted } }
  }
  const options = optionTexts.flatMap((text, index) => text ? [{ id: 'abcdef'[index], text }] : [])
  if (options.length < 2) throw new Error('Cần ít nhất 2 lựa chọn.')
  if (options.some(option => option.text.length > 200)) throw new Error('Lựa chọn dài quá 200 ký tự.')
  const optionIds = answer.toLowerCase().split(',').map(value => value.trim())
  if (!optionIds.length || optionIds.some(id => !/^[a-f]$/.test(id) || !options.some(option => option.id === id))) throw new Error('Đáp án chỉ được trỏ tới lựa chọn có nội dung.')
  if (new Set(optionIds).size !== optionIds.length) throw new Error('Đáp án bị lặp.')
  if (type === 'SINGLE') {
    if (optionIds.length !== 1) throw new Error('Trắc nghiệm chỉ có một đáp án đúng.')
    return { ...common, type, options, answer: { optionId: optionIds[0] } }
  }
  return { ...common, type, options, answer: { optionIds } }
}

export function parseImportRows(rows: string[][]): ImportRow[] {
  if (!rows.length) throw new Error('File chưa có hàng tiêu đề.')
  const headers = rows[0].map(value => value.replace(/^\uFEFF/, '').trim().toLowerCase())
  for (const required of ['loai', 'cau_hoi', 'dap_an']) {
    if (!headers.includes(required)) throw new Error(`Thiếu cột ${required} trong hàng tiêu đề.`)
    if (headers.indexOf(required) !== headers.lastIndexOf(required)) throw new Error(`Cột ${required} bị lặp.`)
  }
  return rows.slice(1).flatMap((cells, index) => {
    if (!cells.some(cell => cell.trim())) return []
    const get = (name: string) => (cells[headers.indexOf(name)] ?? '').trim()
    const row: ImportRow = { line: index + 2, type: get('loai'), prompt: get('cau_hoi'), answer: get('dap_an') }
    try {
      row.question = parseQuestion(TYPE_NAMES[row.type.toLocaleLowerCase('vi')], row.prompt, get('giai_thich'), 'abcdef'.split('').map(get), row.answer)
    } catch (error) { row.error = error instanceof Error ? error.message : 'Dòng không hợp lệ.' }
    return [row]
  })
}
