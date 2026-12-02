const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const filename = require('node:path').resolve('frontend/src/games/duck-race/experience/StageEmblem.tsx')

let StageEmblem
function render(props) {
  assert.ok(fs.existsSync(filename), 'StageEmblem must display server unity progress')
  if (!StageEmblem) {
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  }).outputText
  const exports = {}
  vm.runInNewContext(source, {
    exports, require: name => name.endsWith('.css') ? {} : require(name),
    setTimeout, clearTimeout,
  }, { filename })
  StageEmblem = exports.StageEmblem
  }
  return renderToStaticMarkup(React.createElement(StageEmblem, {
    stage: 2, bar: 0, target: 100, reduced: true, label: 'Khối đoàn kết 0 trên 100 điểm góp', ...props,
  }))
}

test('negative and near-full server values never light the final star piece', () => {
  for (const [bar, want] of [[-5, 0], [0, 0], [50, 20], [99.99, 39]]) {
    const html = render({ bar })
    assert.equal((html.match(/fill="#(?:f2c94c|f5d36a|e8b93a|f7dc7d)"/g) || []).length, want)
    assert.equal((html.match(/fill-opacity=".06"/g) || []).length, 40 - want)
    assert.ok(!html.includes('<animate'))
    assert.match(html, /role="img"/)
    assert.match(html, /aria-label="Khối đoàn kết 0 trên 100 điểm góp"/)
  }
})

test('full and overfull server values show a static finished flag with reduced motion', () => {
  for (const bar of [100, 140]) {
    const html = render({ bar })
    assert.match(html, /fill="#da251d"/)
    assert.match(html, /fill="#ffdd33"/)
    assert.ok(!html.includes('<animate'))
    assert.ok(!html.includes('q4-emblem-new'))
    assert.ok(!html.includes('fill-opacity=".06"'))
  }
})

test('lotus shows eighteen petals and handles zero target using the server full comparison', () => {
  assert.equal((render({stage:5,bar:0}).match(/fill="#4f6b45"/g) || []).length, 18)
  const full = render({stage:5,bar:0,target:0})
  assert.ok(!full.includes('fill="#4f6b45"'))
  assert.match(full, /radialGradient/)
})


test('simultaneous emblems keep their gradient references private', () => {
  const html = render({stage:5,bar:100}) + render({stage:5,bar:100})
  const ids = [...html.matchAll(/<radialGradient id="([^"]+)"/g)].map(match => match[1])
  assert.equal(ids.length, 2)
  assert.equal(new Set(ids).size, 2)
  for (const id of ids) assert.ok(html.includes(`fill="url(#${id})"`))
})
