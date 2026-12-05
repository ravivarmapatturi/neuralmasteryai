const {chromium}=require('playwright');
(async()=>{const O=process.argv[2];const steps=(process.argv[3]||'1,2,3,4,5,6,7,8').split(',').map(Number);const W=Number(process.argv[4]||1280);const SLUG=process.argv[5]||'how-an-llm-works';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:W,height:900}});const p=await c.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
for(const s of steps){await p.goto((process.env.BASE||'http://localhost:5184')+'/lessons/'+SLUG+'?step='+s);await p.waitForSelector('.m3d canvas',{timeout:90000});await p.waitForTimeout(9000);
for(const f of [0.35,0.7,1]){await p.evaluate((f)=>{const r=document.querySelector('.m3d-bar input');const v=(Number(r.max)*f).toFixed(2);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(r,v);r.dispatchEvent(new Event('input',{bubbles:true}));},f);await p.waitForTimeout(1500);
await p.locator('.m3d-canvas').first().screenshot({path:`${O}/s${s}-${Math.round(f*100)}-${W}.png`});}}
console.log('errors',JSON.stringify([...new Set(errs)].slice(0,8)));await b.close()})();
