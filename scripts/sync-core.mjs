// Copies the shared core modules into the Edge Function bundle (Supabase deploys only
// supabase/functions/**). Run after editing anything in core/. `--check` fails if out of sync.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const src = new URL('../core/', import.meta.url), dst = new URL('../supabase/functions/api/core/', import.meta.url);
const check = process.argv.includes('--check');
const header = '// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.\n';
let drift = [];
for (const f of readdirSync(src).filter((f) => f.endsWith('.js'))) {
  const want = header + readFileSync(new URL(f, src), 'utf8');
  let have = ''; try { have = readFileSync(new URL(f, dst), 'utf8'); } catch {}
  if (have !== want) { drift.push(f); if (!check) writeFileSync(new URL(f, dst), want); }
}
if (check && drift.length) { console.error('core/ and supabase/functions/api/core/ differ: ' + drift.join(', ') + '. Run node scripts/sync-core.mjs'); process.exit(1); }
console.log(check ? 'core in sync' : `synced ${drift.length} file(s)`);
