const $ = (s, r = document) => r.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], DATES = ['Jan 4 and 11', 'Jan 5 and 12', 'Jan 6 and 13', 'Jan 7 and 14', 'Jan 8'], SLOTS = ['9:00–10:30', '11:00–12:30', '1:00–2:30'];
const COL = { john: '#701A35', ruben: '#25318D', alexandra: '#7A2A8C', dunnia: '#5C6600', mitch: '#0077A3', fabi: '#CF1F78', daniel: '#6B4423', ben: '#C0262D', tefi: '#0F766E', diana: '#B35900', flor: '#2C7A2E', noah: '#6D5BD0' }, MORE = ['#1F4E79', '#4A5568', '#8A3FA0', '#00695C', '#7A3E00', '#3F3F8F'];
const color = (t) => { const k = t.toLowerCase().split(/[ ,(]/)[0]; return COL[k] || (k ? MORE[[...k].reduce((a, c) => a + c.charCodeAt(0), 0) % MORE.length] : '#4A5568'); };
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const h = new URLSearchParams(location.hash.slice(1)), key = h.get('k') || store.get('plan-key') || '';
if (h.get('k')) store.set('plan-key', key);
const me = $('#me'); me.value = h.get('me') === 'xan' ? 'Xan' : store.get('plan-me') || 'Lili';
const say = (t) => { $('#msg').textContent = t; };
let D = null, drafts = {}, busy = 0;
async function api(op, b = {}) {
  const r = await fetch('/api/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, key, by: me.value, ...b }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'server'); return j;
}
async function act(op, b, done = 'Saved') {
  busy++; say('Saving…');
  try { D = await api(op, b); say(done); draw(); return true; }
  catch (e) { say(e.message === 'gone' ? 'Someone just removed that class. Nothing was saved.' : 'Not saved. Check your connection and try again.'); return false; }
  finally { busy--; }
}
const when = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function draw() {
  $('#send').hidden = me.value !== 'Lili';
  const keep = document.activeElement?.id, a = document.activeElement?.selectionStart;
  $('#m').innerHTML = `<h1>January schedule</h1>
  <p class="lead">Draft for January 4–14. Tap any class to change it, move it or leave a note. Families and teachers can't see this page.</p>
  <p class="lead"><b>Noah</b> is there every day, 9:00–2:30: transitions all day, French and academics support 9:00–12:00.</p>
  <div class="week">${DAYS.map((d, i) => `<div class="day"><h2>${d}<small>${DATES[i]}</small></h2>${SLOTS.map((s, j) => {
    const L = D.items.filter((x) => x.day === i && x.slot === j);
    return `<div class="slot"><p>${s}<button class="plus" data-add="${i},${j}" aria-label="Add a class on ${d} at ${s}">+ Add</button></p>${L.map((x) => `<button class="cls" data-id="${esc(x.id)}" style="background:${color(x.teacher)}"><b>${esc(x.title)}</b>${esc(x.teacher || 'No teacher yet')}${x.time && x.time !== s ? `<br>${esc(x.time)}` : ''}${x.sure ? '' : '<br>To confirm'}${x.note ? `<i>${esc(x.note)}</i>` : ''}</button>`).join('') || '<div class="open">Open: no class yet</div>'}</div>${['<p class="eat">10:30 Snack</p>', '<p class="eat">12:30 Organic lunch</p>', ''][j]}`; }).join('')}</div>`).join('')}</div>
  <section class="box"><h2>Questions for Lili</h2>${D.questions.map((q) => `<div class="q"><label for="${esc(q.id)}">${esc(q.q)}</label><textarea id="${esc(q.id)}" data-q="${esc(q.id)}" maxlength="600" placeholder="Your answer">${esc(drafts[q.id] ?? q.a)}</textarea></div>`).join('')}</section>
  <section class="box"><h2>Leave a note</h2><textarea id="gen" aria-label="Note" maxlength="1500" placeholder="Anything else about the schedule">${esc(drafts.gen ?? '')}</textarea><div class="row"><button class="btn" id="addnote">Add note</button></div></section>
  <section class="box"><h2>Changes so far</h2><ul class="log">${D.log.map((e) => `<li><span class="${e.undone ? 'gone' : ''}"><small>${esc(e.by)}, ${when(e.at)}</small>${esc(e.text)}</span>${e.undo && !e.undone ? `<button class="btn small" data-undo="${esc(e.id)}">Undo</button>` : ''}</li>`).join('') || '<li>No changes yet.</li>'}</ul></section>`;
  const f = keep && document.getElementById(keep); if (f && f.matches('textarea')) { f.focus(); f.setSelectionRange(a, a); }
}
function edit(x) {
  const e = $('#ed'), opt = (L, v) => L.map((t, i) => `<option value="${i}"${i === v ? ' selected' : ''}>${t}</option>`).join('');
  e.innerHTML = `<form method="dialog"><h2>${x.id ? 'Change this class' : 'Add a class'}</h2><div class="f">
  <label>Class<input name="title" required maxlength="90" value="${esc(x.title)}"></label><label>Teacher<input name="teacher" maxlength="40" value="${esc(x.teacher)}"></label>
  <div class="two"><label>Day<select name="day">${opt(DAYS, x.day)}</select></label><label>Session<select name="slot">${opt(SLOTS, x.slot)}</select></label></div>
  <label>Exact time<input name="time" maxlength="30" value="${esc(x.time)}"></label>
  <label class="chk"><input type="checkbox" name="sure"${x.sure ? ' checked' : ''}>Teacher has confirmed</label>
  <label>Note<textarea name="note" maxlength="600">${esc(x.note)}</textarea></label></div>
  <div class="row"><button class="btn main" value="save">Save</button><button class="btn" type="button" data-x>Cancel</button>${x.id ? '<button class="btn warn" type="button" data-rm>Remove class</button>' : ''}</div></form>`;
  const F = $('form', e);
  F.slot.onchange = () => { if (!F.time.value || SLOTS.includes(F.time.value)) F.time.value = SLOTS[F.slot.value]; };
  $('[data-x]', e).onclick = () => e.close();
  const rm = $('[data-rm]', e); if (rm) rm.onclick = async () => { if (await act('remove', { id: x.id }, 'Removed. You can undo it below.')) e.close(); };
  F.onsubmit = async (ev) => { ev.preventDefault(); if (await act('save', { item: { id: x.id, title: F.title.value, teacher: F.teacher.value, day: +F.day.value, slot: +F.slot.value, time: F.time.value, sure: F.sure.checked, note: F.note.value } })) e.close(); };
  e.showModal();
}
$('#m').addEventListener('click', async (ev) => {
  const t = ev.target.closest('button'); if (!t) return;
  if (t.dataset.id) { const x = D.items.find((i) => i.id === t.dataset.id); if (x) edit(x); }
  else if (t.dataset.add) { const [day, slot] = t.dataset.add.split(',').map(Number); edit({ title: '', teacher: '', day, slot, time: SLOTS[slot], sure: false, note: '' }); }
  else if (t.dataset.undo) act('undo', { id: t.dataset.undo }, 'Undone');
  else if (t.id === 'addnote') addNote();
});
async function addNote() { const text = $('#gen').value.trim(); if (!text) { say('Write a note first'); return true; } const old = drafts.gen; delete drafts.gen; $('#gen').blur(); if (await act('note', { text }, 'Note added')) return true; drafts.gen = old ?? text; return false; }
$('#m').addEventListener('input', (ev) => { if (ev.target.matches('textarea')) drafts[ev.target.id] = ev.target.value; });
async function answer(id, text) { const ok = await act('answer', { id, text }, 'Answer saved'); if (ok && drafts[id] === text) { delete drafts[id]; } return ok; }
$('#m').addEventListener('change', (ev) => { const q = ev.target.dataset.q; if (q) answer(q, ev.target.value); });
$('#send').onclick = async () => {
  for (const id of Object.keys(drafts)) if (id !== 'gen' && !(await answer(id, drafts[id]))) return;
  if ((drafts.gen || '').trim() && !(await addNote())) return;
  if (!(await act('send', {}, 'Sent. '))) return;
  const a = document.createElement('a'); a.href = `https://wa.me/?text=${encodeURIComponent('I made changes to the January schedule draft. Can you take a look?')}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Tell Xan on WhatsApp too'; $('#msg').append(a);
};
me.onchange = () => { store.set('plan-me', me.value); if (D) draw(); };
const boot = async () => { try { D = await api('load'); draw(); } catch (e) { $('#m').innerHTML = `<h1>January schedule</h1><p class="lead">${e.message === 'link' ? 'This link is incomplete. Open the full link Xan sent you.' : 'The page couldn’t load. Check your connection and reload.'}</p>`; } };
boot();
// Pick up the other person's changes, but never while someone is typing or has a class open.
setInterval(async () => { if (!D || busy || $('#ed').open || document.hidden || document.activeElement?.matches('textarea')) return; try { const n = await api('load'); if (!busy && !$('#ed').open && JSON.stringify(n) !== JSON.stringify(D)) { D = n; draw(); } } catch {} }, 20000);
