// Where everything sits on the farm (1 unit = 1 m, y up, the camera looks
// toward -z). Shared by the scene builder, collisions and interaction checks.
import { FIELD_W, FIELD_H } from './state.js'

export const FIELD = { x0: -9, z0: -6 } // plot 0 is the north-west corner

export function plotCenter(i) {
  return { x: FIELD.x0 + (i % FIELD_W) + 0.5, z: FIELD.z0 + Math.floor(i / FIELD_W) + 0.5 }
}

export function plotAt(x, z) {
  const c = Math.floor(x - FIELD.x0)
  const r = Math.floor(z - FIELD.z0)
  if (c < 0 || r < 0 || c >= FIELD_W || r >= FIELD_H) return -1
  return r * FIELD_W + c
}

export const HOUSE = { x: -8, z: -14, w: 7, d: 5 }
export const DOOR = { x: HOUSE.x, z: HOUSE.z + HOUSE.d / 2 + 0.9 }
export const BARN = { x: 11, z: -15.5, w: 7, d: 5 }
export const SILO = { x: 16.4, z: -15.5, r: 1.3 }
export const PEN = { x0: 5, x1: 17, z0: -11, z1: 3, gateZ0: -5, gateZ1: -2.6 }
export const TROUGH = { x: 11, z: -10.2 }
export const POND = { x: -13, z: 7, r: 3.4 }
export const BIN = { x: 2.6, z: -5.2 }
// The stall sits between the house and the barn and faces +z, toward the camera.
export const SHOP = { x: 1.5, z: -15 }
export const SHOP_SPOT = { x: SHOP.x, z: SHOP.z + 1.6 }
export const BOUNDS = { x0: -21, x1: 21, z0: -21, z1: 18 }
export const SPAWN = { x: DOOR.x, z: DOOR.z + 0.6 }

export const LANTERNS = [
  { x: -4.6, z: -10.6 },
  { x: -1.5, z: -9 },
  { x: 3.8, z: -12.8 },
  { x: -9.1, z: 3.6 },
]

// Dirt paths, as polylines.
export const PATHS = [
  [[DOOR.x, DOOR.z - 0.5], [DOOR.x, -8], [4, -8], [4, -3.8], [PEN.x0 + 0.8, -3.8]],
  [[SHOP.x, -8], [SHOP.x, SHOP.z + 1.2]],
  [[4, -3.8], [4, 6]],
  [[-10.2, -8], [-10.2, 2.5], [-11.6, 4]],
]

export function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax
  const dz = bz - az
  const len2 = dx * dx + dz * dz || 1
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2))
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}

export function distToPath(x, z) {
  let d = Infinity
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, distToSeg(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]))
  return d
}

export function inField(x, z, pad = 0) {
  return x > FIELD.x0 - pad && x < FIELD.x0 + FIELD_W + pad && z > FIELD.z0 - pad && z < FIELD.z0 + FIELD_H + pad
}

export function inRect(x, z, cx, cz, w, d, pad = 0) {
  return Math.abs(x - cx) < w / 2 + pad && Math.abs(z - cz) < d / 2 + pad
}

// Places where decoration (grass, flowers, trees) must not go.
export function isBusy(x, z, pad = 0) {
  if (inField(x, z, 0.35 + pad)) return true
  if (distToPath(x, z) < 0.95 + pad) return true
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.2 + pad) return true
  if (inRect(x, z, HOUSE.x, HOUSE.z, HOUSE.w, HOUSE.d, 0.4 + pad)) return true
  if (inRect(x, z, BARN.x, BARN.z, BARN.w, BARN.d, 0.4 + pad)) return true
  if (Math.hypot(x - SILO.x, z - SILO.z) < SILO.r + 0.3 + pad) return true
  if (inRect(x, z, SHOP.x, SHOP.z, 4.4, 2.6, 0.3 + pad)) return true
  if (inRect(x, z, BIN.x, BIN.z, 1.4, 1, 0.2 + pad)) return true
  if (inRect(x, z, TROUGH.x, TROUGH.z, 2.4, 0.9, 0.2 + pad)) return true
  return false
}

// Colliders for the corgi: axis-aligned boxes and circles. Trees add theirs at build time.
export const COLLIDERS = [
  { box: [HOUSE.x - HOUSE.w / 2, HOUSE.x + HOUSE.w / 2, HOUSE.z - HOUSE.d / 2, HOUSE.z + HOUSE.d / 2] },
  { box: [BARN.x - BARN.w / 2, BARN.x + BARN.w / 2, BARN.z - BARN.d / 2, BARN.z + BARN.d / 2] },
  { circle: [SILO.x, SILO.z, SILO.r] },
  { circle: [POND.x, POND.z, POND.r - 0.2] },
  { box: [SHOP.x - 2.1, SHOP.x + 2.1, SHOP.z - 1.2, SHOP.z + 0.75] },
  { box: [BIN.x - 0.6, BIN.x + 0.6, BIN.z - 0.42, BIN.z + 0.42] },
  { box: [TROUGH.x - 1.1, TROUGH.x + 1.1, TROUGH.z - 0.35, TROUGH.z + 0.35] },
  // pen fence (west side has a gate gap)
  { box: [PEN.x0 - 0.1, PEN.x1 + 0.1, PEN.z0 - 0.1, PEN.z0 + 0.1] },
  { box: [PEN.x0 - 0.1, PEN.x1 + 0.1, PEN.z1 - 0.1, PEN.z1 + 0.1] },
  { box: [PEN.x1 - 0.1, PEN.x1 + 0.1, PEN.z0, PEN.z1] },
  { box: [PEN.x0 - 0.1, PEN.x0 + 0.1, PEN.z0, PEN.gateZ0] },
  { box: [PEN.x0 - 0.1, PEN.x0 + 0.1, PEN.gateZ1, PEN.z1] },
  ...LANTERNS.map((l) => ({ circle: [l.x, l.z, 0.2] })),
]
