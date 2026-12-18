const B='http://localhost:4173/api/do'; let ck='';
const c=async(op,b={})=>{const r=await fetch(B,{method:'POST',headers:{'content-type':'application/json',cookie:ck},body:JSON.stringify({op,...b})});const s=r.headers.get('set-cookie');if(s)ck=s.split(';')[0];return[r.status,await r.json()]};
await c('login',{password:'NewPassword1',id:'karen'}); console.log(await c('pushOn',{sub:{endpoint:'https://evil.com/x',keys:{p256dh:'a',auth:'b'}}}));
