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
window.ATLAS = { schema: 1, works: [], clusters: [], pathways: [], places: [], guides: [], biblio: [], meta: {} };
