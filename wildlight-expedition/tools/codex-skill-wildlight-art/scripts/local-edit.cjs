// Usage: node local-edit.cjs crop SRC OUT.png X Y W H | mask SRC POLYGONS.json OUT.png | composite SRC EDIT MASK OUT.png X Y W H | verify SRC RESULT MASK
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const sharp = require('sharp');

const rgba = input => sharp(input).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const save = (file, bytes) => fs.writeFile(file, bytes, { flag: 'wx' });
const dimensions = ({ width, height }) => [width, height];

function region(args, info) {
  const [left, top, width, height] = args.map(Number);
  assert(args.length === 4 && [left, top, width, height].every(Number.isSafeInteger), 'Use integer X Y W H.');
  assert(left >= 0 && top >= 0 && width > 0 && height > 0, 'Invalid crop box.');
  assert(left + width <= info.width && top + height <= info.height, 'Crop exceeds the canvas.');
  return { left, top, width, height };
}

async function loadMask(file, info) {
  const mask = await sharp(file).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual(dimensions(mask.info), dimensions(info), 'Use a full-canvas grayscale mask.');
  assert.equal(mask.info.channels, 1);
  return mask.data;
}

const clamp = n => Math.max(0, Math.min(1, n));

function signedDistance(x, y, polygon) {
  let closest = Infinity;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[j];
    const [bx, by] = polygon[i];
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
    const dx = bx - ax, dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared ? clamp(((x - ax) * dx + (y - ay) * dy) / lengthSquared) : 0;
    closest = Math.min(closest, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return inside ? closest : -closest;
}

async function makeMask(file, output, { width, height }) {
  const { include, protect = [], feather = 1.25 } = JSON.parse(await fs.readFile(file, 'utf8'));
  assert(Array.isArray(include) && include.length && Array.isArray(protect), 'Provide include polygons and optional protect polygons.');
  assert(Number.isFinite(feather) && feather > 0, 'Feather must be positive.');
  for (const polygon of [...include, ...protect]) {
    assert(polygon.length >= 3 && polygon.every(point => Array.isArray(point) && point.length === 2
      && point.every(Number.isFinite)), 'Use polygons of at least three [x,y] vertices.');
  }
  const mask = Buffer.alloc(width * height);
  let maskPixels = 0;
  let featheredPixels = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const included = Math.max(...include.map(polygon => signedDistance(x + 0.5, y + 0.5, polygon)));
      if (included <= 0) continue;
      const clearance = Math.min(included, ...protect.map(polygon => -signedDistance(x + 0.5, y + 0.5, polygon)));
      const weight = Math.round(255 * clamp(clearance / feather));
      mask[y * width + x] = weight;
      if (weight) maskPixels++;
      if (weight > 0 && weight < 255) featheredPixels++;
    }
  }
  assert(maskPixels > 0, 'The edit mask is empty.');
  const bytes = await sharp(mask, { raw: { width, height, channels: 1 } }).toColourspace('b-w').png().toBuffer();
  await save(output, bytes);
  console.log(JSON.stringify({ width, height, maskPixels, featheredPixels }));
}

function difference(base, result, mask) {
  assert.deepEqual(dimensions(result.info), dimensions(base.info), 'Result dimensions differ from the source.');
  let changedInside = 0;
  let changedOutside = 0;
  for (let p = 0; p < mask.length; p++) {
    const offset = p * 4;
    if (base.data.readUInt32LE(offset) === result.data.readUInt32LE(offset)) continue;
    if (mask[p]) changedInside++;
    else changedOutside++;
  }
  return { width: base.info.width, height: base.info.height, changedInside, changedOutside };
}

async function main() {
  const [mode, source, ...args] = process.argv.slice(2);
  assert(source && ['crop', 'mask', 'composite', 'verify'].includes(mode), 'See usage comment.');
  const base = await rgba(source);
  if (mode === 'crop') {
    const [output, ...box] = args;
    const area = region(box, base.info);
    const { width, height } = area;
    const zoom = await sharp(source).extract(area).resize(width * 4, height * 4, { kernel: 'nearest' }).png().toBuffer();
    await save(output, zoom);
    console.log(`Crop ${width}×${height} → ${width * 4}×${height * 4}`);
    return;
  }
  if (mode === 'mask') {
    assert.equal(args.length, 2, 'Provide POLYGONS.json OUT.png.');
    await makeMask(...args, base.info);
    return;
  }
  if (mode === 'verify') {
    assert.equal(args.length, 2, 'Provide RESULT MASK.');
    const [result, mask] = await Promise.all([rgba(args[0]), loadMask(args[1], base.info)]);
    const stats = difference(base, result, mask);
    console.log(JSON.stringify(stats));
    assert.equal(stats.changedOutside, 0, 'Protected pixels changed.');
    return;
  }

  const [edit, maskFile, output, ...box] = args;
  const { left, top, width, height } = region(box, base.info);
  const mask = await loadMask(maskFile, base.info);
  const editInfo = await sharp(edit).metadata();
  assert.deepEqual(dimensions(editInfo), [width * 4, height * 4], 'Register the edit to the original 4× crop first.');
  const patch = await sharp(edit).resize(width, height, { kernel: 'lanczos3' })
    .toColourspace('srgb').ensureAlpha().raw().toBuffer();

  const pixels = Buffer.from(base.data);
  let maskPixels = 0;
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    maskPixels++;
    const x = p % base.info.width - left;
    const y = Math.floor(p / base.info.width) - top;
    assert(x >= 0 && y >= 0 && x < width && y < height, 'Mask extends outside the edit crop.');
    const o = p * 4;
    const i = (y * width + x) * 4;
    const weight = mask[p] / 255;
    const baseAlpha = base.data[o + 3] * (1 - weight);
    const editAlpha = patch[i + 3] * weight;
    const alpha = baseAlpha + editAlpha;
    pixels[o + 3] = Math.round(alpha);
    if (alpha === 0) continue;
    for (let c = 0; c < 3; c++) {
      pixels[o + c] = Math.round((base.data[o + c] * baseAlpha + patch[i + c] * editAlpha) / alpha);
    }
  }
  assert(maskPixels > 0, 'The edit mask is empty.');
  const encoded = await sharp(pixels, { raw: base.info }).png().toBuffer();
  const stats = difference(base, await rgba(encoded), mask);
  assert.equal(stats.changedOutside, 0, 'Protected pixels changed.');
  await save(output, encoded);
  console.log(JSON.stringify({ ...stats, maskPixels }));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
