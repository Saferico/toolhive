/* mytools.js — favourites and recently used tools, kept in this browser only.
   The list logic is pure so it can be tested in Node; storage access is
   wrapped because private modes and full disks make localStorage throw. */

export const RECENT_KEY = 'toolhive:recent';
export const FAV_KEY = 'toolhive:favs';
export const RECENT_MAX = 8;
export const FAV_MAX = 48;

const ID = /^[a-z0-9][a-z0-9-]{0,80}$/;

/* Keep only well-formed, unique ids (a hand-edited or corrupted entry must not
   break the home page). */
export function clean(list, max) {
  const out = [];
  for (const id of Array.isArray(list) ? list : []) {
    if (typeof id === 'string' && ID.test(id) && !out.includes(id)) out.push(id);
    if (out.length >= max) break;
  }
  return out;
}

/* The tool just used moves to the front. */
export function pushRecent(list, id, max = RECENT_MAX) {
  return clean([id, ...clean(list, max + 1).filter((x) => x !== id)], max);
}

/* Add or remove a favourite; returns the new list and whether it is now on. */
export function toggle(list, id, max = FAV_MAX) {
  const cur = clean(list, max);
  if (cur.includes(id)) return { list: cur.filter((x) => x !== id), on: false };
  return { list: clean([...cur, id], max), on: true };
}

/* Favourites first, then recent tools that are not already favourites. */
export function combined(favs, recent, max = 12) {
  return clean([...clean(favs, FAV_MAX), ...clean(recent, RECENT_MAX)], max);
}

export function load(key, store = globalThis.localStorage) {
  try {
    return clean(JSON.parse(store.getItem(key) || '[]'), key === FAV_KEY ? FAV_MAX : RECENT_MAX);
  } catch {
    return [];
  }
}

export function save(key, list, store = globalThis.localStorage) {
  try {
    store.setItem(key, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
