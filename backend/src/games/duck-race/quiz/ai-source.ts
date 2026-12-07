import { inflateRawSync } from 'node:zlib'
import { HttpError } from '../../../shared/http-error'
export type AiSource = { kind: 'pdf'; base64: string } | { kind: 'text'; text: string }
const EXPANDED_LIMIT = 32 * 1024 * 1024
const invalid = () => new HttpError(400, 'Không đọc được tài liệu. Hãy kiểm tra file và thử lại.')
function unzip(bytes: Buffer): Map<string, string> {
  try {
    let end = bytes.length - 22
    for (; end >= Math.max(0, bytes.length - 65557); end--) {
      if (bytes.readUInt32LE(end) === 0x06054b50 && end + 22 + bytes.readUInt16LE(end + 20) === bytes.length) break
    }
    if (end < 0 || bytes.readUInt32LE(end) !== 0x06054b50) throw invalid()
    if (bytes.readUInt16LE(end + 4) || bytes.readUInt16LE(end + 6)) throw invalid()
    const count = bytes.readUInt16LE(end + 10), size = bytes.readUInt32LE(end + 12)
    let cursor = bytes.readUInt32LE(end + 16), total = 0
    if (cursor + size !== end || count === 0xffff) throw invalid()
    const result = new Map<string, string>()
    for (let i = 0; i < count; i++) {
      if (cursor + 46 > end || bytes.readUInt32LE(cursor) !== 0x02014b50) throw invalid()
      const flags = bytes.readUInt16LE(cursor + 8), method = bytes.readUInt16LE(cursor + 10)
      const compressed = bytes.readUInt32LE(cursor + 20), expanded = bytes.readUInt32LE(cursor + 24)
      const nameSize = bytes.readUInt16LE(cursor + 28), extra = bytes.readUInt16LE(cursor + 30), comment = bytes.readUInt16LE(cursor + 32), offset = bytes.readUInt32LE(cursor + 42)
      if (flags & 1) throw new HttpError(400, 'File có mật khẩu. Hãy bỏ mật khẩu trước khi tải lên.')
      total += expanded
      if (total > EXPANDED_LIMIT) throw new HttpError(413, 'File giải nén quá lớn. Hãy chia tài liệu thành các file nhỏ hơn.')
      if (cursor + 46 + nameSize + extra + comment > end || offset + 30 > bytes.length || bytes.readUInt32LE(offset) !== 0x04034b50 || bytes.readUInt16LE(offset + 6) & 1) throw invalid()
      const name = bytes.subarray(cursor + 46, cursor + 46 + nameSize).toString('utf8')
      const start = offset + 30 + bytes.readUInt16LE(offset + 26) + bytes.readUInt16LE(offset + 28)
      if (start + compressed > bytes.readUInt32LE(end + 16) || ![0, 8].includes(method) || result.has(name)) throw invalid()
      const raw = bytes.subarray(start, start + compressed)
      const data = method === 0 ? raw : inflateRawSync(raw, { maxOutputLength: Math.max(1, Math.min(expanded, EXPANDED_LIMIT - (total - expanded))) })
      if (data.length !== expanded) throw invalid()
      result.set(name, data.toString('utf8'))
      cursor += 46 + nameSize + extra + comment
    }
    if (cursor !== end) throw invalid()
    return result
  } catch (error) { if (error instanceof HttpError) throw error; throw invalid() }
}
function decode(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (all, entity: string) => {
    if (entity[0] !== '#') return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[entity] ?? all
    const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1))
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : all
  })
}
function nodes(xml: string, tag: string) {
  return [...xml.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'g'))].map(match => decode(match[1].replace(/<[^>]*>/g, '')))
}
function paragraphs(xml: string, prefix: string) {
  return xml.split(new RegExp(`</${prefix}:p>`)).map(part => nodes(part, `${prefix}:t`).join('')).filter(Boolean).join('\n')
}
export function extractSource(fileName: string, bytes: Buffer): AiSource {
  const extension = fileName.split('.').pop()?.toLowerCase()
  if (extension === 'pdf') {
    if (!bytes.length) throw invalid()
    return { kind: 'pdf', base64: bytes.toString('base64') }
  }
  let text: string
  if (extension === 'txt' || extension === 'md') text = bytes.toString('utf8')
  else if (extension === 'docx' || extension === 'pptx' || extension === 'xlsx') {
    const files = unzip(bytes)
    if (extension === 'docx') text = paragraphs(files.get('word/document.xml') ?? '', 'w')
    else if (extension === 'pptx') text = [...files.keys()].filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name)).sort((a, b) => Number(a.match(/slide(\d+)/)![1]) - Number(b.match(/slide(\d+)/)![1])).map(name => paragraphs(files.get(name)!, 'a')).join('\n\n')
    else {
      const shared = [...(files.get('xl/sharedStrings.xml') ?? '').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(match => nodes(match[1], 't').join(''))
      text = [...files.keys()].filter(name => /^xl\/worksheets\/[^/]+\.xml$/.test(name)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(name => [...files.get(name)!.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map(row => [...row[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)].map(cell => {
        const value = nodes(cell[2], 'v').join('')
        return /\bt\s*=\s*["']s["']/.test(cell[1]) ? shared[Number(value)] ?? '' : nodes(cell[2], 't').join('') || value
      }).join('\t')).join('\n')).join('\n\n')
    }
  } else throw new HttpError(400, 'Hãy chọn file pdf, docx, pptx, xlsx, txt hoặc md.')
  if (text.length > 300000) throw new HttpError(413, 'Tài liệu quá dài. Hãy chia tài liệu thành các file nhỏ hơn.')
  text = text.trim()
  if (!text) throw new HttpError(400, 'Tài liệu chưa có nội dung chữ để soạn câu hỏi.')
  return { kind: 'text', text }
}
