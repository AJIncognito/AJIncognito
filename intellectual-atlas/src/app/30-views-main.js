/* ---------- shell, dialogs, shared widgets ---------- */
const NAV = [['today', 'Today'], ['library', 'Library'], ['inquiries', 'Inquiries'], ['map', 'Connections'], ['notebook', 'Notebook'], ['plan', 'Portfolio'], ['companions', 'Companions'], ['about', 'About'], ['data', 'Data']];
const PARENT = { work: 'library', inquiry: 'inquiries', review: 'notebook', path: 'plan', ai: 'companions', places: 'companions', reading: 'companions', welcome: 'today', stjohns: 'library', lists: 'library', list: 'library' };
const VIEWS = {};
let current = { name: 'today', arg: '' };
function parseHash() { const x = (location.hash || '#today').slice(1), i = x.indexOf('-'); return i < 0 ? { name: x || 'today', arg: '' } : { name: x.slice(0, i), arg: x.slice(i + 1) }; }
function render(keepScroll) {
  current = parseHash();
  const view = VIEWS[current.name] || VIEWS.today;
  const y = window.scrollY, main = $('#main');
  let node;
  try { node = view(current.arg); } catch (e) { node = h('div', { class: 'stack' }, h('h1', { text: 'Something went wrong on this page' }), P(String(e && e.message || e), 'warn'), P('Your data is untouched. Try another section, or export a backup from Data.')); }
  main.replaceChildren(node);
  if (loadProblem) main.prepend(P(loadProblem, 'warn'));
  const top = PARENT[current.name] || current.name;
  $('#nav').replaceChildren(...NAV.map(([k, t]) => h('a', { href: '#' + k, text: t, 'aria-current': k === top ? 'page' : null })));
  document.title = 'The Intellectual Atlas';
  if (keepScroll) window.scrollTo(0, y); else { window.scrollTo(0, 0); }
}
const refresh = () => render(true);
function go(hash) { if (location.hash === '#' + hash) render(); else location.hash = hash; }
function applySettings() {
  const r = document.documentElement;
  if (S.settings.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.settings.theme);
  r.style.fontSize = S.settings.scale + '%';
}
function modal(title, body, actions) {
  const d = $('#dlg');
  const close = () => { if (d.open) d.close(); };
  d.replaceChildren(h('div', { class: 'stack' }, h('h2', { id: 'dlg-title', text: title, style: 'margin:0;border:0;padding:0' }), body,
    h('div', { class: 'row', style: 'justify-content:flex-end' }, (actions || []).map(a => h('button', { type: 'button', class: a.primary ? 'primary' : '', text: a.label, onclick: () => { if (a.run() !== false) close(); } })),
      h('button', { type: 'button', class: 'quiet', text: actions && actions.length ? 'Cancel' : 'Close', onclick: close }))));
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  const f = d.querySelector('textarea,input,select'); if (f) f.focus();
  return close;
}
// The page cannot use confirm(); destructive actions ask in the page itself.
function confirmAct(text, label, run) { modal('Please confirm', P(text), [{ label, primary: true, run }]); }
const WORK_LABELS = {};
function workPicker(ids, onChange, placeholder) {
  const box = h('div', { class: 'stack', style: 'gap:.35rem' });
  const chips = h('div', { class: 'chips' });
  const input = h('input', { type: 'text', list: 'dl-works', placeholder: placeholder || 'Add a work: type an author or title', 'aria-label': 'Add a work', style: 'width:100%' });
  const draw = () => chips.replaceChildren(...ids.map(id => h('button', { type: 'button', class: 'chip', title: 'Remove', text: (W[id] ? wl(W[id]) : id) + ' ×', onclick: () => { ids.splice(ids.indexOf(id), 1); draw(); onChange && onChange(); } })));
  const tryAdd = () => { const id = WORK_LABELS[input.value]; if (id && !ids.includes(id)) { ids.push(id); input.value = ''; draw(); onChange && onChange(); } };
  input.addEventListener('input', tryAdd); input.addEventListener('change', tryAdd);
  draw(); add(box, [chips, input]); return box;
}
function openNote(pre) {
  pre = pre || {};
  const works = (pre.works || []).slice(), clusters = (pre.clusters || []).slice();
  const type = h('select', { id: 'note-type', 'aria-label': 'Kind of note' }, NOTE_TYPES.map(([k, t]) => h('option', { value: k, text: t, selected: k === (pre.type || 'question') })));
  const text = h('textarea', { id: 'note-text', placeholder: 'A question, a passage with its reference, something that surprised you. Use #tags if you like.', value: pre.text || '' });
  const csel = h('select', { id: 'note-inquiry', 'aria-label': 'Link to an inquiry' }, h('option', { value: '', text: 'Link to an inquiry (optional)' }),
    D.clusters.map(c => h('option', { value: c.id, text: c.short, selected: clusters.includes(c.id) })), S.inquiries.map(q => h('option', { value: q.id, text: 'Mine: ' + q.q.slice(0, 50), selected: clusters.includes(q.id) })));
  modal(pre.title || 'Capture', h('div', { class: 'stack' }, type, text, workPicker(works), csel), [{ label: 'Save to notebook', primary: true, run: () => {
    if (!text.value.trim()) { text.focus(); return false; }
    addNote({ type: type.value, text: text.value, works, clusters: csel.value ? [csel.value] : [] });
    toast('Saved to notebook'); refresh();
  } }]);
}
function statusChip(id) { const s = statusOf(id); return h('span', { class: 'status ' + (s === 'none' ? 'none' : ''), text: s === 'none' ? '' : STATUS_LABEL[s] }); }
function itemRow(w, extra) {
  return h('a', { class: 'item', href: '#work-' + w.id },
    h('span', { class: 'mk', title: M.tiers[w.tier][0], text: w.tier === 'anchor' ? 'A' : w.gw || w.tier === 'gateway' ? 'G' : '' }),
    h('span', { class: 'ti' }, h('span', { class: 'au', text: author(w) + '  ' }), h('em', { text: shortT(w) }), extra ? h('span', { class: 'muted small', text: '  ' + extra }) : null),
    h('span', { class: 'meta m2', text: w.date }), h('span', { class: 'meta', text: hrsText(w) }), h('span', { class: 'meta m3' }, statusChip(w.id)));
}
function notFound() { return h('div', { class: 'stack' }, h('h1', { text: 'Not found' }), P('That page does not exist in this atlas.'), h('a', { href: '#library', text: 'Go to the Library' })); }
function noteView(n, opts) {
  const meta = [NOTE_LABEL[n.type], fmtDate(n.ts)].join(' · ');
  const links = h('div', { class: 'row small sans' }, n.works.filter(id => W[id]).map(id => wlink(W[id])), n.clusters.map(id => { const q = inquiry(id); return q ? h('a', { href: '#inquiry-' + id, text: q.short.slice(0, 40) }) : null; }), n.tags.map(t => h('span', { class: 'muted', text: '#' + t })));
  const acts = h('div', { class: 'row' });
  if (!opts || !opts.bare) {
    if (OPEN_TYPES.includes(n.type)) acts.append(h('button', { type: 'button', class: 'quiet', text: n.open ? 'Mark settled' : 'Reopen', onclick: () => { n.open = !n.open; n.resolved = n.open ? '' : today(); save(); refresh(); } }));
    if (OPEN_TYPES.includes(n.type)) acts.append(h('button', { type: 'button', class: 'quiet', text: 'Make an inquiry of this', onclick: () => promote(n) }));
    acts.append(h('a', { class: 'btn quiet', href: '#ai-n-' + n.id, text: 'Ask an AI' }));
    acts.append(h('button', { type: 'button', class: 'quiet', text: 'Edit', onclick: () => editNote(n) }));
    acts.append(h('button', { type: 'button', class: 'quiet', text: 'Delete', onclick: () => confirmAct('Delete this note? This cannot be undone.', 'Delete note', () => { S.notes.splice(S.notes.indexOf(n), 1); save(); refresh(); }) }));
  }
  return h('div', { class: 'note' + (OPEN_TYPES.includes(n.type) && !n.open ? ' done' : '') }, h('div', { class: 'lab', text: meta + (OPEN_TYPES.includes(n.type) ? (n.open ? ' · open' : ' · settled ' + fmtDate(n.resolved)) : '') }), h('div', { class: 'txt', text: n.text }), links, acts);
}
function editNote(n) {
  const works = n.works.slice();
  const type = h('select', { 'aria-label': 'Kind of note' }, NOTE_TYPES.map(([k, t]) => h('option', { value: k, text: t, selected: k === n.type })));
  const text = h('textarea', { value: n.text });
  modal('Edit note', h('div', { class: 'stack' }, type, text, workPicker(works)), [{ label: 'Save', primary: true, run: () => {
    if (!text.value.trim()) return false;
    n.text = text.value.trim(); n.type = type.value; n.works = works;
    n.tags = Array.from(new Set((n.text.match(/#[\p{L}\p{N}_-]+/gu) || []).map(t => t.slice(1).toLowerCase())));
    if (OPEN_TYPES.includes(n.type) && !n.resolved) n.open = true;
    save(); refresh();
  } }]);
}
function promote(n) {
  const q = { id: 'u-' + uid(), q: n.text.split('\n')[0].slice(0, 200), intro: n.text.length > 200 ? n.text : '', created: today(), seq: n.works.filter(id => W[id]).map(id => ({ id, note: '', opt: false })) };
  S.inquiries.push(q); if (!n.clusters.includes(q.id)) n.clusters.push(q.id); save(); go('inquiry-' + q.id);
}

/* ---------- Today ---------- */
VIEWS.today = function () {
  const v = h('div', { class: 'stack', style: 'gap:1.4rem' });
  if (!persist) v.append(P('This browser is not allowing the atlas to save. Everything works for this session; use Data to copy an export before you close the page.', 'warn'));
  const any = Object.keys(S.works).length || S.notes.length;
  if (!S.profile.done && !any) {
    v.append(h('div', { class: 'stack' }, h('h1', { text: 'A companion for reading the great books slowly, and again' }),
      P('The atlas holds ' + D.works.length + ' works, ' + D.clusters.length + ' inquiries that set them arguing with one another, and a notebook for your own questions. It suggests what to read next and says why. It keeps no streaks and sets no targets.', 'lede'),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: '#welcome', text: 'Tell it about your reading (two minutes)' }), h('a', { class: 'btn', href: '#library', text: 'Browse the library' }), h('a', { class: 'btn', href: '#path-foundations', text: 'I am new to all this' })),
      P('Everything below already works without setup. The suggestions are generic until you mark a few books or name some interests.', 'muted small')));
  } else v.append(h('h1', { text: 'Today' }));

  const desk = D.works.filter(w => ['reading', 'rereading'].includes(statusOf(w.id)));
  if (desk.length) {
    const sec = h('section', null, h('h2', { text: 'On the desk' }));
    desk.forEach(w => {
      const r = ws(w.id), open = r.readings.find(x => x.start && !x.end);
      sec.append(h('div', { class: 'note' }, h('div', { class: 'spread' }, h('h3', null, wlink(w)), h('span', { class: 'lab', text: STATUS_LABEL[r.status] + (open ? ' since ' + fmtDate(open.start) : '') })),
        P('At ' + S.profile.hours + ' hours a week with about half given to it: ' + weeksText(w, { p: S.profile }) + ' in all. ' + (w.m ? 'Reading map on its page.' : ''), 'muted small'),
        h('div', { class: 'row' }, h('button', { type: 'button', text: 'Note or question', onclick: () => openNote({ works: [w.id] }) }), h('a', { class: 'btn', href: '#ai-' + w.id, text: 'AI companion' }),
          h('button', { type: 'button', text: 'Finished', onclick: () => { setStatus(w.id, 'read'); toast('Recorded. The reading stays in your history.'); refresh(); } }),
          h('button', { type: 'button', class: 'quiet', text: 'Set aside', onclick: () => { setStatus(w.id, 'aside'); refresh(); } }))));
    });
    v.append(sec);
  }

  const sec = h('section', null, h('div', { class: 'spread' }, h('h2', { text: 'What you might read next', style: 'flex:1' })),
    P('Five suggestions of different kinds, each with its reasons. They come from fixed rules running on this device, not from an AI. ', 'muted small'));
  sec.lastChild.append(h('a', { href: '#about', text: 'How they are made.' }));
  const slips = h('div', { class: 'slips' });
  recommendations().forEach(r => slips.append(slip(r)));
  sec.append(slips); v.append(sec);

  const back = h('section', null, h('h2', { text: 'Worth returning to' }));
  let n = 0;
  D.works.filter(w => ws(w.id).revisit && ws(w.id).revisit.due <= today()).slice(0, 3).forEach(w => {
    n++; const r = rec(w.id), q = w.q[(r.revisit.step || 0) % w.q.length];
    back.append(h('div', { class: 'note' }, lab('A look back · ' + wl(w)), P('Without the book: ' + q),
      h('div', { class: 'row' }, h('button', { type: 'button', text: 'Answer in notebook', onclick: () => { advanceRevisit(w.id); openNote({ type: 'reflection', works: [w.id], text: q + '\n\n' }); } }),
        h('button', { type: 'button', class: 'quiet', text: 'Later', onclick: () => { r.revisit.due = addDays(today(), 14); save(); refresh(); } }),
        h('button', { type: 'button', class: 'quiet', text: 'Stop asking about this book', onclick: () => { delete r.revisit; save(); refresh(); } }))));
  });
  const openQ = S.notes.filter(x => x.open);
  const pickQ = openQ.length > 3 ? [openQ[openQ.length - 1], openQ[openQ.length - 2], openQ[0]] : openQ;
  pickQ.forEach(x => { n++; back.append(noteView(x, { bare: true })); });
  const studied = D.works.filter(w => statusOf(w.id) === 'studied');
  if (studied.length) { n++; back.append(P(studied.length + (studied.length === 1 ? ' work' : ' works') + ' you studied years ago: ')); back.lastChild.append(h('a', { href: '#library', onclick: () => { LF.status = 'studied'; }, text: 'see the list and reactivate one.' })); }
  if (!n) back.append(P('Open questions from your notebook and occasional look-back prompts for finished books will appear here. Nothing is ever overdue.', 'muted'));
  else if (openQ.length > 3) back.append(h('a', { href: '#notebook', class: 'small sans', text: 'All ' + openQ.length + ' open questions' }));
  v.append(back);
  return v;
};
function advanceRevisit(id) { const r = rec(id); if (!r.revisit) return; const step = r.revisit.step + 1; r.revisit = { step, due: addDays(today(), REVISIT[Math.min(step, REVISIT.length - 1)]) }; save(); }
function slip(r) {
  if (r.empty) return h('div', { class: 'slip' }, lab(r.title), P(r.slot === 'return' ? 'Nothing to return to yet. Mark books you have read, or studied years ago, and this slot will propose rereadings.' : 'No candidate at the moment.', 'muted'));
  const w = r.w, st = statusOf(w.id);
  const primary = r.slot === 'return'
    ? (st === 'studied' ? h('a', { class: 'btn primary', href: '#work-' + w.id, text: 'Reactivate' }) : h('button', { type: 'button', class: 'primary', text: 'Begin rereading', onclick: () => { setStatus(w.id, 'rereading'); refresh(); } }))
    : h('button', { type: 'button', class: 'primary', text: 'Start reading', onclick: () => { setStatus(w.id, 'reading'); refresh(); } });
  const act = (label, a, tip) => h('button', { type: 'button', class: 'quiet', title: tip, text: label, onclick: () => { recAction(r.slot, w.id, a); refresh(); } });
  return h('div', { class: 'slip', 'data-slot': r.slot }, lab(r.title), h('h3', null, wlink(w)),
    h('div', { class: 'lab', style: 'margin-top:.2rem', text: [hrsText(w), dLabel(w.d), M.tiers[w.tier][0]].join(' · ') }),
    P(r.gain), h('ul', { class: 'why' }, r.why.map(x => h('li', { text: x }))),
    P('Likely to enjoy: ' + r.pleasure + '. Value for your development: ' + r.value + '.', 'small muted'),
    h('details', null, h('summary', { text: 'Preparation and alternatives' }), P('Helps to know: ' + r.prep, 'small'),
      r.alts.length ? h('p', { class: 'small' }, 'Instead: ', r.alts.map((a, i) => [i ? '; ' : '', wlink(a.w), ' (' + a.how + ')'])) : null),
    h('div', { class: 'row', style: 'margin-top:.5rem' }, primary, r.more ? act('Another', 'another', 'Show a different suggestion of this kind') : null, act('Not now', 'defer', 'Hide for 60 days'), act('Not for me', 'dismiss', 'Do not suggest this again')));
}

/* ---------- Library ---------- */
const LF = { q: '', tier: '', tr: '', g: '', status: '', time: '', th: '', ref: '', sort: 'chron' };
function matchWork(w) {
  if (LF.tier && !(w.tier === LF.tier || (LF.tier === 'gateway' && w.gw))) return false;
  if (LF.tr && w.tr !== LF.tr) return false;
  if (LF.g && w.g !== LF.g) return false;
  if (LF.th && !w.th.includes(LF.th)) return false;
  if (LF.status) { const s = statusOf(w.id); if (LF.status === 'any' ? s === 'none' : s !== LF.status) return false; }
  if (LF.time && mid(w) > +LF.time) return false;
  if (LF.ref) { const [lid, g] = LF.ref.split(':'); if (!(LIST_OF[w.id] || []).some(x => (lid === 'any' || x.l.id === lid) && (!g || x.it.g === g))) return false; }
  if (LF.q) { const hay = (w.a + ' ' + w.t + ' ' + w.why + ' ' + w.lang + ' ' + M.traditions[w.tr] + ' ' + M.genres[w.g] + ' ' + w.th.map(x => M.themes[x]).join(' ')).toLowerCase(); if (!LF.q.toLowerCase().split(/\s+/).every(t => hay.includes(t))) return false; }
  return true;
}
VIEWS.library = function () {
  const v = h('div', { class: 'stack' }, h('h1', { text: 'Library' }),
    P(D.works.length + ' reading units. A marks the ' + D.works.filter(w => w.tier === 'anchor').length + ' mastery anchors; G marks gateways. The categories describe how a work is best approached, not how great it is.', 'muted'));
  if (LISTS.length) v.append(h('p', { class: 'small sans' }, h('a', { href: '#lists', id: 'lnk-lists', text: 'Other canons, for comparison' }), ': ',
    LISTS.map((l, i) => [i ? ' · ' : '', h('a', { href: '#list-' + l.id, id: 'lnk-' + l.id, text: l.short }), ' (' + worksOnList(l).size + ' works here)'])));
  const sel = (key, label, opts) => h('label', { class: 'f' }, label, h('select', { id: 'lf-' + key, onchange: e => { LF[key] = e.target.value; draw(); } }, h('option', { value: '', text: 'All' }), opts.map(([k, t]) => h('option', { value: k, text: t, selected: LF[key] === k }))));
  const q = h('input', { type: 'search', id: 'lf-q', placeholder: 'Author, title, theme', value: LF.q, oninput: e => { LF.q = e.target.value; draw(); } });
  v.append(h('div', { class: 'row', style: 'align-items:flex-end' }, h('label', { class: 'f' }, 'Search', q),
    sel('tier', 'Approach', Object.keys(M.tiers).map(k => [k, M.tiers[k][0]])), sel('tr', 'Tradition', Object.entries(M.traditions)), sel('g', 'Genre', Object.entries(M.genres)), sel('th', 'Theme', Object.entries(M.themes)),
    sel('status', 'My record', [['any', 'Anything I have marked']].concat(STATUS.slice(1))), sel('time', 'Commitment', [['5', 'Up to 5 hours'], ['12', 'Up to 12 hours'], ['25', 'Up to 25 hours']]),
    LISTS.length ? sel('ref', 'On another canon', [['any', 'On any list']].concat(...LISTS.map(l => [[l.id, l.short + ', any ' + l.groupWord]].concat(Object.entries(l.groups).map(([g, t]) => [l.id + ':' + g, l.short + ': ' + t]))))) : null,
    h('label', { class: 'f' }, 'Order', h('select', { id: 'lf-sort', onchange: e => { LF.sort = e.target.value; draw(); } }, [['chron', 'Chronological'], ['author', 'Author'], ['short', 'Shortest first']].map(([k, t]) => h('option', { value: k, text: t, selected: LF.sort === k })))),
    h('button', { type: 'button', class: 'quiet', text: 'Clear', onclick: () => { Object.assign(LF, { q: '', tier: '', tr: '', g: '', status: '', time: '', th: '', ref: '' }); render(); } })));
  const extra = h('div'), list = h('div', { class: 'cat' }), count = h('div', { class: 'lab', 'aria-live': 'polite' });
  v.append(count, extra, list);
  function draw() {
    const ws_ = D.works.filter(matchWork);
    count.textContent = ws_.length + (ws_.length === 1 ? ' work' : ' works');
    extra.replaceChildren();
    if (LF.q.trim().length > 2) {
      const t = LF.q.toLowerCase(), cs = D.clusters.filter(c => (c.q + ' ' + c.short).toLowerCase().includes(t)), ns = S.notes.filter(n => n.text.toLowerCase().includes(t));
      if (cs.length) extra.append(h('p', { class: 'small' }, 'Inquiries: ', cs.map((c, i) => [i ? ' · ' : '', h('a', { href: '#inquiry-' + c.id, text: c.q })])));
      if (ns.length) extra.append(h('p', { class: 'small' }, h('a', { href: '#notebook', onclick: () => { NF.q = LF.q; }, text: ns.length + ' of your notes mention this' })));
    }
    list.replaceChildren();
    if (!ws_.length) { list.append(P('Nothing matches. Loosen a filter.', 'muted')); return; }
    if (LF.sort === 'chron') {
      Object.keys(M.traditions).forEach(tr => { const g = ws_.filter(w => w.tr === tr).sort((a, b) => a.y - b.y); if (!g.length) return; list.append(h('div', { class: 'grp', text: M.traditions[tr] })); g.forEach(w => list.append(itemRow(w))); });
    } else ws_.slice().sort(LF.sort === 'author' ? (a, b) => author(a).split(' ').pop().localeCompare(author(b).split(' ').pop()) : (a, b) => mid(a) - mid(b)).forEach(w => list.append(itemRow(w)));
  }
  draw();
  return v;
};

/* ---------- a work ---------- */
function findLinks(w) {
  const q = encodeURIComponent(author(w).replace(/^(Anonymous|—|Hebrew Bible|New Testament)$/, '') + ' ' + shortT(w)).replace(/%20/g, '+');
  const L = [['WorldCat (libraries)', 'https://search.worldcat.org/search?q=' + q], ['Open Library', 'https://openlibrary.org/search?q=' + q]];
  if (w.y <= 1930) L.push(['Project Gutenberg', 'https://www.gutenberg.org/ebooks/search/?query=' + q], ['Internet Archive', 'https://archive.org/search?query=' + q]);
  if (w.tr === 'greece' || w.tr === 'rome') L.push(['Perseus Digital Library', 'https://www.perseus.tufts.edu/hopper/collection?collection=Perseus:collection:Greco-Roman']);
  if (/Shakespeare/.test(w.a)) L.push(['Folger Shakespeare (free texts)', 'https://www.folger.edu/explore/shakespeares-works/']);
  const S2 = [];
  if (w.sep) S2.push(['Stanford Encyclopedia: ' + w.sep, 'https://plato.stanford.edu/entries/' + w.sep + '/']);
  if (['philosophy', 'political', 'religious', 'science', 'essay'].includes(w.g)) S2.push(['Search the Stanford Encyclopedia', 'https://plato.stanford.edu/search/searcher.py?query=' + q]);
  S2.push(['Google Scholar', 'https://scholar.google.com/scholar?q=' + q], ['JSTOR', 'https://www.jstor.org/action/doBasicSearch?Query=' + q]);
  return { text: L, scholarship: S2 };
}
const ext = ([t, u]) => h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: t });
VIEWS.work = function (id) {
  const w = W[id]; if (!w) return notFound();
  const r = ws(id), st = r.status, fictional = ['novel', 'drama', 'epic'].includes(w.g), met = encountered(id);
  const v = h('article', { class: 'stack' });
  v.append(h('div', { class: 'eyebrow', text: [M.traditions[w.tr], M.genres[w.g], M.tiers[w.tier][0] + (w.gw && w.tier !== 'gateway' ? ' and gateway' : '')].join(' · ') }),
    h('h1', null, h('em', { text: w.t })), P(w.a + ' · ' + w.lang + ' · ' + w.date, 'muted'));
  const sel = h('select', { id: 'work-status', 'aria-label': 'My record of this work', onchange: e => { setStatus(id, e.target.value); refresh(); } }, STATUS.map(([k, t]) => h('option', { value: k, text: t, selected: k === st })));
  v.append(h('div', { class: 'row' }, sel,
    met && st !== 'rereading' && st !== 'reading' ? h('button', { type: 'button', id: 'btn-reread', text: 'Begin a rereading', onclick: () => { setStatus(id, 'rereading'); toast('New reading started. Earlier readings are kept.'); refresh(); } }) : null,
    (st === 'reading' || st === 'rereading') ? h('button', { type: 'button', id: 'btn-finish', text: 'Finished this reading', onclick: () => { setStatus(id, 'read'); refresh(); } }) : null,
    h('button', { type: 'button', text: 'Note or question', onclick: () => openNote({ works: [id] }) }), h('a', { class: 'btn', href: '#ai-' + id, text: 'AI companion' }), h('a', { class: 'btn quiet', href: '#map-' + id, text: 'Show connections' })));

  const dl = h('dl', { class: 'app' });
  const row = (t, ...c) => { dl.append(h('dt', { text: t }), h('dd', null, c.map(x => typeof x === 'string' ? P(x) : x))); };
  row('Why it matters', w.why);
  row('Why the text itself', w.orig);
  row('What to read', w.scope);
  row('Commitment', hrsText(w) + ' of reading. At ' + S.profile.hours + ' hours a week with half given to it, ' + weeksText(w, { p: S.profile }) + '. Estimates assume attentive reading and vary a good deal by reader and edition.');
  row('Difficulty', dLabel(w.d) + '. ' + w.dn);
  row('Helps to know', w.bg);
  row('Editions', w.ed);
  const qs = h('ul', { class: 'q' }, w.q.map(x => h('li', { text: x })));
  row('Questions', fictional && !met ? h('details', null, h('summary', { text: 'Show interpretive questions (they may reveal the plot)' }), qs) : qs);
  const es = edgesOf(id);
  if (es.length) row('Connections', h('ul', { class: 'plain' }, es.map(e => { const o = W[e.from === id ? e.to : e.from]; return h('li', { style: 'margin-bottom:.4rem' }, h('span', { class: 'ctype tag-' + e.type, text: CT[e.type] }), ' ', wlink(o), h('span', { class: 'small', text: ' ' + e.note })); })));
  const cl = (CLUSTERS_OF[id] || []).map(c => C[c]).concat(S.inquiries.filter(q => q.seq.some(s => s.id === id)).map(q => ({ id: q.id, q: q.q })));
  if (cl.length) row('Inquiries', h('ul', { class: 'plain' }, cl.map(c => h('li', null, h('a', { href: '#inquiry-' + c.id, text: c.q })))));
  const pl = D.places.filter(p => p.works.includes(id));
  if (pl.length) row('Places and performances', h('ul', { class: 'plain' }, pl.map(p => h('li', { style: 'margin-bottom:.4rem' }, h('a', { href: '#places', text: p.place }), h('span', { class: 'muted small', text: ' · ' + p.city }), h('div', { class: 'small', text: p.adds })))));
  row('Further', w.next);
  const refs = LIST_OF[id];
  if (refs) row('Other canons', LISTS.filter(l => refs.some(x => x.l === l)).map(l => { const its = refs.filter(x => x.l === l).map(x => x.it);
    return h('p', { class: 'small', 'data-list': l.id }, h('strong', { text: l.short }), ' · ', its.map((it, i) => [i ? '; ' : '', l.groups[it.g] + (it.x ? ' (' + (l.supShort || 'secondary') + ')' : '') + ': ' + (it.t || itemName(it))]),
      ' ', h('a', { class: 'sans', href: '#list-' + l.id + '-' + its[0].g, text: 'see the list' })); }));
  const L = findLinks(w);
  row('Find it', h('p', { class: 'small sans' }, L.text.map((x, i) => [i ? ' · ' : '', ext(x)])), h('p', { class: 'small sans' }, 'Scholarship: ', L.scholarship.map((x, i) => [i ? ' · ' : '', ext(x)])),
    P('These are search links built from the author and title. They open other sites, which need a connection; nothing about you is sent beyond the search words.', 'small muted'));
  v.append(dl);

  if (w.m) {
    const m = w.m, sec = h('section', null, h('h2', { text: 'Mastery record' }));
    const det = (t, body, open) => sec.append(h('details', { open }, h('summary', { text: t }), typeof body === 'string' ? P(body) : body));
    det('Before reading', m.before, !met);
    det('During reading: a map', m.during, st === 'reading' || st === 'rereading');
    det('After reading: open problems and disagreements (assumes you have finished)', m.after);
    det('Critical perspectives', h('ul', { class: 'plain' }, m.critics.map(c => h('li', { style: 'margin-bottom:.5rem' }, h('strong', { text: c[0] }), ', ' + c[1] + '. ', h('span', { text: c[2] })))));
    det('Places, performances, other arts', m.exp);
    det('What it unlocks', m.unlocks);
    det('Reasons to return', m.ret, st === 'read' || st === 'studied' || st === 'familiar');
    v.append(sec);
  }

  const mine = h('section', null, h('h2', { text: 'Your record' }));
  if (r.readings.length) {
    const tb = h('tbody');
    r.readings.forEach((x, i) => tb.append(h('tr', null, h('td', { class: 'num', text: String(i + 1) }), h('td', { class: 'num', text: (x.start ? fmtDate(x.start) : 'date not recorded') + (x.end ? ' to ' + fmtDate(x.end) : ' (in progress)') }),
      h('td', { text: [x.edition, x.scope].filter(Boolean).join('; ') }), h('td', { text: x.note }), h('td', null, h('button', { type: 'button', class: 'quiet', text: 'Edit', onclick: () => editReading(id, x) })))));
    mine.append(h('div', { class: 'scroll' }, h('table', { class: 't', id: 'readings' }, h('thead', null, h('tr', null, ['', 'When', 'Edition and passages', 'How it read this time', ''].map(t => h('th', { text: t })))), tb)));
  } else mine.append(P('No readings recorded. Changing the status above to “Reading now” starts one; or add an earlier reading from memory.', 'muted'));
  mine.append(h('div', { class: 'row' }, h('button', { type: 'button', text: 'Add an earlier reading', onclick: () => editReading(id, null) }),
    r.revisit ? h('span', { class: 'small muted sans', text: 'A look-back prompt is set for ' + fmtDate(r.revisit.due) + '.' }) : null,
    r.revisit ? h('button', { type: 'button', class: 'quiet', text: 'Cancel it', onclick: () => { delete rec(id).revisit; save(); refresh(); } }) : null));
  const notes = S.notes.filter(n => n.works.includes(id));
  if (notes.length) { mine.append(h('h3', { text: 'Your notes on this work', style: 'margin-top:1rem' })); notes.forEach(n => mine.append(noteView(n))); }
  v.append(mine);

  const guide = D.guides.find(g => g.genres.includes(w.g)) || D.guides[0];
  const pr = h('section', null, h('h2', { text: 'Thinking tools' }), P('Optional. They prompt your own judgment and record what you write; the atlas does not grade or measure comprehension.', 'muted small'));
  const recon = h('textarea', { id: 'recon', placeholder: 'With the book closed: what question is it answering? What are its main moves, in order? One scene, image or argument you can still see. What did you think of it then?' });
  pr.append(h('details', { open: st === 'studied', id: 'reactivate' }, h('summary', { text: st === 'studied' ? 'Reactivate: reconstruct it before you reopen it' : 'Closed-book reconstruction' }),
    P(st === 'studied' ? 'Years on, some of this book is forgotten, some has become part of how you think, and some you never took in. Writing first is the way to tell these apart; attempting recall before review also makes what you then read stick better.' : 'Close the book and rebuild its argument or shape from memory. It is harder than rereading and more useful.', 'small'),
    recon, h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', text: 'Save, then compare', onclick: () => {
      if (!recon.value.trim()) { recon.focus(); return; }
      addNote({ type: 'reconstruction', works: [id], text: recon.value });
      modal('Now compare', h('div', { class: 'stack' }, P('Set what you wrote against the work itself. Start with: ' + w.scope), P('A summary of why it matters, for orientation only: ' + w.why, 'small'),
        P('As you read, sort the differences three ways: what you had forgotten; what you remembered wrongly; what you had made your own without remembering where it came from. A returning reader can move quickly through familiar stretches and slow down where memory failed.', 'small')),
        [{ label: 'Record a discrepancy', primary: true, run: () => { setTimeout(() => openNote({ type: 'change', works: [id], text: 'Memory against the text: ' }), 50); } }, { label: 'Begin rereading', run: () => { setStatus(id, 'rereading'); refresh(); } }]);
      refresh();
    } }))));
  const ask = (q, type) => h('li', null, q + ' ', h('button', { type: 'button', class: 'quiet', text: 'Answer', onclick: () => openNote({ type: type || 'reflection', works: [id], text: q + '\n\n' }) }));
  pr.append(h('details', null, h('summary', { text: guide.title + ': ' + guide.lead }), h('ul', { class: 'q' }, guide.prompts.map(q => ask(q))), h('p', { class: 'small' }, h('a', { href: '#reading', text: 'The full guide' }))));
  pr.append(h('details', { open: st === 'rereading' }, h('summary', { text: 'On rereading' }), h('ul', { class: 'q' }, M.rereadPrompts.map(q => ask(q, 'change')))));
  pr.append(h('details', null, h('summary', { text: 'Passage, comparison, application' }), h('ul', { class: 'q' },
    ask('Copy out one passage (with its book, chapter or line reference) and say what it does that a paraphrase would lose.', 'passage'),
    ask('Set this work against one it is connected to. Where do they really disagree, and where only seem to?', 'connection'),
    ask('State in two sentences what this work claims or shows, then apply it to a situation the author could not have known.', 'reflection'),
    ask('Three hundred words: the strongest objection to this work, and its best reply.', 'disagreement'))));
  v.append(pr);
  return v;
};
function editReading(id, x) {
  const isNew = !x; x = x || { id: uid(), start: '', end: '', edition: '', scope: '', note: '' };
  const f = { start: h('input', { type: 'date', value: x.start.slice(0, 10) }), end: h('input', { type: 'date', value: x.end.slice(0, 10) }), edition: h('input', { type: 'text', value: x.edition, placeholder: 'Translator or edition' }),
    scope: h('input', { type: 'text', value: x.scope, placeholder: 'Whole work, or which books, acts, chapters' }), note: h('textarea', { value: x.note, placeholder: 'How it read this time. What you noticed that you had not before.' }) };
  const L = (t, el) => h('label', { class: 'f' }, t, el);
  const acts = [{ label: 'Save reading', primary: true, run: () => {
    const r = rec(id); Object.keys(f).forEach(k => { x[k] = f[k].value; });
    if (isNew) { r.readings.push(x); r.readings.sort((a, b) => (a.start || a.end || '').localeCompare(b.start || b.end || '')); if (r.status === 'none') r.status = x.end && x.end < addDays(today(), -1825) ? 'studied' : 'read'; r.updated = r.updated || today(); }
    save(); refresh();
  } }];
  if (!isNew) acts.push({ label: 'Remove this reading', run: () => { const r = rec(id); r.readings.splice(r.readings.indexOf(x), 1); save(); refresh(); } });
  modal(isNew ? 'Add a reading' : 'Edit reading', h('div', { class: 'stack' }, h('div', { class: 'row' }, L('Began', f.start), L('Finished (leave empty if in progress)', f.end)), L('Edition', f.edition), L('What you read', f.scope), L('Reflection', f.note),
    P('Approximate dates are fine. For a reading decades ago, the first of January of the year will do.', 'small muted')), acts);
}

/* ---------- other canons: reference lists kept beside the catalog ---------- */
const LSTF = { show: 'all', x: true };
VIEWS.lists = function () {
  const v = h('div', { class: 'stack' }, h('div', { class: 'eyebrow', text: 'Library' }), h('h1', { text: 'Other canons' }),
    P('Lists made by others, kept beside the atlas for comparison and never merged into its catalog. Each list is shown as its source prints it, with every entry linked to the atlas records that cover it. Where they agree is reassuring; where they disagree is usually more interesting.', 'lede'));
  const tb = h('tbody');
  LISTS.forEach(l => { const ws_ = worksOnList(l); tb.append(h('tr', null, h('td', null, h('a', { href: '#list-' + l.id, text: l.title })), h('td', { class: 'num', text: String(l.items.length) }),
    h('td', { class: 'num', text: String(l.items.filter(it => it.w).length) }), h('td', { class: 'num', text: ws_.size + ' of ' + D.works.length }))); });
  v.append(h('div', { class: 'scroll' }, h('table', { class: 't', id: 'lists-table' }, h('thead', null, h('tr', null, ['List', 'Entries', 'Entries the atlas covers', 'Atlas works on it'].map(t => h('th', { text: t })))), tb)));
  if (LISTS.length > 1) {
    const all = D.works.filter(w => LISTS.every(l => (LIST_OF[w.id] || []).some(x => x.l === l))), none = D.works.filter(w => !LIST_OF[w.id]);
    v.append(h('h2', { text: 'Agreement and disagreement' }),
      h('p', null, all.length + ' atlas works appear on every list. ', h('a', { href: '#library', onclick: () => { Object.assign(LF, { ref: '', q: '' }); }, text: 'Filter the Library' }), ' by list to see any one.'),
      h('details', { id: 'lists-none' }, h('summary', { text: none.length + ' atlas works are on none of these lists' }), P('Mostly philosophy, political thought, history, the comparative shelf and recent books. A literary canon such as Bloom\'s leaves out most of the first three on principle.', 'small muted'),
        h('p', { class: 'small' }, none.map((w, i) => [i ? ' · ' : '', wlink(w)]))));
  }
  return v;
};
VIEWS.list = function (arg) {
  const i = arg.indexOf('-'), lid = i < 0 ? arg : arg.slice(0, i), l = LIST[lid]; if (!l) return notFound();
  const only = i >= 0 && l.groups[arg.slice(i + 1)] ? arg.slice(i + 1) : '';
  const hasX = l.items.some(it => it.x);
  const v = h('div', { class: 'stack' }, h('div', { class: 'eyebrow' }, h('a', { href: '#lists', text: 'Other canons' })), h('h1', { text: l.title }), P(l.intro, 'muted'),
    h('p', { class: 'small sans' }, 'Source: ', h('a', { href: l.source, target: '_blank', rel: 'noopener noreferrer', text: l.sourceName || l.source }), ', retrieved ' + l.retrieved + '. Entries as printed; a few misspelled names corrected.'));
  const radio = (k, t) => h('button', { type: 'button', class: 'chip' + (LSTF.show === k ? ' on' : ''), 'aria-pressed': LSTF.show === k ? 'true' : 'false', 'data-lstf': k, text: t, onclick: () => { LSTF.show = k; refresh(); } });
  const gs = Object.keys(l.groups);
  v.append(h('div', { class: 'row', style: 'align-items:center' },
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Show' }, radio('all', 'Everything'), radio('in', 'In the atlas'), radio('out', 'Not in the atlas')),
    hasX ? h('label', { class: 'small sans' }, h('input', { type: 'checkbox', id: 'lstf-x', checked: LSTF.x, onchange: e => { LSTF.x = e.target.checked; refresh(); } }), ' Include the ' + (l.supShort || 'secondary') + ' blocks') : null,
    h('span', { class: 'small sans' }, gs.map((g, k) => [k ? ' · ' : '', h('a', { href: '#list-' + l.id + '-' + g, text: l.groups[g] })]), only ? [' · ', h('a', { href: '#list-' + l.id, text: 'All' })] : null)));
  const keep = it => (LSTF.x || !it.x) && (LSTF.show === 'all' || (LSTF.show === 'in' ? !!it.w : !it.w));
  const rowOf = it => h('div', { class: 'refrow' },
    h('div', null, h('span', { class: 'au', text: itemName(it) }), it.t ? h('span', { text: '  ' + it.t }) : null),
    h('div', { class: 'small sans' },
      it.w ? ['In the atlas: ', it.w.map((id, k) => [k ? ', ' : '', wlink(W[id])])] : h('span', { class: 'muted', text: 'Not in the atlas' }),
      it.r ? [it.w ? ' · also by this author: ' : ' · the atlas has: ', it.r.map((id, k) => [k ? ', ' : '', wlink(W[id])])] : null,
      it.sub && l.subjects ? h('span', { class: 'muted', text: ' · ' + it.sub.split('').map(c => l.subjects[c]).join(', ') }) : null));
  let n = 0;
  (only ? [only] : gs).forEach(g => [false, true].forEach(sup => {
    const its = l.items.filter(it => it.g === g && !!it.x === sup && keep(it)); if (!its.length) return; n++;
    const box = h('div', { class: 'cat', 'data-group': g }, h('div', { class: 'grp', text: l.groups[g] + (sup ? ', ' + (l.supLabel || 'secondary') : '') + ' · ' + its.length }));
    let sec = null;
    its.forEach(it => { if (it.sec && it.sec !== sec) { sec = it.sec; box.append(h('div', { class: 'lab', style: 'margin-top:.8rem', text: sec })); } box.append(rowOf(it)); });
    v.append(box);
  }));
  if (!n) v.append(P('Nothing matches.', 'muted'));
  return v;
};
VIEWS.stjohns = arg => VIEWS.list('stjohns' + (arg ? '-' + arg : ''));
