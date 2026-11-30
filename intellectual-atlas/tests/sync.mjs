// Cross-device sync test: two simulated devices (separate browser storage) share one in-memory stand-in
// for the account store, which follows the db capability's contract (set replaces, update merges objects
// recursively and replaces anything else, collection listeners get the whole collection on every change).
// It tests the atlas's sync logic, not the real platform store. Run: node tests/sync.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const url = 'file://' + join(dirname(fileURLToPath(import.meta.url)), '..', 'dist/intellectual-atlas.html');

let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + (extra ? '  -> ' + extra : '')); } };
const wait = ms => new Promise(r => setTimeout(r, ms));

const STORE = new Map(); // full doc path -> body
const subs = [];         // {page, col, id}
const clone = x => JSON.parse(JSON.stringify(x));
function mergeInto(t, p) { for (const k of Object.keys(p)) { const v = p[k]; if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) mergeInto(t[k], v); else t[k] = clone(v); } }
const colDocs = col => [...STORE.keys()].filter(p => p.startsWith(col + '/') && !p.slice(col.length + 1).includes('/')).map(p => ({ id: p.slice(col.length + 1), data: STORE.get(p) }));
async function notify(col) { for (const s of subs.filter(s => s.col === col)) { try { await s.page.evaluate(([id, docs]) => window.__snap(id, docs), [s.id, colDocs(col)]); } catch (e) { /* page closed */ } } }
let writes = 0;

async function device(name, uid = 'u_test1') {
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.exposeFunction('__db', async (op, path, body) => {
    if (op === 'get') return STORE.has(path) ? { exists: true, data: STORE.get(path) } : { exists: false };
    if (op === 'list') return colDocs(path);
    if (op === 'sub') { subs.push({ page, col: path, id: body }); setTimeout(() => notify(path), 5); return true; }
    const col = path.slice(0, path.lastIndexOf('/'));
    writes++;
    if (op === 'set') STORE.set(path, clone(body));
    else if (op === 'update') { if (!STORE.has(path)) throw new Error('invalid_argument'); const t = STORE.get(path); mergeInto(t, body); }
    else if (op === 'delete') STORE.delete(path);
    setTimeout(() => notify(col), 5);
    return true;
  });
  await page.addInitScript(uid => {
    const L = {};
    window.__snap = (id, docs) => { const f = L[id]; if (f) f({ docs: docs.map(d => ({ id: d.id, exists: true, data: () => d.data, metadata: { fromCache: false, hasPendingWrites: false } })), size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [] }); };
    const docRef = path => (segs(path, 0), { id: path.split('/').pop(), path,
      get: async () => { const r = await window.__db('get', path); return { id: path.split('/').pop(), exists: r.exists, data: () => r.data, metadata: { fromCache: false, hasPendingWrites: false } }; },
      set: d => window.__db('set', path, d), update: d => window.__db('update', path, d).catch(() => { throw { code: 'invalid_argument', message: 'missing' }; }), delete: () => window.__db('delete', path) });
    const segs = (p, want) => { const n = p.split('/').length; if (n % 2 !== want) throw new TypeError((want ? 'collection' : 'document') + ' path needs ' + (want ? 'an odd' : 'an even') + ' number of segments: ' + p); };
    const colRef = path => (segs(path, 1), { path, doc: id => docRef(path + '/' + id),
      get: async () => { const ds = await window.__db('list', path); return { docs: ds.map(d => ({ id: d.id, exists: true, data: () => d.data, metadata: { fromCache: false } })), size: ds.length, empty: !ds.length, metadata: { fromCache: false } }; },
      onSnapshot: (next) => { const id = Math.random().toString(36).slice(2); L[id] = next; window.__db('sub', path, id); return () => { delete L[id]; }; } });
    const db = Object.freeze({ doc: docRef, collection: colRef });
    const user = Object.freeze({ id: async () => uid, isOwner: async () => true });
    window.claude = { use: async n => n === 'db' ? db : n === 'user' ? user : null };
  }, uid);
  await page.goto(url);
  return { name, page, context, errors };
}
const go = async (d, h) => { await d.page.evaluate(x => { location.hash = x; }, h); await wait(120); };
const st = d => d.page.evaluate(() => JSON.parse(localStorage.getItem('intellectual-atlas.v1') || 'null'));
const addNote = async (d, text, work) => { await go(d, work ? 'work-' + work : 'notebook'); await d.page.keyboard.press('n'); await d.page.fill('#note-text', text); await d.page.locator('dialog[open] button:has-text("Save to notebook")').click(); await wait(100); };
const settle = () => wait(2600);

const browser = await chromium.launch();

console.log('1. Turning sync on uploads this device\'s records');
const A = await device('A');
await go(A, 'work-iliad'); await A.page.selectOption('#work-status', 'familiar');
await addNote(A, 'Why does Achilles relent in Book 24?', 'iliad');
await go(A, 'data');
ok(await A.page.locator('#sync-on').count() === 1, 'Data page offers sync where the account store exists');
const beforeOn = writes;
ok(writes === beforeOn && STORE.size === 0, 'nothing is sent before sync is turned on');
await A.page.click('#sync-on'); await settle();
const keys = [...STORE.keys()];
ok(keys.includes('data/users/u_test1/core') && keys.includes('data/users/u_test1/works') && keys.some(k => /^data\/users\/u_test1\/n-\d{4}-\d{2}-\d$/.test(k)), 'records are stored as core, works and notes documents', keys.join(', '));
ok(keys.every(k => k.startsWith('data/users/u_test1/')), 'everything is under the person\'s private path');
ok(/Synced/.test(await A.page.locator('#sync-status').innerText()), 'status says synced');

console.log('2. A second device receives them');
const B = await device('B');
await go(B, 'work-hamlet'); await B.page.selectOption('#work-status', 'studied');
await go(B, 'data'); await B.page.click('#sync-on'); await settle();
let sa = await st(A), sb = await st(B);
ok(sb.works.iliad && sb.works.iliad.status === 'familiar' && sb.notes.some(n => /Achilles/.test(n.text)), 'B has A\'s work record and note');
ok(sa.works.hamlet && sa.works.hamlet.status === 'studied', 'A has B\'s pre-existing record: the first sync combined both sides');

console.log('3. Edits flow both ways while both are open');
await addNote(B, 'Is Claudius sincere in the prayer scene?', 'hamlet'); await settle();
sa = await st(A);
ok(sa.notes.some(n => /Claudius/.test(n.text)), 'a note written on B appears on A');
await go(A, 'work-hamlet'); await A.page.selectOption('#work-status', 'rereading'); await settle();
sb = await st(B);
ok(sb.works.hamlet.status === 'rereading' && sb.works.hamlet.readings.length === 1, 'a status change on A reaches B, with its new reading');

console.log('4. Concurrent edits to different records both survive');
await go(A, 'work-lear'); await A.page.selectOption('#work-status', 'read');
await go(B, 'work-commedia'); await B.page.selectOption('#work-status', 'reading');
await settle(); await settle();
sa = await st(A); sb = await st(B);
ok(sa.works.lear && sa.works.commedia && sb.works.lear && sb.works.commedia, 'both devices have both changes');
const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
const diffs = Object.keys({ ...sa.works, ...sb.works }).filter(k => canon(sa.works[k]) !== canon(sb.works[k])).map(k => k + ' A=' + canon(sa.works[k]) + ' B=' + canon(sb.works[k]));
ok(!diffs.length && canon(sa.notes) === canon(sb.notes), 'the devices converge', diffs.join(' | ').slice(0, 600));

console.log('5. Deletions propagate and remove the content from the account copy');
await go(A, 'notebook');
await A.page.locator('.note:has-text("Claudius") button:has-text("Delete")').click(); await A.page.locator('dialog[open] button:has-text("Delete note")').click(); await settle();
sb = await st(B);
ok(!sb.notes.some(n => /Claudius/.test(n.text)), 'the deleted note is gone from B');
ok(![...STORE.values()].some(b => JSON.stringify(b).includes('Claudius')), 'its text no longer exists in the account copy');
await B.page.reload(); await settle();
ok(!(await st(B)).notes.some(n => /Claudius/.test(n.text)), 'it does not come back after B reloads');

console.log('6. Appearance stays per device; sync survives reload');
await go(A, 'data'); await A.page.selectOption('#set-theme', 'dark'); await settle();
ok((await st(B)).settings.theme === 'auto', 'theme chosen on A does not change B');
await A.page.reload(); await wait(400);
ok(/Synced|Connecting/.test(await A.page.evaluate(() => { location.hash = 'data'; return new Promise(r => setTimeout(() => r(document.getElementById('sync-status').textContent), 300)); })), 'sync stays on after a reload');

console.log('7. Profile edits and inquiries sync');
await go(B, 'welcome'); await B.page.fill('#w-hours', '6'); await B.page.locator('#w-hours').blur(); await settle();
ok((await st(A)).profile.hours === 6, 'hours changed on B reach A');
await go(A, 'inquiries'); await A.page.click('#new-inquiry'); await A.page.locator('dialog[open] input').fill('What do the old owe the young?'); await A.page.locator('dialog[open] button:has-text("Create")').click(); await settle();
ok((await st(B)).inquiries.some(q => /old owe/.test(q.q)), 'a new inquiry on A appears on B');

console.log('8. Turning off and deleting the account copy');
await go(B, 'data'); await B.page.click('#sync-off'); await wait(200);
await addNote(B, 'Written with sync off', null); await settle();
ok(![...STORE.values()].some(b => JSON.stringify(b).includes('Written with sync off')), 'with sync off, nothing more is sent');
await go(A, 'data'); await A.page.click('#sync-erase'); await A.page.locator('dialog[open] button:has-text("Delete account copy")').click(); await settle();
ok(STORE.size === 0, 'deleting the account copy removes every document');
ok((await st(A)).works.iliad.status === 'familiar', 'records on the device are untouched');

console.log('9. Hostile data in the account copy is validated like an import');
STORE.set('data/users/u_test1/works', { w: { iliad: { v: { status: '<img src=x onerror=window.__pwned=1>', readings: [{ edition: '<script>window.__pwned=1</script>' }] }, m: Date.now() + 1e6 }, 'bad id!': { v: { status: 'read' }, m: 1 } } });
await go(A, 'data'); await A.page.click('#sync-on'); await settle();
await go(A, 'work-iliad'); await wait(200);
ok(await A.page.evaluate(() => window.__pwned === undefined) && await A.page.locator('main img, main script').count() === 0, 'nothing from the account copy runs or becomes markup');
ok(!(await st(A)).works['bad id!'], 'malformed records are dropped');

for (const d of [A, B]) ok(d.errors.length === 0, 'no page errors on ' + d.name, d.errors.join(' | '));
await browser.close();
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
