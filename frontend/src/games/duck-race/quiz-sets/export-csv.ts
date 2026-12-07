import type { QuestionInput } from './types'
import { encodeCsv } from './csv.ts'
import { IMPORT_HEADERS } from './import-rows.ts'

const TYPE_EXPORT = { SINGLE: 'trac_nghiem', TRUE_FALSE: 'dung_sai', MULTI: 'chon_nhieu', TEXT: 'go_dap_an' }

export function exportSetCsv(set: { questions: QuestionInput[] }): string {
  return encodeCsv([IMPORT_HEADERS, ...set.questions.map(question => {
    const options = question.type === 'SINGLE' || question.type === 'MULTI' ? question.options ?? [] : []
    // Reletter by display order so edited option IDs need not be CSV letters.
    const letter = (id: string) => String.fromCharCode(65 + options.findIndex(option => option.id === id))
    const answer = question.type === 'SINGLE' ? letter(question.answer.optionId)
      : question.type === 'MULTI' ? question.answer.optionIds.map(letter).join(',')
        : question.type === 'TRUE_FALSE' ? question.answer.value ? 'Đúng' : 'Sai'
          : question.answer.accepted.join('|')
    return [TYPE_EXPORT[question.type], question.prompt, ...Array.from({ length: 6 }, (_, index) => options[index]?.text ?? ''), answer, question.explanation ?? '']
  })])
}

export function templateCsv(): string {
  return encodeCsv([IMPORT_HEADERS,
    ['trac_nghiem', 'Thủ đô Việt Nam là thành phố nào?', 'Huế', 'Hà Nội', 'Đà Nẵng', '', '', '', 'B', 'Hà Nội là thủ đô Việt Nam.'],
    ['dung_sai', 'Một tuần có 7 ngày.', '', '', '', '', '', '', 'Đúng', ''],
    ['chon_nhieu', 'Chọn các số chẵn.', '2', '3', '4', '5', '', '', 'A,C', '2 và 4 chia hết cho 2.'],
    ['go_dap_an', 'Tên hành tinh chúng ta đang sống?', '', '', '', '', '', '', 'Trái Đất|Trái đất', ''],
  ])
}

export function downloadCsv(contents: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url; link.download = filename; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
