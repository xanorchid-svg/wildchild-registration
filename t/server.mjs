// Local stand-in for Vercel: static files + /api/do, plus a fake kids' list with made-up names.
import crypto from 'node:crypto'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const PORT = 4173;
process.env.DATA_DIR ||= '/tmp/wct-data'; process.env.SESSION_SECRET = 'x'.repeat(40); process.env.TEAM_PASSWORD_HASH = (()=>{const a='ab';return a+':'+crypto.scryptSync('Test-Password9',a,32).toString('hex')})(); process.env.ROSTER_URL = `http://localhost:${PORT}/fake`; process.env.ROSTER_KEY = 'k';
const k = (id, name, group, wd, x = {}) => ({ id, name, group, age: null, wd, days: wd ? String(wd.length) : '3', off: [], first: '2026-11-02', last: '2027-03-19', allergies: '', diet: '', lunch: null, medical: '', parents: [{name:'Parent Example',phone:'+50688880000'}], siblings: [], ...x });
const A = [0,1,2,3,4], F = { updated: new Date(Date.now()-5*36e5).toISOString(), kids: [k('1','Luna Testerson','1–5',A,{allergies:'none',lunch:true,birthday:'2022-'+new Intl.DateTimeFormat('en-CA',{timeZone:'America/Costa_Rica'}).format(new Date()).slice(5)}),k('2','Mateo Samplez','1–5',[0,2,4]),k('3','Olive Example','1–5',A,{birthday:'2021-12-21',allergies:'Peanuts and cashews',medical:'Carries an EpiPen',siblings:['Wren Placeholder'],lunch:true}),k('4','Teo Demo','1–5',[1,2,3],{lunch:false,allergies:'none'}),k('5','Wren Placeholder','6–9',A,{lunch:true,allergies:'none',diet:'Vegetarian'}),k('6','Kai Mockley','6–9',A,{last:'2026-12-18',allergies:'none',lunch:true}),k('7','Sol Fakerman','6–9',[0,2,4],{allergies:'none'}),k('8','Nico Sampleton','6–9',A,{first:'2026-12-17',allergies:'Penicillin',lunch:true}),k('9','Indie Trial','10–13',A,{allergies:'none',lunch:false}),k('10','Bruno Testa','10–13',[1,3],{allergies:'none',lunch:true}),k('11','Maya Pretend','10–13',A,{allergies:'none',lunch:true}),k('12','Zoe Unknown','6–9',null)] };
process.env.HARMONY_COPY = JSON.stringify({ updated: '2026-12-17T16:10:00Z', list: [{id:'hb-1',date:'2026-12-19',name:'Pat Example',spots:1,paid:true,note:'',photos:'no',outings:'yes'},{id:'hb-2',date:'2026-12-19',name:'Sam Sample',spots:3,paid:false,note:'Signing up all three of my kids',photos:'',outings:''}] });
process.env.CRON_SECRET = 'cron-test'; process.env.LUNCH_FIXES = '{"luna testerson":false}'; process.env.FIRST_ABSENCES = JSON.stringify({ key: 'k1', list: [{ id: 'o-a', staff: 'flor', from: '2027-02-01', to: '2027-02-12', note: '', by: 'alexandra', at: 1 }], duties: [{ date: '2027-01-06', role: 'prep', staff: ['flor'] }, { date: '2027-01-06', role: 'snack', staff: ['tefi'], add: true }] });
const { default: daily } = await import('../api/daily.js');
const { default: h } = await import('../api/do.js');
const { default: plan } = await import('../api/plan.js');
const T = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.svg':'image/svg+xml' };
const csp = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url))).headers[0].headers.find(x=>x.key.startsWith('Content')).value;
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/fake') { s.setHeader('content-type','application/json'); return s.end(JSON.stringify(F)); }
  if (u.pathname === '/api/daily') { s.status = (c) => { s.statusCode = c; return s; }; s.json = (j) => { s.setHeader('content-type','application/json'); s.end(JSON.stringify(j)); }; return daily(q, s); }
  if (u.pathname === '/api/do' || u.pathname === '/api/plan') { let b=''; for await (const c of q) b+=c; try { q.body = JSON.parse(b); } catch {} s.status = (c) => { s.statusCode = c; return s; }; s.json = (j) => { s.setHeader('content-type','application/json'); s.end(JSON.stringify(j)); }; return (u.pathname === '/api/plan' ? plan : h)(q, s); }
  const f = path.join('public', u.pathname === '/' ? 'index.html' : path.normalize(u.pathname));
  if (!fs.existsSync(f)) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream'); s.setHeader('Content-Security-Policy', csp); s.end(fs.readFileSync(f));
}).listen(PORT, () => console.log('up'));
