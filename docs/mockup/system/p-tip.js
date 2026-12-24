// Everything about an event on hover, without opening it. Mouse and keyboard only: a finger taps and gets the full card.
const TIP={el:null,t:0,b:null,
 st(e){const d=e.n-NOW.n;return e.opt?'שעות שמורות':past(e)?'הסתיים':live(e)?'עכשיו':d==0?'היום':d==1?'מחר':`בעוד ${d} ימים`},
 row:(l,v)=>v?`<div><dt>${l}</dt><dd>${v}</dd></div>`:'',
 // the same facts, in the same words, on hover and in the quick card
 R(e){const m=money(e),r=rsvp(e),k=PKV(e),row=TIP.row;return{
  g:e.opt?'':row('אורחים',priv(e)?`${num(r.yes)} מגיעים${r.wait?`<small>${num(r.wait)} לא ענו, ${num(r.no)} לא מגיעים</small>`:''}`:`${num(e.g)} רשומים`),
  pay:e.opt?'':row('תשלום',m.left?`נשאר ${nis(m.left)}<small>שולם ${nis(m.pd)} מתוך ${nis(m.T)}</small><span class="pb"><i style="width:${m.pd/m.T*100}%;background:${CL[e.r]}"></i></span>`:`<span style="color:var(--ok)">הכל שולם</span><small>${nis(m.T)}</small>`),
  pk:e.opt?'':row('חבילה',`${k.n}${k.x.length?', ועוד '+k.x.map(esc).join(', '):''}<small>${k.i}</small>`),
  by:row(e.opt?'מי שמר':'מי סגר',BY.a(BY.i(e),1)),nt:row('הערות',BRIEF.note(e).map(x=>x[1]).join('. '))}},
 html(e){const k=contact(e),[su,cl]=buf(RM[e.r][1]),nx=steps(e)[0],row=TIP.row,R=TIP.R(e);
  return `<header style="background:${CL[e.r]}"><b>${esc(e.nm=='אופציה'?'שמור ללקוח':e.nm)}</b><i>${TIP.st(e)}</i><span>${dayName(e.n)}</span></header><dl>
${row('איפה',`${kind(RM[e.r][1])} ${RM[e.r][0]}, עד ${RM[e.r][1]} איש`)}
${row('שעות',`<bdi>${hh(e.s)}–${hh(e.e)}</bdi><small>הכנה מ-${hh(e.s-su)}, פינוי עד ${hh(e.e+cl)}</small>`)}
${R.g}${e.opt?'':row('לקוח',`${esc(k.n)}<small><bdi>${k.ph}</bdi></small>`)}${R.pay}${R.pk}${R.by}
${row('הדבר הבא',nx?nx.t:'הכל מסודר')}${R.nt}</dl><footer>${e.opt?'לחיצה פותחת את השמירה':'לחיצה: כרטיס הלקוח או האירוע'}</footer>`},
 show(b,e){if(!b.isConnected||!e)return;const el=TIP.el??=document.body.appendChild(Object.assign(document.createElement('div'),{id:'tip',role:'tooltip'}));TIP.b=b;el.innerHTML=TIP.html(e);el.hidden=false;
  const q=b.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight,g=8,W=document.getElementById('pages').getBoundingClientRect().right,H=innerHeight,x=Math.max(g,Math.min(q.left+q.width/2-w/2,W-w-g));let y=q.bottom+g,X=x;
  if(y+h>H-g){y=q.top-h-g;if(y<g){y=Math.max(g,Math.min(q.top,H-h-g));X=q.left-w-g>=g?q.left-w-g:Math.min(q.right+g,W-w-g)}}
  el.style.left=X+'px';el.style.top=y+'px'},
 hide(){clearTimeout(TIP.t);TIP.b=null;if(TIP.el)TIP.el.hidden=true},
 on(root,sel,get){
  root.addEventListener('pointerover',x=>{if(x.pointerType!='mouse')return;const b=x.target.closest(sel);if(b==TIP.b&&b)return;const open=!!TIP.b;TIP.hide();if(b)TIP.t=setTimeout(()=>TIP.show(b,get(b)),open?0:130)});
  root.host.addEventListener('pointerleave',TIP.hide);
  root.addEventListener('focusin',x=>{const b=x.target.closest(sel);if(b?.matches(':focus-visible'))TIP.show(b,get(b))});root.addEventListener('focusout',TIP.hide);
  for(const t of ['pointerdown','click','scroll'])root.addEventListener(t,TIP.hide,true)}};
addEventListener('keydown',x=>{if(x.key=='Escape')TIP.hide()});addEventListener('resize',()=>TIP.hide());
// one tap on an event in the calendar: who it is, who closed it, and the way into the full customer card or the event card
const QUICK=e=>{if(e.opt)return V.event(e);const k=contact(e),R=TIP.R(e),can=i=>V.list().includes(i);
 V.sheet(`<div class="qch"><span class="tg">${kind(RM[e.r][1])} ${RM[e.r][0]}</span><i>${TIP.st(e)}</i></div><h2>${esc(e.nm)}</h2><p>${dayName(e.n)}, <bdi>${hh(e.s)}–${hh(e.e)}</bdi></p><dl class="qc">${R.by}<div><dt>לקוח</dt><dd class="qk1"><span>${esc(k.n)}<small><bdi>${k.ph}</bdi></small></span>${IB('tel','להתקשר','data-s="tel"')}${IB('wa','וואטסאפ','data-s="wa"')}</dd></div>${R.g}${R.pk}${V.mgr()||can('cashier')?R.pay:''}${R.nt}</dl><div class="ft">${can('file')?'<button class="b p" data-s="cus">כרטיס הלקוח</button>':''}${can('event')?'<button class="b" data-s="ev">כרטיס האירוע</button>':''}</div>`,CL[e.r],
 {cus(){FILE.open({e})},ev(){V.event(e)},tel(){V.toast(`${k.n}: ${k.ph}`);return false},wa(){V.wa(k.n,`שלום ${k.n.split(' ')[0]}, לגבי ${e.nm}:`);return false}})};
