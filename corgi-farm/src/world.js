// The farm's scenery and lighting. buildWorld() returns the objects the game
// loop needs and an update() that drives the day/night cycle and weather.
import * as THREE from 'three'
import * as L from './layout.js'
import { hasArt, tex, sprite, spriteField, meta as artMeta } from './sprites.js'
import { mat, m, G, makeProduce } from './models.js'

// ---- noise ---------------------------------------------------------------
function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function vnoise(x, z) {
  const xi = Math.floor(x)
  const zi = Math.floor(z)
  const xf = x - xi
  const zf = z - zi
  const u = xf * xf * (3 - 2 * xf)
  const v = zf * zf * (3 - 2 * zf)
  const a = hash(xi, zi)
  const b = hash(xi + 1, zi)
  const c = hash(xi, zi + 1)
  const d = hash(xi + 1, zi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x, z) {
  return vnoise(x, z) * 0.5 + vnoise(x * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3) * 0.2
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
let seed = 7
const rnd = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

export function groundHeight(x, z) {
  const r = Math.hypot(x * 0.9, z)
  let h = smooth(26, 70, r) * (5 + fbm(x * 0.04 + 3, z * 0.04) * 16)
  const pd = Math.hypot(x - L.POND.x, z - L.POND.z) / L.POND.r
  if (pd < 1.15) h -= 0.55 * (1 - smooth(0.6, 1.15, pd))
  return h
}

// ---- day palette (hour → colors) -----------------------------------------
const KEYS = [
  [3, 0x060a1c, 0x141c3c, 0x5868a8, 0.25, 0.32, 1],
  [4.8, 0x1c2a52, 0x52507a, 0x8070a0, 0.35, 0.4, 0.85],
  [5.8, 0x5577b0, 0xf6b27e, 0xffbe88, 2.0, 0.8, 0.1],
  [7.2, 0x5d9be0, 0xcfe6fb, 0xfff0d8, 2.8, 1.0, 0],
  [12, 0x3f8be0, 0xc4e2fb, 0xfffaf0, 3.1, 1.05, 0],
  [16, 0x4f8fd8, 0xd6e6f2, 0xfff0d0, 2.8, 0.95, 0],
  [18, 0x46659e, 0xffb47a, 0xff9a5a, 1.8, 0.7, 0.1],
  [19.3, 0x283766, 0xe07a5e, 0xff7a50, 0.7, 0.48, 0.55],
  [20.6, 0x0b1230, 0x26305c, 0x7080c0, 0.35, 0.34, 1],
  [27, 0x060a1c, 0x141c3c, 0x5868a8, 0.25, 0.32, 1],
]
const cA = new THREE.Color()
const cB = new THREE.Color()
function palette(hour, out) {
  let i = 0
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= hour) i++
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const t = Math.min(1, Math.max(0, (hour - a[0]) / (b[0] - a[0])))
  out.top.copy(cA.setHex(a[1])).lerp(cB.setHex(b[1]), t)
  out.horizon.copy(cA.setHex(a[2])).lerp(cB.setHex(b[2]), t)
  out.sun.copy(cA.setHex(a[3])).lerp(cB.setHex(b[3]), t)
  out.sunI = a[4] + (b[4] - a[4]) * t
  out.hemiI = a[5] + (b[5] - a[5]) * t
  out.night = a[6] + (b[6] - a[6]) * t
  return out
}

// Swaying grass / water: shader tweaks on top of the standard materials,
// so they keep real lighting, shadows and fog.
const timeU = { value: 0 }
function windify(material, strength = 0.35) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = timeU
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 ip = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
      #else
        vec2 ip = vec2(0.0);
      #endif
      float hgt = max(position.y, 0.0);
      float w = sin(uTime * 1.7 + ip.x * 0.31 + ip.y * 0.23) * 0.6 + sin(uTime * 3.3 + ip.x * 1.7 - ip.y) * 0.2;
      transformed.x += w * hgt * hgt * ${strength.toFixed(2)};
      transformed.z += w * hgt * hgt * ${(strength * 0.5).toFixed(2)};`,
    )
  }
  return material
}

// metres per pixel so that the opaque part of a painted picture is widthM wide
const fit = (name, widthM) => {
  const md = artMeta(name)
  return md ? widthM / (md.right - md.left) : 0
}

export function buildWorld(scene, { quality }) {
  const hi = quality === 'high'
  const colliders = [...L.COLLIDERS]
  const pal = { top: new THREE.Color(), horizon: new THREE.Color(), sun: new THREE.Color(), sunI: 1, hemiI: 1, night: 0 }

  // ---- lights ----
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5a6b3a, 1)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffffff, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024)
  const sc = sun.shadow.camera
  sc.left = sc.bottom = -22
  sc.right = sc.top = 22
  sc.near = 1
  sc.far = 90
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)

  // ---- sky dome ----
  const skyU = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, night: { value: 0 } }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyU,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix*vec4(position,1.)).xyz - cameraPosition); gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; uniform float night; varying vec3 vDir;
        void main(){ vec3 d = normalize(vDir); float h = clamp(d.y, 0., 1.);
          vec3 col = mix(horizon, top, pow(h, 0.5));
          if (d.y < 0.) col = mix(horizon, horizon * 0.75, clamp(-d.y * 4., 0., 1.));
          float s = max(dot(d, normalize(sunDir)), 0.);
          col += sunCol * (pow(s, 900.) * 6. + pow(s, 12.) * 0.25 * (1. - night * 0.6));
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  )
  sky.renderOrder = -1
  scene.add(sky)
  scene.fog = new THREE.Fog(0xcfe6fb, 55, 170)

  // stars
  const starGeo = new THREE.BufferGeometry()
  const starPos = []
  for (let i = 0; i < 900; i++) {
    const u = rnd() * Math.PI * 2
    const v = 0.08 + rnd() * 0.92
    const r = 380
    starPos.push(Math.cos(u) * Math.sqrt(1 - v * v) * r, v * r, Math.sin(u) * Math.sqrt(1 - v * v) * r)
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3))
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })
  const stars = new THREE.Points(starGeo, starMat)
  scene.add(stars)

  // ---- ground ----
  const SIZE = 180
  const SEG = hi ? 180 : 110
  const groundGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG)
  groundGeo.rotateX(-Math.PI / 2)
  const gp = groundGeo.attributes.position
  const colors = new Float32Array(gp.count * 3)
  const col = new THREE.Color()
  // With the painted grass texture the vertex colours only tint it (light,
  // gentle variation); without it they ARE the grass colour.
  const paintedGrass = hasArt('ground-grass')
  const paintedPath = paintedGrass && hasArt('ground-path')
  const grassA = new THREE.Color(paintedGrass ? 0xffffff : 0x6fae45)
  const grassB = new THREE.Color(paintedGrass ? 0xd9e6cc : 0x4e9038)
  const dry = new THREE.Color(paintedGrass ? 0xf4ecc0 : 0xa6b553)
  const dirt = new THREE.Color(0xb08a5c)
  const fieldC = new THREE.Color(0x8a7048)
  const hill = new THREE.Color(paintedGrass ? 0xbfd3ae : 0x5d8f3e)
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i)
    const z = gp.getZ(i)
    gp.setY(i, groundHeight(x, z))
    const n = fbm(x * 0.12, z * 0.12)
    col.copy(grassA).lerp(grassB, n).lerp(dry, Math.max(0, vnoise(x * 0.05, z * 0.05) - 0.55) * 1.5)
    const r = Math.hypot(x, z)
    col.lerp(hill, smooth(28, 60, r) * 0.7)
    if (!paintedPath) {
      const pd = L.distToPath(x, z)
      col.lerp(dirt, (1 - smooth(0.55, 1.15, pd)) * (0.8 + n * 0.2))
    }
    if (L.inField(x, z, 0.3) && !paintedPath) col.lerp(fieldC, 0.55)
    const pond = Math.hypot(x - L.POND.x, z - L.POND.z) / L.POND.r
    if (pond < 1.2) col.lerp(new THREE.Color(0x7d6a4a), 1 - smooth(0.85, 1.2, pond))
    colors.set([col.r, col.g, col.b], i * 3)
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  groundGeo.computeVertexNormals()
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
  if (paintedGrass) {
    groundMat.map = tex('ground-grass', true)
    groundMat.map.repeat.set(SIZE / 7, SIZE / 7) // one 1024 px tile per 7 m
  }
  if (paintedPath) paintPaths(groundMat)
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.receiveShadow = true
  scene.add(ground)

  // ---- grass blades (instanced, wind in the vertex shader) ----
  const bladeGeo = new THREE.BufferGeometry()
  {
    const w = 0.07
    const pts = [-w, 0, 0, w, 0, 0, -w * 0.7, 0.33, 0, w * 0.7, 0.33, 0, -w * 0.35, 0.66, 0, w * 0.35, 0.66, 0, 0, 1, 0]
    const front = [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]
    // Both windings instead of DoubleSide: a double-sided material flips the
    // normal on back faces, which turned half the blades black.
    const idx = [...front]
    for (let i = 0; i < front.length; i += 3) idx.push(front[i], front[i + 2], front[i + 1])
    bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    bladeGeo.setIndex(idx)
    const nrm = []
    const vc = []
    for (let i = 0; i < 7; i++) {
      nrm.push(0, 1, 0) // up-facing normals: soft, even lighting like a lawn
      const y = pts[i * 3 + 1]
      vc.push(0.62 + y * 0.45, 0.7 + y * 0.35, 0.55 + y * 0.35)
    }
    bladeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
    bladeGeo.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3))
  }
  const bladeMat = windify(new THREE.MeshLambertMaterial({ vertexColors: true }))
  // The painted grass already shows blades; 3D ones on top clash with it.
  const BLADES = paintedGrass ? 0 : hi ? 40000 : 14000
  const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, BLADES)
  blades.receiveShadow = true
  const dummy = new THREE.Object3D()
  const tint = new THREE.Color()
  let placed = 0
  for (let tries = 0; placed < BLADES && tries < BLADES * 6; tries++) {
    // denser near the middle of the farm, thinning out toward the hills
    const ang = rnd() * Math.PI * 2
    const rad = Math.pow(rnd(), 0.75) * 34
    const x = Math.cos(ang) * rad
    const z = Math.sin(ang) * rad
    if (L.isBusy(x, z)) continue
    const n = fbm(x * 0.15, z * 0.15)
    if (n < 0.33) continue // bare patches look more natural than a carpet
    dummy.position.set(x, groundHeight(x, z) - 0.02, z)
    dummy.rotation.set(0, rnd() * Math.PI, 0)
    const s = 0.14 + rnd() * 0.16 + n * 0.14
    dummy.scale.set(0.55 + rnd() * 0.4, s, 1)
    dummy.updateMatrix()
    blades.setMatrixAt(placed, dummy.matrix)
    tint.setHex(0x6fae45).lerp(new THREE.Color(0x9ac255), rnd() * 0.6).multiplyScalar(0.85 + rnd() * 0.3)
    blades.setColorAt(placed, tint)
    placed++
  }
  blades.count = placed
  scene.add(blades)

  // ---- flowers & grass tufts ----
  if (hasArt('flowers-1')) {
    // painted clumps (Codex E2), three kinds, one draw call each
    const spots = [[], [], []]
    const tufts = [[], [], []]
    for (let t = 0; t < 4000; t++) {
      const x = (rnd() - 0.5) * 64
      const z = (rnd() - 0.5) * 60
      if (L.isBusy(x, z, 0.4) || L.distToPath(x, z) < 1.1) continue
      if (x > L.PEN.x0 - 0.5 && x < L.PEN.x1 + 0.5 && z > L.PEN.z0 && z < L.PEN.z1) continue
      const y = groundHeight(x, z)
      if (vnoise(x * 0.3, z * 0.3) > 0.62 && spots[0].length + spots[1].length + spots[2].length < (hi ? 260 : 140)) spots[(rnd() * 3) | 0].push({ x, y, z, s: 0.8 + rnd() * 0.5 })
      else if (rnd() < 0.35 && tufts[0].length + tufts[1].length + tufts[2].length < (hi ? 900 : 450)) tufts[(rnd() * 3) | 0].push({ x, y, z, s: 0.7 + rnd() * 0.6 })
    }
    for (let k = 0; k < 3; k++) {
      const fl = spriteField(`flowers-${k + 1}`, fit(`flowers-${k + 1}`, 0.45), spots[k])
      if (fl) scene.add(fl)
      const tf = hasArt(`tuft-${k + 1}`) && spriteField(`tuft-${k + 1}`, fit(`tuft-${k + 1}`, 0.42), tufts[k])
      if (tf) scene.add(tf)
    }
  } else {
    const N = hi ? 700 : 300
    const petal = new THREE.InstancedMesh(G.ico(0), mat(0xffffff, { flat: true, rough: 0.6 }), N)
    const palette2 = [0xffe066, 0xff8fab, 0xffffff, 0xb197fc, 0xff6b6b, 0x74c0fc]
    let n = 0
    for (let t = 0; n < N && t < N * 8; t++) {
      const x = (rnd() - 0.5) * 60
      const z = (rnd() - 0.5) * 56
      if (L.isBusy(x, z, 0.4)) continue
      if (x > L.PEN.x0 - 0.5 && x < L.PEN.x1 + 0.5 && z > L.PEN.z0 && z < L.PEN.z1) continue
      if (vnoise(x * 0.3, z * 0.3) < 0.5) continue // clusters
      dummy.position.set(x, groundHeight(x, z) + 0.14, z)
      dummy.rotation.set(rnd(), rnd(), rnd())
      dummy.scale.setScalar(0.09 + rnd() * 0.06)
      dummy.updateMatrix()
      petal.setMatrixAt(n, dummy.matrix)
      petal.setColorAt(n, tint.setHex(palette2[(rnd() * palette2.length) | 0]))
      n++
    }
    petal.count = n
    scene.add(petal)
  }

  // ---- trees (instanced trunks + canopies) ----
  const treeSpots = []
  const addTree = (x, z, s, kind) => treeSpots.push({ x, z, s, kind })
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2
    const r = 24 + rnd() * 40
    const x = Math.cos(a) * r * 1.05
    const z = Math.sin(a) * r
    addTree(x, z, 0.8 + rnd() * 0.8, rnd() < 0.35 ? 'pine' : 'round')
  }
  // a few shade trees inside the farm
  for (const [x, z, s, k] of [[-16, -6, 1.1, 'round'], [-17, 1, 0.9, 'pine'], [-4, 6, 1.0, 'round'], [9, 8, 1.15, 'round'], [16, 9, 0.9, 'pine'], [-15, 14, 1, 'round'], [6, 15, 0.9, 'round'], [-2, -19, 1.0, 'pine'], [5, -19.5, 0.9, 'round'], [19, -3, 1.1, 'round'], [-18, -14, 1, 'pine'], [-7, 15, 0.8, 'pine']]) {
    addTree(x, z, s, k)
    colliders.push({ circle: [x, z, 0.45 * s] })
  }
  if (hasArt('tree-1')) {
    // painted trees (Codex E2): three kinds, one batched draw call each
    const kinds = [[], [], []]
    for (const t of treeSpots) kinds[t.kind === 'pine' ? 1 : (rnd() * 3) | 0].push({ x: t.x, y: groundHeight(t.x, t.z), z: t.z, s: t.s })
    kinds.forEach((spots, k) => {
      const name = `tree-${k + 1}`
      if (!hasArt(name)) return
      const f = spriteField(name, fit(name, 4.2), spots, { shadow: true })
      if (f) scene.add(f)
    })
  } else {
    const round = treeSpots.filter((t) => t.kind === 'round')
    const pine = treeSpots.filter((t) => t.kind === 'pine')
    const trunk = new THREE.InstancedMesh(G.cyl(7), mat(0x7a5232, { flat: true }), treeSpots.length)
    const crown = new THREE.InstancedMesh(G.ico(1), mat(0xffffff, { flat: true, rough: 0.8 }), round.length * 3)
    const cone = new THREE.InstancedMesh(G.cone(7), mat(0xffffff, { flat: true, rough: 0.8 }), pine.length * 3)
    for (const im of [trunk, crown, cone]) {
      im.castShadow = true
      im.receiveShadow = true
    }
    let ti = 0
    let ci = 0
    let pi = 0
    const greens = [0x4f9a3a, 0x5aa845, 0x3f8a37, 0x6bb24d, 0x7ab84a]
    for (const t of treeSpots) {
      const y = groundHeight(t.x, t.z)
      const h = t.kind === 'pine' ? 1.2 : 1.6
      dummy.position.set(t.x, y + (h * t.s) / 2, t.z)
      dummy.rotation.set(0, rnd() * 6, 0)
      dummy.scale.set(0.32 * t.s, h * t.s, 0.32 * t.s)
      dummy.updateMatrix()
      trunk.setMatrixAt(ti++, dummy.matrix)
      const base = greens[(rnd() * greens.length) | 0]
      if (t.kind === 'round') {
        for (let k = 0; k < 3; k++) {
          const ox = k === 0 ? 0 : (rnd() - 0.5) * 1.1 * t.s
          const oz = k === 0 ? 0 : (rnd() - 0.5) * 1.1 * t.s
          dummy.position.set(t.x + ox, y + (h + 0.9 + k * 0.35 - (k ? 0.3 : 0)) * t.s, t.z + oz)
          dummy.rotation.set(rnd(), rnd(), rnd())
          dummy.scale.setScalar((k === 0 ? 2.3 : 1.5 + rnd() * 0.4) * t.s)
          dummy.updateMatrix()
          crown.setMatrixAt(ci, dummy.matrix)
          crown.setColorAt(ci++, tint.setHex(base).multiplyScalar(0.85 + k * 0.12))
        }
      } else {
        for (let k = 0; k < 3; k++) {
          dummy.position.set(t.x, y + (h + 0.6 + k * 0.85) * t.s, t.z)
          dummy.rotation.set(0, rnd() * 6, 0)
          dummy.scale.set((2.1 - k * 0.55) * t.s, 1.5 * t.s, (2.1 - k * 0.55) * t.s)
          dummy.updateMatrix()
          cone.setMatrixAt(pi, dummy.matrix)
          cone.setColorAt(pi++, tint.setHex(0x2f6f3a).lerp(new THREE.Color(base), 0.3).multiplyScalar(0.9 + k * 0.1))
        }
      }
    }
    scene.add(trunk, crown, cone)
  }

  // rocks
  if (hasArt('rock-1')) {
    const sp = [[], []]
    for (let t = 0, n = 0; n < 60 && t < 500; t++) {
      const a = rnd() * Math.PI * 2
      const r = 18 + rnd() * 26
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      if (L.isBusy(x, z, 0.5)) continue
      sp[n++ % 2].push({ x, y: groundHeight(x, z), z, s: 0.6 + rnd() * 1.1 })
    }
    sp.forEach((spots, k) => {
      const f = hasArt(`rock-${k + 1}`) && spriteField(`rock-${k + 1}`, fit(`rock-${k + 1}`, 0.9), spots, { shadow: true })
      if (f) scene.add(f)
    })
  } else {
    const N = 60
    const rock = new THREE.InstancedMesh(G.ico(0), mat(0x9a9a94, { flat: true }), N)
    rock.castShadow = rock.receiveShadow = true
    let n = 0
    for (let t = 0; n < N && t < 500; t++) {
      const a = rnd() * Math.PI * 2
      const r = 18 + rnd() * 26
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      if (L.isBusy(x, z, 0.5)) continue
      dummy.position.set(x, groundHeight(x, z), z)
      dummy.rotation.set(rnd(), rnd(), rnd())
      const s = 0.3 + rnd() * 0.9
      dummy.scale.set(s * 1.3, s * 0.7, s)
      dummy.updateMatrix()
      rock.setMatrixAt(n++, dummy.matrix)
    }
    rock.count = n
    scene.add(rock)
  }

  // ---- field: a soil texture under the plots (the 1 m ground grid is too coarse) ----
  {
    const c = document.createElement('canvas')
    c.width = 320
    c.height = 192
    const x = c.getContext('2d')
    x.fillStyle = '#8f7449'
    x.fillRect(0, 0, 320, 192)
    for (let i = 0; i < 2600; i++) {
      const px = rnd() * 320
      const py = rnd() * 192
      const g = rnd()
      x.fillStyle = g < 0.5 ? `rgba(70,48,26,${0.15 + rnd() * 0.25})` : g < 0.8 ? `rgba(176,146,98,${0.2 + rnd() * 0.3})` : `rgba(96,140,58,${0.35 + rnd() * 0.4})`
      const s = g < 0.8 ? 1 + rnd() * 3 : 2 + rnd() * 4
      x.fillRect(px, py, s, g < 0.8 ? s : s * 2)
    }
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(10.3, 6.3), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }))
    plane.rotation.x = -Math.PI / 2
    plane.position.set(L.FIELD.x0 + 5, 0.005, L.FIELD.z0 + 3)
    plane.receiveShadow = true
    scene.add(plane)
  }

  // ---- field edging (low log border) ----
  {
    const log = woodMat(0x8a6240)
    const w = 10
    const d = 6
    const cx = L.FIELD.x0 + w / 2
    const cz = L.FIELD.z0 + d / 2
    for (const [x, z, sx, sz] of [[cx, L.FIELD.z0 - 0.18, w + 0.5, 0.16], [cx, L.FIELD.z0 + d + 0.18, w + 0.5, 0.16], [L.FIELD.x0 - 0.18, cz, 0.16, d + 0.2], [L.FIELD.x0 + w + 0.18, cz, 0.16, d + 0.2]])
      scene.add(m(G.rbox(0.06), log, [x, 0.06, z], [sx, 0.14, sz]))
  }

  // ---- buildings ----
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, emissive: 0xffc46b, emissiveIntensity: 0, roughness: 0.2 })
  // Painted buildings (Codex) stand on their front wall, so Pumba walks in
  // front of them and disappears behind them. Each night layer is the same
  // canvas with only the lit windows, added on top and faded in after dusk.
  const glows = []
  const building = (name, x, z, widthM, fallback) => {
    if (!hasArt(name)) return fallback()
    const md = artMeta(name)
    const k = widthM / (md.right - md.left)
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.add(sprite(name, k, { shadow: true }))
    if (hasArt(name + '-lights')) {
      const glow = sprite(name + '-lights', k, { emissive: true })
      glow.position.z = 0.03
      g.add(glow)
      glows.push(glow.userData.sprite.mesh.material)
    }
    return g
  }
  const silo = hasArt('silo')
  scene.add(
    building('house', L.HOUSE.x, L.HOUSE.z + L.HOUSE.d / 2, 7.8, () => buildHouse(windowMat)),
    building('barn', L.BARN.x, L.BARN.z + L.BARN.d / 2, 7.4, () => buildBarn(windowMat, !silo)),
    building('shop', L.SHOP.x, L.SHOP.z + 0.75, 4.9, buildShop),
    buildPen(),
    building('bin', L.BIN.x, L.BIN.z, 1.15, buildBin),
    buildPond(),
  )
  if (silo) scene.add(building('silo', L.SILO.x, L.SILO.z + L.SILO.r * 0.6, 2.9, () => new THREE.Group()))

  // lanterns
  const lanterns = []
  for (const p of L.LANTERNS) {
    const g = new THREE.Group()
    g.position.set(p.x, 0, p.z)
    if (hasArt('lantern')) {
      // painted post + its glow layer (fades in at night like the windows)
      const k = fit('lantern', 0.55)
      g.add(sprite('lantern', k, { shadow: true }))
      if (hasArt('lantern-light')) {
        const glow = sprite('lantern-light', k, { emissive: true })
        glow.position.z = 0.02
        g.add(glow)
        glows.push(glow.userData.sprite.mesh.material)
      }
      const light = new THREE.PointLight(0xffb15a, 0, 11, 1.6)
      // Low and in front of the post: panels are lit as if they faced up, so a
      // light above the post turned the whole wooden post bright orange.
      light.position.set(0, 0.9, 0.9)
      g.add(light)
      lanterns.push(light)
      scene.add(g)
      continue
    }
    g.add(m(G.cyl(6), mat(0x3b342e, { metal: 0.4, rough: 0.5 }), [0, 1.1, 0], [0.09, 2.2, 0.09]))
    g.add(m(G.box(), mat(0x3b342e, { metal: 0.4 }), [0, 2.25, 0], [0.42, 0.06, 0.42]))
    g.add(m(G.cone(4), mat(0x3b342e, { metal: 0.4 }), [0, 2.38, 0], [0.4, 0.22, 0.4], [0, Math.PI / 4, 0]))
    const bulb = m(G.box(), windowMat, [0, 2.05, 0], [0.26, 0.32, 0.26], [0, 0, 0], false)
    g.add(bulb)
    const light = new THREE.PointLight(0xffb15a, 0, 11, 1.6)
    light.position.set(0, 2.0, 0)
    g.add(light)
    lanterns.push(light)
    scene.add(g)
  }

  // ---- clouds ----
  const clouds = []
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, transparent: true, opacity: 0.95 })
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group()
    for (let k = 0; k < 6; k++) g.add(m(G.ico(1), cloudMat, [(k - 2.5) * 2.2 + rnd() * 1.5, rnd() * 1.5, (rnd() - 0.5) * 3], 3 + rnd() * 3, [0, 0, 0], false))
    g.position.set((rnd() - 0.5) * 220, 38 + rnd() * 18, -40 - rnd() * 120)
    g.userData.speed = 0.6 + rnd() * 0.8
    clouds.push(g)
    scene.add(g)
  }

  // ---- fireflies & butterflies ----
  const FF = 70
  const ffGeo = new THREE.BufferGeometry()
  const ffBase = []
  for (let i = 0; i < FF; i++) {
    const near = i % 2 ? L.POND : { x: (rnd() - 0.5) * 40, z: (rnd() - 0.5) * 36 }
    ffBase.push(near.x + (rnd() - 0.5) * 9, 0.6 + rnd() * 1.8, near.z + (rnd() - 0.5) * 9)
  }
  ffGeo.setAttribute('position', new THREE.Float32BufferAttribute(ffBase.slice(), 3))
  const ffMat = new THREE.PointsMaterial({ color: 0xfff27a, size: 0.16, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  const fireflies = new THREE.Points(ffGeo, ffMat)
  scene.add(fireflies)

  const butterflies = []
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group()
    const wingMat = new THREE.MeshStandardMaterial({ color: [0xffe066, 0xffffff, 0xff9fbf, 0x9fd3ff][i % 4], side: THREE.DoubleSide, roughness: 0.6 })
    const wg = new THREE.CircleGeometry(0.12, 6)
    const l = new THREE.Mesh(wg, wingMat)
    const r = new THREE.Mesh(wg, wingMat)
    l.position.x = -0.1
    r.position.x = 0.1
    const lp = new THREE.Group()
    const rp = new THREE.Group()
    lp.add(l)
    rp.add(r)
    g.add(lp, rp)
    g.userData = { lp, rp, cx: (rnd() - 0.5) * 30, cz: (rnd() - 0.5) * 26, ph: rnd() * 10 }
    butterflies.push(g)
    scene.add(g)
  }

  // ---- rain ----
  const RAIN = hi ? 2400 : 1000
  const rainGeo = new THREE.BufferGeometry()
  const rainPos = new Float32Array(RAIN * 6)
  for (let i = 0; i < RAIN; i++) {
    const x = (rnd() - 0.5) * 50
    const y = rnd() * 22
    const z = (rnd() - 0.5) * 50
    rainPos.set([x, y, z, x + 0.05, y - 0.55, z + 0.02], i * 6)
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3))
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xb8c8e0, transparent: true, opacity: 0.45 }))
  rain.visible = false
  rain.frustumCulled = false
  scene.add(rain)

  const sunDir = new THREE.Vector3()
  const grey = new THREE.Color(0x8d97a6)
  const fogCol = new THREE.Color()

  function update(t, hour, weather, focus, camera) {
    timeU.value = t
    palette(hour, pal)
    const wet = weather === 'rain' ? 1 : weather === 'cloudy' ? 0.45 : 0
    pal.top.lerp(grey, wet * 0.65)
    pal.horizon.lerp(grey, wet * 0.55)
    const sunI = pal.sunI * (1 - wet * 0.6)

    // sun arcs east→west from 6:00 to 19:30; at night a dim moon from the other side
    const p = (hour - 6) / 13.5
    if (p >= 0 && p <= 1) {
      const elev = Math.sin(p * Math.PI) * 1.05 + 0.12
      const az = -Math.PI * 0.85 + p * Math.PI * 0.7
      sunDir.set(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev) * 0.6 + 0.35).normalize()
    } else {
      sunDir.set(0.4, 0.8, 0.45).normalize()
    }
    sun.position.copy(focus).addScaledVector(sunDir, 45)
    sun.target.position.copy(focus)
    sun.color.copy(pal.sun)
    sun.intensity = sunI
    hemi.intensity = pal.hemiI
    hemi.color.copy(pal.top).lerp(new THREE.Color(0xffffff), 0.5)
    hemi.groundColor.setHex(0x4a5a30).multiplyScalar(0.5 + (1 - pal.night) * 0.5)

    skyU.top.value.copy(pal.top)
    skyU.horizon.value.copy(pal.horizon)
    skyU.sunDir.value.copy(sunDir)
    skyU.sunCol.value.copy(pal.sun).multiplyScalar(pal.night > 0.7 ? 0.25 : 1 - wet * 0.8)
    skyU.night.value = pal.night
    fogCol.copy(pal.horizon).lerp(pal.top, 0.25)
    scene.fog.color.copy(fogCol)
    scene.fog.near = 55 - wet * 25
    scene.fog.far = 170 - wet * 80
    sky.position.copy(camera.position)
    stars.position.copy(camera.position)
    starMat.opacity = Math.max(0, pal.night - 0.3) * (1 - wet)

    windowMat.emissiveIntensity = pal.night * 2.2 + (wet ? 0.3 : 0)
    for (const g of glows) g.opacity = Math.min(1, pal.night * 1.3 + (wet ? 0.15 : 0))
    for (const l of lanterns) l.intensity = pal.night * 9
    ffMat.opacity = Math.max(0, pal.night - 0.4) * (1 - wet)
    if (ffMat.opacity > 0) {
      const a = ffGeo.attributes.position
      for (let i = 0; i < FF; i++) {
        a.setXYZ(i, ffBase[i * 3] + Math.sin(t * 0.5 + i) * 0.8, ffBase[i * 3 + 1] + Math.sin(t * 1.3 + i * 2) * 0.3, ffBase[i * 3 + 2] + Math.cos(t * 0.4 + i) * 0.8)
      }
      a.needsUpdate = true
      ffMat.size = 0.12 + Math.sin(t * 6) * 0.03
    }

    cloudMat.color.copy(pal.horizon).lerp(new THREE.Color(0xffffff), 0.6 - pal.night * 0.4).lerp(grey, wet * 0.6)
    for (const c of clouds) {
      c.position.x += c.userData.speed * 0.02
      if (c.position.x > 120) c.position.x = -120
    }

    const day = pal.night < 0.5 && !wet
    for (const b of butterflies) {
      b.visible = day
      if (!day) continue
      const u = b.userData
      const k = t * 0.4 + u.ph
      b.position.set(u.cx + Math.sin(k) * 3, 0.8 + Math.sin(k * 3) * 0.3, u.cz + Math.cos(k * 0.8) * 3)
      b.rotation.y = -k
      const flap = Math.sin(t * 18 + u.ph) * 0.9
      u.lp.rotation.z = flap
      u.rp.rotation.z = -flap
    }

    rain.visible = weather === 'rain'
    if (rain.visible) {
      rain.position.set(focus.x, 0, focus.z)
      const a = rain.geometry.attributes.position
      const arr = a.array
      for (let i = 0; i < RAIN; i++) {
        let y = arr[i * 6 + 1] - 0.4
        if (y < 0) y += 22
        arr[i * 6 + 1] = y
        arr[i * 6 + 4] = y - 0.55
      }
      a.needsUpdate = true
    }
    waterU.uTime.value = t
    waterU.uLight.value = 0.35 + (1 - pal.night) * 0.65
    waterU.uSky.value.copy(pal.top)
    return pal
  }

  return { update, colliders, sun, palette: pal }
}

// ---- painted paths ---------------------------------------------------------
// The ground mesh is ~1 m per vertex, far too coarse for a 1 m wide path, so the
// paths are a mask texture (where they run, with a slightly ragged edge) and the
// ground shader blends the painted dirt texture into the grass through it.
const MASK = { x0: -40, z0: -40, size: 80, px: 512 }
function paintPaths(material) {
  const c = document.createElement('canvas')
  c.width = c.height = MASK.px
  const x = c.getContext('2d')
  const img = x.createImageData(MASK.px, MASK.px)
  const k = MASK.size / MASK.px
  for (let j = 0; j < MASK.px; j++) {
    for (let i = 0; i < MASK.px; i++) {
      const wx = MASK.x0 + (i + 0.5) * k
      const wz = MASK.z0 + (j + 0.5) * k
      const pd = L.distToPath(wx, wz) + (fbm(wx * 0.9, wz * 0.9) - 0.5) * 0.35
      const v = Math.round((1 - smooth(0.5, 0.95, pd)) * 255)
      const o = (j * MASK.px + i) * 4
      img.data[o] = img.data[o + 1] = img.data[o + 2] = v
      img.data[o + 3] = 255
    }
  }
  x.putImageData(img, 0, 0)
  const mask = new THREE.CanvasTexture(c)
  mask.flipY = false // row 0 is z0, and the shader maps z0 to v = 0
  const path = tex('ground-path', true)
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uMask = { value: mask }
    sh.uniforms.uPath = { value: path }
    sh.uniforms.uMaskRect = { value: new THREE.Vector3(MASK.x0, MASK.z0, MASK.size) }
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'varying vec3 vWPos;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'varying vec3 vWPos;\nuniform sampler2D uMask;\nuniform sampler2D uPath;\nuniform vec3 uMaskRect;\nvoid main() {')
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 grassC = texture2D(map, vMapUv);
          vec2 mUv = (vWPos.xz - uMaskRect.xy) / uMaskRect.z;
          float pm = (mUv.x < 0. || mUv.y < 0. || mUv.x > 1. || mUv.y > 1.) ? 0. : texture2D(uMask, mUv).r;
          vec4 pathC = texture2D(uPath, vWPos.xz / 6.0); // one tile per 6 m
          diffuseColor *= mix(grassC, pathC, pm);
        #endif`,
      )
  }
}

// ---- pond ----------------------------------------------------------------
const waterU = { uTime: { value: 0 }, uLight: { value: 1 }, uSky: { value: new THREE.Color(0x6fa8dc) }, uMap: { value: null } }
function buildPond() {
  // Painted water (Codex) drifts slowly under the shader's sparkles and bank foam.
  const painted = hasArt('water')
  if (painted) waterU.uMap.value = tex('water', true)
  const g = new THREE.Group()
  g.position.set(L.POND.x, 0, L.POND.z)
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(L.POND.r + 0.35, 64),
    new THREE.ShaderMaterial({
      uniforms: waterU,
      transparent: true,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime; uniform float uLight; uniform vec3 uSky; uniform sampler2D uMap; varying vec2 vP;
        void main(){
          float d = length(vP) / ${(L.POND.r + 0.35).toFixed(2)};
          ${painted
            ? `vec3 c = texture2D(uMap, vP * 0.2 + vec2(uTime * 0.012, uTime * 0.007)).rgb * mix(0.8, 1.05, smoothstep(0.2, 1.0, d));
          c = mix(c, uSky, 0.12);
          float w = sin(vP.x * 3.1 + uTime * 1.3) * sin(vP.y * 2.7 - uTime * 1.1);
          c += vec3(0.03, 0.05, 0.05) * w;`
            : `vec3 deep = vec3(0.05, 0.28, 0.38), shallow = vec3(0.22, 0.62, 0.62);
          vec3 c = mix(deep, shallow, smoothstep(0.3, 1.0, d));
          c = mix(c, uSky, 0.25);
          float w = sin(vP.x * 3.1 + uTime * 1.3) * sin(vP.y * 2.7 - uTime * 1.1) + sin((vP.x + vP.y) * 5.0 + uTime * 2.0) * 0.5;
          c += vec3(0.08, 0.12, 0.12) * w;`}
          float sp = pow(max(0., sin(vP.x * 9.0 + uTime * 1.7) * sin(vP.y * 8.0 - uTime * 1.3)), 24.0);
          c += vec3(1.0) * sp * 0.9;
          float edge = smoothstep(0.86, 0.97, d) * (0.5 + 0.5 * sin(d * 60.0 - uTime * 3.0));
          c = mix(c, vec3(0.85, 0.95, 0.95), edge * 0.35);
          gl_FragColor = vec4(c * uLight, 1.0 - smoothstep(0.97, 1.0, d));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.y = -0.12
  g.add(water)
  // lily pads, reeds, rocks
  const pad = new THREE.CircleGeometry(0.32, 12, 0.3, Math.PI * 1.85)
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + 0.3
    const r = 1 + (i % 3) * 0.7
    const lp = m(pad, mat(0x4e9a3e, { rough: 0.6 }), [Math.cos(a) * r, -0.1, Math.sin(a) * r], 0.8 + (i % 2) * 0.4, [-Math.PI / 2, 0, a], false)
    g.add(lp)
    if (i % 3 === 0) g.add(m(G.ico(0), mat(0xff9fc0, { flat: true }), [Math.cos(a) * r, -0.03, Math.sin(a) * r], 0.14))
  }
  const reeds = hasArt('reeds')
  for (let i = 0; i < 16; i++) {
    const a = i * 0.39 + (i % 2) * 0.1
    if (reeds) {
      if (a > 0.9 && a < 2.2) continue
      if (i % 2) continue // painted clumps are fuller: half as many
      const r = L.POND.r + 0.25
      const rd = sprite('reeds', fit('reeds', 0.9))
      rd.position.set(Math.cos(a) * r, -0.05, Math.sin(a) * r)
      g.add(rd)
      continue
    }
    if (a > 0.9 && a < 2.2) continue // leave the north-east bank open to reach the water
    const r = L.POND.r + 0.2 + (i % 3) * 0.15
    const h = 0.7 + (i % 4) * 0.2
    g.add(m(G.cyl(4), mat(0x5f8f3a), [Math.cos(a) * r, h / 2 - 0.1, Math.sin(a) * r], [0.04, h, 0.04], [0, 0, (i % 3 - 1) * 0.1]))
    if (i % 2) g.add(m(G.capsule(), mat(0x6b4a2a), [Math.cos(a) * r, h - 0.05, Math.sin(a) * r], [0.07, 0.12, 0.07]))
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 0.63 + 0.2
    g.add(m(G.ico(0), mat(0xa5a39a, { flat: true }), [Math.cos(a) * (L.POND.r + 0.45), 0.02, Math.sin(a) * (L.POND.r + 0.45)], [0.45, 0.25, 0.35], [i, i * 2, 0]))
  }
  return g
}

// ---- buildings -----------------------------------------------------------
function prism(w, h, d) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2, 0)
  s.lineTo(w / 2, 0)
  s.lineTo(0, h)
  s.lineTo(-w / 2, 0)
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false })
  g.translate(0, 0, -d / 2)
  return g
}

function buildHouse(windowMat) {
  const { x, z, w, d } = L.HOUSE
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  const wall = mat(0xf2e4c8, { rough: 0.9 })
  const trim = mat(0xffffff, { rough: 0.6 })
  g.add(m(G.box(), mat(0x9b958a, { flat: true }), [0, 0.15, 0], [w + 0.3, 0.3, d + 0.3]))
  g.add(m(G.box(), wall, [0, 1.75, 0], [w, 2.9, d]))
  // timber beams
  for (const bx of [-w / 2 + 0.05, w / 2 - 0.05]) g.add(m(G.box(), mat(0x8a5a36), [bx, 1.75, d / 2 + 0.02], [0.18, 2.9, 0.08]))
  g.add(m(G.box(), mat(0x8a5a36), [0, 3.15, d / 2 + 0.02], [w, 0.18, 0.08]))
  const roof = m(prism(w + 1, 2.3, d + 1.1), mat(0xc8503e, { flat: true, rough: 0.7 }), [0, 3.2, 0])
  g.add(roof)
  g.add(m(G.box(), mat(0x9a3a2e), [0, 5.48, 0], [0.25, 0.15, d + 1.15]))
  g.add(m(G.box(), mat(0xb5a48e, { flat: true }), [w * 0.25, 4.8, -0.6], [0.6, 1.8, 0.6])) // chimney
  // door + porch
  g.add(m(G.box(), mat(0x7a4b2a), [0, 1.3, d / 2 + 0.03], [1.1, 2.1, 0.1]))
  g.add(m(G.sphere(8), mat(0xe0b84a, { metal: 0.7, rough: 0.3 }), [0.35, 1.25, d / 2 + 0.12], 0.08))
  g.add(m(G.box(), mat(0xa48d70), [0, 0.18, d / 2 + 0.55], [2, 0.18, 1]))
  g.add(m(G.box(), mat(0x8a5a36), [0, 2.75, d / 2 + 0.55], [2.2, 0.1, 1.1], [0.15, 0, 0]))
  for (const px of [-1, 1]) g.add(m(G.cyl(6), mat(0x8a5a36), [px, 1.45, d / 2 + 1], [0.1, 2.6, 0.1]))
  // windows
  for (const wx of [-2.2, 2.2]) {
    g.add(m(G.box(), trim, [wx, 1.8, d / 2 + 0.03], [1.25, 1.1, 0.08]))
    g.add(m(G.box(), windowMat, [wx, 1.8, d / 2 + 0.07], [1.0, 0.85, 0.04], [0, 0, 0], false))
    g.add(m(G.box(), trim, [wx, 1.8, d / 2 + 0.1], [0.06, 0.85, 0.03], [0, 0, 0], false))
    g.add(m(G.box(), mat(0x9a6b42), [wx, 1.18, d / 2 + 0.25], [1.3, 0.25, 0.35]))
    for (let k = 0; k < 4; k++) g.add(m(G.ico(0), mat([0xff8fab, 0xffe066, 0xff6b6b, 0xb197fc][k], { flat: true }), [wx - 0.45 + k * 0.3, 1.38, d / 2 + 0.28], 0.18))
  }
  // side window
  g.add(m(G.box(), windowMat, [w / 2 + 0.03, 1.8, 0], [0.04, 0.85, 1.0], [0, 0, 0], false))
  return g
}

function buildBarn(windowMat, withSilo = true) {
  const { x, z, w, d } = L.BARN
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  const red = mat(0xb5402f, { rough: 0.85 })
  const white = mat(0xf7f3ea, { rough: 0.6 })
  g.add(m(G.box(), red, [0, 1.9, 0], [w, 3.8, d]))
  // gambrel roof from two prisms
  g.add(m(prism(w + 0.8, 1.2, d + 0.8), mat(0x4d4a52, { flat: true }), [0, 3.8, 0]))
  g.add(m(prism(w * 0.6, 1.6, d + 0.8), mat(0x5a5660, { flat: true }), [0, 4.6, 0]))
  // gable wall
  g.add(m(prism(w - 0.1, 1.35, 0.2), red, [0, 3.8, d / 2 - 0.15], 1, [0, 0, 0], false))
  // big doors with white X trim
  const dz = d / 2 + 0.04
  g.add(m(G.box(), mat(0x8e2f22), [0, 1.35, dz], [2.6, 2.7, 0.06]))
  for (const [px, py, sx, sy] of [[0, 2.7, 2.8, 0.14], [0, 0.02, 2.8, 0.14], [-1.35, 1.35, 0.14, 2.8], [1.35, 1.35, 0.14, 2.8], [0, 1.35, 0.1, 2.7]])
    g.add(m(G.box(), white, [px, py, dz + 0.03], [sx, sy, 0.06]))
  for (const sx of [-1, 1]) {
    g.add(m(G.box(), white, [sx * 0.65, 1.35, dz + 0.04], [0.1, 2.9, 0.05], [0, 0, sx * 0.68]))
  }
  // corner trim
  for (const cx of [-w / 2, w / 2]) g.add(m(G.box(), white, [cx, 1.9, d / 2], [0.16, 3.8, 0.16]))
  // loft window
  g.add(m(G.box(), white, [0, 4.25, d / 2 + 0.05], [1.1, 0.9, 0.06]))
  g.add(m(G.box(), windowMat, [0, 4.25, d / 2 + 0.09], [0.85, 0.65, 0.04], [0, 0, 0], false))
  // silo
  const s = new THREE.Group()
  s.position.set(L.SILO.x - x, 0, L.SILO.z - z)
  s.add(m(G.cyl(20), mat(0xb8c3cc, { metal: 0.35, rough: 0.45 }), [0, 2.8, 0], [L.SILO.r * 2, 5.6, L.SILO.r * 2]))
  for (let k = 1; k < 5; k++) s.add(m(G.cyl(20), mat(0x95a1ab, { metal: 0.4 }), [0, k * 1.1, 0], [L.SILO.r * 2 + 0.04, 0.06, L.SILO.r * 2 + 0.04], [0, 0, 0], false))
  s.add(m(new THREE.SphereGeometry(L.SILO.r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc8503e, { rough: 0.6 }), [0, 5.6, 0]))
  if (withSilo) g.add(s)
  // hay bales
  for (const [hx, hz, r] of [[-w / 2 - 0.8, 1.5, 0.2], [-w / 2 - 0.9, 2.6, -0.3], [-w / 2 - 0.85, 2.05, 0]]) {
    g.add(m(G.cyl(16), mat(0xe2c25a, { rough: 1 }), [hx, 0.45, hz], [0.9, 0.9, 0.9], [Math.PI / 2, r, 0]))
  }
  return g
}

// Painted planks (Codex) for fences and the field edging, else a flat colour.
function woodMat(fallback) {
  if (!hasArt('wood')) return mat(fallback, { rough: 0.9 })
  return new THREE.MeshStandardMaterial({ map: tex('wood', true), roughness: 0.9 })
}
function buildPen() {
  const g = new THREE.Group()
  const wood = woodMat(0xc9a27a)
  const { x0, x1, z0, z1, gateZ0, gateZ1 } = L.PEN
  const posts = []
  const rails = []
  const edge = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az)
    const n = Math.max(1, Math.round(len / 1.6))
    for (let i = 0; i <= n; i++) posts.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n])
    rails.push([(ax + bx) / 2, (az + bz) / 2, len, Math.atan2(bx - ax, bz - az)])
  }
  edge(x0, z0, x1, z0)
  edge(x0, z1, x1, z1)
  edge(x1, z0, x1, z1)
  edge(x0, z0, x0, gateZ0)
  edge(x0, gateZ1, x0, z1)
  const pi = new THREE.InstancedMesh(G.rbox(0.04), wood, posts.length)
  const ri = new THREE.InstancedMesh(G.box(), wood, rails.length * 2)
  pi.castShadow = ri.castShadow = true
  pi.receiveShadow = ri.receiveShadow = true
  const dmy = new THREE.Object3D()
  posts.forEach(([x, z], i) => {
    dmy.position.set(x, 0.55, z)
    dmy.rotation.set(0, 0, 0)
    dmy.scale.set(0.16, 1.1, 0.16)
    dmy.updateMatrix()
    pi.setMatrixAt(i, dmy.matrix)
  })
  rails.forEach(([x, z, len, ang], i) => {
    for (let k = 0; k < 2; k++) {
      dmy.position.set(x, 0.45 + k * 0.4, z)
      dmy.rotation.set(0, ang, 0)
      dmy.scale.set(0.07, 0.12, len)
      dmy.updateMatrix()
      ri.setMatrixAt(i * 2 + k, dmy.matrix)
    }
  })
  g.add(pi, ri)
  // trough
  if (hasArt('trough')) {
    const t = new THREE.Group()
    t.position.set(L.TROUGH.x, 0, L.TROUGH.z + 0.3)
    t.add(sprite('trough', fit('trough', 2.3), { shadow: true }))
    g.add(t)
    return g
  }
  const t = new THREE.Group()
  t.position.set(L.TROUGH.x, 0, L.TROUGH.z)
  t.add(m(G.box(), mat(0x8a5a36), [0, 0.3, 0], [2.2, 0.45, 0.7]))
  t.add(m(G.box(), mat(0x5a3a22), [0, 0.5, 0], [2.0, 0.06, 0.5], [0, 0, 0], false))
  t.userData.hay = m(G.box(), mat(0xe2c25a, { rough: 1 }), [0, 0.52, 0], [1.9, 0.1, 0.45], [0, 0, 0], false)
  t.add(t.userData.hay)
  g.add(t)
  return g
}

function stripeTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 16
  const x = c.getContext('2d')
  for (let i = 0; i < 8; i++) {
    x.fillStyle = i % 2 ? '#fff6ea' : '#d9483b'
    x.fillRect(i * 16, 0, 16, 16)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function signTexture(text) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 80
  const x = c.getContext('2d')
  x.fillStyle = '#7a4b2a'
  x.fillRect(0, 0, 256, 80)
  x.strokeStyle = '#f2e4c8'
  x.lineWidth = 6
  x.strokeRect(6, 6, 244, 68)
  x.fillStyle = '#fff6ea'
  x.font = 'bold 40px system-ui, sans-serif'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(text, 128, 42)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function buildShop() {
  const g = new THREE.Group()
  g.position.set(L.SHOP.x, 0, L.SHOP.z)
  const wood = mat(0xa8774a, { rough: 0.85 })
  g.add(m(G.box(), wood, [0, 0.55, 0], [3.6, 1.1, 0.9]))
  g.add(m(G.box(), mat(0x8a5a36), [0, 1.13, 0], [3.8, 0.08, 1.05]))
  for (const [px, pz] of [[-1.8, 0.4], [1.8, 0.4], [-1.8, -0.9], [1.8, -0.9]]) g.add(m(G.cyl(6), wood, [px, 1.4, pz], [0.12, 2.8, 0.12]))
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 2.0), [mat(0xd9483b), mat(0xd9483b), new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.8 }), mat(0xd9483b), mat(0xd9483b), mat(0xd9483b)])
  awning.position.set(0, 2.9, -0.25)
  awning.rotation.x = 0.22
  awning.castShadow = true
  g.add(awning)
  // scalloped edge
  for (let i = 0; i < 9; i++) g.add(m(G.cone(8), mat(i % 2 ? 0xfff6ea : 0xd9483b), [-1.9 + i * 0.475, 2.58, 0.8], [0.5, 0.25, 0.06], [Math.PI, 0, 0], false))
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.56), new THREE.MeshStandardMaterial({ map: signTexture('SHOP · ร้าน'), roughness: 0.8 }))
  sign.position.set(0, 3.35, 0.65)
  g.add(sign)
  // produce crates on the counter
  const crops = ['tomato', 'carrot', 'pumpkin', 'corn']
  crops.forEach((c, i) => {
    const cx = -1.3 + i * 0.87
    g.add(m(G.box(), mat(0xc79a62), [cx, 1.27, 0.05], [0.75, 0.22, 0.6]))
    for (let k = 0; k < (c === 'pumpkin' ? 1 : 3); k++) {
      const p = makeProduce(c)
      p.position.set(cx + (k - 1) * 0.2, 1.3, 0.05 + (k % 2) * 0.1)
      p.scale.setScalar(c === 'pumpkin' ? 0.75 : 0.7)
      g.add(p)
    }
  })
  // a seed-bag rack
  for (let k = 0; k < 5; k++) g.add(m(G.rbox(0.05), mat([0x7cc04f, 0xffd166, 0xef7f1a, 0xe2283b, 0xb197fc][k]), [-1.6 + k * 0.8, 0.5, 0.47], [0.4, 0.5, 0.06]))
  return g
}

function buildBin() {
  const g = new THREE.Group()
  g.position.set(L.BIN.x, 0, L.BIN.z)
  const wood = mat(0xa0703f, { rough: 0.9 })
  g.add(m(G.box(), wood, [0, 0.4, 0], [1.2, 0.8, 0.8]))
  for (let k = 0; k < 3; k++) g.add(m(G.box(), mat(0x7a5232), [0, 0.15 + k * 0.27, 0.41], [1.22, 0.04, 0.02], [0, 0, 0], false))
  g.add(m(G.box(), mat(0x8a5a36), [0, 0.92, -0.2], [1.25, 0.08, 0.85], [-0.5, 0, 0]))
  g.add(m(G.cyl(6), mat(0x5a4a3a), [0.5, 1.2, -0.3], [0.04, 0.8, 0.04]))
  const flag = m(G.box(), mat(0x3d9be0), [0.7, 1.45, -0.3], [0.4, 0.26, 0.02], [0, 0, 0], false)
  g.add(flag)
  return g
}
