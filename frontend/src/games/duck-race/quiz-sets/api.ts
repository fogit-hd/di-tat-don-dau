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
