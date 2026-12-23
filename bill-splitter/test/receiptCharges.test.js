import test from 'node:test'
import assert from 'node:assert/strict'
import { receiptCharges } from '../src/components/receiptScanUtils.js'

const items = [{ name: 'a', price: 100 }, { name: 'b', price: 200 }]
const got = (r) => { const c = receiptCharges({ items, currency: 'THB', ...r }); return [c.vat, c.scRate] }

test('VAT and service added on top', () => assert.deepEqual(got({ vatAdded: true, serviceChargeAdded: true, serviceChargeRate: 10, total: 353.1 }), [true, 10]))
test('prices already include VAT', () => assert.deepEqual(got({ vatAdded: false, total: 300 }), [false, null]))
test('misread as added, but the printed total says included', () => assert.deepEqual(got({ vatAdded: true, total: 300 }), [false, null]))
test('missed, but the printed total says added', () => assert.deepEqual(got({ vatAdded: null, serviceChargeAdded: null, total: 353.1 }), [true, 10]))
test('service charge without a printed rate is 10%', () => assert.deepEqual(got({ serviceChargeAdded: true, total: null }), [false, 10]))
test('total that nothing explains: keep what was read', () => assert.deepEqual(got({ vatAdded: true, total: 999 }), [true, null]))
test('no Thai VAT on a foreign receipt', () => assert.deepEqual(got({ currency: 'JPY', vatAdded: true, total: 321 }), [false, null]))
test('discounts come off before the check, and bad ones are dropped', () => {
  const c = receiptCharges({ items, currency: 'THB', vatAdded: true, total: '267.50', billDiscounts: [{ amount: '50', label: ' promo ' }, { amount: 0 }, null] })
  assert.deepEqual(c, { vat: true, scRate: null, discounts: [{ amount: 50, label: 'promo' }] })
})
