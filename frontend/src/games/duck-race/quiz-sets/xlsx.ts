const MAX_EXPANDED_BYTES = 32 * 1024 * 1024
const decoder = new TextDecoder()

/** Only the ZIP container is decoded here; no Office styles or formula evaluation. */
export async function readZipEntries(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const view = new DataView(buffer), bytes = new Uint8Array(buffer)
  let end = -1
  for (let at = buffer.byteLength - 22; at >= Math.max(0, buffer.byteLength - 65557); at--) {
    if (view.getUint32(at, true) === 0x06054b50 && at + 22 + view.getUint16(at + 20, true) === buffer.byteLength) { end = at; break }
  }
  if (end < 0 || view.getUint16(end + 4, true) || view.getUint16(end + 6, true)) throw new Error('ZIP không hợp lệ.')
  const count = view.getUint16(end + 10, true), centralSize = view.getUint32(end + 12, true)
  let at = view.getUint32(end + 16, true), expanded = 0
  if (count > 4096 || at + centralSize > end) throw new Error('ZIP quá lớn.')
  const entries = new Map<string, Uint8Array>()
  for (let index = 0; index < count; index++) {
    if (at + 46 > end || view.getUint32(at, true) !== 0x02014b50) throw new Error('ZIP không hợp lệ.')
    const flags = view.getUint16(at + 8, true), method = view.getUint16(at + 10, true)
    const size = view.getUint32(at + 20, true), plainSize = view.getUint32(at + 24, true)
    const nameLength = view.getUint16(at + 28, true), extraLength = view.getUint16(at + 30, true), commentLength = view.getUint16(at + 32, true)
    const local = view.getUint32(at + 42, true)
    const next = at + 46 + nameLength + extraLength + commentLength
    if (next > end || flags & 1 || local + 30 > buffer.byteLength || view.getUint32(local, true) !== 0x04034b50) throw new Error('ZIP không hợp lệ hoặc có mật khẩu.')
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength))
    expanded += plainSize
    if (expanded > MAX_EXPANDED_BYTES) throw new Error('Excel chứa quá nhiều dữ liệu.')
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    if (start + size > buffer.byteLength) throw new Error('ZIP thiếu dữ liệu.')
    // Ignore media and other Office entries. The limit above still covers the entire archive.
    if (name.startsWith('xl/') && (name.endsWith('.xml') || name.endsWith('.rels'))) {
      const compressed = new Uint8Array(bytes.subarray(start, start + size))
      let result: Uint8Array
      if (method === 0) result = compressed
      else if (method === 8) {
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
        const reader = stream.getReader(), chunks: Uint8Array[] = []
        let length = 0
        try {
          while (true) {
            const chunk = await reader.read()
            if (chunk.done) break
            length += chunk.value.byteLength
            if (length > plainSize || length > MAX_EXPANDED_BYTES) throw new Error('ZIP quá lớn.')
            chunks.push(chunk.value)
          }
        } finally { await reader.cancel() }
        result = new Uint8Array(length)
        let offset = 0
        for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength }
      } else throw new Error('Kiểu nén ZIP không được hỗ trợ.')
      if (result.byteLength !== plainSize || entries.has(name)) throw new Error('ZIP không hợp lệ.')
      entries.set(name, result)
    }
    at = next
  }
  return entries
}

const elements = (root: Document | Element, name: string) => Array.from(root.getElementsByTagNameNS('*', name))
function xml(entries: Map<string, Uint8Array>, name: string): Document {
  const bytes = entries.get(name)
  if (!bytes) throw new Error('Thiếu dữ liệu Excel.')
  const text = decoder.decode(bytes)
  if (/<!DOCTYPE/i.test(text)) throw new Error('XML không hợp lệ.')
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (elements(doc, 'parsererror').length) throw new Error('XML không hợp lệ.')
  return doc
}
function worksheetPath(target: string): string {
  const parts: string[] = target.startsWith('/') ? [] : ['xl']
  for (const part of target.replaceAll('\\', '/').split('/')) {
    if (part === '..') { if (!parts.length) throw new Error('Đường dẫn Excel không hợp lệ.'); parts.pop() }
    else if (part && part !== '.') parts.push(part)
  }
  return parts.join('/')
}

export async function readXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  try {
    const entries = await readZipEntries(buffer)
    const workbook = xml(entries, 'xl/workbook.xml'), sheet = elements(workbook, 'sheet')[0]
    if (!sheet) throw new Error('Không có trang tính.')
    const relationId = Array.from(sheet.attributes).find(attribute => attribute.localName === 'id')?.value
    const relationships = xml(entries, 'xl/_rels/workbook.xml.rels')
    const relation = elements(relationships, 'Relationship').find(item => item.getAttribute('Id') === relationId)
    if (!relation || relation.getAttribute('TargetMode') === 'External') throw new Error('Thiếu trang tính.')
    const worksheet = xml(entries, worksheetPath(relation.getAttribute('Target') ?? ''))
    const strings = entries.has('xl/sharedStrings.xml')
      ? elements(xml(entries, 'xl/sharedStrings.xml'), 'si').map(item => elements(item, 't').map(text => text.textContent ?? '').join('')) : []
    const rows: string[][] = []
    let cellCount = 0
    for (const rowElement of elements(worksheet, 'row')) {
      const declaredRow = Number(rowElement.getAttribute('r'))
      const rowIndex = declaredRow > 0 ? declaredRow - 1 : rows.length
      if (rowIndex > 10000) throw new Error('Quá nhiều dòng.')
      while (rows.length <= rowIndex) rows.push([])
      const row = rows[rowIndex]
      for (const cell of elements(rowElement, 'c')) {
        if (++cellCount > 100000) throw new Error('Quá nhiều ô dữ liệu.')
        const address = cell.getAttribute('r')?.match(/^([A-Z]+)\d+$/i)
        const column = address ? [...address[1].toUpperCase()].reduce((number, char) => number * 26 + char.charCodeAt(0) - 64, 0) - 1 : row.length
        if (column > 16383) throw new Error('Quá nhiều cột.')
        const raw = elements(cell, 'v')[0]?.textContent ?? '', type = cell.getAttribute('t')
        if (type === 's' && (!/^\d+$/.test(raw) || strings[Number(raw)] === undefined)) throw new Error('Tham chiếu chuỗi không hợp lệ.')
        const value = type === 's' ? strings[Number(raw)]
          : type === 'inlineStr' ? elements(cell, 't').map(text => text.textContent ?? '').join('')
            : type === 'b' ? raw === '1' ? 'true' : 'false' : raw
        // Keep missing cells as holes: a sparse XFD cell must not allocate 16,384 strings.
        row[column] = value
      }
    }
    return rows
  } catch { throw new Error('File Excel không đọc được.') }
}
