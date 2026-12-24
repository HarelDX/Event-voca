// The whole system on one screen: the road of an event, then every screen by who uses it
// screens that open inside another screen, so the gallery shows them too. [name, screen it belongs to, how to open it]
const click=(id,q)=>[...V.P[id].root.querySelectorAll(q)].find(b=>b.offsetWidth)?.click(),INS=[
['week','יומן, שבוע','calendar',()=>{V.show('calendar',1);click('calendar','[data-z="w"],[data-p="w"]')}],
['month','יומן, חודש','calendar',()=>{V.show('calendar',1);click('calendar','[data-z="m"],[data-p="m"]')}],
['steps','מדרגות מכירה','reward',()=>{RW.R.k='t';Object.assign(V.P.reward.S,{o:0,i:null});V.show('reward',1);RW.rules()}],
['mine','התגמולים שלי','reward',()=>{Object.assign(V.P.reward.S,{o:0,i:0,m:12});V.show('reward',1)}],
['pcost','עלויות','profit',()=>PL.at('c')],
['pstaff','דוח עלות עובדים','profit',()=>PL.at('w')],
['pcalc','מחשבון רווח','profit',()=>PL.at('x')],
['split','לפצל תשלום','cashier',()=>{const t=DB.tabs.find(t=>!t.kb&&t.L.length)||DB.tabs[0];Object.assign(V.P.cashier.S,{tab:t?.id||null,dt:null,lt:0,ls:0,a:1});V.show('cashier',1);SPLIT(owes(V.P.cashier.S));document.querySelector('#sheet [data-v="it"]')?.click()}],
['mycon','החוזה אצל הלקוח','client',()=>{V.asClient({});V.P.client.S.m='ct';V.show('client',1)}],
['slip','חשבון מודפס','tabs',()=>{const t=DB.tabs.find(t=>t.r==-1&&t.L.length)||DB.tabs[0];Object.assign(V.P.tabs.S,{id:t.id,v:'o'});V.show('tabs',1);SLIP(t)}],
['pinv','חשבוניות','profit',()=>PL.at('i')],
['ivs','לצלם חשבונית','profit',()=>{PL.at('i');INV.form(INV.demo(0),'scan')}],
['kpt','מטבח, חלק מוכן','kitchen',()=>{V.show('kitchen',1);const c=CHK.all().find(c=>c.big&&c.L.some(l=>l.r<l.q));if(c)NUMP(c,c.L.findIndex(l=>l.r<l.q))}],
['find','חיפוש בכל המערכת','contacts',()=>{V.show('contacts',1);FIND.open('כהן')}],
['stg','עריכת הפייפליין','leads',()=>{V.show('leads',1);LDS.stages()}],
['npk','בונים חבילה','packages',()=>{V.show('packages',1);PRC.pk(-1)}],
['ngp','חבילה לבר ולקריוקי','packages',()=>{V.show('packages',1);PRC.gp('m')}],
['wset','מה המלצרים רואים','waiter',()=>{V.show('waiter',1);PN.open('p')}],
['uone','הרשאות של עובד','users',()=>{Object.assign(V.P.users.S,{v:'u',u:'ליאת',o:'לקוחות ומכירות'});V.show('users',1)}],
['cpad','שעון עם קוד','clock',()=>{V.show('clock',1);ATT.pad()}],
['cme','השעון של העובד','clock',()=>{V.be('wait');V.show('clock',1);document.getElementById('toast').hidden=true}],
['hroom','כניסה לאולם אחד','hostess',()=>{Object.assign(V.P.hostess.S,{d:HERO,q:''});V.show('hostess',1)}],
['scan','סריקה','hostess',()=>{Object.assign(V.P.hostess.S,{d:null,q:''});V.show('hostess',1);SCAN.cam()}],
['shent','כניסה להופעה','hostess',()=>{Object.assign(V.P.hostess.S,{d:'h1',q:''});V.show('hostess',1)}],
['tmon','טיפים ושעות, חודש','tips',()=>{Object.assign(V.P.tips.S,{v:'h',r:'m',d:'t'});V.show('tips',1)}],
['tfix','תיקון מהדוח החודשי','tips',()=>{Object.assign(V.P.tips.S,{v:'h',r:'m',d:'t'});V.show('tips',1);const r=HRS(0,NOW.n).find(r=>r.nm=='רועי'),z=Object.values(r.d).at(-3);CLK(z.x,z.D,()=>WORKER('רועי'))}],
['stkp','משיכה מהמחסן','stock',()=>{const S=V.P.stock.S;Object.assign(S,{m:'out',w:'',q:'',C:{}});[['וודקה',4],['סודה וקולה',24]].forEach(([n,k])=>S.C[STK.L.find(x=>x.n==n).id]=k);V.show('stock',1);STK.take(S,'בר')}],
['hours','חדרים לפי שעה','rooms',()=>{V.P.rooms.S.v='h';V.show('rooms',1)}],
...[['ka','חוזה קריוקי'],['li','חוזה לקבוצה'],['ar','חוזה לאמן']].map(([k,t])=>['c'+k,t,'contract',()=>{V.P.contract.S.k=k;V.show('contract',1)}]),
['cpay','הלקוח משלם','client',()=>{V.asClient({});V.P.client.act.py(0,V.P.client.S)}],
['cdebt','לקוח עם חוב','client',()=>V.asClient({dt:'d1'})],
['hall','תצוגת אולם','waiter',()=>{Object.assign(V.P.waiter.S,{at:null,v:'m',pl:HERO,rv:1,q:''});V.show('waiter',1)}],
['hord','הזמנה באולם','waiter',()=>{const S=V.P.waiter.S,id=WTR.ev(3)?.id||HERO;S.C[id+'|12']=[{n:'פרגית בגריל',k:2,w:''},{n:'קולה',k:2,w:''},{n:'אנטריקוט',k:1,w:'מדיום',...(WTR.paid({e:evById(id)},'אנטריקוט')?{pay:1}:{})}];Object.assign(S,{at:{k:'e',id,tb:12},cat:'',sel:-1,tk:0,who:'tb'});V.show('waiter',1)}],
['new','פותחים חדש','home',()=>{V.show('home',1);NEW.open()}],
['set','סינון והגדרות','calendar',()=>{V.show('calendar',1);PN.open()}]];
// opening a screen from the gallery starts it from its usual state
const OPEN=id=>{V.end();V.user=null;const x=INS.find(x=>x[0]==id);if(x)return x[3]();if(id=='menu')V.asC=0;if(id=='client')return V.asClient({});if(id=='cashier')Object.assign(V.P.cashier.S,{lt:0,ls:1});if(id=='reward')Object.assign(V.P.reward.S,{o:0,i:null});if(id=='profit')return PL.at('s');if(id=='products')Object.assign(V.P.products.S,{k:'bar',q:''});if(id=='tabs')V.P.tabs.S.v='l';if(id=='waiter')Object.assign(V.P.waiter.S,{at:null,v:'l',g:'',q:''});if(id=='floor')Object.assign(V.P.floor.S,{k:HERO,sel:-1});if(id=='hostess')Object.assign(V.P.hostess.S,{d:null,q:''});if(id=='stock')Object.assign(V.P.stock.S,{m:'out',w:'',q:'',C:{}});if(id=='tips')Object.assign(V.P.tips.S,{v:'t',d:'y'});if(id=='rooms')V.P.rooms.S.v='n';if(id=='contract')V.P.contract.S.k='ev';V.show(id,1);if(id=='calendar')click('calendar','[data-z="d"],[data-p="d"]')};
// every screen, grouped by who uses it, each followed by what opens inside it
const PAGES=()=>{const L=V.L.filter(i=>i!='map').flatMap(i=>[[i,V.P[i].t,V.P[i].w],...INS.filter(x=>x[2]==i).map(x=>[x[0],x[1],V.P[i].w])]);return[...new Set(L.map(x=>x[2]))].flatMap(w=>L.filter(x=>x[2]==w))};
// one picture sheet per device and theme, six in a row, in this order
const SHOTS=()=>[...V.L.filter(i=>i!='map'),...INS.map(x=>x[0])],SHOT=(sheet,id)=>{const A=SHOTS(),i=A.indexOf(id),R=Math.ceil(A.length/6);return `background-image:url(shots/${sheet}.webp);background-size:600% ${R*100}%;background-position:${i%6*20}% ${(i/6|0)/(R-1)*100}%`};
V.page('map',{t:'כל המסכים',w:'התחלה',g:0,css:`.road{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.5rem}@media(max-width:1000px){.road{grid-template-columns:repeat(3,minmax(0,1fr))}}
.road button{background:var(--b);border-radius:1.3rem;padding:.7rem;min-height:7.2rem;display:flex;flex-direction:column;justify-content:space-between;font-weight:700;font-size:1.05rem;line-height:1.15}.road svg{width:2.3rem;height:2.3rem}.road button:hover{filter:saturate(1.4)}
.tp{display:flex;align-items:center;justify-content:space-between;gap:1rem}.sw2{display:flex;background:var(--surf);border-radius:1.2rem;padding:.25rem;flex:none}.sw2 button{min-height:var(--tap);padding:0 1.1rem;border-radius:1rem;font-weight:600}.sw2 [aria-pressed=true]{background:var(--ink);color:var(--bg)}
.gl{display:grid;gap:1.1rem .8rem;grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr))}.gl.d{grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr))}@media(max-width:700px){.gl.p{grid-template-columns:repeat(2,minmax(0,1fr))}}
.rv{display:grid;gap:.7rem;max-width:34rem;margin:1rem 0 .4rem}.rv .nt{background:var(--warnS);border-radius:1.1rem;padding:.7rem 1rem;min-height:var(--tap);line-height:1.3;overflow-wrap:anywhere}.rv .nt b,.rv .nt span{display:block}.gl em{position:absolute;top:.5rem;inset-inline-end:.5rem;width:1.9rem;height:1.9rem;border-radius:50%;display:grid;place-items:center;font:700 1.05rem Rubik;background:#1f7d4b;color:#fff}.gl em.no{background:#f6c544;color:#141a20}.gl button{text-align:center;display:block;position:relative}.gl i{display:block;width:100%;aspect-ratio:8/5;background-repeat:no-repeat;border-radius:1rem;box-shadow:0 0 0 1.5px var(--line);background-color:var(--surf);transition:transform .18s}.gl.p i{aspect-ratio:390/747}.gl b{display:block;margin-top:.45rem;line-height:1.2}@media(hover:hover){.gl button:hover i{transform:translateY(-.25rem);box-shadow:0 0 0 2.5px var(--pri)}}`,
s:{d:null},view(S){const R=[['leads','לקוח השאיר פרטים','ppl','sky'],['offer','הצעה ותאריך','tag','lemon'],['client','הלקוח רואה מה נשאר','ppl','mint'],['menu','בוחרים תפריט','bday','peach'],['rsvp','אורחים מאשרים','msg','rose'],['hostess','כניסה לאולם','wed','rose'],['kitchen','המטבח מכין','clock','lemon'],['checker','יוצא לשולחן','check','mint'],['cashier','תשלום','coin','lemon'],['cleaning','האולם מוכן לבא','sleep','lilac']];
 const d=S.d??=innerWidth>=1100?'d':'p',L=PAGES(),W=[...new Set(L.map(x=>x[2]))],k=document.documentElement.dataset.theme=='dark'?'k':'l';
 return `<div class="tp"><h1>כל המסכים</h1><div class="sw2"><button data-a="d" data-v="p" aria-pressed="${d=='p'}">טלפון</button><button data-a="d" data-v="d" aria-pressed="${d=='d'}">מחשב</button></div></div>${REV.top()}
 ${W.map(w=>`<h2>${w}</h2><div class="gl ${d}">${L.filter(x=>x[2]==w).map(x=>`<button data-a="o" data-v="${x[0]}"><i style="${SHOT(d+k,x[0])}"></i>${REV.S[x[0]]?`<em class="${REV.S[x[0]].s}">${REV.S[x[0]].s=='ok'?'✓':'✎'}</em>`:''}<b>${x[1]}</b></button>`).join('')}</div>`).join('')}
 <h2>הדרך של אירוע, מהפנייה ועד הפינוי</h2><div class="road">${R.map(r=>`<button data-nav="${r[0]}" style="--b:${COL[r[3]][0]}">${pic(r[2],r[3])}<span>${r[1]}</span></button>`).join('')}</div>
 <p class="mu" style="margin-top:1.5rem">דוגמה: חמישי 24 בדצמבר, השעה 20:20. השמות, הסכומים והמספרים לדוגמה בלבד.</p>`},act:{rv(){PG.to((REV.next()||PG.all()[0])[0]);REV.open();return false},d(v,S){S.d=v},o(v){PG.id=v;PG.lock=PG.paging=1;try{OPEN(v)}finally{PG.lock=0}PG.draw();return false}}});
