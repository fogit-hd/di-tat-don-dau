/** RFC 4180 fields, with the comma/semicolon separator chosen from the header. */
export function parseCsv(source: string): string[][] {
  const text = source.replace(/^\uFEFF/, '')
  let quoted = false, commas = 0, semicolons = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { i++; continue }
      quoted = !quoted
    }
    if (!quoted && (c === '\n' || c === '\r')) break
    if (!quoted && c === ',') commas++
    if (!quoted && c === ';') semicolons++
  }
  const delimiter = semicolons > commas ? ';' : ','
  const rows: string[][] = []
  let row: string[] = [], field = '', inQuote = false, closedQuote = false
  const pushRow = () => {
    row.push(field)
    rows.push(row)
    row = []; field = ''; closedQuote = false
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuote) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ }
        else { inQuote = false; closedQuote = true }
      } else field += c
    } else if (c === delimiter) {
      row.push(field); field = ''; closedQuote = false
    } else if (c === '\r' || c === '\n') {
      pushRow()
      if (c === '\r' && text[i + 1] === '\n') i++
    } else if (c === '"') {
      if (field || closedQuote) throw new Error('File CSV có dấu ngoặc kép không hợp lệ.')
      inQuote = true
    } else {
      if (closedQuote) {
        if (c === ' ' || c === '\t') continue
        throw new Error('File CSV có dữ liệu sau dấu ngoặc kép.')
      }
      field += c
    }
  }
  if (inQuote) throw new Error('File CSV có dấu ngoặc kép chưa đóng.')
  if (field || row.length || closedQuote) pushRow()
  return rows
}

export function encodeCsv(rows: string[][]): string {
  return '\uFEFF' + rows.map(row => row.map(cell => /[",\r\n;]/.test(cell) ? '"' + cell.replaceAll('"', '""') + '"' : cell).join(',')).join('\r\n') + '\r\n'
}
