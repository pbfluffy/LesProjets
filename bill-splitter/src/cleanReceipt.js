// Makes a photographed receipt easier to read: crops to the paper, evens out shadows, darkens faint print.
// Runs on the phone each time the viewer opens; the clear version is never stored or uploaded, so the photo that was
// taken stays the record and is one tap away.

const CELL = 8 // the paper is searched for in a copy this many times smaller

// Box average, one pass per axis.
function boxBlur(src, w, h, r) {
  const pass = (a, n, lines, step, stride) => {
    const out = new Float32Array(a.length)
    for (let l = 0; l < lines; l++) {
      const base = l * stride
      let sum = 0
      let count = 0
      for (let i = 0; i < Math.min(r, n); i++) { sum += a[base + i * step]; count++ }
      for (let i = 0; i < n; i++) {
        if (i + r < n) { sum += a[base + (i + r) * step]; count++ }
        if (i - r - 1 >= 0) { sum -= a[base + (i - r - 1) * step]; count-- }
        out[base + i * step] = sum / count
      }
    }
    return out
  }
  return pass(pass(src, w, h, 1, w), h, w, w, 1)
}

// Brightest (or darkest) value within r on each axis.
function extreme(src, w, h, r, brightest) {
  const pass = (a, n, lines, step, stride) => {
    const out = new Float32Array(a.length)
    for (let l = 0; l < lines; l++) {
      const base = l * stride
      for (let i = 0; i < n; i++) {
        let v = a[base + i * step]
        for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) {
          const o = a[base + j * step]
          if (brightest ? o > v : o < v) v = o
        }
        out[base + i * step] = v
      }
    }
    return out
  }
  return pass(pass(src, w, h, 1, w), h, w, w, 1)
}

// "Closing": fills in marks narrower than about 2r with the paper around them, but keeps the edge of a shadow where it is.
const closing = (a, w, h, r) => extreme(extreme(a, w, h, r, true), w, h, r, false)

function shrink(src, w, h, f) {
  const sw = Math.floor(w / f)
  const sh = Math.floor(h / f)
  const out = new Float32Array(sw * sh)
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      let sum = 0
      for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) sum += src[(y * f + j) * w + x * f + i]
      out[y * sw + x] = sum / (f * f)
    }
  }
  return { a: out, w: sw, h: sh }
}

// Reads a small copy at full-size coordinates, smoothly.
function sample(s, f, x, y) {
  const fx = Math.min(Math.max((x + 0.5) / f - 0.5, 0), s.w - 1)
  const fy = Math.min(Math.max((y + 0.5) / f - 0.5, 0), s.h - 1)
  const i = Math.min(fx | 0, s.w - 2)
  const j = Math.min(fy | 0, s.h - 2)
  const a = fx - i
  const b = fy - j
  const k = j * s.w + i
  return (s.a[k] * (1 - a) + s.a[k + 1] * a) * (1 - b) + (s.a[k + s.w] * (1 - a) + s.a[k + s.w + 1] * a) * b
}

// The brightness that best splits the picture into dark and light (Otsu).
function splitLevel(a) {
  const hist = new Array(256).fill(0)
  a.forEach((v) => hist[v | 0]++)
  const total = hist.reduce((s, c, i) => s + c * i, 0)
  let count = 0
  let sum = 0
  let best = -1
  let level = 128
  for (let i = 0; i < 255; i++) {
    count += hist[i]
    sum += i * hist[i]
    if (!count || count === a.length) continue
    const d = sum / count - (total - sum) / (a.length - count)
    const v = count * (a.length - count) * d * d
    if (v > best) { best = v; level = i }
  }
  return level
}

// The paper: the largest light area. Returns its box and a soft mask, or null when nothing looks like a receipt.
function findPaper(gray, w, h) {
  const s = shrink(gray, w, h, CELL)
  s.a = closing(s.a, s.w, s.h, 1) // so rows of print don't cut the paper into strips
  const level = splitLevel(s.a)
  // Paper on a darker table is several times brighter than it. A smaller step can just as well be a shadow across a
  // receipt that fills the photo, or a pale table: cropping there would cut off part of the bill, so keep it all.
  let light = 0
  let dark = 0
  let lights = 0
  s.a.forEach((v) => { if (v > level) { light += v; lights++ } else dark += v })
  const step = (light / Math.max(1, lights)) / Math.max(1, dark / Math.max(1, s.a.length - lights))
  if (step < 2.2) return { x0: 0, y0: 0, x1: w, y1: h, mask: { a: new Float32Array(s.a.length).fill(1), w: s.w, h: s.h } }
  const seen = new Uint8Array(s.a.length)
  let area = []
  for (let k = 0; k < s.a.length; k++) {
    if (seen[k] || s.a[k] <= level) continue
    const queue = [k]
    seen[k] = 1
    for (let n = 0; n < queue.length; n++) {
      const c = queue[n]
      const x = c % s.w
      for (const m of [x > 0 ? c - 1 : -1, x < s.w - 1 ? c + 1 : -1, c - s.w, c + s.w]) {
        if (m >= 0 && m < seen.length && !seen[m] && s.a[m] > level) { seen[m] = 1; queue.push(m) }
      }
    }
    if (queue.length > area.length) area = queue
  }
  if (area.length < seen.length * 0.08) return null
  // Dark marks inside the paper (logos, stamps) belong to it: only what can be reached from the photo's edge is table.
  const paperAt = new Uint8Array(seen.length)
  area.forEach((c) => { paperAt[c] = 1 })
  const table = new Uint8Array(seen.length)
  const walk = []
  const visit = (c) => { if (!paperAt[c] && !table[c]) { table[c] = 1; walk.push(c) } }
  for (let x = 0; x < s.w; x++) { visit(x); visit((s.h - 1) * s.w + x) }
  for (let y = 0; y < s.h; y++) { visit(y * s.w); visit(y * s.w + s.w - 1) }
  for (let n = 0; n < walk.length; n++) {
    const c = walk[n]
    if (c % s.w > 0) visit(c - 1)
    if (c % s.w < s.w - 1) visit(c + 1)
    if (c >= s.w) visit(c - s.w)
    if (c < seen.length - s.w) visit(c + s.w)
  }
  // Then drop streaks of glare that touch the paper: anything much narrower than a receipt.
  const thin = Math.round(Math.sqrt(area.length) / 9)
  const solid = Float32Array.from(table, (v) => 1 - v)
  const mask = extreme(extreme(solid, s.w, s.h, thin, false), s.w, s.h, thin, true)
  area = []
  mask.forEach((v, c) => { if (v) area.push(c) })
  if (area.length < seen.length * 0.08) return null
  // Rows and columns that are mostly paper, so a streak of glare touching the edge doesn't widen the crop.
  const rows = new Array(s.h).fill(0)
  const cols = new Array(s.w).fill(0)
  area.forEach((c) => { rows[Math.floor(c / s.w)]++; cols[c % s.w]++ })
  const span = (counts) => {
    const min = Math.max(...counts) * 0.2
    return [counts.findIndex((v) => v > min), counts.length - [...counts].reverse().findIndex((v) => v > min)]
  }
  const [y0, y1] = span(rows)
  const [x0, x1] = span(cols)
  if (area.length < (x1 - x0) * (y1 - y0) * 0.45) return null // ragged: not a sheet of paper
  const pad = 1
  const right = x1 + pad >= s.w ? w : (x1 + pad) * CELL
  const bottom = y1 + pad >= s.h ? h : (y1 + pad) * CELL
  return {
    x0: Math.max(0, x0 - pad) * CELL, y0: Math.max(0, y0 - pad) * CELL, x1: right, y1: bottom,
    mask: { a: boxBlur(mask, s.w, s.h, 1), w: s.w, h: s.h },
  }
}

// RGBA pixels in, a smaller clear picture out ({ data, w, h }), or null when no paper was found.
export function cleanPixels(rgba, w, h) {
  const raw = new Float32Array(w * h)
  for (let i = 0; i < raw.length; i++) raw[i] = rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11
  const paper = findPaper(raw, w, h)
  if (!paper) return null
  const ink = boxBlur(raw, w, h, 1) // joins the dots of thermal and dot-matrix print
  const F = 4
  const small = shrink(raw, w, h, F)
  const r = Math.max(2, Math.round(Math.max(w, h) / F / 80))
  // How bright blank paper is at each spot. Solid black areas wider than a letter would count as "paper" too and be
  // washed out, so it never drops below half of the brightness further around.
  const near = closing(small.a, small.w, small.h, r)
  const wide = closing(small.a, small.w, small.h, r * 6)
  const block = near.map((v, i) => (v < wide[i] * 0.55 ? 1 : 0))
  for (let i = 0; i < near.length; i++) near[i] = Math.max(near[i], wide[i] * 0.5, 1)
  const light = { a: boxBlur(near, small.w, small.h, 1), w: small.w, h: small.h }
  // How dark the print really is, compared with the paper: faint print is stretched further than bold print.
  const tones = new Array(101).fill(0)
  let samples = 0
  let blocks = 0
  for (let y = paper.y0; y < paper.y1; y += 2) {
    for (let x = paper.x0; x < paper.x1; x += 2) {
      if (sample(paper.mask, CELL, x, y) < 0.95) continue
      if (sample({ a: block, w: small.w, h: small.h }, F, x, y) > 0) { blocks++; continue } // a logo says nothing about the print
      tones[Math.min(100, Math.round((ink[y * w + x] / sample(light, F, x, y)) * 100))]++
      samples++
    }
  }
  const share = (upTo) => tones.slice(0, upTo + 1).reduce((s, c) => s + c, 0) / Math.max(1, samples)
  if (share(75) > 0.3 || blocks > samples * 0.4) return null // too much dark for a receipt: a menu photo, a dark screen, a view
  let black = 40
  while (black < 82 && share(black) < 0.025) black++
  // Everything lighter than the paper's own grain becomes white. A smooth or blurry photo has little grain, so there the
  // faintest print is kept too.
  let middle = black
  while (middle < 100 && share(middle) < 0.5) middle++
  let upper = middle
  while (upper < 100 && share(upper) < 0.9) upper++
  const white = Math.min(97, Math.max(black + 10, 88, middle - (upper - middle + 1) * 1.5))
  const cw = paper.x1 - paper.x0
  const ch = paper.y1 - paper.y0
  const data = new Uint8ClampedArray(cw * ch * 4)
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const px = x + paper.x0
      const py = y + paper.y0
      const k = py * w + px
      const clear = Math.min(255, Math.max(0, ((ink[k] / sample(light, F, px, py)) * 100 - black) / (white - black) * 255))
      // Outside the paper the photo stays as it was: a wrong guess about the edge must never hide part of a bill.
      const m = sample(paper.mask, CELL, px, py)
      const v = clear * m + raw[k] * (1 - m)
      const o = (y * cw + x) * 4
      data[o] = data[o + 1] = data[o + 2] = v
      data[o + 3] = 255
    }
  }
  return { data, w: cw, h: ch }
}

let last = null // opening the same photo again shouldn't redo the work

// An image source in, a clearer one out; null when there is no paper to find (then the photo itself is shown).
export async function cleanReceipt(src) {
  if (last?.src === src) return last.out
  const img = await new Promise((resolve, reject) => {
    const i = new Image()
    i.onload = () => resolve(i)
    i.onerror = () => reject(new Error('Could not load image'))
    i.src = src
  })
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)
  const clean = cleanPixels(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
  let out = null
  if (clean) {
    canvas.width = clean.w
    canvas.height = clean.h
    ctx.putImageData(new ImageData(clean.data, clean.w, clean.h), 0, 0)
    out = canvas.toDataURL('image/jpeg', 0.85)
  }
  last = { src, out }
  return out
}
