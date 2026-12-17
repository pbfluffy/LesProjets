import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/state.js'

test('till, plant, water and grow a turnip to harvest', () => {
  const s = G.newGame(1)
  assert.equal(G.plant(s, 0, 'turnip').reason, 'notTilled')
  assert.ok(G.till(s, 0).ok)
  assert.ok(G.plant(s, 0, 'turnip').ok)
  assert.equal(s.seeds.turnip, 8)
  for (let d = 0; d < 3; d++) {
    if (!s.plots[0].watered) assert.ok(G.water(s, 0).ok)
    assert.equal(G.isReady(s.plots[0]), false)
    G.sleep(s)
  }
  assert.ok(G.isReady(s.plots[0]))
  assert.equal(G.cropStage(s.plots[0]), 3)
  assert.equal(G.harvest(s, 0).crop, 'turnip')
  assert.equal(s.plots[0].crop, null)
  assert.equal(s.plots[0].tilled, true)
  assert.equal(s.items.turnip, 1)
})

test('unwatered crops do not grow', () => {
  const s = G.newGame(2)
  G.till(s, 1)
  G.plant(s, 1, 'turnip')
  s.tomorrow = 'sunny'
  G.sleep(s)
  assert.equal(s.plots[1].age, 0)
})

test('regrowing crops stay planted after harvest', () => {
  const s = G.newGame(3)
  s.seeds.tomato = 1
  G.till(s, 2)
  G.plant(s, 2, 'tomato')
  s.plots[2].age = G.CROPS.tomato.days
  assert.ok(G.harvest(s, 2).ok)
  assert.equal(s.plots[2].crop, 'tomato')
  assert.equal(s.plots[2].age, G.CROPS.tomato.days - G.CROPS.tomato.regrow)
  assert.equal(G.cropStage(s.plots[2]), 2)
})

test('shipping pays the next morning', () => {
  const s = G.newGame(4)
  s.items = { turnip: 2, egg: 1 }
  const gold = s.gold
  const r = G.shipAll(s)
  assert.equal(r.value, 2 * 60 + 50)
  assert.equal(s.gold, gold)
  const sum = G.sleep(s)
  assert.equal(sum.earned, 170)
  assert.equal(s.gold, gold + 170)
  assert.equal(G.shipAll(s).reason, 'nothingToShip')
})

test('animals need fodder to produce; hungry ones lose a heart', () => {
  const s = G.newGame(5)
  s.gold = 10000
  const { animal } = G.buyAnimal(s, 'chicken')
  G.pet(s, animal.id)
  assert.equal(G.pet(s, animal.id).reason, 'alreadyPetted')
  G.sleep(s)
  assert.equal(animal.product, 0)
  assert.equal(animal.hearts, 0)
  G.buyFodder(s, 2)
  G.sleep(s)
  assert.ok(animal.product >= 1)
  assert.equal(s.fodder, 1)
  const c = G.collect(s, animal.id)
  assert.equal(c.item, 'egg')
  assert.equal(animal.product, 0)
})

test('energy runs out and passing out halves the next morning', () => {
  const s = G.newGame(6)
  s.energy = 1
  assert.equal(G.till(s, 0).reason, 'tired')
  assert.ok(G.advanceTime(s, 99999))
  G.sleep(s, { passedOut: true })
  assert.equal(s.energy, G.MAX_ENERGY / 2)
  assert.equal(s.time, G.DAY_START)
})

test('rain waters every tilled plot', () => {
  const s = G.newGame(7)
  G.till(s, 5)
  s.tomorrow = 'rain'
  G.sleep(s)
  assert.equal(s.plots[5].watered, true)
})

test('loadGame repairs partial or foreign saves', () => {
  assert.equal(G.loadGame(null).day, 1)
  assert.equal(G.loadGame({ v: 999, day: 50 }).day, 1)
  const s = G.loadGame({ v: G.SAVE_VERSION, day: 4, plots: [{ tilled: true, crop: 'banana' }], animals: [{ kind: 'dragon' }] })
  assert.equal(s.day, 4)
  assert.equal(s.plots.length, G.FIELD_W * G.FIELD_H)
  assert.equal(s.plots[0].crop, null)
  assert.equal(s.animals.length, 0)
})

test('buying respects gold and pen size', () => {
  const s = G.newGame(8)
  s.gold = 0
  assert.equal(G.buySeeds(s, 'corn', 1).reason, 'noGold')
  s.gold = 1e6
  for (let i = 0; i < G.MAX_ANIMALS; i++) assert.ok(G.buyAnimal(s, 'cow').ok)
  assert.equal(G.buyAnimal(s, 'cow').reason, 'penFull')
})
