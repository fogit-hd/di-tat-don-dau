import type { QuestionType, QuizSet } from './types'
import { duckApiBase } from '../endpoints'

export async function quizRequest<T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${duckApiBase()}/api/duck-race/quiz-sets${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-host-session': localStorage.getItem('host-session') || '' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'Không tải được bộ câu hỏi. Hãy thử lại.')
  return data as T
}

export interface AiStatus { enabled: boolean; model: string; maxCount: number; dailyLimit: number }
export interface AiPayload { fileName: string; data: string; types: QuestionType[]; count: number; note?: string }
export interface AiResult { added: number; requested: number; dropped: number; set: QuizSet }
export function aiStatus() { return quizRequest<AiStatus>('/ai/status') }
export function aiGenerate(setId: string, payload: AiPayload) { return quizRequest<AiResult>(`/${encodeURIComponent(setId)}/ai`, 'POST', payload) }
