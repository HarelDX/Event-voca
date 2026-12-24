// Prices. One place where the manager sets what is sold and for how much, and one small sheet that changes the price of a single line.
// A new price touches only what is ordered from now on: whatever is already on an account, a booking or a contract keeps its own price.
DB.lim=8;DB.plog=[];
const pnum=v=>{const n=Math.round(+String(v).replace(/[^\d.]/g,''));return String(v).trim()===''||Number.isNaN(n)?null:n};
const PRC={
 K:[['bar','בר ומטבח','peach'],['add','תוספות לאירוע','rose'],['gst','מחיר לאורח','lemon'],['ka','קריוקי','lilac']],
 kind:k=>PRC.K.find(x=>x[0]==k),
 // one shape for every kind of price. set() writes the price that is charged, l is the regular price when there is a sale
 rows(){return[
  ...GOODS.filter(g=>!g.del).map(g=>({k:'bar',id:g[0],n:g[0],d:CAT[g[2]],p:g[1],l:g.l,x:g.x,u:'',o:g,at:1,nm:0})),
  ...SHOP.G.filter(g=>!g.del).map(g=>({k:'add',id:g[0],n:g[2],d:SHOP.C.find(c=>c[0]==g[1])[1],p:g[4],l:g.l,x:g.x,u:SHOP.unit(g)||'לאירוע',o:g,at:4,nm:2})),
  ...Object.keys(PQ).map(k=>({k:'gst',id:k,n:LB[k],d:'חבילת זהב, לפני מע״מ',p:PQ[k],u:'לאורח',o:PQ,at:k})),
  ...PKG.filter(p=>p[1]).map(p=>({k:'gst',id:p[0],n:`חבילת ${p[0]}`,d:p[1]<0?'כמה פחות מזהב':'כמה יותר מזהב',p:Math.abs(p[1]),sg:p[1]<0?-1:1,u:'לאורח',o:p,at:1})),
  ...RT.map(t=>({k:'ka',id:'rt'+t[0],n:'חדר, '+t[2],d:`${KR.filter((_,i)=>tier(100+i)==t).length} חדרים`,p:t[1],u:'לשעה',o:t,at:1,rt:1})),
  ...PACK.map(p=>({k:'ka',id:p.id,n:'חבילת '+p.n,d:packSay(p),p:p.p,u:p.per?'לאדם':'לחשבון',o:p,at:'p',pk:1}))]},
 say:r=>`${nis(r.p)}${r.u?' '+r.u:''}`,
 // what is already ordered is frozen at the price it was ordered for
 hold(r){const H=[];if(r.k=='bar')DB.tabs.forEach(t=>t.L.forEach(x=>{if(x.n==r.id&&x.p==null){x.p=r.p;H.push(()=>delete x.p)}}));
  if(r.rt)[...DB.kr,...DB.tabs.filter(t=>t.hr)].forEach(b=>{if(b.r>=100&&tier(b.r)==r.o&&b.rt==null){b.rt=r.p;H.push(()=>delete b.rt)}});return()=>H.forEach(f=>f())},
 set(r,p,l){const o=r.o[r.at],ol=r.o.l,un=p==r.p?()=>{}:PRC.hold(r);r.o[r.at]=p*(r.sg||1);if(l&&l>p)r.o.l=l;else if(!r.pk)delete r.o.l;const g={n:r.n,a:r.p,b:p,t:NOW.t};if(p!=r.p)DB.plog.unshift(g);
  return()=>{r.o[r.at]=o;if(ol)r.o.l=ol;else delete r.o.l;un();DB.plog=DB.plog.filter(x=>x!=g)}},
 // a new name follows the product everywhere it is written
 name(r,n){const o=r.n,go=(a,b)=>{r.o[r.nm]=b;if(r.k!='bar')return;DB.tabs.forEach(t=>{t.L.forEach(x=>{if(x.n==a)x.n=b});t.pk?.L.forEach(l=>{if(l[0]==a)l[0]=b})});PACK.forEach(p=>p.L.forEach(l=>{if(l[0]==a)l[0]=b}));const g=GR.find(x=>x[0]==a);if(g)g[0]=b};go(o,n);return()=>go(n,o)},
 edit(r){const done=()=>V.redraw();V.sheet(`<span class="tg">${PRC.kind(r.k)[1]}</span><h2>${esc(r.n)}</h2>${r.pk?`<p>${esc(r.d)}</p>`:''}
  ${r.nm!=null?`<div class="f2" style="grid-template-columns:minmax(0,1fr)"><label>שם<input id="pn" value="${esc(r.n)}" autocomplete="off"></label></div>`:''}
  <div class="f2"><label>${r.sg?r.d:'מחיר'}${r.u?', '+r.u:''}<input id="pp" inputmode="numeric" value="${r.l||r.p}" autocomplete="off"></label>${r.nm!=null?`<label>מחיר מבצע, לא חובה<input id="ps" inputmode="numeric" value="${r.l?r.p:''}" autocomplete="off"></label>`:''}</div>
  ${r.nm!=null?`<div class="wr">${[10,20,30].map(x=>`<button data-s="pc" data-v="${x}">${x}% הנחה</button>`).join('')}<button data-s="pc" data-v="0">בלי מבצע</button></div>`:''}
  <p class="sum" id="pl" role="status"></p>
  ${r.nm!=null?`<h3>אפשר להזמין?</h3><div class="wr"><button data-s="x" data-v="0" aria-pressed="${!r.x}">כן</button><button data-s="x" data-v="1" aria-pressed="${!!r.x}">אזל</button></div>`:''}
  <p class="m">${r.k=='bar'?'המחיר החדש חל על הזמנות חדשות. מה שכבר הוזמן נשאר במחיר הקודם.':r.rt?'המחיר החדש חל על הזמנות חדשות. חדרים שכבר הוזמנו נשארים במחיר הקודם.':'המחיר החדש חל על הצעות חדשות. אירועים שכבר נסגרו לא משתנים.'}</p>
  <div class="ft"><button class="b p" data-s="ok">לשמור</button>${r.pk?'<button class="b" data-s="in">מה כלול</button>':r.nm!=null?'<button class="b" data-s="del">להפסיק למכור</button>':''}<button class="b" data-s="no">ביטול</button></div>`,'',{
   pc(v){const p=pnum($('pp').value);$('ps').value=+v&&p?Math.round(p*(1-v/100)):'';live();return false},
   x(v,d){r.nx=+v;d.querySelectorAll('[data-s=x]').forEach(y=>y.setAttribute('aria-pressed',y.dataset.v==v));return false},
   no(){},in(){Object.assign(V.P.tabs.S,{v:'p',ed:r.id});V.show('tabs',1)},
   del(){r.o.del=1;done();V.toast(`${r.n} ירד מהמכירה. חשבונות פתוחים לא משתנים`,()=>delete r.o.del)},
   ok(){const l=pnum($('pp').value),s=$('ps')?pnum($('ps').value):null,n=$('pn')?.value.trim(),U=[];if(l==null||!l&&!r.sg){V.toast('חסר מחיר');return false}if(s!=null&&s>=l){V.toast('מחיר המבצע צריך להיות נמוך מהמחיר הרגיל');return false}if(n==='' ){V.toast('חסר שם');return false}
    if(n&&n!=r.n&&PRC.rows().some(y=>y.k==r.k&&y.n==n)){V.toast('כבר יש מוצר בשם הזה');return false}
    U.push(PRC.set(r,s??l,s!=null?l:0));if(n&&n!=r.n)U.push(PRC.name(r,n));if(r.nx!=null&&r.nx!=(r.x||0)){const ox=r.o.x;r.o.x=r.nx;U.push(()=>r.o.x=ox)}done();V.toast(`${n||r.n}: ${nis(s??l)}${r.nx?', אזל':''}`,()=>U.reverse().forEach(f=>f()))}});
  const live=()=>{const l=pnum($('pp').value),s=$('ps')?pnum($('ps').value):null;$('pl').textContent=l==null?'':s!=null&&s<l?`הלקוח משלם ${nis(s)} במקום ${nis(l)}`:`הלקוח משלם ${nis(l)}${r.u?' '+r.u:''}`;if(r.sg)$('pl').textContent=l==null?'':`${nis(l)} ${r.sg<0?'פחות':'יותר'} לאורח`};
  $('pp').oninput=live;if($('ps'))$('ps').oninput=live;live()},
 add(k='bar',c,t={n:'',p:''}){const C=k=='bar'?Object.entries(CAT):SHOP.C;c??=C[0][0];V.sheet(`<h2 style="margin-top:0">מוצר חדש</h2><div class="wr"><button data-s="k" data-v="bar" aria-pressed="${k=='bar'}">בר ומטבח</button><button data-s="k" data-v="add" aria-pressed="${k=='add'}">תוספת לאירוע</button></div><div class="f2"><label>שם המוצר<input id="pn" value="${esc(t.n)}" autocomplete="off"></label><label>מחיר<input id="pp" inputmode="numeric" value="${t.p}" autocomplete="off"></label></div><h3>סוג</h3><div class="wr">${C.map(x=>`<button data-s="c" data-v="${x[0]}" aria-pressed="${x[0]==c}">${x[1]}</button>`).join('')}</div>${k=='add'?`<h3>המחיר הוא</h3><div class="wr">${[['1','לאירוע'],['t','לשולחן'],['g','לאורח']].map(x=>`<button data-s="u" data-v="${x[0]}" aria-pressed="${(t.u||'1')==x[0]}">${x[1]}</button>`).join('')}</div>`:`<p class="m">${c=='f'?'ההזמנות יגיעו למטבח.':'ההזמנות יגיעו לבר.'}</p>`}<div class="ft"><button class="b p" data-s="ok">להוסיף</button><button class="b" data-s="no">ביטול</button></div>`,'',{
   k(v){PRC.add(v,null,read());return false},c(v){PRC.add(k,v,read());return false},u(v){PRC.add(k,c,{...read(),u:v});return false},no(){},
   ok(){const {n,p,u}=read(),v=pnum(p);if(!n||!v){V.toast('צריך שם ומחיר');return false}if(PRC.rows().some(y=>y.k==k&&y.n==n)||k=='bar'&&goods(n)){V.toast('כבר יש מוצר בשם הזה');return false}
    const A=k=='bar'?GOODS:SHOP.G,x=k=='bar'?[n,v,c]:['n'+Date.now(),c,n,'',v,!u||u=='1'?1:u,SH(['p','M6 11h20v17H6z',FF],['p','M4 7h24v5H4zM16 7v21M16 7c-6-6-9 0 0 0 9 0 6-6 0 0'])];A.push(x);S().k=k;V.redraw();V.toast(`${n} נוסף, ${nis(v)}`,()=>A.splice(A.indexOf(x),1))}});
  const read=()=>({n:$('pn').value.trim(),p:$('pp').value,u:t.u}),S=()=>V.P.products.S},
 // a whole list together: every price moves by the same percent and is shown before it is saved
 all(k,L){const f=()=>{const v=+$('pv').value.replace(/[^\d.-]/g,'');return Number.isFinite(v)&&v>-90&&v<200?v:0},to=(r,v)=>Math.max(1,Math.round((r.l||r.p)*(1+v/100)));V.sheet(`<span class="tg">${k}</span><h2>לשנות ${L.length} מחירים יחד</h2><div class="wr">${[5,10,-5,-10].map(x=>`<button data-s="v" data-v="${x}">${x>0?'להעלות':'להוריד'} ${Math.abs(x)}%</button>`).join('')}</div><div class="f2"><label>באחוזים. מינוס מוריד<input id="pv" inputmode="text" dir="ltr" value="5" autocomplete="off"></label></div><div id="pw" role="status"></div><p class="m">מתעגל לשקל שלם. מה שכבר הוזמן לא משתנה.</p><div class="ft"><button class="b p" data-s="ok">לעדכן הכל</button><button class="b" data-s="no">ביטול</button></div>`,'',{v(v){$('pv').value=v;live();return false},no(){},
   ok(){const v=f();if(!v){V.toast('כמה אחוזים?');return false}const U=L.map(r=>{const l=to(r,v);return r.l?PRC.set(r,Math.max(1,Math.round(r.p*(1+v/100))),l):PRC.set(r,l,0)});V.redraw();V.toast(`${L.length} מחירים ${v>0?'עלו':'ירדו'} ב-${Math.abs(v)}%`,()=>U.reverse().forEach(u=>u()))}});
  const live=()=>{const v=f();$('pw').innerHTML=L.slice(0,4).map(r=>`<div class="dl0"><span>${esc(r.n)}</span><b class="n">${nis(r.l||r.p)} ← ${nis(to(r,v))}</b></div>`).join('')+(L.length>4?`<p class="m">ועוד ${L.length-4}.</p>`:'')};$('pv').oninput=live;live()}};
const $=i=>document.getElementById(i);
// new quotes use this list. an event that was already closed keeps the price it was sold for
const PQ={...PRICE};

// The price of one line, anywhere. o: {tag,c,n,list,p,k,say,save(price,count),del}
const LPR=o=>{let k=o.k||1;const T=o.k>1;V.sheet(`<span class="tg">${esc(o.tag)}</span><h2>${esc(o.n)}</h2><p>במחירון ${nis(o.list)}${o.u?' '+o.u:''}</p><div class="f2" style="grid-template-columns:minmax(0,1fr)"><label>המחיר כאן${o.u?', '+o.u:''}<input id="lp" inputmode="numeric" value="${o.p}" autocomplete="off"></label></div><div class="wr">${[[0,'מחירון'],[10,'10% הנחה'],[20,'20%'],[50,'50%'],[100,'חינם']].map(x=>`<button data-s="pc" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>${T?`<div class="ro sp" style="margin-top:.8rem"><b>על כמה מהם?</b><div class="stp1" style="margin:0"><button data-s="k" data-v="1" aria-label="עוד אחד">+</button><b id="lk">${k}</b><button data-s="k" data-v="-1" aria-label="אחד פחות">−</button></div></div>`:''}<p class="sum" id="ll" role="status"></p><p class="m" id="lm"></p><div class="ft"><button class="b p" data-s="ok">לשמור מחיר</button>${o.del?`<button class="b" data-s="del">${o.dt||'לבטל פריט'}</button>`:''}<button class="b" data-s="no">סגירה</button></div>`,o.c,{
  pc(v){$('lp').value=Math.round(o.list*(1-v/100));live();return false},k(v){k=Math.max(1,Math.min(o.k,k+ +v));$('lk').textContent=k;live();return false},no(){},
  del(){return o.del()},
  ok(){const p=pnum($('lp').value);if(p==null){V.toast('חסר מחיר');return false}if(p==o.p&&!T)return;const run=()=>{const u=o.save(p,k);V.redraw();return u};if(need(p))return NEW.ask(o.tag,`${o.n} ב-${nis(p)} במקום ${nis(o.list)}`,run,'המחיר עודכן');const u=run();V.toast(`${o.n}: ${p?nis(p):'חינם'}`,u)}});
 const need=p=>!V.mgr()&&p!=o.list&&(p>o.list||(o.list-p)/o.list*100>DB.lim+.5),live=()=>{const p=pnum($('lp').value);$('ll').textContent=p==null?'':p<o.list?`${o.k>1?`${k} × `:''}${p?nis(p):'חינם'}, הנחה של ${nis((o.list-p)*(o.q||(T?k:1)))}`:p>o.list?`${nis(p)}, יותר מהמחירון`:'לפי המחירון';$('lm').textContent=p!=null&&need(p)?`מעל ${DB.lim}% הנחה, הבקשה תעבור לאישור מנהל.`:'המחירון עצמו לא משתנה.'};$('lp').oninput=live;live()};

// an extra that is already in an event or in a contract: x is [name, price, regular price]
const EXP=(tag,c,x,after)=>{LPR({tag,c,n:x[0],list:x[2]??x[1],p:x[1],q:1,save(p){const o=[...x];x[2]??=x[1];x[1]=p;after?.();return()=>{x.length=0;x.push(...o);after?.()}}});return false};
const exl=(x,a)=>`<button class="dl pe" ${a}><span><u>${esc(x[0])}</u></span><b class="n">${was(x[2]??x[1],x[1])}</b></button>`;

V.page('products',{t:'מוצרים ומחירים',w:'ניהול',g:5,d:'מה מוכרים ובכמה. מוצר חדש, מבצע, או מה שאזל',css:`.tp{display:flex;align-items:center;justify-content:space-between;gap:1rem}.sr{margin:.8rem 0 .7rem;max-width:26rem}.hl1{margin-top:.6rem;--g:minmax(0,1.5fr) minmax(0,1.6fr) 7rem 9.5rem 5.5rem}.hl1 .b1{font-weight:700;font-size:1.1rem}.hl1 .p1{font-weight:700;text-align:end}.hl1 s{color:var(--mut);font-weight:500;margin-inline-end:.35rem}.so{color:var(--ok);font-weight:700}.ou{color:var(--warn);font-weight:700}.off1 .b1,.off1 .p1{color:var(--mut)}
.lim{display:flex;align-items:center;justify-content:space-between;gap:.6rem 1.5rem;flex-wrap:wrap;margin-top:1.6rem;background:var(--card);border-radius:1.4rem;padding:1rem 1.2rem}.lg1{margin-top:1.4rem}.lg1 .dl{display:flex;justify-content:space-between;gap:1rem;padding:.5rem 0;border-top:1px solid var(--line)}.lg1 .dl:first-of-type{border:0}.ac{display:flex;gap:.5rem}
@media(max-width:700px){.tp{align-items:stretch;flex-direction:column;gap:.6rem}.ac .b{flex:1}.sr{max-width:none}}`,s:{k:'bar',q:''},
view(S){const A=PRC.rows(),q=S.q.trim(),L=q?A.filter(r=>r.n.includes(q)||r.d.includes(q)):A.filter(r=>r.k==S.k),K=PRC.kind(S.k);PRC.cur=L;
 return `<div class="tp"><h1>מוצרים ומחירים</h1><div class="ac"><button class="b p" data-a="new">+ מוצר חדש</button>${q?'':'<button class="b" data-a="all">לשנות מחירים יחד</button>'}</div></div><input class="t sr" id="pq" data-i="q" type="search" placeholder="חיפוש מוצר" aria-label="חיפוש מוצר" value="${esc(S.q)}"><div class="ch" data-k="k">${PRC.K.map(k=>`<button data-a="k" data-v="${k[0]}" aria-pressed="${!q&&S.k==k[0]}">${k[1]} <bdi>${A.filter(r=>r.k==k[0]).length}</bdi></button>`).join('')}</div>
 <div class="tl hl1">${L.length?`<div class="tr hdr"><span>מוצר</span><span>סוג</span><span>מצב</span><span class="e">מחיר</span><span></span></div>`:'<p class="mu" style="padding:1.2rem 0">לא נמצא מוצר כזה.</p>'}${L.map((r,i)=>`<button class="tr ${r.x?'off1':''}" data-a="ed" data-v="${i}"><span class="b b1">${esc(r.n)}</span><span class="w mu">${esc(r.d)}</span><span class="w">${r.x?'<b class="ou">אזל</b>':r.l?'<b class="so">מבצע</b>':'<span class="mu">במכירה</span>'}</span><span class="z p1 n">${r.l?`<s>${nis(r.l)}</s>`:''}${r.sg?(r.sg<0?'−':'+'):''}${nis(r.p)}</span><span class="w mu">${r.u}</span><span class="m">${esc(r.pk?'':r.d)}${r.u?`${r.pk?'':', '}${r.u}`:''}${r.x?' <b class="ou">אזל</b>':r.l?' <b class="so">מבצע</b>':''}</span></button>`).join('')}</div>
 <div class="lim"><div><h3>הנחה בלי אישור מנהל</h3><p class="mu">מלצר, קופאי ואיש מכירות נותנים לבד עד האחוז הזה.</p></div><div class="st"><button data-a="lim" data-v="1" aria-label="יותר">+</button><b>${DB.lim}%</b><button data-a="lim" data-v="-1" aria-label="פחות">−</button></div></div>
 ${DB.plog.length?`<div class="lg1"><h2>מה השתנה היום</h2>${DB.plog.slice(0,8).map(x=>`<div class="dl"><span>${esc(x.n)}<br><span class="mu"><bdi>${hh(x.t)}</bdi></span></span><b class="n">${nis(x.a)} ← ${nis(x.b)}</b></div>`).join('')}</div>`:''}`},
inp:{q(v,S){S.q=v}},
act:{k(v,S){S.k=v;S.q=''},ed(v){PRC.edit(PRC.cur[v]);return false},new(v,S){PRC.add(S.k=='add'?'add':'bar');return false},all(v,S){PRC.all(PRC.kind(S.k)[1],PRC.cur.filter(r=>!r.sg));return false},lim(v){DB.lim=Math.max(0,Math.min(50,DB.lim+ +v))}}});
