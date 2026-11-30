/* ---------- cross-device sync (opt-in, hosted page only) ----------
   Records are kept in this artifact's private per-person store (the person's own collection, data/users/<id>),
   which only the signed-in person can read or write; nobody else who opens the page sees it.
   Unit of sync: one record = a section (profile, plan, recommendation feedback), a work's reading record,
   a note, or a personal inquiry. Each carries its last-change time in S.sync.m; deletions in S.sync.tomb.
   Merging keeps, per record, the newest version (a deletion beats an older edit). Ties are broken by
   comparing content, so every device reaches the same result. Appearance settings stay on each device.
   Remote layout, in the collection data/users/<id> (an odd-length path: a collection):
     core   {sec: {profile|plan|rec: {v, m}}, q: {id: {v, m} | null}, x: {key: m}}   x = deletions
     works  {w: {id: {v, m} | null}}
     n-YYYY-MM-k  {n: {id: {v, m} | null}}   notes by quarter-month, so no document nears the 256 KiB limit */
const SY = { avail: null, on: false, status: 'off', last: 0, err: '', first: false };
const SYNC_FLAG = 'intellectual-atlas.sync';
let SIG = {};                // key -> JSON of the record as last stamped
let SDB = null, SUID = null, SUNSUB = null, SREMOTE = null, SDEF = false, SWRITING = false, SAGAIN = false, STIMER = 0, SLOADT = 0;

function syncItems(st) {
  const o = { 'sec:profile': st.profile, 'sec:plan': st.plan, 'sec:rec': st.rec };
  Object.keys(st.works).forEach(id => { o['w:' + id] = st.works[id]; });
  st.notes.forEach(n => { o['n:' + n.id] = n; });
  st.inquiries.forEach(q => { o['q:' + q.id] = q; });
  return o;
}
function syncBaseline() { SIG = {}; const it = syncItems(S); for (const k in it) SIG[k] = JSON.stringify(it[k]); }
// Called by save(): records the time of every record whose content changed, and every deletion.
function syncStamp() {
  if (!S.sync) S.sync = { m: {}, tomb: {} };
  const now = Date.now(), it = syncItems(S), seen = {};
  for (const k in it) {
    seen[k] = 1; const j = JSON.stringify(it[k]);
    if (SIG[k] !== j) { SIG[k] = j; S.sync.m[k] = now; delete S.sync.tomb[k]; }
  }
  for (const k in SIG) if (!seen[k]) { delete SIG[k]; delete S.sync.m[k]; if (k.slice(0, 4) !== 'sec:') S.sync.tomb[k] = now; }
}
const noteDoc = n => { const d = +String(n.ts).slice(8, 10) || 1; return 'n-' + String(n.ts).slice(0, 7) + '-' + Math.min(3, Math.floor((d - 1) / 8)); };

// Remote snapshot -> {key: {m, v, doc} | {m, doc, del: true}}
function syncParse(snap) {
  const R = {}, X = {};
  snap.docs.forEach(d => {
    if (!d.exists) return; const b = d.data() || {};
    if (d.id === 'core') {
      const sec = b.sec || {}; ['profile', 'plan', 'rec'].forEach(k => { const e = sec[k]; if (e && typeof e === 'object' && e.v && typeof e.v === 'object') R['sec:' + k] = { m: +e.m || 0, v: e.v, doc: 'core' }; });
      Object.keys(b.q || {}).forEach(id => { const e = b.q[id]; R['q:' + id] = e && e.v ? { m: +e.m || 0, v: e.v, doc: 'core' } : { m: 0, del: true, doc: 'core' }; });
      Object.assign(X, b.x || {});
    } else {
      const f = d.id === 'works' ? 'w' : d.id.slice(0, 2) === 'n-' ? 'n' : null; if (!f) return;
      const box = b[f] || {};
      Object.keys(box).forEach(id => { const e = box[id]; R[f + ':' + id] = e && e.v ? { m: +e.m || 0, v: e.v, doc: d.id } : { m: 0, del: true, doc: d.id }; });
    }
  });
  Object.keys(X).forEach(k => { if (!SYNC_KEY.test(k)) return; const m = +X[k] || 0, r = R[k]; if (!r || r.del || r.m <= m) R[k] = { m, del: true, doc: r ? r.doc : null }; });
  Object.keys(R).forEach(k => { if (!SYNC_KEY.test(k)) delete R[k]; });
  return R;
}
// The merge rule, used identically on every device.
function syncPick(a, b) {
  if (!a) return b; if (!b) return a;
  if (a.m !== b.m) return a.m > b.m ? a : b;
  if (!!a.del !== !!b.del) return a.del ? a : b;
  if (a.del) return a;
  return JSON.stringify(a.v) >= JSON.stringify(b.v) ? a : b;
}
function syncLocal() {
  const L = {}, it = syncItems(S);
  for (const k in it) L[k] = { m: S.sync.m[k] || 0, v: it[k] };
  for (const k in S.sync.tomb) if (!L[k]) L[k] = { m: S.sync.tomb[k], del: true };
  return L;
}
const same = (a, b) => !!a && !!b && !!a.del === !!b.del && a.m === b.m && (a.del || JSON.stringify(a.v) === JSON.stringify(b.v));

// Bring remote changes into this device. Returns true if anything local changed.
function syncApply(R) {
  const L = syncLocal(), keys = new Set(Object.keys(L).concat(Object.keys(R))), W = {};
  let changed = false;
  keys.forEach(k => { const w = syncPick(L[k], R[k]); W[k] = w; if (w !== L[k] && !same(w, L[k])) changed = true; });
  if (!changed) return false;
  const val = k => W[k] && !W[k].del ? W[k].v : undefined;
  const raw = { app: 'intellectual-atlas', schema: 1, created: S.created, lastExport: S.lastExport, settings: S.settings,
    profile: val('sec:profile') || S.profile, plan: val('sec:plan') || S.plan, rec: val('sec:rec') || S.rec, works: {}, notes: [], inquiries: [] };
  keys.forEach(k => { const v = val(k); if (!v) return; const id = k.slice(2);
    if (k[0] === 'w') raw.works[id] = v; else if (k[0] === 'n') raw.notes.push(v); else if (k[0] === 'q') raw.inquiries.push(v); });
  let S2; try { S2 = clean(raw); } catch (e) { return false; }   // remote data is validated like an import
  S2.notes.sort((a, b) => (b.ts > a.ts ? 1 : b.ts < a.ts ? -1 : 0));
  S2.inquiries.sort((a, b) => (a.created + a.id).localeCompare(b.created + b.id));
  S2.sync = { m: {}, tomb: {} };
  keys.forEach(k => { const w = W[k]; if (!w) return; if (w.del) S2.sync.tomb[k] = w.m; else if (w.m) S2.sync.m[k] = w.m; });
  S = S2; syncBaseline(); store.set(KEY, JSON.stringify(S));
  return true;
}
// Upload whatever this device has that the account copy lacks or holds in an older version.
async function syncPush() {
  if (!SY.on || !SDB || !SREMOTE || !SDEF) return;
  if (SWRITING) { SAGAIN = true; return; }
  SWRITING = true;
  try {
    const L = syncLocal(), R = SREMOTE, docs = {}, put = (doc, path, val) => { const d = docs[doc] || (docs[doc] = {}); let o = d; for (let i = 0; i < path.length - 1; i++) o = o[path[i]] || (o[path[i]] = {}); o[path[path.length - 1]] = val; };
    for (const k in L) {
      const l = L[k], r = R[k];
      if (syncPick(l, r) !== l || same(l, r)) continue;   // the account copy is as new or newer
      const kind = k.slice(0, k.indexOf(':')), id = k.slice(k.indexOf(':') + 1);
      if (l.del) {
        put('core', ['x', k], l.m);
        const where = r && r.doc ? r.doc : kind === 'q' ? 'core' : kind === 'w' ? 'works' : null;
        if (where) put(where, [kind === 'q' ? 'q' : kind, id], null);   // remove the content itself, not just mark it
        continue;
      }
      const e = { v: l.v, m: l.m };
      if (kind === 'sec') put('core', ['sec', id], e);
      else if (kind === 'q') put('core', ['q', id], e);
      else if (kind === 'w') put('works', ['w', id], e);
      else put(noteDoc(l.v), ['n', id], e);
    }
    const col = SDB.collection('data/users/' + SUID);
    for (const d of Object.keys(docs)) {
      const ref = col.doc(d);
      if (SREMOTE.__docs && SREMOTE.__docs.has(d)) await ref.update(docs[d]); else await ref.set(docs[d]);
    }
    if (Object.keys(docs).length) { SY.last = Date.now(); }
    SY.status = 'synced'; SY.err = '';
  } catch (e) {
    SY.status = 'error';
    SY.err = e && e.code === 'quota_exceeded' ? 'The account copy is full. Export a backup and delete old notes.' : e && e.code === 'invalid_argument' ? 'A record was too large to sync. Export a backup, then shorten very long notes.' : 'The account copy could not be reached. Changes are kept on this device and will be sent later.';
  } finally {
    SWRITING = false; syncShow();
    if (SAGAIN) { SAGAIN = false; setTimeout(syncPush, 400); }
  }
}
function syncSoon() { if (!SY.on) return; clearTimeout(STIMER); STIMER = setTimeout(syncPush, 1500); }
function syncShow() { const el = document.getElementById('sync-status'); if (el) el.textContent = syncLine(); }
function syncLine() {
  if (SY.avail === false) return 'Sync is not available in this copy.';
  if (!SY.on) return 'Sync is off on this device.';
  if (SY.status === 'connecting') return 'Connecting to your account copy…';
  if (SY.status === 'error') return 'Sync problem: ' + SY.err;
  if (SY.status === 'slow') return 'Your account copy has not answered yet. Changes are kept here and will be sent when it does.';
  return 'Synced with your account' + (SY.last ? ', last change sent ' + new Date(SY.last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '') + '.';
}
function syncTyping() { const a = document.activeElement; return ($('#dlg') && $('#dlg').open) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox'); }
let SPENDING = false;
function syncRefresh() {
  if (syncTyping()) { SPENDING = true; return; }
  SPENDING = false; applySettings(); refresh();
}
document.addEventListener('focusout', () => { if (SPENDING) setTimeout(() => { if (SPENDING && !syncTyping()) syncRefresh(); }, 300); });
function syncStart() {
  if (!SDB || !SUID || SUNSUB) return;
  SY.status = 'connecting'; SDEF = false; syncShow();
  clearTimeout(SLOADT); SLOADT = setTimeout(() => { if (!SDEF && SY.status === 'connecting') { SY.status = 'slow'; syncShow(); } }, 10000);
  SUNSUB = SDB.collection('data/users/' + SUID).onSnapshot(snap => {
    const R = syncParse(snap); R.__docs = new Set(snap.docs.filter(d => d.exists).map(d => d.id));
    Object.defineProperty(R, '__docs', { enumerable: false });
    SREMOTE = R;
    if (!snap.metadata.fromCache) { SDEF = true; clearTimeout(SLOADT); if (SY.status !== 'error') SY.status = 'synced'; }
    if (SDEF && SY.first) {   // first time on this device: combine both sides additively, so neither loses anything
      SY.first = false;
      const raw = { app: 'intellectual-atlas', schema: 1, profile: (R['sec:profile'] || {}).v, plan: (R['sec:plan'] || {}).v, rec: (R['sec:rec'] || {}).v, works: {}, notes: [], inquiries: [] };
      Object.keys(R).forEach(k => { const e = R[k]; if (!e.v) return; if (k[0] === 'w') raw.works[k.slice(2)] = e.v; else if (k[0] === 'n') raw.notes.push(e.v); else if (k[0] === 'q') raw.inquiries.push(e.v); });
      try { const inc = clean(raw); backup('before first sync'); merge(inc); save(); } catch (e) { /* nothing usable remotely */ }
    }
    if (syncApply(R)) syncRefresh();
    syncShow();
    if (SDEF) syncSoon();
  }, err => {
    SUNSUB = null; SY.status = 'error';
    SY.err = err && err.code === 'revoked' ? 'Access to the account copy ended. Reload the page to try again.' : 'The account copy could not be reached. Reload the page to try again.';
    syncShow();
  });
}
function syncStop() { if (SUNSUB) { SUNSUB(); SUNSUB = null; } SREMOTE = null; SDEF = false; SY.on = false; SY.status = 'off'; store.set(SYNC_FLAG, 'off'); syncShow(); }
async function syncInit() {
  const c = window.claude;
  if (!c || typeof c.use !== 'function') { SY.avail = false; syncShow(); return; }
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    const uid = user ? await user.id() : null;
    if (!db || !uid) { SY.avail = false; syncShow(); if (current.name === 'data') refresh(); return; }
    SDB = db; SUID = uid; SY.avail = true;
    if (store.get(SYNC_FLAG) === 'on') { SY.on = true; syncStart(); }
  } catch (e) { SY.avail = false; }
  syncShow(); if (current.name === 'data') refresh();
}
function syncEnable() {
  if (!SY.avail) return;
  SY.on = true; SY.first = true; store.set(SYNC_FLAG, 'on'); syncStart(); refresh();
}
async function syncErase() {
  if (!SDB || !SUID) return;
  try {
    const snap = await SDB.collection('data/users/' + SUID).get();
    for (const d of snap.docs) await SDB.collection('data/users/' + SUID).doc(d.id).delete();
    syncStop(); toast('The account copy is deleted. Records on this device are untouched.');
  } catch (e) { toast('Could not delete the account copy. Try again later.'); }
  refresh();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && SY.on) { clearTimeout(STIMER); syncPush(); } });
