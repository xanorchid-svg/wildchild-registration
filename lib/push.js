// Phone and computer notifications for new messages (Web Push). Needs VAPID_PUBLIC and VAPID_PRIVATE.
// On iPhone they only work once the site is added to the Home Screen (iOS 16.4 or later).
import { read, update } from './store.js';
const file = (id) => `push/${id}.json`;
// Only the browsers' own push services, so a saved address can't point anywhere else.
const OK = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//i;
export const pushReady = () => !!(process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE);
export function cleanSub(s) {
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 800 || !OK.test(s.endpoint)) return null;
  const k = s.keys || {}; if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || k.p256dh.length > 200 || k.auth.length > 100) return null;
  return { endpoint: s.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } };
}
export async function addSub(id, sub, lang) { await update(file(id), { subs: [] }, (d) => { d.subs = [...d.subs.filter((x) => x.endpoint !== sub.endpoint), { ...sub, lang: lang === 'es' ? 'es' : 'en', at: Date.now() }].slice(-6); }); }
export async function dropSub(id, endpoint) { await update(file(id), { subs: [] }, (d) => { d.subs = d.subs.filter((x) => x.endpoint !== endpoint); }); }
export async function notify(id, payload) {
  if (!pushReady()) return;
  const { subs } = await read(file(id), { subs: [] }); if (!subs.length) return;
  const wp = (await import('web-push')).default;
  wp.setVapidDetails('mailto:info@dandelionwildschooling.org', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
  const dead = [];
  await Promise.all(subs.map((s) => wp.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(typeof payload === 'function' ? payload(s.lang || 'en') : payload), { TTL: 86400, urgency: 'high', timeout: 6000 }).catch((e) => { if ([404, 410].includes(e.statusCode)) dead.push(s.endpoint); else console.error('[push]', e.statusCode || e.message); })));
  for (const e of dead) await dropSub(id, e).catch(() => {});
}

// Same message to several people (each gets it in the language their device is set to).
export const tell = (ids, payload) => Promise.all([...new Set(ids)].map((id) => notify(id, payload).catch((e) => console.error('[push]', e.message))));
export const DUTY = { snack: ['Snack prep', 'Preparar merienda'], snackServe: ['Snack serving', 'Servir la merienda'], snackClean: ['Snack cleanup', 'Limpiar después de la merienda'], prep: ['Lunch prep', 'Preparar almuerzo'], lunchServe: ['Lunch serving', 'Servir el almuerzo'], lunch: ['With the kids at lunch', 'Con los niños en el almuerzo'], lunchClean: ['Lunch cleanup', 'Limpiar después del almuerzo'] };
export const dayName = (d, lang) => { const s = new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'es' ? 'es-CR' : 'en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }); return s[0].toUpperCase() + s.slice(1); };
export const hm = (v) => { if (!v) return ''; const [h, m] = v.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
