// Saturday sign-ups for Harmony, from Wix Bookings. Live when WIX_API_KEY is set (read-only use);
// until then it shows the copy saved in HARMONY_COPY. Contact details are dropped here and never reach the browser.
const SITE = process.env.WIX_SITE_ID || 'ddf5d0c6-12f0-4421-8f37-0970b0bc8a32';
const day = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date(iso));
let memo = null, at = 0;

export function tidy(b) {
  const f = b.additionalFields || [], ans = (re) => ((f.find((x) => re.test(x.label || '')) || {}).value || '');
  const yn = (v) => (/^yes/i.test(v) ? 'yes' : /^no/i.test(v) ? 'no' : '');
  const c = b.contactDetails || {};
  return { id: 'hb-' + b.id, date: day(b.startDate), name: [c.firstName, c.lastName].map((x) => (x || '').trim()).filter(Boolean).join(' '), spots: b.totalParticipants || b.numberOfParticipants || 1,
    paid: ['PAID', 'EXEMPT'].includes(b.paymentStatus), note: ans(/message/i).slice(0, 400), photos: yn(ans(/photos/i)), outings: yn(ans(/outings/i)) };
}
async function live() {
  const rows = []; let cursor = null;
  for (let i = 0; i < 10; i++) {
    const r = await fetch('https://www.wixapis.com/_api/bookings-reader/v2/extended-bookings/query', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { Authorization: process.env.WIX_API_KEY, 'wix-site-id': SITE, 'content-type': 'application/json' },
      body: JSON.stringify({ query: { cursorPaging: cursor ? { limit: 100, cursor } : { limit: 100 } } }),
    });
    if (!r.ok) throw new Error('wix ' + r.status);
    const j = await r.json(), x = j.extendedBookings || [];
    rows.push(...x.map((y) => y.booking)); cursor = j.pagingMetadata?.cursors?.next;
    if (!cursor || !x.length) break;
  }
  // Only confirmed or pending bookings: cancelled, declined and abandoned checkouts don't count as sign-ups.
  return rows.filter((b) => ['CONFIRMED', 'PENDING'].includes(b.status) && /harmony/i.test(b.bookedEntity?.title || '')).map(tidy);
}
export async function harmony() {
  if (memo && Date.now() - at < 300e3) return memo;
  if (process.env.WIX_API_KEY) {
    try { memo = { list: await live(), updated: new Date().toISOString(), live: true }; at = Date.now(); return memo; }
    catch (e) { console.error('[harmony]', e.message); if (memo) return { ...memo, live: false }; }
  }
  try { const c = JSON.parse(process.env.HARMONY_COPY || '{}'); return { list: c.list || [], updated: c.updated || null, live: false }; } catch { return { list: [], updated: null, live: false }; }
}
