// Runs at build time: checks that storage saves safely and that the kids' list is reachable. Prints counts only, never names.
import { update, read } from '../lib/store.js';
import { fetchRoster, lunchFix } from '../lib/roster.js';
if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID && !process.env.DATA_DIR) throw new Error('selftest: no storage connected');
const name = `selftest/${Date.now()}.json`;
await Promise.all(Array.from({ length: 4 }, () => update(name, { n: 0 }, (d) => { d.n++; })));
const { n } = await read(name, { n: -1 });
if (n !== 4) throw new Error(`selftest: expected 4 saves, kept ${n}`);
console.log('[selftest] storage ok, 4 saves at once all kept');
// Same again with a file the size of a real week: big files behave differently from tiny ones.
const big = `selftest/big-${Date.now()}.json`, filler = Array.from({ length: 300 }, (_, i) => ({ id: 'row' + i, text: 'School of Stewardship and lunch ' + i }));
if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
  await update(big, { n: 0, filler }, (d) => { d.n++; });
  const { get } = await import('@vercel/blob'); const r = await get((process.env.VERCEL_ENV === 'production' ? 'live/' : 'preview/') + big, { access: 'private', useCache: false });
  console.log('[selftest] big file version tag is', /^W\//.test(r.blob.etag) ? 'weak' : 'plain'); await r.stream.cancel();
}
for (let i = 0; i < 3; i++) await update(big, { n: 0, filler }, (d) => { d.n++; });
await Promise.all(Array.from({ length: 4 }, () => update(big, { n: 0, filler }, (d) => { d.n++; })));
const b = await read(big, { n: -1 }), need = process.env.DATA_DIR ? 7 : 8;
if (b.n !== need || b.filler.length !== 300) throw new Error(`selftest: big file kept ${b.n} of ${need} saves`);
console.log('[selftest] big file ok, every save kept');
console.log('[selftest] notifications', process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE ? 'ready' : 'not set up');
// And the site's own saved files can be saved again.
for (const f of ['staff.json', 'shared.json']) if (await read(f, null)) { await update(f, {}, () => {}); console.log('[selftest] can save', f); }
try {
  const r = await fetchRoster(true);
  console.log('[selftest] field names', JSON.stringify(r.fields));
  const c = (f) => r.kids.filter(f).length;
  console.log(`[selftest] kids ${r.kids.length} | days known ${c((k) => k.wd)} | allergy answer ${c((k) => k.allergies)} (listed ${c((k) => k.allergies && k.allergies !== 'none')}) | medical answer ${c((k) => k.medical)} (listed ${c((k) => k.medical && k.medical !== 'none')}) | parent phone ${c((k) => (k.parents || []).some((p) => p.phone))} | siblings ${c((k) => (k.siblings || []).length)} | birthday ${c((k) => k.birthday)} | lunch known ${c((k) => k.lunch !== null)} | no group ${c((k) => !k.group)} | updated ${r.updated}`);
  const fx = r.kids.filter((k) => lunchFix(k.name) !== undefined); console.log('[selftest] lunch corrections matched', fx.length, 'was', JSON.stringify(fx.map((k) => k.lunch)));
  const d0 = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10), w = (new Date(d0 + 'T12:00Z').getUTCDay() + 6) % 7;
  for (let i = 0; i < 12; i++) { const d = new Date(Date.parse(d0 + 'T12:00Z') + (i - w) * 864e5), s = d.toISOString().slice(0, 10), x = (d.getUTCDay() + 6) % 7; if (x < 5) console.log(`[selftest] ${s}: ${c((k) => k.wd && k.wd.includes(x) && k.first <= s && (!k.last || k.last >= s) && !k.off.includes(s))}`); }
} catch (e) { console.log('[selftest] kids list NOT reachable:', e.message); }
