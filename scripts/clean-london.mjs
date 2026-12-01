// Run after tools/snapshot-london.mjs: show a buyer that data.b@'s feed gives only as an opaque 32-hex identifier as
// "(buyer not named)" (cl-6.security@'s ruling of 1 Dec 2026). Idempotent. Usage: node scripts/clean-london.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const P = 'data/london/contracts-finder.json';
const d = JSON.parse(readFileSync(P, 'utf8')); let n = 0;
for (const x of d.notices || []) if (/^[0-9a-f]{32}$/i.test(x.buyer || '')) { x.buyer = '(buyer not named)'; n++; }
if (n) writeFileSync(P, JSON.stringify(d, null, 1) + '\n');
console.log(`clean-london: ${n} buyer(s) shown as "(buyer not named)"`);
