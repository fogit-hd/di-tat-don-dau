import { describe, expect, it, vi } from 'vitest'
import { createQuizAi } from './ai'
const item = { type: 'SINGLE', prompt: 'Chọn?', options: ['A', 'B', 'C', 'D'], correct: [0], trueFalse: false, accepted: [], explanation: 'Tài liệu nói A.' }
function fixture(items: unknown[] = [item], stop_reason = 'end_turn') {
  const create = vi.fn(async (_request: unknown) => ({ stop_reason, content: [{ type: 'text', text: JSON.stringify({ questions: items }) }] }))
  const ai = createQuizAi({ client: { beta: { messages: { create } } }, model: 'test-model' })
  return { ai, create }
}
describe('quiz AI', () => {
  it('sends the exact beta structured output request and native documents', async () => {
    const { ai, create } = fixture()
    for (const source of [{ kind: 'pdf' as const, base64: 'cGRm' }, { kind: 'text' as const, text: 'Facts' }]) {
      await ai.generate({ source, types: ['SINGLE'], count: 1, note: 'Dễ' })
      const request = create.mock.lastCall![0] as Record<string, any>
      expect(request).toMatchObject({ model: 'test-model', max_tokens: 16000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { format: { type: 'json_schema' } } })
      expect(request.messages[0].content[0]).toMatchObject({ type: 'document', source: { type: source.kind === 'pdf' ? 'base64' : 'text', media_type: source.kind === 'pdf' ? 'application/pdf' : 'text/plain' } })
      expect(request).not.toHaveProperty('temperature')
    }
  })
  it('maps all types and drops wrong types and invalid answer indexes', async () => {
    const { ai } = fixture([item, { ...item, type: 'MULTI', correct: [0, 2] }, { ...item, type: 'TRUE_FALSE', options: [], correct: [], trueFalse: true }, { ...item, type: 'TEXT', options: [], correct: [], accepted: ['vịt'] }, { ...item, correct: [99] }, { ...item, type: 'OTHER' }])
    const result = await ai.generate({ source: { kind: 'text', text: 'facts' }, types: ['SINGLE', 'MULTI', 'TRUE_FALSE', 'TEXT'], count: 6 })
    expect(result.dropped).toBe(2)
    expect(result.questions.map(q => q.answer)).toEqual([{ optionId: 'a' }, { optionIds: ['a', 'c'] }, { value: true }, { accepted: ['vịt'] }])
    expect((await fixture().ai.generate({ source: { kind: 'text', text: 'facts' }, types: ['TEXT'], count: 1 })).dropped).toBe(1)
  })
  it('reports refusal and token exhaustion', async () => {
    for (const [reason, status] of [['refusal', 422], ['max_tokens', 502]] as const) await expect(fixture([], reason).ai.generate({ source: { kind: 'text', text: 'facts' }, types: ['TEXT'], count: 1 })).rejects.toMatchObject({ status })
  })
})
