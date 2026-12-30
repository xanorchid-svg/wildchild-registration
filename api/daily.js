// Morning summary at 6:30 am Costa Rica time (Vercel Cron): today's birthdays, events and who's out.
// Sent once per day, only when there's something to say.
import { read, update } from '../lib/store.js';
import { roster } from '../lib/roster.js';
import { tell, hm } from '../lib/push.js';
import { STAFF, HIDDEN } from '../lib/seed.js';

const D = (s) => new Date(s + 'T12:00:00Z');
const add = (s, n) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);
// Birthday on this date (Feb 29 birthdays are marked on Feb 28 in other years).
export function birthdayOn(b, d) {
  if (!/^\d{4}-\d\d-\d\d$/.test(b || '')) return false;
  const md = b.slice(5), y = Number(d.slice(0, 4)), leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return d.slice(5) === (md === '02-29' && !leap ? '02-28' : md);
}
// Children whose stay is around this date.
export const around = (k, d) => k.first && k.first <= add(d, 6) && (k.last ? k.last >= add(d, -6) : k.first >= add(d, -6));

export default async function handler(req, res) {
  if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ error: 'unauthorized' });
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date());
  const [kids, shared, staff] = await Promise.all([roster(), read('shared.json', { events: [], absences: [] }), read('staff.json', STAFF)]);
  const name = (id) => (staff.people.find((p) => p.id === id) || {}).name;
  const bdays = kids.kids.filter((k) => birthdayOn(k.birthday, today) && around(k, today));
  const events = (shared.events || []).filter((e) => e.date === today).sort((a, b) => (a.from || '').localeCompare(b.from || ''));
  const out = [...new Set((shared.absences || []).filter((a) => a.from <= today && a.to >= today && !HIDDEN.includes(a.staff)).map((a) => a.staff))].map(name).filter(Boolean);
  if (!bdays.length && !events.length && !out.length) return res.status(200).json({ sent: false });
  const { out: first } = await update(`daily/${today}.json`, {}, (d) => { if (d.sent) return false; d.sent = Date.now(); return true; });
  if (!first) return res.status(200).json({ sent: 'already' });
  const age = (k) => Number(today.slice(0, 4)) - Number(k.birthday.slice(0, 4));
  const body = (l) => [
    ...bdays.map((k) => (l === 'es' ? `Cumpleaños de ${k.name.split(' ')[0]} (${age(k)})` : `${k.name.split(' ')[0]}'s birthday (${age(k)})`)),
    ...events.map((e) => (e.from ? hm(e.from) + ' ' : '') + e.title),
    ...(out.length ? [(l === 'es' ? 'No estarán: ' : 'Out today: ') + out.join(', ')] : []),
  ].join('\n');
  await tell(staff.people.map((p) => p.id), (l) => ({ title: l === 'es' ? 'Hoy en Wild Child' : 'Today at Wild Child', body: body(l), url: '/#today', tag: 'daily-' + today }));
  return res.status(200).json({ sent: true, birthdays: bdays.length, events: events.length, out: out.length });
}
