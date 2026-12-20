import assert from 'node:assert/strict';
import { assessImageQuality } from '../core/image-quality.js';
// Synthetic "document": white page with dark text-like strokes.
function page(w, h, bg = 245, ink = 30) {
  const g = new Uint8Array(w * h).fill(bg);
  for (let y = 20; y < h - 20; y += 14) for (let x = 20; x < w - 20; x++) if ((x * 7 + y) % 11 < 5) { g[y * w + x] = ink; g[(y + 1) * w + x] = ink; g[(y + 2) * w + x] = ink; }
  return g;
}
function blur(g, w, h, r = 4) {
  const out = new Uint8Array(g.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < h && xx >= 0 && xx < w) { s += g[yy * w + xx]; c++; } } out[y * w + x] = s / c; }
  return out;
}
const W = 400, H = 560, sharp = page(W, H);
const good = assessImageQuality({ width: W, height: H, gray: sharp, originalWidth: 1600, originalHeight: 2240 });
assert.equal(good.ok, true, JSON.stringify(good));
const soft = assessImageQuality({ width: W, height: H, gray: blur(sharp, W, H), originalWidth: 1600, originalHeight: 2240 });
assert.ok(soft.issues.some((i) => i.code === 'blurry'), JSON.stringify(soft.metrics));
const dark = assessImageQuality({ width: W, height: H, gray: page(W, H, 50, 10), originalWidth: 1600, originalHeight: 2240 });
assert.ok(dark.issues.some((i) => i.code === 'too_dark'));
const small = assessImageQuality({ width: W, height: H, gray: sharp, originalWidth: 320, originalHeight: 450 });
assert.ok(small.issues.some((i) => i.code === 'low_resolution'));
const blank = assessImageQuality({ width: W, height: H, gray: new Uint8Array(W * H).fill(200), originalWidth: 1600, originalHeight: 2240 });
assert.ok(blank.issues.some((i) => i.code === 'low_contrast'));
assert.equal(assessImageQuality({ width: 0, height: 0, gray: null }).issues[0].code, 'unreadable');
console.log('PASS image-quality: sharp document passes; blurry, dark, small and blank photos are flagged before upload.');
