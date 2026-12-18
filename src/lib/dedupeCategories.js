// La table event_categories contient des catégories en double (même nom,
// slugs différents, ex. « Concert » et « concerts »). On n'en garde qu'une par
// nom dans les listes, et on retient les slugs des doublons (aliases) pour
// que le filtre retrouve aussi les événements rangés dans un doublon.
const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/s$/, '');

export function dedupeCategories(rows) {
  const byName = new Map();
  for (const c of rows || []) {
    if (!c) continue;
    const k = norm(c.name) || norm(c.slug);
    const prev = byName.get(k);
    if (prev) {
      if (c.slug && !prev.aliases.includes(c.slug)) prev.aliases.push(c.slug);
    } else {
      byName.set(k, { ...c, aliases: c.slug ? [c.slug] : [] });
    }
  }
  return [...byName.values()];
}
