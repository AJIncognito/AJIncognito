(function () {
'use strict';
/* ---------- content indexes ---------- */
const D = window.ATLAS, M = D.meta;
const W = {}; D.works.forEach(w => { W[w.id] = w; });
const C = {}; D.clusters.forEach(c => { C[c.id] = c; });
// An edge is recorded on the later or dependent work: from = the work referred to, to = the work that refers.
const EDGES = [];
D.works.forEach(w => (w.conn || []).forEach(c => EDGES.push({ from: c[0], to: w.id, type: c[1], note: c[2] })));
const edgesOf = id => EDGES.filter(e => e.from === id || e.to === id);
const UNLOCKS = {};
EDGES.forEach(e => { if (e.type === 'inf' || e.type === 'prep') (UNLOCKS[e.from] = UNLOCKS[e.from] || []).push(e.to); });
const CLUSTERS_OF = {};
D.clusters.forEach(c => c.seq.forEach(s => (CLUSTERS_OF[s[0]] = CLUSTERS_OF[s[0]] || []).push(c.id)));
// Reference lists (src/data/85-*.js and later): for each atlas work, the list items it covers.
const LISTS = D.lists || [];
const LIST = Object.fromEntries(LISTS.map(l => [l.id, l]));
const LIST_OF = {};
LISTS.forEach(l => l.items.forEach(it => (it.w || []).forEach(id => (LIST_OF[id] = LIST_OF[id] || []).push({ l, it }))));
const itemName = it => it.an || it.a;
const worksOnList = l => new Set(l.items.flatMap(it => it.w || []));
const CT = { inf: 'Direct influence or response', opp: 'Opposition', theme: 'Thematic resemblance', ctx: 'Historical context', prep: 'Useful to read first' };
const STATUS = [['none', 'Not yet encountered'], ['sampled', 'Sampled'], ['studied', 'Studied years ago'], ['reading', 'Reading now'],
  ['read', 'Read once'], ['rereading', 'Rereading'], ['familiar', 'Deeply familiar'], ['aside', 'Set aside on purpose']];
const STATUS_LABEL = Object.fromEntries(STATUS);
const ENC = ['studied', 'reading', 'read', 'rereading', 'familiar'];
const NOTE_TYPES = [['question', 'Question'], ['surprise', 'Surprise'], ['passage', 'Passage'], ['puzzle', 'Unresolved puzzle'], ['connection', 'Connection'],
  ['disagreement', 'Disagreement'], ['change', 'Change of mind'], ['toread', 'To read'], ['problem', 'Problem to investigate'],
  ['reconstruction', 'Reconstruction from memory'], ['reflection', 'Reflection']];
const NOTE_LABEL = Object.fromEntries(NOTE_TYPES);
const OPEN_TYPES = ['question', 'puzzle', 'problem'];
const REVISIT = [7, 30, 120, 365];

/* ---------- small helpers ---------- */
const $ = (s, r) => (r || document).querySelector(s);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'selected' || k === 'disabled' || k === 'open') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids) {
    if (k == null || k === false) continue;
    if (Array.isArray(k)) add(el, k);
    else el.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k)));
  }
  return el;
}
const P = (t, cls) => h('p', { class: cls, text: t });
const lab = t => h('div', { class: 'lab', text: t });
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => iso(new Date());
const addDays = (s, n) => { const d = s ? new Date(s + 'T12:00:00') : new Date(); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const mid = w => (w.hrs[0] + w.hrs[1]) / 2;
const hrsText = w => w.hrs[0] === w.hrs[1] ? w.hrs[0] + ' h' : w.hrs[0] + '–' + w.hrs[1] + ' h';
const author = w => w.a.split(' (')[0];
const shortT = w => { let t = w.t.split(': ')[0].split(' (')[0]; return t.length > 46 ? t.slice(0, 44) + '…' : t; };
const wl = w => author(w) + ', ' + shortT(w);
const dLabel = d => ['', 'Gentle', 'Moderate', 'Demanding', 'Hard', 'Very hard'][d];
const fmtDate = s => { if (!s) return ''; const d = new Date(s.slice(0, 10) + 'T12:00:00'); return isNaN(d) ? s : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); };
const wlink = (w, text) => h('a', { href: '#work-' + w.id, text: text || wl(w) });
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }
function seeded(seed) { let x = 0; for (const ch of String(seed)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }

/* ---------- state: versioned, validated, stored locally ---------- */
const KEY = 'intellectual-atlas.v1', BAK = 'intellectual-atlas.backup';
let persist = true;
const store = {
  get(k) { try { return window.localStorage.getItem(k); } catch (e) { persist = false; return null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { persist = false; return false; } }
};
function blank() {
  return { app: 'intellectual-atlas', schema: 1, created: today(),
    profile: { done: false, kind: 'returning', hours: 4, appetite: 3, interests: [], genres: [], regions: ['Italy', 'Europe'], aim: '' },
    works: {}, notes: [], inquiries: [],
    rec: { dismissed: {}, deferred: {}, skip: {} },
    plan: { alloc: [40, 30, 20, 10], pathway: '', inquiry: '' },
    settings: { theme: 'auto', scale: 100 }, lastExport: '', sync: { m: {}, tomb: {} } };
}
const str = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
const arrOf = (v, max, n) => Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, n || 60).map(x => x.slice(0, max)) : [];
const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const dateStr = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 25) : '';
// Rebuilds a state object field by field. Unknown fields are dropped; nothing from the file is ever executed or inserted as markup.
function clean(raw) {
  if (!raw || typeof raw !== 'object' || raw.app !== 'intellectual-atlas') throw new Error('This is not an Intellectual Atlas export.');
  if (typeof raw.schema !== 'number' || raw.schema > 1) throw new Error('This export comes from a newer version of the atlas (schema ' + raw.schema + ').');
  const s = blank(), p = raw.profile || {}, st = raw.settings || {}, pl = raw.plan || {}, rc = raw.rec || {};
  s.created = dateStr(raw.created) || s.created;
  s.profile = { done: !!p.done, kind: ['new', 'returning', 'experienced', 'specialist', 'busy'].includes(p.kind) ? p.kind : 'returning',
    hours: num(p.hours, 0.5, 40, 4), appetite: num(p.appetite, 1, 5, 3), interests: arrOf(p.interests, 20).filter(t => M.themes[t]),
    genres: arrOf(p.genres, 20).filter(g => M.genres[g]), regions: arrOf(p.regions, 30, 10), aim: str(p.aim, 600) };
  if (raw.works && typeof raw.works === 'object') for (const id of Object.keys(raw.works).slice(0, 2000)) {
    const r = raw.works[id]; if (!r || typeof r !== 'object' || !/^[a-z0-9-]{1,60}$/.test(id)) continue;
    const o = { status: STATUS_LABEL[r.status] ? r.status : 'none', updated: dateStr(r.updated), readings: [] };
    if (Array.isArray(r.readings)) for (const x of r.readings.slice(0, 50)) if (x && typeof x === 'object')
      o.readings.push({ id: str(x.id, 24) || uid(), start: dateStr(x.start), end: dateStr(x.end), edition: str(x.edition, 200), scope: str(x.scope, 300), note: str(x.note, 4000) });
    if (r.revisit && typeof r.revisit === 'object' && dateStr(r.revisit.due)) o.revisit = { due: dateStr(r.revisit.due), step: num(r.revisit.step, 0, 20, 0) };
    s.works[id] = o;
  }
  if (Array.isArray(raw.notes)) for (const n of raw.notes.slice(0, 20000)) if (n && typeof n === 'object' && typeof n.text === 'string')
    s.notes.push({ id: str(n.id, 24) || uid(), ts: dateStr(n.ts) || today(), type: NOTE_LABEL[n.type] ? n.type : 'reflection', text: str(n.text, 20000),
      works: arrOf(n.works, 60, 30), clusters: arrOf(n.clusters, 60, 20), tags: arrOf(n.tags, 40, 30), open: !!n.open, resolved: dateStr(n.resolved) });
  if (Array.isArray(raw.inquiries)) for (const q of raw.inquiries.slice(0, 500)) if (q && typeof q === 'object')
    s.inquiries.push({ id: /^u-[a-z0-9]{1,24}$/.test(q.id) ? q.id : 'u-' + uid(), q: str(q.q, 300) || 'Untitled inquiry', intro: str(q.intro, 4000), created: dateStr(q.created) || today(),
      seq: Array.isArray(q.seq) ? q.seq.filter(x => x && typeof x === 'object' && typeof x.id === 'string').slice(0, 80).map(x => ({ id: x.id.slice(0, 60), note: str(x.note, 600), opt: !!x.opt })) : [] });
  for (const k of ['dismissed', 'deferred']) if (rc[k] && typeof rc[k] === 'object') for (const id of Object.keys(rc[k]).slice(0, 2000)) if (dateStr(rc[k][id])) s.rec[k][id] = dateStr(rc[k][id]);
  if (rc.skip && typeof rc.skip === 'object') for (const k of ['next', 'return', 'tangent', 'counter', 'unexpected']) s.rec.skip[k] = num(rc.skip[k], 0, 9999, 0);
  if (Array.isArray(pl.alloc) && pl.alloc.length === 4) s.plan.alloc = pl.alloc.map(x => num(x, 0, 100, 25));
  s.plan.pathway = str(pl.pathway, 40); s.plan.inquiry = str(pl.inquiry, 40);
  s.settings = { theme: ['auto', 'light', 'dark'].includes(st.theme) ? st.theme : 'auto', scale: num(st.scale, 85, 140, 100) };
  s.lastExport = dateStr(raw.lastExport);
  // Change log used by cross-device sync: when each record last changed, and when records were deleted (ms since 1970).
  const sy = raw.sync && typeof raw.sync === 'object' ? raw.sync : {};
  for (const k of ['m', 'tomb']) if (sy[k] && typeof sy[k] === 'object') for (const key of Object.keys(sy[k]).slice(0, 60000))
    if (SYNC_KEY.test(key) && typeof sy[k][key] === 'number' && isFinite(sy[k][key])) s.sync[k][key] = sy[k][key];
  return s;
}
const SYNC_KEY = /^(sec:(profile|plan|rec)|[wnq]:[A-Za-z0-9-]{1,60})$/;
let S, loadProblem = '';
function load() {
  const raw = store.get(KEY);
  if (!raw) { S = blank(); return; }
  try { S = clean(JSON.parse(raw)); }
  catch (e) { // keep the unreadable data so nothing is lost, and start clean
    store.set(KEY + '.corrupt.' + Date.now(), raw);
    loadProblem = 'Saved data could not be read (' + e.message + '). It has been set aside in browser storage and the atlas has started fresh. Use Data to import a backup.';
    S = blank();
  }
}
function save() { syncStamp(); if (!store.set(KEY, JSON.stringify(S)) && !SY.on) toast('This browser is not saving changes. Export from Data to keep your work.'); syncSoon(); }
function backup(reason) { store.set(BAK, JSON.stringify({ when: new Date().toISOString(), reason, state: S })); }
// Merge an imported state into the current one without duplicating or discarding anything the reader wrote.
function merge(inc) {
  for (const id in inc.works) {
    const a = S.works[id], b = inc.works[id];
    if (!a) { S.works[id] = b; continue; }
    const have = new Set(a.readings.map(r => r.id));
    b.readings.forEach(r => { if (!have.has(r.id)) a.readings.push(r); });
    if ((b.updated || '') > (a.updated || '')) { a.status = b.status; a.updated = b.updated; if (b.revisit) a.revisit = b.revisit; }
  }
  const nid = new Set(S.notes.map(n => n.id)); inc.notes.forEach(n => { if (!nid.has(n.id)) S.notes.push(n); });
  const qid = new Set(S.inquiries.map(q => q.id)); inc.inquiries.forEach(q => { if (!qid.has(q.id)) S.inquiries.push(q); });
  for (const k of ['dismissed', 'deferred']) Object.assign(S.rec[k], inc.rec[k]);
  if (!S.profile.done && inc.profile.done) S.profile = inc.profile;
}

/* ---------- reading records ---------- */
const ws = id => S.works[id] || { status: 'none', readings: [] };
const statusOf = id => ws(id).status;
const encountered = id => ENC.includes(statusOf(id));
function rec(id) { return S.works[id] || (S.works[id] = { status: 'none', updated: '', readings: [] }); }
function setStatus(id, status) {
  const r = rec(id), prev = r.status;
  r.status = status; r.updated = today();
  const open = r.readings.find(x => x.start && !x.end);
  if ((status === 'reading' || status === 'rereading') && !open) r.readings.push({ id: uid(), start: today(), end: '', edition: '', scope: '', note: '' });
  if ((status === 'read' || status === 'familiar') && open && (prev === 'reading' || prev === 'rereading')) { open.end = today(); r.revisit = { due: addDays(today(), REVISIT[0]), step: 0 }; }
  save();
}
function lastRead(id) { const e = ws(id).readings.map(x => x.end).filter(Boolean).sort(); return e[e.length - 1] || ''; }
function userInquiry(id) { return S.inquiries.find(q => q.id === id); }
// Curated and personal inquiries share one shape for display.
function inquiry(id) {
  if (C[id]) { const c = C[id]; return { id, q: c.q, short: c.short, intro: c.intro, seq: c.seq.map(s => ({ id: s[0], note: s[1], opt: !!s[2] })), curated: c }; }
  const u = userInquiry(id); return u ? { id, q: u.q, short: u.q, intro: u.intro, seq: u.seq, user: u } : null;
}
function addNote(n) {
  const text = (n.text || '').trim(); if (!text) return null;
  const tags = Array.from(new Set((text.match(/#[\p{L}\p{N}_-]+/gu) || []).map(t => t.slice(1).toLowerCase())));
  const note = { id: uid(), ts: new Date().toISOString().slice(0, 19), type: n.type || 'reflection', text, works: n.works || [], clusters: n.clusters || [], tags, open: OPEN_TYPES.includes(n.type), resolved: '' };
  S.notes.unshift(note); save(); return note;
}
