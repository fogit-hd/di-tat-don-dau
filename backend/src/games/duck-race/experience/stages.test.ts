import { describe, expect, it } from 'vitest'
import { fixture } from './v2-fixture'
import { tickExperience, snapshotExperience } from './engine'
import { mergeExperience } from '../contracts'
import { experienceSnapshotContext } from './engine'
import { EXPERIENCE_RULES as R } from '../experience-contracts'
describe('timed stages', () => {
 it.each([0,9999])('ignores stale persisted team state with bar %i', bar => {
  const saved=JSON.parse(JSON.stringify(fixture(3)))
  Object.assign(saved.experienceState,{bar,outcomes:[{stage:1,bar,target:1,full:true}]})
  for(const t of Object.values(saved.experienceState.turns))Object.assign(t as object,{given:100,totalGiven:200})
  const before=saved.players.map((p:{points:number})=>p.points)
  tickExperience(saved,64000)
  expect(saved.players.map((p:{points:number})=>p.points)).toEqual(before)
  const snapshot=snapshotExperience(saved,saved.players[0].id)
  expect(snapshot.experience).not.toHaveProperty('unity')
  expect(snapshot.experience).not.toHaveProperty('myGiven')
  expect(snapshot.experience).not.toHaveProperty('puller')
  for(const player of snapshot.players)expect(player).not.toHaveProperty('contributions')
  const context=experienceSnapshotContext(saved)
  expect(mergeExperience(context.shared,context.privatePart(saved.players[0].id)).players).toEqual(snapshot.players)
 })
 it('crossing every stage boundary leaves all player points unchanged and resets per-stage limits', () => {
  const room=fixture(7), before=room.players.map(p=>p.points), events=room.players.map(p=>structuredClone(room.experienceState.turns[p.id].events))
  for(let stage=1;stage<=R.eraCount;stage++) {
   for(const t of Object.values(room.experienceState.turns)){t.helpReceived=1;t.requestsReceived=2}
   tickExperience(room,4000+stage*R.eraMs)
   expect(room.players.map(p=>p.points)).toEqual(before)
   expect(room.experienceState.settledStages).toBe(stage)
   for(const t of Object.values(room.experienceState.turns)){expect(t.helpReceived).toBe(0);expect(t.requestsReceived).toBe(0)}
  }
  expect(room.players.map(p=>room.experienceState.turns[p.id].events)).toEqual(events)
  expect(room.phase).toBe('finished')
 })
})
