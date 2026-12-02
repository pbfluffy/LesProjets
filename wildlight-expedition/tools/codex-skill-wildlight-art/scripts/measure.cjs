// Usage: node measure.cjs sprite IMAGE [FEET_Y_FRACTION] | sequence LANDMARKS.json
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const sharp = require('sharp');

async function measureSprite(file, feetY) {
  assert(feetY > 0 && feetY <= 1, 'Feet Y must be a fraction in (0,1].');
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const baseline = height * feetY;
  let left = width, top = height, right = -1, bottom = -1, partialAlpha = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * channels + channels - 1];
      if (alpha === 0) continue;
      if (alpha < 255) partialAlpha++;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  assert(right >= 0, 'Image is fully transparent.');
  const margins = [left, top, width - right - 1, height - bottom - 1];
  return { width, height, expectedFeet: [width / 2, baseline],
    alphaBounds: [left, top, right + 1, bottom + 1], margins, partialAlpha };
}

const round = value => Number(value.toFixed(3));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const isPoint = point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);

async function measureSequence(file) {
  const frames = JSON.parse(await fs.readFile(file, 'utf8'));
  assert(Array.isArray(frames) && frames.length >= 2, 'Provide at least two ordered frames.');
  const tracks = ['dominant', 'support', 'tip'];
  const poses = frames.map(frame => {
    for (const key of ['feet', 'guard', 'pommel', ...tracks]) assert(isPoint(frame[key]), `Missing ${key} for ${frame.pose}`);
    const scale = frame.drawnScale ?? 1;
    assert(frame.pose && scale > 0 && frame.headWidth > 0, 'Supply a pose, positive headWidth, and optional positive drawnScale.');
    const normalize = point => point.map((value, axis) => (value - frame.feet[axis]) / scale);
    const angle = Math.atan2(frame.guard[1] - frame.tip[1], frame.tip[0] - frame.guard[0]) * 180 / Math.PI;
    return {
      pose: frame.pose, drawnScale: scale, runtimeScale: round(1 / scale), headWidth: frame.headWidth,
      normalizedHeadWidth: round(frame.headWidth / scale), bladeAngle: round(angle),
      pommelToFists: [frame.dominant, frame.support].map(point => round(distance(frame.pommel, point))),
      points: Object.fromEntries(tracks.map(key => [key, normalize(frame[key])]))
    };
  });
  const steps = poses.slice(1).map((next, i) => {
    const prev = poses[i];
    const angleStep = (next.bladeAngle - prev.bladeAngle + 540) % 360 - 180;
    return { from: prev.pose, to: next.pose, bladeAngleStep: round(angleStep),
      distance: Object.fromEntries(tracks.map(key => [key, distance(prev.points[key], next.points[key])])) };
  });
  const totals = Object.fromEntries(tracks.map(key => [key, steps.reduce((sum, step) => sum + step.distance[key], 0)]));
  for (const step of steps) {
    step.overQuarter = tracks.filter(key => step.distance[key] > totals[key] / 4);
    for (const key of tracks) step.distance[key] = round(step.distance[key]);
  }
  return { poses, totals: Object.fromEntries(tracks.map(key => [key, round(totals[key])])), steps };
}

async function main() {
  const [mode, file, feetY = '0.97461'] = process.argv.slice(2);
  assert(file && ['sprite', 'sequence'].includes(mode), 'See usage comment.');
  const stats = mode === 'sprite' ? await measureSprite(file, Number(feetY)) : await measureSequence(file);
  console.log(JSON.stringify(stats, null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
