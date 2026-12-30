const $ = (s, e = document) => e.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let store = {}; try { store = localStorage; store.getItem('x'); } catch { store = { getItem: () => null, setItem() {} }; }
let lang = store.getItem('wc-lang') || ((navigator.language || '').startsWith('es') ? 'es' : 'en');
const t = (en, es) => (lang === 'es' ? es : en);

// Dates are plain YYYY-MM-DD strings in Costa Rica time.
const now = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date());
const D = (s) => new Date(s + 'T12:00:00Z');
const add = (s, n) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);
const dow = (s) => (D(s).getUTCDay() + 6) % 7;
const monday = (s) => add(s, -dow(s));
const fmt = (s, o) => D(s).toLocaleDateString(lang === 'es' ? 'es-CR' : 'en-US', { timeZone: 'UTC', ...o });
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const md = (s) => fmt(s, { month: 'short', day: 'numeric' });
const outRange = (f, to) => { const o = { weekday: 'short', month: 'short', day: 'numeric' }; return f === to ? fmt(f, o) : `${fmt(f, o)} – ${fmt(to, o)}`; };
const long = (s) => cap(fmt(s, { weekday: 'long', month: 'long', day: 'numeric' }));
const at = (ms) => new Date(ms).toLocaleString(lang === 'es' ? 'es-CR' : 'en-US', { timeZone: 'America/Costa_Rica', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const hm = (v) => { if (!v) return ''; const [h, m] = v.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')}`; };
const DAYS = () => t(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']);
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const schoolDay = () => { const d = now(); return dow(d) > 4 ? add(monday(d), 7) : d; };
const S = { me: null, d: null, date: schoolDay(), kidsView: 'day', chat: null, chatWith: null, people: null, pass: '' };

const ERR = {
  guest: ['Guests can look and take attendance only. Ask Alexandra or Lili for anything else.', 'Los invitados solo pueden ver y pasar lista. Pide a Alexandra o Lili lo demás.'],
  guestname: ['Type your name (at least 2 letters).', 'Escribe tu nombre (al menos 2 letras).'],
  wrong: ['That password isn’t right. Check capital letters and try again.', 'Esa contraseña no es correcta. Revisa las mayúsculas e inténtalo de nuevo.'],
  wrongnow: ['The current password isn’t right.', 'La contraseña actual no es correcta.'], short: ['Use at least 8 characters.', 'Usa al menos 8 caracteres.'],
  locked: ['Too many tries. Wait 15 minutes and try again.', 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.'],
  taken: ['Someone else just changed this. Here’s the latest.', 'Alguien más acaba de cambiar esto. Aquí está lo más reciente.'],
  gone: ['This was just removed by someone else.', 'Alguien más acaba de quitar esto.'],
  notempty: ['This week already has a schedule.', 'Esta semana ya tiene horario.'],
  nothing: ['There’s no earlier schedule to copy.', 'No hay un horario anterior para copiar.'],
  name: ['Add a name.', 'Agrega un nombre.'], group: ['Choose an age group.', 'Elige un grupo de edad.'], days: ['Choose at least one day.', 'Elige al menos un día.'],
  dates: ['The last day is before the first day.', 'El último día es antes del primero.'], date: ['Choose a school day.', 'Elige un día de clases.'],
  title: ['Add the class or activity.', 'Agrega la clase o actividad.'], time: ['Add a start time.', 'Agrega la hora de inicio.'], times: ['The end time is before the start time.', 'La hora final es antes de la inicial.'],
  phone: ['Include the country code, like +506 8888 8888.', 'Incluye el código de país, por ejemplo +506 8888 8888.'], samename: ['Someone on the team already has that name. Add a last initial.', 'Ya hay alguien con ese nombre. Agrega la inicial del apellido.'],
  self: ['You can’t remove your own access.', 'No puedes quitar tu propio acceso.'], text: ['Write something first.', 'Escribe algo primero.'], busy: ['Several people saved at once. Try again.', 'Varias personas guardaron a la vez. Inténtalo de nuevo.'],
  onlist: ['Already on the list for this day.', 'Ya está en la lista de este día.'],
  offline: ['No connection. Your change wasn’t saved.', 'Sin conexión. Tu cambio no se guardó.'],
};
const say = (code) => t(...(ERR[code] || ['That didn’t save. Try again.', 'No se guardó. Inténtalo de nuevo.']));
async function api(op, b = {}) {
  let r; try { r = await fetch('/api/do', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, ...b }) }); } catch { throw new Error('offline'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { if (j.error === 'signin') { S.me = S.d = null; $('#dlg').close(); render(); } throw new Error(j.error || 'server'); }
  return j;
}
let tt; const toast = (m) => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 4000); };
let seq = 0;
async function load() { const n = ++seq; const d = await api('load', { date: S.date }); if (n === seq) { S.d = d; S.me = d.me; } }
async function act(op, b, msg) { try { const r = await api(op, b); await load(); render(); if (msg) toast(msg); return r; } catch (e) { toast(say(e.message)); await load().then(render).catch(() => {}); return null; } }
async function go(date) { const m = monday(S.date); S.date = date; render(); if (monday(date) !== m) { try { await load(); render(); } catch (e) { toast(say(e.message)); } } }

// ---------- people and absences
const P = (id) => S.d.staff.find((p) => p.id === id) || (id === 'guest' ? { id, name: t('Guest', 'Invitado'), role: '' } : null) || { id, name: t('Former teacher', 'Exdocente'), role: '', gone: true };
// People off the list for now (HIDDEN in lib/seed.js) stay out of every list, unless already picked (also).
const crew = (also = []) => S.d.staff.filter((p) => !p.hidden || also.includes(p.id)).sort(byName);
const isOut = (id, d) => S.d.absences.some((a) => a.staff === id && a.from <= d && a.to >= d);
const outOn = (d) => [...new Set(S.d.absences.filter((a) => a.from <= d && a.to >= d).map((a) => a.staff))].map(P).filter((p) => !p.gone && !p.hidden);
const names = (ids) => { const l = ids.map((i) => P(i).name); return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + t(' and ', ' y ') + l.at(-1); };
const items = (d) => [...(((S.d.week.days || {})[d] || {}).items || [])].sort((a, b) => ((a.from || '99') + (a.to || '')).localeCompare((b.from || '99') + (b.to || '')));
const ttl = (i) => t(i.title, i.es || i.title), nte = (i) => t(i.note || i.noteEs, i.noteEs || i.note);
const duty = (d) => (S.d.week.duties || {})[d] || {};
const ROLES = ['snack', 'snackServe', 'snackClean', 'prep', 'lunchServe', 'lunch', 'lunchClean'];
const MEAL = { snack: () => t('Snack prep', 'Preparar merienda'), snackServe: () => t('Snack serving', 'Servir la merienda'), snackClean: () => t('Snack cleanup', 'Limpiar después de la merienda'), lunchServe: () => t('Lunch serving', 'Servir el almuerzo'), lunchClean: () => t('Lunch cleanup', 'Limpiar después del almuerzo'), prep: () => t('Lunch prep', 'Preparar almuerzo'), lunch: () => t('With the kids at lunch', 'Con los niños en el almuerzo') };
// Everyone has their own colour. The name is always written too, so nobody has to rely on colour alone.
// Emergency numbers (checked Dec 18, 2026 on each service's own site). No 911: Xan, Dec 18, it doesn't work here. tel: links ring straight away on a phone.
const SOS = () => [
  ['+50626821212', t('Paradise Medical', 'Paradise Medical'), t('Clinic in Guiones, ambulance, 24/7 · 2682 1212', 'Clínica en Guiones, ambulancia, 24/7 · 2682 1212')],
  ['+50687090614', t('Bomberos de Nosara', 'Bomberos de Nosara'), t('Fire, rescue, water, accidents, 24/7 · 8709 0614', 'Incendio, rescate, agua, accidentes, 24/7 · 8709 0614')],
];
const sosList = () => `<div class="sos-btns">${SOS().map(([n, name, what]) => `<a class="sos-call" href="tel:${n}"><b>${t('Call', 'Llamar a')} ${esc(name)}</b><span>${esc(what)}</span></a>`).join('')}</div><p class="mute" style="margin-top:8px">${t('Bomberos also answer on WhatsApp:', 'Los Bomberos también responden por WhatsApp:')} <a target="_blank" rel="noopener" href="https://wa.me/50687090614">+506 8709 0614</a></p>`;
const sosDlg = () => ask(t('Emergency', 'Emergencia'), `<p style="margin-top:6px">${t('Tap to call. Stay with the child and send someone to meet the responders at the gate.', 'Toca para llamar. Quédate con el niño y manda a alguien a recibir a los rescatistas en la entrada.')}</p>${sosList()}`, null);
const helpers = () => S.d.staff.filter((p) => /^Maintenance/i.test(p.role || '')).sort(byName);
const helperRow = (p) => `<li><div class="row">${av(p)}<span class="g1"><b>${esc(p.name)}</b><span class="mute">${esc(lang === 'es' && p.roleEs ? p.roleEs : p.role)}</span></span></div><div class="acts">${p.phone ? `<a class="btn small" style="text-decoration:none" href="tel:${esc(p.phone)}">${t('Call', 'Llamar')}</a><a class="btn small" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${p.phone.slice(1)}">WhatsApp</a>` : `<span class="mute">${t('No number yet', 'Sin número aún')}</span>`}${p.id !== S.me.id ? `<a class="btn small" style="text-decoration:none" href="#messages/${esc(p.id)}">${t('Message', 'Mensaje')}</a>` : ''}</div></li>`;
const pill = (id) => { const p = P(id); return `<span class="pill" style="--c:${p.color || '#5c5a4c'}">${esc(p.name)}</span>`; };
const bar = (ids) => { const c = ids.map((i) => P(i).color || '#5c5a4c'); return c.length ? `style="--c:${c[0]};--bar:${c.length > 1 ? `linear-gradient(${c.map((x, i) => `${x} ${i * 100 / c.length}% ${(i + 1) * 100 / c.length}%`).join(',')})` : c[0]}"` : ''; };
function gaps(d) {
  const g = [];
  items(d).forEach((i) => i.staff.forEach((s) => { if (isOut(s, d) && !(i.cover || {})[s]) g.push({ d, i, s }); }));
  // A duty needs cover when everyone who has it is out.
  ROLES.forEach((m) => { const l = ((S.d.week.away || {})[d] || {})[m] || []; if (l.length && !(duty(d)[m] || []).length) g.push({ d, m, s: l[0], all: l }); });
  return g;
}

// ---------- children
const inStay = (k, d) => !(k.off || []).includes(d) && d >= k.first && (k.last ? d <= k.last : monday(d) === monday(k.first));
const byName = (a, b) => a.name.localeCompare(b.name);
function kidsOn(d) {
  const w = dow(d), R = S.d.roster.kids, ext = S.d.added.filter((a) => a.from <= d && a.to >= d && a.wd.includes(w)), known = [], ask = [];
  if (w < 5) R.forEach((k) => { if (inStay(k, d)) { if (!k.wd) ask.push(k); else if (k.wd.includes(w)) known.push(k); } });
  if (w === 5) S.d.harmony.list.filter((h) => h.date === d).forEach((h) => known.push({ ...h, harmony: true }));
  ext.forEach((a) => {
    const r = R.find((k) => k.id === a.ref || (!a.ref && norm(k.name) === norm(a.name)));
    if (r) { if (!known.includes(r)) known.push({ ...r, extra: a, alt: a.id }); }
    else known.push({ id: a.id, name: a.name, group: a.group, allergies: a.allergies, medical: a.medical, parents: a.parent || a.phone ? [{ name: a.parent, phone: a.phone }] : [], lunch: a.lunch, note: a.note, first: a.from, last: a.to, wd: a.wd, added: a });
  });
  const ids = new Set([...known, ...ask].flatMap((k) => [k.id, k.alt])), marks = marksOn(d);
  const also = Object.entries(marks).filter(([id]) => !ids.has(id)).map(([id, m]) => ({ id, ...(R.find((k) => k.id === id) || { name: m.name, group: '' }), also: true }));
  return { known: [...known, ...also].sort(byName), ask: ask.filter((k) => !known.some((x) => x.id === k.id)).sort(byName) };
}
const marksOn = (d) => (S.d.week.marks || {})[d] || {};
const mark = (k, d) => marksOn(d)[k.id] || marksOn(d)[k.alt] || null;
const tally = (d) => { const { known, ask } = kidsOn(d), all = [...known, ...ask.filter((k) => mark(k, d))]; return { total: known.length, ask: ask.length, here: all.filter((k) => mark(k, d)?.s === 'here').length, absent: all.filter((k) => mark(k, d)?.s === 'absent').length, all: all.length }; };
const allergy = (k) => (!k.allergies ? `<span>${t('No allergy info on file', 'Sin datos de alergias')}</span>` : k.allergies === 'none' ? '' : `<span class="al">${t('Allergy', 'Alergia')}: ${esc(k.allergies)}</span>`);

const medical = (k) => (k.medical && k.medical !== 'none' ? `<span class="al">${t('Medical', 'Médico')}: ${esc(k.medical)}</span>` : '');
// Weeks run Monday to Friday; a stay that starts midweek still counts that week.
const wks = (a, b) => Math.round((D(monday(b)) - D(monday(a))) / 6048e5) + 1;
function weeksText(k) {
  if (!k.first) return '';
  const n = now(), total = k.last ? wks(k.first, k.last) : 0, w = (x) => t(`${x} ${x === 1 ? 'week' : 'weeks'}`, `${x} ${x === 1 ? 'semana' : 'semanas'}`);
  if (n < k.first) return total ? t(`${w(total)}, starting ${md(k.first)}`, `${w(total)}, empieza el ${md(k.first)}`) : t(`Starts ${md(k.first)}`, `Empieza el ${md(k.first)}`);
  if (k.last && n > k.last) return t(`${w(total)}, finished ${md(k.last)}`, `${w(total)}, terminó el ${md(k.last)}`);
  const so = wks(k.first, n); return total ? t(`In week ${so} of ${total}`, `En la semana ${so} de ${total}`) : t(`In week ${so}`, `En la semana ${so}`);
}
const parentLine = (p) => `${esc(p.name)}${p.phone ? `<br><a href="tel:${esc(p.phone.replace(/[^\d+]/g, ''))}">${esc(p.phone)}</a>${/^\+/.test(p.phone) ? `, <a target="_blank" rel="noopener" href="https://wa.me/${p.phone.replace(/\D/g, '')}">WhatsApp</a>` : ''}` : ''}`;

// ---------- birthdays and events
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const bdayOn = (b, d) => { if (!/^\d{4}-\d\d-\d\d$/.test(b || '')) return false; const md = b.slice(5); return d.slice(5) === (md === '02-29' && !leap(Number(d.slice(0, 4))) ? '02-28' : md); };
const turns = (k, d) => Number(d.slice(0, 4)) - Number(k.birthday.slice(0, 4));
const aroundDay = (k, d) => k.first && k.first <= add(d, 6) && (k.last ? k.last >= add(d, -6) : k.first >= add(d, -6));
const bdaysOn = (d) => S.d.roster.kids.filter((k) => bdayOn(k.birthday, d) && aroundDay(k, d)).sort(byName);
const eventsOn = (d) => (S.d.events || []).filter((e) => e.date === d).sort((a, b) => (a.from || '99').localeCompare(b.from || '99'));
const first1 = (n) => String(n).split(' ')[0];
function cal(d, label) {
  const ev = eventsOn(d), bd = bdaysOn(d); if (!ev.length && !bd.length) return '';
  const pre = label ? `<span class="calday">${label}</span> ` : '';
  return ev.map((e) => `<li class="cal ev"><button class="link calb" data-ev="${e.id}">${pre}${e.from ? `<b>${hm(e.from)}${e.to ? '–' + hm(e.to) : ''}</b> ` : ''}${esc(e.title)}</button></li>`).join('')
    + bd.map((k) => `<li class="cal bd">${pre}${t(`${esc(first1(k.name))}'s birthday, turns ${turns(k, d)}`, `Cumpleaños de ${esc(first1(k.name))}, cumple ${turns(k, d)}`)}</li>`).join('');
}
// Weekday column: that day, plus Saturday and Sunday on Friday.
function calCol(d) {
  const sat = add(d, 1), sun = add(d, 2), w = dow(d) === 4;
  const l = cal(d) + (w ? cal(sat, t('Sat', 'Sáb')) + cal(sun, t('Sun', 'Dom')) : '');
  return `<ul class="cals">${l}</ul><button class="link" data-addev="${d}">${t('Add event', 'Agregar evento')}</button>`;
}
function comingUp() {
  const out = []; for (let i = 0; i < 15; i++) { const d = add(now(), i), c = cal(d, i === 0 ? t('Today', 'Hoy') : i === 1 ? t('Tomorrow', 'Mañana') : cap(fmt(d, { weekday: 'short' })) + ' ' + md(d)); if (c) out.push(c); }
  return out.join('');
}

// ---------- pieces
const PATH = (() => { let p = ''; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 6.2, r = 3 + i / 160 * 41; p += (i ? 'L' : 'M') + (50 + r * Math.cos(a - 1.2)).toFixed(1) + ' ' + (50 + r * Math.sin(a - 1.2)).toFixed(1); } return p; })();
const spiral = (n, of) => `<svg class="spiral" viewBox="0 0 100 100" role="img" aria-label="${t(`${n} of ${of} here`, `${n} de ${of} presentes`)}"><path class="bg" d="${PATH}"/>${n ? `<path class="fg" d="${PATH}" pathLength="100" stroke-dasharray="100 200" stroke-dashoffset="${100 - 100 * n / Math.max(of, 1)}"/>` : ''}</svg>`;
const weekNav = () => { const m = monday(S.date); return `<div class="wk"><button class="round" data-go="${add(S.date, -7)}" aria-label="${t('Previous week', 'Semana anterior')}">‹</button><button class="round" data-go="${add(S.date, 7)}" aria-label="${t('Next week', 'Semana siguiente')}">›</button><strong>${md(m)} – ${md(add(m, 4))}</strong><button class="link" data-past>${t('Past weeks', 'Semanas pasadas')}</button>${monday(schoolDay()) !== m ? `<button class="btn small" data-go="${schoolDay()}">${t('This week', 'Esta semana')}</button>` : ''}</div>`; };
const dayStrip = (n) => `<div class="days">${Array.from({ length: n }, (_, i) => add(monday(S.date), i)).map((d, i) => `<button data-go="${d}" aria-pressed="${d === S.date}" class="${d === now() ? 'today' : ''}">${DAYS()[i]}<small>${D(d).getUTCDate()}</small></button>`).join('')}</div>`;

function coverLine(i, d) {
  return i.staff.filter((s) => isOut(s, d)).map((s) => {
    const c = (i.cover || {})[s];
    if (c) return `<p class="cover ok">${esc(t(`${P(c).name} is covering for ${P(s).name}`, `${P(c).name} cubre a ${P(s).name}`))}${c === S.me.id || S.me.admin ? ` <button class="link" data-uncover="${i.id}" data-for="${s}" data-d="${d}">${t('Undo', 'Deshacer')}</button>` : ''}</p>`;
    return `<div class="cover">${esc(t(`${P(s).name} is out`, `${P(s).name} no estará`))}<br>${s !== S.me.id ? `<button class="btn small" data-cover="${i.id}" data-for="${s}" data-d="${d}">${t('I’ll cover', 'Yo cubro')}</button>` : t('Waiting for someone to cover', 'Esperando a alguien que cubra')}</div>`;
  }).join('');
}
function plan(d) {
  const l = items(d), th = ((S.d.week.days || {})[d] || {}).theme;
  return `${th ? `<p class="theme">${esc(th)}</p>` : ''}${l.length ? `<ul class="plan">${l.map((i) => {
    const mine = i.staff.includes(S.me.id) || Object.values(i.cover || {}).includes(S.me.id);
    return `<li class="${i.staff.length ? 'col1' : ''}" ${bar(i.staff)}><time>${hm(i.from)}${i.to ? '–' + hm(i.to) : ''}</time><div><button class="edit" data-item="${i.id}" data-d="${d}" aria-label="${esc(t('Edit', 'Editar') + ' ' + ttl(i))}">${esc(ttl(i))}</button>${i.staff.length ? `<div class="pills">${i.staff.map(pill).join('')}${mine ? `<span class="tag">${t('You', 'Tú')}</span>` : ''}</div>` : ''}${nte(i) ? `<div class="mute">${esc(nte(i))}</div>` : ''}${coverLine(i, d)}</div></li>`;
  }).join('')}</ul>` : `<p class="mute">${t('Nothing planned yet.', 'Aún no hay nada planeado.')}</p>`}`;
}
const isClosed = (d) => (S.d.closed || []).includes(d);
const closedMsg = (d) => { const n = (S.d.closedNote || {})[d]; return `<p class="closedday">${t('School is closed', 'No hay escuela')}${n ? ` · ${esc(t(n[0], n[1]))}` : ''}</p>`; };
function food(d) { if (isClosed(d)) return closedMsg(d); const m = S.d.menu[dow(d)]; return [['snack', t('Snack', 'Merienda')], ['lunch', t('Lunch', 'Almuerzo')]].map(([k, l]) => `<p class="food"><b>${l}</b> ${esc(t(m[k], m[k + 'Es'] || m[k]))}</p>`).join(''); }
function duties(d) {
  if (isClosed(d)) return '';
  const u = duty(d);
  const SHORT = { snack: t('Prep', 'Preparar'), snackServe: t('Serving, before', 'Servir, antes'), snackClean: t('Cleanup, after', 'Limpiar, después'), prep: t('Prep', 'Preparar'), lunchServe: t('Serving, before', 'Servir, antes'), lunch: t('With the kids', 'Con los niños'), lunchClean: t('Cleanup, after', 'Limpiar, después') };
  const row = (k) => {
    const l = u[k] || [], job = `<span class="job">${SHORT[k]}</span>`, who = l.map((s) => pill(s) + (isOut(s, d) ? `<span class="al">${t('out', 'no estará')}</span>` : '')).join('');
    if (d < now()) return l.length ? `<li>${job}<span class="doer">${who}</span></li>` : '';
    const open = l.every((s) => isOut(s, d)) && !(l.length && l.includes(S.me.id));
    return `<li>${job}<span class="doer">${who}${open ? `<button class="btn small" data-take="${k}" data-d="${d}">${t('I’ll take it', 'Yo lo hago')}</button>` : ''}<button class="link" data-duty="${k}" data-d="${d}" aria-label="${esc((l.length ? t('Change', 'Cambiar') : t('Assign', 'Asignar')) + ' ' + MEAL[k]())}">${l.length ? t('Change', 'Cambiar') : t('Assign', 'Asignar')}</button></span></li>`;
  };
  return [[t('Snack duties', 'Turnos de merienda'), ['snack', 'snackServe', 'snackClean']], [t('Lunch duties', 'Turnos de almuerzo'), ['prep', 'lunchServe', 'lunch', 'lunchClean']]].map(([h, ks]) => { const l = ks.map(row).join(''); return l ? `<h3 class="dh">${h}</h3><ul class="duties">${l}</ul>` : ''; }).join('');
}

// Cleaning schedule (Xan, Dec 29, 2026): the same every week from Dec 28. Key: 0 = Monday. To change it, edit here.
const CLEAN_FROM = '2026-12-28';
const CLEANING = () => {
  const dome = t('Dome', 'Domo'), yurt = 'Yurt', bath = t('Bathrooms', 'Baños'), deep = t('Deep clean', 'Limpieza profunda');
  return { 0: ['6–9 am', [dome, yurt, bath], t('Basic clean', 'Limpieza básica')], 1: ['3–5 pm', [yurt, bath], deep], 2: ['3–5 pm', [dome], deep], 3: ['3–5 pm', [yurt, bath], deep] };
};
const cleanRow = (d, day) => { const c = CLEANING()[dow(d)]; return c && d >= CLEAN_FROM && !isClosed(d) ? `<li><span class="job">${day ? cap(fmt(d, { weekday: 'long' })) + (d === now() ? ` <span class="tag">${t('Today', 'Hoy')}</span>` : '') + '<br>' : ''}${c[0]}</span><span class="what">${c[1].join(', ')}<br><span class="mute">${c[2]}</span></span></li>` : ''; };
const cleanWeek = (m) => { const l = [0, 1, 2, 3, 4].map((i) => cleanRow(add(m, i), true)).join(''); return l ? `<section id="cleaning"><h2>${t('Cleaning schedule', 'Horario de limpieza')}</h2><ul class="duties clean">${l}</ul></section>` : ''; };

// ---------- pages
function today() {
  const d = schoolDay(), c = tally(d), g = gaps(d), out = outOn(d), sat = add(monday(now()), 5), hs = sat >= now() ? S.d.harmony.list.filter((h) => h.date === sat) : [];
  const pins = S.d.posts.filter((p) => p.pin), last = pins.length ? pins : S.d.posts.slice(-1);
  return `<main>
  <div class="hero"><div><h1>${cap(fmt(d, { weekday: 'long' }))}</h1><p class="mute">${d === now() ? '' : t('Next school day, ', 'Próximo día de clases, ')}${fmt(d, { month: 'long', day: 'numeric' })}</p>
  <p class="count"><b>${c.here}</b> ${t('of', 'de')} <b>${c.all}</b> ${t('children here', 'niños presentes')}${c.absent ? `, ${c.absent} ${t('absent', c.absent > 1 ? 'ausentes' : 'ausente')}` : ''}</p>
  <a class="btn main" href="#kids">${t('Take attendance', 'Pasar lista')}</a></div>${spiral(c.here, c.all)}</div>
  <section class="sos"><h2>${t('Emergency', 'Emergencia')}</h2>${sosList()}</section>
  ${g.length ? `<div class="alert"><h3>${t('Needs cover', 'Falta quien cubra')}</h3><ul>${g.map((x) => `<li><span>${esc(x.i ? `${hm(x.i.from)} ${ttl(x.i)}` : MEAL[x.m]())}<br><span class="mute">${esc((x.all || []).length > 1 ? t(`${names(x.all)} are out`, `${names(x.all)} no estarán`) : t(`${P(x.s).name} is out`, `${P(x.s).name} no estará`))}</span></span>${(x.all || [x.s]).includes(S.me.id) ? '' : x.i ? `<button class="btn small" data-cover="${x.i.id}" data-for="${x.s}" data-d="${d}">${t('I’ll cover', 'Yo cubro')}</button>` : `<button class="btn small" data-take="${x.m}" data-d="${d}">${t('I’ll take it', 'Yo lo hago')}</button>`}</li>`).join('')}</ul></div>` : ''}
  <section><div class="head"><h2>${t('The day', 'El día')}</h2></div>${plan(d)}</section>
  <section><div class="head"><h2>${t('Menu and duty', 'Menú y turnos')}</h2><a href="#menu">${t('See the week', 'Ver la semana')}</a></div>${food(d)}<div class="pills" style="margin-top:10px">${ROLES.filter((k) => duty(d)[k]).map((k) => `<span class="who1">${MEAL[k]()} ${duty(d)[k].map(pill).join('')}</span>`).join('') || `<span class="mute">${t('No one is on kitchen duty yet.', 'Nadie tiene turno de cocina todavía.')}</span>`}</div></section>
  <section><div class="head"><h2>${t('Cleaning', 'Limpieza')}</h2><a href="#week">${t('See the week', 'Ver la semana')}</a></div>${cleanRow(d) ? `<ul class="duties clean">${cleanRow(d)}</ul>` : `<p class="mute">${t('No cleaning scheduled.', 'No hay limpieza programada.')}</p>`}</section>
  <section><div class="head"><h2>${t('Who’s out', 'Quién no estará')}</h2><button class="btn small" data-out>${t('I’ll be out', 'No estaré')}</button></div><p class="pills">${out.length ? out.map((p) => pill(p.id)).join('') : t('Everyone is in today.', 'Hoy están todos.')}</p></section>
  ${helpers().length ? `<section><h2>${t('Maintenance & grounds', 'Mantenimiento y terreno')}</h2><p class="mute" style="margin-top:6px">${t('Ask them for help with building, water, compost and repairs.', 'Pídeles ayuda con construcción, agua, compost y reparaciones.')}</p><ul class="list big">${helpers().map(helperRow).join('')}</ul></section>` : ''}
  <section><div class="head"><h2>${t('Coming up', 'Próximamente')}</h2><button class="link" data-addev="${now()}">${t('Add event', 'Agregar evento')}</button></div>${(() => { const c = comingUp(); return c ? `<ul class="cals">${c}</ul>` : `<p class="mute">${t('No events or birthdays in the next two weeks.', 'No hay eventos ni cumpleaños en las próximas dos semanas.')}</p>`; })()}</section>
  ${hs.length ? `<section><h2>${t('Saturday at Harmony', 'Sábado en Harmony')}</h2><p style="margin-top:8px">${hs.reduce((n, h) => n + h.spots, 0)} ${t('spots booked for', 'cupos reservados para el')} ${md(sat)}: ${esc(hs.map((h) => h.name).join(', '))}</p><button class="link" data-sat="${sat}">${t('See sign-ups', 'Ver inscripciones')}</button></section>` : ''}
  ${last.length ? `<section><div class="head"><h2>${t('Team notes', 'Notas del equipo')}</h2><a href="#messages/all">${t('See all', 'Ver todas')}</a></div>${last.map((p) => `<p style="white-space:pre-wrap">${esc(p.text)}</p><p class="mute">${esc(P(p.by).name)}, ${at(p.at)}</p>`).join('')}</section>` : ''}</main>`;
}

function kidRow(k, d) {
  const m = mark(k, d), sub = [allergy(k), medical(k)];
  if (k.harmony) { sub.length = 0; sub.push(`${k.spots} ${t(k.spots > 1 ? 'spots' : 'spot', k.spots > 1 ? 'cupos' : 'cupo')}${k.paid === true ? t(', paid', ', pagado') : k.paid === false ? t(', not paid yet', ', sin pagar') : ''}`); if (k.photos === 'no') sub.push(`<span class="al">${t('No photos', 'Sin fotos')}</span>`); if (k.note) sub.push(esc(k.note)); }
  else { if (k.lunch === true) sub.push(t('School lunch', 'Almuerzo de la escuela')); if (k.lunch === false) sub.push(t('No school lunch', 'Sin almuerzo de la escuela')); if (k.diet) sub.push(esc(k.diet)); }
  const tags = [!k.harmony && !k.also && k.first === d && t('First day', 'Primer día'), !k.harmony && !k.also && k.last === d && t('Last day', 'Último día'), k.added && t('Added', 'Agregado'), k.extra && t('Extra day', 'Día extra'), k.also && t('Not on the list', 'No está en la lista'), !k.harmony && bdayOn(k.birthday, d) && t('Birthday today', 'Cumpleaños hoy')].filter(Boolean);
  return `<li class="kid"><button class="info" data-kid="${esc(k.id)}"><span class="nm">${esc(k.name)}${tags.map((x) => `<span class="tag">${x}</span>`).join('')}</span><span class="sub">${sub.filter(Boolean).join('<br>')}</span></button><span class="mk">${['here', 'absent'].map((s) => `<button class="${s}" data-mark="${s}" data-id="${esc(m && !marksOn(d)[k.id] ? k.alt : k.id)}" data-n="${esc(k.name)}" aria-pressed="${m?.s === s}" aria-label="${esc(k.name)}: ${s === 'here' ? t('here', 'presente') : t('absent', 'ausente')}">${s === 'here' ? t('Here', 'Presente') : t('Absent', 'Ausente')}</button>`).join('')}</span></li>`;
}
const grpName = (g) => (g ? t('Ages ', 'Edades ') + g : t('Age group not known', 'Grupo no conocido'));
function freshness() {
  const u = S.d.roster.updated; if (!u) return `<p class="note bad">${t('The enrollment list isn’t connected right now. Add children by hand below.', 'La lista de inscripción no está conectada. Agrega a los niños a mano.')}</p>`;
  const old = Date.now() - Date.parse(u) > 36 * 36e5;
  return `<p class="${old ? 'note bad' : 'mute'}" style="margin-top:14px">${t('Enrollment list updated', 'Lista de inscripción actualizada')} ${at(Date.parse(u))}.${old ? ' ' + t('Newer sign-ups may be missing. If a child isn’t here, add them.', 'Pueden faltar inscripciones recientes. Si falta un niño, agrégalo.') : ''}</p>`;
}
function kids() {
  const d = S.date, sat = dow(d) === 5, { known, ask } = kidsOn(d), c = tally(d);
  const head = `<div class="head"><h1>${t('Children', 'Niños')}</h1><div class="seg"><button data-kv="day" aria-pressed="${S.kidsView === 'day'}">${t('Day', 'Día')}</button><button data-kv="week" aria-pressed="${S.kidsView === 'week'}">${t('Week', 'Semana')}</button></div></div>${weekNav()}`;
  if (S.kidsView === 'week') return `<main>${head}${kidsWeek()}${freshness()}</main>`;
  const groups = sat ? [['', known]] : ['1–5', '6–9', '10–13', ''].map((g) => [g, known.filter((k) => (k.group || '') === g)]);
  return `<main>${head}${dayStrip(6)}
  ${sat ? `<section style="margin-top:20px"><h2>${t('Saturday at Harmony', 'Sábado en Harmony')}</h2><p class="mute" style="margin-top:4px">${t('8:30 to 11:30 am, behind La Ventanita. Names are who made the booking.', 'De 8:30 a 11:30 am, detrás de La Ventanita. El nombre es de quien hizo la reserva.')}</p></section>` : ''}
  <p class="count" style="margin-top:18px">${long(d)}. <b>${c.here}</b> ${t('here', 'presentes')}, <b>${c.absent}</b> ${t('absent', 'ausentes')}, <b>${c.all - c.here - c.absent}</b> ${t('to mark', 'por marcar')}</p>
  <button class="btn main" data-addkid>${t('Add a child', 'Agregar un niño')}</button>
  ${groups.filter(([, l]) => l.length).map(([g, l]) => `<div class="grp">${sat ? '' : `<div class="head"><h2>${grpName(g)}</h2><span class="mute">${l.length}</span></div>`}<ul>${l.map((k) => kidRow(k, d)).join('')}</ul></div>`).join('')}
  ${known.length ? '' : `<p class="note">${sat ? t('No sign-ups for this Saturday yet.', 'Aún no hay inscripciones para este sábado.') : t('No children are listed for this day.', 'No hay niños en la lista para este día.')}</p>`}
  ${ask.length ? `<div class="grp"><div class="head"><h2>${t('Days not confirmed', 'Días sin confirmar')}</h2><span class="mute">${ask.length}</span></div><p class="mute" style="margin-top:6px">${t('Enrolled this week, but we don’t know which days. Mark them if they come.', 'Inscritos esta semana, pero no sabemos qué días. Márcalos si vienen.')}</p><ul>${ask.map((k) => kidRow(k, d)).join('')}</ul></div>` : ''}
  ${sat ? `<p class="mute" style="margin-top:14px">${S.d.harmony.updated ? t('Wix sign-ups as of ', 'Inscripciones de Wix al ') + at(Date.parse(S.d.harmony.updated)) : t('Wix sign-ups aren’t connected yet.', 'Las inscripciones de Wix aún no están conectadas.')}</p>` : freshness()}</main>`;
}
function kidsWeek() {
  const ds = [0, 1, 2, 3, 4].map((i) => add(monday(S.date), i)), per = ds.map(kidsOn), all = new Map();
  per.forEach((x) => [...x.known, ...x.ask].forEach((k) => all.has(k.id) || all.set(k.id, k)));
  const cell = (k, i) => { const x = per[i].known.find((y) => y.id === k.id) || per[i].ask.find((y) => y.id === k.id); if (!x) return ''; const m = mark(x, ds[i]); if (m) return m.s === 'here' ? `<span class="dot here" role="img" aria-label="${t('Here', 'Presente')}"></span>` : `<span class="dot absent" role="img" aria-label="${t('Absent', 'Ausente')}">✕</span>`; return per[i].known.includes(x) ? `<span class="dot" role="img" aria-label="${t('Expected', 'Esperado')}"></span>` : '?'; };
  return `<div class="tbl"><table><thead><tr><th></th>${ds.map((d, i) => `<th scope="col">${DAYS()[i]}<b>${per[i].known.length}</b></th>`).join('')}</tr></thead><tbody>${['1–5', '6–9', '10–13', ''].map((g) => { const l = [...all.values()].filter((k) => (k.group || '') === g).sort(byName); return l.length ? `<tr class="g"><th colspan="6">${grpName(g)}</th></tr>${l.map((k) => `<tr><td>${esc(k.name)}${k.allergies && k.allergies !== 'none' ? `<br><span class="al" style="font-size:15px">${esc(k.allergies)}</span>` : ''}</td>${ds.map((d, i) => `<td>${cell(k, i)}</td>`).join('')}</tr>`).join('')}` : ''; }).join('')}</tbody></table></div>${all.size ? '' : `<p class="note">${t('No children are listed for this week.', 'No hay niños en la lista para esta semana.')}</p>`}
  <div class="key"><span><span class="dot"></span> ${t('Expected', 'Esperado')}</span><span><span class="dot here"></span> ${t('Here', 'Presente')}</span><span><span class="dot absent">✕</span> ${t('Absent', 'Ausente')}</span><span>? ${t('Days not confirmed', 'Días sin confirmar')}</span></div>`;
}

const wide = matchMedia('(min-width:1060px)');
function week() {
  const m = monday(S.date), ds = [0, 1, 2, 3, 4].map((i) => add(m, i)); if (dow(S.date) > 4) S.date = ds[4];
  const show = wide.matches ? ds : [S.date], empty = !ds.some((d) => items(d).some((x) => !x.std || x.std.endsWith('-jan'))), longDay = m >= '2027-01-04' && m <= '2027-03-15';
  return `<main class="wide week"><h1>${t('Week', 'Semana')}</h1>${weekNav()}${dayStrip(5)}
  ${empty ? `<p class="note">${t('This week has no schedule yet.', 'Esta semana aún no tiene horario.')} ${longDay ? t('Hours are 9:00 to 2:30 this week, so check the times after copying.', 'Esta semana el horario es de 9:00 a 2:30, revisa las horas después de copiar.') : ''}<br><button class="btn small" style="margin-top:8px" data-copyweek="${m}">${t('Copy the last schedule', 'Copiar el último horario')}</button></p>` : ''}
  <div class="cols">${show.map((d) => { const out = outOn(d); return `<div class="col"><div class="phone-hide"><h2>${cap(fmt(d, { weekday: 'long' }))}</h2><p class="mute">${md(d)}${d === now() ? t(', today', ', hoy') : ''}</p></div>
  ${out.length ? `<p class="note bad">${t('Out: ', 'No estarán: ')}${esc(names(out.map((p) => p.id)))}</p>` : ''}
  ${calCol(d)}
  <div style="margin-top:14px">${plan(d)}</div><button class="link" data-item="" data-d="${d}">${t('Add to schedule', 'Agregar al horario')}</button></div>`; }).join('')}</div>
  ${cleanWeek(m)}
  ${S.d.week.edited ? `<p class="mute" style="margin-top:22px">${t('Schedule last changed by', 'Último cambio por')} ${esc(P(S.d.week.edited.by).name)}, ${at(S.d.week.edited.at)}</p>` : ''}</main>`;
}

function menu() {
  const m = monday(S.date);
  return `<main class="wide"><h1>${t('Menu and duty', 'Menú y turnos')}</h1>${weekNav()}<div class="cols mdays">${[0, 1, 2, 3, 4].map((i) => add(m, i)).map((d) => `<div class="col ${d === now() ? 'now' : ''}"><div class="head"><h2>${cap(fmt(d, { weekday: 'long' }))}</h2><span class="mute">${md(d)}${d === now() ? `<span class="tag">${t('Today', 'Hoy')}</span>` : ''}</span></div>${food(d)}${isClosed(d) ? '' : `<button class="link" data-menu="${d}">${t('Edit menu', 'Editar menú')}</button>`}${duties(d)}</div>`).join('')}</div></main>`;
}

const seenNotes = () => Number(store.getItem('wc-notes-' + S.me.id) || 0) || Date.now() - 864e5;
const newNotes = () => S.d.posts.flatMap((p) => [p, ...p.replies]).filter((x) => x.by !== S.me.id && x.at > seenNotes()).length;
const unreadDm = () => Object.values(S.d.threads).reduce((n, x) => n + (x.unread || 0), 0);
const unread = () => unreadDm() + newNotes();
const av = (p) => `<span class="av" style="--c:${p.color};background:${p.color}" aria-hidden="true">${esc(p.name[0] || '?')}${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : ''}</span>`;
function messages(who) {
  if (who === 'all') return board();
  if (who) return chat(who);
  const T = S.d.threads, l = S.d.staff.filter((p) => p.id !== S.me.id && (!p.hidden || T[p.id])).sort((a, b) => ((T[b.id] || {}).at || 0) - ((T[a.id] || {}).at || 0) || byName(a, b)), lp = S.d.posts.at(-1);
  const n = unread();
  return `<main><h1>${t('Messages', 'Mensajes')}</h1><p class="mute">${n ? t(`${n} unread`, `${n} sin leer`) : t('All caught up', 'Todo leído')}</p>${pushCard()}<ul class="list" style="margin-top:14px"><li><a class="row" href="#messages/all"><span class="av all" aria-hidden="true">★</span><span class="g1"><b>${t('Team notes', 'Notas del equipo')}</b><span class="sub">${lp ? esc(P(lp.by).name + ': ' + lp.text) : t('Post something everyone will see', 'Publica algo que todos verán')}</span></span>${newNotes() ? `<span class="n">${newNotes()}</span>` : ''}</a></li>
  ${l.map((p) => { const x = T[p.id]; return `<li><a class="row ${x?.unread ? 'un' : ''}" href="#messages/${esc(p.id)}">${av(p)}<span class="g1"><b>${esc(p.name)}</b><span class="sub">${x ? esc((x.by === S.me.id ? t('You: ', 'Tú: ') : '') + x.last) : esc(t(p.role, p.roleEs || p.role))}</span></span>${x?.unread ? `<span class="n">${x.unread}</span>` : ''}</a></li>`; }).join('')}</ul></main>`;
}
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const homeApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let pushState = 'unknown';
async function checkPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { pushState = isIOS && !homeApp ? 'ios' : 'none'; return; }
  if (!S.d || !S.d.vapid) { pushState = 'none'; return; }
  if (Notification.permission === 'denied') { pushState = 'denied'; return; }
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); pushState = sub ? 'on' : 'off'; if (sub) api('pushOn', { sub: sub.toJSON(), lang }).catch(() => {}); } catch { pushState = 'off'; }
}
function pushCard() {
  if (pushState === 'on') return `<p class="mute">${t('Notifications are on for this device.', 'Las notificaciones están activadas en este dispositivo.')} <button class="link" data-pushoff>${t('Turn off', 'Desactivar')}</button></p>`;
  if (pushState === 'off') return `<div class="note"><b>${t('Get notifications', 'Recibe notificaciones')}</b><br>${t('For messages to you, duties you’re given, days off, new events, and a morning summary of birthdays and who’s out.', 'Por mensajes para ti, turnos asignados, ausencias, eventos nuevos y un resumen por la mañana de cumpleaños y ausencias.')}<br><button class="btn main small" style="margin-top:8px" data-pushon>${t('Turn on notifications', 'Activar notificaciones')}</button></div>`;
  if (pushState === 'ios') return `<div class="note"><b>${t('Notifications on iPhone', 'Notificaciones en iPhone')}</b><br>${t('Open this site in Safari, tap Share, then Add to Home Screen. Open Wild Child from your Home Screen and turn on notifications here.', 'Abre este sitio en Safari, toca Compartir y luego Agregar a inicio. Abre Wild Child desde tu pantalla de inicio y activa las notificaciones aquí.')}</div>`;
  if (pushState === 'denied') return `<div class="note bad">${t('Notifications are blocked for this site. Allow them in your browser or phone settings, then come back here.', 'Las notificaciones están bloqueadas para este sitio. Permítelas en la configuración del navegador o del teléfono y vuelve aquí.')}</div>`;
  return '';
}
const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4), raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
async function pushOn() {
  try {
    if ((await Notification.requestPermission()) !== 'granted') { pushState = Notification.permission === 'denied' ? 'denied' : 'off'; return render(); }
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(S.d.vapid) }));
    await api('pushOn', { sub: sub.toJSON(), lang }); pushState = 'on'; render(); toast(t('Notifications are on.', 'Notificaciones activadas.'));
  } catch (e) { toast(t('Couldn’t turn on notifications on this device.', 'No se pudieron activar las notificaciones en este dispositivo.')); }
}
async function pushOff() { try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) { await api('pushOff', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } } catch {} pushState = 'off'; render(); }

function chat(id) {
  const p = P(id), l = S.chatWith === id ? S.chat : null;
  return `<main><a href="#messages">${t('All messages', 'Todos los mensajes')}</a><div class="chead">${av(p)}<h1>${esc(p.name)}</h1></div>${p.joined ? '' : `<p class="mute">${t('Hasn’t joined the site yet. They’ll see your messages once they do.', 'Aún no ha entrado al sitio. Verá tus mensajes cuando lo haga.')}</p>`}
  <div class="chat" id="chat">${!l ? `<p class="mute">${t('Opening…', 'Abriendo…')}</p>` : l.length ? l.map((m) => `<div class="msg ${m.by === S.me.id ? 'me' : ''}">${esc(m.text)}<time>${at(m.at)}</time></div>`).join('') : `<p class="mute">${t(`Say hello to ${esc(p.name)}.`, `Saluda a ${esc(p.name)}.`)}</p>`}</div></main>
  <div class="send"><form data-form="dm" data-to="${esc(id)}"><textarea name="text" rows="1" maxlength="1500" aria-label="${t('Message', 'Mensaje')}" placeholder="${t('Message', 'Mensaje')} ${esc(p.name)}"></textarea><button class="btn main">${t('Send', 'Enviar')}</button></form></div>`;
}
function board() {
  store.setItem('wc-notes-' + S.me.id, String(Date.now()));
  const l = [...S.d.posts].reverse().sort((a, b) => b.pin - a.pin), rm = (x) => (x.by === S.me.id || S.me.admin ? `<button class="link" data-rmpost="${x.id}">${t('Delete', 'Borrar')}</button>` : '');
  return `<main><a href="#messages">${t('All messages', 'Todos los mensajes')}</a><h1 style="margin-top:10px">${t('Team notes', 'Notas del equipo')}</h1><p class="mute">${t('Everyone on the team sees these.', 'Todo el equipo las ve.')}</p>
  <form data-form="post" style="margin-top:14px"><textarea name="text" rows="3" maxlength="1500" aria-label="${t('Note', 'Nota')}" placeholder="${t('Share something with the team', 'Comparte algo con el equipo')}"></textarea><button class="btn main" style="margin-top:8px">${t('Post note', 'Publicar nota')}</button></form>
  ${l.map((p) => `<div class="post"><p class="mute">${esc(P(p.by).name)}, ${at(p.at)}${p.pin ? `<span class="tag">${t('Pinned', 'Fijada')}</span>` : ''}</p><p class="txt">${esc(p.text)}</p>${p.replies.map((r) => `<div class="re"><p class="mute">${esc(P(r.by).name)}, ${at(r.at)}</p>${esc(r.text)} ${rm(r)}</div>`).join('')}<div class="act"><button class="link" data-reply="${p.id}">${t('Reply', 'Responder')}</button>${S.me.admin ? `<button class="link" data-pin="${p.id}" data-v="${p.pin ? '' : 1}">${p.pin ? t('Unpin', 'Desfijar') : t('Pin', 'Fijar')}</button>` : ''}${rm(p)}</div></div>`).join('')}</main>`;
}

function team() {
  const up = S.d.absences.filter((a) => a.to >= now() && !P(a.staff).gone && !P(a.staff).hidden).sort((a, b) => a.from.localeCompare(b.from)), rev = S.me.admin ? S.d.added.filter((a) => !a.ok) : [];
  return `<main><h1>${t('Team', 'Equipo')}</h1>
  <section style="margin-top:20px"><div class="head"><h2>${t('Who’s out', 'Quién no estará')}</h2><button class="btn main" data-out>${t('I’ll be out', 'No estaré')}</button></div>${up.length ? `<ul class="list">${up.map((a) => `<li class="row"><span class="g1"><b>${esc(P(a.staff).name)}</b><span class="mute">${cap(fmt(a.from, { weekday: 'short' }))} ${md(a.from)}${a.to !== a.from ? ` – ${fmt(a.to, { weekday: 'short' })} ${md(a.to)}` : ''}${a.note ? '<br>' + esc(a.note) : ''}</span></span>${a.staff === S.me.id || S.me.admin ? `<button class="link" data-outcancel="${a.id}">${t('Cancel', 'Cancelar')}</button>` : ''}</li>`).join('')}</ul>` : `<p class="mute">${t('No one has planned days off.', 'Nadie tiene ausencias planeadas.')}</p>`}</section>
  ${rev.length ? `<section><h2>${t('Children added by teachers', 'Niños agregados por docentes')}</h2><p class="mute">${t('Check these against enrollment, then mark them done.', 'Compáralos con la inscripción y márcalos como listos.')}</p><ul class="list">${rev.map((a) => `<li class="row"><span class="g1"><b>${esc(a.name)}</b><span class="mute">${a.group ? grpName(a.group) + ', ' : ''}${md(a.from)}${a.to !== a.from ? ' – ' + md(a.to) : ''} (${a.wd.map((w) => DAYS()[w]).join(', ')})<br>${t('Added by', 'Agregado por')} ${esc(P(a.by).name)}${a.note ? '. ' + esc(a.note) : ''}</span></span><button class="btn small" data-okkid="${a.id}">${t('Done', 'Listo')}</button></li>`).join('')}</ul></section>` : ''}
  <section><div class="head"><h2>${t('Teachers', 'Docentes')}</h2>${S.me.admin ? `<button class="btn small" data-staff="">${t('Add a teacher', 'Agregar docente')}</button>` : ''}</div><ul class="list big">${crew().map((p) => `<li><div class="row">${av(p)}<span class="g1"><b>${esc(p.name)}${p.id === S.me.id ? ` <span class="tag">${t('You', 'Tú')}</span>` : ''}</b><span class="mute">${esc(t(p.role, p.roleEs || p.role))}${S.me.admin && !p.joined ? `<br>${t('Hasn’t signed in yet', 'Aún no ha entrado')}` : ''}</span></span></div>
  <div class="acts">${p.id !== S.me.id ? `<a class="btn small" style="text-decoration:none" href="#messages/${esc(p.id)}">${t('Message', 'Mensaje')}</a>` : ''}${p.phone && p.id !== S.me.id ? `<a class="btn small" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${p.phone.slice(1)}">WhatsApp</a>` : ''}${S.me.admin ? `<button class="btn small" data-staff="${p.id}">${t('Edit', 'Editar')}</button>` : ''}</div></li>`).join('')}</ul></section>
  ${S.me.admin ? `<section><h2>${t('Sign-in', 'Acceso')}</h2><p style="margin-top:6px">${t('Everyone uses the same password, then taps their own name.', 'Todos usan la misma contraseña y luego tocan su nombre.')}</p><div class="foot" style="margin-top:12px"><button class="btn" data-share>${t('Share the site', 'Compartir el sitio')}</button>${S.me.id === 'alexandra' ? `<button class="btn" data-pw>${t('Change password', 'Cambiar contraseña')}</button>` : ''}</div></section>` : ''}
  <section><h2>${t('Your details', 'Tus datos')}</h2><form data-form="phone"><label>${t('WhatsApp number', 'Número de WhatsApp')} <span class="hint">${t('optional, the team can see it', 'opcional, el equipo lo ve')}</span><input name="phone" type="tel" autocomplete="tel" value="${esc(S.me.phone)}" placeholder="+506 8888 8888"></label><p class="err"></p><div class="foot"><button class="btn">${t('Save number', 'Guardar número')}</button><button type="button" class="btn" data-logout>${t('Sign out', 'Cerrar sesión')}</button></div></form></section></main>`;
}

const langBtns = () => `<div class="lang" role="group" aria-label="Language / Idioma"><button data-lang="en" aria-pressed="${lang === 'en'}">EN</button><button data-lang="es" aria-pressed="${lang === 'es'}">ES</button></div>`;
const LOGO = '<img src="/logo.png" alt="Wild Child Nosara" width="760" height="69">';
const door = (inner) => `<div class="door"><div>${LOGO}${inner}${langBtns()}</div></div>`;
const signin = () => door(S.people ? `<h1>${t('Who are you?', '¿Quién eres?')}</h1><p>${t('Tap your name. This device stays signed in.', 'Toca tu nombre. Este dispositivo queda conectado.')}</p><div class="whos">${[...S.people].sort(byName).map((p) => `<button data-iam="${esc(p.id)}" style="--c:${p.color}">${esc(p.name)}</button>`).join('')}</div><form data-form="guest" class="guestf" style="margin-top:14px"><label>${t('Guest? Write your name', '¿Invitado? Escribe tu nombre')}<input name="guest" maxlength="40" autocomplete="name" required></label><button class="btn main" style="margin-top:4px">${t('Enter as guest', 'Entrar como invitado')}</button></form><p class="err" role="alert"></p><p>${t('Not on the list? Ask Lili or Alexandra to add you, or enter as a guest.', '¿No estás en la lista? Pide a Lili o Alexandra que te agreguen, o entra como invitado.')}</p>`
  : `<h1>${t('Teachers', 'Docentes')}</h1><form data-form="enter"><label>${t('Team password', 'Contraseña del equipo')}<input name="password" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required></label><label class="ck" style="margin-top:10px"><input type="checkbox" data-show>${t('Show password', 'Mostrar contraseña')}</label><p class="err" role="alert"></p><button class="btn main">${t('Continue', 'Continuar')}</button></form>`);

const IC = { today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5"/>', kids: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2.4"/><path d="M2.5 20c0-4 2.4-6.5 5.5-6.5s5.5 2.5 5.5 6.500M15 15c3.5-.8 6.5 1 6.5 5"/>', week: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>', menu: '<path d="M4 11h16a8 8 0 0 1-16 0zM8 21h8M9 4c-1 1.5 1 2.5 0 4M14 4c-1 1.5 1 2.5 0 4"/>', messages: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', team: '<path d="M12 21C7 17 3.5 13.8 3.5 9.8 3.5 7 5.6 5 8 5c1.7 0 3.2.9 4 2.400C12.8 5.9 14.3 5 16 5c2.4 0 4.5 2 4.5 4.8 0 4-3.5 7.2-8.5 11.200z"/>' };
const route = () => { const [v, x] = decodeURIComponent(location.hash.slice(1)).split('/'); return IC[v] ? [v, x] : ['today']; };
let shown = '';
function render() {
  document.documentElement.lang = lang;
  const app = $('#app');
  if (S.stuck) { app.innerHTML = door(`<h1>${t('Can’t load right now', 'No se puede cargar')}</h1><p>${t('You’re still signed in. Check your connection and try again.', 'Tu sesión sigue abierta. Revisa tu conexión e inténtalo de nuevo.')}</p><button class="btn main" data-retry>${t('Try again', 'Intentar de nuevo')}</button>`); return; }
  if (!S.me || !S.d) { app.innerHTML = signin(); document.title = 'Wild Child Teachers'; return; }
  const [v, x] = route(), key = location.hash, y = scrollY, n = unread();
  if (v === 'messages' && x && x !== 'all' && (P(x).gone || x === S.me.id)) { location.hash = '#messages'; return; }
  const keep = [...app.querySelectorAll('form[data-form]')].map((f) => [f.dataset.form, [...f.elements].filter((e) => e.name && e.type !== 'password').map((e) => [e.name, e.value])]), foc = document.activeElement?.name;
  const L = { today: t('Today', 'Hoy'), kids: t('Children', 'Niños'), week: t('Week', 'Semana'), menu: t('Menu', 'Menú'), messages: t('Messages', 'Mensajes'), team: t('Team', 'Equipo') };
  app.innerHTML = `<header class="top"><div>${LOGO}<nav>${Object.keys(IC).filter((k) => !(S.me?.guest && ['messages', 'team'].includes(k))).map((k) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${L[k]}${k === 'messages' && n ? `<span class="n">${n}</span>` : ''}</a>`).join('')}</nav><button class="sosb" data-sos>${t('Emergency', 'Emergencia')}</button>${langBtns()}</div></header>${S.me?.guest ? `<p class="guestbar">${t(`Signed in as ${esc(S.me.name)}: you can look and take attendance.`, `Entraste como ${esc(S.me.name)}: puedes ver y pasar lista.`)} <button class="btn small" data-logout>${t('Sign out', 'Salir')}</button></p>` : ''}${{ today, kids, week, menu, messages, team }[S.me?.guest && ['messages', 'team'].includes(v) ? 'today' : v](x)}`;
  document.title = (n ? `(${n}) ` : '') + L[v] + ' | Wild Child Teachers';
  if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  if (shown === key) { keep.forEach(([f, vs]) => { const e = $(`form[data-form="${f}"]`, app); if (e) vs.forEach(([k, val]) => { if (e.elements[k]) e.elements[k].value = val; }); }); if (foc) $(`form [name="${foc}"]`, app)?.focus({ preventScroll: true }); scrollTo(0, y); }
  else { scrollTo(0, v === 'messages' && x && x !== 'all' && S.chatWith === x ? 1e6 : 0); if (key === '#menu' && !wide.matches && shown !== key) $('.now')?.scrollIntoView({ block: 'center' }); shown = key; }
}

// ---------- dialogs
const dlg = $('#dlg');
function ask(title, body, save, o = {}) {
  dlg.innerHTML = `<button class="x" data-close aria-label="${t('Close', 'Cerrar')}">×</button><h2>${esc(title)}</h2><form method="dialog">${body}<p class="err" role="alert"></p>${save ? `<div class="foot"><button class="btn main">${esc(o.label || t('Save', 'Guardar'))}</button>${o.extra || ''}</div>` : o.extra ? `<div class="foot">${o.extra}</div>` : ''}</form>`;
  const f = $('form', dlg);
  f.onsubmit = async (e) => { e.preventDefault(); if (!save) return; const b = $('.foot .main', f); b.disabled = true; try { const m = await save(new FormData(f), f); dlg.close(); await load(); render(); if (m) toast(m); } catch (x) { $('.err', f).textContent = say(x.message); b.disabled = false; } };
  if (!dlg.open) dlg.showModal();
  return f;
}
const opt = (v, l, s) => `<option value="${esc(v)}" ${s ? 'selected' : ''}>${esc(l)}</option>`;
const people = (sel) => crew([sel]).map((p) => opt(p.id, p.name, p.id === sel)).join('');

function outForm() {
  ask(t('I’ll be out', 'No estaré'), `${S.me.admin ? `<label>${t('Who', 'Quién')}<select name="staff">${people(S.me.id)}</select></label>` : ''}<div class="two"><label>${t('First day out', 'Primer día')}<input type="date" name="from" required value="${schoolDay()}"></label><label>${t('Last day out', 'Último día')}<input type="date" name="to" required value="${schoolDay()}"></label></div><label>${t('Note for the team', 'Nota para el equipo')} <span class="hint">${t('optional', 'opcional')}</span><textarea name="note" rows="2" maxlength="300"></textarea></label><p class="outsum" aria-live="polite"></p><p class="hint" style="margin-top:8px">${t('You’ll be taken off kitchen duties on these days, and your classes will show as needing cover.', 'Se te quitará de los turnos de cocina esos días y tus clases aparecerán como pendientes de cubrir.')}</p>`,
    async (f) => { const v = Object.fromEntries(f); await api('out', v); return t(`Saved: out ${outRange(v.from, v.to)}.`, `Guardado: fuera ${outRange(v.from, v.to)}.`); });
  const a = dlg.querySelector('[name=from]'), b = dlg.querySelector('[name=to]'), sum = dlg.querySelector('.outsum');
  // Show the whole range before saving, so a wrong first or last day is easy to spot (Xan, Dec 20).
  const upd = () => { if (a.value && b.value && b.value < a.value) b.value = a.value; if (!a.value || !b.value) { sum.textContent = ''; return; } let n = 0; for (let d = a.value; d <= b.value; d = add(d, 1)) if (dow(d) < 5) n++; sum.textContent = t(`Out ${outRange(a.value, b.value)} · ${n} weekday${n === 1 ? "" : "s"}`, `Fuera ${outRange(a.value, b.value)} · ${n} día${n === 1 ? "" : "s"} entre semana`); };
  a.oninput = a.onchange = b.oninput = b.onchange = upd; upd();
}
function addKidForm() {
  const d = S.date, sat = dow(d) === 5;
  const f = ask(t('Add a child', 'Agregar un niño'), `<label>${t('Child’s full name', 'Nombre completo')}<input name="name" list="kl" autocomplete="off" maxlength="120" required><datalist id="kl">${[...S.d.roster.kids].sort(byName).map((k) => `<option value="${esc(k.name)}">`).join('')}</datalist></label><p class="hint" id="found"></p>
  <div id="newkid"><label ${sat ? 'hidden' : ''}>${t('Age group', 'Grupo de edad')}<select name="group">${opt('', t('Choose', 'Elegir'))}${['1–5', '6–9', '10–13'].map((g) => opt(g, g)).join('')}</select></label><label>${t('Allergies', 'Alergias')}<input name="allergies" maxlength="300" placeholder="${t('Write “none” if the family confirmed there are none', 'Escribe “none” si la familia confirmó que no hay')}"></label><label ${sat ? 'hidden' : ''}>${t('Lunch', 'Almuerzo')}<select name="lunch">${opt('', t('Not sure', 'No sé'))}${opt('y', t('School lunch', 'Almuerzo de la escuela'))}${opt('n', t('No school lunch', 'Sin almuerzo de la escuela'))}</select></label><label>${t('Medical info', 'Información médica')} <span class="hint">${t('if any', 'si hay')}</span><input name="medical" maxlength="300"></label><div class="two"><label>${t('Parent’s name', 'Madre o padre')}<input name="parent" maxlength="120"></label><label>${t('Parent’s phone', 'Teléfono')}<input name="phone" type="tel" maxlength="30" placeholder="+506"></label></div></div>
  <fieldset><legend>${t('When are they coming?', '¿Cuándo viene?')}</legend><label class="ck"><input type="radio" name="when" value="one" checked>${t('Only', 'Solo el')} ${long(d)}</label>${sat ? '' : `<label class="ck"><input type="radio" name="when" value="more">${t('More days', 'Más días')}</label>`}</fieldset>
  <div id="more" hidden><div class="two"><label>${t('First day', 'Primer día')}<input type="date" name="from" value="${d}"></label><label>${t('Last day', 'Último día')}<input type="date" name="to" value="${add(monday(d), 4) < d ? d : add(monday(d), 4)}"></label></div><fieldset><legend>${t('Days', 'Días')}</legend><div class="cks">${[0, 1, 2, 3, 4].map((i) => `<label class="ck"><input type="checkbox" name="wd" value="${i}" ${i === dow(d) ? 'checked' : ''}>${DAYS()[i]}</label>`).join('')}</div></fieldset></div>
  <label>${t('Note', 'Nota')} <span class="hint">${t('optional', 'opcional')}</span><input name="note" maxlength="300"></label>`,
  async (x) => {
    const r = S.d.roster.kids.find((k) => norm(k.name) === norm(x.get('name'))), more = x.get('when') === 'more', l = x.get('lunch');
    if (!more && kidsOn(d).known.some((k) => norm(k.name) === norm(x.get('name')))) throw new Error('onlist');
    const al = (x.get('allergies') || '').trim();
    await api('addKid', { name: r ? r.name : x.get('name'), ref: r ? r.id : '', group: r ? r.group : x.get('group'), allergies: /^(none|no|ninguna?|nada)\.?$/i.test(al) ? 'none' : al, lunch: l === 'y' ? true : l === 'n' ? false : null, note: x.get('note'), medical: x.get('medical'), parent: x.get('parent'), phone: x.get('phone'), from: more ? x.get('from') : d, to: more ? x.get('to') : d, wd: more ? x.getAll('wd').map(Number) : [dow(d)] });
    return t(`${x.get('name')} is on the list.`, `${x.get('name')} ya está en la lista.`);
  }, { label: t('Add child', 'Agregar') });
  const nm = f.elements.name;
  nm.oninput = () => { const r = S.d.roster.kids.find((k) => norm(k.name) === norm(nm.value)), on = r && kidsOn(d).known.some((k) => k.id === r.id); $('#newkid', f).hidden = !!r; $('#found', f).textContent = on ? t('Already on the list for this day.', 'Ya está en la lista de este día.') : r ? t('Already enrolled. This adds an extra day for them.', 'Ya tiene inscripción. Esto le agrega un día extra.') : ''; };
  f.onchange = () => { $('#more', f).hidden = f.elements.when.value !== 'more'; };
}
function kidInfo(id) {
  const { known, ask: a } = kidsOn(S.date), k = [...known, ...a].find((x) => x.id === id); if (!k) return;
  const m = mark(k, S.date), ad = k.added || k.extra, row = (l, v) => (v ? `<dt>${l}</dt><dd>${v}</dd>` : '');
  ask(k.name, k.harmony ? `<dl>${row(t('Spots booked', 'Cupos reservados'), k.spots)}${row(t('Their note', 'Su nota'), esc(k.note))}${row(t('Photos', 'Fotos'), { yes: t('Yes, allowed', 'Sí, permitidas'), no: t('No photos', 'Sin fotos') }[k.photos] || t('Not answered', 'Sin respuesta'))}${row(t('Outings', 'Salidas'), { yes: t('Yes, allowed', 'Sí, permitidas'), no: t('Not allowed', 'No permitidas') }[k.outings] || t('Not answered', 'Sin respuesta'))}${m ? row(t('Marked by', 'Marcado por'), `${esc(P(m.by).name)}, ${at(m.at)}`) : ''}</dl>`
  : `<dl>${row(t('Age group', 'Grupo'), esc(k.group ? grpName(k.group) + (k.age != null ? ` (${k.age})` : '') : ''))}${k.birthday ? row(t('Birthday', 'Cumpleaños'), esc(cap(fmt(k.birthday, { month: 'long', day: 'numeric' })))) : ''}${row(t('Allergies', 'Alergias'), (k.allergies && k.allergies !== 'none' ? `<span class="al">${esc(k.allergies)}</span>` : allergy(k)) || t('None listed by the family', 'La familia no indicó ninguna'))}${row(t('Medical', 'Información médica'), (k.medical && k.medical !== 'none' ? `<span class="al">${esc(k.medical)}</span>` : '') || (k.medical === 'none' ? t('None listed by the family', 'La familia no indicó nada') : t('No medical info on file', 'Sin información médica')))}${row(t('Parents', 'Madre, padre o encargado'), (k.parents || []).map(parentLine).join('<br>') || t('No phone on file', 'Sin teléfono'))}${row(t('Siblings', 'Hermanos'), (k.siblings || []).map(esc).join(', ') || t('None listed', 'Ninguno indicado'))}${row(t('Weeks enrolled', 'Semanas de inscripción'), weeksText(k))}${row(t('Diet', 'Dieta'), esc(k.diet))}${row(t('Lunch', 'Almuerzo'), k.lunch === true ? t('School lunch', 'Almuerzo de la escuela') : k.lunch === false ? t('No school lunch', 'Sin almuerzo de la escuela') : t('Not known', 'No se sabe'))}${row(t('Days', 'Días'), k.wd ? k.wd.map((w) => DAYS()[w]).join(', ') : t('Not confirmed', 'Sin confirmar'))}${k.first ? row(t('Stay', 'Estadía'), `${md(k.first)} – ${k.last ? md(k.last) : t('last day not given', 'último día no indicado')}`) : ''}${row(t('Note', 'Nota'), esc(k.note || (k.extra || {}).note))}${ad ? row(t('Added by', 'Agregado por'), `${esc(P(ad.by).name)}, ${at(ad.at)}`) : ''}${m ? row(t('Marked by', 'Marcado por'), `${esc(P(m.by).name)}, ${at(m.at)}`) : ''}</dl>`,
  null, { extra: (k.harmony || k.also ? '' : `<button type="button" class="btn" data-lunch="${k.lunch === false ? 'y' : 'n'}" data-id="${esc(k.id)}">${k.lunch === false ? t('Change to school lunch', 'Cambiar a almuerzo de la escuela') : t('Change to no school lunch', 'Cambiar a sin almuerzo')}</button>`) + (ad && (ad.by === S.me.id || S.me.admin) ? `<button type="button" class="btn warn" data-rmkid="${ad.id}">${t('Remove from list', 'Quitar de la lista')}</button>` : '') });
}
function itemForm(id, d) {
  const i = items(d).find((x) => x.id === id) || { staff: [], title: '', es: '', note: '', noteEs: '', from: '', to: '' }, es = lang === 'es';
  const F = (en, sp, l1, l2) => { const a = `<label>${l1}<input name="${es ? sp : en}" maxlength="300" value="${esc(i[es ? sp : en])}"></label>`, b = `<label>${l2} <span class="hint">${t('optional', 'opcional')}</span><input name="${es ? en : sp}" maxlength="300" value="${esc(i[es ? en : sp])}"></label>`; return a + b; };
  ask(id ? t('Edit class', 'Editar clase') : t('Add to schedule', 'Agregar al horario'), `<p class="mute">${long(d)}</p><div class="two"><label>${t('Starts', 'Empieza')}<input type="time" name="from" value="${i.from}" required></label><label>${t('Ends', 'Termina')}<input type="time" name="to" value="${i.to}"></label></div>${F('title', 'es', t('Class or activity', 'Clase o actividad'), t('In Spanish', 'En inglés'))}<fieldset><legend>${t('Teachers', 'Docentes')}</legend><div class="cks">${crew(i.staff).map((p) => `<label class="ck"><input type="checkbox" name="staff" value="${p.id}" ${i.staff.includes(p.id) ? 'checked' : ''}>${esc(p.name)}</label>`).join('')}</div></fieldset>${F('note', 'noteEs', t('Note', 'Nota'), t('Note in Spanish', 'Nota en inglés'))}`,
  async (f) => { await api('saveItem', { date: d, item: { id: id || '', ...Object.fromEntries(f), staff: f.getAll('staff') } }); return t('Schedule saved.', 'Horario guardado.'); }, { extra: id ? `<button type="button" class="btn warn" data-rmitem="${id}" data-d="${d}">${t('Remove', 'Quitar')}</button>` : '' });
}
function eventForm(id, d) {
  const e = (S.d.events || []).find((x) => x.id === id) || { date: d, from: '', to: '', title: '', note: '' }, mine = id && (e.by === S.me.id || S.me.admin);
  ask(id ? e.title : t('Add event', 'Agregar evento'), `<label>${t('What', 'Qué')}<input name="title" maxlength="120" required value="${esc(e.title)}" placeholder="${t('Ceremony, outing, visit…', 'Ceremonia, salida, visita…')}"></label><label>${t('Date', 'Fecha')}<input type="date" name="date" required value="${e.date}"></label><div class="two"><label>${t('Starts', 'Empieza')} <span class="hint">${t('optional', 'opcional')}</span><input type="time" name="from" value="${e.from}"></label><label>${t('Ends', 'Termina')}<input type="time" name="to" value="${e.to}"></label></div><label>${t('Note', 'Nota')} <span class="hint">${t('optional', 'opcional')}</span><textarea name="note" rows="2" maxlength="300">${esc(e.note)}</textarea></label>${id ? `<p class="hint" style="margin-top:10px">${t('Added by', 'Agregado por')} ${esc(P(e.by).name)}</p>` : `<label class="ck" style="margin-top:12px"><input type="checkbox" name="notify" checked>${t('Notify the team', 'Avisar al equipo')}</label>`}`,
  async (f) => { await api('event', { id: id || '', date: f.get('date'), from: f.get('from'), to: f.get('to'), title: f.get('title'), note: f.get('note'), notify: !!f.get('notify') }); return id ? t('Event saved.', 'Evento guardado.') : t('Event added.', 'Evento agregado.'); },
  { extra: mine ? `<button type="button" class="btn warn" data-rmev="${id}">${t('Remove', 'Quitar')}</button>` : '' });
}
function menuForm(d) {
  const m = S.d.menu[dow(d)], wd = fmt(d, { weekday: 'long' }), F = (n, l) => `<label>${l}<textarea name="${n}" rows="2" maxlength="200">${esc(m[n])}</textarea></label>`;
  ask(t('Menu for ', 'Menú del ') + wd, `${F('snack', t('Snack, English', 'Merienda, inglés'))}${F('snackEs', t('Snack, Spanish', 'Merienda, español'))}${F('lunch', t('Lunch, English', 'Almuerzo, inglés'))}${F('lunchEs', t('Lunch, Spanish', 'Almuerzo, español'))}<fieldset><label class="ck"><input type="radio" name="every" value="" checked>${t('Only ', 'Solo el ')}${md(d)}</label><label class="ck"><input type="radio" name="every" value="1">${everyDay(d)}</label></fieldset>`,
  async (f) => { await api('menu', { date: d, ...Object.fromEntries(f), every: !!f.get('every') }); return t('Menu saved.', 'Menú guardado.'); });
}
const everyDay = (d) => { const w = fmt(d, { weekday: 'long' }); return t(`Every ${w} from now on`, `Todos los ${w} desde ahora`); };
function dutyForm(m, d) {
  const was = duty(d)[m] || [];
  ask(MEAL[m](), `<p class="mute">${long(d)}</p><fieldset><legend>${t('Who’s on duty', 'Quién tiene el turno')}</legend><div class="cks">${crew(was).map((p) => `<label class="ck"><input type="checkbox" name="staff" value="${p.id}" ${was.includes(p.id) ? 'checked' : ''}>${esc(p.name)}${isOut(p.id, d) ? ` <span class="al">${t('out', 'no estará')}</span>` : ''}</label>`).join('')}</div></fieldset><fieldset><label class="ck"><input type="radio" name="every" value="" checked>${t('Only ', 'Solo el ')}${md(d)}</label><label class="ck"><input type="radio" name="every" value="1">${everyDay(d)}</label></fieldset>`,
  async (f) => { await api('duty', { date: d, meal: m, staff: f.getAll('staff'), was, every: !!f.get('every') }); return t('Duty saved.', 'Turno guardado.'); });
}
function staffForm(id) {
  const p = id ? P(id) : { name: '', role: '', admin: false };
  ask(id ? p.name : t('Add a teacher', 'Agregar docente'), `<label>${t('First name', 'Nombre')}<input name="name" maxlength="60" required value="${esc(p.name)}"></label><label>${t('What they teach', 'Qué enseña')}<input name="role" maxlength="120" value="${esc(p.role)}"></label><label>${t('WhatsApp number', 'Número de WhatsApp')} <span class="hint">${t('optional', 'opcional')}</span><input name="phone" type="tel" maxlength="24" value="${esc(p.phone || '')}" placeholder="+506 8888 8888"></label><label class="ck" style="margin-top:14px"><input type="checkbox" name="admin" ${p.admin ? 'checked' : ''}>${t('Can manage teachers and see all sign-ups', 'Puede administrar docentes')}</label><fieldset><legend>${t('Color', 'Color')}</legend><div class="sw">${S.d.colors.map((c, i) => { const o = S.d.staff.find((x) => x.color === c && x.id !== id); return `<label style="--c:${c}"><input type="radio" name="color" value="${c}" ${p.color === c ? 'checked' : ''} aria-label="${t('Color', 'Color')} ${i + 1}${o ? ', ' + esc(o.name) : ''}"><span>${o ? esc(o.name[0]) : ''}</span></label>`; }).join('')}</div><p class="hint">${t('A letter means someone already has that color.', 'Una letra indica que alguien ya tiene ese color.')}</p></fieldset>`,
  async (f) => { await api('staffSave', { id: id || '', name: f.get('name'), role: f.get('role'), phone: f.get('phone') || '', color: f.get('color') || '', admin: !!f.get('admin') }); return id ? t('Saved.', 'Guardado.') : t('Added. They can sign in and tap their name.', 'Agregado. Ya puede entrar y tocar su nombre.'); },
  { extra: id && id !== S.me.id ? `<button type="button" class="btn warn" data-rmstaff="${id}">${t('Remove teacher', 'Quitar docente')}</button>` : '' });
}
function share() {
  const msg = t(`Hi! This is the Wild Child teachers' site: ${location.origin}\nUse the team password, then tap your name.`, `¡Hola! Este es el sitio de docentes de Wild Child: ${location.origin}\nUsa la contraseña del equipo y luego toca tu nombre.`);
  ask(t('Share the site', 'Compartir el sitio'), `<p style="margin-top:10px">${t('Send the password separately, and only to teachers.', 'Envía la contraseña por separado y solo a docentes.')}</p><label>${t('Message', 'Mensaje')}<textarea id="inv" rows="4" readonly>${esc(msg)}</textarea></label>`, null, { extra: `<a class="btn main" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${t('Send on WhatsApp', 'Enviar por WhatsApp')}</a><button type="button" class="btn" data-copy>${t('Copy', 'Copiar')}</button>` });
}
function pwForm() {
  ask(t('Change password', 'Cambiar contraseña'), `<p style="margin-top:10px">${t('Everyone else will be signed out and need the new one.', 'Se cerrará la sesión de los demás y necesitarán la nueva.')}</p><label>${t('Current password', 'Contraseña actual')}<input name="now" type="password" autocomplete="current-password" required></label><label>${t('New password', 'Contraseña nueva')} <span class="hint">${t('at least 8 characters', 'al menos 8 caracteres')}</span><input name="next" type="text" autocomplete="new-password" autocapitalize="none" spellcheck="false" maxlength="100" required></label>`, async (f) => { await api('password', Object.fromEntries(f)); return t('Password changed.', 'Contraseña cambiada.'); });
}
function pastWeeks() {
  const cur = monday(now()), start = monday([...S.d.roster.kids.map((k) => k.first), add(cur, -7)].filter((d) => d >= '2026-08-01').sort()[0] || add(cur, -7)), l = [];
  for (let m = add(cur, -7); m >= start && l.length < 60; m = add(m, -7)) l.push(m);
  ask(t('Past weeks', 'Semanas pasadas'), `<ul class="list" style="margin-top:10px">${l.map((m) => `<li><button type="button" class="row" style="border:0;background:none;text-align:left" data-go="${m}"><b>${md(m)} – ${md(add(m, 4))}${m.slice(0, 4) !== cur.slice(0, 4) ? ', ' + m.slice(0, 4) : ''}</b></button></li>`).join('')}</ul>`, null);
}
const sure = (q, label, run) => { ask(q, '', async () => run(), { label }); };

// ---------- taps
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button,[data-close]'); if (!b) return; const x = b.dataset;
  if ('close' in x) return dlg.close();
  if (x.lang) { lang = x.lang; store.setItem('wc-lang', lang); if (pushState === 'on') checkPush(); return render(); }
  if (x.iam) { const all = [...document.querySelectorAll('[data-iam]')]; if (b.disabled) return; all.forEach((e) => { e.disabled = true; }); b.textContent = t('Opening…', 'Abriendo…'); try { await api('login', { password: S.pass, id: x.iam }); S.pass = ''; S.people = null; await load(); render(); } catch (err) { const m = say(err.message); if (['wrong', 'locked', 'person'].includes(err.message)) S.people = null; render(); $('.err').textContent = m; } return; }
  if ('retry' in x) { b.disabled = true; return boot(); }
  if (x.go) { if (dlg.open) dlg.close(); return go(x.go); }
  if ('past' in x) return pastWeeks();
  if (x.sat) { S.kidsView = 'day'; location.hash = '#kids'; return go(x.sat); }
  if (x.kv) { S.kidsView = x.kv; return render(); }
  if (x.mark) {
    const d = S.date, day = ((S.d.week.marks ||= {})[d] ||= {}), was = day[x.id], status = was?.s === x.mark ? null : x.mark;
    if (status) day[x.id] = { s: status, name: x.n, by: S.me.id, at: Date.now() }; else delete day[x.id];
    seq++; render(); $(`[data-mark="${x.mark}"][data-id="${CSS.escape(x.id)}"]`)?.focus({ preventScroll: true });
    try { await api('mark', { date: d, kid: x.id, name: x.n, status }); } catch (err) { if (was) day[x.id] = was; else delete day[x.id]; toast(say(err.message)); if (S.d) render(); }
    return;
  }
  if ('addkid' in x) return addKidForm();
  if (x.kid) return kidInfo(x.kid);
  if (x.lunch) { dlg.close(); return act('lunch', { id: x.id, lunch: x.lunch === 'y' }, t('Lunch updated.', 'Almuerzo actualizado.')); }
  if (x.rmkid) return sure(t('Remove this child from the list?', '¿Quitar a este niño de la lista?'), t('Remove', 'Quitar'), () => api('removeKid', { id: x.rmkid }).then(() => t('Removed.', 'Quitado.')));
  if (x.okkid) return act('okKid', { id: x.okkid }, t('Marked done.', 'Listo.'));
  if ('sos' in x) return sosDlg();
  if ('out' in x) return outForm();
  if (x.outcancel) return sure(t('Cancel this time off?', '¿Cancelar esta ausencia?'), t('Yes, cancel it', 'Sí, cancelar'), () => api('outCancel', { id: x.outcancel }).then(() => t('Time off cancelled.', 'Ausencia cancelada.')));
  if (x.cover) return act('cover', { date: x.d, id: x.cover, for: x.for, staff: S.me.id }, t('Thank you. The team can see you’re covering.', 'Gracias. El equipo ya ve que cubres.'));
  if (x.uncover) return act('cover', { date: x.d, id: x.uncover, for: x.for, staff: null });
  if (x.take) return act('duty', { date: x.d, meal: x.take, staff: [S.me.id], add: true }, t('You’re on duty.', 'El turno es tuyo.'));
  if (x.duty) return dutyForm(x.duty, x.d);
  if (x.menu) return menuForm(x.menu);
  if (x.addev) return eventForm('', x.addev);
  if (x.ev) return eventForm(x.ev);
  if (x.rmev) return sure(t('Remove this event?', '¿Quitar este evento?'), t('Remove', 'Quitar'), () => api('eventRemove', { id: x.rmev }).then(() => t('Removed.', 'Quitado.')));
  if (x.rmitem) return sure(t('Remove this class from the schedule?', '¿Quitar esta clase del horario?'), t('Remove', 'Quitar'), () => api('removeItem', { date: x.d, id: x.rmitem }).then(() => t('Removed.', 'Quitado.')));
  if ('item' in x) return itemForm(x.item, x.d);
  if (x.copyweek) return act('copyWeek', { to: x.copyweek }, t('Schedule copied. Tap any class to change it.', 'Horario copiado. Toca una clase para cambiarla.'));
  if (x.reply) return ask(t('Reply', 'Responder'), `<label>${t('Your reply', 'Tu respuesta')}<textarea name="text" rows="3" maxlength="1500"></textarea></label>`, async (f) => { await api('post', { to: x.reply, text: f.get('text') }); }, { label: t('Reply', 'Responder') });
  if (x.rmpost) return sure(t('Delete this note?', '¿Borrar esta nota?'), t('Delete', 'Borrar'), () => api('postRemove', { id: x.rmpost }).then(() => t('Deleted.', 'Borrada.')));
  if (x.pin) return act('postPin', { id: x.pin, pin: !!x.v });
  if ('staff' in x) return staffForm(x.staff);
  if ('pushon' in x) return pushOn();
  if ('pushoff' in x) return pushOff();
  if ('share' in x) return share();
  if ('pw' in x) return pwForm();
  if (x.rmstaff) return sure(t(`Remove ${P(x.rmstaff).name}? They’ll be signed out.`, `¿Quitar a ${P(x.rmstaff).name}? Se cerrará su sesión.`), t('Remove teacher', 'Quitar docente'), () => api('staffRemove', { id: x.rmstaff }).then(() => t('Removed.', 'Quitado.')));
  if ('copy' in x) { const a = $('#inv'); try { await navigator.clipboard.writeText(a.value); } catch { a.select(); document.execCommand('copy'); } b.textContent = t('Copied', 'Copiado'); return; }
  if ('logout' in x) { S.people = null; await api('logout').catch(() => {}); S.me = S.d = null; location.hash = ''; render(); }
});
document.addEventListener('submit', async (e) => {
  const f = e.target, k = f.dataset.form; if (!k) return; e.preventDefault();
  const v = Object.fromEntries(new FormData(f)), err = $('.err', f), btn = $('button.main,button', f); if (btn.disabled) return; btn.disabled = true; if (err) err.textContent = '';
  try {
    if (k === 'guest') { await api('login', { password: S.pass, guest: v.guest }); S.pass = ''; S.people = null; await load(); render(); return; }
    if (k === 'enter') { checkPush(); S.people = (await api('enter', v)).people; S.pass = v.password; render(); }
    if (k === 'post') { await api('post', v); f.reset(); await load(); render(); toast(t('Posted.', 'Publicada.')); }
    if (k === 'phone') { await api('phone', v); await load(); render(); toast(t('Number saved.', 'Número guardado.')); }
    if (k === 'dm' && v.text.trim()) { const r = await api('dmSend', { to: f.dataset.to, text: v.text }); S.chat = r.list; S.chatWith = f.dataset.to; f.reset(); render(); scrollTo(0, 1e6); load().catch(() => {}); }
  } catch (x) { if (err) err.textContent = say(x.message); else toast(say(x.message)); }
  finally { btn.disabled = false; }
});
document.addEventListener('change', (e) => { if ('show' in e.target.dataset) $('[name=password]').type = e.target.checked ? 'text' : 'password'; });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && e.target.closest('[data-form=dm]') && matchMedia('(hover:hover)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } });
dlg.addEventListener('click', (e) => { if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); } });

async function openChat() {
  const [v, x] = route(); if (!S.me || !S.d || v !== 'messages' || !x || x === 'all' || P(x).gone) return;
  try { const r = await api('dmOpen', { with: x }); if (route()[1] !== x) return; const fresh = S.chatWith !== x || r.list.length !== S.chat.length; S.chat = r.list; S.chatWith = x; if (S.d.threads[x]) S.d.threads[x].unread = 0; if (fresh) { render(); scrollTo(0, 1e6); } } catch {}
}
addEventListener('hashchange', () => { if (route()[0] === 'week' && dow(S.date) > 4) S.date = add(monday(S.date), 4); render(); openChat(); });
wide.addEventListener('change', () => S.d && render());
const quiet = () => !document.hidden && S.me && !dlg.open;
setInterval(() => { if (quiet()) load().then(() => { if (!dlg.open) render(); }).catch(() => {}); }, 30e3);
setInterval(() => { if (quiet()) openChat(); }, 15e3);
document.addEventListener('visibilitychange', () => { if (quiet()) { load().then(() => { if (!dlg.open) render(); openChat(); }).catch(() => {}); } });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.go) { const u = new URL(e.data.go); if (u.hash) location.hash = u.hash; if (S.me) load().then(render).catch(() => {}); } });
}
async function boot() {
  if (location.hash.startsWith('#join=')) history.replaceState(null, '', '/');
  try { const { me } = await api('session'); S.stuck = false; if (me) await load(); } catch (e) { S.stuck = e.message !== 'signin'; }
  if (S.me) await checkPush();
  render(); openChat();
}
boot();
