/* ---------- Portfolio ---------- */
VIEWS.plan = function () {
  const p = S.profile, al = S.plan.alloc;
  const v = h('div', { class: 'stack' }, h('h1', { text: 'Reading portfolio' }),
    P('Several kinds of reading at once, in proportions you choose. It is a sketch to steer by. Departing from it is not failure; an unplanned month on one author is often the best thing that happens.', 'lede'));
  const hours = h('input', { type: 'number', id: 'plan-hours', min: '0.5', max: '40', step: '0.5', value: p.hours, style: 'width:5.5rem', onchange: e => { p.hours = num(+e.target.value, 0.5, 40, 4); save(); refresh(); } });
  const app = h('select', { id: 'plan-appetite', onchange: e => { p.appetite = +e.target.value; save(); refresh(); } }, [1, 2, 3, 4, 5].map(i => h('option', { value: i, text: dLabel(i), selected: p.appetite === i })));
  v.append(h('div', { class: 'row', style: 'align-items:flex-end' }, h('label', { class: 'f' }, 'Hours a week I can really give', hours), h('label', { class: 'f' }, 'Difficulty I have appetite for now', app), h('a', { class: 'btn quiet', href: '#welcome', text: 'Interests and other preferences' })));
  v.append(h('h2', { text: 'Proportions' }));
  const tot = al.reduce((a, b) => a + b, 0) || 1;
  v.append(h('div', { class: 'row', style: 'align-items:flex-end' }, MODES.map((m, i) => h('label', { class: 'f' }, m + ' %', h('input', { type: 'number', id: 'alloc-' + i, min: '0', max: '100', step: '5', value: al[i], style: 'width:5rem', onchange: e => { al[i] = num(+e.target.value, 0, 100, 0); save(); refresh(); } }))),
    h('button', { type: 'button', class: 'quiet', text: 'Back to 40 / 30 / 20 / 10', onclick: () => { S.plan.alloc = [40, 30, 20, 10]; save(); refresh(); } })));
  v.append(h('div', { class: 'bar', role: 'img', 'aria-label': MODES.map((m, i) => m + ' ' + Math.round(al[i] / tot * 100) + ' percent').join(', ') }, al.map(a => h('i', { style: 'width:' + (a / tot * 85) + '%' })), h('i', { style: 'width:15%' })),
    P('The last 15 percent of every week is left as slack. ' + (tot !== 100 ? 'Your numbers sum to ' + tot + '; they are treated as proportions.' : ''), 'small muted'));
  v.append(h('h2', { text: 'A week, sketched' }));
  const tb = h('tbody');
  weekSketch().forEach(r => tb.append(h('tr', null, h('td', { text: r.mode }), h('td', { class: 'num', text: hoursFmt(r.hours) }), h('td', null, r.what ? r.what : r.w ? [wlink(r.w), h('span', { class: 'muted', text: ' · ' + hrsText(r.w) + ' in all' })] : 'Nothing suggested yet.', r.hint ? h('div', { class: 'muted small', text: r.hint }) : null))));
  v.append(h('div', { class: 'scroll' }, h('table', { class: 't', id: 'week' }, h('thead', null, h('tr', null, ['Kind of reading', 'About', 'What'].map(t => h('th', { text: t })))), tb)));
  const cur = D.works.filter(w => ['reading', 'rereading'].includes(statusOf(w.id)));
  if (cur.length) {
    v.append(h('h2', { text: 'In progress, at this pace' }));
    const share = al[0] / tot * 0.85 / Math.max(1, cur.length);
    v.append(h('ul', { class: 'q' }, cur.map(w => h('li', null, wlink(w), ': ' + hrsText(w) + ', so ' + weeksText(w, { p }, Math.max(0.1, share)) + ' if your deep-reading hours are shared among ' + cur.length + (cur.length === 1 ? ' book.' : ' books.')))));
    if (cur.length > 3) v.append(P('More than three books in progress usually means none is being read. Setting one aside on purpose is a respectable decision.', 'small muted'));
  }
  const aside = D.works.filter(w => statusOf(w.id) === 'aside');
  if (aside.length) v.append(h('h2', { text: 'Set aside on purpose' }), h('p', null, aside.map((w, i) => [i ? ' · ' : '', wlink(w)])));
  v.append(h('h2', { text: 'Starting pathways' }), P('Ready-made routes for different situations. Adopting one only makes its works likelier to be suggested.', 'small muted'));
  const l = h('div', { class: 'cat' });
  [{ id: 'personal', title: 'A pathway from your own profile', who: 'Generated from your preferences and records.' }].concat(D.pathways).forEach(x => l.append(h('a', { class: 'item', style: 'grid-template-columns:minmax(0,1fr) 6rem', href: '#path-' + x.id }, h('span', null, h('span', { text: x.title }), h('span', { class: 'muted small', text: '  ' + x.who })), h('span', { class: 'meta', text: S.plan.pathway === x.id ? 'adopted' : '' }))));
  v.append(l);
  return v;
};
VIEWS.path = function (id) {
  const x = id === 'personal' ? personalPathway() : D.pathways.find(p => p.id === id); if (!x) return notFound();
  const all = x.steps.flatMap(s => s.items).map(i => W[i]), lo = all.reduce((a, w) => a + w.hrs[0], 0), hi = all.reduce((a, w) => a + w.hrs[1], 0), on = S.plan.pathway === x.id;
  const v = h('article', { class: 'stack' }, h('div', { class: 'eyebrow', text: 'Pathway' }), h('h1', { text: x.title }), P(x.who, 'muted'), P(x.blurb, 'lede'),
    P(all.length + ' works, roughly ' + lo + '–' + hi + ' hours of reading if everything were read whole; many steps name a selection. At ' + S.profile.hours + ' hours a week that is on the order of ' + Math.round(lo / S.profile.hours) + '–' + Math.round(hi / S.profile.hours) + ' weeks, before slack.', 'small muted'));
  if (id !== 'personal') v.append(h('div', { class: 'row' }, h('button', { type: 'button', class: on ? 'on' : 'primary', id: 'btn-adopt', text: on ? 'Adopted (click to release)' : 'Adopt this pathway', onclick: () => { S.plan.pathway = on ? '' : x.id; save(); refresh(); } })));
  else if (!S.profile.done) v.append(P('You have not yet described your reading, so this is built from defaults. ', 'warn')), v.lastChild.append(h('a', { href: '#welcome', text: 'Describe it now.' }));
  x.steps.forEach(s => v.append(h('div', { class: 'note' }, lab(s.label), s.items.length ? h('ul', { class: 'plain' }, s.items.map(i => h('li', { class: 'spread' }, h('span', null, wlink(W[i]), h('span', { class: 'muted small sans', text: '  ' + hrsText(W[i]) })), statusChip(i)))) : null, s.note ? P(s.note, 'small') : null)));
  return v;
};

/* ---------- Companions ---------- */
VIEWS.companions = function () {
  const v = h('div', { class: 'stack' }, h('h1', { text: 'Companions' }), P('What to keep beside the book: an interlocutor, a critic who disagrees with you, a place, a way of reading suited to the kind of text.', 'lede'));
  const dl = h('dl', { class: 'app' });
  [['#ai', 'An AI interlocutor', 'Builds a prompt for the AI system of your choice, in one of eleven roles from orientation to adversarial critic, with rules against invented quotations and flattery. You choose which of your notes it includes.'],
   ['#places', 'Places and performances', D.places.length + ' sites, museums, cities, productions and pieces of music, with what each adds to a particular work. Italy first.'],
   ['#reading', 'Ways of reading', 'Short guides for philosophy, fiction, poetry, drama, history, political thought and religious texts.']].forEach(([u, t, d]) => dl.append(h('dt', null, h('a', { href: u, text: t, style: 'font-family:var(--serif);font-size:1.05rem;text-transform:none;letter-spacing:0' })), h('dd', null, P(d))));
  v.append(dl, h('h2', { text: 'Critics in disagreement' }), P('For each mastery anchor, a small set of readers who do not agree. One line cannot do a critic justice; these are pointers.', 'small muted'));
  D.works.filter(w => w.m).forEach(w => v.append(h('details', null, h('summary', { text: wl(w) }), h('ul', { class: 'plain' }, w.m.critics.map(c => h('li', { style: 'margin-bottom:.45rem' }, h('strong', { text: c[0] }), ', ' + c[1] + '. ' + c[2]))), h('p', { class: 'small' }, wlink(w, 'Open the work')))));
  return v;
};
const AI_RULES = ["Do not invent quotations, line or page references, or citations. If you are not certain a quotation is exact, paraphrase and say so. If you are not sure a book or article exists as you describe it, say that plainly.",
  "Keep three things apart and label them: what is documented (the text, dates, established scholarship), what is interpretation, and what is your own speculation.",
  "Respect the boundary under WHERE I AM. Do not reveal or allude to anything in the work beyond it. If an answer needs later material, tell me so and stop.",
  "Present competing interpretations fairly, including those you find weaker, and say who holds them where you reliably can.",
  "Challenge my reasoning. Do not flatter me. If my reading is thin, conventional or contradicted by the text, say so and show me where.",
  "Say when you are uncertain, and be frank about the limits of what you know about this text, this translation and its scholarship.",
  "Keep sending me back to the primary text: name the book, chapter, act, scene or section I should reread. Use references that hold across editions.",
  "Never give me a summary as a substitute for reading. If I ask about a part I have not read, give orientation only."];
const AI_MODES = [
  { id: 'orientation', name: 'Orientation', blurb: 'Before you begin: context, without spoilers or a ready-made interpretation.', task: "I am about to read this work and want orientation, not interpretation. Give me (a) the minimum historical and intellectual context I need, (b) what kind of text this is and how its form works, (c) three or four things to watch for, phrased as questions, and (d) the ways first-time or returning readers most often go wrong. Do not tell me what the work means.", first: "Begin by asking me one question about what I already know or remember, then proceed." },
  { id: 'companion', name: 'Reading companion', blurb: 'While reading: look into something that has come up.', task: "I am in the middle of reading. Help me with the question below as a well-read companion would: clarify references, vocabulary, context and structure, and point me to the lines that bear on it. Keep answers short enough that I get back to the book quickly.", first: "If my question depends on something later in the work, say so without revealing it." },
  { id: 'close', name: 'Close-reading partner', blurb: 'One passage: language, structure, ambiguity.', task: "I will paste or cite a passage. Work through it with me closely: diction, syntax, rhythm or structure, imagery, what is ambiguous, how it sits in its immediate context. Offer at least two readings that genuinely differ and say what in the language supports each. If I am working from a translation, say what you can and cannot know about the original wording, and do not quote the original unless you are certain of it.", first: "If the passage is not below, ask for it. Ask what I notice first before offering your own observations." },
  { id: 'socratic', name: 'Socratic seminar', blurb: 'Tests your interpretation with questions and withholds the answer.', task: "Act as a seminar leader in the great-books manner. I will state an interpretation. Do not tell me whether it is right. Ask one question at a time that tests it against the text: what it cannot account for, what it assumes, which passage cuts against it. Withhold your own interpretation unless I have asked for it three times.", first: "Begin with a question about the text itself, not about my feelings toward it." },
  { id: 'historian', name: 'Intellectual historian', blurb: 'Where an idea came from, what this work did to it, what happened next.', task: "Trace the idea or problem I name below: where it comes from before this work, what this work does to it, and how it was received, transformed or attacked afterward. Distinguish documented lines of influence (the author read X, cites Y) from resemblances and from later scholarly constructions. Give dates. Name the scholars associated with each account where you are confident, and flag where the history is disputed.", first: "Begin by restating the idea in the author's own terms, then go backward before going forward." },
  { id: 'adversary', name: 'Adversarial critic', blurb: 'The strongest case against your position.', task: "I will state a position about this work, or one I hold because of it. Build the strongest case against it: the best rival interpretation, the textual evidence I have neglected, the objection a serious critic or a later thinker would raise. Do not soften it and do not end by reassuring me. After I reply, tell me which of my responses succeeded and which did not.", first: "Start by restating my position more strongly than I did, so that we agree on what is being attacked." },
  { id: 'comparative', name: 'Comparative interlocutor', blurb: 'Several works together: real kinship or surface likeness?', task: "Help me think about these works together. Identify where they address the same question and where the similarity is only verbal or superficial. For each proposed parallel say whether there is a documented historical link, a shared source, or none. Then propose the one comparison that would most repay a week of rereading, with the specific sections to set side by side.", first: "Begin by asking what prompted me to connect them." },
  { id: 'scholarship', name: 'Scholarship guide', blurb: 'The secondary literature and its disagreements.', task: "Map the secondary literature for me: the main schools of interpretation, and the few books, essays or chapters a serious non-specialist should know, with what each argues and where they disagree. Prefer a short list I can trust to a long one I cannot. For every item say how confident you are that it exists as described; if you are unsure of a title, date or author, say so instead of guessing. Tell me how to verify each in a library catalogue.", first: "Begin with the two or three live disagreements, then the readings." },
  { id: 'curiosity', name: 'Curiosity engine', blurb: 'Promising tangents from a passage or question.', task: "From the passage or question below, suggest five tangents worth an hour or an evening each: a source the author was reading, a historical circumstance, a painting or piece of music, a rival treatment in another tradition, a modern discussion. For each, say in one sentence why it is promising and exactly what I should look at first. At least one should lie far from my stated interests.", first: "Keep each suggestion concrete enough to act on tonight." },
  { id: 'assessor', name: 'Comprehension check', blurb: 'Finds the gaps in your account and sends you back to passages.', task: "Test my understanding. I will give my account of the work or section in my own words (below, or when you ask). Identify what I have right, what is vague, what is mistaken, and what important thing is missing. Then ask me three questions that require reasoning from the text and not recall of facts, one at a time. Finish by naming the specific sections I should reread, and why. Be exact, not encouraging. This is a self-check and not a grade.", first: "If my account is not below, ask for it and wait." },
  { id: 'adviser', name: 'Long-view adviser', blurb: 'Reads your whole record for patterns, gaps and next steps.', task: "Below is an export of my reading history and notebook from a personal reading atlas. Read it as a perceptive tutor would read a student's file after a year. Tell me which questions I keep returning to, perhaps without noticing; which lines of inquiry I opened and dropped; where my views seem to have changed; which whole areas (periods, genres, traditions, kinds of difficulty) I am avoiding; and where my notes are thin, conventional or too pleased with themselves. Then propose three directions for the coming months, each with two or three specific works and a reason, including one I am unlikely to choose for myself.", first: "Begin with what surprised you in the record." }];
const KIND_TEXT = { new: 'new to these books', returning: 'returning to them many years after a humanities education', experienced: 'an experienced reader looking for depth', specialist: 'a specialist reading outside my own field', busy: 'short of time and looking for reading with a high return' };
let AIS = null, AIKEY = null;
function aiInit(arg) {
  const s = { mode: 'companion', works: [], question: '', boundary: '', incProfile: true, incHistory: true, notes: new Set(), inq: null };
  if (arg === 'adviser') { s.mode = 'adviser'; S.notes.slice(0, 60).forEach(n => s.notes.add(n.id)); }
  else if (arg.slice(0, 2) === 'n-') { const n = S.notes.find(x => x.id === arg.slice(2)); if (n) { s.works = n.works.filter(id => W[id]).slice(); s.question = n.text; s.mode = n.type === 'passage' ? 'close' : n.type === 'disagreement' ? 'adversary' : n.type === 'connection' ? 'comparative' : 'companion'; } }
  else if (arg.slice(0, 2) === 'q-') { const q = inquiry(arg.slice(2)); if (q) { s.inq = q; s.mode = 'comparative'; s.works = q.seq.filter(x => W[x.id] && encountered(x.id)).slice(0, 4).map(x => x.id); if (s.works.length < 2) s.works = q.seq.filter(x => W[x.id] && !x.opt).slice(0, 3).map(x => x.id); s.question = q.q; } }
  else if (W[arg]) { s.works = [arg]; s.mode = encountered(arg) ? 'companion' : 'orientation'; }
  return s;
}
function buildPrompt(s) {
  const m = AI_MODES.find(x => x.id === s.mode), out = [];
  out.push('ROLE: ' + m.name.toUpperCase(), '', m.task, '', 'GROUND RULES FOR THIS CONVERSATION');
  AI_RULES.forEach((r, i) => out.push((i + 1) + '. ' + r));
  if (s.incProfile) { const p = S.profile; out.push('', 'ABOUT ME', 'I am ' + KIND_TEXT[p.kind] + '. I can reason carefully and want depth, not elementary explanation.' + (p.interests.length ? ' My standing interests: ' + themeNames(p.interests).join(', ') + '.' : '') + (p.aim ? ' What I am after: ' + p.aim : '')); }
  if (s.works.length) {
    out.push('', s.works.length > 1 ? 'THE WORKS' : 'THE WORK');
    s.works.forEach(id => { const w = W[id], r = ws(id);
      out.push('- ' + w.t + ', by ' + w.a + ' (' + w.lang + ', ' + w.date + '; ' + M.genres[w.g].toLowerCase() + ').');
      if (s.incHistory) { const rd = r.readings.map(x => (x.end ? 'finished ' + x.end.slice(0, 10) : x.start ? 'begun ' + x.start.slice(0, 10) + ', in progress' : 'undated') + (x.edition ? ', ' + x.edition : '') + (x.scope ? ' [' + x.scope + ']' : ''));
        out.push('  My history with it: ' + STATUS_LABEL[r.status].toLowerCase() + '.' + (rd.length ? ' Readings: ' + rd.join('; ') + '.' : '')); } });
  }
  if (s.inq) out.push('', 'THE QUESTION I AM PURSUING ACROSS THESE WORKS', s.inq.q);
  if (s.mode !== 'adviser') out.push('', 'WHERE I AM', s.boundary.trim() || 'I have not said how far I have read. Ask me before discussing anything beyond the opening.');
  if (s.question.trim()) out.push('', s.mode === 'close' ? 'THE PASSAGE, AND WHAT I NOTICE' : s.mode === 'adviser' ? 'WHAT I ESPECIALLY WANT YOUR VIEW ON' : 'MY QUESTION, PASSAGE OR POSITION', s.question.trim());
  const ns = S.notes.filter(n => s.notes.has(n.id));
  if (s.mode === 'adviser') {
    out.push('', 'MY READING RECORD');
    STATUS.slice(1).forEach(([k, t]) => { const l = D.works.filter(w => statusOf(w.id) === k); if (l.length) out.push(t + ': ' + l.map(w => wl(w) + (ws(w.id).readings.filter(r => r.end).length > 1 ? ' (' + ws(w.id).readings.filter(r => r.end).length + ' readings)' : '')).join('; ') + '.'); });
    if (!Object.keys(S.works).length) out.push('(nothing recorded yet)');
    if (S.inquiries.length) out.push('', 'INQUIRIES I HAVE SET MYSELF', ...S.inquiries.map(q => '- ' + q.q + ' [' + q.seq.filter(x => W[x.id]).map(x => shortT(W[x.id])).join(', ') + ']'));
  }
  if (ns.length) { out.push('', 'FROM MY NOTEBOOK (my own notes: treat them as my thinking, not as fact)');
    ns.forEach(n => out.push('- [' + NOTE_LABEL[n.type].toLowerCase() + ', ' + n.ts.slice(0, 10) + (OPEN_TYPES.includes(n.type) ? (n.open ? ', open' : ', settled') : '') + (n.works.length ? '; ' + n.works.filter(id => W[id]).map(id => shortT(W[id])).join(', ') : '') + '] ' + n.text.replace(/\s+/g, ' ').slice(0, 900))); }
  out.push('', 'HOW TO BEGIN', m.first);
  return out.join('\n');
}
function copyText(text, area) {
  const done = () => toast('Copied. Paste it into the AI system you use.');
  const fallback = () => { if (area) { area.focus(); area.select(); try { if (document.execCommand('copy')) return done(); } catch (e) { /* ignore */ } } toast('Select the text and copy it by hand.'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
}
VIEWS.ai = function (arg) {
  if (AIKEY !== arg || !AIS) { AIS = aiInit(arg); AIKEY = arg; }
  const s = AIS, m = AI_MODES.find(x => x.id === s.mode);
  const v = h('div', { class: 'stack' }, h('div', { class: 'eyebrow', text: 'Companions' }), h('h1', { text: 'An AI interlocutor' }),
    P('The atlas contains no AI. This page writes a careful prompt, from what you choose to include, for you to paste into a language model of your choice. Nothing is sent from here. A model can be a tireless seminar partner; it can also be confidently wrong, which is why the prompt binds it to rules and keeps pointing you back to the text.', 'muted'));
  const out = h('textarea', { class: 'code', id: 'ai-out', readonly: true, 'aria-label': 'The prompt' });
  const upd = () => { out.value = buildPrompt(s); };
  const left = h('div', { class: 'stack' });
  left.append(h('label', { class: 'f' }, 'Role', h('select', { id: 'ai-mode', onchange: e => { s.mode = e.target.value; refresh(); } }, AI_MODES.map(x => h('option', { value: x.id, text: x.name, selected: x.id === s.mode })))), P(m.blurb, 'small'));
  left.append(lab('Works'), workPicker(s.works, () => refresh(), 'Add a work'));
  if (s.mode !== 'adviser') left.append(h('label', { class: 'f' }, 'Where I am (the model is told to reveal nothing beyond this)', h('input', { type: 'text', id: 'ai-boundary', value: s.boundary, placeholder: 'e.g. finished Book 9; or: read it all, twice', oninput: e => { s.boundary = e.target.value; upd(); } })));
  left.append(h('label', { class: 'f' }, s.mode === 'close' ? 'The passage (with its reference) and what you notice' : s.mode === 'adviser' ? 'Anything you especially want its view on (optional)' : 'Your question, passage or position',
    h('textarea', { id: 'ai-question', value: s.question, oninput: e => { s.question = e.target.value; upd(); } })));
  left.append(h('label', { class: 'c' }, h('input', { type: 'checkbox', id: 'ai-profile', checked: s.incProfile, onchange: e => { s.incProfile = e.target.checked; upd(); } }), 'Include a line about me as a reader'),
    h('label', { class: 'c' }, h('input', { type: 'checkbox', id: 'ai-history', checked: s.incHistory, onchange: e => { s.incHistory = e.target.checked; upd(); } }), 'Include my status and reading dates for these works'));
  const rel = S.notes.filter(n => s.mode === 'adviser' || n.works.some(id => s.works.includes(id)) || (s.inq && n.clusters.includes(s.inq.id))).slice(0, s.mode === 'adviser' ? 80 : 30);
  if (rel.length) {
    const box = h('div', { class: 'stack', style: 'gap:.3rem;max-height:16rem;overflow:auto;border:1px solid var(--rule);padding:.5rem;border-radius:3px' });
    rel.forEach(n => box.append(h('label', { class: 'c' }, h('input', { type: 'checkbox', checked: s.notes.has(n.id), onchange: e => { e.target.checked ? s.notes.add(n.id) : s.notes.delete(n.id); upd(); cnt.textContent = s.notes.size + ' included'; } }), h('span', null, h('span', { class: 'muted', text: NOTE_LABEL[n.type] + ', ' + fmtDate(n.ts) + ': ' }), n.text.slice(0, 110) + (n.text.length > 110 ? '…' : '')))));
    const cnt = h('span', { class: 'small muted sans', text: s.notes.size + ' included' });
    left.append(h('div', { class: 'spread' }, lab('Your notes: none are included unless ticked'), cnt), box,
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'quiet', text: 'Tick all', onclick: () => { rel.forEach(n => s.notes.add(n.id)); refresh(); } }), h('button', { type: 'button', class: 'quiet', text: 'Untick all', onclick: () => { s.notes.clear(); refresh(); } })));
  } else left.append(P('No notes are linked to these works, so none can be included.', 'small muted'));
  const right = h('div', { class: 'stack' }, h('div', { class: 'spread' }, lab('The prompt'), h('button', { type: 'button', class: 'primary', id: 'ai-copy', text: 'Copy', onclick: () => copyText(out.value, out) })), out,
    P('Read it before you paste it; it contains exactly what is shown and nothing else. Whatever the model says about a text, check it against the text.', 'small muted'));
  v.append(h('div', { class: 'two' }, left, right));
  upd();
  return v;
};
let PLF = '';
VIEWS.places = function () {
  const regions = Array.from(new Set(D.places.map(p => p.region)));
  const pref = S.profile.regions || [];
  const v = h('div', { class: 'stack' }, h('div', { class: 'eyebrow', text: 'Companions' }), h('h1', { text: 'Places and performances' }),
    P('Where a site, a building, a picture or a performance adds something to reading a particular work, and what it adds. These are lasting recommendations; opening hours, tickets and seasons change and are not given here.', 'muted'),
    h('div', { class: 'chips' }, [''].concat(regions).map(r => h('button', { type: 'button', class: 'chip' + (PLF === r ? ' on' : ''), text: r || 'All', onclick: () => { PLF = r; refresh(); } }))));
  const list = D.places.filter(p => !PLF || p.region === PLF).sort((a, b) => (pref.includes(b.region) ? 1 : 0) - (pref.includes(a.region) ? 1 : 0));
  list.forEach(p => v.append(h('div', { class: 'note' }, h('div', { class: 'spread' }, h('h3', { text: p.place }), h('span', { class: 'lab', text: p.city + ' · ' + p.region })), P(p.adds),
    h('p', { class: 'small sans' }, 'Read with: ', p.works.map((id, i) => [i ? ' · ' : '', wlink(W[id], shortT(W[id]))])))));
  return v;
};
VIEWS.reading = function () {
  const v = h('div', { class: 'stack' }, h('div', { class: 'eyebrow', text: 'Companions' }), h('h1', { text: 'Ways of reading' }), P('Different kinds of writing ask for different kinds of attention. None of this is a procedure. Use what helps and drop it when it gets between you and the page.', 'lede'));
  D.guides.forEach(g => v.append(h('section', null, h('h2', { text: g.title }), P(g.lead, 'lede'), h('ul', { class: 'q' }, g.points.map(x => h('li', { text: x }))), lab('Questions to carry'), h('ul', { class: 'q' }, g.prompts.map(x => h('li', { text: x }))))));
  v.append(h('section', null, h('h2', { text: 'On returning to a book' }), h('ul', { class: 'q' }, M.rereadPrompts.map(x => h('li', { text: x })))),
    h('section', null, h('h2', { text: 'On abandoning one' }), P('Putting a book down is a judgment about where your attention is best spent, and often a correct one. Two cautions. Give a difficult classic longer than a new book before deciding, since its opening is usually the hardest part and its reputation is evidence. And record it as “set aside on purpose”, so that you can find out in five years whether the book changed or you did.')));
  return v;
};
VIEWS.about = function () {
  const v = h('div', { class: 'stack' }, h('h1', { text: 'About this atlas' }));
  M.about.forEach(s => v.append(h('section', null, h('h2', { text: s.h }), s.p.map(x => P(x)))));
  v.append(h('h2', { text: 'Sources and method' }));
  D.biblio.forEach(b => v.append(h('h3', { text: b.g, style: 'margin-top:1rem' }), h('ul', { class: 'q' }, b.items.map(x => h('li', { text: x })))));
  v.append(P('Version 1.0 · content schema ' + D.schema + ' · ' + D.works.length + ' works, ' + D.clusters.length + ' inquiries, ' + D.places.length + ' places.', 'small muted'));
  return v;
};

/* ---------- Data: preferences, export, import, backup ---------- */
function markdown() {
  const L = ['# The Intellectual Atlas: reading record and notebook', '', 'Exported ' + today() + '.', '', '## Reading record', ''];
  STATUS.slice(1).forEach(([k, t]) => { const l = D.works.filter(w => statusOf(w.id) === k); if (!l.length) return; L.push('### ' + t, '');
    l.forEach(w => { L.push('- **' + w.t + '**, ' + w.a); ws(w.id).readings.forEach(r => L.push('  - ' + (r.start ? r.start.slice(0, 10) : '?') + ' to ' + (r.end ? r.end.slice(0, 10) : 'in progress') + (r.edition ? ' · ' + r.edition : '') + (r.scope ? ' · ' + r.scope : '') + (r.note ? '\n    ' + r.note.replace(/\n/g, '\n    ') : ''))); }); L.push(''); });
  if (S.inquiries.length) { L.push('## My inquiries', ''); S.inquiries.forEach(q => { L.push('### ' + q.q, ''); if (q.intro) L.push(q.intro, ''); q.seq.forEach((s, i) => W[s.id] && L.push((i + 1) + '. ' + wl(W[s.id]) + (s.opt ? ' (optional)' : '') + (s.note ? ': ' + s.note : ''))); L.push(''); }); }
  L.push('## Notebook', '');
  let month = '';
  S.notes.slice().sort((a, b) => a.ts.localeCompare(b.ts)).forEach(n => { const m = n.ts.slice(0, 7); if (m !== month) { month = m; L.push('### ' + m, ''); }
    L.push('**' + NOTE_LABEL[n.type] + '** · ' + n.ts.slice(0, 10) + (OPEN_TYPES.includes(n.type) ? (n.open ? ' · open' : ' · settled') : '') + (n.works.length ? ' · ' + n.works.filter(id => W[id]).map(id => wl(W[id])).join('; ') : '') + (n.clusters.length ? ' · inquiry: ' + n.clusters.map(id => (inquiry(id) || {}).short || id).join('; ') : ''), '', n.text, ''); });
  return L.join('\n');
}
// On the hosted page, files go through the viewer's save dialog (downloads capability); elsewhere, an ordinary link.
async function download(name, text, type) {
  try {
    const dl = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads') : null;
    if (dl) { await dl.save({ filename: name, data: text }); return 'saved'; }
  } catch (e) { if (e && e.code === 'declined') return 'declined'; }
  try { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); return 'link'; } catch (e) { return 'failed'; }
}
VIEWS.data = function () {
  const v = h('div', { class: 'stack' }, h('h1', { text: 'Preferences and data' }));
  v.append(h('div', { class: 'row', style: 'align-items:flex-end' },
    h('label', { class: 'f' }, 'Appearance', h('select', { id: 'set-theme', onchange: e => { S.settings.theme = e.target.value; save(); applySettings(); } }, [['auto', 'Follow the device'], ['light', 'Light'], ['dark', 'Dark']].map(([k, t]) => h('option', { value: k, text: t, selected: S.settings.theme === k })))),
    h('label', { class: 'f' }, 'Text size', h('select', { id: 'set-scale', onchange: e => { S.settings.scale = +e.target.value; save(); applySettings(); } }, [[90, 'Smaller'], [100, 'Standard'], [112, 'Larger'], [125, 'Large'], [140, 'Very large']].map(([k, t]) => h('option', { value: k, text: t, selected: S.settings.scale === k })))),
    h('a', { class: 'btn', href: '#welcome', text: 'Reading profile and interests' })));
  const sy = h('section', { id: 'sync' }, h('h2', { text: 'Sync across devices' }));
  if (SY.avail === null) sy.append(P('Checking whether sync is available here…', 'muted small'));
  else if (!SY.avail) sy.append(P('Sync works on the hosted page when you are signed in to Claude. This copy cannot sync (a downloaded file, a signed-out visit, or an app that does not offer it). Use export and import below to move your records.', 'muted'));
  else if (!SY.on) sy.append(P('Turn sync on to keep your records in your Claude account as well as in this browser. The same records then appear on every device where you open this page signed in and turn sync on. They are stored privately under this page: nobody else who can open it can read them, including the page\'s owner. Appearance settings stay per device.'),
    P('The first time, whatever is on this device and whatever is already in your account are combined, so nothing is lost. Turn it on once on each device.', 'small muted'),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', id: 'sync-on', text: 'Turn on sync', onclick: syncEnable })));
  else sy.append(P('On. Changes are sent a moment after you make them and arrive on your other devices within seconds while the page is open there; otherwise the next time it opens.', 'small'),
    h('div', { class: 'row' }, h('button', { type: 'button', id: 'sync-off', text: 'Turn off on this device', onclick: () => { syncStop(); toast('Sync is off on this device. Your account copy is kept.'); refresh(); } }),
      h('button', { type: 'button', class: 'quiet', id: 'sync-erase', text: 'Delete the account copy', onclick: () => confirmAct('Delete the copy of your records kept in your Claude account? Records on this device stay; other devices keep theirs but stop syncing until sync is turned on again.', 'Delete account copy', () => { syncErase(); }) })));
  sy.append(h('p', { class: 'sans small', id: 'sync-status', 'aria-live': 'polite', text: syncLine() }));
  v.append(sy);
  v.append(h('h2', { text: 'Where your data lives' }), P((SY.on ? 'In this browser, and in your Claude account through sync. ' : 'In this browser, on this device, and nowhere else. ') + (persist ? '' : 'At the moment this browser is refusing to store anything, so your work will be lost when the page closes unless you export it. ') + 'Browser storage can be cleared by the browser, by private browsing, or by opening the atlas from a different place. An export is the only durable copy.'),
    P(S.lastExport ? 'Last export: ' + fmtDate(S.lastExport) + '.' : 'You have not exported yet.', 'sans small'),
    P(Object.keys(S.works).length + ' works marked, ' + S.notes.length + ' notes, ' + S.inquiries.length + ' inquiries of your own.', 'sans small muted'));
  const area = h('textarea', { class: 'code', id: 'data-area', 'aria-label': 'Export or import text', placeholder: 'An export appears here as text if you choose “Show as text”. To import, paste an export here or choose a file.' });
  const exp = (kind, show) => { const text = kind === 'json' ? JSON.stringify(Object.assign({}, S, { exported: new Date().toISOString() }), null, 1) : markdown();
    S.lastExport = today(); save();
    if (show) { area.value = text; area.focus(); area.select(); toast('Shown below. Copy it somewhere safe.'); }
    else download('intellectual-atlas-' + today() + (kind === 'json' ? '.json' : '-notebook.md'), text, kind === 'json' ? 'application/json' : 'text/markdown').then(r => toast(r === 'saved' ? 'Saved.' : r === 'declined' ? 'Not saved.' : 'If no file appeared, use “Show as text” and copy it.')); };
  v.append(h('h2', { text: 'Export' }), h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', id: 'exp-json', text: 'Download full backup (.json)', onclick: () => exp('json') }), h('button', { type: 'button', id: 'exp-md', text: 'Download notebook (.md)', onclick: () => exp('md') }),
    h('button', { type: 'button', class: 'quiet', id: 'show-json', text: 'Show backup as text', onclick: () => exp('json', true) }), h('button', { type: 'button', class: 'quiet', id: 'show-md', text: 'Show notebook as text', onclick: () => exp('md', true) })),
    P('The backup holds everything and can be imported again. The notebook file is plain Markdown for reading or keeping elsewhere. Some viewers block downloads; “Show as text” always works.', 'small muted'));
  const file = h('input', { type: 'file', id: 'imp-file', accept: '.json,application/json', 'aria-label': 'Choose a backup file', onchange: e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { area.value = String(rd.result); toast('File loaded. Choose how to import it.'); }; rd.readAsText(f); } });
  const doImport = replace => { let inc; try { inc = clean(JSON.parse(area.value)); } catch (e) { toast('Could not import: ' + (e instanceof SyntaxError ? 'the text is not valid JSON.' : e.message)); return; }
    const run = () => { backup(replace ? 'before replace' : 'before merge'); const before = S.notes.length; if (replace) S = inc; else merge(inc); save(); applySettings(); toast(replace ? 'Replaced with the imported data.' : 'Merged: ' + (S.notes.length - before) + ' new notes; existing ones kept.'); render(); };
    if (replace) confirmAct('Replace everything in this browser with the imported file? The current state is kept as the automatic backup.', 'Replace', run); else run(); };
  v.append(h('h2', { text: 'Import' }), file, area, h('div', { class: 'row' }, h('button', { type: 'button', id: 'imp-merge', text: 'Merge into what is here', onclick: () => doImport(false) }), h('button', { type: 'button', id: 'imp-replace', text: 'Replace what is here', onclick: () => doImport(true) })),
    P('Merging adds notes, readings and inquiries that are not already present and never duplicates or deletes. Imported files are checked field by field and their contents are only ever shown as text.', 'small muted'));
  let bak = null; try { bak = JSON.parse(store.get(BAK) || 'null'); } catch (e) { bak = null; }
  v.append(h('h2', { text: 'Recovery' }));
  if (bak && bak.state) v.append(P('An automatic backup was kept on ' + fmtDate(String(bak.when || '')) + ' (' + str(bak.reason, 40) + ').', 'small'), h('div', { class: 'row' }, h('button', { type: 'button', id: 'restore', text: 'Restore that backup', onclick: () => confirmAct('Go back to the automatic backup? The present state will become the backup.', 'Restore', () => { try { const old = clean(bak.state); backup('before restore'); S = old; save(); applySettings(); render(); toast('Restored.'); } catch (e) { toast('The backup could not be read.'); } }) })));
  else v.append(P('The atlas keeps one automatic backup before any import, restore or reset. There is none yet.', 'small muted'));
  v.append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'quiet', id: 'reset', text: 'Erase everything and start again', onclick: () => confirmAct('Erase all records, notes and preferences in this browser?' + (SY.on ? ' Sync is on, so this also erases them from your account copy and, through it, from your other devices.' : '') + ' An automatic backup is kept here, but export first if you care about this data.', 'Erase', () => { backup('before reset'); S = blank(); save(); applySettings(); go('today'); }) })));
  return v;
};

/* ---------- Orientation (optional onboarding) ---------- */
VIEWS.welcome = function () {
  const p = S.profile;
  const v = h('div', { class: 'stack' }, h('h1', { text: 'About your reading' }), P('Optional, and changeable at any time. Each answer is saved as you give it. It only sharpens the suggestions.', 'muted'));
  const chipset = (items, arr, idp) => h('div', { class: 'chips' }, items.map(([k, t]) => h('button', { type: 'button', id: idp + k, class: 'chip' + (arr.includes(k) ? ' on' : ''), 'aria-pressed': arr.includes(k) ? 'true' : 'false', text: t, onclick: e => { const i = arr.indexOf(k); if (i < 0) arr.push(k); else arr.splice(i, 1); save(); e.target.classList.toggle('on'); e.target.setAttribute('aria-pressed', arr.includes(k) ? 'true' : 'false'); } })));
  v.append(h('h2', { text: 'Which is nearest?' }), h('div', { class: 'stack', style: 'gap:.4rem' }, [['new', 'I am meeting most of these books for the first time.'], ['returning', 'I studied the humanities seriously, years ago, and have been away.'], ['experienced', 'I read widely already and want to go deeper.'], ['specialist', 'I know one field very well and want breadth outside it.'], ['busy', 'I have very little time and want what repays it most.']]
    .map(([k, t]) => h('label', { class: 'c' }, h('input', { type: 'radio', name: 'kind', id: 'kind-' + k, checked: p.kind === k, onchange: () => { p.kind = k; save(); } }), t))));
  v.append(h('h2', { text: 'Time and appetite' }), h('div', { class: 'row', style: 'align-items:flex-end' },
    h('label', { class: 'f' }, 'Hours a week, honestly', h('input', { type: 'number', id: 'w-hours', min: '0.5', max: '40', step: '0.5', value: p.hours, style: 'width:5.5rem', onchange: e => { p.hours = num(+e.target.value, 0.5, 40, 4); save(); } })),
    h('label', { class: 'f' }, 'How hard a book are you up for at present?', h('select', { id: 'w-appetite', onchange: e => { p.appetite = +e.target.value; save(); } }, [1, 2, 3, 4, 5].map(i => h('option', { value: i, text: dLabel(i), selected: p.appetite === i }))))));
  v.append(h('h2', { text: 'What draws you' }), lab('Subjects'), chipset(Object.entries(M.themes), p.interests, 'th-'), lab('Kinds of writing'), chipset(Object.entries(M.genres), p.genres, 'g-'),
    lab('Places you can get to'), chipset(['Italy', 'Greece', 'Europe', 'United States'].map(x => [x, x]), p.regions, 'rg-'),
    h('label', { class: 'f' }, 'What are you hoping for? (used only in AI prompts you build)', h('textarea', { id: 'w-aim', value: p.aim, style: 'min-height:4rem', onchange: e => { p.aim = e.target.value.slice(0, 600); save(); } })));
  v.append(h('h2', { text: 'Books you have met before' }), P('Tap what applies and leave the rest. “Years ago” is for books you studied or read long since: not forgotten, not fresh. You can mark any other work from its page.', 'small muted'));
  const tb = h('div', { class: 'cat' });
  M.recallSet.forEach(id => { const w = W[id];
    const btn = (st, t) => h('button', { type: 'button', class: 'chip' + (statusOf(id) === st ? ' on' : ''), 'data-st': st, text: t, onclick: e => { setStatus(id, statusOf(id) === st ? 'none' : st); e.target.parentNode.querySelectorAll('.chip').forEach(b => b.classList.toggle('on', b.getAttribute('data-st') === statusOf(id))); } });
    tb.append(h('div', { class: 'spread', style: 'padding:.35rem 0;border-bottom:1px solid var(--faint)', 'data-work': id }, h('span', null, h('span', { class: 'muted', text: author(w) + '  ' }), h('em', { text: shortT(w) })), h('span', { class: 'chips' }, btn('studied', 'Years ago'), btn('read', 'Read'), btn('familiar', 'Know well')))); });
  v.append(tb, h('div', { class: 'row', style: 'margin-top:1rem' }, h('button', { type: 'button', class: 'primary', id: 'w-done', text: 'Done: show me suggestions', onclick: () => { p.done = true; save(); go('today'); } }), h('a', { class: 'btn quiet', href: '#today', text: 'Skip for now' })));
  return v;
};

/* ---------- start ---------- */
function boot() {
  load(); syncBaseline(); applySettings();
  const dl = $('#dl-works');
  D.works.forEach(w => { const l = wl(w); WORK_LABELS[l] = w.id; dl.append(h('option', { value: l })); });
  const gq = $('#q-global');
  gq.addEventListener('keydown', e => { if (e.key === 'Enter') { LF.q = gq.value; gq.value = ''; go('library'); } });
  $('#btn-note').addEventListener('click', () => openNote(current.name === 'work' && W[current.arg] ? { works: [current.arg] } : current.name === 'inquiry' ? { clusters: [current.arg] } : {}));
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || $('#dlg').open) return;
    const t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    if (typing) return;
    if (e.key === 'n') { e.preventDefault(); $('#btn-note').click(); }
    else if (e.key === '/') { e.preventDefault(); gq.focus(); }
  });
  window.addEventListener('hashchange', () => { render(); $('#main').focus({ preventScroll: true }); });
  $('#foot').textContent = 'Your records stay in this browser unless you turn on sync (Data). Suggestions come from fixed local rules, not an AI. Press n for a note, / to search.';
  render();
  syncInit();
}
boot();
})();
