import '../../shared/theme-tokens.css'
import './style.css'
import './registerPwaUpdate.js'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import * as S from './state.js'
import * as L from './layout.js'
import { buildWorld } from './world.js'
import { makeCorgi, makeAnimal, makeCrop, makeItem, makeProduce, animateLegs, renderIcons, G, m } from './models.js'
import { createFx } from './fx.js'
import { createUI } from './ui.js'
import { t, nameOf, getLang } from './i18n.js'
import { initArt, hasArt, sprite, tex, artUrl } from './sprites.js'
import { makePaintedCorgi, paintedCorgiReady, makePaintedAnimal, paintedAnimalReady } from './actors.js'

const SAVE_KEY = 'corgiFarm.save.v1'
const QUALITY_KEY = 'corgiFarm.quality'
const SEC_PER_GAME_MIN = 0.5 // 6:00 → 2:00 is 10 real minutes
const SPEED = 4.4
const ANIMAL_SPEED = { chicken: 1.3, duck: 1.1, sheep: 0.9, goat: 1.0, cow: 0.75 }
const ANIMAL_R = { chicken: 0.3, duck: 0.3, sheep: 0.5, goat: 0.5, cow: 0.75 }

document.documentElement.lang = getLang()
const coarse = matchMedia('(pointer: coarse)').matches
const quality = localStorage.getItem(QUALITY_KEY) || (coarse ? 'low' : 'high')
const hi = quality === 'high'

let hasSave = false
let state = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')
    hasSave = !!raw
    return S.loadGame(raw)
  } catch {
    return S.newGame()
  }
})()
let dirty = false
const save = () => {
  dirty = false
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    /* private mode / full storage: the game still plays, it just won't persist */
  }
}
setInterval(() => dirty && save(), 2000)
addEventListener('visibilitychange', () => document.hidden && save())
addEventListener('pagehide', save)

// ---- renderer ----
const renderer = new THREE.WebGLRenderer({ antialias: !hi, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, hi ? 2 : 1.5))
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
document.getElementById('app').prepend(renderer.domElement)

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.3, 900)
// Painted sprites face the camera square-on: tilt them by the camera's pitch
// (camOffset below looks down at atan(11.5 / 11) ≈ 46°).
initArt(renderer, Math.atan2(11.5, 11))

let composer = null
if (hi) {
  // Bloom makes lanterns, windows, fireflies and sparkles glow. The composer
  // renders to a multisampled target, so it keeps antialiasing.
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 })
  composer = new EffectComposer(renderer, rt)
  composer.setPixelRatio(renderer.getPixelRatio())
  composer.setSize(innerWidth, innerHeight)
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.55, 0.92))
  composer.addPass(new OutputPass())
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  composer?.setSize(innerWidth, innerHeight)
})

const world = buildWorld(scene, { quality })

// ---- icons for the HUD (each model rendered once) ----
const iconKeys = [...S.CROP_IDS, ...Object.keys(S.PRODUCTS), ...S.ANIMAL_IDS, 'fodder', 'hoe', 'can', 'seeds', 'corgi']
// Painted icons (Codex section G) where they exist; animals and Pumba use their
// standing pictures; anything still missing is rendered from its 3D model.
const paintedIcon = (k) => artUrl(k === 'corgi' ? 'corgi-idle-front' : S.ANIMALS[k] ? `${k}-idle` : k)
const icons = renderIcons(
  iconKeys.filter((k) => !paintedIcon(k)),
  (k) => {
    if (k === 'corgi') return makeCorgi()
    if (S.ANIMALS[k]) return makeAnimal(k)
    if (S.CROPS[k]) return makeProduce(k)
    return makeItem(k)
  },
)
for (const k of iconKeys) if (paintedIcon(k)) icons[k] = paintedIcon(k)

// ---- field ----
function soilTexture(wet) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')
  x.fillStyle = wet ? '#4a3220' : '#7a5636'
  x.fillRect(0, 0, 64, 64)
  for (let i = 0; i < 4; i++) {
    x.fillStyle = wet ? '#3a2616' : '#634428'
    x.fillRect(0, i * 16 + 9, 64, 5)
    x.fillStyle = wet ? '#5a3f2a' : '#8d6845'
    x.fillRect(0, i * 16 + 3, 64, 3)
  }
  for (let i = 0; i < 90; i++) {
    x.fillStyle = `rgba(${wet ? '20,12,6' : '60,40,20'},${Math.random() * 0.35})`
    x.fillRect(Math.random() * 64, Math.random() * 64, 2, 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
// Painted soil (Codex) when it exists: one 1024 px tile spans 2 plots, so the
// furrows stay fine; the wet one is the same furrows, darker.
function soilMap(name, wet) {
  if (!hasArt(name)) return soilTexture(wet)
  const t = tex(name, true).clone()
  t.repeat.set(0.5, 0.5)
  return t
}
const soilDry = new THREE.MeshStandardMaterial({ map: soilMap('soil-dry', false), roughness: 1 })
const soilWet = new THREE.MeshStandardMaterial({ map: soilMap('soil-wet', true), roughness: 0.45 })
const plotViews = state.plots.map((_, i) => {
  const c = L.plotCenter(i)
  const soil = m(G.rbox(0.05), soilDry, [c.x, 0.02, c.z], [0.94, 0.1, 0.94], [0, 0, 0], false)
  soil.visible = false
  scene.add(soil)
  return { soil, plant: null, key: '', pop: 1 }
})
const CROP_M = 0.8 / 201 // a ready turnip's leaves are ~0.8 m wide (201 px)
function refreshPlot(i, animate = false) {
  const p = state.plots[i]
  const v = plotViews[i]
  v.soil.visible = p.tilled
  v.soil.material = p.watered ? soilWet : soilDry
  const st = S.cropStage(p)
  const key = p.crop ? `${p.crop}${st}` : ''
  if (key === v.key) return
  if (v.plant) scene.remove(v.plant)
  v.plant = null
  v.key = key
  if (!p.crop) return
  const c = L.plotCenter(i)
  const pic = st === 0 ? 'crop-seeds' : `crop-${p.crop}-${st}`
  v.plant = hasArt(pic) ? sprite(pic, CROP_M) : makeCrop(p.crop, st, i)
  v.plant.position.set(c.x, 0.07, c.z)
  v.plant.userData.ready = st === 3
  scene.add(v.plant)
  v.pop = animate ? 0 : 1
}
state.plots.forEach((_, i) => refreshPlot(i))

// ---- the corgi ----
// Painted Pumba (src/actors.js) once its pictures exist, else the old model.
const corgiP = paintedCorgiReady() ? makePaintedCorgi() : null
const corgi = corgiP ? corgiP.obj : makeCorgi()
corgi.position.set(L.SPAWN.x, 0, L.SPAWN.z)
scene.add(corgi)
let heading = 0
let actAnim = 0
const toolMeshes = { hoe: makeItem('hoe'), can: makeItem('can'), seeds: makeItem('seeds') }
for (const k in toolMeshes) {
  toolMeshes[k].scale.setScalar(0.5)
  toolMeshes[k].rotation.y = Math.PI / 2
}
toolMeshes.hoe.rotation.set(0, Math.PI / 2, -0.4)

const game = {
  get state() {
    return state
  },
  icons,
  quality,
  tool: 'hoe',
  seed: S.CROP_IDS.find((c) => state.seeds[c] > 0) || 'turnip',
  setTool(id) {
    game.tool = id
    const h = corgi.userData.holder
    h.clear()
    h.add(toolMeshes[id])
    ui.hud()
  },
  buy(key, n) {
    const [kind, id] = key.split(':')
    let r
    if (kind === 'seed') r = S.buySeeds(state, id, n)
    else if (kind === 'animal') r = S.buyAnimal(state, id)
    else r = S.buyFodder(state, n)
    if (!r.ok) return ui.toast(t().reasons[r.reason] || r.reason, 'bad')
    const name = nameOf(id || 'fodder')
    if (kind === 'animal') {
      spawnAnimal(r.animal, true)
      ui.toast(t().welcomeAnimal(name), 'good')
    } else {
      if (kind === 'seed') game.seed = id
      ui.toast(`${t().bought(name)}${n > 1 ? ` ×${n}` : ''}`, 'good')
    }
    dirty = true
    ui.hud()
  },
  openSettings,
}
const ui = createUI(game)
const fx = createFx(scene, camera)
game.setTool('hoe')

// ---- animals ----
const animalViews = new Map()
const penInner = { x0: L.PEN.x0 + 0.8, x1: L.PEN.x1 - 0.8, z0: L.PEN.z0 + 0.8, z1: L.PEN.z1 - 0.8 }
const randInPen = () => new THREE.Vector3(penInner.x0 + Math.random() * (penInner.x1 - penInner.x0), 0, penInner.z0 + Math.random() * (penInner.z1 - penInner.z0))
function spawnAnimal(a, atGate = false) {
  const painted = paintedAnimalReady(a.kind) ? makePaintedAnimal(a.kind) : null
  const obj = painted ? painted.obj : makeAnimal(a.kind)
  const pos = atGate ? new THREE.Vector3(L.PEN.x0 + 1.2, 0, (L.PEN.gateZ0 + L.PEN.gateZ1) / 2) : randInPen()
  obj.position.copy(pos)
  if (!painted) obj.rotation.y = Math.random() * 6
  scene.add(obj)
  const v = { a, obj, painted, target: randInPen(), wait: Math.random() * 3, product: null }
  animalViews.set(a.id, v)
  if (atGate) fx.sparkle(pos, 0xffffff)
  return v
}
state.animals.forEach((a) => spawnAnimal(a))

function syncProducts() {
  for (const v of animalViews.values()) {
    if (v.a.product && !v.product) {
      const item = S.ANIMALS[v.a.kind].product
      // painted icon picture standing in the grass, else the 3D item
      v.product = hasArt(item) ? sprite(item, 0.5 / 205) : makeItem(item)
      v.product.userData.painted = hasArt(item)
      const p = v.obj.position
      v.product.position.set(Math.min(penInner.x1, Math.max(penInner.x0, p.x + 0.7)), 0, Math.min(penInner.z1, Math.max(penInner.z0, p.z + 0.4)))
      v.product.userData.base = Math.random() * 6
      scene.add(v.product)
    } else if (!v.a.product && v.product) {
      scene.remove(v.product)
      v.product = null
    }
  }
}
syncProducts()

function updateAnimals(dt, time) {
  for (const v of animalViews.values()) {
    const o = v.obj
    let speed = 0
    let moveX = 0
    if (v.wait > 0) v.wait -= dt
    else {
      const dx = v.target.x - o.position.x
      const dz = v.target.z - o.position.z
      const d = Math.hypot(dx, dz)
      if (d < 0.2) {
        v.wait = 1.5 + Math.random() * 4
        v.target = randInPen()
      } else {
        speed = ANIMAL_SPEED[v.a.kind]
        o.position.x += (dx / d) * speed * dt
        o.position.z += (dz / d) * speed * dt
        moveX = dx / d
        if (!v.painted) o.rotation.y += angleDiff(Math.atan2(dx, dz), o.rotation.y) * Math.min(1, dt * 5)
      }
    }
    // step aside for the corgi
    const px = o.position.x - corgi.position.x
    const pz = o.position.z - corgi.position.z
    const pd = Math.hypot(px, pz)
    const minD = ANIMAL_R[v.a.kind] + 0.4
    if (pd < minD && pd > 1e-3) {
      o.position.x += (px / pd) * (minD - pd) * 0.5
      o.position.z += (pz / pd) * (minD - pd) * 0.5
    }
    o.position.x = Math.min(penInner.x1, Math.max(penInner.x0, o.position.x))
    o.position.z = Math.min(penInner.z1, Math.max(penInner.z0, o.position.z))
    if (v.painted) v.painted.update(dt, speed, moveX, time)
    else animateLegs(o, speed, dt)
    // idle head bob (grazing)
    const h = o.userData.head
    if (h) h.rotation.x = speed ? 0 : Math.max(0, Math.sin(time * 0.8 + o.userData.phase)) * 0.5
    if (v.product) {
      v.product.position.y = 0.05 + Math.abs(Math.sin(time * 2.4 + v.product.userData.base)) * 0.12
      if (!v.product.userData.painted) v.product.rotation.y += dt
    }
  }
}

// ---- input ----
const keys = new Set()
addEventListener('keydown', (e) => {
  if (ui.isOpen()) return
  keys.add(e.code)
  if (e.repeat) return
  if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
    e.preventDefault()
    act()
  }
  if (e.code === 'Digit1') game.setTool('hoe')
  if (e.code === 'Digit2') game.setTool('can')
  if (e.code === 'Digit3' || e.code === 'KeyQ') {
    if (game.tool === 'seeds' || e.code === 'KeyQ') ui.seedPicker()
    else game.setTool('seeds')
  }
  if (e.code === 'KeyB' || e.code === 'KeyI') ui.openBag()
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => keys.clear())
document.getElementById('btnAct').addEventListener('click', act)

// touch joystick
const stick = { x: 0, z: 0, id: null, cx: 0, cy: 0 }
const stickEl = document.getElementById('stick')
const knob = stickEl.querySelector('.knob')
stickEl.addEventListener('pointerdown', (e) => {
  stick.id = e.pointerId
  const r = stickEl.getBoundingClientRect()
  stick.cx = r.left + r.width / 2
  stick.cy = r.top + r.height / 2
  stickEl.setPointerCapture(e.pointerId)
  moveStick(e)
})
stickEl.addEventListener('pointermove', (e) => e.pointerId === stick.id && moveStick(e))
const endStick = () => {
  stick.id = null
  stick.x = stick.z = 0
  knob.style.transform = ''
}
stickEl.addEventListener('pointerup', endStick)
stickEl.addEventListener('pointercancel', endStick)
function moveStick(e) {
  const max = 44
  let dx = e.clientX - stick.cx
  let dy = e.clientY - stick.cy
  const d = Math.hypot(dx, dy)
  if (d > max) {
    dx = (dx / d) * max
    dy = (dy / d) * max
  }
  knob.style.transform = `translate(${dx}px, ${dy}px)`
  stick.x = dx / max
  stick.z = dy / max
}

// zoom: wheel / pinch
let zoom = coarse ? 1.05 : 1
addEventListener('wheel', (e) => {
  if (ui.isOpen()) return
  zoom = Math.min(1.6, Math.max(0.55, zoom * (1 + Math.sign(e.deltaY) * 0.08)))
}, { passive: true })
const touches = new Map()
let pinch0 = 0
renderer.domElement.addEventListener('pointerdown', (e) => touches.set(e.pointerId, e))
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return
  touches.set(e.pointerId, e)
  if (touches.size === 2) {
    const [a, b] = [...touches.values()]
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    if (pinch0) zoom = Math.min(1.6, Math.max(0.55, zoom * (pinch0 / d)))
    pinch0 = d
  }
})
const endTouch = (e) => {
  touches.delete(e.pointerId)
  pinch0 = 0
}
renderer.domElement.addEventListener('pointerup', endTouch)
renderer.domElement.addEventListener('pointercancel', endTouch)

// ---- movement & collisions ----
function angleDiff(a, b) {
  let d = a - b
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return d
}
function collide(p, r) {
  const list = world.colliders
  for (const c of list) {
    if (c.circle) {
      const [cx, cz, cr] = c.circle
      const dx = p.x - cx
      const dz = p.z - cz
      const d = Math.hypot(dx, dz)
      if (d < cr + r && d > 1e-5) {
        p.x = cx + (dx / d) * (cr + r)
        p.z = cz + (dz / d) * (cr + r)
      }
    } else {
      const [x0, x1, z0, z1] = c.box
      const nx = Math.max(x0, Math.min(p.x, x1))
      const nz = Math.max(z0, Math.min(p.z, z1))
      const dx = p.x - nx
      const dz = p.z - nz
      const d = Math.hypot(dx, dz)
      if (d > 1e-5 && d < r) {
        p.x = nx + (dx / d) * r
        p.z = nz + (dz / d) * r
      } else if (d <= 1e-5) {
        // inside the box: leave by the nearest side
        const opts = [[p.x - x0, -1, 0], [x1 - p.x, 1, 0], [p.z - z0, 0, -1], [z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]
        p.x += opts[1] * (opts[0] + r)
        p.z += opts[2] * (opts[0] + r)
      }
    }
  }
  for (const v of animalViews.values()) {
    const dx = p.x - v.obj.position.x
    const dz = p.z - v.obj.position.z
    const d = Math.hypot(dx, dz)
    const rr = ANIMAL_R[v.a.kind] + r * 0.6
    if (d < rr && d > 1e-5) {
      p.x = v.obj.position.x + (dx / d) * rr
      p.z = v.obj.position.z + (dz / d) * rr
    }
  }
  p.x = Math.min(L.BOUNDS.x1, Math.max(L.BOUNDS.x0, p.x))
  p.z = Math.min(L.BOUNDS.z1, Math.max(L.BOUNDS.z0, p.z))
}

let lastSpeed = 0
function updatePlayer(dt) {
  let ix = stick.x
  let iz = stick.z
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1
  if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1
  const len = Math.hypot(ix, iz)
  let speed = 0
  if (len > 0.12) {
    const k = Math.min(1, len)
    ix /= len
    iz /= len
    speed = SPEED * k
    const p = corgi.position
    p.x += ix * speed * dt
    p.z += iz * speed * dt
    collide(p, 0.38)
    heading += angleDiff(Math.atan2(ix, iz), heading) * Math.min(1, dt * 12)
  }
  lastSpeed = speed
  if (actAnim > 0) actAnim = Math.max(0, actAnim - dt * 4)
  if (corgiP) return corgiP.update(dt, speed, heading, actAnim)
  corgi.rotation.y = heading
  animateLegs(corgi, speed, dt)
  // action nod
  const u = corgi.userData
  u.head.rotation.x = Math.sin(actAnim * Math.PI) * 0.6
  u.body.rotation.x = Math.sin(actAnim * Math.PI) * 0.12
}

// ---- what the paw button would do right now ----
const fwd = new THREE.Vector3()
const front = new THREE.Vector3()
function findTarget() {
  const p = corgi.position
  fwd.set(Math.sin(heading), 0, Math.cos(heading))
  front.copy(p).addScaledVector(fwd, 0.9)
  for (const v of animalViews.values()) {
    if (v.product && Math.hypot(front.x - v.product.position.x, front.z - v.product.position.z) < 0.9) return { type: 'collect', v }
  }
  for (const v of animalViews.values()) {
    if (Math.hypot(front.x - v.obj.position.x, front.z - v.obj.position.z) < ANIMAL_R[v.a.kind] + 0.45) return { type: 'pet', v }
  }
  const i = L.plotAt(front.x, front.z)
  if (i >= 0 && S.isReady(state.plots[i])) return { type: 'harvest', i }
  if (Math.hypot(p.x - L.BIN.x, p.z - L.BIN.z) < 1.6) return { type: 'ship' }
  if (Math.hypot(p.x - L.SHOP_SPOT.x, p.z - L.SHOP_SPOT.z) < 1.6) return { type: 'shop' }
  if (Math.hypot(p.x - L.DOOR.x, p.z - L.DOOR.z) < 1.3) return { type: 'sleep' }
  if (Math.hypot(p.x - L.POND.x, p.z - L.POND.z) < L.POND.r + 1.1 && game.tool === 'can') return { type: 'refill' }
  if (i >= 0) {
    const tool = game.tool
    return { type: tool === 'hoe' ? 'till' : tool === 'can' ? 'water' : 'plant', i }
  }
  return null
}

function promptFor(tg) {
  if (!tg) return ''
  const A = t().act
  const key = coarse ? '🐾' : '<kbd>Space</kbd>'
  switch (tg.type) {
    case 'harvest':
      return `${key} ${A.harvest} ${nameOf(state.plots[tg.i].crop)}`
    case 'plant':
      return `${key} ${A.plant} ${nameOf(game.seed)} <small>(${state.seeds[game.seed] || 0})</small>`
    case 'pet':
      return `${key} ${A.pet} ${nameOf(tg.v.a.kind)} <span class="hearts">${'♥'.repeat(Math.ceil(tg.v.a.hearts / 2)) || '♡'}</span>`
    case 'collect':
      return `${key} ${A.collect} ${nameOf(S.ANIMALS[tg.v.a.kind].product)}`
    default:
      return `${key} ${A[tg.type]}`
  }
}

// Highlight on the tile the corgi faces.
const marker = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.68, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }))
marker.rotation.x = -Math.PI / 2
marker.renderOrder = 2
scene.add(marker)

let target = null
let actCooldown = 0
function act() {
  if (ui.isOpen() || sleeping || actCooldown > 0) return
  actCooldown = 0.22
  // Re-check now: a tool switch in the same frame changes what the paw does.
  const tg = (target = findTarget())
  if (!tg) return ui.toast(t().hint)
  const R = t().reasons
  const fail = (r) => {
    ui.toast(R[r.reason] || r.reason, 'bad')
    return false
  }
  const at = (i) => {
    const c = L.plotCenter(i)
    return new THREE.Vector3(c.x, 0.1, c.z)
  }
  let r
  switch (tg.type) {
    case 'till':
      r = S.till(state, tg.i)
      if (!r.ok) return fail(r)
      fx.dirt(at(tg.i))
      refreshPlot(tg.i)
      break
    case 'water':
      r = S.water(state, tg.i)
      if (!r.ok) return fail(r)
      fx.water(at(tg.i))
      refreshPlot(tg.i)
      break
    case 'plant':
      r = S.plant(state, tg.i, game.seed)
      if (!r.ok) return fail(r)
      fx.leaf(at(tg.i))
      refreshPlot(tg.i, true)
      break
    case 'harvest': {
      r = S.harvest(state, tg.i)
      if (!r.ok) return fail(r)
      const p = at(tg.i)
      fx.sparkle(p)
      fx.text(p, t().got(nameOf(r.crop)), '#ffe066')
      refreshPlot(tg.i, true)
      break
    }
    case 'pet':
      r = S.pet(state, tg.v.a.id)
      if (!r.ok) return fail(r)
      fx.heart(tg.v.obj.position)
      tg.v.wait = 1.5
      break
    case 'collect':
      r = S.collect(state, tg.v.a.id)
      if (!r.ok) return fail(r)
      fx.sparkle(tg.v.product.position, 0xffffff)
      fx.text(tg.v.product.position, `+${r.n} ${nameOf(r.item)}`, '#fff')
      syncProducts()
      break
    case 'ship':
      r = S.shipAll(state)
      if (!r.ok) return fail(r)
      fx.sparkle(new THREE.Vector3(L.BIN.x, 0.9, L.BIN.z), 0xffd166)
      ui.toast(t().shipped(r.count, r.value), 'good')
      break
    case 'refill':
      r = S.refill(state)
      if (!r.ok) return fail(r)
      fx.water(corgi.position.clone().addScaledVector(fwd, 1))
      break
    case 'shop':
      ui.openShop()
      return
    case 'sleep':
      ui.confirm(t().sleepQ, t().sleepYes, t().notYet).then((yes) => yes && goToSleep(false))
      return
  }
  actAnim = 1
  dirty = true
  ui.hud()
}

// ---- days ----
let sleeping = false
let lateWarned = false
function goToSleep(passedOut) {
  if (sleeping) return
  sleeping = true
  const fade = document.getElementById('fade')
  fade.classList.add('on')
  setTimeout(() => {
    const sum = S.sleep(state, { passedOut })
    save()
    state.plots.forEach((_, i) => refreshPlot(i))
    syncProducts()
    corgi.position.set(L.SPAWN.x, 0, L.SPAWN.z)
    heading = 0
    lateWarned = false
    keys.clear()
    ui.hud()
    setTimeout(() => {
      fade.classList.remove('on')
      sleeping = false
      ui.morning(sum)
    }, 600)
  }, 900)
}

async function openSettings() {
  const r = await ui.settings()
  if (!r) return
  if (r === 'lang') ui.toggleLang()
  else if (r.startsWith('q:')) {
    localStorage.setItem(QUALITY_KEY, r.slice(2))
    location.reload()
  } else if (r === 'new') {
    const yes = await ui.confirm(t().confirmNew, t().newGame, t().notYet)
    if (yes) {
      localStorage.removeItem(SAVE_KEY)
      location.reload()
    }
  }
}

// ---- main loop ----
const clock = new THREE.Clock()
const camTarget = new THREE.Vector3()
const camOffset = new THREE.Vector3(0, 11.5, 11)
camTarget.copy(corgi.position)
camera.position.copy(camTarget).addScaledVector(camOffset, zoom)
// A portrait phone sees a narrow slice of the farm: back the camera off so
// about as much of the field fits across as on a landscape screen.
const aspectPull = () => Math.pow(Math.max(1, 1.25 / camera.aspect), 0.55)
let elapsed = 0
let hudTimer = 0
let started = false

function frame() {
  const dt = Math.min(0.05, clock.getDelta())
  elapsed += dt
  const paused = !started || ui.isOpen() || sleeping

  if (!paused) {
    updatePlayer(dt)
    if (S.advanceTime(state, dt / SEC_PER_GAME_MIN)) {
      goToSleep(true)
    } else if (state.time >= 24 * 60 && !lateWarned) {
      lateWarned = true
      ui.toast(t().late, 'bad')
    }
    dirty = true
  } else if (corgiP) corgiP.update(dt, 0, heading, 0)
  else animateLegs(corgi, 0, dt)
  if (actCooldown > 0) actCooldown -= dt
  updateAnimals(dt, elapsed)

  // crops: pop-in and a gentle bounce when ready
  for (const v of plotViews) {
    if (!v.plant) continue
    if (v.pop < 1) {
      v.pop = Math.min(1, v.pop + dt * 3)
      const s = 1 + Math.sin(v.pop * Math.PI) * 0.25
      v.plant.scale.setScalar(Math.max(0.3, v.pop) * s)
    } else if (v.plant.userData.ready) {
      v.plant.scale.y = 1 + Math.sin(elapsed * 3 + v.plant.position.x) * 0.04
    }
  }

  // target highlight + prompt
  target = paused ? null : findTarget()
  const tileTarget = target && target.i !== undefined
  marker.visible = !!tileTarget
  if (tileTarget) {
    const c = L.plotCenter(target.i)
    marker.position.set(c.x, 0.1, c.z)
    marker.material.color.setHex(target.type === 'harvest' ? 0xffe066 : 0xffffff)
    marker.material.opacity = 0.55 + Math.sin(elapsed * 5) * 0.2
  }
  hudTimer -= dt
  if (hudTimer <= 0) {
    hudTimer = 0.2
    ui.prompt(paused ? '' : promptFor(target), target?.type === 'harvest' || target?.type === 'collect' ? 'gold' : '')
    if (!paused) ui.hud()
  }

  // camera
  camTarget.lerp(corgi.position, Math.min(1, dt * 5))
  const want = camTarget.clone().addScaledVector(camOffset, zoom * aspectPull())
  camera.position.lerp(want, Math.min(1, dt * 6))
  camera.lookAt(camTarget.x, camTarget.y + 0.6, camTarget.z - 0.5)

  world.update(elapsed, state.time / 60, state.weather, camTarget, camera)
  fx.update(dt)
  if (composer) composer.render()
  else renderer.render(scene, camera)
  requestAnimationFrame(frame)
}

// Dev-only test handle (stripped from production builds): lets a browser
// check jump the clock, the weather or the corgi without playing for minutes.
if (import.meta.env.DEV) {
  window.__farm = {
    get state() {
      return state
    },
    corgi,
    scene,
    camera,
    refresh: () => {
      state.plots.forEach((_, i) => refreshPlot(i))
      syncProducts()
      ui.hud()
    },
    spawnAnimal,
    act,
    sleep: goToSleep,
  }
}

// ---- start ----
document.getElementById('loading').remove()
document.getElementById('hud').hidden = false
ui.hud()
requestAnimationFrame(frame)

async function intro() {
  for (;;) {
    const r = await ui.intro(hasSave)
    if (r === 'lang') {
      ui.toggleLang()
      continue
    }
    if (r === 'new') {
      const yes = await ui.confirm(t().confirmNew, t().newGame, t().notYet)
      if (!yes) continue
      localStorage.removeItem(SAVE_KEY)
      location.reload()
      return
    }
    break
  }
  started = true
  if (!hasSave) {
    save()
    ui.toast(t().hint)
  }
}
intro()
