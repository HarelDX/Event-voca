// pictures for the "all screens" page. run after a visual change: node make-shots.cjs
const {chromium}=require('playwright'),{execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
(async()=>{const out=path.join(__dirname,'shots'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'shots-'));fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(),J=[];
for(const[d,w,h]of[['p',390,747],['d',1280,800]])for(const k of['l','k'])J.push([d,w,h,k]);
await Promise.all(J.map(async([d,w,h,k])=>{const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('ERR',e.message));await p.emulateMedia({reducedMotion:'reduce'});const U='file://'+path.join(__dirname,'index.html');
 await p.goto(U);const L=await p.evaluate(()=>SHOTS());
 for(const[n,i]of L.entries()){await p.goto('about:blank');await p.goto(U);await p.evaluate(([i,k])=>{V.role='all';V.setTheme(k=='k'?'dark':'light');OPEN(i);document.body.classList.add('nopg');document.getElementById('toast').hidden=true},[i,k]);await p.waitForTimeout(i=='home'?2600:220);await p.screenshot({path:path.join(tmp,`${d}${k}-${String(n).padStart(2,'0')}.png`)})}await p.close()}));await b.close();
execFileSync('python3',['-c',`import sys,glob,os
from PIL import Image
for s,z in [('pl',(390,747)),('pk',(390,747)),('dl',(800,500)),('dk',(800,500))]:
    F=sorted(glob.glob(sys.argv[1]+'/'+s+'-*.png'));W=Image.new('RGB',(z[0]*6,z[1]*-(-len(F)//6)))
    for i,f in enumerate(F):W.paste(Image.open(f).convert('RGB').resize(z,Image.LANCZOS),(i%6*z[0],i//6*z[1]))
    W.save(sys.argv[2]+'/'+s+'.webp',quality=78,method=5)`,tmp,out]);fs.rmSync(tmp,{recursive:true});console.log(fs.readdirSync(out).length,'sheets')})();
