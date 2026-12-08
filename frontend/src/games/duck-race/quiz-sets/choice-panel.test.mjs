import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const require = createRequire(import.meta.url)
function load(path, overrides = {}) {
  const exports = {}
  const source = readFileSync(new URL(path, import.meta.url), 'utf8')
  const code = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText
  runInNewContext(code, { exports, require: name => overrides[name] ?? require(name) })
  return exports
}
const contracts = load('../experience-contracts.ts')
const dependencies = {
  '../experience-contracts': contracts,
  './TreasurePanel': {}, './WardrobePortrait': {}, './motion': { elapsedTime: () => 0 },
  './ui': { usePanelMotion: () => null, Glyph: () => null }, './race-answers': { correctAnswerLabel: () => 'Đúng' },
}
const choiceCopy = load('../experience/choice-copy.ts', { '../experience-contracts': contracts })
dependencies['./choice-copy'] = choiceCopy
const { choiceSummary, choiceDetails } = choiceCopy
const { RacePanel } = load('../experience/RacePanel.tsx', dependencies)

test('compact Vietnamese summaries use the current unity target', () => {
  assert.equal(choiceSummary('self', {}), '30–50 điểm cho bạn')
  assert.equal(choiceSummary('request', {}), 'Lấy 4–6% điểm của một bạn')
  assert.equal(choiceSummary('help', {}), 'Cả hai cùng lên · Góp Sức bầy')
  assert.equal(choiceSummary('help', { unityTarget: 0 }), 'Cả hai cùng lên · Góp Sức bầy')
  assert.equal(choiceSummary('help', { unityTarget: 120 }), 'Cả hai cùng lên · Sức bầy +2,5%')
})

test('an unavailable option uses its server reason as its summary', () => {
  for (const kind of ['self', 'help', 'request']) {
    assert.equal(choiceSummary(kind, { available: false, reason: 'Chưa có người phù hợp' }), 'Chưa có người phù hợp')
  }
  assert.equal(choiceSummary('self', { available: true, reason: 'Ignored' }), '30–50 điểm cho bạn')
})

test('full self details retain the shield variant without changing the summary', () => {
  assert.match(choiceDetails('self', {}), /Bạn nhận 30–50 điểm\n5% nhận Khiên, 20% nhận câu thử thách/)
  assert.match(choiceDetails('self', { shield: true }), /5% nhận Khiên, 40% nhận câu hỏi thử thách \(đang có Khiên\)/)
  assert.equal(choiceSummary('self', { shield: true }), '30–50 điểm cho bạn')
  assert.match(choiceDetails('help', { unityTarget: 120 }), /Sức bầy tăng 2,5%/)
  assert.match(choiceDetails('help', {}), /cả hai thêm 15 điểm/)
  assert.match(choiceDetails('request', {}), /Tối đa hai lượt liên tiếp. Khiên có thể chặn/)
})

// Exercise event handlers before a React re-render, when a second tap can race busy.
function harness() {
  const contexts = new Map()
  let slots, cursor = 0
  const slot = initial => {
    const index = cursor++
    if (!(index in slots)) slots[index] = initial
    return index
  }
  const react = {
    useState: initial => { const index = slot(initial), current = slots; return [current[index], value => { current[index] = typeof value === 'function' ? value(current[index]) : value }] },
    useRef: initial => slots[slot({ current: initial })],
    useEffect: () => {},
    useId: () => slots[slot(`list-${contexts.size}`)],
  }
  const { RacePanel } = load('../experience/RacePanel.tsx', { ...dependencies, react })
  function render(component, props, key = 'panel') {
    if (!contexts.has(key)) contexts.set(key, [])
    slots = contexts.get(key); cursor = 0
    return component(props)
  }
  const snapshot = { players: [], starUsed: true, me: { rank: 1 }, experience: {
    quiz: { phase: 'choice', number: 1, until: 1000 }, unity: { target: 120 },
    choices: Object.fromEntries(['self', 'help', 'request'].map(kind => [kind, { available: true, reason: '' }])),
    candidates: [{ id: 'friend', name: 'Bạn', points: 100, rank: 2 }],
  } }
  const props = { snapshot, now: 0, ready: true, reduced: true, busy: false, action: async () => {} }
  function view() {
    const panel = render(RacePanel, props)
    const list = find(panel, node => node.type?.name === 'ChoiceList')[0]
    return { panel, list: render(list.type, list.props, `choices:${list.key}`) }
  }
  return { snapshot, props, view }
}
function find(node, predicate) {
  if (!node || typeof node !== 'object') return []
  if (Array.isArray(node)) return node.flatMap(child => find(child, predicate))
  return [...(predicate(node) ? [node] : []), ...find(node.props?.children, predicate)]
}
const buttons = tree => find(tree, node => node.type === 'button')
const options = tree => buttons(tree).filter(node => node.props.className?.endsWith(' q4-choice'))
const info = tree => buttons(tree).filter(node => node.props.className === 'q4-choice-info')

test('choice and target taps share one lock until success or rejection settles', async () => {
  const h = harness(), calls = []
  let settle
  h.props.action = (...args) => { calls.push(args); return new Promise((resolve, reject) => { settle = calls.length === 1 ? resolve : reject }) }
  let v = h.view()
  options(v.list)[1].props.onClick()
  options(v.list)[2].props.onClick()
  assert.equal(calls.length, 1)
  assert.ok(options(h.view().list).every(node => node.props.disabled))
  h.snapshot.experience.quiz.phase = 'target'
  v = h.view()
  const target = buttons(v.panel).find(node => node.props.className?.includes('q4-target-row'))
  assert.equal(target.props.disabled, true)
  target.props.onClick()
  assert.equal(calls.length, 1)
  settle(); await new Promise(resolve => setImmediate(resolve))
  v = h.view()
  buttons(v.panel).find(node => node.props.className?.includes('q4-target-row')).props.onClick()
  options(v.list)[0].props.onClick()
  assert.equal(calls.length, 2)
  settle(new Error('retry')); await new Promise(resolve => setImmediate(resolve))
  assert.ok(options(h.view().list).every(node => !node.props.disabled))
  assert.deepEqual(calls.map(call => call[0]), ['choice', 'target'])
})

test('one details panel opens at a time, resets per phase/question and works when unavailable', () => {
  const h = harness()
  h.snapshot.experience.choices.self = { available: false, reason: 'Tạm khóa' }
  let v = h.view()
  assert.equal(options(v.list)[0].props.disabled, true)
  assert.equal(info(v.list)[0].props.disabled, undefined)
  info(v.list)[0].props.onClick()
  assert.deepEqual(info(h.view().list).map(node => node.props['aria-expanded']), [true, false, false])
  info(h.view().list)[1].props.onClick()
  v = h.view()
  assert.deepEqual(info(v.list).map(node => node.props['aria-expanded']), [false, true, false])
  for (const button of info(v.list)) assert.equal(find(v.list, node => node.props?.id === button.props['aria-controls']).length, 1)
  h.snapshot.experience.quiz.phase = 'target'
  v = h.view()
  assert.ok(info(v.list).every(node => !node.props['aria-expanded']))
  info(v.list)[1].props.onClick()
  h.snapshot.experience.quiz.number = 2
  assert.ok(info(h.view().list).every(node => !node.props['aria-expanded']))
  h.props.busy = true
  assert.ok(options(h.view().list).every(node => node.props.disabled))
  h.props.busy = false; h.snapshot.experience.paused = true
  assert.ok(options(h.view().list).every(node => node.props.disabled))
})

test('two rendered list instances have unique, connected accessibility ids', () => {
  const React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
  const h = harness()
  h.snapshot.experience.quiz.phase = 'target'
  const html = renderToStaticMarkup(React.createElement(React.Fragment, null,
    React.createElement(RacePanel, h.props), React.createElement(RacePanel, h.props)))
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])
  assert.equal(ids.length, 12)
  assert.equal(new Set(ids).size, ids.length)
  for (const match of html.matchAll(/aria-controls="([^"]+)"/g)) assert.ok(ids.includes(match[1]))
  assert.match(html, /Đổi cách/)
})
