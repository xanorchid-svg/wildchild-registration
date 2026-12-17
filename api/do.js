// One endpoint for the whole site: POST { op, ... }. Every op except session / login / join needs a signed-in teacher.
import crypto from 'node:crypto';
import { read, update } from '../lib/store.js';
import { roster } from '../lib/roster.js';
import { harmony } from '../lib/harmony.js';
import { STAFF, MENU, WEEKS } from '../lib/seed.js';

class Bad extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const COOKIE = 'wct', DAYS90 = 90 * 864e5;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const uid = (p) => p + crypto.randomBytes(6).toString('hex');
const S = (v, n = 200) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const T = (v, n = 1500) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const isDate = (v) => typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));
const date = (v) => { if (!isDate(v)) throw new Bad('date'); return v; };
const dow = (d) => (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7;
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const monday = (d) => add(d, -dow(d));
const school = (v, max = 4) => { date(v); if (dow(v) > max) throw new Bad('date'); return v; };
const time = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v || '') ? v : '');

const secret = () => { const s = process.env.SESSION_SECRET; if (!s || s.length < 32) throw new Error('SESSION_SECRET missing'); return s; };
const sign = (s) => crypto.createHmac('sha256', secret()).update(s).digest('base64url');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const hashPin = (pin) => { const salt = crypto.randomBytes(16).toString('hex'); return salt + ':' + crypto.scryptSync(pin, salt, 32).toString('hex'); };
const checkPin = (pin, h) => { const [salt, k] = String(h).split(':'); return same(crypto.scryptSync(pin, salt, 32).toString('hex'), k); };
const setCookie = (res, v, age) => res.setHeader('Set-Cookie', `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${process.env.DATA_DIR ? '' : '; Secure'}`);
const startSession = (res, p) => { const b = `${p.id}.${p.ver}.${Date.now() + DAYS90}`; setCookie(res, `${b}.${sign(b)}`, DAYS90 / 1000); };

// The very first invite (Alexandra's) comes from SETUP_CODE. Everyone else is invited from the Team page.
function staffSeed() {
  const d = structuredClone(STAFF);
  if (process.env.SETUP_CODE) d.people.find((p) => p.id === 'alexandra').invite = { h: sha(process.env.SETUP_CODE), exp: Date.parse('2027-02-01') };
  return d;
}
const getStaff = () => read('staff.json', staffSeed());
const editStaff = (fn) => update('staff.json', staffSeed(), fn);
// Everything that isn't tied to one week: added children, absences, menu and the notes board.
const SHARED = { added: [], absences: [], menu: MENU, posts: [] };
const editShared = (fn) => update('shared.json', SHARED, fn);
const inbox = (id) => `inbox/${id}.json`;
const pair = (a, b) => `messages/${[a, b].sort().join('__')}.json`;
const person = (doc, id) => { const p = doc.people.find((x) => x.id === id); if (!p) throw new Bad('person'); return p; };
const pub = (p, admin) => ({ id: p.id, name: p.name, role: p.role, roleEs: p.roleEs || '', admin: p.admin, phone: p.phone, joined: !!p.pin, ...(admin ? { invited: !!(p.invite && p.invite.exp > Date.now()) } : {}) });

async function who(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)wct=([^;]+)/);
  if (!m) return null;
  const i = m[1].lastIndexOf('.'), b = m[1].slice(0, i);
  if (i < 0 || !same(sign(b), m[1].slice(i + 1))) return null;
  const [id, ver, exp] = b.split('.');
  if (Number(exp) < Date.now()) return null;
  const p = (await getStaff()).people.find((x) => x.id === id);
  return p && p.pin && String(p.ver) === ver ? p : null;
}

const weekName = (m) => `weeks/${m}.json`;
const weekSeed = (m) => ({ days: {}, duties: {}, marks: {}, ...structuredClone(WEEKS[m] || {}) });
const stamp = (me) => ({ by: me.id, at: Date.now() });
const needAdmin = (me) => { if (!me.admin) throw new Bad('admin', 403); };
const mustStaff = async (id) => { person(await getStaff(), id); return id; };

const open = {
  async session(b, req) { const p = await who(req); return { me: p ? pub(p) : null }; },
  async joinInfo(b) {
    const h = sha(S(b.code, 80)), p = (await getStaff()).people.find((x) => x.invite && same(x.invite.h, h) && x.invite.exp > Date.now());
    if (!p) throw new Bad('invite', 404);
    return { name: p.name };
  },
  async join(b, req, res) {
    if (!/^\d{6}$/.test(b.pin || '') || /^(\d)\1+$/.test(b.pin) || '01234567890 9876543210'.includes(b.pin)) throw new Bad('pin');
    const h = sha(S(b.code, 80)), pin = hashPin(b.pin);
    const { out } = await editStaff((d) => {
      const p = d.people.find((x) => x.invite && same(x.invite.h, h) && x.invite.exp > Date.now());
      if (!p) throw new Bad('invite', 404);
      p.pin = pin; p.invite = null; p.ver++; p.fails = 0; p.lock = 0;
      return p;
    });
    startSession(res, out);
    return { me: pub(out) };
  },
  async login(b, req, res) {
    const name = norm(S(b.name, 60)), pin = String(b.pin || '').slice(0, 12);
    const { out } = await editStaff((d) => {
      const p = d.people.find((x) => norm(x.name) === name && x.pin);
      if (!p) return 'wrong';
      if (p.lock > Date.now()) return 'locked';
      if (checkPin(pin, p.pin)) { p.fails = 0; p.lock = 0; return p; }
      p.fails = (p.fails || 0) + 1;
      if (p.fails >= 5) { p.fails = 0; p.lock = Date.now() + 15 * 6e4; return 'locked'; }
      return 'wrong';
    });
    if (typeof out === 'string') throw new Bad(out, out === 'locked' ? 429 : 401);
    startSession(res, out);
    return { me: pub(out) };
  },
  async logout(b, req, res) { setCookie(res, '', 0); return {}; },
};

const ops = {
  async load(me, b) {
    const m = monday(date(b.date)), dates = [0, 1, 2, 3, 4].map((i) => add(m, i));
    const [staff, kids, shared, week, box, sat] = await Promise.all([getStaff(), roster(), read('shared.json', SHARED), read(weekName(m), weekSeed(m)), read(inbox(me.id), { threads: {} }), harmony()]);
    const menu = shared.menu, pays = me.admin || me.id === 'jennifer';
    return {
      me: pub(me), monday: m, staff: staff.people.map((p) => pub(p, me.admin)), roster: kids, added: shared.added, week,
      menu: dates.map((d, i) => ({ ...menu.usual[i], ...((menu.weeks[m] || {})[i] || {}), special: !!(menu.weeks[m] || {})[i] })),
      absences: shared.absences.filter((a) => a.to >= add(m, -7)), posts: shared.posts, threads: box.threads,
      harmony: { updated: sat.updated, live: sat.live, list: sat.list.filter((x) => x.date >= m).map(({ paid, ...x }) => (pays ? { ...x, paid } : x)) },
    };
  },

  async mark(me, b) {
    const d0 = school(b.date, 5), m = monday(d0), id = S(b.kid, 80), name = S(b.name, 120);
    if (!id || ['__proto__', 'constructor', 'prototype'].includes(id)) throw new Bad('kid');
    if (![null, 'here', 'absent'].includes(b.status)) throw new Bad('status');
    await update(weekName(m), weekSeed(m), (w) => { const d = ((w.marks ||= {})[d0] ||= {}); if (b.status) d[id] = { s: b.status, name, ...stamp(me) }; else delete d[id]; });
    return {};
  },

  // New child, or a child already on the list coming on extra days (ref).
  async addKid(me, b) {
    const from = school(b.from, 5), to = school(b.to || b.from, 5), wd = [...new Set(Array.isArray(b.wd) ? b.wd : [])].filter((x) => [0, 1, 2, 3, 4, 5].includes(x)).sort();
    const name = S(b.name, 120), ref = S(b.ref, 80);
    if (!name) throw new Bad('name'); if (to < from) throw new Bad('dates'); if (!wd.length) throw new Bad('days');
    const group = ['1–5', '6–9', '10–13'].includes(b.group) ? b.group : ''; if (!group && !ref && !wd.every((x) => x === 5)) throw new Bad('group');
    const k = { id: uid('add-'), ref, name, group, from, to, wd, allergies: S(b.allergies, 300), medical: S(b.medical, 300), parent: S(b.parent, 120), phone: S(b.phone, 30), lunch: b.lunch === true ? true : b.lunch === false ? false : null, note: S(b.note, 300), ok: false, ...stamp(me) };
    await editShared((d) => { d.added.push(k); });
    return { kid: k };
  },
  async removeKid(me, b) { await editShared((d) => { const k = d.added.find((x) => x.id === b.id); if (!k) return; if (!me.admin && k.by !== me.id) throw new Bad('admin', 403); d.added = d.added.filter((x) => x !== k); }); return {}; },
  async okKid(me, b) { needAdmin(me); await editShared((d) => { const k = d.added.find((x) => x.id === b.id); if (k) k.ok = true; }); return {}; },

  async saveItem(me, b) {
    const d0 = school(b.date), m = monday(d0), i = b.item || {}, staff = await getStaff();
    const item = { from: time(i.from), to: time(i.to), title: S(i.title, 120), es: S(i.es, 120), note: S(i.note, 300), noteEs: S(i.noteEs, 300), staff: [...new Set(Array.isArray(i.staff) ? i.staff : [])].filter((x) => staff.people.some((p) => p.id === x)) };
    if (!item.title && !item.es) throw new Bad('title'); if (!item.from) throw new Bad('time'); if (item.to && item.to <= item.from) throw new Bad('times');
    item.title ||= item.es;
    await update(weekName(m), weekSeed(m), (w) => {
      const day = (w.days[d0] ||= { theme: '', items: [] }), old = day.items.find((x) => x.id === i.id);
      if (i.id && !old) throw new Bad('gone', 409);
      if (old) { Object.assign(old, item); for (const k of Object.keys(old.cover || {})) if (!item.staff.includes(k)) delete old.cover[k]; }
      else day.items.push({ id: uid('i'), ...item, cover: {} });
      w.edited = stamp(me);
    });
    return {};
  },
  async removeItem(me, b) { const d0 = school(b.date), m = monday(d0); await update(weekName(m), weekSeed(m), (w) => { const d = w.days[d0]; if (d) d.items = d.items.filter((x) => x.id !== b.id); w.edited = stamp(me); }); return {}; },
  async theme(me, b) { const d0 = school(b.date), m = monday(d0); await update(weekName(m), weekSeed(m), (w) => { (w.days[d0] ||= { theme: '', items: [] }).theme = S(b.theme, 120); w.edited = stamp(me); }); return {}; },
  async copyWeek(me, b) {
    const to = monday(date(b.to)); let src = null;
    for (let i = 1; i <= 12 && !src; i++) { const m = add(to, -7 * i), w = await read(weekName(m), weekSeed(m)); if (Object.values(w.days).some((d) => d.items.length)) src = { m, w }; }
    if (!src) throw new Bad('nothing');
    await update(weekName(to), weekSeed(to), (w) => {
      if (Object.values(w.days).some((d) => d.items.length)) throw new Bad('notempty', 409);
      for (let i = 0; i < 5; i++) { const d = src.w.days[add(src.m, i)]; if (d) w.days[add(to, i)] = { theme: d.theme, items: d.items.map((x) => ({ ...x, id: uid('i'), cover: {} })) }; }
      w.edited = stamp(me);
    });
    return {};
  },
  async cover(me, b) {
    const d0 = school(b.date), m = monday(d0), id = b.staff ? await mustStaff(b.staff) : null, f = S(b.for, 60);
    await update(weekName(m), weekSeed(m), (w) => { const it = ((w.days[d0] || {}).items || []).find((x) => x.id === b.id); if (!it || !it.staff.includes(f)) throw new Bad('gone', 409); if (id && it.cover[f] && it.cover[f] !== id && !me.admin) throw new Bad('taken', 409); if (id) it.cover[f] = id; else delete it.cover[f]; });
    return {};
  },
  async duty(me, b) {
    const d0 = school(b.date), m = monday(d0), id = b.staff ? await mustStaff(b.staff) : null;
    if (!['snack', 'lunch'].includes(b.meal)) throw new Bad('meal');
    await update(weekName(m), weekSeed(m), (w) => {
      const d = (w.duties[d0] ||= {}), now = d[b.meal] || null;
      if ((b.was || null) !== now) throw new Bad('taken', 409);
      if (id) d[b.meal] = id; else delete d[b.meal];
    });
    return {};
  },
  async menu(me, b) {
    const d0 = school(b.date), m = monday(d0), i = dow(d0), v = Object.fromEntries(['snack', 'snackEs', 'lunch', 'lunchEs'].map((k) => [k, S(b[k], 200)]));
    await editShared(({ menu: d }) => { if (b.every) { d.usual[i] = v; if (d.weeks[m]) delete d.weeks[m][i]; } else (d.weeks[m] ||= {})[i] = v; });
    return {};
  },

  async out(me, b) {
    const from = date(b.from), to = date(b.to || b.from), staff = me.admin && b.staff ? await mustStaff(b.staff) : me.id;
    if (to < from) throw new Bad('dates'); if (Date.parse(to) - Date.parse(from) > 120 * 864e5) throw new Bad('dates');
    await editShared((d) => { d.absences.push({ id: uid('o'), staff, from, to, note: S(b.note, 300), ...stamp(me) }); });
    return {};
  },
  async outCancel(me, b) { await editShared((d) => { const a = d.absences.find((x) => x.id === b.id); if (!a) return; if (!me.admin && a.staff !== me.id) throw new Bad('admin', 403); d.absences = d.absences.filter((x) => x !== a); }); return {}; },

  async post(me, b) {
    const text = T(b.text); if (!text) throw new Bad('text');
    await editShared((d) => {
      const n = { id: uid('p'), text, ...stamp(me) };
      if (b.to) { const p = d.posts.find((x) => x.id === b.to); if (!p) throw new Bad('gone', 409); p.replies.push(n); }
      else { d.posts.push({ ...n, pin: false, replies: [] }); if (d.posts.length > 300) d.posts = d.posts.filter((x) => x.pin).concat(d.posts.filter((x) => !x.pin).slice(-250)); }
    });
    return {};
  },
  async postRemove(me, b) { await editShared((d) => { const mine = (x) => { if (x.by !== me.id && !me.admin) throw new Bad('admin', 403); return true; }; d.posts = d.posts.filter((p) => !(p.id === b.id && mine(p))); d.posts.forEach((p) => { p.replies = p.replies.filter((r) => !(r.id === b.id && mine(r))); }); }); return {}; },
  async postPin(me, b) { needAdmin(me); await editShared((d) => { const p = d.posts.find((x) => x.id === b.id); if (p) p.pin = !!b.pin; }); return {}; },

  // Private messages: one document per pair, plus a small inbox per person with the unread count.
  async dmOpen(me, b) {
    const o = await mustStaff(b.with), [t, box] = await Promise.all([read(pair(me.id, o), { list: [] }), read(inbox(me.id), { threads: {} })]);
    if (box.threads[o]?.unread) await update(inbox(me.id), { threads: {} }, (d) => { if (d.threads[o]) d.threads[o].unread = 0; });
    return { list: t.list.slice(-200) };
  },
  async dmSend(me, b) {
    const o = await mustStaff(b.to), text = T(b.text); if (!text) throw new Bad('text'); if (o === me.id) throw new Bad('person');
    const m = { id: uid('m'), text, ...stamp(me) }, last = { last: text.slice(0, 90), at: m.at, by: me.id };
    const { doc } = await update(pair(me.id, o), { list: [] }, (d) => { d.list.push(m); if (d.list.length > 1000) d.list = d.list.slice(-800); });
    await Promise.all([
      update(inbox(me.id), { threads: {} }, (d) => { d.threads[o] = { ...last, unread: 0 }; }),
      update(inbox(o), { threads: {} }, (d) => { d.threads[me.id] = { ...last, unread: ((d.threads[me.id] || {}).unread || 0) + 1 }; }),
    ]);
    return { list: doc.list.slice(-200) };
  },

  async phone(me, b) { const v = S(b.phone, 24).replace(/[^\d+]/g, ''); if (v && !/^\+\d{8,15}$/.test(v)) throw new Bad('phone'); await editStaff((d) => { person(d, me.id).phone = v; }); return {}; },
  async staffSave(me, b) {
    needAdmin(me); const name = S(b.name, 60); if (!name) throw new Bad('name');
    const { out } = await editStaff((d) => {
      if (d.people.some((p) => norm(p.name) === norm(name) && p.id !== b.id)) throw new Bad('samename');
      if (b.id === me.id && !b.admin) throw new Bad('self');
      const p = b.id ? person(d, b.id) : { id: uid('t'), phone: '', pin: null, ver: 1, invite: null };
      const role = S(b.role, 120); if (p.role !== role) p.roleEs = '';
      p.name = name; p.role = role; p.admin = !!b.admin;
      if (!b.id) d.people.push(p);
      return p.id;
    });
    return { id: out };
  },
  // A personal link that works once, for 7 days. Also how someone who forgot their PIN gets back in.
  async invite(me, b) { needAdmin(me); const code = crypto.randomBytes(18).toString('base64url'); await editStaff((d) => { person(d, b.id).invite = { h: sha(code), exp: Date.now() + 7 * 864e5 }; }); return { code }; },
  async staffRemove(me, b) { needAdmin(me); if (b.id === me.id) throw new Bad('self'); await editStaff((d) => { person(d, b.id); d.people = d.people.filter((p) => p.id !== b.id); }); return {}; },
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method !== 'POST') throw new Bad('method', 405);
    if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Bad('type', 415);
    const o = req.headers.origin; if (o && new URL(o).host !== (req.headers['x-forwarded-host'] || req.headers.host)) throw new Bad('origin', 403);
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (Object.hasOwn(open, b.op)) return res.status(200).json(await open[b.op](b, req, res));
    const me = await who(req); if (!me) throw new Bad('signin', 401);
    if (!Object.hasOwn(ops, b.op)) throw new Bad('op', 404);
    return res.status(200).json(await ops[b.op](me, b));
  } catch (e) {
    if (e instanceof Bad) return res.status(e.status).json({ error: e.message });
    console.error('[do]', e);
    return res.status(500).json({ error: e.message === 'busy' ? 'busy' : 'server' });
  }
}
