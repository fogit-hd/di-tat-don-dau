import type { QuizQuestion } from '../quiz/types'
import { createExperience } from './engine'

const options = [{ id: 'a', text: 'Hai' }, { id: 'b', text: 'Ba' }, { id: 'c', text: 'Bốn' }, { id: 'd', text: 'Năm' }]
const trueFalse = [
 ['Một cộng một bằng hai.', true],
 ['Một tuần có tám ngày.', false],
 ['Trái Đất quay quanh Mặt Trời.', true],
 ['Nước đá là nước ở thể rắn.', true],
 ['Hình tam giác có bốn cạnh.', false],
 ['Một giờ có sáu mươi phút.', true],
 ['Cá voi là một loài cá.', false],
 ['Cây xanh cần ánh sáng để quang hợp.', true],
 ['Số không là số lẻ.', false],
 ['Mặt Trăng tự phát ra ánh sáng như Mặt Trời.', false],
] as const
const multi = [
 { prompt: 'Chọn các số chẵn.', labels: ['Hai', 'Ba', 'Bốn', 'Năm'], correct: ['a', 'c'] },
 { prompt: 'Chọn các loài động vật có vú.', labels: ['Mèo', 'Cá chép', 'Chó', 'Ếch'], correct: ['a', 'c'] },
 { prompt: 'Chọn các hành tinh trong Hệ Mặt Trời.', labels: ['Sao Hỏa', 'Mặt Trăng', 'Sao Kim', 'Mặt Trời'], correct: ['a', 'c'] },
 { prompt: 'Chọn các hình có bốn cạnh.', labels: ['Hình tròn', 'Hình vuông', 'Hình tam giác', 'Hình chữ nhật'], correct: ['b', 'd'] },
 { prompt: 'Chọn các đơn vị đo độ dài.', labels: ['Mét', 'Lít', 'Xentimét', 'Kilôgam'], correct: ['a', 'c'] },
 { prompt: 'Chọn những vật thường dùng để viết.', labels: ['Thìa', 'Bút chì', 'Bút mực', 'Cốc'], correct: ['b', 'c'] },
 { prompt: 'Chọn các số nhỏ hơn năm.', labels: ['Một', 'Sáu', 'Ba', 'Bảy'], correct: ['a', 'c'] },
 { prompt: 'Chọn những thứ cây thường cần để lớn lên.', labels: ['Nước', 'Nhựa', 'Ánh sáng', 'Sơn'], correct: ['a', 'c'] },
 { prompt: 'Chọn các mùa trong năm.', labels: ['Xuân', 'Thứ hai', 'Thu', 'Buổi tối'], correct: ['a', 'c'] },
 { prompt: 'Chọn các bộ phận của cây.', labels: ['Rễ', 'Bánh xe', 'Lá', 'Cánh quạt'], correct: ['a', 'c'] },
]
const text = [
 ['Gõ tên tiếng Việt của số 2.', ['hai', 'số hai']],
 ['Thủ đô của Việt Nam là thành phố nào?', ['Hà Nội']],
 ['Một tuần có bao nhiêu ngày? Viết bằng chữ.', ['bảy', 'bảy ngày']],
 ['Nước đóng băng thường được gọi là gì?', ['nước đá', 'đá']],
 ['Loài vật nào thường kêu meo meo?', ['mèo', 'con mèo']],
 ['Màu của lá cây thường là màu gì?', ['xanh', 'xanh lá', 'xanh lá cây']],
 ['Trái cây nào có tên giống loài chim kiwi?', ['kiwi', 'quả kiwi']],
 ['Hình có ba cạnh được gọi là hình gì?', ['tam giác', 'hình tam giác']],
 ['Bộ phận nào của cơ thể dùng để nghe?', ['tai', 'đôi tai']],
 ['Ngôi sao ở trung tâm Hệ Mặt Trời có tên gì?', ['Mặt Trời']],
] as const
/** Neutral, mixed host-owned set used only by tests. */
export const TEST_QUESTIONS: QuizQuestion[] = Array.from({ length: 40 }, (_, position) => {
 const index = Math.floor(position / 4)
 const common = { id: `neutral-${position}`, position, explanation: 'Đây là kiến thức cơ bản về toán học và đời sống.' }
 switch (position % 4) {
  case 0: {
   const result = index + 2
   return { ...common, type: 'SINGLE', prompt: index === 0 ? 'Một cộng một bằng mấy?' : `${index + 1} cộng 1 bằng mấy?`, options: index === 0 ? structuredClone(options) : options.map((o, i) => ({ id: o.id, text: String(result + i) })), answer: { optionId: 'a' } }
  }
  case 1: return { ...common, type: 'TRUE_FALSE', prompt: trueFalse[index][0], options: [], answer: { value: trueFalse[index][1] } }
  case 2: return { ...common, type: 'MULTI', prompt: multi[index].prompt, options: multi[index].labels.map((label, i) => ({ id: options[i].id, text: label })), answer: { optionIds: [...multi[index].correct] } }
  default: return { ...common, type: 'TEXT', prompt: text[index][0], options: [], answer: { accepted: [...text[index][1]] } }
 }
})
export const TEST_QUIZ_SET = { id: 'neutral-set', title: 'Kiến thức cơ bản', questions: TEST_QUESTIONS }
export function createTestExperience(now = Date.now()) { return createExperience(now, structuredClone(TEST_QUIZ_SET)) }
export function responseFor(q: QuizQuestion, correct = true, eliminated: readonly string[] = []) {
 switch (q.type) {
  case 'SINGLE': return { optionId: correct ? q.answer.optionId : q.options.find(o => o.id !== q.answer.optionId && !eliminated.includes(o.id))!.id }
  case 'TRUE_FALSE': return { value: correct ? q.answer.value : !q.answer.value }
  case 'MULTI': return { optionIds: correct ? [...q.answer.optionIds] : [] }
  case 'TEXT': return { text: correct ? q.answer.accepted[0] : 'không biết' }
 }
}
