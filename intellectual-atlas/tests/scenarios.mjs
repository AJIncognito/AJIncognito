// Browser scenarios for the built file. Run: node tests/scenarios.mjs [screenshot-dir]
// Uses Playwright with Chromium. Exits non-zero if any check fails.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync, mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const url = 'file://' + join(root, 'dist/intellectual-atlas.html');
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const catalog = JSON.parse(readFileSync(join(root, 'dist/catalog.json'), 'utf8'));

let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + (extra ? '  -> ' + extra : '')); } };
const browser = await chromium.launch();
async function fresh(opts) {
  const ctx = await browser.newContext(opts || { viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  return { ctx, page, errors };
}
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(60); };
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('intellectual-atlas.v1')));
const pickWork = async (page, scope, label) => { await page.locator(scope + ' input[list="dl-works"]').first().fill(label); await page.waitForTimeout(40); };
const slipTitle = (page, slot) => page.locator('.slip[data-slot="' + slot + '"] h3').innerText();
const shot = async (page, name) => { if (shots) await page.screenshot({ path: join(shots, name + '.png'), fullPage: false }); };

console.log('1. A beginner finds a first reading');
{
  const { ctx, page, errors } = await fresh();
  ok(await page.locator('text=Tell it about your reading').count() === 1, 'first visit offers orientation and browsing without requiring either');
  ok(await page.locator('.slip').count() === 5, 'five suggestion slots are shown before any setup');
  await page.click('text=I am new to all this'); await page.waitForTimeout(90);
  ok((await page.locator('h1').innerText()).includes('Foundations'), 'beginner pathway opens');
  await page.locator('main a[href="#work-odyssey"]').first().click(); await page.waitForTimeout(90);
  const txt = await page.locator('main').innerText();
  ok(/What to read/i.test(txt) && /Editions/i.test(txt) && /Helps to know/i.test(txt) && /Wilson/.test(txt), 'work page says what to read, in which edition, and what to know first');
  ok(await page.locator('details:has-text("Show interpretive questions")').count() === 1, 'questions for unread fiction sit behind a spoiler disclosure');
  await go(page, 'welcome'); await page.check('#kind-new'); await page.click('#w-done'); await page.waitForTimeout(90);
  const first = await page.evaluate(() => { const a = document.querySelector('.slip[data-slot="next"] h3 a'); return a.getAttribute('href').replace('#work-', ''); });
  const w = catalog.works.find(x => x.id === first);
  ok(w.d <= 3, 'first suggestion for a newcomer is not a hard book', w.id + ' d=' + w.d);
  await shot(page, 'today-new');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('2. A returning graduate reactivates old reading');
{
  const { ctx, page, errors } = await fresh();
  await go(page, 'welcome'); await page.check('#kind-returning');
  for (const id of ['republic', 'prince', 'hamlet']) await page.locator('[data-work="' + id + '"] .chip[data-st="studied"]').click();
  await page.click('#th-politics'); await page.click('#w-done'); await page.waitForTimeout(90);
  const ret = await slipTitle(page, 'return');
  ok(/Republic|Prince|Hamlet/.test(ret), 'the return slot proposes a work studied years ago', ret);
  ok(await page.locator('.slip[data-slot="return"] a:has-text("Reactivate")').count() === 1, 'and offers reactivation, not a fresh start');
  await page.locator('.slip[data-slot="return"] a:has-text("Reactivate")').click(); await page.waitForTimeout(90);
  ok(await page.locator('#reactivate[open]').count() === 1, 'reactivation tool is open on the work page');
  await page.fill('#recon', 'Justice is each part doing its own work; the cave; the ring of Gyges.');
  await page.click('text=Save, then compare');
  ok(await page.locator('dialog[open]:has-text("Now compare")').count() === 1, 'after writing from memory, the reader is sent to compare with the text');
  await page.locator('dialog[open] button:has-text("Cancel")').click();
  const s = await state(page);
  ok(s.notes.length === 1 && s.notes[0].type === 'reconstruction', 'the reconstruction is kept in the notebook');
  await go(page, 'path-personal');
  ok(/reactivate/i.test(await page.locator('main').innerText()), 'the generated pathway begins with reactivation');
  await shot(page, 'work-anchor');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('3. An experienced reader is shown something unfamiliar');
{
  const { ctx, page, errors } = await fresh();
  await page.evaluate(ids => { const s = { app: 'intellectual-atlas', schema: 1, profile: { done: true, kind: 'experienced', hours: 6, appetite: 5, interests: ['politics', 'history'], genres: [], regions: [], aim: '' }, works: {}, notes: [], inquiries: [] };
    ids.forEach(id => { s.works[id] = { status: 'read', updated: '2026-01-01', readings: [] }; }); localStorage.setItem('intellectual-atlas.v1', JSON.stringify(s)); },
    catalog.works.filter(w => ['greece', 'rome', 'renaissance', 'enlightenment'].includes(w.tr)).map(w => w.id));
  await page.reload();
  const un = await page.evaluate(() => document.querySelector('.slip[data-slot="unexpected"] h3 a').getAttribute('href').replace('#work-', ''));
  const w = catalog.works.find(x => x.id === un);
  ok(!['greece', 'rome', 'renaissance', 'enlightenment'].includes(w.tr), 'the unexpected slot comes from a tradition the reader has not covered', w.id + ' / ' + w.tr);
  const before = await slipTitle(page, 'unexpected');
  await page.locator('.slip[data-slot="unexpected"] button:has-text("Another")').click();
  ok(before !== await slipTitle(page, 'unexpected'), '"Another" replaces the suggestion');
  const t = await slipTitle(page, 'next');
  await page.locator('.slip[data-slot="next"] button:has-text("Not for me")').click();
  ok(t !== await slipTitle(page, 'next'), '"Not for me" removes it and a new one takes its place');
  ok(await page.locator('.slip[data-slot="counter"] .why li').first().innerText().then(x => /Argues against|argued against/.test(x)), 'the counterpoint names what it argues against');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('4. A busy professional sketches a realistic week');
{
  const { ctx, page, errors } = await fresh();
  await go(page, 'welcome'); await page.check('#kind-busy'); await page.fill('#w-hours', '2'); await page.locator('#w-hours').blur(); await page.click('#w-done'); await page.waitForTimeout(90);
  const id = await page.evaluate(() => document.querySelector('.slip[data-slot="next"] h3 a').getAttribute('href').replace('#work-', ''));
  const w = catalog.works.find(x => x.id === id);
  ok((w.hrs[0] + w.hrs[1]) / 2 <= 8, 'with two hours a week the next reading is short', w.id + ' ' + w.hrs);
  await go(page, 'plan');
  const hours = await page.locator('#week tbody td.num').allInnerTexts();
  const sum = hours.map(x => x.includes('¼') ? 0.25 : parseFloat(x)).reduce((a, b) => a + b, 0);
  ok(Math.abs(sum - 2) <= 0.76, 'the week sketch adds up to about the hours available', hours.join(', '));
  ok((await page.locator('#week').innerText()).includes('Slack'), 'slack is part of the plan');
  await page.fill('#alloc-0', '70'); await page.locator('#alloc-0').blur(); await page.waitForTimeout(50);
  ok((await state(page)).plan.alloc[0] === 70, 'proportions are adjustable');
  await go(page, 'path-high-return'); await page.click('#btn-adopt');
  ok((await state(page)).plan.pathway === 'high-return', 'a pathway can be adopted');
  await shot(page, 'plan');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('5. A personal inquiry connecting several works');
{
  const { ctx, page, errors } = await fresh();
  await go(page, 'inquiries'); await page.click('#new-inquiry');
  await page.locator('dialog[open] input').fill('Can a decent person hold power?'); await page.locator('dialog[open] button:has-text("Create")').click(); await page.waitForTimeout(90);
  for (const l of ['Niccolò Machiavelli, The Prince', 'Max Weber, The Protestant Ethic and the Vocation Lectures', 'Herman Melville, \'Bartleby, the Scrivener\' and Billy Budd']) await pickWork(page, 'main', l);
  let s = await state(page);
  ok(s.inquiries.length === 1 && s.inquiries[0].seq.length === 3, 'three works added to a new inquiry', JSON.stringify(s.inquiries[0] && s.inquiries[0].seq.map(x => x.id)));
  await page.locator('main .note button:has-text("Down")').first().click();
  s = await state(page);
  ok(s.inquiries[0].seq[0].id === 'weber', 'works can be reordered');
  await page.selectOption('#uq-combine', 'dirty-hands'); await page.click('button:has-text("Combine")');
  s = await state(page);
  ok(s.inquiries[0].seq.length > 10 && new Set(s.inquiries[0].seq.map(x => x.id)).size === s.inquiries[0].seq.length, 'a curated inquiry can be combined in without duplicates');
  await go(page, 'inquiry-justice'); await page.click('#btn-adapt'); await page.waitForTimeout(90);
  ok((await state(page)).inquiries.length === 2, 'a curated inquiry can be copied and adapted');
  await go(page, 'map-c-justice');
  ok(await page.locator('.mapbox path.seq').count() === 1, 'the inquiry path is drawn on the map');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('6. A question recorded, found later, and taken to an AI');
{
  const { ctx, page, errors } = await fresh();
  await go(page, 'work-lear');
  await page.keyboard.press('n');
  ok(await page.locator('dialog[open] .chip:has-text("King Lear")').count() === 1, 'the n key opens capture with the current work attached');
  await page.fill('#note-text', 'Why does Cordelia say nothing? #silence');
  await page.locator('dialog[open] button:has-text("Save to notebook")').click();
  await page.reload(); await go(page, 'notebook');
  ok((await page.locator('.note .txt').first().innerText()).includes('Cordelia'), 'the question is in the notebook after a reload');
  ok((await page.locator('#nf-tag').innerText()).includes('#silence'), 'hashtags become filterable tags');
  await go(page, 'today');
  ok((await page.locator('main').innerText()).includes('Cordelia'), 'open questions resurface on Today');
  await go(page, 'notebook'); await page.locator('.note a:has-text("Ask an AI")').first().click(); await page.waitForTimeout(90);
  let prompt = await page.inputValue('#ai-out');
  ok(prompt.includes('Why does Cordelia say nothing?') && prompt.includes('King Lear') && /Do not invent quotations/.test(prompt) && /Do not flatter/.test(prompt), 'the prompt carries the question, the work and the ground rules');
  ok(!prompt.includes('FROM MY NOTEBOOK'), 'no notes are included until the reader ticks them');
  await page.locator('main input[type=checkbox]').last().check();
  prompt = await page.inputValue('#ai-out');
  ok(prompt.includes('FROM MY NOTEBOOK'), 'ticking a note includes it');
  await page.fill('#ai-boundary', 'End of Act 3');
  ok((await page.inputValue('#ai-out')).includes('End of Act 3'), 'the spoiler boundary is written into the prompt');
  await page.selectOption('#ai-mode', 'socratic');
  ok((await page.inputValue('#ai-out')).includes('SOCRATIC SEMINAR'), 'roles can be switched');
  await shot(page, 'ai');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('7. Rereading keeps the earlier reading');
{
  const { ctx, page, errors } = await fresh();
  await go(page, 'work-middlemarch');
  await page.selectOption('#work-status', 'reading'); await page.click('#btn-finish');
  let s = await state(page);
  ok(s.works.middlemarch.readings.length === 1 && !!s.works.middlemarch.readings[0].end, 'first reading recorded with an end date');
  ok(!!s.works.middlemarch.revisit, 'a look-back prompt is scheduled, not a deadline');
  await page.click('#btn-reread');
  s = await state(page);
  ok(s.works.middlemarch.readings.length === 2 && !!s.works.middlemarch.readings[0].end && !s.works.middlemarch.readings[1].end && s.works.middlemarch.status === 'rereading', 'rereading adds a second reading and leaves the first intact');
  ok(await page.locator('#readings tbody tr').count() === 2, 'both readings are listed');
  await page.click('text=Add an earlier reading'); await page.locator('dialog[open] input[type=date]').first().fill('1998-01-01'); await page.locator('dialog[open] input[type=date]').nth(1).fill('1998-03-01');
  await page.locator('dialog[open] input[type=text]').first().fill('Penguin, ed. Ashton'); await page.locator('dialog[open] button:has-text("Save reading")').click();
  s = await state(page);
  ok(s.works.middlemarch.readings.length === 3 && s.works.middlemarch.readings[0].start === '1998-01-01', 'an old reading can be added and sorts first');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('8. Suggestions respond to preferences');
{
  const { ctx, page, errors } = await fresh();
  const pickFor = async ths => { await page.evaluate(t => { const s = { app: 'intellectual-atlas', schema: 1, profile: { done: true, kind: 'experienced', hours: 5, appetite: 4, interests: t, genres: [], regions: [], aim: '' }, works: {}, notes: [], inquiries: [] }; localStorage.setItem('intellectual-atlas.v1', JSON.stringify(s)); }, ths); await page.reload();
    return page.evaluate(() => document.querySelector('.slip[data-slot="next"] h3 a').getAttribute('href').replace('#work-', '')); };
  const a = await pickFor(['politics', 'power']), b = await pickFor(['love', 'art']);
  const wa = catalog.works.find(x => x.id === a), wb = catalog.works.find(x => x.id === b);
  ok(a !== b, 'different interests give a different next reading', a + ' vs ' + b);
  ok(wa.th.some(t => ['politics', 'power'].includes(t)) && wb.th.some(t => ['love', 'art'].includes(t)), 'and each matches the interests named', wa.th + ' / ' + wb.th);
  await go(page, 'plan'); await page.selectOption('#plan-appetite', '1'); await go(page, 'today');
  const c = await page.evaluate(() => document.querySelector('.slip[data-slot="next"] h3 a').getAttribute('href').replace('#work-', ''));
  ok(catalog.works.find(x => x.id === c).d <= 2, 'lowering the appetite for difficulty changes the suggestion', c);
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('9-10. Persistence, export, import');
{
  const { ctx, page, errors } = await fresh();
  await go(page, 'work-iliad'); await page.selectOption('#work-status', 'familiar');
  await go(page, 'notebook'); await page.fill('#nb-text', 'First note'); await page.click('#nb-save'); await page.fill('#nb-text', 'Second note'); await page.click('#nb-save');
  await page.reload();
  let s = await state(page);
  ok(s.works.iliad.status === 'familiar' && s.notes.length === 2, 'state survives a reload');
  await go(page, 'data'); await page.click('#show-json');
  const exported = await page.inputValue('#data-area');
  ok(JSON.parse(exported).notes.length === 2, 'export contains the notes');
  await page.click('#show-md');
  ok((await page.inputValue('#data-area')).includes('## Notebook') && (await page.inputValue('#data-area')).includes('First note'), 'notebook exports as readable Markdown');
  await page.click('#reset'); await page.locator('dialog[open] button:has-text("Erase")').click(); await page.waitForTimeout(90);
  ok((await state(page)).notes.length === 0, 'reset clears the state');
  await go(page, 'data'); await page.fill('#data-area', exported); await page.click('#imp-merge'); await page.waitForTimeout(80);
  s = await state(page);
  ok(s.notes.length === 2 && s.works.iliad.status === 'familiar', 'import restores notes and records');
  await go(page, 'data'); await page.fill('#data-area', exported); await page.click('#imp-merge'); await page.waitForTimeout(80);
  ok((await state(page)).notes.length === 2, 'importing the same file twice duplicates nothing');
  await go(page, 'notebook'); await page.fill('#nb-text', 'Third note, written after the export'); await page.click('#nb-save');
  await go(page, 'data'); await page.fill('#data-area', exported); await page.click('#imp-merge'); await page.waitForTimeout(80);
  ok((await state(page)).notes.length === 3, 'merging an older export keeps newer notes');
  await page.fill('#data-area', '{"not":"an export"}'); await page.click('#imp-merge'); await page.waitForTimeout(80);
  ok((await state(page)).notes.length === 3, 'a file that is not an export is refused and nothing changes');
  const evil = JSON.stringify({ app: 'intellectual-atlas', schema: 1, notes: [{ id: 'x1', ts: '2026-01-01', type: 'question', text: '<img src=x onerror="window.__pwned=1"><script>window.__pwned=1</script>', works: ['iliad'], open: true }], works: { 'iliad': { status: '<b>bad</b>', readings: [{ edition: '<svg onload=window.__pwned=1>' }] } }, inquiries: [{ id: 'bad id!', q: '<i>q</i>', seq: [{ id: 'iliad' }] }] });
  await page.fill('#data-area', evil); await page.click('#imp-merge'); await page.waitForTimeout(80);
  await go(page, 'notebook'); await go(page, 'work-iliad'); await go(page, 'inquiries'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__pwned === undefined), 'markup in an imported file is shown as text and never runs');
  ok(await page.locator('main img, main script').count() === 0, 'no elements are created from imported text');
  await go(page, 'data');
  ok(await page.locator('#restore').count() === 1, 'an automatic backup exists after imports');
  await page.evaluate(() => localStorage.setItem('intellectual-atlas.v1', '{broken json'));
  await page.reload();
  ok((await page.locator('main').innerText()).includes('could not be read'), 'corrupted storage is reported and the atlas still starts');
  ok(await page.evaluate(() => Object.keys(localStorage).some(k => k.includes('.corrupt.'))), 'the unreadable data is set aside, not deleted');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('11. Narrow screen');
{
  const { ctx, page, errors } = await fresh({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 });
  for (const hsh of ['today', 'library', 'work-commedia', 'inquiries', 'inquiry-justice', 'map-republic', 'notebook', 'review', 'plan', 'path-ninety', 'companions', 'ai-hamlet', 'places', 'reading', 'about', 'data', 'welcome', 'stjohns', 'lists', 'list-bloom', 'list-stjohns-N']) {
    await go(page, hsh);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(over <= 1, 'no sideways page scroll at 390px on #' + hsh, 'overflow ' + over + 'px');
  }
  await go(page, 'today'); await shot(page, 'mobile-today'); await go(page, 'work-commedia'); await shot(page, 'mobile-work');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log('12. Search, filters, links, navigation, every page');
{
  const { ctx, page, errors } = await fresh();
  await page.fill('#q-global', 'tolstoy'); await page.press('#q-global', 'Enter'); await page.waitForTimeout(90);
  ok(await page.locator('a.item').count() === 3, 'global search finds the three Tolstoy entries', String(await page.locator('a.item').count()));
  await page.click('text=Clear'); await page.selectOption('#lf-tier', 'anchor');
  ok(await page.locator('a.item').count() === 24, 'the anchor filter shows 24 works');
  await page.selectOption('#lf-tr', 'rome');
  ok(await page.locator('a.item').count() === 1, 'filters combine (anchors from Rome: the Aeneid)');
  await page.click('text=Clear'); await page.selectOption('#lf-time', '5'); await page.selectOption('#lf-sort', 'short');
  ok(await page.locator('a.item').count() > 30, 'short works can be listed');
  await page.fill('#lf-q', 'what is justice');
  ok(await page.locator('main a[href="#inquiry-justice"]').count() === 1, 'search also surfaces matching inquiries');
  const bad = await page.evaluate(async cat => {
    const out = [], wait = () => new Promise(r => setTimeout(r, 0));
    const hashes = cat.works.map(w => 'work-' + w.id).concat(cat.clusters.map(c => 'inquiry-' + c.id), cat.pathways.map(p => 'path-' + p.id), cat.works.map(w => 'map-' + w.id), cat.clusters.map(c => 'map-c-' + c.id), cat.works.filter((w, i) => i % 9 === 0).map(w => 'ai-' + w.id), ['ai-adviser', 'path-personal', 'review', 'nonsense', 'work-nope']);
    for (const hs of hashes) { location.hash = hs; await wait(); const t = document.querySelector('main').innerText; if (/Something went wrong/.test(t) || t.length < 40) out.push(hs);
      document.querySelectorAll('main a[href^="#"]').forEach(a => { const x = a.getAttribute('href').slice(1), i = x.indexOf('-'), name = i < 0 ? x : x.slice(0, i), arg = i < 0 ? '' : x.slice(i + 1);
        if (name === 'work' && !cat.works.some(w => w.id === arg)) out.push(hs + ' -> ' + x); if (name === 'inquiry' && !cat.clusters.some(c => c.id === arg) && !arg.startsWith('u-')) out.push(hs + ' -> ' + x); }); }
    return out; }, catalog);
  ok(bad.length === 0, 'all ' + (catalog.works.length * 2 + catalog.clusters.length * 2) + '+ pages render and every internal link points at something real', bad.slice(0, 5).join(', '));
  await go(page, 'map-republic');
  ok(await page.locator('.mapbox circle.w').count() === catalog.works.length, 'the map plots every work');
  ok(await page.locator('.mapbox path.e').count() >= 5 && await page.locator('#map-list li').count() >= 5, 'a selected work shows its typed connections as lines and as text');
  await shot(page, 'map');
  const ext = await page.evaluate(() => { location.hash = 'work-republic'; return new Promise(r => setTimeout(() => r(Array.from(document.querySelectorAll('main a[target=_blank]')).every(a => a.rel.includes('noopener') && /^https:\/\//.test(a.href)) && document.querySelectorAll('main a[target=_blank]').length), 30)); });
  ok(ext >= 4, 'external links are https, open separately, and are present', String(ext));
  for (const [k] of [['today'], ['library'], ['inquiries'], ['map'], ['notebook'], ['plan'], ['companions'], ['about'], ['data']]) { await page.locator('#nav a[href="#' + k + '"]').click(); await page.waitForTimeout(90); ok(await page.locator('#nav a[aria-current="page"]').getAttribute('href') === '#' + k, 'navigation: ' + k); }
  await go(page, 'data'); await page.selectOption('#set-theme', 'dark'); await go(page, 'today'); await shot(page, 'today-dark');
  ok(await page.evaluate(() => document.documentElement.getAttribute('data-theme') === 'dark'), 'theme preference applies');
  await go(page, 'data'); await page.selectOption('#set-scale', '125');
  ok(await page.evaluate(() => document.documentElement.style.fontSize === '125%'), 'text size preference applies');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

console.log("13. Other canons: St. John's, Bloom, Columbia Lit Hum and CC, Canon Library");
{
  const { ctx, page, errors } = await fresh();
  const L = Object.fromEntries(catalog.lists.map(l => [l.id, l]));
  const sj = L.stjohns, bl = L.bloom, onList = l => new Set(l.items.flatMap(it => it.w || []));
  ok(sj.items.length === 270 && Object.keys(sj.groups).length === 4, 'the full St. John\'s list is in the data (270 entries, four years)');
  ok(bl.items.length === 859 && Object.keys(bl.groups).length === 4, 'the full Bloom appendix is in the data (859 entries, four ages)');
  await go(page, 'library');
  await page.selectOption('#lf-ref', 'stjohns');
  ok(await page.locator('a.item').count() === onList(sj).size, 'Library filter shows exactly the works on the St. John\'s list', String(await page.locator('a.item').count()) + ' vs ' + onList(sj).size);
  await page.selectOption('#lf-ref', 'stjohns:F');
  ok(await page.locator('a.item[href="#work-iliad"]').count() === 1 && await page.locator('a.item[href="#work-karamazov"]').count() === 0, 'a single year narrows the filter (Freshman: Iliad yes, Karamazov no)');
  await page.selectOption('#lf-ref', 'bloom');
  ok(await page.locator('a.item').count() === onList(bl).size && await page.locator('a.item[href="#work-kant-groundwork"]').count() === 0, 'the Bloom filter shows his list and leaves out the philosophy he excluded');
  await page.selectOption('#lf-ref', 'bloom:D');
  ok(await page.locator('a.item[href="#work-neruda"]').count() === 1 && await page.locator('a.item[href="#work-iliad"]').count() === 0, 'a single age narrows it (Chaotic Age: Neruda yes, Iliad no)');
  await page.selectOption('#lf-ref', 'any');
  ok(await page.locator('a.item').count() === new Set(catalog.lists.flatMap(l => [...onList(l)])).size, '"on any list" is the union of the lists');
  await page.click('text=Clear');
  ok(await page.locator('a.item').count() === catalog.works.length, 'Clear removes the list filter');
  await page.click('#lnk-stjohns'); await page.waitForTimeout(90);
  ok((await page.locator('h1').innerText()).includes("St. John's"), 'the St. John\'s page opens from the Library');
  ok(await page.locator('.refrow').count() === sj.items.length, 'every St. John\'s entry is shown');
  ok(await page.locator('#nav a[aria-current="page"]').getAttribute('href') === '#library', 'list pages sit under Library in the navigation');
  await page.click('button[data-lstf="out"]'); await page.waitForTimeout(60);
  ok(await page.locator('.refrow').count() === sj.items.filter(it => !it.w).length && await page.locator('.refrow:has-text("Avogadro")').count() === 1, 'the "not in the atlas" view shows the uncovered readings');
  await page.uncheck('#lstf-x'); await page.waitForTimeout(60);
  ok(await page.locator('.refrow').count() === sj.items.filter(it => !it.w && !it.x).length, 'supplementary blocks can be hidden');
  await page.click('button[data-lstf="all"]'); await page.check('#lstf-x'); await go(page, 'list-stjohns-S');
  ok(await page.locator('.cat[data-group]').evaluateAll(n => n.every(x => x.dataset.group === 'S')) && await page.locator('.refrow').count() === sj.items.filter(it => it.g === 'S').length, 'a year can be shown alone');
  await go(page, 'stjohns-F');
  ok((await page.locator('h1').innerText()).includes("St. John's") && await page.locator('.refrow').count() === sj.items.filter(it => it.g === 'F').length, 'old #stjohns links still work');
  await go(page, 'list-bloom-B');
  ok(await page.locator('.refrow').count() === bl.items.filter(it => it.g === 'B').length && /england and scotland/i.test(await page.locator('main').innerText()), 'a Bloom age shows its entries under his regional headings');
  ok(await page.locator('.refrow:has-text("Dante Gabriel Rossetti")').count() === 0 || await page.locator('.refrow:has-text("Rossetti") a[href="#work-commedia"]').count() === 0, 'Rossetti is not mistaken for Dante');
  await go(page, 'lists');
  ok(await page.locator('#lists-table tbody tr').count() === 5 && (await page.locator('main').innerText()).includes('appear on every list'), 'the comparison page lists all five and counts agreement');
  const clib = L.canonlibrary;
  ok(clib.items.length === 1219 && clib.items.filter(it => it.g === 'E').length === 153, 'Canon Library: all 1,219 works, 153 in the essential core');
  ok(clib.items.every(it => !('summary' in it)), 'only factual fields from the Canon Library are kept');
  await go(page, 'list-canonlibrary-E');
  ok(await page.locator('.refrow').count() === 153, 'the essential core can be shown alone');
  await go(page, 'work-hippolytus');
  ok(await page.locator('[data-list="stjohns"]').count() === 1 && await page.locator('[data-list="columbia"]').count() === 1 && await page.locator('[data-list="bloom"]').count() === 1, 'a work added on three-list agreement shows all three lists');
  await go(page, 'work-racine');
  ok(await page.locator('main a[href="#work-hippolytus"]').count() >= 1, 'Racine now points to Euripides\' Hippolytus');
  const cc = L.columbiacc;
  ok(cc.items.length === 70 && cc.items.filter(it => it.g === 'F').length === 32 && cc.items.filter(it => it.x).length === 35, 'Columbia CC: all 70 readings, 32 in the fall, 35 starred');
  await go(page, 'list-columbiacc-S');
  ok(await page.locator('.refrow').count() === 38 && /climate and futures/i.test(await page.locator('main').innerText()), 'the spring semester shows under its unit headings');
  await page.uncheck('#lstf-x'); await page.waitForTimeout(60);
  ok(await page.locator('.refrow').count() === cc.items.filter(it => it.g === 'S' && !it.x).length, 'starred readings can be hidden'); await page.check('#lstf-x');
  await go(page, 'work-ibn-khaldun');
  ok(await page.locator('[data-list="columbiacc"]').count() === 1, 'a comparative-shelf work now shows its Columbia CC entry');
  const co = L.columbia;
  ok(co.items.length === 171 && co.items.filter(it => it.g !== 'I').length === 152, 'Columbia: all 152 assigned works plus the 19 instructor\'s-choice examples');
  await go(page, 'list-columbia-C');
  ok(await page.locator('.refrow').count() === co.items.filter(it => it.g === 'C').length && (await page.locator('main').innerText()).includes('Inferno'), 'Columbia\'s current syllabus can be shown alone');
  await go(page, 'library'); await page.selectOption('#lf-ref', 'columbia:C');
  ok(await page.locator('a.item[href="#work-commedia"]').count() === 1 && await page.locator('a.item[href="#work-rabelais"]').count() === 0, 'Library filter by Columbia\'s current syllabus (Dante yes, Rabelais no)');
  await go(page, 'work-iliad');
  const t = await page.locator('main').innerText();
  ok(await page.locator('[data-list="stjohns"]').count() === 1 && await page.locator('[data-list="bloom"]').count() === 1 && /Freshman/.test(t) && /Theocratic/.test(t), 'a work page says where it falls on each list');
  await go(page, 'work-hayek');
  ok(await page.locator('[data-list]').count() === 0, 'works on no list carry no note');
  await go(page, 'work-neruda');
  ok((await page.locator('h1').innerText()).includes('Macchu Picchu') && await page.locator('[data-list="bloom"]').count() === 1, 'the new Neruda record exists and is tied to Bloom\'s entry');
  const bad = await page.evaluate(async () => { const out = []; for (const h of ['list-stjohns', 'list-bloom']) { location.hash = h; await new Promise(r => setTimeout(r, 0)); out.push(...Array.from(document.querySelectorAll('main a[href^="#work-"]')).filter(a => !a.textContent.trim()).map(a => a.getAttribute('href'))); } return out; });
  ok(bad.length === 0, 'every atlas link on both list pages resolves to a named work', bad.slice(0, 3).join(', '));
  await go(page, 'list-bloom'); await shot(page, 'bloom');
  ok(errors.length === 0, 'no console errors', errors.join(' | ')); await ctx.close();
}

await browser.close();
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
