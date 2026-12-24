// The settings of the screen that is open. Every screen has them in the same place, the button at the top, and only a manager changes them.
// kinds of lines: sw a switch, pk one of a few, mu several of a few, st a number with + and −, go a button, bf the preparation times
const SET={
 th(k){return{t:{cold:'ראשונות, כשהגיעו',hot:'עיקריות, כשהגיעו',bar:'בר, כשהגיעו'}[k],k:'st',say:()=>V.P.firing.S.th[k]+'%',step(d){const T=V.P.firing.S.th;T[k]=Math.max(5,Math.min(100,T[k]+d*5))}}},
 lim:()=>({t:'הנחה בלי אישור מנהל',k:'st',say:()=>`עד ${DB.lim}%`,step(d){DB.lim=Math.max(0,Math.min(50,DB.lim+d))}}),
 low:()=>({t:'"עומד להיגמר" מתחת ל-',k:'st',say:()=>DB.low+'%',step(d){DB.low=Math.max(10,Math.min(60,DB.low+d*5))}}),
 go:(t,b,f)=>({t,k:'go',b,run:f}),
 may:(k,t)=>({t,k:'sw',get:()=>WS.may[k],set(){WS.may[k]^=1}}),
 L:{
  waiter:()=>[['מה המלצרים רואים'],
   {t:'קטגוריות בתפריט',k:'mu',o:[...Object.values(CAT)].map(n=>[n,n]),has:v=>!WS.hid.has(v),tog(v){WS.hid.has(v)?WS.hid.delete(v):Object.values(CAT).filter(n=>!WS.hid.has(n)).length>1&&WS.hid.add(v)}},
   {t:'ברשימת ההזמנות',k:'mu',o:[['t','שולחנות'],['k','חדרי קריוקי'],['e','אולמות']],has:v=>WS.sec.has(v),tog(v){WS.sec.has(v)?WS.sec.size>1&&WS.sec.delete(v):WS.sec.add(v);V.P.waiter.S.g=''}},
   {t:'אילו שולחנות',k:'pk',o:[['0','של כולם'],['1','רק שלהם']],get:()=>String(WS.mine),set(v){WS.mine=+v}},
   {t:'המסך נפתח עם',k:'pk',o:[['l','רשימה'],['m','מפה']],get:()=>WS.v,set(v){Object.assign(V.P.waiter.S,{v:WS.v=v,at:null})}},
   {t:'מחיר על כל מנה',k:'sw',get:()=>WS.pr,set(){WS.pr^=1}},
   ['מה מותר בלי מנהל'],
   SET.may('nt','לפתוח שולחן או חדר'),SET.may('qk','הזמנה מהירה'),SET.may('ex','להוסיף מה שלא בחבילה'),SET.may('ox','מנה שלא ברשימה, במחיר שהם כותבים'),SET.may('hold','להחזיק אוכל לפני המטבח'),SET.may('bl','שירות והדפסת חשבון'),SET.may('pay','לגבות תשלום'),SET.may('mv','להעביר לשולחן אחר'),SET.may('pk','להחליף חבילה'),SET.may('cr','לבטל פריט שכבר יצא'),SET.lim(),
   SET.go('','לראות כמו מלצר',()=>{V.be('wait');Object.assign(V.P.waiter.S,{at:null,q:'',g:''});V.show('waiter',1)})],
  calendar:()=>[{t:'צבעי האולמות',k:'pk',o:[['1','פסטל'],['0','מלאים']],get:()=>String(PAS.on),set(v){PAS.on=+v}},{k:'bf'}],cleaning:()=>[{k:'bf'}],
  leads:()=>[SET.go('שלבי הפייפליין','לערוך',()=>LDS.stages()),SET.go('תגמול על סגירה','לתגמולים',()=>V.show('reward',1))],
  kitchen:()=>[['מתי הזמנה מגיעה למטבח'],SET.th('cold'),SET.th('hot')],checker:()=>[['מתי הזמנה מגיעה למטבח'],SET.th('cold'),SET.th('hot')],firing:()=>[['כמה אורחים צריכים להגיע'],SET.th('bar'),SET.th('cold'),SET.th('hot')],
  bar:()=>[SET.th('bar'),SET.low()],stock:()=>[SET.low()],
  tabs:()=>[SET.lim(),SET.go('מה מותר למלצרים','לפתוח',()=>{V.show('waiter',1);PN.open('p')})],cashier:()=>[SET.lim()],
  products:()=>[SET.lim(),SET.go('קטגוריה חדשה','להוסיף',()=>{V.show('products',1);if(!PRC.cats(V.P.products.S.k).length)V.P.products.S.k='bar';PRC.cat(V.P.products.S.k)}),SET.go('חבילות','לפתוח',()=>V.show('packages',1))],
  packages:()=>[SET.go('מוצרים ומחירים','לפתוח',()=>V.show('products',1))],
  tips:()=>[{t:'איך מחלקים טיפים',k:'pk',o:[['w','לפי שעות ותפקיד'],['h','לפי שעות בלבד']],get:()=>DB.tr.by,set(v){DB.tr.by=v}},{t:'איך משלמים',k:'pk',o:[['m','טיפים והשלמה למינימום'],['b','שכר בסיס וטיפים']],get:()=>DB.tr.pay,set(v){DB.tr.pay=v}}],
  reward:()=>[{t:'איך מתגמלים',k:'pk',o:RW.K.map(x=>[x[0],x[1]]),get:()=>RW.R.k,set(v){RW.R.k=v}},SET.go('הסכומים','לערוך',()=>{V.show('reward',1);RW.rules()})],
  clock:()=>[{t:'כפתור כניסה ויציאה במסך הראשון של העובד',k:'sw',get:()=>ATT.home,set(){ATT.home^=1}},{t:'לסמן מי שעובד יותר מ-',k:'st',say:()=>ATT.far+' שעות',step(d){ATT.far=Math.max(6,Math.min(14,ATT.far+d))}}],
  home:()=>[{t:'כפתור כניסה ויציאה לעובדים',k:'sw',get:()=>ATT.home,set(){ATT.home^=1}}],
  hostess:()=>[{t:'לשלוח לאורח שולחן ודרך אחרי סריקה',k:'sw',get:()=>SCAN.on(HERO),set(){(DB.way??={})[HERO]=!SCAN.on(HERO)}}]},
 cur:()=>(SET.L[V.now]?.()||[]),
 row(x,i){if(Array.isArray(x))return `<h3>${x[0]}</h3>`;const q=v=>`data-q="e:${i}${v!=null?','+esc(v):''}"`;
  if(x.k=='sw')return `<div class="srw"><span>${x.t}</span><button class="sw1" role="switch" ${q()} aria-checked="${!!x.get()}" aria-label="${x.t}"></button></div>`;
  if(x.k=='st')return `<div class="srw"><span>${x.t}</span><span class="stq"><button ${q(1)} aria-label="יותר, ${esc(x.t)}">+</button><b>${x.say()}</b><button ${q(-1)} aria-label="פחות, ${esc(x.t)}">−</button></span></div>`;
  if(x.k=='go')return x.t?`<div class="srw"><span>${x.t}</span><button class="b" ${q()}>${x.b}</button></div>`:`<button class="b" ${q()} style="width:100%;margin-top:1.1rem">${x.b}</button>`;
  if(x.k=='bf')return PN.buf();
  return `<div class="srb"><span>${x.t}</span><div class="wr">${x.o.map(([v,l])=>`<button ${q(v)} aria-pressed="${x.k=='mu'?x.has(v):x.get()==v}">${esc(l)}</button>`).join('')}</div></div>`},
 html(){const L=SET.cur(),i=V.now;if(!V.mgr())return '<p>את ההגדרות של המסך הזה קובע מנהל.</p>';
  const W=USR.R().filter(r=>r!='boss'||V.role=='all'),own=['login','map','home'].includes(i);
  return `${L.map(SET.row).join('')}${own?L.length?'':'<p>במסך הזה אין מה להגדיר.</p>':`<h3>מי רואה את המסך הזה</h3><div class="wr">${W.map(r=>`<button data-q="who:${r}" aria-pressed="${USR.role(r).has(i)}">${USR.rn(r)}</button>`).join('')}</div><button class="b" data-q="usr:1" style="width:100%;margin-top:.8rem">הרשאות לפי עובד</button>`}`},
 do(v,d){const m=v.match(/^(\d+)(?:,(.*))?$/s),x=SET.cur()[+m[1]],a=m[2];if(!x||!V.mgr())return;if(x.k=='go'){d.close();x.run();return 1}if(x.k=='st')x.step(+a);else if(x.k=='mu')x.tog(a);else x.set(a)}};
