import { describe, expect, it } from 'vitest'
import { deflateRawSync } from 'node:zlib'
import { extractSource } from './ai-source'
function zip(files: Record<string, string>) {
  const locals: Buffer[] = [], central: Buffer[] = []
  let offset = 0
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), data = Buffer.from(text), compressed = deflateRawSync(data)
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50); l.writeUInt16LE(8, 8); l.writeUInt32LE(compressed.length, 18); l.writeUInt32LE(data.length, 22); l.writeUInt16LE(n.length, 26)
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50); c.writeUInt16LE(8, 10); c.writeUInt32LE(compressed.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42)
    locals.push(l, n, compressed); central.push(c, n); offset += l.length + n.length + compressed.length
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, directory, end])
}
describe('AI document sources', () => {
  it('keeps PDF native and reads plain text', () => {
    expect(extractSource('a.pdf', Buffer.from('pdf'))).toEqual({ kind: 'pdf', base64: 'cGRm' })
    expect(extractSource('a.md', Buffer.from('Xin chào'))).toEqual({ kind: 'text', text: 'Xin chào' })
  })
  it('extracts Word paragraphs and XML entities', () => {
    expect(extractSource('a.docx', zip({ 'word/document.xml': '<w:p><w:r><w:t>A &amp; B</w:t></w:r></w:p><w:p><w:t>&#x56;&#7883;t</w:t></w:p>' }))).toEqual({ kind: 'text', text: 'A & B\nVịt' })
  })
  it('orders slides numerically', () => {
    expect(extractSource('a.pptx', zip({ 'ppt/slides/slide10.xml': '<a:p><a:t>Ten</a:t></a:p>', 'ppt/slides/slide2.xml': '<a:p><a:t>Two</a:t></a:p>' }))).toEqual({ kind: 'text', text: 'Two\n\nTen' })
  })
  it('reads spreadsheet shared, inline and numeric cells row by row', () => {
    expect(extractSource('a.xlsx', zip({ 'xl/sharedStrings.xml': '<sst><si><t>A &lt; B</t></si></sst>', 'xl/worksheets/sheet1.xml': '<worksheet><row><c t="s"><v>0</v></c><c><v>12</v></c></row><row><c t="inlineStr"><is><t>Hi</t></is></c></row></worksheet>' }))).toEqual({ kind: 'text', text: 'A < B\t12\nHi' })
  })
  it('rejects unsupported, empty, corrupt and oversized documents', () => {
    for (const [name, bytes] of [['a.csv', Buffer.from('x')], ['a.txt', Buffer.from(' ')], ['a.docx', Buffer.from('bad')]] as const) expect(() => extractSource(name, bytes)).toThrow()
    expect(() => extractSource('a.txt', Buffer.from('x'.repeat(300001)))).toThrow(/chia/)
  })
})
