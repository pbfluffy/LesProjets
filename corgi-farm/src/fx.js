// Little bursts that make actions feel good: dirt puffs, water drops,
// harvest sparkles, floating hearts and text labels.
import * as THREE from 'three'
import { heartTexture } from './models.js'

export function createFx(scene, camera) {
  const parts = []
  const pool = []
  const geo = new THREE.IcosahedronGeometry(0.06, 0)
  const mats = new Map()
  const getMat = (c) => {
    if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15, roughness: 0.8, flatShading: true }))
    return mats.get(c)
  }
  const heartMat = new THREE.SpriteMaterial({ map: heartTexture(), depthWrite: false })
  const sprites = []
  const floaters = []
  const layer = document.getElementById('floaters')

  function spawn(pos, color, n, { spread = 0.6, up = 2.5, grav = 9, size = 1, life = 0.7, glow = false } = {}) {
    for (let i = 0; i < n; i++) {
      const mesh = pool.pop() || new THREE.Mesh(geo)
      mesh.material = getMat(color)
      if (glow) mesh.material.emissiveIntensity = 1.2
      mesh.position.set(pos.x + (Math.random() - 0.5) * 0.3, pos.y + 0.1, pos.z + (Math.random() - 0.5) * 0.3)
      mesh.scale.setScalar(size * (0.6 + Math.random() * 0.8))
      scene.add(mesh)
      parts.push({ mesh, v: new THREE.Vector3((Math.random() - 0.5) * spread * 4, up * (0.6 + Math.random() * 0.6), (Math.random() - 0.5) * spread * 4), grav, life, max: life })
    }
  }

  return {
    dirt: (p) => spawn(p, 0x7a5636, 10, { up: 2.2 }),
    water: (p) => spawn(p, 0x7cc8ff, 12, { up: 1.6, spread: 0.4, size: 0.8 }),
    sparkle: (p, c = 0xffe066) => spawn(p, c, 14, { up: 3.5, grav: 6, life: 0.9, glow: true, size: 0.8 }),
    leaf: (p) => spawn(p, 0x6bb24d, 8, { up: 2 }),
    heart(p) {
      const s = new THREE.Sprite(heartMat.clone()) // own copy: each heart fades on its own
      s.position.set(p.x, p.y + 1.2, p.z)
      s.scale.setScalar(0.5)
      scene.add(s)
      sprites.push({ s, life: 1.2 })
    },
    text(p, text, color = '#fff') {
      const el = document.createElement('div')
      el.className = 'floater'
      el.textContent = text
      el.style.color = color
      layer.appendChild(el)
      floaters.push({ el, p: new THREE.Vector3(p.x, p.y + 1.4, p.z), life: 1.3 })
    },
    update(dt) {
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i]
        q.life -= dt
        q.v.y -= q.grav * dt
        q.mesh.position.addScaledVector(q.v, dt)
        if (q.mesh.position.y < 0.03) {
          q.mesh.position.y = 0.03
          q.v.multiplyScalar(0.5)
        }
        q.mesh.scale.multiplyScalar(1 - dt * 1.2)
        if (q.life <= 0) {
          scene.remove(q.mesh)
          pool.push(q.mesh)
          parts.splice(i, 1)
        }
      }
      for (let i = sprites.length - 1; i >= 0; i--) {
        const h = sprites[i]
        h.life -= dt
        h.s.position.y += dt * 0.9
        h.s.scale.setScalar(0.5 + (1.2 - h.life) * 0.2)
        h.s.material.opacity = Math.min(1, h.life * 2)
        if (h.life <= 0) {
          scene.remove(h.s)
          sprites.splice(i, 1)
        }
      }
      const v = new THREE.Vector3()
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i]
        f.life -= dt
        f.p.y += dt * 0.8
        v.copy(f.p).project(camera)
        f.el.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px)`
        f.el.style.opacity = Math.min(1, f.life * 2)
        if (f.life <= 0) {
          f.el.remove()
          floaters.splice(i, 1)
        }
      }
    },
  }
}
