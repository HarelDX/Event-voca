
// ---- written by hand (data-extra.js): everything an event knows, always worked out the same way from the event itself
const NOW={n:23,t:20+1/3};
const small=e=>RM[e.r][1]<=40,priv=e=>!small(e)&&['wed','bar','bat','eng','bday','brit'].includes(e.ty);
// what was decided for an event stays the same when it later moves to another hall or hour
const hv=(e,k)=>rnd(e.n*50+(e.o?.r??e.r),Math.round((e.o?.s??e.s)*4),k+60);
const PRICE={wed:320,bar:290,bat:290,eng:260,bday:220,brit:160,conf:190,corp:240};
const nis=n=>'₪'+num(Math.round(n)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const dayName=n=>`${DN[wd(n)]}, ${dt(n).getDate()} ב${MN[dt(n).getMonth()]}`;
const evById=id=>day(+id.split('_')[0]).find(e=>e.id==id);
const FIRST=['דנה','יואב','מיכל','איתי','רוני','נועם','שירה','עומר','הילה','אסף'];
const DISH={first:['סלמון צרוב','קרפצ׳יו סלק','חציל בטחינה','סלט עלים ירוקים','קרפצ׳יו בקר'],main:['אנטריקוט','פרגית בגריל','דג ים בתנור'],veg:['ניוקי ערמונים','כרובית שלמה'],sweet:['פונדנט שוקולד','סורבה פירות','טארט לימון','פבלובה']};
// everything the screens change lives here, so a tap on one screen is seen on the others
const DB={cm:{},job:[{id:'j1',k:'fix',r:102,t:'מיקרופון',at:20}],jn:1,join:{},late:{},debt:[{id:'d1',nm:'כנס אופק',w:'יתרה על כנס מ-1 בדצמבר',v:4800,till:11},{id:'d2',nm:'יום הולדת ברק',w:'חדר קריוקי, 12 בדצמבר',v:620,till:18},{id:'d3',nm:'חברת דגן',w:'ערב חברה, 17 בדצמבר',v:2900,till:30}],sh:{},co:{},walk:0,notes:{},done:{},paid:{},rule:[1,1,1,1,1,1,0],
 staff:{},clean:{},chg:null,rc:20418,
 single:[{id:1,r:7,tb:4,d:'פרגית בגריל',why:'הוחזרה, הייתה קרה',st:'new',t:20.08},{id:2,r:0,tb:12,d:'ניוקי ערמונים',why:'ללא גלוטן',st:'new',t:20.18},{id:3,r:5,tb:9,d:'דג ים בתנור',why:'הגיעו מאוחר',st:'ready',t:19.75},{id:4,r:5,tb:9,d:'אנטריקוט',why:'מדיום',st:'ready',t:19.75},{id:5,r:5,tb:9,d:'ניוקי ערמונים',why:'ללא גלוטן',st:'new',t:20.25},
  {id:6,r:-1,tb:9,d:'2 המבורגר',why:'הזמנה מהמלצר',st:'new',t:20},{id:7,r:-1,tb:9,d:'צ׳יפס',why:'הזמנה מהמלצר',st:'ready',t:20},{id:8,r:-1,tb:7,d:'סלט עלים ירוקים',why:'הזמנה מהמלצר',st:'ready',t:19.85},{id:9,r:-1,tb:7,d:'2 פיצה',why:'הזמנה מהמלצר',st:'ready',t:19.85},{id:10,r:-1,tb:7,d:'2 צ׳יפס',why:'בלי בוטנים',st:'new',t:19.85},{id:11,r:-1,tb:7,d:'מגש פירות',why:'הזמנה מהמלצר',st:'new',t:20.25}],
 bar:[{id:1,r:0,tb:3,d:['2 ג׳ין טוניק','קולה']},{id:2,r:5,tb:7,d:['יין לבן','2 סודה']},{id:3,r:1,tb:21,d:['4 שוטים']},{id:4,r:7,tb:2,d:['וויסקי','מיץ תפוזים']}],
 stock:[['וודקה',18,40],['ג׳ין',7,30],['וויסקי',22,36],['יין אדום',64,120],['יין לבן',19,90],['בירה מהחבית',5,12],['סודה וקולה',210,400],['קרח, שקים',14,40]],
 guests:[['דנה ואבי כהן',4,12,'yes','וואטסאפ',4],['משפחת אזולאי',2,7,'wait','לא ענו',0],['יוסי ברק',2,0,'wait','לא ענו',0],['רינת לוי',1,15,'no','קישור',0],['משפחת חדד',5,3,'yes','הודעה',0],['עומר שושן',2,9,'yes','טלפון',2],['סבתא רחל',2,1,'yes','טלפון',2],['גיל ומאיה פרץ',2,18,'yes','וואטסאפ',0],['משפחת ביטון',6,0,'yes','וואטסאפ',0],['נטע אורן',1,22,'yes','קישור',0,'צליאק, ללא גלוטן'],['אורי ודפנה שלו',2,22,'yes','וואטסאפ',2],['משפחת מזרחי',4,5,'yes','וואטסאפ',0],['תמר גבאי',2,0,'yes','קישור',0,'טבעונית'],['ליאור עמר',2,31,'yes','הודעה',0],['שי ונועה דהן',3,14,'yes','וואטסאפ',3],['החברים מהצבא',8,28,'yes','קישור',0]].map((g,i)=>({i,n:g[0],q:g[1],t:g[2],st:g[3],via:g[4],in:g[5],al:g[6]||''})),
 appr:[{id:'g',who:'משפחת אזולאי, אולם גפן',q:'מגיעים 3 במקום 2, אחד צמחוני',y:'לאשר',n:'לא',ok:'עודכן. המטבח והמארחת כבר יודעים'},{id:'d',who:'רוני מהמכירות, משפחת כהן',q:'מבקשים 12% הנחה. לרוני מותר עד 8%',y:'לאשר',n:'לא',ok:'ההנחה אושרה, רוני קיבלה הודעה'},{id:'t',who:'אולם ורד, חברת נוף',q:'לדחות את הראשונה ב-15 דקות, הנאומים התארכו',y:'לדחות',n:'להשאיר',ok:'נדחה ב-15 דקות. המטבח והצ׳קר עודכנו'}],
 dev:[['קופה ראשית','מחשב קופה','לובי',1,100],['מארחת, כניסה א׳','טאבלט','גפן ותמר',1,82],['מארחת, כניסה ב׳','טאבלט','אלון וורד',1,64],['מסך מטבח חם','מסך 22"','מטבח',1,100],['מסך מטבח קר','מסך 22"','מטבח',1,100],['צ׳קר','מסך 22"','פס הגשה',1,100],['בר מרכזי','טאבלט','לובי',1,48],['מלצר 7','מסופון','זית',1,14],['מלצר 12','מסופון','רימון',0,0]].map((d,i)=>({i,n:d[0],k:d[1],w:d[2],on:d[3],bt:d[4]})),
 prn:[['מדפסת קופה','קבלות','מדפסת המשרד',1],['מדפסת מטבח חם','בונים, עיקריות','מדפסת מטבח קר',0],['מדפסת מטבח קר','בונים, ראשונות','מדפסת מטבח חם',1],['מדפסת המשרד','רשימות אורחים','אין',1]].map((p,i)=>({i,n:p[0],k:p[1],alt:p[2],on:p[3]}))};
// who did not confirm tonight's shift, less whoever was called in since
const MISS={'מלצרים':4,'בר':1},missing=k=>k?Math.max(0,(MISS[k]||0)-(DB.staff[k]||0)):Object.keys(MISS).reduce((s,x)=>s+missing(x),0);
const NG=JSON.parse(JSON.stringify(DB.guests)),sumG=(L,f,k='q')=>L.filter(f).reduce((a,g)=>a+g[k],0);
// a place can also be Gal (-1), or no place at all (-2)
const RN=r=>r==-2?'הזמנה מהירה':r<0?'גל':r>=100?'חדר '+KR[r-100].n:RM[r][0],RC=r=>r<0?'#6a26d4':r>=100?KR[r-100].cl:CL[r],CAP=r=>r<0?99:r>=100?KR[r-100].c:RM[r][1],WH=x=>RN(x.r)+(x.tb?', שולחן '+x.tb:'');
// hours in which a new event may really run in a hall, after its own setup and before its own clearing
const span=(n,r)=>{const [su,cl]=buf(RM[r][1]),[o,c]=hrs(n);return gaps(n,r).map(g=>[g[0]+(g[0]>o?su:0),g[1]-(g[1]<c?cl:0)]).filter(w=>w[1]-w[0]>=1)};
const canAt=(n,r,s,e)=>span(n,r).some(w=>s>=w[0]&&e<=w[1]);
// can an event that already exists sit somewhere else? it is taken out for the check, so it never blocks itself
const fits=(e,r,s,en)=>{const L=EV[e.n];EV[e.n]=L.filter(x=>x!=e);const ok=canAt(e.n,r,s,en);EV[e.n]=L;return ok};
// ---- karaoke: 19 private rooms, sold by the hour. room numbers start at 100 so an account can sit in one
const KR=[['סולו',6],['דואט',6],['אקורד',8],['בס',8],['טנור',8],['אלט',10],['סופרן',10],['בריטון',12],['מקצב',12],['תדר',14],['הד',14],['צליל',16],['פזמון',18],['מנגינה',20],['טמפו',20],['אנקור',25],['קרשנדו',30],['אוקטבה',30],['פלייבק',40]].map(([n,c],i)=>({n,c,cl:`oklch(.5 .13 ${Math.round((20+i*137.5)%360)})`}));
// price of a karaoke room for an hour, by its size. a booking that was made before a price change keeps its own price in rt
const RT=[[25,300,'25 אנשים ויותר'],[15,220,'15 עד 24 אנשים'],[9,160,'9 עד 14 אנשים'],[0,120,'עד 8 אנשים']],tier=r=>RT.find(x=>KR[r-100].c>=x[0]);
const rate=(r,b)=>b?.rt??(r<100?150:tier(r)[1]);
const WHO=['יום הולדת של נועם','החברות של שירה','ערב צוות','רווקות של הילה','משפחת אוחיון','יום הולדת של ליאור','החברים מהצבא','בת מצווה של אלמה','אפטר של דהן','זוג וחברים'];
DB.kr=KR.flatMap((k,i)=>{const L=[];let t=17+Math.floor(rnd(23,i,1)*5)*.25;for(let j=0;t<24.5&&j<4;j++){const d=[1.5,2,2.5,3][Math.floor(rnd(23,i,10+j)*4)];if(rnd(23,i,20+j)<.8)L.push({id:`k${i}_${j}`,r:100+i,s:t,e:Math.min(26,t+d),nm:WHO[Math.floor(rnd(23,i,30+j)*10)],g:Math.max(2,Math.round(k.c*(.55+.45*rnd(23,i,40+j)))),k:rnd(23,i,50+j)<.55?'m':'u'});t+=d+.25+Math.floor(rnd(23,i,60+j)*3)*.25}return L});
// every room right now: who is inside, who is next, and until when it is free
const RMK=()=>KR.map((k,i)=>{const L=DB.kr.filter(b=>b.r==100+i).sort((a,b)=>a.s-b.s),now=L.find(b=>b.s<=NOW.t&&b.e>NOW.t),next=L.find(b=>b.s>NOW.t);return{i,r:100+i,k,now,next,till:next?next.s-.25:26}});
const kfree=(r,s,e,x)=>e<=26&&!DB.kr.some(b=>b!=x&&b.r==r&&b.s<e+.25&&b.e+.25>s);
// ---- live: shows on the stage. sold is tickets, groups included
const SHOW=[{id:'h1',n:23,s:21.5,t:'ערב רוק',cap:250,pr:120,out:176,gr:[['חברת נוף',30,'חתום'],['ועד עובדים',18,'חתום']],food:96,in:0},{id:'h2',n:24,s:21,t:'מופע אקוסטי',cap:180,pr:95,out:121,gr:[],food:40,in:0},{id:'h3',n:25,s:22,t:'מסיבת שנות ה-90',cap:250,pr:80,out:203,gr:[['יום הולדת של שיר',22,'חתום']],food:60,in:0},{id:'h4',n:30,s:21.5,t:'ערב ים תיכוני',cap:250,pr:130,out:88,gr:[['סוכנות אורן',40,'ממתין לחתימה']],food:52,in:0}];
const sold=h=>h.out+h.gr.reduce((s,g)=>s+g[1],0);
// ---- people, and what each one is in each business
DB.ppl=[['אורי','מנהל','מנהל','מנהל'],['רוני','מכירות','','מכירות'],['מאיה','מארחת','מארחת',''],['דוד','מטבח','מטבח',''],['טל','','בר','בר'],['ליאת','קופה','קופה','קופה'],['סמי','ניקיון','ניקיון','ניקיון']];
DB.ref={};DB.ct={};
const HERO='23_1';
// a customer at the start of the way: signed and paid a deposit, no menu yet
const CLI='331_c';day(331).push({id:CLI,n:331,r:1,s:19.5,e:25,ty:'wed',nm:'חתונה רותם ודניאל',g:400,nm0:1,ct:{n:'רותם ודניאל',ph:'050-555-0189'}});
// evening plan, always on a quarter of an hour. halls that open together get their courses 15 minutes apart
function tl(e){const L=e.e-e.s,q=x=>Math.round(x*4)/4;let T;
 if(e.opt)return[];
 if(small(e))T=[[e.s,'פתיחה'],[q(e.s+L*.45),'כיבוד'],[e.e,'סיום']];
 else if(e.ty=='conf')T=[[e.s,'התכנסות וקפה'],[e.s+.75,'הרצאות'],[q(e.s+L*.6),'ארוחה',1],[e.e,'סיום']];
 else if(L>=4){const k=Math.min(4,day(e.n).filter(x=>x.s==e.s&&x.e-x.s>=4&&x.r<e.r).length)*.25;T=[[e.s,'קבלת פנים'],[e.s+.75+k,'ראשונה',1],[e.s+2+k,'עיקרית',1],[Math.min(e.e-.75,e.s+3.25+k),'קינוח',1],[e.e,'סיום']]}
 else T=[[e.s,'קבלת פנים'],[e.s+.5,'ראשונה',1],[q(e.s+L*.45),'עיקרית',1],[q(e.s+L*.75),'קינוח',1],[e.e,'סיום']];
 const D=DB.sh[e.id]||[];return T.map((t,i)=>[t[0]+(D[i]||0),t[1],t[2]||0])}
const live=e=>e.n==NOW.n&&e.s<=NOW.t&&e.e>NOW.t,past=e=>e.n<NOW.n||e.n==NOW.n&&e.e<=NOW.t;
// invitations: the closer the date, the more people have answered
function rsvp(e){const d=e.n-NOW.n,a=d<=2?.9:d<=14?.72:d<=45?.4:.12;let yes=Math.round(e.g*a),no=Math.round(e.g*a*.07);if(!priv(e))return{inv:e.g,yes:e.g,no:0,wait:0};
 if(e.id==HERO){yes+=sumG(DB.guests,g=>g.st=='yes'&&!g.w)-sumG(NG,g=>g.st=='yes');no+=sumG(DB.guests,g=>g.st=='no')-sumG(NG,g=>g.st=='no');yes+=DB.walk}
 return{inv:e.g+(e.id==HERO?DB.walk:0),yes,no,wait:Math.max(0,e.g+(e.id==HERO?DB.walk:0)-yes-no)}}
function arrived(e){if(past(e))return Math.round(rsvp(e).yes*.96);if(!live(e))return 0;const y=Math.round(e.g*.9),f=Math.min(1,(NOW.t-e.s+.25)/1.3)*(.84+.12*hv(e,1));return Math.round((priv(e)?y:e.g)*f)+(e.id==HERO?sumG(DB.guests,()=>1,'in')-sumG(NG,()=>1,'in'):(DB.gl?.[e.id]||[]).reduce((s,g)=>s+g.in,0))}
const tables=e=>Math.ceil(e.g/10);
function menuOf(e){const p=(L,k)=>L[Math.floor(hv(e,k)*L.length)],y=rsvp(e).yes,F=[...DISH.first].sort((a,b)=>hv(e,a.length)-hv(e,b.length)).slice(0,3),m1=e.id==HERO?'אנטריקוט':p(DISH.main,3),m2=DISH.main.filter(x=>x!=m1)[Math.floor(hv(e,4)*2)],v=e.id==HERO?'ניוקי ערמונים':p(DISH.veg,5),a=Math.round(y*.55),b=Math.round(y*.33),s=p(DISH.sweet,6),s2=DISH.sweet.filter(x=>x!=s)[Math.floor(hv(e,7)*3)];
 if(small(e))return{'כיבוד':[['מגש כריכונים',Math.ceil(e.g/6)],['קפה ומאפים',e.g]]};
 if(e.ty=='conf')return{'ארוחה':[[m1,Math.round(e.g*.6)],[v,e.g-Math.round(e.g*.6)]]};
 const t=tables(e);return{'ראשונה':F.map(f=>[f,t]),'עיקרית':[[m1,a],[m2,b],[v,y-a-b]],'קינוח':[[s,Math.ceil(y/2)],[s2,Math.floor(y/2)]]}}
function money(e){const p=(e.o?.r??e.r)<0||RM[e.o?.r??e.r][1]<=40?90:PRICE[e.ty],T=Math.round(e.g*p*1.18)+(DB.ct[e.id]?.ex||[]).reduce((s,x)=>s+x[1],0),T0=Math.round((e.o?.g??e.g)*p*1.18),d=e.n-NOW.n,a=Math.round(T0*.2),b=Math.round(T0*.4),L=[['מקדמה בחתימה',a,1],['תשלום שני, חודש לפני',b,d<=30],['יתרה, ביום האירוע',T-a-b,past(e)&&DB.late[e.id]==null&&!DB.owe?.[e.id]]].map(x=>({n:x[0],v:x[1],ok:!!x[2]}));
 const ex=DB.paid[e.id]||[],pd=L.filter(x=>x.ok).reduce((s,x)=>s+x.v,0)+ex.reduce((s,x)=>s+x.v,0);return{T,p,L,ex,pd,left:Math.max(0,T-pd)}}
function people(e){const n=(r,d)=>Math.max(1,Math.ceil(e.g/d));return small(e)?[['מלצרים',1]]:[['מלצרים',n(0,20)],['מטבח',n(0,60)],['בר',n(0,130)],['מארחות',n(0,220)],['ניקיון',n(0,220)]]}
const contact=e=>{if(e.ct)return e.ct;const w=e.nm.split(/[ –]/),f=w.reverse().find(x=>FAM.includes(x))||FAM[Math.floor(hv(e,8)*14)];return{n:FIRST[Math.floor(hv(e,9)*10)]+' '+f,ph:`05${Math.floor(hv(e,10)*3)*2}-555-01${String(Math.floor(hv(e,11)*90)+10)}`}};
// tonight's courses, shared by kitchen, checker and the tonight screen
const LV={wait:0,fire:1,ready:2,out:3};
function courses(){return day(NOW.n).filter(live).flatMap(e=>tl(e).map((t,i)=>({k:e.id+'|'+i,e,t:t[0],c:t[1],on:t[2],i}))).filter(x=>x.on).map(x=>{const c=DB.co[x.k]??={st:x.t<NOW.t-.4?'out':x.t<=NOW.t?'ready':x.t<=NOW.t+.2?'fire':'wait',o:x.t<=NOW.t-.3?.8:x.t<=NOW.t?.3:0};const q=rsvp(x.e).yes;c.n??=c.st=='out'?q:Math.round(q*c.o/10)*10;return Object.assign(x,{s:c,q})}).sort((a,b)=>a.t-b.t||a.e.r-b.e.r)}
const nextCourse=e=>courses().find(x=>x.e==e&&x.s.st!='out');
const mins=t=>Math.round((t-NOW.t)*60),when=t=>{const m=mins(t);return m<-1?`איחור ${-m} דק׳`:m<=1?'עכשיו':m<60?`בעוד ${m} דק׳`:`ב-${hh(t)}`};
// a drawing that looks like a QR code; it is a sample and does not scan
const qr=k=>{let o='',s=k*7919+13;const N=21,f=(x,y)=>x<7&&y<7||x>13&&y<7||x<7&&y>13;for(let y=0;y<N;y++)for(let x=0;x<N;x++){s=s*48271%2147483647;if(!f(x,y)&&s%5<2)o+=`M${x} ${y}h1v1h-1z`}return `<svg viewBox="-1 -1 23 23" class="qr" role="img" aria-label="קוד לסריקה, לדוגמה"><path fill="#fff" d="M-1-1h23v23h-23z"/><path d="${o}"/>${[[0,0],[14,0],[0,14]].map(p=>`<path fill-rule="evenodd" d="M${p[0]} ${p[1]}h7v7h-7zM${p[0]+1} ${p[1]+1}v5h5v-5zM${p[0]+2} ${p[1]+2}h3v3h-3z"/>`).join('')}</svg>`};

// what was sold with the event, short enough for one line
function packOf(e){if(e.opt)return '';if(small(e))return 'כיבוד קל';if(e.ty=='conf')return 'קפה וארוחה';if(e.id==HERO||e.id==CLI||e.ty=='brit')return 'זהב';const x=hv(e,21);return x>.72?'יהלום, בר פתוח':x>.5?'זהב, עמדת סושי':x>.3?'זהב, בר אלכוהול':'זהב'}
const ALG=/אלרג|צליאק|גלוטן|אגוז|בוטנ|לקטוז|טבעונ/;
(()=>{const T=day(NOW.n),q=(s,r,...t)=>{const e=T.find(v=>v.s==s&&RM[v.r][0]==r);if(e)DB.notes[e.id]=t};
 q(9,'גפן','מקרן ומיקרופון נייד מוכנים ב-8:45');q(12.5,'תמר','אלרגיה לאגוזים: 2 ילדים, שולחן 4');q(13,'ורד','עוגה מגיעה מבחוץ, לשמור בקירור');
 q(18.5,'תאנה','סבתא בכיסא גלגלים, שולחן ליד הכניסה');q(19.5,'תמר','אלרגיה לשומשום: החתן','להגיש ראשונות רק אחרי החופה');q(19.5,'ורד','חשבון אחד לחברה, בלי תשלום במקום')})();
// the sales team, and who closed every event. A new event belongs to whoever opened it; a manager may change it
const SEL=[['רוני','rose'],['עמית','sky'],['יובל','lemon'],['אלה','mint']];
const BY={v:0,m:{},
 // the same event always gives the same person: a plain mix of its day, hall and hour
 h(e,k){let x=(e.n+500)*131+(e.o?.r??e.r)*31+Math.round((e.o?.s??e.s)*4)*7+k*1013;x=Math.imul(x^x>>>15,2246822519);x=Math.imul(x^x>>>13,3266489917);return((x^x>>>16)>>>0)/4294967296},
 i:e=>BY.m[e.id]??e.by??Math.min(3,Math.floor(BY.h(e,1)**1.15*4)),
 // a client in the pipeline keeps the same person when the event is opened
 l:l=>l.by??[1,0,2,0,3][LDS.L.indexOf(l)%5],
 n:e=>SEL[BY.i(e)][0],
 me:()=>0,
 // the day the deal was closed: before today, and before the event
 d:e=>e.at??(e.n>NOW.n?NOW.n-Math.floor(BY.h(e,2)*200):e.n-20-Math.floor(BY.h(e,2)*180)),
 a:(i,t)=>`<span class="bya"><i style="background:var(--${SEL[i][1]});color:var(--${SEL[i][1]}I)" aria-hidden="true">${SEL[i][0][0]}</i>${t?`<span>${t===1?'':t+' '}${SEL[i][0]}</span>`:''}</span>`,
 line:i=>`סגירה: ${SEL[i][0]}`,
 // the same choice for an event and for a client in the pipeline
 lead(l,done){const L=[...SEL.keys()];V.sheet(`<span class="tg">מי מטפל</span><h2>${esc(l.n)}</h2><div class="pkl" style="margin-top:.8rem">${L.map(i=>`<button data-s="i" data-v="${i}" aria-pressed="${BY.l(l)==i}" style="display:flex;align-items:center;gap:.7rem">${BY.a(i)}<b>${SEL[i][0]}</b></button>`).join('')}</div><div class="ft"><button class="b" data-s="x">סגירה</button></div>`,'',{x(){},i(i){const o=l.by;l.by=+i;done?.();V.toast(`${l.n}: ${SEL[i][0]} בטיפול`,()=>l.by=o)}})},
 pick(h,on,f){V.sheet(`<h2 style="margin-top:0">של מי ${h}?</h2><div class="pkl">${SEL.map((s,i)=>`<button data-s="i" data-v="${i}" aria-pressed="${on==i}" style="display:flex;align-items:center;gap:.7rem">${BY.a(i)}<b>${s[0]}</b></button>`).join('')}</div>`,'',{i(i){f(+i)}})},
 set(e,done){V.sheet(`<span class="tg">מי סגר</span><h2>${esc(e.nm=='אופציה'?'שמור ללקוח':e.nm)}</h2><p>התגמול על האירוע עובר למי שבוחרים.</p><div class="pkl" style="margin-top:.8rem">${SEL.map((s,i)=>`<button data-s="i" data-v="${i}" aria-pressed="${BY.i(e)==i}" style="display:flex;align-items:center;gap:.7rem">${BY.a(i)}<b>${s[0]}</b></button>`).join('')}</div><div class="ft"><button class="b" data-s="x">סגירה</button></div>`,CL[e.r],{x(){},i(i){const o=BY.m[e.id];if(BY.i(e)==i)return;BY.m[e.id]=+i;BY.v++;done?.();V.toast(`מי סגר: ${SEL[i][0]}`,()=>{if(o==null)delete BY.m[e.id];else BY.m[e.id]=o;BY.v++})}})}};
