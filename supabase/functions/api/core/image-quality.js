// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — on-device photo quality check for report scans. Pure, deterministic, no network.
// Warns before upload when a photo is likely to be misread. It never blocks the upload: the user
// decides, and every extracted value still goes through human verification.
export const IMAGE_QUALITY_VERSION = 'img-quality-2026-12-20.1';

/** gray: Uint8Array/Uint8ClampedArray of luminance (0–255), row-major, width*height. */
export function assessImageQuality({ width, height, gray, originalWidth = width, originalHeight = height }) {
  const issues = [];
  const n = width * height;
  if (!n || !gray || gray.length < n) return { ok: false, issues: [{ code: 'unreadable', message: 'The image could not be read. Try another photo or a PDF.' }], metrics: {} };
  let sum = 0, sq = 0;
  for (let i = 0; i < n; i++) { const v = gray[i]; sum += v; sq += v * v; }
  const mean = sum / n, std = Math.sqrt(Math.max(0, sq / n - mean * mean));
  // Focus measure: strength of the strongest edges (99.5th percentile of |Laplacian|). Sharp text keeps
  // steep edges; blur spreads them out. Percentiles make it robust to uneven lighting and paper texture.
  const hist = new Uint32Array(256), lap = new Uint32Array(1021);
  for (let i = 0; i < n; i++) hist[gray[i]]++;
  let m = 0;
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const i = y * width + x;
    lap[Math.abs(gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i])]++; m++;
  }
  const pct = (h, total, q) => { let c = 0; for (let v = 0; v < h.length; v++) { c += h[v]; if (c >= total * q) return v; } return h.length - 1; };
  const range = pct(hist, n, 0.98) - pct(hist, n, 0.02);
  const edge = m ? pct(lap, m, 0.995) : 0;
  const sharpness = edge; // absolute edge strength; sharp print on a phone photo is typically >150
  const shortSide = Math.min(originalWidth, originalHeight);
  if (shortSide < 600) issues.push({ code: 'low_resolution', message: 'The photo is small. Small print may not be readable — move closer or use a higher-quality photo.' });
  if (mean < 70) issues.push({ code: 'too_dark', message: 'The photo looks dark. Use more light and avoid shadows on the paper.' });
  else if (mean > 240 && std < 30) issues.push({ code: 'washed_out', message: 'The photo looks washed out. Avoid glare from flash or a bright window.' });
  if (std < 22 || range < 40) issues.push({ code: 'low_contrast', message: 'Text and background look similar. Make sure the whole report is in view and well lit.' });
  if (sharpness < 60 && range >= 20) issues.push({ code: 'blurry', message: 'The photo may be blurry. Hold the phone steady, tap to focus, and retake if numbers look soft.' });
  return { ok: issues.length === 0, issues, metrics: { mean: Math.round(mean), contrast: Math.round(std), sharpness, range, shortSide } };
}
