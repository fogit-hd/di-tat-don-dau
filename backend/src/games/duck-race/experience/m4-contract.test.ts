import { describe, expect, it } from 'vitest'
import { questionDurationMs, QUESTION_REWARD_RANGES, QUESTION_WRONG_MS } from '../experience-contracts'
describe('M4 question timing contract', () => {
 for (const [type, min, max] of [['SINGLE',10000,18000],['TRUE_FALSE',7000,14000],['MULTI',12000,21000],['TEXT',12000,22000]] as const) {
  it(`${type} clamps and rounds to half seconds`, () => {
   expect(questionDurationMs({type,prompt:'',options:[]})).toBe(min)
   expect(questionDurationMs({type,prompt:'x'.repeat(1000),options:[]})).toBe(max)
   expect(questionDurationMs({type,prompt:'x'.repeat(83),options:[]}) % 500).toBe(0)
  })
 }
 it('uses the approved formulas and counts options only for choice questions', () => {
  for (const [type, promptOnly, withOptions] of [['SINGLE',11500,13500],['TRUE_FALSE',9500,9500],['MULTI',14500,16500],['TEXT',13500,13500]] as const) {
   expect(questionDurationMs({type,prompt:'x'.repeat(83),options:[]})).toBe(promptOnly)
   expect(questionDurationMs({type,prompt:'x'.repeat(83),options:[{text:'x'.repeat(50)}]})).toBe(withOptions)
  }
 })
 it('exports the approved inclusive reward bounds and wrong waits', () => {
  expect(QUESTION_REWARD_RANGES).toEqual({SINGLE:[10,25],TRUE_FALSE:[8,16],MULTI:[14,30],TEXT:[16,32]})
  expect(QUESTION_WRONG_MS).toEqual({SINGLE:10000,TRUE_FALSE:14000,MULTI:10000,TEXT:10000})
 })
})
