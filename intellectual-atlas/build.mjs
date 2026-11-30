// Build: node build.mjs
// Concatenates src/data/*.js and src/app/*.js with src/style.css into one self-contained HTML file.
// Also validates content cross-references and writes dist/catalog.json for other tools.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = dirname(fileURLToPath(import.meta.url));
const read = p => readFileSync(join(root, p), 'utf8');
const list = d => readdirSync(join(root, d)).filter(f => f.endsWith('.js')).sort().map(f => join(d, f));

const dataSrc = list('src/data').map(read).join('\n');
const appSrc = list('src/app').map(read).join('\n');
const css = read('src/style.css');
const body = read('src/body.html');

// ---- validate content
const ctx = { window: {} }; ctx.ATLAS = undefined;
vm.createContext(ctx);
vm.runInContext(dataSrc.replace('window.ATLAS =', 'var ATLAS = window.ATLAS ='), ctx);
const A = ctx.window.ATLAS;
const errors = [];
const ids = new Set();
const TIERS = Object.keys(A.meta.tiers), TR = Object.keys(A.meta.traditions), G = Object.keys(A.meta.genres), TH = Object.keys(A.meta.themes);
const CT = ['inf', 'opp', 'theme', 'ctx', 'prep'];
for (const w of A.works) {
  if (ids.has(w.id)) errors.push(`duplicate id ${w.id}`);
  ids.add(w.id);
  for (const k of ['id', 'a', 't', 'lang', 'date', 'g', 'tr', 'tier', 'dn', 'why', 'orig', 'ed', 'scope', 'bg', 'next'])
    if (typeof w[k] !== 'string' || !w[k]) errors.push(`${w.id}: missing ${k}`);
  if (typeof w.y !== 'number') errors.push(`${w.id}: y`);
  if (!TIERS.includes(w.tier)) errors.push(`${w.id}: tier ${w.tier}`);
  if (!TR.includes(w.tr)) errors.push(`${w.id}: tradition ${w.tr}`);
  if (!G.includes(w.g)) errors.push(`${w.id}: genre ${w.g}`);
  if (!Array.isArray(w.hrs) || w.hrs.length !== 2 || w.hrs[0] > w.hrs[1]) errors.push(`${w.id}: hrs`);
  if (!(w.d >= 1 && w.d <= 5)) errors.push(`${w.id}: d`);
  if (!Array.isArray(w.q) || !w.q.length) errors.push(`${w.id}: q`);
  for (const t of w.th || []) if (!TH.includes(t)) errors.push(`${w.id}: theme ${t}`);
  if (!w.th || !w.th.length) errors.push(`${w.id}: th`);
  if (w.tier === 'anchor') {
    if (!w.m) errors.push(`${w.id}: anchor without mastery record`);
    else for (const k of ['before', 'during', 'after', 'exp', 'unlocks', 'ret']) if (!w.m[k]) errors.push(`${w.id}: m.${k}`);
  }
}
for (const w of A.works) for (const c of w.conn || []) {
  if (!ids.has(c[0])) errors.push(`${w.id}: conn to unknown ${c[0]}`);
  if (!CT.includes(c[1])) errors.push(`${w.id}: conn type ${c[1]}`);
  if (c[0] === w.id) errors.push(`${w.id}: self conn`);
}
const cids = new Set();
for (const c of A.clusters) {
  if (cids.has(c.id)) errors.push(`dup cluster ${c.id}`); cids.add(c.id);
  for (const a of c.anchors) if (!ids.has(a)) errors.push(`cluster ${c.id}: anchor ${a}`);
  const seen = new Set();
  for (const s of c.seq) { if (!ids.has(s[0])) errors.push(`cluster ${c.id}: seq ${s[0]}`); if (seen.has(s[0])) errors.push(`cluster ${c.id}: repeated ${s[0]}`); seen.add(s[0]); }
}
for (const p of A.pathways) for (const s of p.steps) for (const i of s.items) if (!ids.has(i)) errors.push(`pathway ${p.id}: ${i}`);
for (const p of A.places) for (const i of p.works) if (!ids.has(i)) errors.push(`place ${p.id}: ${i}`);
for (const i of A.meta.recallSet) if (!ids.has(i)) errors.push(`recallSet: ${i}`);
const lids = new Set();
for (const l of A.lists || []) {
  if (!l.id || lids.has(l.id) || !/^[a-z0-9]+$/.test(l.id)) errors.push(`list id ${l.id}`); lids.add(l.id);
  for (const k of ['title', 'short', 'source', 'retrieved', 'groupWord', 'intro']) if (typeof l[k] !== 'string' || !l[k]) errors.push(`list ${l.id}: ${k}`);
  const G = Object.keys(l.groups || {}), SB = Object.keys(l.subjects || {});
  if (!G.length) errors.push(`list ${l.id}: groups`);
  l.items.forEach((it, i) => {
    const at = `list ${l.id} item ${i} (${it.a})`;
    if (!G.includes(it.g)) errors.push(`${at}: group ${it.g}`);
    if (typeof it.a !== 'string' || !it.a) errors.push(`${at}: author`);
    for (const c of it.sub || '') if (!SB.includes(c)) errors.push(`${at}: subject ${c}`);
    for (const id of (it.w || []).concat(it.r || [])) if (!ids.has(id)) errors.push(`${at}: unknown work ${id}`);
    if ((it.w || []).some(id => (it.r || []).includes(id))) errors.push(`${at}: work both w and r`);
  });
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const tierCount = {}; for (const w of A.works) tierCount[w.tier] = (tierCount[w.tier] || 0) + 1;
const inCluster = new Set(A.clusters.flatMap(c => c.seq.map(s => s[0])));
console.log(`works ${A.works.length}`, tierCount, `clusters ${A.clusters.length}`, `places ${A.places.length}`, `lists ${(A.lists || []).map(l => l.id + ' ' + l.items.length).join(', ')}`,
  `works in no cluster: ${A.works.filter(w => !inCluster.has(w.id)).map(w => w.id).join(', ') || 'none'}`);

// ---- assemble
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const head = `<title>The Intellectual Atlas</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>
${css}
</style>`;
const script = `<script>
${safe(dataSrc)}
${safe(appSrc)}
</script>`;
mkdirSync(join(root, 'dist'), { recursive: true });
// Standalone file: open directly in a browser, works offline.
writeFileSync(join(root, 'dist/intellectual-atlas.html'),
  `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${head}\n</head>\n<body>\n${body}\n${script}\n</body>\n</html>\n`);
// Fragment for hosts that supply their own document skeleton.
writeFileSync(join(root, 'dist/atlas-fragment.html'), `${head}\n${body}\n${script}\n`);
writeFileSync(join(root, 'dist/catalog.json'), JSON.stringify(A, null, 1));
console.log('built dist/intellectual-atlas.html');
