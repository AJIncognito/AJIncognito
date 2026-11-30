/* ---------- recommendations ----------
   Deterministic local heuristics. No language model is involved and nothing leaves the browser.
   Candidates are ordered inside each of five slots by the considerations below. The ordering number is
   never shown: it would suggest a precision the method does not have. What is shown is the list of
   considerations that actually applied. See About, 'How suggestions are made'. */
const SLOTS = [['next', 'A next reading'], ['return', 'A return'], ['tangent', 'A connected tangent'], ['counter', 'A counterpoint'], ['unexpected', 'Something unexpected']];
function recContext() {
  const p = S.profile, t = today();
  const enc = D.works.filter(w => encountered(w.id));
  const current = D.works.filter(w => ['reading', 'rereading'].includes(statusOf(w.id)));
  const recent = enc.slice().sort((a, b) => (ws(b.id).updated || '').localeCompare(ws(a.id).updated || '')).slice(0, 6);
  const interest = {};
  p.interests.forEach(x => { interest[x] = 2; });
  recent.forEach(w => w.th.forEach(x => { interest[x] = (interest[x] || 0) + 0.5; }));
  S.notes.slice(0, 20).forEach(n => n.works.forEach(id => W[id] && W[id].th.forEach(x => { interest[x] = (interest[x] || 0) + 0.2; })));
  const avoid = {};
  Object.keys(S.rec.dismissed).forEach(id => W[id] && W[id].th.forEach(x => { avoid[x] = (avoid[x] || 0) + 1; }));
  const trN = {}, gN = {};
  enc.forEach(w => { trN[w.tr] = (trN[w.tr] || 0) + 1; gN[w.g] = (gN[w.g] || 0) + 1; });
  const blocked = id => S.rec.dismissed[id] || (S.rec.deferred[id] && S.rec.deferred[id] > t);
  const unread = D.works.filter(w => ['none', 'sampled'].includes(statusOf(w.id)) && !blocked(w.id));
  const path = D.pathways.find(x => x.id === p_path()) || null;
  const pathIds = path ? path.steps.flatMap(s => s.items) : [];
  const inq = S.plan.inquiry ? inquiry(S.plan.inquiry) : null;
  return { p, t, enc, encSet: new Set(enc.map(w => w.id)), current, recent, interest, avoid, trN, gN, unread, blocked, pathIds, inq };
}
function p_path() { return S.plan.pathway; }
const themeNames = ths => ths.map(x => M.themes[x].toLowerCase());
function interestMatch(w, cx) { return w.th.filter(x => cx.p.interests.includes(x)); }
function weeksText(w, cx, share) {
  const per = Math.max(0.5, cx.p.hours * (share || 0.5));
  const a = Math.max(1, Math.round(w.hrs[0] / per)), b = Math.max(1, Math.round(w.hrs[1] / per));
  return a === b ? 'about ' + a + (a === 1 ? ' week' : ' weeks') : a + '–' + b + ' weeks';
}
function pleasure(w, cx) {
  const m = interestMatch(w, cx).length, ok = w.d <= cx.p.appetite;
  if (cx.p.genres.length && cx.p.genres.includes(w.g) && m >= 1 && ok) return 'likely';
  return m >= 2 && ok ? 'likely' : m >= 1 || (ok && cx.p.genres.includes(w.g)) ? 'plausible' : 'uncertain';
}
function value(w, cx) {
  const n = (UNLOCKS[w.id] || []).filter(id => !cx.encSet.has(id)).length;
  return w.tier === 'anchor' || w.gw || n >= 4 ? 'high' : n >= 1 || w.tier === 'encounter' ? 'solid' : 'depends on where your interests go';
}
function scoreNext(w, cx) {
  const why = []; let s = 0;
  const m = interestMatch(w, cx);
  s += Math.min(4, w.th.reduce((a, x) => a + (cx.interest[x] || 0), 0));
  if (m.length) why.push('Touches interests you named: ' + themeNames(m).join(', ') + '.');
  const un = (UNLOCKS[w.id] || []).filter(id => !cx.encSet.has(id));
  s += Math.min(4, un.length) * 0.6;
  if (un.length >= 2) why.push('Opens ' + un.length + ' other works here, among them ' + un.slice(0, 2).map(id => wl(W[id])).join(' and ') + '.');
  s += { anchor: 1.5, gateway: 2, encounter: 1, selective: 0.6, exploratory: 0 }[w.tier] + (w.gw ? 0.5 : 0);
  const src = EDGES.filter(e => e.to === w.id && (e.type === 'inf' || e.type === 'prep')).map(e => e.from);
  const have = src.filter(id => cx.encSet.has(id));
  if (src.length) { s += 1.5 * have.length / src.length; if (have.length) why.push('You have already met what it builds on: ' + have.slice(0, 3).map(id => shortT(W[id])).join(', ') + '.'); }
  const link = edgesOf(w.id).find(e => cx.recent.some(r => r.id === (e.from === w.id ? e.to : e.from)));
  if (link) { s += 1.2; const o = W[link.from === w.id ? link.to : link.from]; why.push('Connects to ' + shortT(o) + ', which you have been with recently. ' + link.note); }
  const big = mid(w) > cx.p.hours * (cx.p.kind === 'busy' ? 4 : 10);
  s += big ? -1.5 : 1;
  why.push('Commitment: ' + hrsText(w) + ', ' + weeksText(w, cx) + ' at half of your ' + cx.p.hours + ' weekly hours.');
  s += w.d <= cx.p.appetite ? 0.5 : w.d === cx.p.appetite + 1 ? 0 : -2;
  if (w.d > cx.p.appetite) why.push('A step above the difficulty you asked for (' + dLabel(w.d).toLowerCase() + ').');
  s -= 0.4 * w.th.reduce((a, x) => a + Math.min(2, cx.avoid[x] || 0), 0);
  if (cx.pathIds.includes(w.id)) { s += 2 - cx.pathIds.indexOf(w.id) * 0.05; why.unshift('On the pathway you adopted.'); }
  if (cx.inq) { const st = cx.inq.seq.find(x => x.id === w.id); if (st && !st.opt) { s += 1.5; why.unshift('An essential step in your active inquiry: ' + cx.inq.short + '.'); } }
  if (w.tr === 'comparative') s -= 0.5;
  if (cx.p.kind === 'new') s += (w.d <= 2 ? 2 : w.d >= 4 ? -3 : 0) + (mid(w) <= 12 ? 1 : 0);
  if (cx.p.genres.includes(w.g)) s += 0.6;
  return { w, s, why };
}
function listNext(cx) { return cx.unread.map(w => scoreNext(w, cx)).sort((a, b) => b.s - a.s); }
function listReturn(cx) {
  const out = [];
  D.works.forEach(w => {
    const st = statusOf(w.id); if (!['studied', 'read', 'familiar', 'sampled'].includes(st) || cx.blocked(w.id)) return;
    const lr = lastRead(w.id), why = []; let s = 0;
    const tierB = w.tier === 'anchor' ? 2 : w.gw || w.tier === 'gateway' ? 1.5 : 0.5;
    if (st === 'read' && lr && daysBetween(lr, cx.t) <= 30 && w.d >= 4) {
      s = 10; why.push('You finished it ' + (daysBetween(lr, cx.t) || 'less than a') + ' day(s) ago and its structure is demanding. A second pass now, even of the opening and the pivotal sections, is when the design becomes visible.');
    } else if (st === 'studied') {
      s = 3 + tierB + interestMatch(w, cx).length * 0.5;
      why.push('You marked it as studied years ago. Before reopening it, try the Reactivate tool on its page: write what you remember, then compare.');
    } else if (st === 'read') {
      const yrs = lr ? daysBetween(lr, cx.t) / 365 : 2; s = 1 + tierB + Math.min(3, yrs);
      why.push(lr ? 'Read once, finished ' + fmtDate(lr) + '.' : 'Read once.');
    } else if (st === 'sampled') { s = 1 + tierB; why.push('You have sampled it. A complete reading, or the recommended selection, would settle whether it is yours.'); }
    else { s = 0.5 + tierB; why.push('You know it well. Books at this level are for rereading at intervals of years.'); }
    if (w.tier === 'anchor') why.push('A mastery anchor: built to be returned to.');
    out.push({ w, s, why, gain: w.m ? w.m.ret : 'A second reading moves attention from what happens to how it is made, and shows what the first reading supplied from expectation.' });
  });
  return out.sort((a, b) => b.s - a.s);
}
function listTangent(cx) {
  const base = cx.current.length ? cx.current : cx.recent;
  const baseIds = new Set(base.map(w => w.id)), out = [];
  cx.unread.forEach(w => {
    const e = edgesOf(w.id).filter(x => x.type !== 'opp').find(x => baseIds.has(x.from === w.id ? x.to : x.from));
    if (!e) return;
    const o = W[e.from === w.id ? e.to : e.from];
    const s = ({ prep: 1.2, inf: 1, theme: 0.8, ctx: 0.6 }[e.type]) + (mid(w) <= 8 ? 1 : 0) + (cx.current.includes(o) ? 1 : 0) + interestMatch(w, cx).length * 0.3;
    out.push({ w, s, why: [CT[e.type] + ', with ' + wl(o) + '. ' + e.note, 'Commitment: ' + hrsText(w) + '.'] });
  });
  if (!out.length) cx.unread.filter(w => mid(w) <= 5).forEach(w => out.push({ w, s: interestMatch(w, cx).length + (w.gw ? 1 : 0),
    why: ['A short excursion (' + hrsText(w) + '). Tangents follow your reading; once you mark works as read or in progress they will be chosen from what those works connect to.'] }));
  return out.sort((a, b) => b.s - a.s);
}
function listCounter(cx) {
  const out = [];
  cx.unread.forEach(w => {
    const e = edgesOf(w.id).find(x => x.type === 'opp' && cx.encSet.has(x.from === w.id ? x.to : x.from));
    if (!e) return;
    const o = W[e.from === w.id ? e.to : e.from];
    out.push({ w, s: 2 + (w.gw ? 1 : 0) + (w.tier === 'anchor' ? 1 : 0) + (cx.recent.includes(o) ? 1.5 : 0),
      why: [(e.to === w.id ? 'Argues against ' : 'Is argued against by ') + wl(o) + ', which you know. ' + e.note, 'Offered to test a position, not to confirm one.'] });
  });
  if (!out.length) cx.unread.filter(w => !interestMatch(w, cx).length && (w.gw || w.tier === 'anchor')).forEach(w => out.push({ w, s: (w.gw ? 1 : 0) + (5 - w.d) * 0.2,
    why: ['Lies outside the interests you named (' + (cx.p.interests.length ? themeNames(cx.p.interests).join(', ') : 'none yet') + ') and is a gateway in its own territory.', 'Counterpoints become specific once you have recorded works that later authors argue against.'] }));
  return out.sort((a, b) => b.s - a.s);
}
function listUnexpected(cx) {
  const pool = cx.unread.filter(w => interestMatch(w, cx).length <= 1).map(w => {
    const neglect = 3 / (1 + (cx.trN[w.tr] || 0)) + 2 / (1 + (cx.gN[w.g] || 0));
    return { w, s: neglect + (w.tr === 'comparative' ? 0.8 : 0) + (mid(w) <= 12 ? 0.6 : 0) - (w.d > cx.p.appetite + 1 ? 1.5 : 0) };
  }).sort((a, b) => b.s - a.s).slice(0, 14);
  const d = new Date(), week = d.getFullYear() + '-' + Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 6048e5);
  const rnd = seeded(week);
  const order = pool.map(x => ({ x, r: rnd() })).sort((a, b) => a.r - b.r).map(o => o.x);
  order.forEach(o => {
    const n = cx.trN[o.w.tr] || 0;
    o.why = [(n ? 'You have recorded ' + n + (n === 1 ? ' work' : ' works') : 'You have recorded nothing yet') + ' from ' + M.traditions[o.w.tr] + '; this is ' + M.genres[o.w.g].toLowerCase() + '.',
      'Drawn by lot, weekly, from the ' + pool.length + ' works least like what you have told the atlas about yourself. It is meant as a surprise, not a prediction.'];
  });
  return order;
}
function recommendations() {
  const cx = recContext(), used = new Set(), out = [];
  const lists = { next: listNext(cx), return: listReturn(cx), tangent: listTangent(cx), counter: listCounter(cx), unexpected: listUnexpected(cx) };
  SLOTS.forEach(([slot, title]) => {
    const cand = lists[slot].filter(c => !used.has(c.w.id));
    if (!cand.length) { out.push({ slot, title, empty: true }); return; }
    const i = (S.rec.skip[slot] || 0) % cand.length, pick = cand[i];
    used.add(pick.w.id);
    const alts = cand.filter((c, j) => j !== i).slice(0, 2).map(c => ({ w: c.w, how: compare(c.w, pick.w) }));
    out.push({ slot, title, w: pick.w, why: pick.why, gain: pick.gain || pick.w.why, prep: pick.w.bg, alts, pleasure: pleasure(pick.w, cx), value: value(pick.w, cx), more: cand.length - 1 });
  });
  return out;
}
function compare(a, b) {
  const parts = [], r = mid(a) / mid(b);
  parts.push(r < 0.6 ? 'shorter' : r > 1.6 ? 'longer' : 'similar length');
  if (a.d !== b.d) parts.push(a.d < b.d ? 'easier going' : 'harder going');
  if (a.g !== b.g) parts.push(M.genres[a.g].toLowerCase());
  if (a.tier === 'anchor' && b.tier !== 'anchor') parts.push('a mastery anchor');
  return parts.join(', ');
}
function recAction(slot, id, act) {
  if (act === 'dismiss') S.rec.dismissed[id] = today();
  else if (act === 'defer') S.rec.deferred[id] = addDays(today(), 60);
  else if (act === 'another') S.rec.skip[slot] = (S.rec.skip[slot] || 0) + 1;
  save();
}

/* ---------- planning ---------- */
const MODES = ['Deep engagement', 'Inquiry', 'Exploration', 'Open curiosity'];
function weekSketch() {
  const p = S.profile, al = S.plan.alloc, tot = al.reduce((a, b) => a + b, 0) || 1, slack = 0.15;
  const usable = p.hours * (1 - slack), recs = recommendations();
  const r = k => recs.find(x => x.slot === k && !x.empty);
  const current = D.works.filter(w => ['reading', 'rereading'].includes(statusOf(w.id)));
  const deep = current.find(w => w.tier === 'anchor') || current[0] || (r('return') || r('next') || {}).w;
  const inq = S.plan.inquiry ? inquiry(S.plan.inquiry) : null;
  const step = inq ? inq.seq.find(s => W[s.id] && !encountered(s.id) && !s.opt) || inq.seq.find(s => W[s.id] && !encountered(s.id)) : null;
  const rows = [
    { mode: MODES[0], hours: usable * al[0] / tot, w: deep, what: deep ? null : 'Nothing in progress. Choose an anchor from the Library.' },
    { mode: MODES[1], hours: usable * al[1] / tot, w: step ? W[step.id] : (r('tangent') || {}).w, what: inq ? (step ? null : 'You have met every work in “' + inq.short + '”. Write its synthesis, or choose another inquiry.') : null, hint: inq ? 'From your active inquiry: ' + inq.short : 'No active inquiry; showing a tangent from your reading.' },
    { mode: MODES[2], hours: usable * al[2] / tot, w: (r('unexpected') || r('counter') || {}).w },
    { mode: MODES[3], hours: usable * al[3] / tot, what: 'Unplanned. Follow a footnote, a question from your notebook, or nothing.' },
    { mode: 'Slack', hours: p.hours * slack, what: 'Left empty on purpose. Weeks rarely go as sketched.' }];
  return rows;
}
function hoursFmt(x) { const r = Math.round(x * 2) / 2; return r < 0.5 ? '¼ h' : r + ' h'; }
function clusterAffinity(c, cx) { return c.seq.reduce((a, s) => a + interestMatch(W[s[0]], cx).length, 0) / c.seq.length; }
// A pathway assembled from the reader's own profile and records, by the same heuristics as the suggestions.
function personalPathway() {
  const cx = recContext(), steps = [], used = new Set();
  const take = (list, n, f) => { const out = []; for (const c of list) { if (out.length >= n) break; if (used.has(c.w.id) || (f && !f(c.w))) continue; used.add(c.w.id); out.push(c.w.id); } return out; };
  const studied = listReturn(cx).filter(c => statusOf(c.w.id) === 'studied');
  if (studied.length) steps.push({ label: 'Reactivate', items: take(studied, 2), note: 'Works you once studied. Reconstruct each from memory before rereading; expect this to go faster than a first reading.' });
  const next = listNext(cx);
  const quick = take(next, 2, w => (w.gw || w.tier === 'gateway') && mid(w) <= Math.max(8, cx.p.hours * 3));
  if (quick.length) steps.push({ label: 'Two gateways', items: quick, note: 'Short works that open a good deal else, fitted to your weekly hours.' });
  const anchor = take(next, 1, w => w.tier === 'anchor' && w.d <= cx.p.appetite + 1);
  if (anchor.length) steps.push({ label: 'One anchor, read whole', items: anchor, note: 'Give it ' + weeksText(W[anchor[0]], cx, 0.6) + ' and reread its opening when you finish.' });
  const best = D.clusters.map(c => ({ c, a: clusterAffinity(c, cx) })).sort((a, b) => b.a - a.a)[0];
  if (best) {
    const ids = best.c.seq.filter(s => !s[2] && !encountered(s[0]) && !used.has(s[0]) && mid(W[s[0]]) <= 15).slice(0, 3).map(s => s[0]);
    ids.forEach(id => used.add(id));
    if (ids.length) steps.push({ label: 'An inquiry: ' + best.c.short, items: ids, note: best.c.q + ' Chosen because it overlaps most with the interests you named.' });
  }
  const odd = take(listUnexpected(cx), 1);
  if (odd.length) steps.push({ label: 'Outside your frame', items: odd, note: 'From a tradition or genre you have recorded least.' });
  steps.push({ label: 'Then', items: [], note: 'Stop and look at your notebook before planning further. Regenerate this pathway whenever your records or preferences change.' });
  return { id: 'personal', title: 'A pathway from your own profile', who: 'Generated on this device from your preferences and reading records.', blurb: 'Assembled by the same local rules as the Today suggestions. It changes as your records change.', steps };
}
