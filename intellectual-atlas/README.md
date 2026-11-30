# The Intellectual Atlas

A self-contained reading companion for a long, self-directed liberal education in the Western tradition and its interlocutors.

**To use it:** open [`dist/intellectual-atlas.html`](dist/intellectual-atlas.html) in any modern browser. It is one file, works offline, needs no install or account, and sends nothing anywhere.

## What it is for

The atlas assumes that a person is changed more by knowing a few extraordinary books well than by passing through many. It is built to help with four recurring things: deciding what to read next and why, reading a major work with enough orientation and no more, following a question across several authors who disagree, and keeping your own questions so that they compound. It has no streaks, scores or completion targets.

It takes aesthetic power and rereading from Bloom, the author's-question discipline and syntopical reading from Adler, passage-first reading from Auerbach, unresolved disagreement from Berlin, curiosity, clusters and permission to quit from Cowen, primary texts from the seminar programs, and recall-before-review and spaced return from learning research. Where those conflict it sides with the book: every structured tool is optional.

## What is in it

| | |
|---|---|
| Catalog | 239 reading units: 24 mastery anchors with full records, 18 gateways (plus 29 more works flagged as gateways), 104 essential encounters, 34 selective readings, 59 exploratory |
| Each record | why it matters, why the text itself, editions and translations, hours, kind of difficulty, what to read, background, interpretive questions, typed connections, further directions, library and scholarship links |
| Mastery records | before / during (a reading map) / after (open problems), contrasting critics, places and performances, what it unlocks, reasons to return |
| Inquiries | 25 curated question-clusters with ordered encounters, the disagreement stated, three entry points, scholarship, a synthesis prompt; plus your own, which you can build, reorder, combine and adapt |
| Connections | a timeline of every work by tradition; select a work for its typed relations (documented influence, opposition, thematic resemblance, context, read-first) or an inquiry for its path |
| Suggestions | five slots (next, return, tangent, counterpoint, unexpected), each with reasons in words, alternatives, and dismiss / defer / replace |
| Notebook | quick capture, eleven kinds of note, tags, links to works and inquiries, an open-question inbox, promotion of a question to an inquiry, a periodic review |
| Portfolio | adjustable proportions, a realistic week with slack, nine starting pathways and one generated from your profile |
| Other canons | reference lists kept beside the catalog, never merged into it: the St. John's College four-year list (270 entries), the appendix to Bloom's *The Western Canon* (859 entries in four ages), every text assigned in Columbia's Literature Humanities since 1937 (152, plus 19 instructor's-choice examples), Columbia's current Contemporary Civilization list (70 readings), and the Canon Library's catalog (1,219 works in three tiers; a synthesis of other canons, so not counted as an independent vote). Each has a Library filter by list and by year or age, a note on each work page, and a page showing what the atlas covers, where it has the author but another work, and what it leaves out. An overview page counts agreement between the lists |
| Companions | an AI prompt builder with eleven roles and fixed ground rules; 39 places and performances (Italy first); genre-specific reading guides |
| Data | opt-in sync across devices through your Claude account (hosted page only), versioned JSON export and import (merge or replace), Markdown notebook export, one automatic backup, validation of imported files |

## A first ninety days for the reference reader

About four hours a week. In the app this is the pathway "A first ninety days".

- **Weeks 1–2.** Reactivation. Write what you remember of Plato's *Apology* and *The Prince*, then read both. Mark in the Library what else you once studied.
- **Weeks 3–7.** One anchor: Thucydides in the essential selection, with the Landmark maps. Reread the Mytilene debate the day you finish it.
- **Week 8.** Slack.
- **Weeks 9–11.** One inquiry, "Necessity and conscience": Cicero *On Duties* 3, Weber's "Politics as a Vocation", *Billy Budd*.
- **Week 12.** Something outside your frame: Zhuangzi's Inner Chapters, or the "Something unexpected" suggestion.
- **Week 13.** Open the notebook review, write one page on what changed, and plan the next ninety days yourself.

## Using it

1. Browse the Library, or answer the optional two-minute orientation on Today.
2. Mark what you have met. "Studied years ago" is its own status and comes with a Reactivate tool.
3. Keep one book on the desk. Press `n` anywhere to capture a note; `/` to search.
4. Finish a book, then begin a rereading when you want one. Earlier readings are kept.
5. To use it on more than one device, open the hosted page signed in to Claude and turn on sync in Data on each device. Export a backup now and then anyway: sync copies deletions as faithfully as additions.

## How suggestions are made

Fixed rules run in the browser. There is no language model. Unread works are ordered within each slot by a plain sum of considerations (named interests, how many other works a book opens, whether you have met what it builds on, a link to recent reading, fit to weekly hours and to the difficulty you asked for, membership of an adopted pathway or active inquiry). The number is never shown; the considerations that applied are. "Likely to enjoy" and "value for your development" are reported separately. Dismissals lower similar works only in the "next" slot, so counterpoints and surprises keep resisting your preferences. The surprise is drawn by lot weekly from the works least like your profile. The full account is in the app under About.

## Editorial method and sources

Selection criteria, the reasoning behind the five categories, the comparative shelf, notable absences and known biases are set out in the app under About, with a bibliography that separates what each source documents from what the atlas extrapolates.

**What was and was not verified.** The catalog was written from the compiler's knowledge without a research library. During the first build a few web searches were run; the network could not reach the Stanford Encyclopedia or the college reading lists. Five reference lists were added afterwards: St. John's, from the college's page (retrieved 30 November 2026); Bloom's appendix, from Robert Teeter's web transcription; Columbia's Literature Humanities history (college.columbia.edu/node/30418); Columbia's current Contemporary Civilization list, supplied by the user because Columbia's site refused automated requests from this environment; and the Canon Library's published catalog data (canonlibrary.org, retrieved 30 November 2026), of which only titles, authors, dates, tiers and eras are kept. Lists are kept as printed apart from a few corrected name spellings. Matches from list entries to atlas works were checked by hand for St. John's, Bloom, both Columbia lists and the Canon Library's essential core; the Canon Library's other 1,066 entries were matched automatically and only the doubtful matches checked. Sixteen catalog records were added from the comparison: eleven where at least two independent lists agree and the atlas had a gap, and five where three agree on a further work by an author already covered. Their edition notes come from the compiler's knowledge, like the rest. Bloom's transcription omits Freud, probably a copying slip. Comparing against St. John's caught one false claim in the catalog, that Ghazali is on its list, which has been removed. Consequently:

- Edition and translation notes reflect knowledge to mid-2026 and should be checked in a catalogue before buying. Two were confirmed (the 2024 Princeton *Capital*; the *Magic Mountain* retranslation announced for 2027). Two are flagged in their entries as unverified (a 2024 Maimonides translation; the extent of the new Oxford Proust).
- Stanford Encyclopedia addresses were written from memory and not tested; each entry also carries a site-search link.
- The immediate-reread advice attributed to Tyler Cowen could not be traced to a primary source; the feature is the atlas's own inference.
- Short phrases quoted from works are as commonly translated, not checked against an edition.
- Reading-hour ranges are estimates.

## Quality assurance

`node tests/scenarios.mjs` drives the built file in headless Chromium: 143 checks, all passing at the time of commit. `node tests/sync.mjs` runs two simulated devices against an in-memory stand-in for the account store that follows its documented contract: 25 checks, all passing. It tests the atlas's sync logic, not the platform's real store.

| Scenario | Checked |
|---|---|
| Beginner | finds a pathway and a first book; sees scope, edition and background; first suggestion is not a hard book; spoiler-prone questions are behind a disclosure |
| Returning graduate | marks old reading; is offered reactivation; reconstruction saved; generated pathway starts with reactivation |
| Experienced reader | the surprise comes from an uncovered tradition; replace and dismiss work; counterpoint names its target |
| Busy professional | short next reading; week sketch sums to available hours with slack; proportions and pathway adoption persist |
| Personal inquiry | create, add works, reorder, combine without duplicates, adapt a curated one, see it on the map |
| Question to AI prompt | capture by keyboard, survives reload, resurfaces on Today, prompt includes rules, notes only when ticked, spoiler boundary, role switch |
| Rereading | second reading added, first kept; earlier reading can be added |
| Preferences | interests and difficulty appetite change the suggestion |
| Persistence and data | reload; JSON and Markdown export; reset; import; re-import without duplication; merge keeps newer notes; non-exports refused; script and markup in an import are inert; automatic backup; corrupted storage reported and set aside |
| Narrow screen | no sideways page scroll at 390 px on 17 views |
| Other canons | all five lists complete in the data; Library filter matches each list's linked works, narrows by year or age, and "any list" is their union; list pages open from the Library, filter to uncovered readings, hide supplementary blocks, show one group, show Bloom's regional headings; old `#stjohns` links still work; work pages carry a note per list only when on it; Rossetti is not matched to Dante; the Neruda record is linked |
| Search, filters, links | search, combined filters, every work, inquiry, pathway and map page renders, every internal link resolves, external links are https |

A content audit was done by reading: references to book, chapter and line numbers, dates and critics were re-examined, two unverifiable claims were softened, and thirteen under-connected works were added to inquiries.

**Not tested:** browsers other than Chromium; real screen readers (the markup uses headings, labels, native controls and dialogs, and the map has a text equivalent, but no assistive technology was run); the clipboard and file-download paths (the "show as text" paths were); import through the file picker (paste was); very large notebooks.

**Known limitations**

- Sync works only on the hosted page, signed in, and only at that page's address; a separate copy of the atlas would have a separate account copy. If two devices change the same record before either has seen the other's change, the later one wins. The first time a device turns sync on, its records are combined with the account copy, so a note deleted elsewhere but still on that device comes back once. The sync logic is tested against a stand-in for the account store, not the real one.
- Without sync, everything is stored in the browser's local storage for the address the file was opened from. Moving the file, switching browsers or clearing site data shows an empty atlas until you import a backup.
- Suggestions know only what you record and use simple rules.
- The map gets crowded around heavily connected works, and needs sideways scrolling on a phone.
- Nineteen works belong to no curated inquiry and are reached through the Library and their connections.
- The catalog is one compiler's judgment. See About for what it leaves out.

## Maintaining it

```
src/data/   content only: works by period, inquiries, pathways, places, guides, about text,
            and 85-stjohns.js, 86-bloom.js, 87-columbia.js, 88-columbia-cc.js, 89-canonlibrary.js: reference lists in one shared format (see 00-init.js)
src/app/    logic: state and storage, recommendations, views
src/style.css, src/body.html
build.mjs   validates every cross-reference, then writes dist/
tests/      browser scenarios
dist/       intellectual-atlas.html (the app), catalog.json (the content as data)
```

`node build.mjs` fails with a list if any work, connection, inquiry, pathway or place refers to an id that does not exist, or a record lacks a required field. The record format is documented at the top of `src/data/00-init.js`. To add a work, append an object to the relevant data file and rebuild. If the new work covers an entry on a reference list, add its id to that item's `w` list (or `r` for another work by the same author); the build checks those ids too. To add a list, write a new `src/data/87-*.js` that pushes one object in the format documented in `00-init.js`; the Library filter, list page, work-page notes and overview pick it up without code changes. User state carries `schema: 1`; a future change should bump it and add a migration in `clean()` in `src/app/10-core.js`, which already rebuilds imported state field by field.
