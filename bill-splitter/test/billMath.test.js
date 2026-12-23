import test from 'node:test'
import assert from 'node:assert/strict'
import { calcSplit } from '../src/billMath.js'

test('a discount never takes off more than the share it applies to', () => {
  const r = calcSplit({
    members: ['A', 'B'], billOwner: 'A', foods: [{ price: '500', who: ['A'] }, { price: '50', who: ['B'] }],
    billDiscounts: [{ id: 1, amount: '100', who: ['B'] }],
  })
  assert.equal(r.grandTotal, 500)
  assert.deepEqual(r.totals, { A: 500, B: 0 })
})
