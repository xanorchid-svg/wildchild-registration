// Runs at build time: checks that storage saves safely and that the kids' list is reachable. Prints counts only, never names.
import { update, read } from '../lib/store.js';
import { fetchRoster, lunchFix } from '../lib/roster.js';
if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID && !process.env.DATA_DIR) throw new Error('selftest: no storage connected');
const name = `selftest/${Date.now()}.json`;
await Promise.all(Array.from({ length: 4 }, () => update(name, { n: 0 }, (d) => { d.n++; })));
const { n } = await read(name, { n: -1 });
if (n !== 4) throw new Error(`selftest: expected 4 saves, kept ${n}`);
console.log('[selftest] storage ok, 4 saves at once all kept');
try {
  const r = await fetchRoster(true);
  console.log('[selftest] field names', JSON.stringify(r.fields));
  const c = (f) => r.kids.filter(f).length;
  console.log(`[selftest] kids ${r.kids.length} | days known ${c((k) => k.wd)} | allergy answer ${c((k) => k.allergies)} (listed ${c((k) => k.allergies && k.allergies !== 'none')}) | medical answer ${c((k) => k.medical)} (listed ${c((k) => k.medical && k.medical !== 'none')}) | parent phone ${c((k) => (k.parents || []).some((p) => p.phone))} | siblings ${c((k) => (k.siblings || []).length)} | lunch known ${c((k) => k.lunch !== null)} | no group ${c((k) => !k.group)} | updated ${r.updated}`);
  const fx = r.kids.filter((k) => lunchFix(k.name) !== undefined); console.log('[selftest] lunch corrections matched', fx.length, 'was', JSON.stringify(fx.map((k) => k.lunch)));
  const d0 = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10), w = (new Date(d0 + 'T12:00Z').getUTCDay() + 6) % 7;
  for (let i = 0; i < 12; i++) { const d = new Date(Date.parse(d0 + 'T12:00Z') + (i - w) * 864e5), s = d.toISOString().slice(0, 10), x = (d.getUTCDay() + 6) % 7; if (x < 5) console.log(`[selftest] ${s}: ${c((k) => k.wd && k.wd.includes(x) && k.first <= s && (!k.last || k.last >= s) && !k.off.includes(s))}`); }
} catch (e) { console.log('[selftest] kids list NOT reachable:', e.message); }
