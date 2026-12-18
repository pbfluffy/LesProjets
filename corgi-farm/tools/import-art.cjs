// Copy Codex's finished pictures into src/art/ and merge their measurements.
//
//   node tools/import-art.cjs [C:\Temp\CorgiArt\out]
//
// Codex writes each brief section to <out>/<section>/ (PNG + WebP sprites, JPG
// textures, meta.json). The game loads only the WebP sprites and the JPG
// textures; the PNGs stay in the Codex folder as masters. Later sections win
// when two define the same name (a redo section overrides the original).
const fs = require('fs')
const path = require('path')

const src = process.argv[2] || 'C:\\Temp\\CorgiArt\\out'
const dst = path.join(__dirname, '..', 'src', 'art')
fs.mkdirSync(dst, { recursive: true })

const metaPath = path.join(dst, 'meta.json')
const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : {}
let copied = 0
const missing = []
for (const section of fs.readdirSync(src).sort()) {
  const dir = path.join(src, section)
  const mp = path.join(dir, 'meta.json')
  if (!fs.statSync(dir).isDirectory() || !fs.existsSync(mp)) continue
  const m = JSON.parse(fs.readFileSync(mp, 'utf8'))
  for (const [name, entry] of Object.entries(m)) {
    const file = entry.tiles ? name + '.jpg' : name + '.webp'
    const from = path.join(dir, file)
    if (!fs.existsSync(from)) {
      missing.push(section + '/' + file)
      continue
    }
    fs.copyFileSync(from, path.join(dst, file))
    meta[name] = entry
    copied++
  }
}
const sorted = Object.fromEntries(Object.keys(meta).sort().map((k) => [k, meta[k]]))
fs.writeFileSync(metaPath, JSON.stringify(sorted, null, 1) + '\n')
console.log(`copied ${copied} pictures, ${Object.keys(meta).length} in meta.json`)
if (missing.length) console.log('MISSING:', missing.join(', '))
