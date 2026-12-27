// Shared draft schedule for Lili and Xan (/plan.html). Opened with a private link: only the key's SHA-256 is kept here.
import crypto from 'node:crypto';
import { read, update } from '../lib/store.js';
import { notify } from '../lib/push.js';
import { PLAN } from '../lib/plan-seed.js';
const KEY = '4d9eb11c4523e3b7aee84fd18b5c9c3eda16d7db876e53f9f2260f6c19895e5d';
const FILE = 'plan/jan-2027.json', DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], SLOTS = ['1st session', '2nd session', 'afternoon'];
const T = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n), uid = () => crypto.randomBytes(6).toString('hex');
const okKey = (k) => { const h = crypto.createHash('sha256').update(String(k || '')).digest(); return crypto.timingSafeEqual(h, Buffer.from(KEY, 'hex')); };
const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : null);
const label = (i) => `${i.title}${i.teacher ? ` (${i.teacher})` : ''}, ${DAYS[i.day]} ${i.time || SLOTS[i.slot]}`;
class Bad extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
const clean = (x) => { const day = int(x?.day, 4), slot = int(x?.slot, 2), title = T(x?.title, 90); if (day === null || slot === null || !title) throw new Bad('fields'); return { day, slot, title, teacher: T(x.teacher, 40), time: T(x.time, 30), sure: !!x.sure, note: T(x.note, 600) }; };
const diff = (a, b) => [['title', 'class'], ['teacher', 'teacher'], ['time', 'time']].filter(([k]) => a[k] !== b[k]).map(([k, n]) => `${n}: ${a[k] || 'none'} → ${b[k] || 'none'}`)
  .concat(a.day !== b.day || a.slot !== b.slot ? [`moved to ${DAYS[b.day]}, ${SLOTS[b.slot]}`] : [], a.sure !== b.sure ? [b.sure ? 'marked confirmed' : 'marked to confirm'] : [], a.note !== b.note ? [b.note ? `note: ${b.note}` : 'note removed'] : []).join('; ');
const ACT = {
  save(d, b, log) {
    const n = clean(b.item), i = d.items.findIndex((x) => x.id === b.item.id);
    if (b.item.id && i < 0) throw new Bad('gone', 409);
    if (i < 0) { if (d.items.length > 120) throw new Bad('full'); const it = { id: uid(), ...n }; d.items.push(it); return log(`Added ${label(it)}${n.note ? `; note: ${n.note}` : ''}`, { id: it.id, was: null }); }
    const was = d.items[i], t = diff(was, n); if (!t) return; d.items[i] = { id: was.id, ...n }; log(`${label(was)}: ${t}`, { id: was.id, was });
  },
  remove(d, b, log) { const i = d.items.findIndex((x) => x.id === b.id); if (i < 0) return; const [was] = d.items.splice(i, 1); log(`Removed ${label(was)}`, { id: was.id, was }); },
  answer(d, b, log) { const q = d.questions.find((x) => x.id === b.id); if (!q) throw new Bad('gone', 409); const a = T(b.text, 600); if (a === q.a) return; q.a = a; log(`Answered “${q.q}” ${a || '(cleared)'}`); },
  note(d, b, log) { const text = T(b.text, 1500); if (!text) throw new Bad('fields'); log(`Note: ${text}`); },
  undo(d, b, log) {
    const e = d.log.find((x) => x.id === b.id); if (!e || !e.undo || e.undone) return; e.undone = true;
    d.items = d.items.filter((x) => x.id !== e.undo.id); if (e.undo.was) d.items.push(e.undo.was); log(`Undid: ${e.text}`);
  },
  send(d, b, log, by) { d.sent = { by, at: Date.now() }; log('Sent the changes'); },
};
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method !== 'POST') throw new Bad('method', 405);
    if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Bad('type', 415);
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (!okKey(b.key)) throw new Bad('link', 401);
    if (b.op === 'load') return res.status(200).json(await read(FILE, PLAN));
    if (!Object.hasOwn(ACT, b.op)) throw new Bad('op', 404);
    const by = b.by === 'Xan' ? 'Xan' : 'Lili';
    const { doc } = await update(FILE, PLAN, (d) => { ACT[b.op](d, b, (text, undo) => { d.log.unshift({ id: uid(), by, at: Date.now(), text, ...(undo ? { undo } : {}) }); d.log.length = Math.min(d.log.length, 400); }, by); });
    if (b.op === 'send' && by === 'Lili') await notify('alexandra', { title: 'Lili sent schedule changes', body: 'Open the January draft to see them.', url: '/' }).catch(() => {});
    return res.status(200).json(doc);
  } catch (e) {
    if (e instanceof Bad) return res.status(e.status).json({ error: e.message });
    console.error('[plan]', e.message); return res.status(500).json({ error: 'server' });
  }
}
