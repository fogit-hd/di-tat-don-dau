import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const exports = {}
const source = readFileSync(new URL('../experience/long-painting.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
runInNewContext(code, { exports, require: () => ({}) })
const { visibleTiles, lateJoinStart } = exports
const meta = { width: 5120, tiles: [4096, 1024] }
const visible = (p, width) => JSON.parse(JSON.stringify(visibleTiles(p, width, meta)))

// Missing wrapped copies, inclusive right edges or fixed-width tile assumptions break these windows.
test('visible tiles cross the unequal last-to-first seam without gaps or duplicate edges', () => {
  assert.deepEqual(visible(5000, 500), [{ index: 1, x: 4096 }, { index: 0, x: 5120 }])
  assert.deepEqual(visible(4096, 1024), [{ index: 1, x: 4096 }])
  assert.deepEqual(visible(5120, 4096), [{ index: 0, x: 5120 }])
  assert.deepEqual(visible(0, 0), [])
})

test('visible tiles cover multiple loops and camera motion in either direction', () => {
  assert.deepEqual(visible(10230, 5140), [{ index: 1, x: 9216 }, { index: 0, x: 10240 }, { index: 1, x: 14336 }, { index: 0, x: 15360 }])
  assert.deepEqual(visible(-120, 240), [{ index: 1, x: -1024 }, { index: 0, x: 0 }])
})

// Clamping at the last edge, omitting zoom/K/parallax or resetting at 60 s changes these starts.
test('late join starts use whole-race elapsed time and wrap to the track width', () => {
  assert.equal(lateJoinStart(180000, 240, .8, .5, .25, 5120), 1920)
  assert.equal(lateJoinStart(60000, 240, .8, .5, .25, 5120), 640)
  assert.equal(lateJoinStart(0, 240, 1, 1, .25, 5120), 0)
  assert.equal(lateJoinStart(-1000, 240, 1, 1, .25, 5120), 0)
})
