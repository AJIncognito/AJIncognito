/* The Intellectual Atlas — content schema v1.
   Content lives in src/data/*.js and is kept apart from application logic (src/app).
   Work record keys:
     id, a (author), t (title), lang, date (display), y (sort year), g (genre), tr (tradition),
     tier (anchor | gateway | encounter | selective | exploratory), gw (1 = also an intellectual gateway),
     th (themes), hrs [low, high] reading hours, d (difficulty 1-5), dn (nature of the difficulty),
     why, orig (why the primary text), ed (editions and translations), scope, bg (background),
     q [interpretive questions], next (further exploration),
     conn [[workId, type, note]] with type inf (documented influence or direct response),
       opp (opposition), theme (thematic resemblance), ctx (historical context), prep (useful to read first),
     sep (Stanford Encyclopedia of Philosophy entry slug, unverified offline),
     m (mastery record: before, during, after, critics [[who, work, stance]], exp, unlocks, ret). */
/* Reference lists (lists): other people's canons and curricula, kept beside the catalog for comparison, never merged into it.
   One object per list: id, title, short (label in filters), by, source (url), sourceName, retrieved (date), intro,
   groupWord (e.g. 'year', 'age'), groups {key: label} in display order, optional subjects {code: label},
   optional supLabel / supShort (wording for items flagged x), and items.
   Item: g group key, a author or heading as printed, an corrected spelling, t works as printed, sec subheading within the group,
   sub subject codes, x 1 = secondary block, w atlas works containing this reading, r other atlas works by the same author. */
window.ATLAS = { schema: 1, works: [], clusters: [], pathways: [], places: [], guides: [], biblio: [], meta: {}, lists: [] };
