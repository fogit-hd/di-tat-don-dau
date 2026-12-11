type Question = { type?: 'SINGLE' | 'TRUE_FALSE' | 'MULTI' | 'TEXT'; options: { id: string; text: string }[] }

export function toggleMultiOption(selected: string[], id: string, revealed?: string): string[] {
  if (id === revealed) return selected
  return selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id]
}

export function correctAnswerLabel(correct: string | boolean | string[], question?: Question): string {
  if (typeof correct === 'boolean') return correct ? 'Đúng' : 'Sai'
  if (question?.type === 'TEXT') return String(correct)
  const label = (id: string) => {
    const index = question?.options.findIndex(option => option.id === id) ?? -1
    return index < 0 ? id : `${'ABCDEF'[index]}. ${question!.options[index].text}`
  }
  return Array.isArray(correct) ? correct.map(label).join('; ') : label(correct)
}
