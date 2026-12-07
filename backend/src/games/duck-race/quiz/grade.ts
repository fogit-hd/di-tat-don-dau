import { z } from 'zod'
import type { QuizQuestion, QuestionInput } from './types'

const responses = {
  SINGLE: z.object({ optionId: z.string() }).strict(),
  TRUE_FALSE: z.object({ value: z.boolean() }).strict(),
  MULTI: z.object({ optionIds: z.array(z.string()) }).strict(),
  TEXT: z.object({ text: z.string() }).strict(),
}

function normalize(text: string) {
  return text.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase().replace(/[.,!?;:]+$/u, '').trimEnd()
}

export function gradeAnswer(question: QuestionInput, response: unknown): boolean {
  switch (question.type) {
    case 'SINGLE': {
      const result = responses.SINGLE.safeParse(response)
      return result.success && result.data.optionId === question.answer.optionId
    }
    case 'TRUE_FALSE': {
      const result = responses.TRUE_FALSE.safeParse(response)
      return result.success && result.data.value === question.answer.value
    }
    case 'MULTI': {
      const result = responses.MULTI.safeParse(response)
      if (!result.success) return false
      const chosen = new Set(result.data.optionIds), answer = new Set(question.answer.optionIds)
      return chosen.size === answer.size && [...chosen].every(id => answer.has(id))
    }
    case 'TEXT': {
      const result = responses.TEXT.safeParse(response)
      return result.success && question.answer.accepted.some(answer => normalize(answer) === normalize(result.data.text))
    }
    default: return false
  }
}

export function toPlayerQuestion(question: QuizQuestion) {
  return { id: question.id, type: question.type, prompt: question.prompt, options: question.options }
}
