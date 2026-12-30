// One endpoint for the whole site: POST { op, ... }. Every op except session / login / join needs a signed-in teacher.
import crypto from 'node:crypto';
import { read, update } from '../lib/store.js';
import { roster, lunchFix } from '../lib/roster.js';
import { harmony } from '../lib/harmony.js';
import { pushReady, cleanSub, addSub, dropSub, notify, tell, DUTY, dayName, hm } from '../lib/push.js';
import { STAFF, MENU, WEEKS, NEW_PEOPLE, NEW_PEOPLE_2, NEW_PEOPLE_3, NEW_PEOPLE_4, NEW_PEOPLE_5, NEW_PEOPLE_6, GONE, HIDDEN, STANDING, COLORS, colorOf, photoOf, ROLES, DUTY_RULES, isOldRule, CLOSED, CLOSED_NOTE, ONCE_DUTIES, ONCE_CLASSES } from '../lib/seed.js';

class Bad extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const COOKIE = 'wct', KEEP = 390 * 864e5;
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
const setCookie = (res, v, age) => res.setHeader('Set-Cookie', `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.DATA_DIR ? '' : '; Secure'}`);
const startSession = (res, p, d) => { const b = `${p.id}.${p.ver}.${d.pwv || 0}.${Date.now() + KEEP}`; setCookie(res, `${b}.${sign(b)}`, KEEP / 1000); };

// One password for the whole team. It starts as TEAM_PASSWORD_HASH (salt:scrypt) and can be changed on the Team page,
// which signs everyone out. The password itself is never stored.
const passwordOk = (d, v) => { const h = d.pw || process.env.TEAM_PASSWORD_HASH; return !!h && typeof v === 'string' && v.length <= 100 && checkPin(v, h); };
const ipKey = (req) => sha(secret() + String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'local').split(',')[0].trim()).slice(0, 24);
// 15 wrong tries from one connection lock it for 15 minutes (the school's teachers may share one connection).
async function checkPassword(b, req) {
  const k = ipKey(req), T15 = 15 * 6e4, t = (await read('tries.json', {}))[k];
  if (t && t.n >= 15 && Date.now() - t.at < T15) throw new Bad('locked', 429);
  const d = await getStaff();
  if (passwordOk(d, b.password)) return d;
  await update('tries.json', {}, (x) => { for (const i of Object.keys(x)) if (Date.now() - x[i].at > T15) delete x[i]; x[k] = { n: ((x[k] || {}).n || 0) + 1, at: Date.now() }; });
  throw new Bad('wrong', 401);
}

const staffSeed = () => structuredClone(STAFF);
function withNew(d) {
  if (!d.merged) { for (const id of NEW_PEOPLE) { const p = STAFF.people.find((x) => x.id === id); if (!d.people.some((x) => x.id === id || norm(x.name) === norm(p.name))) d.people.push(structuredClone(p)); } d.merged = 1; }
  if (d.merged < 2) { for (const id of NEW_PEOPLE) { const p = d.people.find((x) => x.id === id), n = STAFF.people.find((x) => x.id === id); if (p && /^Kitchen:/.test(p.role)) { p.role = n.role; p.roleEs = n.roleEs; } } d.merged = 2; }
  if (d.merged < 3) { for (const id of NEW_PEOPLE_2) { const p = STAFF.people.find((x) => x.id === id); if (!d.people.some((x) => x.id === id || norm(x.name) === norm(p.name))) d.people.push(structuredClone(p)); } d.merged = 3; }
  if (d.merged < 4) { d.people = d.people.filter((p) => !GONE.includes(p.id)); d.merged = 4; }
  if (d.merged < 5) { for (const id of NEW_PEOPLE_3) { const p = STAFF.people.find((x) => x.id === id); if (!d.people.some((x) => x.id === id)) d.people.push(structuredClone(p)); } d.merged = 5; }
  if (d.merged < 6) { for (const id of NEW_PEOPLE_4) { const p = STAFF.people.find((x) => x.id === id); if (!d.people.some((x) => x.id === id || norm(x.name) === norm(p.name))) d.people.push(structuredClone(p)); } d.merged = 6; }
  if (d.merged < 7) { for (const id of NEW_PEOPLE_5) { const p = STAFF.people.find((x) => x.id === id); if (!d.people.some((x) => x.id === id || norm(x.name) === norm(p.name))) d.people.push(structuredClone(p)); } d.merged = 7; }
  if (d.merged < 8) { for (const id of NEW_PEOPLE_6) { const p = STAFF.people.find((x) => x.id === id); if (!d.people.some((x) => x.id === id || norm(x.name) === norm(p.name))) d.people.push(structuredClone(p)); } d.merged = 8; }
  return d;
}
const getStaff = async () => withNew(await read('staff.json', staffSeed()));
const editStaff = (fn) => update('staff.json', staffSeed(), (d) => fn(withNew(d)));
// Everything that isn't tied to one week: added children, absences, menu and the notes board.
const SHARED = { added: [], absences: [], menu: MENU, posts: [], events: [], rules: DUTY_RULES, rulesV: 2 };
function firstAbsences() { try { const j = JSON.parse(process.env.FIRST_ABSENCES || 'null'); return j && j.key && Array.isArray(j.list) ? j : null; } catch { return null; } }
function withRules(s) {
  s.events ||= [];
  if (s.rulesV !== 2) { const own = (s.rules || []).filter((r) => !isOldRule(r)); s.rules = [...DUTY_RULES, ...own]; s.rulesV = 2; }
  // Days off given to us before teachers joined. Kept in an env var (the code is public) and added once.
  const first = firstAbsences();
  if (first && !(s.done || []).includes(first.key)) { s.absences.push(...first.list); s.done = [...(s.done || []), first.key]; }
  // Xan, Dec 26: it's Benjamin who is away Jan 1-15, not Ben (movement).
  if (!(s.done || []).includes('ben-is-benjamin')) { for (const a of s.absences) if (a.staff === 'ben' && a.from === '2027-01-01' && a.to === '2027-01-15') a.staff = 'benjamin'; s.done = [...(s.done || []), 'ben-is-benjamin']; }
  return s;
}
const getShared = async () => withRules(await read('shared.json', SHARED));
const editShared = (fn) => update('shared.json', SHARED, (s) => fn(withRules(s)));
// Lunch set by hand on this site wins; then the corrections in LUNCH_FIXES (by name); then the registration form.
const withLunch = (l, shared) => l.map((k) => { const h = (shared.lunch || {})[k.id], f = lunchFix(k.name); return h !== undefined ? { ...k, lunch: h } : f !== undefined ? { ...k, lunch: f } : k; });
const ids = (v) => [...new Set([].concat(v || []).filter((x) => typeof x === 'string'))];
const inbox = (id) => `inbox/${id}.json`;
const pair = (a, b) => `messages/${[a, b].sort().join('__')}.json`;
const person = (doc, id) => { const p = doc.people.find((x) => x.id === id); if (!p) throw new Bad('person'); return p; };
const guestOf = (name) => ({ id: 'guest', name: `${name} (guest)`, role: 'Guest', roleEs: 'Invitado', guest: true, admin: false });
const GUEST_OK = ['load', 'mark'];
const GUEST_KEEP = 12 * 3600e3;
const pub = (p) => ({ id: p.id, name: p.name, role: p.role, roleEs: p.roleEs || '', admin: p.admin, phone: p.phone, color: colorOf(p), photo: photoOf(p), joined: !!p.seen, ...(p.guest ? { guest: true } : {}), ...(HIDDEN.includes(p.id) ? { hidden: true } : {}) });

async function who(req, res) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)wct=([^;]+)/);
  if (!m) return null;
  const i = m[1].lastIndexOf('.'), b = m[1].slice(0, i);
  if (i < 0 || !same(sign(b), m[1].slice(i + 1))) return null;
  const [id, ver, pwv, exp] = b.split('.');
  if (!(Number(exp) > Date.now())) return null;
  const d = await getStaff();
  // Guests (Xan, Dec 20): no account, just the name they typed. They can look and take attendance, nothing else.
  if (id.startsWith('g~')) { if (String(d.pwv || 0) !== pwv) return null; const name = Buffer.from(id.slice(2), 'base64url').toString('utf8'); return guestOf(name); }
  const p = d.people.find((x) => x.id === id);
  if (!p || String(p.ver) !== ver || String(d.pwv || 0) !== pwv) return null;
  // Every visit renews the sign-in, so a device that's used stays signed in.
  if (res && Number(exp) - Date.now() < KEEP - 864e5) startSession(res, p, d);
  return p;
}

const weekName = (m) => `weeks/${m}.json`;
const weekSeed = (m) => ({ days: {}, duties: {}, marks: {}, ...structuredClone(WEEKS[m] || {}) });
// Who has each kitchen duty on a date: this week's choice (null = nobody), else the standing rule. People who left don't count.
// Someone who said they'll be out on a date is taken off that day's duties (Xan, Dec 20).
const outOn = (shared, id, d) => (shared.absences || []).some((a) => a.staff === id && a.from <= d && a.to >= d);
function dutiesOn(w, shared, staff, d, away) {
  const set = (w.duties || {})[d] || {}, out = {};
  if (CLOSED.includes(d)) return out;
  for (const r of ROLES) {
    const who = r in set ? set[r] : shared.rules.filter((x) => x.role === r && x.dow === dow(d) && x.from <= d).sort((a, b) => a.from.localeCompare(b.from)).at(-1)?.staff;
    const all = ids(who).filter((id) => staff.people.some((p) => p.id === id)), l = all.filter((id) => !outOn(shared, id, d));
    if (l.length) out[r] = l;
    // Everyone on this duty is out: note who, so the site can say it needs cover.
    else if (all.length && away) (away[d] ||= {})[r] = all;
  }
  return out;
}
// Duty changes given to Claude in chat (FIRST_ABSENCES "duties": [{ date, role, staff, add }]), applied once per key.
async function onceDuties(m) {
  const mine = ONCE_DUTIES.filter((x) => monday(x.date) === m);
  if (!mine.length) return; const cur = await read(weekName(m), weekSeed(m)); if (mine.every((x) => (cur.done || []).includes(x.key))) return;
  await update(weekName(m), weekSeed(m), (w) => {
    for (const x of mine) { if ((w.done || []).includes(x.key)) continue; Object.assign(((w.duties ||= {})[x.date] ||= {}), structuredClone(x.set)); w.done = [...(w.done || []), x.key]; }
  });
}
// One-time class changes (ONCE_CLASSES in lib/seed.js), applied once per key, after the standing classes.
async function onceClasses(m) {
  const mine = ONCE_CLASSES.filter((x) => monday(x.date) === m), keys = [...new Set(mine.map((x) => x.key))];
  if (!mine.length) return; const cur = await read(weekName(m), weekSeed(m)); if (keys.every((k) => (cur.done || []).includes(k))) return;
  await update(weekName(m), weekSeed(m), (w) => {
    for (const k of keys) {
      if ((w.done || []).includes(k)) continue;
      for (const x of mine.filter((y) => y.key === k)) {
        const day = (w.days[x.date] ||= { theme: '', items: [] });
        if (x.drop) day.items = day.items.filter((i) => i.std !== x.drop);
        if (x.set) for (const i of day.items) if (i.std === x.std) Object.assign(i, structuredClone(x.set));
        if (x.add) day.items.push({ id: uid('i'), ...structuredClone(x.add), std: k, cover: {} });
      }
      w.done = [...(w.done || []), k];
    }
  });
}
async function chatDuties(m) {
  const j = firstAbsences(), mine = j && Array.isArray(j.duties) ? j.duties.filter((x) => isDate(x.date) && monday(x.date) === m && ROLES.includes(x.role)) : [];
  if (!mine.length || ((await read(weekName(m), weekSeed(m))).done || []).includes(j.key)) return;
  const [shared, staff] = await Promise.all([getShared(), getStaff()]);
  await update(weekName(m), weekSeed(m), (w) => {
    if ((w.done || []).includes(j.key)) return;
    for (const x of mine) { const now = dutiesOn(w, shared, staff, x.date)[x.role] || []; (w.duties[x.date] ||= {})[x.role] = ids(x.add ? [...now, ...x.staff] : x.staff); }
    w.done = [...(w.done || []), j.key];
  });
}
// Standing classes (STANDING in lib/seed.js): put into the week once per date, marked std so copying a week skips them.
// The January schedule is a real weekly schedule, so it counts as filled in and can be copied to later weeks.
const fixed = (x) => !!x.std && !x.std.endsWith('-jan');
async function standing(m) {
  const want = [];
  for (const r of STANDING) for (let i = 0; i < 5; i++) { const d = add(m, i); if (i === r.dow && d >= r.from && (!r.to || d <= r.to)) want.push({ r, d, k: `${r.key}@${d}` }); }
  if (!want.length) return;
  const have = (await read(weekName(m), weekSeed(m))).std || [];
  if (want.every((x) => have.includes(x.k))) return;
  await update(weekName(m), weekSeed(m), (w) => {
    w.std ||= [];
    for (const x of want) if (!w.std.includes(x.k)) { (w.days[x.d] ||= { theme: '', items: [] }).items.push({ id: uid('i'), ...structuredClone(x.r.item), std: x.r.key, cover: {} }); w.std.push(x.k); }
  });
}
const PW_OWNER = 'alexandra';
const stamp = (me) => ({ by: me.id, at: Date.now(), ...(me.guest ? { byName: me.name } : {}) });
const needAdmin = (me) => { if (!me.admin) throw new Bad('admin', 403); };
const mustStaff = async (id) => { person(await getStaff(), id); return id; };

const open = {
  async session(b, req, res) { const p = await who(req, res); return { me: p ? pub(p) : null }; },
  // Step 1: the password. Only then are the team's names shown.
  async enter(b, req) { const d = await checkPassword(b, req); return { people: d.people.filter((p) => !HIDDEN.includes(p.id)).map((p) => ({ id: p.id, name: p.name, color: colorOf(p) })) }; },
  // Step 2: who you are.
  async login(b, req, res) {
    const d = await checkPassword(b, req);
    if (b.guest !== undefined) {
      const name = S(b.guest, 40).replace(/\s+/g, ' ').trim(); if (name.length < 2) throw new Bad('guestname');
      const g = `g~${Buffer.from(name, 'utf8').toString('base64url')}.0.${d.pwv || 0}.${Date.now() + GUEST_KEEP}`;
      setCookie(res, `${g}.${sign(g)}`, GUEST_KEEP / 1000);
      return { me: { ...pub(guestOf(name)), joined: true } };
    }
    const p = person(d, b.id);
    // Noting the first sign-in is a nicety: never let it stop someone getting in.
    if (!p.seen) await editStaff((x) => { person(x, p.id).seen = true; }).catch((e) => console.error('[seen]', e.message));
    startSession(res, p, d);
    return { me: { ...pub(p), joined: true } };
  },
  async logout(b, req, res) { setCookie(res, '', 0); return {}; },
};

const ops = {
  async load(me, b) {
    const m = monday(date(b.date)), dates = [0, 1, 2, 3, 4].map((i) => add(m, i));
    await chatDuties(m).catch((e) => console.error('[duties]', e.message));
    await standing(m).catch((e) => console.error('[standing]', e.message));
    await onceDuties(m).catch((e) => console.error('[once]', e.message));
    await onceClasses(m).catch((e) => console.error('[onceClasses]', e.message));
    const [staff, kids, shared, week, box, sat] = await Promise.all([getStaff(), roster(), getShared(), read(weekName(m), weekSeed(m)), read(inbox(me.id), { threads: {} }), harmony()]);
    const menu = shared.menu, colors = COLORS, pays = me.admin || me.id === 'jennifer';
    // People in GONE are hidden everywhere (Xan, Dec 20: Karen asked to be removed): classes, duties, days off, notes, events and chats.
    const gone = (v) => GONE.includes(v), keep = (a) => (Array.isArray(a) ? a.filter((x) => !gone(x)) : a);
    week.days = Object.fromEntries(Object.entries(week.days || {}).map(([d, x]) => [d, { ...x, items: (x.items || []).map((i) => ({ ...i, staff: keep(i.staff), cover: Object.fromEntries(Object.entries(i.cover || {}).filter(([k, v]) => !gone(k) && !gone(v))) })) }]));
    for (const g of GONE) delete box.threads[g];
    shared.absences = shared.absences.filter((a) => !gone(a.staff)); shared.events = shared.events.filter((e) => !gone(e.by));
    shared.posts = shared.posts.filter((x) => !gone(x.by)).map((x) => ({ ...x, replies: (x.replies || []).filter((r) => !gone(r.by)) }));
    const away = {}, duties = Object.fromEntries(dates.map((d) => { const o = dutiesOn(week, shared, staff, d, away); return [d, Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, keep(v)]))]; }));
    return {
      me: pub(me), colors, vapid: pushReady() ? process.env.VAPID_PUBLIC : '', monday: m, staff: staff.people.map(pub), roster: { ...kids, kids: withLunch(kids.kids, shared) }, added: withLunch(shared.added, shared), week: { ...week, duties, away }, closed: dates.filter((d) => CLOSED.includes(d)), closedNote: Object.fromEntries(dates.filter((d) => CLOSED_NOTE[d]).map((d) => [d, CLOSED_NOTE[d]])),
      menu: dates.map((d, i) => ({ ...menu.usual[i], ...((menu.weeks[m] || {})[i] || {}), special: !!(menu.weeks[m] || {})[i] })),
      absences: shared.absences.filter((a) => a.to >= add(m, -7)), events: shared.events.filter((e) => e.date >= add(m, -7)), posts: shared.posts, threads: box.threads,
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
  async lunch(me, b) { const id = S(b.id, 80); if (!/^[\w-]{1,80}$/.test(id) || id === '__proto__' || id === 'constructor' || typeof b.lunch !== 'boolean') throw new Bad('kid'); await editShared((d) => { (d.lunch ||= {})[id] = b.lunch; }); return {}; },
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
    for (let i = 1; i <= 12 && !src; i++) { const m = add(to, -7 * i), w = await read(weekName(m), weekSeed(m)); if (Object.values(w.days).some((d) => d.items.some((x) => !fixed(x)))) src = { m, w }; }
    if (!src) throw new Bad('nothing');
    await update(weekName(to), weekSeed(to), (w) => {
      if (Object.values(w.days).some((d) => d.items.some((x) => !fixed(x)))) throw new Bad('notempty', 409);
      // Standing classes already in this week stay; the copied week's own standing classes are left out so nothing doubles.
      for (let i = 0; i < 5; i++) { const d = src.w.days[add(src.m, i)], keep = ((w.days[add(to, i)] || {}).items || []).filter(fixed); if (d) w.days[add(to, i)] = { theme: d.theme, items: [...keep, ...d.items.filter((x) => !fixed(x)).map(({ std, ...x }) => ({ ...x, staff: (x.staff || []).filter((p) => !GONE.includes(p) && !HIDDEN.includes(p)), id: uid('i'), cover: {} }))] }; }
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
    const d0 = school(b.date), m = monday(d0);
    if (!ROLES.includes(b.meal)) throw new Bad('meal');
    const [shared, staff] = await Promise.all([getShared(), getStaff()]);
    const next = ids(b.staff), key = (l) => [...l].sort().join(); next.forEach((x) => person(staff, x));
    let saved = next, before = [];
    await update(weekName(m), weekSeed(m), (w) => {
      const now = dutiesOn(w, shared, staff, d0)[b.meal] || []; before = now;
      // "I'll take it" only ever adds a name, so it can't undo someone else's change.
      if (b.add) saved = ids([...now, ...next]); else if (key(ids(b.was)) !== key(now)) throw new Bad('taken', 409);
      const d = (w.duties[d0] ||= {}); if (b.every) delete d[b.meal]; else d[b.meal] = saved;
    });
    // Tell the people who were just given this duty (not the person who made the change).
    const fresh = saved.filter((x) => !before.includes(x) && x !== me.id), [en, es] = DUTY[b.meal];
    await tell(fresh, (l) => ({ title: l === 'es' ? `Turno: ${es}` : `Duty: ${en}`, body: (b.every ? (l === 'es' ? `Cada semana desde el ${dayName(d0, l)}` : `Every week from ${dayName(d0, l)}`) : dayName(d0, l)) + (l === 'es' ? `. Asignado por ${me.name}.` : `. Assigned by ${me.name}.`), url: '/#menu', tag: `duty-${d0}-${b.meal}` }));
    if (b.every) await editShared((s) => { const r = s.rules, k = { from: d0, dow: dow(d0), role: b.meal }; s.rules = r.filter((x) => !(x.from === k.from && x.dow === k.dow && x.role === k.role)); s.rules.push({ ...k, staff: next }); });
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
    const st = await getStaff(), who = person(st, staff).name;
    await tell(st.people.map((p) => p.id).filter((x) => x !== staff && x !== me.id), (l) => ({ title: l === 'es' ? `${who} no estará` : `${who} will be out`, body: from === to ? dayName(from, l) : `${dayName(from, l)} – ${dayName(to, l)}`, url: '/#team', tag: 'out-' + staff + from }));
    return {};
  },
  // Calendar events (ceremonies, outings, visits). Everyone can add; the team is told unless "notify" is off.
  async event(me, b) {
    const d0 = date(b.date), title = S(b.title, 120); if (!title) throw new Bad('title');
    const e = { date: d0, from: time(b.from), to: time(b.to), title, note: S(b.note, 300) }; if (e.to && e.from && e.to <= e.from) throw new Bad('times');
    const { out } = await editShared((s) => { const old = b.id && s.events.find((x) => x.id === b.id); if (b.id && !old) throw new Bad('gone', 409); if (old) { Object.assign(old, e); return null; } const n = { id: uid('e'), ...e, ...stamp(me) }; s.events.push(n); s.events = s.events.slice(-400); return n; });
    if (out && b.notify !== false) { const st = await getStaff(); await tell(st.people.map((p) => p.id).filter((x) => x !== me.id), (l) => ({ title: (l === 'es' ? 'Nuevo evento: ' : 'New event: ') + title, body: dayName(d0, l) + (e.from ? `, ${hm(e.from)}` : ''), url: '/#today', tag: 'ev-' + out.id })); }
    return {};
  },
  async eventRemove(me, b) { await editShared((s) => { const e = s.events.find((x) => x.id === b.id); if (!e) return; if (e.by !== me.id && !me.admin) throw new Bad('admin', 403); s.events = s.events.filter((x) => x !== e); }); return {}; },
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
    const [, theirs] = await Promise.all([
      update(inbox(me.id), { threads: {} }, (d) => { d.threads[o] = { ...last, unread: 0 }; }),
      update(inbox(o), { threads: {} }, (d) => { d.threads[me.id] = { ...last, unread: ((d.threads[me.id] || {}).unread || 0) + 1 }; }),
    ]);
    const count = Object.values(theirs.doc.threads).reduce((n, x) => n + (x.unread || 0), 0);
    await notify(o, { title: me.name, body: text.length > 140 ? text.slice(0, 137) + '…' : text, url: `/#messages/${me.id}`, tag: 'dm-' + me.id, count }).catch((e) => console.error('[push]', e.message));
    return { list: doc.list.slice(-200) };
  },

  async pushOn(me, b) { const s = cleanSub(b.sub); if (!s) throw new Bad('push'); await addSub(me.id, s, b.lang); return {}; },
  async pushOff(me, b) { if (typeof b.endpoint === 'string') await dropSub(me.id, b.endpoint); return {}; },
  async phone(me, b) { const v = S(b.phone, 24).replace(/[^\d+]/g, ''); if (v && !/^\+\d{8,15}$/.test(v)) throw new Bad('phone'); await editStaff((d) => { person(d, me.id).phone = v; }); return {}; },
  async staffSave(me, b) {
    needAdmin(me); const name = S(b.name, 60); if (!name) throw new Bad('name');
    const { out } = await editStaff((d) => {
      if (d.people.some((p) => norm(p.name) === norm(name) && p.id !== b.id)) throw new Bad('samename');
      if (b.id === me.id && !b.admin) throw new Bad('self');
      const p = b.id ? person(d, b.id) : { id: uid('t'), phone: '', ver: 1 };
      const role = S(b.role, 120); if (p.role !== role) p.roleEs = '';
      p.name = name; p.role = role; p.admin = !!b.admin;
      if (typeof b.phone === 'string') { const ph = S(b.phone, 24).replace(/[^\d+]/g, ''); if (ph && !/^\+\d{8,15}$/.test(ph)) throw new Bad('phone'); p.phone = ph; }
      if (COLORS.includes(b.color)) p.color = b.color; else if (!b.id) { const used = d.people.map(colorOf); p.color = COLORS.find((c) => !used.includes(c)) || COLORS[d.people.length % COLORS.length]; }
      if (!b.id) d.people.push(p);
      return p.id;
    });
    return { id: out };
  },
  async password(me, b, res) {
    // Only Alexandra can change the team password (Xan, Dec 20).
    if (me.id !== PW_OWNER) throw new Bad('admin', 403); const n = typeof b.next === 'string' ? b.next.trim() : ''; if (n.length < 8 || n.length > 100) throw new Bad('short');
    if (!passwordOk(await getStaff(), b.now)) throw new Bad('wrongnow');
    const { doc, out } = await editStaff((d) => { d.pw = hashPin(n); d.pwv = (d.pwv || 0) + 1; return person(d, me.id); });
    startSession(res, out, doc);
    return {};
  },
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
    const me = await who(req, res); if (!me) throw new Bad('signin', 401);
    if (!Object.hasOwn(ops, b.op)) throw new Bad('op', 404);
    if (me.guest && !GUEST_OK.includes(b.op)) throw new Bad('guest', 403);
    return res.status(200).json(await ops[b.op](me, b, res));
  } catch (e) {
    if (e instanceof Bad) return res.status(e.status).json({ error: e.message });
    console.error('[do]', e);
    return res.status(500).json({ error: e.message === 'busy' ? 'busy' : 'server' });
  }
}
