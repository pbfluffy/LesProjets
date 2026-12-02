// Usage: node review.cjs REVIEW.json NEW.html
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const sharp = require('sharp');

const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const percent = value => Number.isFinite(value) && value >= 0 && value <= 100;

async function main() {
  const [config, output] = process.argv.slice(2);
  assert(config && output, 'See usage comment.');
  const { title, rows } = JSON.parse(await fs.readFile(config, 'utf8'));
  assert(Array.isArray(rows) && rows.length, 'Provide rows with one or more cells.');
  const inputDir = path.dirname(path.resolve(config));
  const outputDir = path.dirname(path.resolve(output));
  const sourcePath = file => path.resolve(inputDir, file);
  function imageSrc(file) {
    const absolute = sourcePath(file);
    const relative = path.relative(outputDir, absolute);
    return path.isAbsolute(relative) ? pathToFileURL(absolute).href : relative.split(path.sep).map(encodeURIComponent).join('/');
  }
  const img = (file, label) => `<img src="${escape(imageSrc(file))}" alt="${escape(label)}">`;

  async function cellHtml(cell) {
    const { file, label = path.basename(file), overlay, crop, feet, markers, ground } = cell;
    const { width, height } = await sharp(sourcePath(file)).metadata();
    if (overlay) {
      const layer = await sharp(sourcePath(overlay)).metadata();
      assert(layer.width === width && layer.height === height, `Overlay dimensions differ for ${label}.`);
    }
    const images = img(file, label) + (overlay ? img(overlay, 'Armor layer') : '');
    let guides = '';
    if (feet !== undefined) {
      assert(percent(feet), 'Feet line must be a percentage.');
      guides += `<span class="center"></span><span class="feet" style="top:${feet}%"></span>`;
    }
    if (ground !== undefined) {
      assert(percent(ground), 'Ground boundary must be a percentage.');
      guides += `<span class="ground" style="top:${ground}%"></span>`;
    }
    if (markers) {
      assert(markers.length === 6, 'Provide five signpost sites and one tower site.');
      guides += markers.map(([x, y], i) => {
        assert(percent(x) && percent(y), 'Marker coordinates must be percentages.');
        return `<span class="marker" style="left:${x}%;top:${y}%" title="${x}%, ${y}%">${i === 5 ? 'T' : i + 1}</span>`;
      }).join('');
    }
    let detail = '';
    if (crop) {
      const [x, y, w, h] = crop;
      assert(crop.length === 4 && crop.every(Number.isSafeInteger) && x >= 0 && y >= 0 && w > 0 && h > 0
        && x + w <= width && y + h <= height, `Invalid crop for ${label}.`);
      detail = `<div class="zoom"><div class="frame" style="width:${w * 4}px;height:${h * 4}px">
        <div class="zoom-source" style="width:${width * 4}px;height:${height * 4}px;left:${-x * 4}px;top:${-y * 4}px">${images}</div></div></div>`;
    }
    return `<figure><div class="frame" style="aspect-ratio:${width}/${height}">${images}${guides}</div>
      <figcaption>${escape(label)} · ${width}×${height}</figcaption>${detail}</figure>`;
  }

  const sections = [];
  let cells = 0;
  for (const row of rows) {
    const background = row.background ?? 'light';
    assert(['dark', 'light', 'checker'].includes(background) && row.cells.length, 'Use light, dark, or checker and provide cells.');
    const figures = await Promise.all(row.cells.map(cellHtml));
    cells += figures.length;
    sections.push(`<section><h2>${escape(row.title)}</h2><div class="strip ${background}">${figures.join('')}</div></section>`);
  }
  const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${escape(title)}</title>
<style>
  body {margin:1rem;font:16px system-ui;color:#1b2836;background:#f0f1ef}
  .strip {display:flex;overflow:auto;gap:.8rem;padding-bottom:.5rem}
  figure {margin:0;flex:0 0 clamp(240px,30vw,520px);min-width:0}
  .frame {position:relative;overflow:hidden;background:#fff7e8}
  .dark .frame {background:#162131}
  .checker .frame {background:repeating-conic-gradient(#fff 0% 25%,#c6c6c6 0% 50%) 0 0/16px 16px}
  .frame img {position:absolute;inset:0;width:100%;height:100%;display:block}
  .center,.feet,.ground {position:absolute;pointer-events:none}
  .center {inset:0 auto 0 50%;border-left:1px dashed #28b6d0}
  .feet {inset:auto 0;border-top:1px dashed #e67b38}
  .ground {inset:auto 0 0;background:#42dcb650;border-top:1px dashed #23a282}
  .marker {position:absolute;transform:translate(-50%,-50%);border:1px solid white;
    background:#132539bc;color:white;border-radius:50%;text-align:center;width:1.3rem;line-height:1.3rem}
  .zoom {overflow:auto}.zoom-source {position:absolute;image-rendering:pixelated}
</style>
<h1>${escape(title)}</h1>
${sections.join('\n')}
</html>`;
  await fs.writeFile(output, html, { flag: 'wx' });
  console.log(`Wrote ${rows.length} review rows with ${cells} cells.`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
