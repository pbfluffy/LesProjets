// Usage: node export-webp.cjs MASTER.png NEW.webp
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const sharp = require('sharp');

const rgba = input => sharp(input).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });

async function main() {
  const [source, output] = process.argv.slice(2);
  assert(process.argv.length === 4 && /\.png$/i.test(source) && /\.webp$/i.test(output), 'See usage comment.');
  const original = sharp(source);
  const metadata = await original.metadata();
  assert(metadata.format === 'png' && metadata.hasAlpha, 'Use an alpha-bearing PNG master.');
  const webp = await original.webp({ quality: 92, alphaQuality: 100 }).toBuffer();
  const [base, decoded] = await Promise.all([rgba(source), rgba(webp)]);
  const { width, height } = base.info;
  assert.equal(decoded.info.width, width);
  assert.equal(decoded.info.height, height);
  let changedAlpha = 0;
  let changedRgb = 0;
  for (let i = 0; i < base.data.length; i += 4) {
    if (base.data[i + 3] !== decoded.data[i + 3]) changedAlpha++;
    if (base.data.readUInt32LE(i) % 0x1000000 !== decoded.data.readUInt32LE(i) % 0x1000000) changedRgb++;
  }
  assert.equal(changedAlpha, 0, 'WebP round trip changed alpha.');
  await fs.writeFile(output, webp, { flag: 'wx' });
  console.log(JSON.stringify({ width, height, changedAlpha, changedRgb, bytes: webp.length }));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
