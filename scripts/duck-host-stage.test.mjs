import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldCamera, roadGroundY, sweepBase, sweepFront } from '../frontend/src/games/duck-race/experience/stage-layout.ts'

test('whole-field framing respects fixed margins at every viewport zoom, overflow falls back', () => {
  for (const [width, zoom] of [[360,.66],[768,.85],[1440,1]]) {
    const left=1200,right=left+(width-160)/zoom
    const camera=fieldCamera([left,right],width,zoom)
    assert.notEqual(camera,undefined)
    assert.ok((left-camera)*zoom>=79.99)
    assert.ok((right-camera)*zoom<=width-79.99)
    assert.equal(fieldCamera([left,right+1],width,zoom),undefined)
  }
  assert.equal(fieldCamera([],1440,1),undefined)
})

test('top native race body stays below dirt for every scale and viewport', () => {
  for (const height of [180,360,480,768,864,900,1024]) for (const size of [1,2,3]) {
    const top=roadGroundY(height,[.66,.97],0,size)-(48-28)*size
    assert.ok(top>=height*.66+8-1e-9)
    assert.ok(top>height*567/864)
    assert.ok(roadGroundY(height,[.66,.97],6,size)>=roadGroundY(height,[.66,.97],0,size))
  }
})

test('randomly phased sweep starts fully left and exits fully right before cleanup', () => {
  for (const [w,h] of [[360,800],[1600,900],[2400,360]]) for (let seed=0;seed<10;seed++) {
    const phases=[seed,seed*1.7,seed*2.3]
    for (let y=0;y<=h;y+=h/28) {
      assert.ok(sweepFront(y,0,w,h,phases)-h*.05<0)
      assert.ok(sweepFront(y,2600,w,h,phases)-h*.05>w)
    }
    assert.ok(sweepBase(1300,w,h)>sweepBase(0,w,h))
    assert.equal(sweepBase(3900,w,h),sweepBase(2600,w,h))
  }
})
