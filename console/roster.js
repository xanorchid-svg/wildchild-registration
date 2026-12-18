import crypto from 'node:crypto';
import { get } from '@vercel/blob';

// Read-only feed for the teachers' site (wildchild-teachers.vercel.app). Added Dec 17, 2026.
// Same children, dates and day rules as By week / Day by day (scripts/client-34.js and client-37.js).
// Sends only what teachers need: name, age, birthday, group, days, dates, allergies, medical notes, diet, lunch, siblings, parents' names and phones.
// Never sends invoices, balances or emails. Auth: x-roster-key header = ROSTER_KEY (shared only with the teachers' site).
const MS = 864e5;
const iso = (v) => { const m = String(v || '').match(/\d{4}-\d{2}-\d{2}/); return m ? m[0] : ''; };
const D = (s) => new Date(s + 'T12:00:00Z');
const add = (s, n) => new Date(D(s).getTime() + n * MS).toISOString().slice(0, 10);
const monday = (s) => add(s, -((D(s).getUTCDay() + 6) % 7));
const S = (v, n = 300) => (v == null || typeof v === 'object' ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, n));

async function readJson(path) {
  try {
    const r = await get(path, { access: 'private', useCache: false });
    if (r && r.statusCode === 200 && r.stream) return { data: JSON.parse(await new Response(r.stream).text()), at: r.blob && r.blob.uploadedAt };
  } catch (e) { console.error('[roster]', path, e.message); }
  return { data: null, at: null };
}
const kidsOf = (d) => (Array.isArray(d) ? d : d && Array.isArray(d.kids) ? d.kids : []);

function ageOn(b, at) { if (!iso(b) || !at) return null; const x = D(iso(b)), y = D(at); let n = y.getUTCFullYear() - x.getUTCFullYear(); const m = y.getUTCMonth() - x.getUTCMonth(); if (m < 0 || (m === 0 && y.getUTCDate() < x.getUTCDate())) n--; return n; }
function groupFor(form, bday, first) {
  const f = String(form || '');
  if (/10[-–]13/.test(f)) return '10–13';
  if (/6[-–]9/.test(f)) return '6–9';
  const y = ageOn(bday, first);
  if (y == null) return /1[-–]5/.test(f) ? '1–5' : '';
  return y < 6 ? '1–5' : y < 10 ? '6–9' : '10–13';
}
const DN = ['mon', 'tue', 'wed', 'thu', 'fri'];
function weekdays(text, days) {
  const t = String(text || ''), set = new Set(); let m;
  const range = /\b(mon|tue|wed|thu|fri)[a-z]*\.?\s*(?:to|through|-|–)\s*(mon|tue|wed|thu|fri)[a-z]*/gi, one = /\b(mon|tue|wed|thu|fri)[a-z]*\.?/gi;
  while ((m = range.exec(t))) for (let i = DN.indexOf(m[1].toLowerCase()); i <= DN.indexOf(m[2].toLowerCase()); i++) set.add(i);
  const rest = t.replace(range, ' ');
  while ((m = one.exec(rest))) set.add(DN.indexOf(m[1].toLowerCase()));
  if (set.size) return [...set].sort();
  if (/^\s*5\b/.test(String(days || '')) || /\b5 days|five/i.test(t)) return [0, 1, 2, 3, 4];
  return null;
}
// '' = we have no answer, 'none' = the family answered that there's nothing.
const NONE = /^(n\/?a|na|none|no|nope|nothing|ninguna?|nada|-|no (known )?(allergies|allergy)|none known|no tiene)[.!]?$/i;
// A real answer anywhere always beats a "none" somewhere else.
const answer = (...v) => { const l = [...new Set(v.map((y) => S(y)).filter(Boolean))], real = l.filter((x) => !NONE.test(x)); return real.length ? real.join('; ') : l.length ? 'none' : ''; };
const parentsOf = (k, a) => {
  const l = [...(Array.isArray(k.parents) ? k.parents : []), ...(a.parent ? [a.parent] : [])].map((p) => (typeof p === 'string' ? { name: p } : p || {})), out = [];
  for (const p of l) {
    const name = S(p.name || [p.firstName || p.first_name, p.lastName || p.last_name].filter(Boolean).join(' '), 120), phone = S(p.phone || p.phoneNumber || p.phone_number || p.mobile, 40), key = S(p.email).toLowerCase() || phone.replace(/\D/g, '').slice(-8);
    const same = out.find((o) => (name && o.name.toLowerCase() === name.toLowerCase()) || (phone && o.phone.replace(/\D/g, '').slice(-8) === phone.replace(/\D/g, '').slice(-8)));
    if (same) { same.phone ||= phone; if (key) same.keys.push(key); } else if (name || phone) out.push({ name, phone, keys: key ? [key] : [] });
  }
  return out;
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const want = process.env.ROSTER_KEY || '', got = String(req.headers['x-roster-key'] || '');
  if (!want || got.length !== want.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))) return res.status(401).json({ error: 'unauthorized' });
  const [bw, ad, en] = await Promise.all(['kids', 'addons', 'enrolled'].map((x) => readJson(`registrations/brightwheel-${x}.json`)));
  if (!bw.data && !en.data) return res.status(503).json({ error: 'no data' });
  const adBy = Object.fromEntries(kidsOf(ad.data).map((k) => [k.studentId, k])), enk = kidsOf(en.data), seen = new Set();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date());
  const kids = [...enk.filter((k) => k.override), ...kidsOf(bw.data), ...enk.filter((k) => !k.override)]
    .filter((k) => k && k.studentId && !seen.has(k.studentId) && seen.add(k.studentId))
    .map((k) => {
      const form = adBy[k.studentId] || {}, reg = kidsOf(bw.data).find((x) => x.studentId === k.studentId) || {};
      const a = k.override ? {} : form; // hand corrections beat the form's dates and days, but its health answers still count
      const inv = (k.invoices || []).filter((i) => i.posted);
      const firstRaw = inv.map((i) => iso(i.from)).filter(Boolean).sort()[0] || iso(a.firstDay) || iso(k.start);
      if (!firstRaw) return null;
      const first = D(firstRaw).getUTCDay() % 6 === 0 ? monday(add(firstRaw, 2)) : firstRaw;
      const last = [...inv.map((i) => iso(i.to)), iso(k.endDate), iso(a.lastDay)].filter((d) => d && d > firstRaw).sort().pop() || '';
      const days = [k.days, a.daysPerWeek].filter(Boolean).join(' '), bday = k.birthday || form.birthday;
      const lunch = form.addons && typeof form.addons.lunch === 'boolean' ? form.addons.lunch : typeof k.lunch === 'boolean' ? k.lunch : null;
      const parents = parentsOf({ parents: [...(Array.isArray(k.parents) ? k.parents : []), ...(Array.isArray(reg.parents) ? reg.parents : [])] }, form);
      return {
        id: String(k.studentId), name: S(k.name || form.name, 120), group: groupFor(k.form || a.form, bday, firstRaw), age: ageOn(bday, today), birthday: iso(bday), first, last,
        wd: weekdays([days, k.dates].join(' '), k.days || a.daysPerWeek), off: ((String(k.dates || '').match(/Off:([^·]*)/i) || [])[1] || '').match(/\d{4}-\d{2}-\d{2}/g) || [],
        allergies: answer(form.allergies, k.allergies, reg.allergies), medical: answer(k.medical, k.medicalNotes, reg.medical, reg.medicalNotes, form.medical), diet: (answer(form.diet, k.diet, reg.diet) || '').replace(/^none$/, ''), lunch,
        parents, listed: (Array.isArray(form.siblings) ? form.siblings : []).map((s) => S(s && (s.name || s), 120)).filter((n) => n && !NONE.test(n)),
      };
    }).filter((k) => k && k.name);
  const keys = (k) => k.parents.flatMap((p) => p.keys), low = (n) => n.toLowerCase().split(' ')[0];
  const out = kids.map((k) => {
    const mine = new Set(keys(k)), fam = kids.filter((o) => o.id !== k.id && keys(o).some((x) => mine.has(x))).map((o) => o.name);
    return { ...k, siblings: [...fam, ...k.listed.filter((n) => low(n) !== low(k.name) && !fam.some((f) => low(f) === low(n)))] };
  }).map(({ listed, parents, ...k }) => ({ ...k, parents: parents.map(({ keys: _, ...p }) => p) }));
  const fields = req.headers['x-fields'] ? { kids: Object.keys(Object.assign({}, ...kidsOf(bw.data))), addons: Object.keys(Object.assign({}, ...kidsOf(ad.data))), enrolled: Object.keys(Object.assign({}, ...enk)), parent: Object.keys(Object.assign({}, ...kidsOf(bw.data).flatMap((k) => (Array.isArray(k.parents) ? k.parents : [])).filter((p) => typeof p === 'object'))) } : undefined;
  return res.status(200).json({ updated: bw.at ? new Date(bw.at).toISOString() : null, kids: out, ...(fields ? { fields } : {}) });
}
