// The frame around every screen: the strip, the shared filter and settings, sheets, and what screens tell each other
const KIT=`:host{display:block;height:100%;color:var(--ink);background:var(--bg,#fff);font:1.0625rem/1.35 Rubik,Arial,sans-serif;-webkit-tap-highlight-color:transparent}
:host(.dark){--bg:#111921;--ink:#f4f7fa;--mut:#a9b7c4;--surf:#1d2832;--line:#2d3a47;--soft:#173a59;--ok:#5fd598;--warn:#ffb25e}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}button,input{font:inherit;color:inherit}button{border:0;background:none;cursor:pointer;padding:0;text-align:inherit}:focus-visible{outline:3px solid #1f8fe8;outline-offset:2px}
.sw::before{content:"";position:absolute;inset:-.6rem -.3rem}.pg{height:100%;overflow:auto;padding:1.1rem max(1rem,2vw) 2rem}
h1{font:800 1.85rem/1.12 Rubik;letter-spacing:-.015em;margin:0}h2{font:700 1.3rem/1.2 Rubik;margin:1.6rem 0 .7rem}h3{font:700 1.1rem/1.2 Rubik;margin:0}p{margin:0}.mu{color:var(--mut)}.sub{color:var(--mut);margin:.3rem 0 1rem}
bdi,.n{font-variant-numeric:tabular-nums}bdi{white-space:nowrap}
.b{min-height:max(44px,3rem);border-radius:1.05rem;background:var(--surf);font-weight:600;padding:.3rem 1.1rem;text-align:center;line-height:1.15}.b.p{background:var(--pri);color:#fff}.b.h{background:var(--c);color:#fff}.b.w{background:#fff;color:#141a20}.b.big{min-height:3.7rem;font-size:1.25rem;font-weight:700;width:100%;border-radius:1.3rem}.b:disabled{opacity:.45;cursor:default}
.ro{display:flex;align-items:center;gap:.6rem}.ro>.f{flex:1}.sp{justify-content:space-between}
.ch{display:flex;gap:.4rem;overflow:auto hidden;scrollbar-width:none;margin-inline:calc(-1*max(1rem,2vw));padding:.1rem max(1rem,2vw) .1rem}.ch::-webkit-scrollbar{display:none}.ch>*{flex:none;min-height:max(44px,2.8rem);border-radius:1.5rem;background:var(--surf);padding:0 1.05rem;font-weight:600;display:flex;align-items:center;gap:.4rem;white-space:nowrap}.ch [aria-pressed=true]{background:var(--ink);color:var(--bg,#fff)}
.br{height:.7rem;border-radius:1rem;background:var(--trk,#0000001a);overflow:hidden;display:flex}.br i{display:block;background:var(--c,var(--pri));border-radius:1rem;transition:width .4s}
.fl{background:color-mix(in srgb,var(--c) 13%,var(--bg,#fff));border-radius:1.4rem;padding:1rem}
.dot{background:var(--c);color:#fff;border-radius:.85rem;padding:.25rem .7rem;font-weight:700;display:inline-block;white-space:nowrap}
.gr{display:grid;gap:.7rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--mn,18rem)),1fr))}
.st{display:inline-flex;align-items:center;gap:.2rem;background:var(--surf);border-radius:1.1rem;padding:.2rem}.st button{width:max(44px,2.75rem);height:max(44px,2.75rem);border-radius:.9rem;background:var(--bg,#fff);font-size:1.4rem;text-align:center}.st b{min-width:2.6rem;text-align:center;font-size:1.15rem}
input.t{width:100%;min-height:3rem;border-radius:1.1rem;border:0;background:var(--surf);padding:0 1.1rem;font-size:1.1rem}input.t::placeholder{color:var(--mut)}input[type=range]{width:100%;height:2.8rem;accent-color:var(--pri);margin:0}
.li>*{border-top:1px solid var(--line);padding:.7rem 0}.li>*:first-child{border:0}
.ic{width:2.4rem;height:2.4rem;flex:none}.qr{width:100%;display:block;border-radius:.8rem}
.two>* .ch{margin-inline:0;padding-inline:.1rem}.two{display:grid;gap:1.6rem;grid-template-columns:minmax(0,1fr) minmax(0,21rem)}@media(max-width:1000px){.two{grid-template-columns:minmax(0,1fr)}}
@media(max-width:700px){.pg{padding-bottom:3rem}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
const TINT={wed:'rose',bar:'lemon',bat:'lilac',conf:'sky',brit:'mint',bday:'peach',eng:'lilac',corp:'sky'};
const COL={rose:['#fbdde2','#f5a9b8','#b04560'],lemon:['#fbeeb8','#f6d55e','#8f6e06'],sky:['#d5e8fb','#a3cbf3','#3a6ca6'],mint:['#d2efdd','#93d8b0','#28774d'],lilac:['#e6dcf8','#c8b2f0','#6c49ad'],peach:['#fde1cd','#f8b88c','#a9562a']};
const pic=(t,c=TINT[t]||'sky')=>`<svg class="ic" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="--k:${COL[c][2]};--f:${COL[c][1]}">${ICO[t]}</svg>`;
const V={P:{},L:[],hero:null,cur:null,back:null,
 F:{r:new Set(RM.map((_,i)=>i)),y:new Set(Object.keys(LB)),h:new Set([0,1,2]),g:0},role:'all',zoom:1,
 ok:e=>V.F.r.has(e.r)&&(e.opt||V.F.y.has(e.ty)&&(e.g||0)>=V.F.g)&&V.F.h.has(e.s<12?0:e.s<17?1:2),
 day:n=>day(n).filter(V.ok),
 add(id,m){V.P[id]={id,...m};V.L.push(id)},
 // a simple screen: view(state) draws it, act[...] handles a tap, inp[...] handles typing
 page(id,m){const S=m.s||{};V.add(id,{...m,S,html:'<div class="pg" id="r"></div>',init(root){const el=root.getElementById('r');
  const dr=()=>{const y=el.scrollTop,a=root.activeElement,ke=a&&(a.id||a.dataset.a&&`[data-a="${a.dataset.a}"]${a.dataset.v!=null?`[data-v="${CSS.escape(a.dataset.v)}"]`:''}`),se=a?.selectionStart,K=[...el.querySelectorAll('[data-k]')].map(x=>[x.dataset.k,x.scrollLeft]);
   el.innerHTML=m.view(S);el.scrollTop=y;K.forEach(([k,x])=>{const n=el.querySelector(`[data-k="${k}"]`);if(n)n.scrollLeft=x});
   if(ke){const n=a.id?root.getElementById(a.id):el.querySelector(ke);n?.focus({preventScroll:true});if(se!=null&&n?.setSelectionRange&&n.type!='range')n.setSelectionRange(se,se)}m.after?.(root,S,dr)};
  root.addEventListener('click',x=>{const b=x.target.closest('[data-a]');if(!b||b.disabled)return;if(m.act[b.dataset.a]?.(b.dataset.v,S,b,dr)!==false)dr()});
  root.addEventListener('input',x=>{const b=x.target.closest('[data-i]');if(b&&m.inp[b.dataset.i](b.value,S,b)!==false)dr()});
  dr();return dr}})},
 show(id,top){const p=V.P[id];if(!p)return;if(V.now&&V.now!=id)document.getElementById('toast').hidden=true;V.now=id;
  if(!p.el){const h=document.createElement('div');h.className=p.dark?'dark':'';const r=h.attachShadow({mode:'open'});r.innerHTML=`<style>${p.S?KIT:''}${p.css||''}</style>${p.html}`;document.getElementById('pages').append(h);p.el=h;p.root=r;
   r.addEventListener('click',x=>{let b;if(b=x.target.closest('[data-nav]'))V.show(b.dataset.nav);else if(b=x.target.closest('[data-ev]'))V.event(evById(b.dataset.ev))})}
  for(const k in V.P)if(V.P[k].el)V.P[k].el.hidden=k!=id;
  if(p.ref)p.ref();else p.ref=p.init(p.root);if(top){p.root.querySelector('.pg').scrollTop=0;p.root.querySelectorAll('[data-k]').forEach(x=>x.scrollLeft=0)}
  V.strip();if(location.hash!='#'+id)try{history.replaceState(null,'','#'+id)}catch{}},
 redraw(){V.P[V.now]?.ref?.()},
 event(e){if(V.now!='event')V.back=V.now;V.cur=e;V.show('event',1)},
 roles:{all:['הכל',null,'cal'],boss:['מנהל',['map','home','calendar','event','team','firing','autos','devices','reports'],'coin'],sale:['מכירות',['calendar','leads','offer','menu','event'],'tag'],host:['מארחת',['hostess','guests','event'],'ppl'],wait:['מלצר',['waiter','login'],'corp'],cook:['מטבח',['kitchen','checker','firing'],'clock'],bar:['בר',['bar'],'bday'],cash:['קופה',['cashier','display','reports'],'coin'],clean:['ניקיון',['cleaning'],'check']},
 list(){const r=V.roles[V.role][1];return V.L.filter(i=>!r||r.includes(i))},
 strip(){const s=document.getElementById('strip');let g='';s.innerHTML=V.list().map(i=>{const p=V.P[i],h=p.w!=g?`<span>${g=p.w}</span>`:'';return `${h}<button data-p="${i}" ${i==V.now?'aria-current="page"':''}><svg viewBox="0 0 24 24"><path d="${NI[i]}"/></svg>${p.t}</button>`}).join('');
  const c=s.querySelector('[aria-current]');if(c){const a=c.getBoundingClientRect(),b=s.getBoundingClientRect();if(s.scrollWidth>s.clientWidth)s.scrollLeft+=a.left-b.left-(b.width-a.width)/2;else if(a.bottom>b.bottom||a.top<b.top)s.scrollTop+=a.top-b.top-b.height/2}
  const n=V.off(),m=document.querySelector('#fb em');m.hidden=!n;m.textContent=n},
 off:()=>(V.F.r.size<13)+(V.F.y.size<Object.keys(LB).length)+(V.F.h.size<3)+(V.F.g>0),
 toast(m,u){const b=document.getElementById('toast');clearTimeout(V.tt);b.innerHTML='<span></span>'+(u?'<button>בטל</button>':'');b.firstChild.textContent=m;if(u)b.lastChild.onclick=()=>{u();b.hidden=true;V.redraw()};b.hidden=false;V.tt=setTimeout(()=>b.hidden=true,4500)},
 // sheet(html, colour, {name:handler}); a handler that returns false keeps it open
 sheet(h,c,on={}){const d=document.getElementById('sheet');d.style.setProperty('--c',c||'var(--pri)');d.innerHTML=h;V.on=on;if(!d.open)d.showModal();d.scrollTop=0},
 wa(who,msg){V.sheet(`<span class="tg">הודעה מוכנה</span><h2>${esc(who)}</h2><p style="background:#e1f6d9;border-radius:1.2rem 1.2rem .3rem;padding:.9rem 1.1rem;margin:.8rem 0">${esc(msg)}</p><div style="display:flex;gap:.5rem"><button class="b p" data-s="go">שליחה בוואטסאפ</button><button class="b" data-s="x">סגירה</button></div>`,'#28774d',{go(){V.toast('בדוגמה לא נשלחת הודעה אמיתית')}})},
 start(){
  document.getElementById('strip').onclick=x=>{const b=x.target.closest('[data-p]');if(b){V.back=null;V.show(b.dataset.p)}};
  document.getElementById('fb').onclick=()=>PN.open();
  const d=document.getElementById('sheet');d.onclick=x=>{const b=x.target.closest('[data-s]');if(x.target===d)return d.close();if(!b)return;const f=V.on[b.dataset.s];if(!f||f(b.dataset.v,d)!==false)d.close();V.redraw()};
  // a sideways swipe moves to the next screen, unless the finger is on something that slides by itself
  let t;const P=document.getElementById('pages');P.addEventListener('touchstart',x=>{const q=x.touches[0];t=x.composedPath().some(n=>n.type=='range'||n.scrollWidth>n.clientWidth+6&&n!==P&&/auto|scroll/.test(getComputedStyle(n).overflowX))?null:[q.clientX,q.clientY]},{passive:true});
  P.addEventListener('touchend',x=>{if(!t)return;const q=x.changedTouches[0],a=q.clientX-t[0],b=q.clientY-t[1];if(Math.abs(a)<80||Math.abs(b)>45)return;const L=V.list(),k=L.indexOf(V.now)+(a>0?1:-1);if(L[k])V.show(L[k])},{passive:true});
  addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(V.P[h]&&h!=V.now)V.show(h)});
  V.cur=evById(HERO);const h=location.hash.slice(1);V.show(V.P[h]?h:'map');document.fonts?.ready.then(()=>V.redraw())}};
const NI={map:'M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4zM14 15h6v4h-6z',home:'M20 14.5A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10.500z',calendar:'M4 6h16v14H4zM4 11h16M8 3v4M16 3v4',event:'M5 4h14v16l-3.500-2-3.500 2-3.500-2L5 20zM9 9h6M9 13h6',leads:'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.500 3.500 0 0 1 0 6M18 14c2 .8 3 3 3 6',offer:'M6 3h9l4 4v14H6zM9 12h7M9 16h5',menu:'M6 3v7a2.500 2.500 0 0 0 5 0V3M8.500 12v9M17 21V3c-3 2-3 7-3 10h3',rsvp:'M3 6h18v13H3zM3 7l9 7 9-7',guests:'M4 6h11M4 12h11M4 18h7M17 17l2 2 3-4',hostess:'M6 21V4h12v17M3 21h18M14 12v1',waiter:'M3 17h18M5 17a7 7 0 0 1 14 0M12 10V7M10 7h4M4 20h16',kitchen:'M5 11h14v9H5zM3 11h18M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4',checker:'M4 12l5 5L20 6',bar:'M5 4h14l-7 8zM12 12v8M8 20h8',cleaning:'M14 3l-3 9M7 12h9l2 9H5zM9 17v4M13 17v4',cashier:'M3 6h18v12H3zM3 10h18M7 15h3',display:'M4 4h16v12H4zM9 20h6M12 16v4',team:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21c0-4 3-7 7-7s7 3 7 7',firing:'M13 3L5 14h6l-1 7 9-12h-6z',autos:'M4 12a8 8 0 0 1 14-5l2 2M20 5v4h-4M20 12a8 8 0 0 1-14 5l-2-2M4 19v-4h4',devices:'M7 3h10v18H7zM11 18h2',login:'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v2',reports:'M5 20V10M12 20V4M19 20v-7'};
// ---- filter and settings: the day drawn small, and every tap changes the picture
const PN={t:'f',open(){this.draw();const d=document.getElementById('panel');d.showModal();d.onclick=x=>{if(x.target===d)return d.close();const b=x.target.closest('[data-q]');if(!b)return;const[k,v]=b.dataset.q.split(':');this.do(k,v,d)};d.oninput=x=>{if(x.target.id=='mg'){V.F.g=+x.target.value;this.draw(1)}};d.onclose=()=>V.redraw()},
 tog(s,v,all){if(s.size==all){s.clear();s.add(v)}else s.has(v)?s.delete(v):s.add(v);if(!s.size)for(const k of all==13?RM.keys():all==3?[0,1,2]:Object.keys(LB))s.add(k)},
 do(k,v,d){const F=V.F;
  if(k=='t')this.t=v;if(k=='x')return d.close();
  if(k=='r')this.tog(F.r,+v,13);if(k=='y')this.tog(F.y,v,Object.keys(LB).length);if(k=='h')this.tog(F.h,+v,3);
  if(k=='clr'){F.r=new Set(RM.map((_,i)=>i));F.y=new Set(Object.keys(LB));F.h=new Set([0,1,2]);F.g=0}
  if(k=='role'){V.role=v;if(!V.list().includes(V.now))V.show(V.list()[0])}
  if(k=='z'){V.zoom=+v;document.documentElement.style.setProperty('--zoom',v)}
  if(k=='b'){const[i,j,s]=v.split(',').map(Number);BUF[i][j]=Math.max(0,Math.min(3,BUF[i][j]+s*.25))}
  this.draw(1);V.strip()},
 draw(keep){const d=document.getElementById('panel'),y=keep?d.querySelector('.bd')?.scrollTop:0,F=V.F,fo=document.activeElement?.dataset?.q||document.activeElement?.id,n=V.back&&V.now=='event'?V.cur.n:NOW.n,A=day(n),K=A.filter(V.ok),P=(k,on,h,c='',st='')=>`<button class="${c}" data-q="${k}" aria-pressed="${on}" style="${st}">${h}</button>`;
  const q=t=>t?`${Math.floor(t)?Math.floor(t)==1?'שעה':Math.floor(t)+' שע׳':''}${t%1?(t>=1?' ו-':'')+t%1*60+' דק׳':''}`:'ללא';
  d.innerHTML=`<header><div class="sg">${P('t:f',this.t=='f','מה להציג')}${P('t:s',this.t=='s','הגדרות')}</div><button class="xx" data-q="x" aria-label="סגירה">✕</button></header><div class="bd">${this.t=='f'?
  `<div class="map"><div class="big"><b>${K.length}</b><span>${K.length==A.length?'אירועים ביום הזה, כולם מוצגים':`מתוך ${A.length} אירועים מוצגים`}</span></div><div class="cols">${RM.map((m,r)=>P('r:'+r,F.r.has(r),A.filter(e=>e.r==r).map(e=>`<i class="${V.ok(e)?'':'off'}" style="top:${(e.s-8)/18*100}%;height:${(e.e-e.s)/18*100-.7}%"></i>`).join('')+`<span>${m[0]}</span>`,'',`--c:${CL[r]}`)).join('')}</div></div>
   <p style="color:var(--mut);margin:.5rem .2rem 0">כל עמודה היא אולם, מהבוקר למעלה ועד הלילה. לחיצה בוחרת אולם.</p>
   <h3>מתי</h3><div class="tl3">${[['בוקר','linear-gradient(#cfe6fb,#fdf0c4)'],['צהריים','linear-gradient(#9fd0fa,#d9eefe)'],['ערב','linear-gradient(#8f86d6,#f3b7a4)']].map((x,i)=>P('h:'+i,F.h.has(i),`<b>${x[0]}</b>`,'sky','background:'+x[1])).join('')}</div>
   <h3>איזה אירוע</h3><div class="tl4">${Object.entries(LB).map(([k,v])=>P('y:'+k,F.y.has(k),pic(k)+v,'ti','--b:'+COL[TINT[k]][0])).join('')}</div>
   <h3>${F.g?`מ-${F.g} אורחים ומעלה`:'כל מספר אורחים'}</h3><input type="range" id="mg" min="0" max="400" step="20" value="${F.g}" aria-label="מספר אורחים מינימלי">`:
  `<h3>מי משתמש במכשיר</h3><p>כל אחד רואה רק את המסכים שלו.</p><div class="tl3">${Object.entries(V.roles).map(([k,v])=>P('role:'+k,V.role==k,pic(v[2])+v[0],'ti r')).join('')}</div>
   <h3>גודל הטקסט</h3><div class="tl3">${[[.92,'קטן',1.2],[1,'רגיל',1.6],[1.12,'גדול',2.1]].map(z=>P('z:'+z[0],V.zoom==z[0],`<b style="font-size:${z[2]}rem;line-height:1">א</b>${z[1]}`,'ti r')).join('')}</div>
   <h3>זמן הכנה ופינוי</h3><p>השעות הפנויות ביומן משתנות לפי זה מיד.</p>${BUF.map((b,i)=>`<b>${['אולמות גדולים, מ-300','אולמות בינוניים, 150 עד 299','אולמות קטנים, 60 עד 149','חדרים, עד 59'][i]}</b><div class="bf" style="margin-top:.3rem"><div class="x" style="flex:${b[1]}"></div><div class="m" style="flex:3">אירוע</div><div class="x" style="flex:${b[2]}"></div></div><div class="stp">${[1,2].map(j=>`<div>${P(`b:${i},${j},1`,'','+').replace('aria-pressed=""',`aria-label="עוד 15 דקות ${j==1?'הכנה':'פינוי'}"`)}<span style="text-align:center;line-height:1.15">${j==1?'הכנה':'פינוי'}<br><b>${q(b[j])}</b></span>${P(`b:${i},${j},-1`,'','−').replace('aria-pressed=""',`aria-label="פחות 15 דקות ${j==1?'הכנה':'פינוי'}"`)}</div>`).join('')}</div>`).join('')}`}</div>
  <footer>${this.t=='f'?`<button class="b" data-q="clr">להציג הכל</button><button class="b p" data-q="x">${K.length?K.length==1?'להציג אירוע אחד':`להציג ${K.length} אירועים`:'אין אירועים כאלה'}</button>`:'<button class="b p" data-q="x">סיום</button>'}</footer>`;
  d.querySelector('.bd').scrollTop=y||0;if(keep&&fo)(d.querySelector(`[data-q="${fo}"]`)||d.querySelector('#'+CSS.escape(fo)))?.focus({preventScroll:true})}};
