/* search-core.js — the ranking behind the site search, with no DOM access so
   it can be tested in Node. */

/* Arabic-aware normalisation: diacritics, tatweel and the interchangeable
   letter forms (alef, ta marbuta, ya/alef maqsura, waw/hamza) all fold to one
   form, so "إحصائيات" and the plain spelling find the same tools. */
export function norm(s) {
  return String(s == null ? '' : s)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u0649\u064A]/g, '\u064A')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/[\u200c\u200d\u200e\u200f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* Damerau-Levenshtein distance capped at `max`: returns max + 1 as soon as
   the words are further apart than that, so a long index stays fast. */
export function editDistance(a, b, max = 2) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2 = null;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prev2[j - 2] + 1);
      }
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/* How many typos a term may have and still count: none for short words, where
   one letter changes the meaning, one from 4 letters, two from 8. */
const allowance = (term) => (term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0);

function fuzzyHit(term, words) {
  const max = allowance(term);
  if (!max) return false;
  return words.some((w) => w.length >= 3 && editDistance(term, w, max) <= max);
}

/* Score one tool for a query. 0 means "not a match": every term has to hit
   somewhere. Exact and prefix hits on the title count most; a typo-tolerant
   hit on a title or keyword word counts least, so it never outranks a real
   match but still finds "jsno formater". */
export function score(tool, q, lang = 'en') {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return 0;
  const other = lang === 'ar' ? 'en' : 'ar';
  const title = norm(tool.t[lang]);
  const titleOther = norm(tool.t[other]);
  const kw = norm((tool.k[lang] || []).concat(tool.k[other] || []).join(' '));
  const desc = norm(tool.d[lang]);
  const id = norm(tool.id);
  const kwWords = kw.split(' ');
  let fuzzyWords = null;
  let total = 0;
  for (const term of terms) {
    let s = 0;
    if (title === term) s += 100;
    else if (title.startsWith(term)) s += 60;
    else if (title.includes(term)) s += 40;
    else if (titleOther.includes(term)) s += 30;
    if (kwWords.some((w) => w === term)) s += 25;
    else if (kw.includes(term)) s += 15;
    if (desc.includes(term)) s += 8;
    if (id.includes(term)) s += 12;
    if (!s) {
      fuzzyWords = fuzzyWords || [...new Set(`${title} ${titleOther} ${kw} ${id.replace(/-/g, ' ')}`.split(' '))];
      if (fuzzyHit(term, fuzzyWords)) s += 6;
    }
    if (!s) return 0;
    total += s;
  }
  return total;
}

/* Does `text` contain every term, allowing the same typos as the search?
   Used by the category filter, which matches against a card's own words. */
export function matchesAll(text, terms) {
  const hay = norm(text);
  let words = null;
  return terms.every((term) => {
    if (hay.includes(term)) return true;
    words = words || [...new Set(hay.split(/[\s,.-]+/))];
    return fuzzyHit(term, words);
  });
}

/* Rank the whole index; ties keep a stable, alphabetical order. */
export function rank(tools, q, lang = 'en') {
  return tools
    .map((t) => ({ t, s: score(t, q, lang) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || String(a.t.t[lang]).localeCompare(String(b.t.t[lang]), lang))
    .map((x) => x.t);
}
