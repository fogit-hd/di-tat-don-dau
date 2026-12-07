import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCsv } from './csv.ts'
import { parseImportRows } from './import-rows.ts'
import { templateCsv, exportSetCsv } from './export-csv.ts'

test('CSV handles BOM, quoted delimiters/newlines, escaped quotes and semicolon headers', () => {
  assert.deepEqual(parseCsv('\uFEFFloai;cau_hoi;dap_an\r\ngo_dap_an;"Dòng 1\nDòng ""hai""; nhé";có'), [
    ['loai', 'cau_hoi', 'dap_an'], ['go_dap_an', 'Dòng 1\nDòng "hai"; nhé', 'có'],
  ])
  assert.deepEqual(parseCsv('a,b\n"x,y",z\n'), [['a', 'b'], ['x,y', 'z']])
  assert.equal(parseImportRows(parseCsv('loai,cau_hoi,dap_an\n\ngo_dap_an,Hỏi,Đáp'))[0].line, 3)
  assert.throws(() => parseCsv('a,b\n"chưa đóng,z'), /CSV/)
})

test('imports all four types, preserves source letters and rejects missing answer options', () => {
  const rows = parseImportRows([
    [' LOAI ', 'cau_hoi', 'A', 'B', 'C', 'dap_an', 'giai_thich'],
    ['Trắc nghiệm', 'Chọn?', 'Một', '', 'Ba', 'C', 'Vì vậy'],
    ['dung_sai', 'Đúng?', '', '', '', 'd', ''],
    ['CHỌN NHIỀU', 'Chọn nhiều?', 'Một', 'Hai', '', 'A,B', ''],
    ['go_dap_an', 'Viết?', '', '', '', 'Hà Nội | Ha Noi', ''],
    ['trac_nghiem', 'Sai?', 'Một', '', 'Ba', 'B', ''],
  ])
  assert.equal(rows.length, 5)
  assert.equal(rows[0].question.answer.optionId, 'c')
  assert.deepEqual(rows[0].question.options, [{ id: 'a', text: 'Một' }, { id: 'c', text: 'Ba' }])
  assert.deepEqual(rows[1].question.answer, { value: true })
  assert.deepEqual(rows[2].question.answer, { optionIds: ['a', 'b'] })
  assert.deepEqual(rows[3].question.answer, { accepted: ['Hà Nội', 'Ha Noi'] })
  assert.match(rows[4].error, /lựa chọn/)
  assert.equal(rows[4].line, 6)
})

test('requires headers and enforces server limits and answer validity per row', () => {
  assert.throws(() => parseImportRows([['cau_hoi', 'dap_an']]), /loai/)
  const rows = parseImportRows([
    ['loai', 'cau_hoi', 'A', 'B', 'dap_an'],
    ['trac_nghiem', 'x'.repeat(501), 'a', 'b', 'A'],
    ['chon_nhieu', 'Q', 'a', 'b', 'A,A'],
    ['go_dap_an', 'Q', '', '', 'x'.repeat(101)],
    ['dung_sai', 'Q', '', '', 'perhaps'],
  ])
  assert.ok(rows.every(row => row.error && !row.question))
})

test('template includes BOM and four valid examples; exported CSV reimports without losing keys', () => {
  assert.ok(templateCsv().startsWith('\uFEFF'))
  const parsed = parseImportRows(parseCsv(templateCsv()))
  assert.equal(parsed.length, 4)
  assert.ok(parsed.every(row => row.question))
  const questions = parsed.map(row => row.question)
  const exported = exportSetCsv({ questions })
  const roundTrip = parseImportRows(parseCsv(exported))
  assert.deepEqual(roundTrip.map(row => row.question), questions)
})

import { deflateRawSync } from 'node:zlib'
import { readZipEntries, readXlsx } from './xlsx.ts'

function zipFixture(method) {
  const name = Buffer.from('xl/workbook.xml'), plain = Buffer.from('<workbook>Việt Nam</workbook>')
  const data = method === 8 ? deflateRawSync(plain) : plain
  const local = Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50); local.writeUInt16LE(method, 8)
  local.writeUInt32LE(data.length, 18); local.writeUInt32LE(plain.length, 22); local.writeUInt16LE(name.length, 26)
  const central = Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50); central.writeUInt16LE(method, 10)
  central.writeUInt32LE(data.length, 20); central.writeUInt32LE(plain.length, 24); central.writeUInt16LE(name.length, 28)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10)
  end.writeUInt32LE(central.length + name.length, 12); end.writeUInt32LE(local.length + name.length + data.length, 16)
  const all = Buffer.concat([local, name, data, central, name, end])
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.byteLength)
}

test('XLSX ZIP reader decodes stored and deflate-raw central directory entries', async () => {
  for (const method of [0, 8]) {
    const result = await readZipEntries(zipFixture(method))
    assert.equal(new TextDecoder().decode(result.get('xl/workbook.xml')), '<workbook>Việt Nam</workbook>')
  }
})

test('XLSX reports unreadable archives clearly and rejects incomplete ZIP data', async () => {
  await assert.rejects(readXlsx(new ArrayBuffer(0)), /File Excel không đọc được/)
  const broken = zipFixture(0)
  new DataView(broken).setUint32(18, 9999999, true)
  // The central directory still locates the entry; corrupt its declared local offset.
  const view = new DataView(broken)
  const central = view.getUint32(broken.byteLength - 6, true)
  view.setUint32(central + 42, 9999999, true)
  await assert.rejects(readZipEntries(broken))
})
