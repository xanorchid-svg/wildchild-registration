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
export async function addSub(id, sub) { await update(file(id), { subs: [] }, (d) => { d.subs = [...d.subs.filter((x) => x.endpoint !== sub.endpoint), { ...sub, at: Date.now() }].slice(-6); }); }
export async function dropSub(id, endpoint) { await update(file(id), { subs: [] }, (d) => { d.subs = d.subs.filter((x) => x.endpoint !== endpoint); }); }
export async function notify(id, payload) {
  if (!pushReady()) return;
  const { subs } = await read(file(id), { subs: [] }); if (!subs.length) return;
  const wp = (await import('web-push')).default;
  wp.setVapidDetails('mailto:info@dandelionwildschooling.org', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
  const dead = [];
  await Promise.all(subs.map((s) => wp.sendNotification(s, JSON.stringify(payload), { TTL: 86400, urgency: 'high', timeout: 6000 }).catch((e) => { if ([404, 410].includes(e.statusCode)) dead.push(s.endpoint); else console.error('[push]', e.statusCode || e.message); })));
  for (const e of dead) await dropSub(id, e).catch(() => {});
}
