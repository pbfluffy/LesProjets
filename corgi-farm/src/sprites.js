// Painted 2.5D art: every character, animal, crop, building and prop is a
// hand-painted picture (made with Codex, see CLAUDE.md) on a flat panel that
// stands in the 3D world. The pictures are painted from the game camera's angle
// (high three-quarter view looking north). A panel tilted to face the camera
// square-on would show them undistorted, but its top leans back into whatever
// stands behind it (Pumba's ears went through the porch). So panels stand
// upright and are stretched by 1/cos(pitch) instead: from the camera that looks
// the same, and the panel takes no depth. The camera never turns, only zooms.
//
// Every sprite canvas has its ground point at x 50% / y 94% (the brief's
// "ground line"); the panel is built so that point sits at the object's origin.
import * as THREE from 'three'
import META from './art/meta.json'

// Vite bundles every picture with a hashed name (so the PWA precache and the
// CDN can cache them forever) and gives us the URL map.
const URLS = Object.fromEntries(
  Object.entries(import.meta.glob('./art/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' })).map(([k, v]) => [
    k.slice(6).replace(/\.(webp|jpg)$/, ''),
    v,
  ]),
)
const GROUND_Y = 0.94

let TILT = Math.PI / 4
const loader = new THREE.TextureLoader()
const texCache = new Map()
const geoCache = new Map()
const matCache = new Map()
let anisotropy = 1

/** Set up before the first sprite: anisotropy and the camera's pitch (panel tilt). */
export function initArt(renderer, cameraPitch) {
  anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  TILT = cameraPitch
}

/** Resolves when every sprite picture has downloaded (the loading screen waits). */
export function artReady() {
  return Promise.all(Object.keys(META).map((n) => loadTex(n)))
}

/** Is there a painted picture with this name? (lets the game fall back while art is missing) */
export const hasArt = (name) => !!META[name] && !!URLS[name]
export const meta = (name) => META[name]

function loadTex(name) {
  if (texCache.has(name)) return texCache.get(name).ready
  const file = URLS[name]
  let done
  const ready = new Promise((res) => (done = res))
  const t = loader.load(
    file,
    () => done(t),
    undefined,
    () => {
      console.warn('art missing:', file)
      done(t)
    },
  )
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = anisotropy
  t.userData.ready = ready
  texCache.set(name, { tex: t, ready })
  return ready
}

/** A painted picture as a texture (sprites are clamped, ground textures repeat). */
export function tex(name, repeat) {
  if (!texCache.has(name)) loadTex(name)
  const t = texCache.get(name).tex
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.generateMipmaps = true
  }
  return t
}

// One panel geometry per canvas size: w x h metres, ground point at the origin,
// normals pointing straight UP so a panel is lit like the ground beside it
// (a camera-facing normal would go dark whenever the sun is behind the farm).
function panelGeo(w, h) {
  const key = w.toFixed(3) + 'x' + h.toFixed(3)
  if (geoCache.has(key)) return geoCache.get(key)
  const g = new THREE.PlaneGeometry(w, h)
  g.translate(0, h / 2 - h * (1 - GROUND_Y), 0)
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0)
  geoCache.set(key, g)
  return g
}

function spriteMat(name, opts) {
  const key = name + (opts.emissive ? ':glow' : '')
  if (matCache.has(key)) return matCache.get(key)
  const map = tex(name)
  const m = opts.emissive
    ? new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, fog: false })
    : new THREE.MeshLambertMaterial({ map, alphaTest: 0.45 })
  matCache.set(key, m)
  return m
}

/**
 * A painted sprite standing at its origin.
 * @param {string} name picture name (art/<name>.webp)
 * @param {number} mPerPx world metres per picture pixel (one value per family of pictures,
 *   so frames and stages of one subject keep the same scale)
 * @param {{shadow?: boolean, emissive?: boolean}} opts shadow: cast a real shadow (buildings, trees)
 */
export function sprite(name, mPerPx, opts = {}) {
  const root = new THREE.Group()
  const holder = new THREE.Group()
  holder.scale.y = 1 / Math.cos(TILT)
  root.add(holder)
  const mesh = new THREE.Mesh(undefined, undefined)
  mesh.castShadow = !!opts.shadow
  mesh.receiveShadow = false
  holder.add(mesh)
  root.userData.sprite = { mesh, holder, mPerPx, opts, name: null }
  setPicture(root, name)
  return root
}

/** Swap the picture of a sprite (animation frames, crop stages). */
export function setPicture(root, name) {
  const s = root.userData.sprite
  if (s.name === name) return
  const md = META[name]
  if (!md) {
    console.warn('art: no meta for', name)
    return
  }
  s.name = name
  s.mesh.geometry = panelGeo(md.w * s.mPerPx, md.h * s.mPerPx)
  s.mesh.material = spriteMat(name, s.opts)
}

/** Mirror a sprite left/right (pictures face right; walking left mirrors them). */
export function setFlip(root, flip) {
  root.userData.sprite.holder.scale.x = flip ? -1 : 1
}

/** World width (metres) of the opaque part of a picture at a given scale. */
export function figureWidth(name, mPerPx) {
  const md = META[name]
  return md ? (md.right - md.left) * mPerPx : 0
}

// Soft round contact shadow for characters, animals and crops (their panels do
// not cast real shadows: a tilted panel's shadow is a stretched copy of the
// picture and reads as a smear).
let blobTex = null
export function blobShadow(radius, opacity = 0.32) {
  if (!blobTex) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const x = c.getContext('2d')
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(30,24,10,1)')
    g.addColorStop(0.55, 'rgba(30,24,10,0.55)')
    g.addColorStop(1, 'rgba(30,24,10,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 64, 64)
    blobTex = new THREE.CanvasTexture(c)
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 1.3),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false }),
  )
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.012
  m.renderOrder = 1
  return m
}

/** URL of a painted picture (for HUD <img> icons), or null while it does not exist. */
export const artUrl = (name) => URLS[name] || null

/**
 * Many copies of one picture in a single draw call (trees, rocks, flowers,
 * tufts). The upright stretch is baked into the geometry because instances
 * carry only position, scale and mirror.
 * @param {{x:number,z:number,y?:number,s?:number}[]} spots
 */
export function spriteField(name, mPerPx, spots, opts = {}) {
  const md = META[name]
  if (!md || !spots.length) return null
  const stretch = 1 / Math.cos(TILT)
  const g = panelGeo(md.w * mPerPx, md.h * mPerPx).clone()
  g.scale(1, stretch, 1)
  const im = new THREE.InstancedMesh(g, spriteMat(name, opts), spots.length)
  im.castShadow = !!opts.shadow
  const d = new THREE.Object3D()
  spots.forEach((p, i) => {
    d.position.set(p.x, p.y || 0, p.z)
    const s = p.s || 1
    d.scale.set(s, s, s) // no mirroring: a negative scale flips the winding and instances get culled
    d.updateMatrix()
    im.setMatrixAt(i, d.matrix)
  })
  // panels stand up from their ground point: widen the culling sphere to match
  im.computeBoundingSphere()
  return im
}
