// Every model is built from primitives at runtime: no downloaded meshes, so
// the whole game is a few hundred KB and the look stays consistent (soft
// low-poly, flat-shaded where it helps the silhouette). Geometries and
// materials are cached and shared; never dispose them per object.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const matCache = new Map()
export function mat(color, { flat = false, rough = 0.85, metal = 0, emissive = 0, ei = 1, transparent = false, opacity = 1 } = {}) {
  const key = [color, flat, rough, metal, emissive, ei, transparent, opacity].join('|')
  let m = matCache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, flatShading: flat, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei, transparent, opacity })
    matCache.set(key, m)
  }
  return m
}

const geoCache = new Map()
function geo(key, make) {
  let g = geoCache.get(key)
  if (!g) geoCache.set(key, (g = make()))
  return g
}
export const G = {
  sphere: (d = 12) => geo('sph' + d, () => new THREE.SphereGeometry(0.5, d, Math.max(4, d * 0.75) | 0)),
  ico: (d = 1) => geo('ico' + d, () => new THREE.IcosahedronGeometry(0.5, d)),
  box: () => geo('box', () => new THREE.BoxGeometry(1, 1, 1)),
  rbox: (r = 0.15) => geo('rbox' + r, () => new RoundedBoxGeometry(1, 1, 1, 3, r)),
  cyl: (s = 10) => geo('cyl' + s, () => new THREE.CylinderGeometry(0.5, 0.5, 1, s)),
  cone: (s = 10) => geo('cone' + s, () => new THREE.ConeGeometry(0.5, 1, s)),
  capsule: () => geo('cap', () => new THREE.CapsuleGeometry(0.5, 1, 4, 10)),
  leaf: () =>
    geo('leaf', () => {
      // a pointed, slightly cupped leaf lying along +z
      const g = new THREE.SphereGeometry(0.5, 8, 5)
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i)
        const taper = 1 - Math.max(0, z) * 1.1
        p.setX(i, p.getX(i) * Math.max(0.05, taper))
        p.setY(i, p.getY(i) + (p.getX(i) * p.getX(i)) * 0.6)
      }
      g.translate(0, 0, 0.5)
      g.computeVertexNormals()
      return g
    }),
  pumpkin: () =>
    geo('pumpkin', () => {
      const g = new THREE.SphereGeometry(0.5, 24, 14)
      const p = g.attributes.position
      const v = new THREE.Vector3()
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        const a = Math.atan2(v.z, v.x)
        const rib = 1 + 0.07 * Math.cos(a * 10)
        p.setXYZ(i, v.x * rib, v.y * 0.72, v.z * rib)
      }
      g.computeVertexNormals()
      return g
    }),
}

// Mesh helper: m(geometry, material, [px,py,pz], [sx,sy,sz], [rx,ry,rz]).
export function m(g, material, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0], shadow = true) {
  const mesh = new THREE.Mesh(g, material)
  mesh.position.set(...pos)
  if (typeof scale === 'number') mesh.scale.setScalar(scale)
  else mesh.scale.set(...scale)
  mesh.rotation.set(...rot)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  return mesh
}

const C = {
  leaf: 0x4f9a3a,
  leafDark: 0x3b7d2e,
  leafLight: 0x7cc04f,
  stem: 0x5a8f35,
  soil: 0x6b4a2f,
  wood: 0x9a6b42,
  woodDark: 0x6e4a2c,
}

function leaves(group, n, len, width, tilt, color, y = 0.02, twist = 0) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + twist
    const l = m(G.leaf(), mat(color, { flat: true, rough: 0.7 }), [0, y, 0], [width, width * 0.5, len], [0, 0, 0])
    l.rotation.order = 'YXZ'
    l.rotation.y = a
    l.rotation.x = -tilt
    group.add(l)
  }
}

// ---- crops ---------------------------------------------------------------

function seedsMound(g) {
  g.add(m(G.sphere(8), mat(0x5a3d26, { rough: 1 }), [0, 0, 0], [0.42, 0.1, 0.42], [0, 0, 0], false))
  for (let i = 0; i < 3; i++) g.add(m(G.sphere(6), mat(0xe8d6a8), [Math.cos(i * 2.1) * 0.08, 0.04, Math.sin(i * 2.1) * 0.08], 0.04, [0, 0, 0], false))
}

function sprout(g, color = C.leafLight, size = 1) {
  g.add(m(G.cyl(5), mat(C.stem), [0, 0.06 * size, 0], [0.02, 0.12 * size, 0.02], [0, 0, 0], false))
  leaves(g, 2, 0.14 * size, 0.09 * size, 0.5, color, 0.12 * size)
}

const CROP_BUILD = {
  turnip(g, s) {
    if (s === 2) return leaves(g, 5, 0.3, 0.16, 1.0, C.leaf)
    g.add(m(G.sphere(14), mat(0xf6f1e7, { rough: 0.5 }), [0, 0.07, 0], [0.3, 0.26, 0.3]))
    g.add(m(G.sphere(14), mat(0xa64ca6, { rough: 0.5 }), [0, 0.005, 0], [0.31, 0.2, 0.31]))
    leaves(g, 6, 0.38, 0.17, 1.15, C.leaf, 0.16)
  },
  carrot(g, s) {
    if (s === 2) return leaves(g, 7, 0.32, 0.07, 0.75, C.leafLight)
    // the orange shoulder pokes well out of the soil so you can see it's ready
    g.add(m(G.cone(10), mat(0xef7f1a, { rough: 0.55 }), [0, 0.1, 0], [0.24, 0.3, 0.24], [Math.PI, 0, 0]))
    g.add(m(G.sphere(10), mat(0xef7f1a, { rough: 0.55 }), [0, 0.24, 0], [0.24, 0.06, 0.24]))
    leaves(g, 9, 0.45, 0.07, 0.9, C.leafLight, 0.25)
  },
  potato(g, s) {
    const bush = (y, sc) => g.add(m(G.ico(1), mat(C.leafDark, { flat: true }), [0, y, 0], sc))
    bush(0.16, [0.42, 0.32, 0.42])
    if (s === 2) return
    bush(0.3, [0.32, 0.26, 0.32])
    for (let i = 0; i < 3; i++) g.add(m(G.ico(1), mat(0xc59a62, { flat: true }), [Math.cos(i * 2.3) * 0.28, 0.04, Math.sin(i * 2.3) * 0.28], [0.15, 0.1, 0.12]))
    g.add(m(G.sphere(8), mat(0xf0f0ff), [0.1, 0.42, 0.05], 0.06)) // flower
  },
  strawberry(g, s) {
    leaves(g, 7, 0.3, 0.2, 0.35, C.leaf, 0.06)
    if (s === 2) return
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26
      const r = 0.24
      g.add(m(G.cone(8), mat(0xe2283b, { rough: 0.4 }), [Math.cos(a) * r, 0.11, Math.sin(a) * r], [0.15, 0.18, 0.15], [Math.PI, 0, 0]))
      g.add(m(G.cone(5), mat(C.leafLight), [Math.cos(a) * r, 0.21, Math.sin(a) * r], [0.1, 0.04, 0.1]))
    }
  },
  tomato(g, s) {
    const h = s === 2 ? 0.6 : 0.85
    g.add(m(G.cyl(5), mat(0xb08a5a), [0.08, h / 2 + 0.05, 0], [0.025, h + 0.1, 0.025]))
    for (let i = 0; i < 3; i++) g.add(m(G.ico(1), mat(i % 2 ? C.leaf : C.leafDark, { flat: true }), [0, 0.2 + i * h * 0.3, 0], [0.38 - i * 0.05, 0.3, 0.38 - i * 0.05]))
    if (s === 2) return
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05
      g.add(m(G.sphere(10), mat(0xe8402f, { rough: 0.35 }), [Math.cos(a) * 0.21, 0.22 + (i % 3) * 0.18, Math.sin(a) * 0.21], 0.15))
    }
  },
  eggplant(g, s) {
    g.add(m(G.ico(1), mat(C.leafDark, { flat: true }), [0, 0.22, 0], [0.45, 0.35, 0.45]))
    leaves(g, 5, 0.3, 0.18, 0.8, C.leaf, 0.3)
    if (s === 2) return
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.4
      g.add(m(G.capsule(), mat(0x6a2f86, { rough: 0.25 }), [Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [0.13, 0.14, 0.13], [0.3, 0, 0.2]))
      g.add(m(G.cone(6), mat(C.stem), [Math.cos(a) * 0.3, 0.38, Math.sin(a) * 0.3], [0.11, 0.08, 0.11]))
    }
  },
  corn(g, s) {
    const h = s === 2 ? 0.8 : 1.35
    g.add(m(G.cyl(6), mat(C.stem), [0, h / 2, 0], [0.06, h, 0.06]))
    for (let i = 0; i < 4; i++) {
      const l = m(G.leaf(), mat(i % 2 ? C.leaf : C.leafLight, { flat: true }), [0, 0.2 + i * h * 0.2, 0], [0.09, 0.05, 0.55])
      l.rotation.order = 'YXZ'
      l.rotation.y = i * 2.4
      l.rotation.x = -0.5
      g.add(l)
    }
    if (s === 2) return
    g.add(m(G.cone(5), mat(0xd9b85a), [0, h + 0.1, 0], [0.08, 0.22, 0.08]))
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI + 0.5
      g.add(m(G.capsule(), mat(0xf2c94c, { rough: 0.5 }), [Math.cos(a) * 0.09, h * 0.55, Math.sin(a) * 0.09], [0.08, 0.13, 0.08], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]))
      g.add(m(G.capsule(), mat(0x8fbf5a), [Math.cos(a) * 0.1, h * 0.5, Math.sin(a) * 0.1], [0.085, 0.1, 0.085], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]))
    }
  },
  pumpkin(g, s) {
    leaves(g, 5, 0.42, 0.34, 0.2, C.leaf, 0.04, 0.3)
    if (s === 2) return g.add(m(G.pumpkin(), mat(0x8fbf4a, { rough: 0.6 }), [0.05, 0.1, 0.05], 0.25))
    g.add(m(G.pumpkin(), mat(0xf08a24, { rough: 0.55 }), [0, 0.2, 0], 0.62))
    g.add(m(G.cyl(6), mat(0x6b5a2a), [0, 0.45, 0], [0.05, 0.12, 0.05], [0.2, 0, 0.1]))
  },
}

export function makeCrop(crop, stage, seed = 0) {
  const g = new THREE.Group()
  if (stage === 0) seedsMound(g)
  else if (stage === 1) sprout(g)
  else {
    CROP_BUILD[crop](g, stage)
    g.scale.setScalar(stage === 3 ? 1.25 : 1.1)
  }
  g.rotation.y = seed * 2.39
  return g
}

// The thing you hold up / see in the bag: a single picked crop.
export function makeProduce(crop) {
  const g = new THREE.Group()
  const top = (y) => leaves(g, 4, 0.2, 0.08, 1.2, C.leafLight, y)
  switch (crop) {
    case 'turnip':
      g.add(m(G.sphere(14), mat(0xf6f1e7, { rough: 0.5 }), [0, 0.15, 0], [0.32, 0.3, 0.32]))
      g.add(m(G.sphere(14), mat(0xa64ca6, { rough: 0.5 }), [0, 0.2, 0], [0.3, 0.2, 0.3]))
      top(0.3)
      break
    case 'carrot':
      g.add(m(G.cone(10), mat(0xef7f1a, { rough: 0.55 }), [0, 0.25, 0], [0.16, 0.5, 0.16], [Math.PI, 0, 0]))
      top(0.5)
      break
    case 'potato':
      g.add(m(G.ico(1), mat(0xc59a62, { flat: true }), [0, 0.15, 0], [0.42, 0.3, 0.34]))
      break
    case 'strawberry':
      g.add(m(G.cone(10), mat(0xe2283b, { rough: 0.4 }), [0, 0.2, 0], [0.3, 0.36, 0.3], [Math.PI, 0, 0]))
      leaves(g, 5, 0.12, 0.08, 0.15, C.leafLight, 0.38)
      break
    case 'tomato':
      g.add(m(G.sphere(14), mat(0xe8402f, { rough: 0.35 }), [0, 0.18, 0], [0.4, 0.34, 0.4]))
      leaves(g, 5, 0.1, 0.06, 0.15, C.leaf, 0.35)
      break
    case 'eggplant':
      g.add(m(G.capsule(), mat(0x5b2a6e, { rough: 0.3 }), [0, 0.18, 0], [0.18, 0.2, 0.18], [0, 0, 0.5]))
      g.add(m(G.cone(6), mat(C.stem), [-0.17, 0.33, 0], [0.12, 0.1, 0.12], [0, 0, 0.5]))
      break
    case 'corn':
      g.add(m(G.capsule(), mat(0xf2c94c, { rough: 0.5 }), [0, 0.2, 0], [0.16, 0.22, 0.16], [0, 0, 0.4]))
      g.add(m(G.leaf(), mat(0x8fbf5a, { flat: true }), [0.05, 0.05, 0], [0.2, 0.1, 0.45], [-1.1, 0.4, 0]))
      break
    case 'pumpkin':
      g.add(m(G.pumpkin(), mat(0xf08a24, { rough: 0.55 }), [0, 0.22, 0], 0.62))
      g.add(m(G.cyl(6), mat(0x6b5a2a), [0, 0.47, 0], [0.05, 0.12, 0.05]))
      break
  }
  return g
}

export function makeItem(item) {
  const g = new THREE.Group()
  switch (item) {
    case 'egg':
    case 'duckEgg':
      g.add(m(G.sphere(14), mat(item === 'egg' ? 0xf3ead8 : 0xcfe6e2, { rough: 0.4 }), [0, 0.16, 0], [0.22, 0.3, 0.22]))
      break
    case 'milk':
    case 'goatMilk':
      g.add(m(G.cyl(14), mat(0xf7f7f2, { rough: 0.25 }), [0, 0.17, 0], [0.22, 0.34, 0.22]))
      g.add(m(G.cyl(14), mat(0xf7f7f2, { rough: 0.25 }), [0, 0.38, 0], [0.12, 0.1, 0.12]))
      g.add(m(G.cyl(14), mat(item === 'milk' ? 0x3d7bd9 : 0xd98b3d), [0, 0.45, 0], [0.13, 0.05, 0.13]))
      g.add(m(G.cyl(14), mat(item === 'milk' ? 0x3d7bd9 : 0xd98b3d), [0, 0.17, 0], [0.225, 0.1, 0.225]))
      break
    case 'wool':
      for (let i = 0; i < 5; i++) g.add(m(G.ico(1), mat(0xf4efe6, { flat: true }), [Math.cos(i * 1.3) * 0.08, 0.15 + (i % 2) * 0.07, Math.sin(i * 1.3) * 0.08], 0.22))
      break
    case 'fodder':
      g.add(m(G.rbox(0.08), mat(0xe2c25a, { rough: 1 }), [0, 0.15, 0], [0.45, 0.3, 0.32]))
      g.add(m(G.box(), mat(0xa0743a), [0, 0.15, 0.08], [0.46, 0.31, 0.02]))
      g.add(m(G.box(), mat(0xa0743a), [0, 0.15, -0.08], [0.46, 0.31, 0.02]))
      break
    case 'hoe':
      g.add(m(G.cyl(6), mat(C.wood), [0, 0.3, 0], [0.04, 0.7, 0.04], [0, 0, 0.5]))
      g.add(m(G.box(), mat(0x9aa3ad, { metal: 0.6, rough: 0.35 }), [0.18, 0.6, 0], [0.12, 0.06, 0.18], [0, 0, 0.5]))
      break
    case 'can':
      g.add(m(G.cyl(14), mat(0x4aa3d9, { metal: 0.3, rough: 0.4 }), [0, 0.15, 0], [0.3, 0.3, 0.3]))
      g.add(m(G.cyl(6), mat(0x4aa3d9, { metal: 0.3, rough: 0.4 }), [0.2, 0.22, 0], [0.04, 0.3, 0.04], [0, 0, -0.9]))
      g.add(m(new THREE.TorusGeometry(0.1, 0.02, 6, 12, Math.PI), mat(0x2d6f9e), [-0.02, 0.3, 0], 1))
      break
    case 'seeds':
      g.add(m(G.rbox(0.1), mat(0xd8b98a, { rough: 1 }), [0, 0.18, 0], [0.32, 0.36, 0.12]))
      g.add(m(G.box(), mat(0x7cc04f), [0, 0.2, 0.065], [0.18, 0.14, 0.01]))
      break
    default:
      return makeProduce(item)
  }
  return g
}

// ---- the corgi ------------------------------------------------------------

export function makeCorgi() {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const orange = mat(0xe39a4e, { rough: 0.75 })
  const white = mat(0xfff6ea, { rough: 0.8 })
  const dark = mat(0x1d1712, { rough: 0.3 })

  body.add(m(G.rbox(0.2), orange, [0, 0.42, 0], [0.5, 0.42, 0.95]))
  body.add(m(G.sphere(14), white, [0, 0.38, 0.32], [0.42, 0.38, 0.4])) // chest
  body.add(m(G.sphere(14), white, [0, 0.4, -0.45], [0.38, 0.34, 0.2])) // fluffy rump
  body.add(m(G.ico(1), orange, [0, 0.55, -0.5], [0.12, 0.12, 0.12])) // stubby tail

  const head = new THREE.Group()
  head.position.set(0, 0.78, 0.48)
  body.add(head)
  head.add(m(G.sphere(16), orange, [0, 0, 0], [0.44, 0.38, 0.4]))
  head.add(m(G.sphere(14), white, [0, -0.08, 0.16], [0.26, 0.2, 0.28]))
  head.add(m(G.sphere(10), white, [0, 0.05, 0.17], [0.08, 0.22, 0.08])) // blaze
  head.add(m(G.sphere(10), dark, [0, -0.04, 0.3], [0.08, 0.06, 0.06])) // nose
  for (const sx of [-1, 1]) {
    head.add(m(G.sphere(10), dark, [sx * 0.11, 0.05, 0.17], [0.06, 0.07, 0.05]))
    head.add(m(G.sphere(6), white, [sx * 0.1, 0.07, 0.19], 0.018, [0, 0, 0], false))
    const ear = m(G.cone(4), orange, [sx * 0.14, 0.26, -0.03], [0.15, 0.24, 0.08], [0, 0, -sx * 0.25])
    head.add(ear)
    head.add(m(G.cone(4), mat(0xf2b6a0), [sx * 0.14, 0.24, -0.005], [0.08, 0.16, 0.02], [0, 0, -sx * 0.25], false))
    head.add(m(G.sphere(8), mat(0xf2a3a0, { transparent: true, opacity: 0.55 }), [sx * 0.15, -0.06, 0.13], [0.07, 0.04, 0.03], [0, 0, 0], false)) // cheeks
  }
  // straw hat
  const hat = new THREE.Group()
  hat.position.set(0, 0.2, -0.02)
  hat.rotation.x = -0.12
  head.add(hat)
  const straw = mat(0xe8c872, { rough: 0.9 })
  hat.add(m(G.cyl(20), straw, [0, 0, 0], [0.6, 0.02, 0.6]))
  hat.add(m(G.cyl(16), straw, [0, 0.08, 0], [0.3, 0.15, 0.3]))
  hat.add(m(G.cyl(16), mat(0xc8372d), [0, 0.03, 0], [0.31, 0.04, 0.31]))

  const legs = []
  for (const [x, z] of [[-0.15, 0.3], [0.15, 0.3], [-0.15, -0.3], [0.15, -0.3]]) {
    const leg = new THREE.Group()
    leg.position.set(x, 0.28, z)
    leg.add(m(G.cyl(8), orange, [0, -0.1, 0], [0.12, 0.22, 0.12]))
    leg.add(m(G.sphere(8), white, [0, -0.22, 0.02], [0.13, 0.09, 0.15]))
    body.add(leg)
    legs.push(leg)
  }

  const holder = new THREE.Group() // tool held in the mouth
  holder.position.set(0.0, -0.12, 0.36)
  head.add(holder)

  root.userData = { body, head, legs, holder, phase: 0 }
  return root
}

// ---- animals -------------------------------------------------------------

function legSet(group, positions, h, w, material) {
  const legs = []
  for (const [x, z] of positions) {
    const leg = new THREE.Group()
    leg.position.set(x, h, z)
    leg.add(m(G.cyl(6), material, [0, -h / 2, 0], [w, h, w]))
    group.add(leg)
    legs.push(leg)
  }
  return legs
}

const ANIMAL_BUILD = {
  chicken(b) {
    const w = mat(0xfbf7ef, { rough: 0.8 })
    b.add(m(G.sphere(14), w, [0, 0.3, 0], [0.34, 0.3, 0.42]))
    b.add(m(G.cone(6), w, [0, 0.42, -0.2], [0.16, 0.22, 0.1], [-0.8, 0, 0]))
    const head = new THREE.Group()
    head.position.set(0, 0.52, 0.17)
    b.add(head)
    head.add(m(G.sphere(12), w, [0, 0, 0], 0.2))
    head.add(m(G.cone(5), mat(0xf2b134), [0, -0.01, 0.12], [0.06, 0.09, 0.06], [Math.PI / 2, 0, 0]))
    head.add(m(G.sphere(8), mat(0xd8312c), [0, 0.11, 0.02], [0.05, 0.08, 0.12]))
    head.add(m(G.sphere(8), mat(0xd8312c), [0, -0.07, 0.09], [0.04, 0.06, 0.04]))
    for (const sx of [-1, 1]) head.add(m(G.sphere(6), mat(0x111111), [sx * 0.075, 0.03, 0.06], 0.03, [0, 0, 0], false))
    return { head, legs: legSet(b, [[-0.08, 0], [0.08, 0]], 0.16, 0.035, mat(0xf2b134)) }
  },
  duck(b) {
    const w = mat(0xfdfdf8, { rough: 0.7 })
    b.add(m(G.sphere(14), w, [0, 0.24, 0], [0.34, 0.26, 0.5]))
    b.add(m(G.cone(6), w, [0, 0.32, -0.26], [0.14, 0.18, 0.1], [-1.1, 0, 0]))
    const head = new THREE.Group()
    head.position.set(0, 0.48, 0.2)
    b.add(head)
    head.add(m(G.sphere(12), w, [0, 0, 0], 0.2))
    head.add(m(G.capsule(), mat(0xf29a2e), [0, -0.03, 0.13], [0.07, 0.06, 0.1], [Math.PI / 2, 0, 0]))
    for (const sx of [-1, 1]) head.add(m(G.sphere(6), mat(0x111111), [sx * 0.08, 0.03, 0.05], 0.03, [0, 0, 0], false))
    return { head, legs: legSet(b, [[-0.08, 0], [0.08, 0]], 0.12, 0.04, mat(0xf29a2e)) }
  },
  sheep(b) {
    const wool = mat(0xf6f1e6, { flat: true, rough: 1 })
    const face = mat(0x2f2a28, { rough: 0.7 })
    const puffs = [[0, 0.62, 0, 0.62], [0.17, 0.68, 0.18, 0.4], [-0.17, 0.68, 0.18, 0.4], [0.17, 0.66, -0.2, 0.42], [-0.17, 0.66, -0.2, 0.42], [0, 0.82, 0, 0.42], [0, 0.6, -0.33, 0.38]]
    for (const [x, y, z, s] of puffs) b.add(m(G.ico(1), wool, [x, y, z], s))
    const head = new THREE.Group()
    head.position.set(0, 0.78, 0.42)
    b.add(head)
    head.add(m(G.sphere(12), face, [0, 0, 0], [0.24, 0.26, 0.3]))
    head.add(m(G.ico(1), wool, [0, 0.13, -0.04], 0.22))
    for (const sx of [-1, 1]) {
      head.add(m(G.sphere(8), face, [sx * 0.16, 0.03, -0.04], [0.16, 0.06, 0.08], [0, 0, sx * 0.3]))
      head.add(m(G.sphere(6), mat(0xffffff), [sx * 0.07, 0.04, 0.12], 0.04, [0, 0, 0], false))
    }
    return { head, legs: legSet(b, [[-0.14, 0.22], [0.14, 0.22], [-0.14, -0.22], [0.14, -0.22]], 0.4, 0.08, face) }
  },
  goat(b) {
    const fur = mat(0xd9c3a0, { rough: 0.85 })
    b.add(m(G.rbox(0.25), fur, [0, 0.66, 0], [0.42, 0.42, 0.85]))
    b.add(m(G.cone(5), fur, [0, 0.86, -0.44], [0.08, 0.16, 0.08], [-0.6, 0, 0]))
    const head = new THREE.Group()
    head.position.set(0, 0.98, 0.46)
    b.add(head)
    head.add(m(G.rbox(0.2), fur, [0, 0, 0.06], [0.24, 0.26, 0.34], [0.35, 0, 0]))
    head.add(m(G.cone(5), mat(0xf4ecdf), [0, -0.2, 0.12], [0.07, 0.16, 0.07], [Math.PI, 0, 0]))
    const horn = mat(0x8e8170, { rough: 0.6 })
    for (const sx of [-1, 1]) {
      head.add(m(new THREE.TorusGeometry(0.1, 0.025, 6, 10, Math.PI * 0.8), horn, [sx * 0.07, 0.14, -0.06], 1, [0, Math.PI / 2, 0.4]))
      head.add(m(G.sphere(8), fur, [sx * 0.16, 0.03, -0.02], [0.16, 0.05, 0.08], [0, 0, sx * 0.5]))
      head.add(m(G.sphere(6), mat(0x111111), [sx * 0.1, 0.04, 0.14], 0.04, [0, 0, 0], false))
    }
    return { head, legs: legSet(b, [[-0.13, 0.28], [0.13, 0.28], [-0.13, -0.28], [0.13, -0.28]], 0.46, 0.08, fur) }
  },
  cow(b) {
    const w = mat(0xfaf6ef, { rough: 0.8 })
    const blk = mat(0x2a2522, { rough: 0.8 })
    b.add(m(G.rbox(0.3), w, [0, 0.9, 0], [0.75, 0.68, 1.35]))
    // spots: on the flanks (flattened in x) and one on the back (flattened in y)
    for (const [x, y, z, s] of [[0.37, 0.95, 0.2, 0.32], [-0.37, 0.86, -0.25, 0.38], [-0.37, 1.0, 0.35, 0.22], [0.37, 0.8, -0.4, 0.25]])
      b.add(m(G.sphere(10), blk, [x, y, z], [0.05, s, s], [0, 0, 0], false))
    b.add(m(G.sphere(10), blk, [0.1, 1.24, -0.3], [0.3, 0.04, 0.34], [0, 0, 0], false))
    b.add(m(G.sphere(10), mat(0xf2aab0), [0, 0.55, -0.35], [0.28, 0.14, 0.24]))
    b.add(m(G.cyl(6), w, [0, 0.9, -0.72], [0.04, 0.6, 0.04], [0.3, 0, 0]))
    b.add(m(G.sphere(6), blk, [0, 0.6, -0.8], [0.08, 0.14, 0.08]))
    const head = new THREE.Group()
    head.position.set(0, 1.15, 0.72)
    b.add(head)
    head.add(m(G.rbox(0.18), w, [0, 0, 0.05], [0.44, 0.42, 0.42]))
    head.add(m(G.rbox(0.12), mat(0xf2aab0, { rough: 0.5 }), [0, -0.12, 0.27], [0.4, 0.22, 0.14]))
    for (const sx of [-1, 1]) {
      head.add(m(G.sphere(6), mat(0x6b3b3b), [sx * 0.09, -0.12, 0.34], 0.05, [0, 0, 0], false))
      head.add(m(G.sphere(8), mat(0x111111), [sx * 0.15, 0.06, 0.2], 0.06, [0, 0, 0], false))
      head.add(m(G.cone(6), mat(0xeadfc8), [sx * 0.2, 0.25, 0], [0.06, 0.14, 0.06], [0, 0, -sx * 0.5]))
      head.add(m(G.sphere(8), w, [sx * 0.28, 0.12, -0.02], [0.22, 0.08, 0.12], [0, 0, sx * 0.3]))
    }
    head.add(m(G.sphere(8), blk, [0.1, 0.12, 0.12], [0.18, 0.18, 0.18], [0, 0, 0], false))
    return { head, legs: legSet(b, [[-0.24, 0.45], [0.24, 0.45], [-0.24, -0.45], [0.24, -0.45]], 0.58, 0.14, w) }
  },
}

export function makeAnimal(kind) {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const parts = ANIMAL_BUILD[kind](body)
  root.userData = { body, ...parts, phase: Math.random() * 10 }
  return root
}

// Shared walk cycle for anything with userData.legs.
export function animateLegs(obj, speed, dt) {
  const u = obj.userData
  u.phase += dt * (speed > 0.05 ? 10 : 0)
  const swing = Math.min(1, speed / 2) * 0.6
  u.legs.forEach((leg, i) => {
    const target = Math.sin(u.phase + (i % 2 === 0 ? 0 : Math.PI) + (i > 1 ? Math.PI : 0)) * swing
    leg.rotation.x += (target - leg.rotation.x) * Math.min(1, dt * 15)
  })
  u.body.position.y = speed > 0.05 ? Math.abs(Math.sin(u.phase)) * 0.04 : 0
}

// ---- heart / sparkle sprite textures -------------------------------------

export function heartTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')
  x.fillStyle = '#ff5d7a'
  x.beginPath()
  x.moveTo(32, 54)
  x.bezierCurveTo(4, 34, 8, 8, 32, 20)
  x.bezierCurveTo(56, 8, 60, 34, 32, 54)
  x.fill()
  x.fillStyle = 'rgba(255,255,255,.6)'
  x.beginPath()
  x.arc(22, 24, 5, 0, Math.PI * 2)
  x.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ---- icons: each model rendered once to a PNG for the HUD ----------------

export function renderIcons(keys, build, size = 96) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
  r.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 2.2))
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.4)
  sun.position.set(2, 4, 3)
  scene.add(sun)
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 50)
  const out = {}
  const box = new THREE.Box3()
  const center = new THREE.Vector3()
  const sizeV = new THREE.Vector3()
  for (const key of keys) {
    const obj = build(key)
    if (!obj) continue
    scene.add(obj)
    box.setFromObject(obj)
    box.getCenter(center)
    box.getSize(sizeV)
    const radius = Math.max(sizeV.x, sizeV.y, sizeV.z) * 0.62
    const dist = radius / Math.tan((cam.fov * Math.PI) / 360)
    cam.position.set(center.x + dist * 0.45, center.y + dist * 0.5, center.z + dist * 0.75)
    cam.lookAt(center)
    r.setClearColor(0x000000, 0)
    r.render(scene, cam)
    out[key] = canvas.toDataURL('image/png')
    scene.remove(obj)
  }
  r.dispose()
  r.forceContextLoss()
  return out
}
