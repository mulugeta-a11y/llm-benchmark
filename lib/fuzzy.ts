/**
 * Lightweight fuzzy matcher: characters of the query must appear in order
 * in the target. Substring matches rank highest, then prefix-ish fuzzy runs.
 */
export function fuzzyScore(query: string, target: string): number {
  const q = query.toLowerCase().trim();
  const t = target.toLowerCase();
  if (!q) return 1;
  const idx = t.indexOf(q);
  if (idx !== -1) return 100 - idx; // substring: best, earlier is better

  let ti = 0;
  let matched = 0;
  let streak = 0;
  let bestStreak = 0;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found === -1) return 0;
    streak = found === ti ? streak + 1 : 1;
    bestStreak = Math.max(bestStreak, streak);
    matched++;
    ti = found + 1;
  }
  return matched === q.length ? 10 + bestStreak : 0;
}

/** Best fuzzy score of the query across multiple fields. */
export function fuzzyMatch(query: string, fields: string[]): number {
  if (!query.trim()) return 1;
  return Math.max(...fields.map((f) => fuzzyScore(query, f)));
}
