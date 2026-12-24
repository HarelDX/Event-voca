// Everything about an event on hover, without opening it. Mouse and keyboard only: a finger taps and gets the full card.
const TIP={el:null,t:0,b:null,
 html(e){const c=CL[e.r],d=e.n-NOW.n,k=contact(e),m=money(e),r=rsvp(e),[su,cl]=buf(RM[e.r][1]),nx=steps(e)[0],row=(l,v)=>v?`<div><dt>${l}</dt><dd>${v}</dd></div>`:'',
   st=e.opt?'שעות שמורות':past(e)?'הסתיים':live(e)?'עכשיו':d==0?'היום':d==1?'מחר':`בעוד ${d} ימים`,nt=BRIEF.note(e).map(x=>x[1]).join('. ');
  return `<header style="background:${c}"><b>${esc(e.nm=='אופציה'?'שמור ללקוח':e.nm)}</b><i>${st}</i><span>${dayName(e.n)}</span></header><dl>
${row('איפה',`${kind(RM[e.r][1])} ${RM[e.r][0]}, עד ${RM[e.r][1]} איש`)}
${row('שעות',`<bdi>${hh(e.s)}–${hh(e.e)}</bdi><small>הכנה מ-${hh(e.s-su)}, פינוי עד ${hh(e.e+cl)}</small>`)}
${e.opt?'':row('אורחים',priv(e)?`${num(r.yes)} מגיעים${r.wait?`<small>${num(r.wait)} לא ענו, ${num(r.no)} לא מגיעים</small>`:''}`:`${num(e.g)} רשומים`)}
${e.opt?'':row('לקוח',`${esc(k.n)}<small><bdi>${k.ph}</bdi></small>`)}
${e.opt?'':row('תשלום',m.left?`נשאר ${nis(m.left)}<small>שולם ${nis(m.pd)} מתוך ${nis(m.T)}</small><span class="pb"><i style="width:${m.pd/m.T*100}%;background:${c}"></i></span>`:`<span style="color:var(--ok)">הכל שולם</span><small>${nis(m.T)}</small>`)}
${e.opt?'':row('חבילה',`${PKV(e).n}${PKV(e).x.length?', ועוד '+PKV(e).x.map(esc).join(', '):''}<small>${PKV(e).i}</small>`)}
${row(e.opt?'מי שמר':'מי סגר',BY.a(BY.i(e),1))}
${row('הדבר הבא',nx?nx.t:'הכל מסודר')}
${row('הערות',nt)}</dl><footer>לחיצה פותחת את הכרטיס המלא</footer>`},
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
