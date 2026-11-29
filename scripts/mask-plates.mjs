// Mask vehicle registration plates in the free text of the procurement data (cl-6.security's ruling, 29 Nov 2026,
// after 15952653: "a plate is a direct identifier and adds nothing for a reader"). Rule, as ruled:
//  - only where the text holds a vehicle word (viatura, veículo, matrícula, camião, trator, reboque, ambulância, autocarro);
//  - plate shapes AA-00-00, 00-AA-00, 00-00-AA, AA-00-AA are replaced by "[matrícula]";
//  - a plate shape right after " | " is masked even without a vehicle word (widened on cl-6.security@'s word, 29 Nov 2026);
//  - a procedure reference such as "25-42-AD" at the very start of an object is left alone.
// Idempotent. Usage: node scripts/mask-plates.mjs [--dry]   (run after tools/extract-*.mjs and tools/add-licences.mjs)
// civic: cl-6.civic@PrompTugal.dinis. Node built-ins only.
import { readFileSync, writeFileSync } from 'node:fs';
const DRY = process.argv.includes('--dry');
const CONTEXT = /(?:^|[^\p{L}])(viaturas?|ve[ií]culos?|matr[ií]culas?|cami[oõ]es|cami[aã]o|tra[ct]or(?:es)?|reboques?|ambul[aâ]ncias?|autocarros?)(?![\p{L}])/iu;
const SHAPE = /(?<![\p{L}\d])(?:[0-9]{2}-[0-9]{2}-[A-Z]{2}|[0-9]{2}-[A-Z]{2}-[0-9]{2}|[A-Z]{2}-[0-9]{2}-[0-9]{2}|[A-Z]{2}-[0-9]{2}-[A-Z]{2})(?![\p{L}\d])/gu;
const PROC_REF_AT_START = /^\s*2\d-\d{2}-(?:AD|PR|CP|DA|PC)(?![\p{L}\d])/u;
const FILES = [['base-2025', 'contracts', 'object'], ['base-2026', 'contracts', 'object'], ['companies-2025', 'contracts', 'object'], ['companies-2026', 'contracts', 'object'], ['notices-2025', 'procedures', 'what'], ['notices-2026', 'procedures', 'what']];
const AFTER_PIPE = new RegExp('(\\|\\s*)' + SHAPE.source + '(?=$|[^\\p{L}\\d])', 'gu');
export function maskPlates(text) {
  if (typeof text !== 'string') return text;
  let t = text.replace(AFTER_PIPE, (m, bar) => bar + '[matrícula]');
  if (!CONTEXT.test(t)) return t;
  const skipEnd = PROC_REF_AT_START.test(t) ? t.match(PROC_REF_AT_START)[0].length : 0;
  return t.replace(SHAPE, (m, off) => off < skipEnd ? m : '[matrícula]');
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const report = [];
  for (const [f, k, fld] of FILES) {
    const p = `data/procurement/${f}.json`; const d = JSON.parse(readFileSync(p, 'utf8')); let n = 0;
    for (const r of d[k]) {
      const t = r[fld]; const m = maskPlates(t);
      if (m !== t) { n++; r[fld] = m; report.push(`${f} ${r.id || r.n}|${m.slice(0, 85)}${m.length > 85 ? '…' : ''}`); }
    }
    console.log(`${f}: ${n} objects masked`);
    if (!DRY && n) writeFileSync(p, JSON.stringify(d, null, 1) + '\n');
  }
  console.log(report.join('\n'));
}
