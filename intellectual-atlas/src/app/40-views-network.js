/* ---------- Inquiries ---------- */
function metCount(seq) { const ids = seq.map(s => s.id || s[0]).filter(id => W[id]); return ids.filter(encountered).length + ' of ' + ids.length + ' met'; }
VIEWS.inquiries = function () {
  const v = h('div', { class: 'stack' }, h('h1', { text: 'Inquiries' }),
    P('Each inquiry sets a group of works arguing over one question. They are sequences of encounters, not syllabuses: begin anywhere, stop when the question stops interesting you, and make your own.', 'lede'));
  v.append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', id: 'new-inquiry', text: 'Start an inquiry of my own', onclick: () => {
    const q = h('input', { type: 'text', placeholder: 'A question you want to pursue', style: 'width:100%' });
    modal('A new inquiry', h('div', { class: 'stack' }, q, P('You can add works, notes and a description on the next page.', 'small muted')), [{ label: 'Create', primary: true, run: () => { if (!q.value.trim()) return false; const u = { id: 'u-' + uid(), q: q.value.trim().slice(0, 300), intro: '', created: today(), seq: [] }; S.inquiries.push(u); save(); go('inquiry-' + u.id); } }]);
  } })));
  if (S.inquiries.length) {
    v.append(h('h2', { text: 'Yours' }));
    const l = h('div', { class: 'cat' });
    S.inquiries.forEach(q => l.append(h('a', { class: 'item', style: 'grid-template-columns:minmax(0,1fr) 9rem', href: '#inquiry-' + q.id }, h('span', { text: q.q }), h('span', { class: 'meta', text: q.seq.length + ' works' + (S.plan.inquiry === q.id ? ' · active' : '') }))));
    v.append(l);
  }
  v.append(h('h2', { text: 'Curated' }));
  const l = h('div', { class: 'cat' });
  D.clusters.forEach(c => l.append(h('a', { class: 'item', style: 'grid-template-columns:minmax(0,1fr) 9rem', href: '#inquiry-' + c.id },
    h('span', null, h('span', { text: c.q }), h('span', { class: 'muted small', text: '  ' + c.anchors.map(a => shortT(W[a])).join(', ') })),
    h('span', { class: 'meta', text: metCount(c.seq) + (S.plan.inquiry === c.id ? ' · active' : '') }))));
  v.append(l);
  return v;
};
VIEWS.inquiry = function (id) {
  const q = inquiry(id); if (!q) return notFound();
  return q.user ? userInquiryView(q.user) : curatedInquiryView(q.curated);
};
function activeButton(id) {
  const on = S.plan.inquiry === id;
  return h('button', { type: 'button', class: on ? 'on' : '', id: 'btn-active', text: on ? 'Active inquiry (click to release)' : 'Make this my active inquiry', onclick: () => { S.plan.inquiry = on ? '' : id; save(); refresh(); } });
}
function seqList(seq, essentialOnly) {
  const ol = h('ol', { class: 'plain' }); let n = 0;
  seq.forEach(s => { const w = W[s.id]; if (!w || (essentialOnly && s.opt)) return; n++;
    ol.append(h('li', { style: 'display:grid;grid-template-columns:1.8rem minmax(0,1fr);gap:.4rem;padding:.5rem 0;border-bottom:1px solid var(--faint)' },
      h('span', { class: 'meta sans muted small', text: n + '.' }),
      h('div', null, h('div', { class: 'spread' }, h('span', null, wlink(w), h('span', { class: 'muted small sans', text: '  ' + hrsText(w) + (s.opt ? ' · optional' : '') })), statusChip(w.id)), s.note ? P(s.note, 'small') : null))); });
  return ol;
}
function curatedInquiryView(c) {
  const q = inquiry(c.id), v = h('article', { class: 'stack' });
  let ess = false;
  const holder = h('div');
  const drawSeq = () => holder.replaceChildren(seqList(q.seq, ess));
  v.append(h('div', { class: 'eyebrow', text: 'Inquiry · ' + c.short }), h('h1', { text: c.q }), P(c.intro, 'lede'),
    h('div', { class: 'row' }, activeButton(c.id), h('button', { type: 'button', id: 'btn-adapt', text: 'Copy to my inquiries and adapt', onclick: () => { const u = { id: 'u-' + uid(), q: c.q, intro: c.intro, created: today(), seq: q.seq.map(s => ({ id: s.id, note: s.note, opt: s.opt })) }; S.inquiries.push(u); save(); toast('Copied. This one is yours to change.'); go('inquiry-' + u.id); } }),
      h('a', { class: 'btn quiet', href: '#map-c-' + c.id, text: 'See it on the map' }), h('a', { class: 'btn quiet', href: '#ai-q-' + c.id, text: 'AI interlocutor' })));
  const dl = h('dl', { class: 'app' });
  dl.append(h('dt', { text: 'Where they disagree' }), h('dd', null, P(c.tension)),
    h('dt', { text: 'Anchors' }), h('dd', null, h('p', null, c.anchors.map((a, i) => [i ? ' · ' : '', wlink(W[a])]))),
    h('dt', { text: 'Where to begin' }), h('dd', null, h('p', null, h('strong', { text: 'New to this: ' }), c.entry.n), h('p', null, h('strong', { text: 'Returning: ' }), c.entry.r), h('p', null, h('strong', { text: 'Experienced: ' }), c.entry.x)));
  v.append(dl);
  v.append(h('div', { class: 'spread' }, h('h2', { text: 'A sequence of encounters', style: 'flex:1' })),
    h('label', { class: 'c' }, h('input', { type: 'checkbox', id: 'ess-only', onchange: e => { ess = e.target.checked; drawSeq(); } }), 'Essential works only (' + q.seq.filter(s => !s.opt).length + ' of ' + q.seq.length + ')'),
    P('The notes say what each work adds to, or does to, those before it. The order is pedagogical, not strictly chronological.', 'small muted'), holder);
  drawSeq();
  v.append(h('h2', { text: 'Scholarship' }), h('ul', { class: 'q' }, c.scholarship.map(x => h('li', { text: x }))),
    h('h2', { text: 'Synthesis' }), P(c.synth), h('div', { class: 'row' }, h('button', { type: 'button', text: 'Write it in the notebook', onclick: () => openNote({ type: 'reflection', clusters: [c.id], text: c.q + '\n\n' }) })));
  const ns = S.notes.filter(n => n.clusters.includes(c.id));
  if (ns.length) { v.append(h('h2', { text: 'Your notes on this question' })); ns.forEach(n => v.append(noteView(n))); }
  return v;
}
function userInquiryView(u) {
  const v = h('article', { class: 'stack' });
  const upd = () => { save(); };
  const title = h('input', { type: 'text', id: 'uq-title', value: u.q, style: 'width:100%;font-family:var(--serif);font-size:1.4rem', 'aria-label': 'The question', onchange: e => { u.q = e.target.value.trim().slice(0, 300) || 'Untitled inquiry'; upd(); } });
  const intro = h('textarea', { id: 'uq-intro', value: u.intro, placeholder: 'Why this question, what you already think, what would count as progress.', onchange: e => { u.intro = e.target.value.slice(0, 4000); upd(); } });
  v.append(h('div', { class: 'eyebrow', text: 'Your inquiry · begun ' + fmtDate(u.created) }), title, intro, h('div', { class: 'row' }, activeButton(u.id), h('a', { class: 'btn quiet', href: '#ai-q-' + u.id, text: 'AI interlocutor' })));
  v.append(h('h2', { text: 'Works' }));
  const list = h('div');
  const draw = () => {
    list.replaceChildren();
    if (!u.seq.length) list.append(P('No works yet. Add some below; the order is yours.', 'muted'));
    u.seq.forEach((s, i) => { const w = W[s.id]; if (!w) return;
      const move = d => { const j = i + d; if (j < 0 || j >= u.seq.length) return; u.seq.splice(j, 0, u.seq.splice(i, 1)[0]); upd(); draw(); };
      list.append(h('div', { class: 'note' }, h('div', { class: 'spread' }, h('span', null, (i + 1) + '. ', wlink(w), h('span', { class: 'muted small sans', text: '  ' + hrsText(w) })), statusChip(w.id)),
        h('input', { type: 'text', value: s.note, placeholder: 'Why it is here; what it does to the others', style: 'width:100%;margin-top:.3rem', 'aria-label': 'Note on ' + shortT(w), onchange: e => { s.note = e.target.value.slice(0, 600); upd(); } }),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'quiet', text: 'Up', disabled: i === 0, onclick: () => move(-1) }), h('button', { type: 'button', class: 'quiet', text: 'Down', disabled: i === u.seq.length - 1, onclick: () => move(1) }),
          h('button', { type: 'button', class: 'quiet', text: s.opt ? 'Optional (make essential)' : 'Essential (make optional)', onclick: () => { s.opt = !s.opt; upd(); draw(); } }),
          h('button', { type: 'button', class: 'quiet', text: 'Remove', onclick: () => { u.seq.splice(i, 1); upd(); draw(); } })))); });
  };
  draw();
  const ids = [];
  v.append(list, workPicker(ids, () => { ids.splice(0).forEach(id => { if (!u.seq.some(s => s.id === id)) u.seq.push({ id, note: '', opt: false }); }); upd(); draw(); }, 'Add a work to this inquiry'));
  const others = D.clusters.map(c => [c.id, c.short]).concat(S.inquiries.filter(x => x !== u).map(x => [x.id, 'Mine: ' + x.q.slice(0, 40)]));
  const comb = h('select', { id: 'uq-combine', 'aria-label': 'Combine with another inquiry' }, h('option', { value: '', text: 'Bring in the works of another inquiry…' }), others.map(([k, t]) => h('option', { value: k, text: t })));
  v.append(h('div', { class: 'row' }, comb, h('button', { type: 'button', text: 'Combine', onclick: () => { const o = inquiry(comb.value); if (!o) return; let n = 0; o.seq.forEach(s => { if (W[s.id] && !u.seq.some(x => x.id === s.id)) { u.seq.push({ id: s.id, note: s.note, opt: s.opt }); n++; } }); upd(); draw(); toast(n + ' works added'); } }),
    h('button', { type: 'button', class: 'quiet', text: 'Delete this inquiry', onclick: () => confirmAct('Delete this inquiry? Your notes and reading records are not affected.', 'Delete inquiry', () => { S.inquiries.splice(S.inquiries.indexOf(u), 1); if (S.plan.inquiry === u.id) S.plan.inquiry = ''; save(); go('inquiries'); }) })));
  const ns = S.notes.filter(n => n.clusters.includes(u.id));
  v.append(h('h2', { text: 'Notes on this question' }), h('div', { class: 'row' }, h('button', { type: 'button', text: 'Add a note', onclick: () => openNote({ clusters: [u.id] }) })));
  ns.forEach(n => v.append(noteView(n)));
  return v;
}

/* ---------- Connections: a timeline of works by tradition, with typed relations ---------- */
const LANES = Object.keys(M.traditions);
const BREAKS = [-1250, -800, -500, -400, -300, 0, 200, 600, 1000, 1300, 1500, 1600, 1700, 1800, 1850, 1900, 1950, 2005];
const LANE_NAME = { greece: 'Greece', rome: 'Rome', bible: 'Bible', medieval: 'Medieval', renaissance: 'Renaissance', earlymodern: '17th century', enlightenment: 'Enlightenment', c19: '19th-c. thought', novel: '19th-c. novel', modernism: 'Modernism', modern: 'Modern thought', comparative: 'Comparative' };
const X0 = 104, XW = 930, MAPW = X0 + XW + 22;
function xOf(y) { const n = BREAKS.length - 1; for (let i = 0; i < n; i++) if (y <= BREAKS[i + 1] || i === n - 1) { const t = Math.max(0, Math.min(1, (y - BREAKS[i]) / (BREAKS[i + 1] - BREAKS[i]))); return X0 + (i + t) * (XW / n); } }
let LAYOUT = null;
function layout() {
  if (LAYOUT) return LAYOUT;
  const pos = {}, lanes = []; let y = 34;
  LANES.forEach(tr => {
    const ws_ = D.works.filter(w => w.tr === tr).sort((a, b) => a.y - b.y), rows = [];
    ws_.forEach(w => { const x = xOf(w.y); let r = 0; while (rows[r] != null && x - rows[r] < 11.5) r++; rows[r] = x; pos[w.id] = { x, r }; });
    const hgt = Math.max(1, rows.length) * 11.5 + 16;
    ws_.forEach(w => { pos[w.id].y = y + 12 + pos[w.id].r * 11.5; });
    lanes.push({ tr, y, h: hgt }); y += hgt;
  });
  return (LAYOUT = { pos, lanes, height: y + 8 });
}
const MAPF = { inf: true, opp: true, theme: true, ctx: true, prep: true };
function sv(tag, attrs, ...kids) { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs || {}) if (attrs[k] != null && attrs[k] !== false) { if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]); else el.setAttribute(k, attrs[k]); } kids.flat().forEach(k => k != null && el.appendChild(typeof k === 'object' ? k : document.createTextNode(k))); return el; }
const yearLabel = y => y < 0 ? -y + ' BCE' : String(y);
VIEWS.map = function (arg) {
  const L = layout();
  let selW = null, selC = null;
  if (arg.slice(0, 2) === 'c-') selC = inquiry(arg.slice(2)); else if (W[arg]) selW = W[arg];
  if (!selW && !selC) { const recent = D.works.filter(w => encountered(w.id)).sort((a, b) => (ws(b.id).updated || '').localeCompare(ws(a.id).updated || ''))[0]; selW = recent || W.republic; }
  const v = h('div', { class: 'stack' }, h('h1', { text: 'Connections' }),
    P('Every work, placed by date in the row of its tradition. Recent centuries are stretched so they can be read. Choose a work to see what it answers and what answers it, or an inquiry to see its path.', 'muted'));
  const ids = [];
  const pick = workPicker(ids, () => { if (ids[0]) go('map-' + ids[0]); }, 'Find a work');
  const csel = h('select', { id: 'map-inquiry', 'aria-label': 'Show an inquiry', onchange: e => { if (e.target.value) go('map-c-' + e.target.value); } }, h('option', { value: '', text: 'Show the path of an inquiry…' }),
    D.clusters.map(c => h('option', { value: c.id, text: c.short, selected: selC && selC.id === c.id })), S.inquiries.map(q => h('option', { value: q.id, text: 'Mine: ' + q.q.slice(0, 40), selected: selC && selC.id === q.id })));
  v.append(h('div', { class: 'row', style: 'align-items:flex-start' }, h('div', { style: 'flex:1;min-width:14rem' }, pick), csel));
  const keyLine = t => { const s = sv('svg', { viewBox: '0 0 28 8', 'aria-hidden': 'true' }, sv('path', { class: 'e ' + t, d: 'M0 4 H28' })); return h('label', { class: 'c', style: 'align-items:center' }, h('input', { type: 'checkbox', checked: MAPF[t], onchange: e => { MAPF[t] = e.target.checked; refresh(); } }), s, CT[t]); };
  if (selW) v.append(h('div', { class: 'key' }, Object.keys(CT).map(keyLine)));

  const svg = sv('svg', { viewBox: '0 0 ' + MAPW + ' ' + L.height, role: 'img', 'aria-label': 'Timeline of all works by tradition. The list below the chart gives the same connections as text.' });
  BREAKS.forEach((b, i) => { if (i === 0) return; const x = xOf(b); svg.append(sv('path', { class: 'lane', d: 'M' + x + ' 22 V' + (L.height - 6) }), sv('text', { x, y: 14, 'text-anchor': i === BREAKS.length - 1 ? 'end' : 'middle' }, i === BREAKS.length - 1 ? 'today' : yearLabel(b))); });
  L.lanes.forEach(l => svg.append(sv('path', { class: 'lane', d: 'M4 ' + l.y + ' H' + (MAPW - 4) }), sv('text', { x: 6, y: l.y + 15 }, LANE_NAME[l.tr])));
  const linked = new Map(), gEdges = sv('g', {}), gLabels = sv('g', {});
  const boxes = [];
  const label = (w, n) => { const p = L.pos[w.id], t = (n ? n + '. ' : '') + (shortT(w).length > 22 ? shortT(w).slice(0, 21) + '…' : shortT(w)), wd = t.length * 5.7 + 6;
    const hit = b => boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    let best = null, first = null;
    search: for (const dy of [-8, 17, -20, 29, -32, 41]) for (const dx of [0, -wd / 2 - 8, wd / 2 + 8]) {
      const x = Math.max(X0 + wd / 2, Math.min(MAPW - wd / 2 - 2, p.x + dx)), y = Math.max(30, p.y + dy), c = { x, y, b: [x - wd / 2, y - 10, x + wd / 2, y + 3] };
      if (!first) first = c;
      if (!hit(c.b)) { best = c; break search; }
    }
    best = best || first;
    boxes.push(best.b); gLabels.append(sv('text', { class: 'lbl', x: best.x, y: best.y, 'text-anchor': 'middle' }, t)); };
  const pending = [];
  if (selW) {
    const a = L.pos[selW.id];
    edgesOf(selW.id).filter(e => MAPF[e.type]).forEach((e, i) => { const o = W[e.from === selW.id ? e.to : e.from], b = L.pos[o.id];
      linked.set(o.id, e); const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 - 26 - Math.abs(a.x - b.x) * 0.07;
      gEdges.append(sv('path', { class: 'e ' + e.type, d: 'M' + a.x + ' ' + a.y + ' Q' + cx + ' ' + cy + ' ' + b.x + ' ' + b.y }));
      pending.push(o); });
    boxes.push([a.x - 7, a.y - 7, a.x + 7, a.y + 7]); label(selW, 0); pending.forEach(o => label(o, 0));
  } else if (selC) {
    const pts = selC.seq.filter(s => W[s.id]).map(s => L.pos[s.id]);
    gEdges.append(sv('path', { class: 'seq', d: pts.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ') }));
    selC.seq.filter(s => W[s.id]).forEach((s, i) => { linked.set(s.id, true); label(W[s.id], i + 1); });
  }
  svg.append(gEdges);
  D.works.forEach(w => { const p = L.pos[w.id]; const cls = ['w', w.tier === 'anchor' ? 'anchor' : '', encountered(w.id) ? 'enc' : '', selW && selW.id === w.id ? 'sel' : '', linked.has(w.id) ? 'link' : '', (selW || selC) && !linked.has(w.id) && !(selW && selW.id === w.id) ? 'dim' : ''].join(' ');
    svg.append(sv('circle', { class: cls, cx: p.x, cy: p.y, r: w.tier === 'anchor' ? 5 : 4, onclick: () => go('map-' + w.id) }, sv('title', {}, wl(w) + ' (' + w.date + ')'))); });
  svg.append(gLabels);
  v.append(h('div', { class: 'mapbox' }, svg), P('Filled dots are works you have met; larger dots are mastery anchors. Scroll sideways on a small screen.', 'small muted'));

  if (selW) {
    const es = edgesOf(selW.id).filter(e => MAPF[e.type]);
    v.append(h('h2', null, h('em', { text: shortT(selW) }), ' · ' + author(selW)), P(selW.why), h('div', { class: 'row' }, h('a', { class: 'btn', href: '#work-' + selW.id, text: 'Open its page' })));
    const sorted = es.slice().sort((x, y) => W[x.from === selW.id ? x.to : x.from].y - W[y.from === selW.id ? y.to : y.from].y);
    v.append(h('ul', { class: 'plain', id: 'map-list' }, sorted.map(e => { const o = W[e.from === selW.id ? e.to : e.from];
      return h('li', { style: 'padding:.45rem 0;border-bottom:1px solid var(--faint)' }, h('span', { class: 'ctype tag-' + e.type, text: CT[e.type] }), h('span', { class: 'muted small sans', text: e.to === selW.id ? '  looks back to  ' : '  taken up by  ' }), h('a', { href: '#map-' + o.id, text: wl(o) }), h('span', { class: 'muted small sans', text: '  ' + o.date }), P(e.note, 'small')); })));
    if (!es.length) v.append(P('No connections of the selected kinds are recorded for this work.', 'muted'));
    v.append(P('“Direct influence or response” is used only where a relation is documented or generally accepted by scholars; the note says when it is argued or uncertain. “Thematic resemblance” claims no historical link.', 'small muted'));
  } else if (selC) {
    v.append(h('h2', { text: selC.q }), P('The line follows the reading order of the inquiry, which is why it doubles back in time.', 'small muted'), h('div', { class: 'row' }, h('a', { class: 'btn', href: '#inquiry-' + selC.id, text: 'Open the inquiry' })), seqList(selC.seq));
  }
  return v;
};

/* ---------- Notebook ---------- */
const NF = { q: '', type: '', open: false, tag: '' };
VIEWS.notebook = function () {
  const v = h('div', { class: 'stack' }, h('div', { class: 'spread' }, h('h1', { text: 'Notebook' }), h('div', { class: 'row' }, h('a', { class: 'btn', href: '#review', text: 'Review' }), h('a', { class: 'btn quiet', href: '#data', text: 'Export' }))),
    P('For questions, passages, surprises, disagreements and changes of mind. A line is enough. Link a note to works or an inquiry if it helps you find it later.', 'muted'));
  const works = [];
  const type = h('select', { id: 'nb-type', 'aria-label': 'Kind of note' }, NOTE_TYPES.map(([k, t]) => h('option', { value: k, text: t })));
  const text = h('textarea', { id: 'nb-text', placeholder: 'What are you wondering about?', style: 'min-height:4.5rem' });
  v.append(h('div', { class: 'box stack' }, text, workPicker(works), h('div', { class: 'row' }, type, h('button', { type: 'button', class: 'primary', id: 'nb-save', text: 'Save', onclick: () => { if (!text.value.trim()) { text.focus(); return; } addNote({ type: type.value, text: text.value, works: works.slice() }); toast('Saved'); refresh(); } }))));
  const tags = {}; S.notes.forEach(n => n.tags.forEach(t => { tags[t] = (tags[t] || 0) + 1; }));
  const list = h('div'), count = h('div', { class: 'lab' });
  v.append(h('div', { class: 'row', style: 'align-items:flex-end' },
    h('label', { class: 'f' }, 'Search notes', h('input', { type: 'search', id: 'nf-q', value: NF.q, oninput: e => { NF.q = e.target.value; draw(); } })),
    h('label', { class: 'f' }, 'Kind', h('select', { id: 'nf-type', onchange: e => { NF.type = e.target.value; draw(); } }, h('option', { value: '', text: 'All' }), NOTE_TYPES.map(([k, t]) => h('option', { value: k, text: t, selected: NF.type === k })))),
    Object.keys(tags).length ? h('label', { class: 'f' }, 'Tag', h('select', { id: 'nf-tag', onchange: e => { NF.tag = e.target.value; draw(); } }, h('option', { value: '', text: 'All' }), Object.keys(tags).sort().map(t => h('option', { value: t, text: '#' + t + ' (' + tags[t] + ')', selected: NF.tag === t })))) : null,
    h('label', { class: 'c' }, h('input', { type: 'checkbox', id: 'nf-open', checked: NF.open, onchange: e => { NF.open = e.target.checked; draw(); } }), 'Open questions only')), count, list);
  function draw() {
    const t = NF.q.toLowerCase();
    const ns = S.notes.filter(n => (!NF.type || n.type === NF.type) && (!NF.open || n.open) && (!NF.tag || n.tags.includes(NF.tag)) &&
      (!t || (n.text + ' ' + n.works.map(id => W[id] ? wl(W[id]) : '').join(' ')).toLowerCase().includes(t)));
    count.textContent = ns.length + (ns.length === 1 ? ' note' : ' notes') + (S.notes.length !== ns.length ? ' of ' + S.notes.length : '');
    list.replaceChildren();
    if (!S.notes.length) list.append(P('Nothing yet. The first note is the hard one.', 'muted'));
    let month = '';
    ns.forEach(n => { const m = n.ts.slice(0, 7); if (m !== month) { month = m; list.append(h('div', { class: 'lab', style: 'margin-top:1.2rem;border-bottom:1px solid var(--rule);padding-bottom:.3rem', text: new Date(m + '-15').toLocaleDateString(undefined, { year: 'numeric', month: 'long' }) })); } list.append(noteView(n)); });
  }
  draw();
  return v;
};
let REVIEW_DAYS = 365;
VIEWS.review = function () {
  const since = REVIEW_DAYS ? addDays(today(), -REVIEW_DAYS) : '';
  const ns = S.notes.filter(n => !since || n.ts.slice(0, 10) >= since);
  const v = h('div', { class: 'stack' }, h('div', { class: 'eyebrow', text: 'Notebook' }), h('h1', { text: 'A look back' }),
    P('Patterns counted from your own notes and reading records. Counting is all the atlas does here; the interpreting is yours, or an AI adviser\'s if you choose to hand it the record.', 'muted'),
    h('div', { class: 'row' }, h('label', { class: 'f' }, 'Period', h('select', { id: 'review-period', onchange: e => { REVIEW_DAYS = +e.target.value; refresh(); } }, [[90, 'Last 90 days'], [365, 'Last year'], [0, 'Everything']].map(([k, t]) => h('option', { value: k, text: t, selected: REVIEW_DAYS === k })))),
      h('a', { class: 'btn', href: '#ai-adviser', text: 'Prepare an AI adviser prompt' })));
  if (!ns.length && !Object.keys(S.works).length) { v.append(P('There is nothing to review yet. Come back after a few weeks of reading and note-taking.', 'muted')); return v; }
  const sec = (t, node) => { v.append(h('h2', { text: t }), node); };
  const finished = []; Object.keys(S.works).forEach(id => W[id] && S.works[id].readings.forEach(r => { if (r.end && (!since || r.end >= since)) finished.push({ w: W[id], r }); }));
  sec('Readings finished', finished.length ? h('ul', { class: 'plain' }, finished.sort((a, b) => a.r.end.localeCompare(b.r.end)).map(x => h('li', null, wlink(x.w), h('span', { class: 'muted small sans', text: '  ' + fmtDate(x.r.end) + (S.works[x.w.id].readings.filter(y => y.end && y.end <= x.r.end).length > 1 ? ' · a rereading' : '') })))) : P('None recorded in this period.', 'muted'));
  const byWork = {}; ns.forEach(n => n.works.forEach(id => { if (W[id]) byWork[id] = (byWork[id] || 0) + 1; }));
  const topW = Object.keys(byWork).sort((a, b) => byWork[b] - byWork[a]).slice(0, 8);
  sec('Works you kept writing about', topW.length ? h('ul', { class: 'plain' }, topW.map(id => h('li', null, wlink(W[id]), h('span', { class: 'muted small sans', text: '  ' + byWork[id] + (byWork[id] === 1 ? ' note' : ' notes') })))) : P('No notes are linked to works yet.', 'muted'));
  const th = {}; ns.forEach(n => n.works.forEach(id => W[id] && W[id].th.forEach(t => { th[t] = (th[t] || 0) + 1; })));
  const tg = {}; ns.forEach(n => n.tags.forEach(t => { tg[t] = (tg[t] || 0) + 1; }));
  const topT = Object.keys(th).sort((a, b) => th[b] - th[a]).slice(0, 6), topG = Object.keys(tg).sort((a, b) => tg[b] - tg[a]).slice(0, 10);
  sec('Recurring concerns', (topT.length || topG.length) ? h('div', { class: 'stack' }, topT.length ? P('Themes of the works you annotated most: ' + topT.map(t => M.themes[t].toLowerCase() + ' (' + th[t] + ')').join(', ') + '.') : null, topG.length ? P('Your own tags: ' + topG.map(t => '#' + t + ' (' + tg[t] + ')').join(', ') + '.') : null) : P('Not enough yet.', 'muted'));
  const stale = S.notes.filter(n => n.open && n.ts.slice(0, 10) < addDays(today(), -60));
  sec('Lines of inquiry left open more than two months', stale.length ? h('div', null, stale.slice(0, 12).map(n => noteView(n))) : P('None. Either you settle things or you have not been asking.', 'muted'));
  const ch = ns.filter(n => n.type === 'change' || n.type === 'disagreement');
  sec('Changes of mind and disagreements', ch.length ? h('div', null, ch.slice(0, 12).map(n => noteView(n, { bare: true }))) : P('None recorded. Worth asking why not.', 'muted'));
  const cross = ns.filter(n => new Set(n.works.filter(id => W[id]).map(id => W[id].tr)).size > 1);
  sec('Connections across traditions', cross.length ? h('div', null, cross.slice(0, 12).map(n => noteView(n, { bare: true }))) : P('No note yet links works from different traditions.', 'muted'));
  const trs = {}; D.works.forEach(w => { if (encountered(w.id)) trs[w.tr] = (trs[w.tr] || 0) + 1; });
  const tb = h('tbody'); LANES.forEach(tr => tb.append(h('tr', null, h('td', { text: M.traditions[tr] }), h('td', { class: 'num', text: (trs[tr] || 0) + ' of ' + D.works.filter(w => w.tr === tr).length }))));
  sec('Where you have been', h('div', { class: 'scroll' }, h('table', { class: 't', style: 'max-width:32rem' }, h('thead', null, h('tr', null, h('th', { text: 'Tradition' }), h('th', { text: 'Works met' }))), tb)));
  v.append(P('This table is a map of acquaintance, not a score. Knowing six of these books well is worth more than having passed through sixty.', 'small muted'));
  return v;
};
