// Reassemble the original unmodified 1080p MP4, stored in Git-sized parts.
// Run before local HTTP serving, CI or Vercel static build. The checksum
// protects against missing, reordered or accidentally changed fragments.
import { createHash } from 'node:crypto';
import { readFile, writeFile, rename, rm } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const output = new URL('help/ovacare-walkthrough.mp4', root);
const tmp = new URL('help/ovacare-walkthrough.mp4.tmp', root);
const expectedHash = 'a150c159d4abb7ca95e6660170272f955f01141c00db217237be15a83c6ff9ee';
const expectedBytes = 25196791;
const valid = (bytes) => bytes.length === expectedBytes &&
  createHash('sha256').update(bytes).digest('hex') === expectedHash;
const current = await readFile(output).catch(e => {
  if (e.code === 'ENOENT') return null;
  throw e;
});
if (current && valid(current)) {
  console.log('Walkthrough MP4 already verified.');
} else {
  const parts = await Promise.all(Array.from({length: 5}, (_, i) =>
    readFile(new URL('help-source/walkthrough/part-' + String(i).padStart(2, '0'), root))));
  const bytes = Buffer.concat(parts);
  if (!valid(bytes)) throw new Error('Walkthrough MP4 checksum/size mismatch.');
  try {
    await writeFile(tmp, bytes);
    await rename(tmp, output);
  } finally {
    await rm(tmp, {force: true});
  }
  console.log('Reconstructed and verified the original 1080p walkthrough MP4.');
}
