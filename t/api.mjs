const B='http://localhost:4173/api/do'; let n=0,f=0; const ok=(c,m)=>{n++; if(!c){f++;console.log('FAIL',m)}};
const mk=()=>{let ck='';return async(op,b={},h={})=>{const r=await fetch(B,{method:'POST',headers:{'content-type':'application/json',cookie:ck,...h},body:JSON.stringify({op,...b})});const s=r.headers.get('set-cookie');if(s)ck=s.split(';')[0];return{s:r.status,j:await r.json(),ck}}};
const x=mk(), anon=mk(), d='2026-12-17';
ok((await anon('load',{date:d})).s===401,'anon blocked'); const PW='Test-Password9'; ok((await anon('enter',{password:'nope'})).s===401,'bad pw'); ok((await anon('enter',{})).s===401,'no pw'); ok((await anon('login',{id:'lili'})).s===401,'no login without pw'); ok((await anon('enter',{password:PW})).j.people.length===19,'names after pw');
const who=async(id)=>{const u=mk(); ok((await u('login',{password:PW,id})).j.me?.id===id,'login '+id); return u}; ok((await x('login',{password:PW,id:'alexandra'})).s===200,'login'); ok((await x('login',{password:PW,id:'zzz'})).s===400,'unknown person');
const L=async(u,dd=d)=>(await u('load',{date:dd})).j; let D=await L(x);
ok(D.roster.kids.length===12,'roster'); ok(!/"(pw|pwv|seen|ver)"/.test(JSON.stringify(D)),'no secrets');
const k=await who('tefi');
D=await L(k); ok(D.harmony.list.length===2&&!('paid' in D.harmony.list[0]),'paid hidden'); ok('paid' in (await L(x)).harmony.list[0],'paid admin');
for(const[o,b]of[['password',{now:PW,next:'whatever99'}],['staffSave',{name:'Z'}],['staffRemove',{id:'lili'}],['postPin',{id:'a'}],['okKid',{id:'a'}]])ok((await k(o,b)).s===403,'admin only '+o);
// 12 marks at once from two people all survive
await Promise.all(Array.from({length:12},(_,i)=>(i%2?x:k)('mark',{date:d,kid:String(i+1),name:'n',status:'here'}))); D=await L(x); ok(Object.keys(D.week.marks[d]).length===12,'concurrent '+Object.keys(D.week.marks[d]).length);
await x('mark',{date:d,kid:'1',name:'n',status:null}); ok(!(await L(x)).week.marks[d]['1'],'unmark'); ok((await x('mark',{date:'2026-12-20',kid:'1',name:'n',status:'here'})).s===400,'sunday');
ok((await k('addKid',{name:'New Kid',group:'6–9',from:d,to:d,wd:[3],parent:'A',phone:'+506'})).s===200,'addKid'); ok((await k('addKid',{name:'New Kid',from:d,to:d,wd:[3]})).j.error==='group','group needed');
await k('out',{from:d,to:'2026-12-18',staff:'lili'}); D=await L(x); ok(D.absences.at(-1).staff==='tefi'&&!D.absences.some(a=>a.staff==='lili'),'cannot set others out'); ok(D.absences.filter(a=>a.id==='o-a').length===1,'first absences once'); await x('outCancel',{id:'o-a'}); ok(!(await L(x)).absences.some(a=>a.id==='o-a'),'stays cancelled');
const it=D.week.days[d].items.find(i=>i.title==='Academic Study Time'); ok((await x('cover',{date:d,id:it.id,for:'benjamin',staff:'alexandra'})).s===200,'cover');
const dn=await who('ben'); ok((await dn('cover',{date:d,id:it.id,for:'benjamin',staff:'ben'})).j.error==='taken','cover taken');
{ const ln=async(i)=>(await L(x)).roster.kids.find(q=>q.id===i).lunch; ok(await ln('1')===false,'lunch fix'); ok(await ln('3')===true,'others same'); await k('lunch',{id:'3',lunch:false}); await k('lunch',{id:'1',lunch:true}); ok(await ln('3')===false&&await ln('1')===true,'lunch by hand'); ok((await k('lunch',{id:'__proto__',lunch:true})).s===400,'lunch id'); }
const J=JSON.stringify, W=(await L(x)).week.duties, N=(await L(x,'2026-12-21')).week.duties;
for (const z of ['2026-12-18','2026-12-21','2026-12-23','2026-12-25']) { const u=W[z]||N[z]; ok(J(u)===J({snack:['crystal'],prep:['salvi'],lunch:['dunnia','alexandra']}),'MWF '+z+J(u)); }
for (const z of [d,'2026-12-22','2026-12-24']) { const u=W[z]||N[z]; ok(J(u)===J({lunch:['dunnia']}),'TT '+z+J(u)); }
ok(!Object.keys(W['2026-12-16']).length,'past untouched');
ok((await x('duty',{date:'2026-12-18',meal:'snack',staff:[],was:['crystal']})).s===200&&!(await L(x)).week.duties['2026-12-18'].snack&&(await L(x,'2026-12-25')).week.duties['2026-12-25'].snack[0]==='crystal','one day off');
ok((await x('duty',{date:'2026-12-22',meal:'prep',staff:['tefi','ben'],was:[],every:true})).s===200&&J((await L(x,'2026-12-29')).week.duties['2026-12-29'].prep)==='["tefi","ben"]'&&!(await L(x,'2026-12-15')).week.duties['2026-12-15'].prep,'every tuesday');
await Promise.all([k('duty',{date:'2026-12-24',meal:'lunch',staff:['tefi'],add:true}),dn('duty',{date:'2026-12-24',meal:'lunch',staff:['ben'],add:true})]); ok((await L(x,'2026-12-24')).week.duties['2026-12-24'].lunch.length===3,'two helpers at once');
const cs=(await L(x)).staff.map(p=>p.color); ok(cs.length===19&&new Set(cs).size===19,'colors unique');
ok((await x('duty',{date:d,meal:'snack',staff:'ben',was:null})).s===200,'duty old form'); ok((await k('duty',{date:d,meal:'snack',staff:'tefi',was:null})).j.error==='taken','duty race');
await x('dmSend',{to:'tefi',text:'hi'}); D=await L(k); ok(D.threads.alexandra.unread===1,'unread'); ok((await k('dmOpen',{with:'alexandra'})).j.list.length===1,'dm'); ok((await L(k)).threads.alexandra.unread===0,'read'); ok((await dn('dmOpen',{with:'alexandra'})).j.list.length===0&&!(await L(dn)).threads.karen,'private');
ok((await x('copyWeek',{to:'2026-12-21'})).s===200,'copy'); D=await L(x,'2026-12-23'); ok(D.week.days['2026-12-25'].items.length===8&&D.week.days['2026-12-24'].items.every(i=>!Object.keys(i.cover).length),'copied clean '+D.week.days['2026-12-25'].items.length); ok((await x('copyWeek',{to:'2026-12-21'})).s===409,'no overwrite');
await x('menu',{date:d,snack:'S',snackEs:'S',lunch:'L',lunchEs:'L'}); ok((await L(x)).menu[3].lunch==='L'&&(await L(x,'2026-12-24')).menu[3].lunch!=='L','menu one week');
ok((await x('post',{text:'hello'},{origin:'https://evil.com'})).s===403,'origin'); ok((await x('constructor')).s===404&&(await anon('__proto__')).s===401,'proto ops');
await x('staffRemove',{id:'ben'}); ok((await dn('load',{date:d})).s===401,'removed signed out');
{ const day='2027-01-11'; ok((await x('out',{staff:'crystal',from:day,to:day})).s===200,'crystal out'); ok((await x('out',{staff:'alexandra',from:day,to:day})).s===200,'alexandra out'); const W=(await L(x,day)).week; ok(!W.duties[day].snack&&JSON.stringify(W.away[day].snack)==='["crystal"]','out person off sole duty, flagged '+JSON.stringify(W.away)); ok(JSON.stringify(W.duties[day].lunch)==='["dunnia"]','out person dropped from shared duty '+JSON.stringify(W.duties[day].lunch)); const W2=(await L(x,'2027-01-13')).week; ok(W2.duties['2027-01-13'].lunch.includes('alexandra'),'back next day'); }
{ const g=mk(); ok((await g('login',{password:PW,guest:'x'})).j.error==='guestname','guest needs name'); const r=await g('login',{password:PW,guest:'Maria Lopez'}); ok(r.s===200&&r.j.me.guest&&r.j.me.name==='Maria Lopez (guest)','guest in'); const L0=await g('load',{date:d}); ok(L0.s===200,'guest loads'); ok((await g('dmSend',{to:'alexandra',text:'hi'})).j.error==='guest','guest no dm'); ok((await g('saveItem',{date:d,item:{title:'x'}})).j.error==='guest','guest no edit'); ok((await g('password',{now:PW,next:'Guesty1234'})).j.error==='guest','guest no pw'); ok((await g('login',{password:'nope',guest:'Maria'})).s===401,'guest needs pw'); }
{ const li=await who('lili'); ok((await li('password',{now:PW,next:'LiliTry123'})).s===403,'only alexandra changes password'); } ok((await x('password',{now:'bad',next:'NewPassword1'})).j.error==='wrongnow','needs current'); ok((await x('password',{now:PW,next:'NewPassword1'})).s===200,'change'); ok((await x('load',{date:d})).s===200,'changer stays in'); ok((await k('load',{date:d})).s===401,'others out'); ok((await anon('enter',{password:PW})).s===401&&(await anon('enter',{password:'NewPassword1'})).s===200,'new pw only');
for(let i=0;i<15;i++) await anon('enter',{password:'x'+i}); ok((await anon('enter',{password:'NewPassword1'})).j.error==='locked','lockout');
const forged=mk(); ok((await forged('load',{date:d},{cookie:'wct=lili.1.1.9999999999999.AAAA'})).s===401,'forged');
// a saved copy from the previous version is swapped once, keeping people's own changes
{ const fs=await import('node:fs'), F='/tmp/wct-data/shared.json', j=JSON.parse(fs.readFileSync(F)); delete j.rulesV; j.rules=[0,2,4].flatMap(dow=>[['prep','salvi'],['assemble','crystal'],['lunch','salvi']].map(([role,staff])=>({from:'2026-12-18',dow,role,staff}))); j.rules.push({from:'2027-01-05',dow:1,role:'prep',staff:'flor'}); fs.writeFileSync(F,JSON.stringify(j));
  const q=(await L(x,'2027-01-04')).week.duties; ok(J(q['2027-01-04'])===J({snack:['crystal'],prep:['salvi'],lunch:['dunnia','alexandra']})&&q['2027-01-05'].prep[0]==='flor','migration'); }
ok((await x('session')).j.me?.id==='alexandra','session kept'); 
ok((await x('duty',{date:'2026-12-18',meal:'lunchClean',staff:['dunnia'],was:[]})).s===200&&(await L(x)).week.duties['2026-12-18'].lunchClean[0]==='dunnia','cleanup duty');
ok((await x('pushOn',{sub:{endpoint:'https://evil.com/x',keys:{p256dh:'a',auth:'b'}}})).s===400,'push address checked'); ok((await x('pushOn',{sub:{endpoint:'https://fcm.googleapis.com/fcm/send/abc',keys:{p256dh:'a',auth:'b'}}})).s===200,'push saved');
ok((await x('dmSend',{to:'tefi',text:'with push saved'})).s===200,'dm still sends');
ok((await x('event',{date:'2026-12-22',from:'10:00',title:'Solstice ceremony'})).s===200,'event'); let E=(await L(x,'2026-12-22')).events; ok(E.length===1&&E[0].title==='Solstice ceremony','event saved');
ok((await x('event',{id:E[0].id,date:'2026-12-21',title:'Solstice ceremony',from:'09:00'})).s===200&&(await L(x,'2026-12-22')).events[0].date==='2026-12-21','event edited');
ok((await x('event',{date:'2026-12-22',title:''})).j.error==='title','event needs title');
const hd={'content-type':'application/json'}; ok((await fetch('http://localhost:4173/api/daily')).status===401,'daily locked');
const dr=await (await fetch('http://localhost:4173/api/daily',{headers:{authorization:'Bearer cron-test'}})).json(); ok(dr.sent===true&&dr.birthdays===1,'daily '+JSON.stringify(dr)); ok((await (await fetch('http://localhost:4173/api/daily',{headers:{authorization:'Bearer cron-test'}})).json()).sent==='already','daily once');
await x('eventRemove',{id:E[0].id}); ok(!(await L(x,'2026-12-22')).events.length,'event removed');
{ const q=(await L(x,'2027-01-06')).week.duties['2027-01-06']; ok(JSON.stringify(q.prep)==='["flor"]'&&JSON.stringify(q.snack)==='["crystal","tefi"]','chat duties '+JSON.stringify(q)); }
console.log(n-f+'/'+n+' passed');
