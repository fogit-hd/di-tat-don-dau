import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
function load(name, overrides, globals = {}) {
  const source = readFileSync(new URL(`../experience/${name}.tsx`, import.meta.url), 'utf8')
  const exports = {}
  const code = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText
  runInNewContext(code, { exports, require: name => overrides[name] ?? require(name), ...globals })
  return exports
}

test('canvas replays the latest preboot size on ready and refreshes every resize', async () => {
  const effects = [], calls = [], events = new Map()
  const mount = { getBoundingClientRect: () => ({ width: 375, height: 436 }) }
  let hooks, observer, cleanup
  const game = { isBooted: false, scale: {
    resize: (w, h) => calls.push(['resize', w, h]), refresh: () => calls.push(['refresh']),
  }, events: { once: (name, callback) => events.set(name, callback) }, destroy: () => calls.push(['destroy']) }
  const { PhaserView } = load('PhaserView', {
    react: { useRef: value => ({ current: value === null ? mount : value }), useState: value => [value, () => {}], useEffect: effect => effects.push(effect) },
    './createExperienceGame': { createExperienceGame: (_mount, _kind, _read, callbacks) => { hooks = callbacks; return game } },
  }, { ResizeObserver: class {
    constructor(callback) { this.callback = callback; observer = this }
    observe() {}
    disconnect() { calls.push(['disconnect']) }
  } })
  PhaserView({ input: { now: 0, host: false, reduced: true } })
  for (const effect of effects) cleanup = effect() || cleanup
  await new Promise(resolve => setImmediate(resolve))
  observer.callback([{ contentRect: { width: 375, height: 236 } }])
  assert.deepEqual(calls, [])
  game.isBooted = true
  events.get('ready')()
  assert.deepEqual(calls, [['resize', 375, 236], ['refresh']])
  hooks.ready()
  observer.callback([{ contentRect: { width: 640, height: 320 } }])
  assert.deepEqual(calls.slice(-2), [['resize', 640, 320], ['refresh']])
  cleanup()
  assert.deepEqual(calls.slice(-2), [['disconnect'], ['destroy']])
})

test('no submitted answer shows timeout; false, empty text and unknown answer do not', () => {
  const { RacePanel } = load('RacePanel', {
    '../experience-contracts': { unityPercent: () => '0%' },
    './TreasurePanel': {}, './WardrobePortrait': {}, './motion': { elapsedTime: () => 0 },
    './ui': { usePanelMotion: () => null, Glyph: () => null, Hourglass: () => null },
    './race-answers': { correctAnswerLabel: () => 'Đúng' },
    './choice-copy': { CHOICES: [], choiceSummary: () => '', choiceDetails: () => '' },
  })
  for (const selected of [null, false, '', undefined]) {
    const snapshot = { players: [], starUsed: true, experience: { quiz: { phase: 'wrong', until: 1000 }, unity: {} },
      ...(selected !== undefined ? { answer: { selected, correct: true, reward: 0 } } : {}) }
    const html = renderToStaticMarkup(React.createElement(RacePanel, { snapshot, now: 0, ready: true, reduced: true, busy: false }))
    assert.match(html, selected === null ? /Hết giờ/ : /Chưa chính xác/)
    if (selected === false) assert.match(html, /Đáp án vừa chọn chưa đúng/)
  }
})
