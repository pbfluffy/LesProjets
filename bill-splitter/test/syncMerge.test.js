import test from 'node:test'
import assert from 'node:assert/strict'
import { extendBase, fingerprint, makeBase, mergeLists } from '../src/syncMerge.js'

const item = (id, v = 1, t = v) => ({ id, v, t })
const merge = (local, remote, base) => mergeLists({ local, remote, base, preferLocal: (l, r) => l.t > r.t, time: (x) => x.t })
const ids = (l) => l.map(x => x.id).sort().join()

test('new on both sides: both are kept', () => {
  const a = item('a')
  assert.equal(ids(merge([item('b'), a], [item('c'), a], makeBase('u', [a]))), 'a,b,c')
})
test('no base yet: nothing is lost', () => {
  assert.equal(ids(merge([item('b')], [item('c')], null)), 'b,c')
})
test('deleted here or there: stays deleted', () => {
  const [a, b, c] = ['a', 'b', 'c'].map(x => item(x))
  const base = makeBase('u', [a, b, c])
  assert.equal(ids(merge([a, c], [a, b], base)), 'a')
})
test('deleted on one side but edited on the other: the edit is kept', () => {
  const base = makeBase('u', [item('a'), item('b')])
  assert.equal(ids(merge([item('a', 2)], [item('b', 2)], base)), 'a,b')
})
test('edited on one side wins over unchanged; both edited: the newer', () => {
  const base = makeBase('u', [item('a')])
  assert.equal(merge([item('a', 5)], [item('a')], base)[0].v, 5)
  assert.equal(merge([item('a')], [item('a', 5)], base)[0].v, 5)
  assert.equal(merge([item('a', 3)], [item('a', 7)], base)[0].v, 7)
})
test('same content in another field order is not a change', () => {
  assert.equal(fingerprint({ a: 1, b: [{ c: 1, d: 2 }] }), fingerprint({ b: [{ d: 2, c: 1 }], a: 1 }))
})

// Three devices adding, editing, deleting, going offline and coming back in random order must end up equal, with
// every item that was not deleted still there.
test('random devices agree and lose nothing', () => {
  let seed = 7
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n
  for (let round = 0; round < 1500; round++) {
    let cloud = [], clock = 0, next = 0
    const alive = new Set(), deleted = new Set()
    const dev = [0, 1, 2].map(() => ({ list: [], base: null, online: true, dirty: false }))
    const push = (d) => {
      cloud = merge(d.list, cloud, d.base)
      d.base = extendBase(d.base, 'u', d.list, cloud)
      d.dirty = false
    } // cloudList.js: inside a transaction
    const pull = (d) => {
      d.list = merge(d.list, cloud, d.base)
      d.base = makeBase('u', cloud)
      if (fingerprint(d.list) !== fingerprint(cloud)) push(d)
    }
    dev.forEach(pull)
    for (let step = 0; step < 30; step++) {
      const d = dev[rnd(3)]
      const op = rnd(6)
      if (op <= 1) { const id = `i${next++}`; d.list = [item(id, ++clock), ...d.list]; alive.add(id); d.dirty = true }
      else if (op === 2 && d.list.length) {
        const x = d.list[rnd(d.list.length)]
        d.list = d.list.map(y => y === x ? item(x.id, ++clock) : y); alive.add(x.id); d.dirty = true
      } else if (op === 3 && d.list.length) {
        const x = d.list[rnd(d.list.length)]
        d.list = d.list.filter(y => y !== x); deleted.add(x.id); d.dirty = true
      } else if (op === 4) d.online = !d.online
      else if (d.online) { if (d.dirty && rnd(2)) push(d); pull(d) }
    }
    for (let i = 0; i < 3; i++) dev.forEach(pull)
    for (const d of dev) assert.equal(fingerprint(d.list), fingerprint(cloud), `round ${round}: devices differ`)
    for (const id of alive) if (!deleted.has(id)) assert.ok(cloud.some(x => x.id === id), `round ${round}: lost ${id}`)
  }
})
