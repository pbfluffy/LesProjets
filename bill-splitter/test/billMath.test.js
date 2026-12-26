import test from 'node:test'
import assert from 'node:assert/strict'
import { calcSplit, shownTotal } from '../src/billMath.js'

test('a discount never takes off more than the share it applies to', () => {
  const r = calcSplit({
    members: ['A', 'B'], billOwner: 'A', foods: [{ price: '500', who: ['A'] }, { price: '50', who: ['B'] }],
    billDiscounts: [{ id: 1, amount: '100', who: ['B'] }],
  })
  assert.equal(r.grandTotal, 500)
  assert.deepEqual(r.totals, { A: 500, B: 0 })
})

test('a bill nobody is picked for shows its food total, not 0', () => {
  const foods = [{ price: '200', who: [] }, { price: '', who: [] }]
  assert.equal(shownTotal(calcSplit({ members: ['A', 'B'], foods })), 200)
  assert.equal(shownTotal(calcSplit({ members: [], foods })), 200)
  assert.equal(shownTotal(calcSplit({ members: ['A'], foods: [] })), 0)
})

test('once someone is picked, the shown total is the split total', () => {
  const foods = [{ price: '200', who: ['A', 'B'] }]
  assert.equal(shownTotal(calcSplit({ members: ['A', 'B'], foods, vatEnabled: true })), 214)
  assert.equal(shownTotal(calcSplit({ members: ['A', 'B'], foods, billDiscounts: [{ amount: '200', who: null }] })), 0)
})
