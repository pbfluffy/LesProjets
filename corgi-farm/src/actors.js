// Painted characters: Pumba and the farm animals as 2.5D sprites. Each one is a
// group the game moves around (never rotates: the picture already shows the
// facing) plus a soft contact shadow. Frames come from src/art; a missing frame
// falls back to the nearest one that exists, so the game runs while Codex is
// still painting the rest.
import * as THREE from 'three'
import { sprite, setPicture, setFlip, hasArt, blobShadow } from './sprites.js'

// metres per picture pixel, per family (frames of one subject share one scale)
// The hero is drawn larger than life (nose to tail ~1.6 m) so Pumba reads on a phone.
const CORGI_M = 1.6 / 471
// Animals are scaled up with Pumba (x1.3) so a cow stays about 1.5x his length.
const ANIMAL_M = { chicken: 0.0024, duck: 0.0024, sheep: 0.0034, goat: 0.0034, cow: 0.0044 }

const pick = (...names) => names.find(hasArt) || names[names.length - 1]

/** Which way a heading (radians, 0 = +z = toward the camera) shows: front, back or side (+flip). */
function facing(heading) {
  const dx = Math.sin(heading)
  const dz = Math.cos(heading)
  if (Math.abs(dx) > Math.abs(dz) * 0.85) return { dir: 'side', flip: dx < 0 }
  return { dir: dz > 0 ? 'front' : 'back', flip: false }
}

export function paintedCorgiReady() {
  return hasArt('corgi-idle-side') && hasArt('corgi-idle-front') && hasArt('corgi-idle-back')
}

export function makePaintedCorgi() {
  const obj = new THREE.Group()
  const spr = sprite('corgi-idle-front', CORGI_M)
  obj.add(spr, blobShadow(0.55))
  // The old model carried its tool in its mouth; the painted Pumba keeps the
  // tool in the hotbar only, but setTool() still expects a holder.
  obj.userData.holder = new THREE.Group()
  let phase = 0
  let last = ''
  return {
    obj,
    /** speed m/s, heading radians, act 0..1 (the "work" pose while > 0) */
    update(dt, speed, heading, act) {
      const { dir, flip } = facing(heading)
      let name
      if (act > 0.15) name = pick(`corgi-act-${dir}`, `corgi-idle-${dir}`)
      else if (speed > 0.3) {
        phase += dt * (4 + speed * 1.6)
        const f = Math.floor(phase) % 4 // idle, step 1, idle, step 2
        name = f === 1 ? pick(`corgi-walk-${dir}-1`, `corgi-idle-${dir}`) : f === 3 ? pick(`corgi-walk-${dir}-2`, `corgi-idle-${dir}`) : `corgi-idle-${dir}`
      } else {
        phase = 0
        name = `corgi-idle-${dir}`
      }
      if (name !== last) {
        setPicture(spr, name)
        last = name
      }
      setFlip(spr, flip)
      // a little hop while walking, a dip while working: the frames are few, motion fills in
      const hop = speed > 0.3 ? Math.abs(Math.sin(phase * Math.PI)) * 0.05 : 0
      spr.position.y = hop
      spr.scale.y = act > 0 ? 1 - Math.sin(act * Math.PI) * 0.06 : 1
    },
  }
}

export function paintedAnimalReady(kind) {
  return hasArt(`${kind}-idle`)
}

export function makePaintedAnimal(kind) {
  const obj = new THREE.Group()
  const spr = sprite(`${kind}-idle`, ANIMAL_M[kind] || 0.0025)
  const r = { chicken: 0.3, duck: 0.3, sheep: 0.6, goat: 0.55, cow: 0.9 }[kind] || 0.5
  obj.add(spr, blobShadow(r))
  let phase = Math.random() * 4
  let last = ''
  let flip = Math.random() < 0.5
  const graze = Math.random() * 10
  return {
    obj,
    /** dx: last horizontal movement (sign picks the facing), speed m/s */
    update(dt, speed, dx, time) {
      if (Math.abs(dx) > 1e-4) flip = dx < 0
      let name = `${kind}-idle`
      if (speed > 0.05) {
        phase += dt * (3 + speed * 4)
        const f = Math.floor(phase) % 4
        if (f === 1) name = pick(`${kind}-walk-1`, name)
        else if (f === 3) name = pick(`${kind}-walk-2`, name)
      }
      if (name !== last) {
        setPicture(spr, name)
        last = name
      }
      setFlip(spr, flip)
      // standing still: breathe; walking: bob
      spr.position.y = speed > 0.05 ? Math.abs(Math.sin(phase * Math.PI)) * 0.03 : 0
      spr.scale.y = speed > 0.05 ? 1 : 1 + Math.sin(time * 2 + graze) * 0.015
    },
  }
}
