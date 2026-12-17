// Pure game rules for Corgi Farm: no Three.js, no DOM, so `node --test` can
// check them (test/state.test.js). Everything the 3D scene shows is derived
// from this one plain object, which is also what gets saved to localStorage.

export const FIELD_W = 10
export const FIELD_H = 6
export const MAX_ENERGY = 100
export const CAN_MAX = 20
export const DAY_START = 6 * 60 // minutes after midnight
export const DAY_END = 26 * 60 // 2:00 the next morning: the corgi passes out
export const MAX_ANIMALS = 12
export const FODDER_PRICE = 10
export const SAVE_VERSION = 1

// days: watered days from seed to first harvest. regrow: crops that keep
// producing; after a harvest they need `regrow` more watered days.
export const CROPS = {
  turnip: { days: 3, seed: 20, sell: 60 },
  carrot: { days: 4, seed: 30, sell: 90 },
  potato: { days: 5, seed: 40, sell: 110 },
  strawberry: { days: 6, seed: 80, sell: 70, regrow: 2 },
  tomato: { days: 6, seed: 60, sell: 80, regrow: 3 },
  eggplant: { days: 5, seed: 50, sell: 70, regrow: 3 },
  corn: { days: 8, seed: 70, sell: 100, regrow: 3 },
  pumpkin: { days: 10, seed: 120, sell: 450 },
}
export const CROP_IDS = Object.keys(CROPS)

// every: fed days between products.
export const ANIMALS = {
  chicken: { price: 500, product: 'egg', every: 1 },
  duck: { price: 700, product: 'duckEgg', every: 1 },
  sheep: { price: 1800, product: 'wool', every: 2 },
  goat: { price: 2000, product: 'goatMilk', every: 1 },
  cow: { price: 2500, product: 'milk', every: 1 },
}
export const ANIMAL_IDS = Object.keys(ANIMALS)

export const PRODUCTS = { egg: 50, duckEgg: 80, wool: 250, goatMilk: 180, milk: 150 }

export const ENERGY_COST = { till: 2, water: 1, plant: 1 }

export function sellPrice(item) {
  if (CROPS[item]) return CROPS[item].sell
  return PRODUCTS[item] || 0
}

// Small deterministic RNG kept in the save, so a reload can't re-roll the weather.
export function rand(s) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function rollWeather(s) {
  const r = rand(s)
  return r < 0.2 ? 'rain' : r < 0.4 ? 'cloudy' : 'sunny'
}

export function newPlot() {
  return { tilled: false, crop: null, age: 0, watered: false, harvested: false }
}

export function newGame(seed = Date.now()) {
  const seeds = Object.fromEntries(CROP_IDS.map((c) => [c, 0]))
  seeds.turnip = 9
  seeds.carrot = 3
  return {
    v: SAVE_VERSION,
    day: 1,
    time: DAY_START,
    gold: 300,
    energy: MAX_ENERGY,
    water: CAN_MAX,
    weather: 'sunny',
    tomorrow: 'sunny',
    seeds,
    items: {},
    fodder: 0,
    shipped: {},
    plots: Array.from({ length: FIELD_W * FIELD_H }, newPlot),
    animals: [],
    nextAnimalId: 1,
    earned: 0,
    rng: seed | 0,
  }
}

// Fills in anything a save from an older version (or a hand-edited one) lacks.
export function loadGame(raw) {
  const base = newGame()
  if (!raw || typeof raw !== 'object' || raw.v !== SAVE_VERSION) return base
  const s = { ...base, ...raw }
  s.seeds = { ...base.seeds, ...(raw.seeds || {}) }
  s.items = { ...(raw.items || {}) }
  s.shipped = { ...(raw.shipped || {}) }
  s.plots = base.plots.map((p, i) => {
    const r = Array.isArray(raw.plots) ? raw.plots[i] : null
    const plot = { ...p, ...(r || {}) }
    if (plot.crop && !CROPS[plot.crop]) Object.assign(plot, { crop: null, age: 0 })
    return plot
  })
  s.animals = (Array.isArray(raw.animals) ? raw.animals : []).filter((a) => a && ANIMALS[a.kind])
  return s
}

export function isReady(plot) {
  return !!plot.crop && plot.age >= CROPS[plot.crop].days
}

// 0 = seeds in the soil, 1 = sprout, 2 = growing, 3 = ready to pick.
export function cropStage(plot) {
  if (!plot.crop) return -1
  if (isReady(plot)) return 3
  if (plot.harvested) return 2 // a regrowing plant keeps its leaves
  const f = plot.age / CROPS[plot.crop].days
  return f < 1 / 3 ? 0 : f < 2 / 3 ? 1 : 2
}

function spend(s, cost) {
  if (s.energy < cost) return false
  s.energy -= cost
  return true
}

const fail = (reason) => ({ ok: false, reason })

export function till(s, i) {
  const p = s.plots[i]
  if (!p) return fail('noPlot')
  if (p.crop) return fail('hasCrop')
  if (p.tilled) return fail('alreadyTilled')
  if (!spend(s, ENERGY_COST.till)) return fail('tired')
  p.tilled = true
  if (s.weather === 'rain') p.watered = true
  return { ok: true }
}

export function water(s, i) {
  const p = s.plots[i]
  if (!p || !p.tilled) return fail('notTilled')
  if (p.watered) return fail('alreadyWatered')
  if (s.water <= 0) return fail('canEmpty')
  if (!spend(s, ENERGY_COST.water)) return fail('tired')
  s.water -= 1
  p.watered = true
  return { ok: true }
}

export function refill(s) {
  if (s.water >= CAN_MAX) return fail('canFull')
  s.water = CAN_MAX
  return { ok: true }
}

export function plant(s, i, crop) {
  const p = s.plots[i]
  if (!CROPS[crop]) return fail('noSeed')
  if (!p || !p.tilled) return fail('notTilled')
  if (p.crop) return fail('hasCrop')
  if ((s.seeds[crop] || 0) <= 0) return fail('noSeeds')
  if (!spend(s, ENERGY_COST.plant)) return fail('tired')
  s.seeds[crop] -= 1
  Object.assign(p, { crop, age: 0, harvested: false })
  return { ok: true }
}

export function harvest(s, i) {
  const p = s.plots[i]
  if (!p || !isReady(p)) return fail('notReady')
  const crop = p.crop
  s.items[crop] = (s.items[crop] || 0) + 1
  const def = CROPS[crop]
  if (def.regrow) {
    p.age = def.days - def.regrow
    p.harvested = true
  } else {
    Object.assign(p, { crop: null, age: 0, harvested: false })
  }
  return { ok: true, crop }
}

export function buySeeds(s, crop, n = 1) {
  const def = CROPS[crop]
  if (!def || n < 1) return fail('noSeed')
  const cost = def.seed * n
  if (s.gold < cost) return fail('noGold')
  s.gold -= cost
  s.seeds[crop] = (s.seeds[crop] || 0) + n
  return { ok: true, cost }
}

export function buyFodder(s, n = 1) {
  const cost = FODDER_PRICE * n
  if (n < 1 || s.gold < cost) return fail('noGold')
  s.gold -= cost
  s.fodder += n
  return { ok: true, cost }
}

export function buyAnimal(s, kind) {
  const def = ANIMALS[kind]
  if (!def) return fail('noAnimal')
  if (s.animals.length >= MAX_ANIMALS) return fail('penFull')
  if (s.gold < def.price) return fail('noGold')
  s.gold -= def.price
  const a = { id: s.nextAnimalId++, kind, hearts: 0, petted: false, fedDays: 0, product: 0 }
  s.animals.push(a)
  return { ok: true, animal: a }
}

export function pet(s, id) {
  const a = s.animals.find((x) => x.id === id)
  if (!a) return fail('noAnimal')
  if (a.petted) return fail('alreadyPetted')
  a.petted = true
  a.hearts = Math.min(10, a.hearts + 1)
  return { ok: true, hearts: a.hearts }
}

export function collect(s, id) {
  const a = s.animals.find((x) => x.id === id)
  if (!a || !a.product) return fail('nothing')
  const item = ANIMALS[a.kind].product
  const n = a.product
  s.items[item] = (s.items[item] || 0) + n
  a.product = 0
  return { ok: true, item, n }
}

// Puts everything in the bag into the shipping bin; it's paid at the next morning.
export function shipAll(s) {
  let count = 0
  let value = 0
  for (const [item, n] of Object.entries(s.items)) {
    if (!n) continue
    s.shipped[item] = (s.shipped[item] || 0) + n
    count += n
    value += n * sellPrice(item)
  }
  if (!count) return fail('nothingToShip')
  s.items = {}
  return { ok: true, count, value }
}

export function advanceTime(s, minutes) {
  s.time = Math.min(DAY_END, s.time + minutes)
  return s.time >= DAY_END
}

// Ends the day. passedOut: the corgi stayed up past 2:00 and wakes up tired.
export function sleep(s, { passedOut = false } = {}) {
  const summary = { day: s.day, shipped: { ...s.shipped }, earned: 0, fed: 0, hungry: 0, products: 0, grown: 0 }

  for (const [item, n] of Object.entries(s.shipped)) summary.earned += n * sellPrice(item)
  s.gold += summary.earned
  s.earned += summary.earned
  s.shipped = {}

  for (const p of s.plots) {
    if (p.crop && p.watered && !isReady(p)) {
      p.age += 1
      summary.grown += 1
    }
    p.watered = false
  }

  for (const a of s.animals) {
    const def = ANIMALS[a.kind]
    if (s.fodder > 0) {
      s.fodder -= 1
      summary.fed += 1
      a.fedDays += 1
      if (a.fedDays >= def.every && !a.product) {
        a.fedDays = 0
        // A loved animal sometimes gives two.
        a.product = rand(s) < a.hearts * 0.06 ? 2 : 1
        summary.products += a.product
      }
    } else {
      summary.hungry += 1
      a.hearts = Math.max(0, a.hearts - 1)
    }
    a.petted = false
  }

  s.weather = s.tomorrow
  s.tomorrow = rollWeather(s)
  if (s.weather === 'rain') for (const p of s.plots) if (p.tilled) p.watered = true

  s.day += 1
  s.time = DAY_START
  s.energy = passedOut ? Math.round(MAX_ENERGY * 0.5) : MAX_ENERGY
  summary.weather = s.weather
  summary.passedOut = passedOut
  return summary
}

export function formatClock(minutes) {
  const m = Math.floor(minutes) % (24 * 60)
  const h = Math.floor(m / 60)
  const mm = String(m % 60).padStart(2, '0')
  return `${String(h).padStart(2, '0')}:${mm}`
}
