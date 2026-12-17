// The kids' list, read from Lili's console (/api/roster: names, group, dates, days, allergies, medical notes, lunch, siblings, parents' names and phones. No billing, no emails).
// The last good copy is kept, so the list still opens if the console can't be reached.
import { read, update } from './store.js';
let memo = null, at = 0;
export async function fetchRoster(fields) {
  const url = process.env.ROSTER_URL, key = process.env.ROSTER_KEY;
  if (!url || !key) throw new Error('roster not connected');
  const r = await fetch(url, { headers: { 'x-roster-key': key, ...(fields ? { 'x-fields': '1' } : {}) }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('roster ' + r.status);
  const j = await r.json();
  if (!Array.isArray(j.kids) || !j.kids.length) throw new Error('roster empty');
  return { updated: j.updated || null, kids: j.kids, ...(fields ? { fields: j.fields } : {}) };
}
export async function roster() {
  if (memo && Date.now() - at < 120e3) return memo;
  try {
    const j = await fetchRoster();
    const changed = !memo || JSON.stringify(memo.kids) !== JSON.stringify(j.kids) || memo.updated !== j.updated;
    memo = { ...j, live: true }; at = Date.now();
    if (changed) await update('roster-copy.json', {}, (d) => { d.updated = j.updated; d.kids = j.kids; }).catch(() => {});
    return memo;
  } catch (e) {
    console.error('[roster]', e.message);
    const c = await read('roster-copy.json', { updated: null, kids: [] });
    return { updated: c.updated || null, kids: c.kids || [], live: false };
  }
}

// LUNCH_FIXES = {"first last": true|false}, kept in an env var because the code is public.
const plain = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const FIX = (() => { try { return Object.entries(JSON.parse(process.env.LUNCH_FIXES || '{}')).map(([n, v]) => [plain(n).split(' '), v === true]); } catch { return []; } })();
export const lunchFix = (name) => { const w = plain(name).split(' '), f = FIX.find(([n]) => n[0] === w[0] && n.every((x) => w.includes(x))); return f ? f[1] : undefined; };
