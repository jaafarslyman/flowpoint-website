import { chromium } from 'playwright';
const base='http://127.0.0.1:3000';
const b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-crash-reporter','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const errors=[];
const ctx=await b.newContext({viewport:{width:1440,height:900}});
const p=await ctx.newPage();
p.on('console',m=>{ if(m.type()==='error') errors.push('console: '+m.text()); });
p.on('pageerror',e=>errors.push('pageerror: '+e.message));
await p.goto(base+'/',{waitUntil:'networkidle'});
await p.screenshot({path:'.tmp-media/qa/home-hero-desktop.jpg',type:'jpeg',quality:80});
// video section
await p.locator('#see-the-desk').scrollIntoViewIfNeeded();
await p.waitForTimeout(2500);
const v=await p.evaluate(()=>{const v=document.querySelector('[data-demo-video]'); return {paused:v.paused, ready:v.readyState, src:v.currentSrc.split('/').pop(), btnHidden:document.querySelector('[data-video-play]').hidden, t:v.currentTime};});
console.log('video desktop', JSON.stringify(v));
await p.screenshot({path:'.tmp-media/qa/home-video-desktop.jpg',type:'jpeg',quality:80});
// signoff 3d
await p.locator('.signoff-visual').scrollIntoViewIfNeeded();
await p.waitForFunction(()=>document.querySelector('.stamp3d.is-live canvas'),null,{timeout:15000}).catch(()=>{});
await p.waitForTimeout(2600);
console.log('home stamp3d live', await p.evaluate(()=>document.querySelector('.stamp3d').className));
await p.screenshot({path:'.tmp-media/qa/home-signoff-desktop.jpg',type:'jpeg',quality:80});
// packages
await p.locator('.pkg-grid').scrollIntoViewIfNeeded();
await p.waitForTimeout(900);
await p.screenshot({path:'.tmp-media/qa/home-packages-desktop.jpg',type:'jpeg',quality:80});
for (const [path,name] of [['/product/','product'],['/packages/','packages'],['/trust/','trust-top'],['/404/','404'],['/about/','about']]) {
  await p.goto(base+path,{waitUntil:'networkidle'});
  await p.waitForTimeout(800);
  await p.screenshot({path:`.tmp-media/qa/${name}-top.jpg`,type:'jpeg',quality:80});
}
await p.goto(base+'/trust/',{waitUntil:'networkidle'});
await p.locator('.trust-shot').scrollIntoViewIfNeeded(); await p.waitForTimeout(1100);
await p.screenshot({path:'.tmp-media/qa/trust-draft.jpg',type:'jpeg',quality:80});
await p.locator('.trust-stamp-grid').scrollIntoViewIfNeeded();
await p.waitForFunction(()=>document.querySelector('.trust-stamp-section .stamp3d.is-live canvas'),null,{timeout:15000}).catch(()=>{});
await p.waitForTimeout(2600);
await p.screenshot({path:'.tmp-media/qa/trust-3d.jpg',type:'jpeg',quality:80});
// product verbs
await p.goto(base+'/product/',{waitUntil:'networkidle'});
await p.locator('.verb-cards').scrollIntoViewIfNeeded(); await p.waitForTimeout(1100);
await p.screenshot({path:'.tmp-media/qa/product-verbs.jpg',type:'jpeg',quality:80});
// packages blocks
await p.goto(base+'/packages/',{waitUntil:'networkidle'});
await p.locator('.package-block').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(1100);
await p.screenshot({path:'.tmp-media/qa/packages-block.jpg',type:'jpeg',quality:80});
await ctx.close();
// mobile
const mctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
const m=await mctx.newPage();
m.on('console',msg=>{ if(msg.type()==='error') errors.push('m-console: '+msg.text()); });
m.on('pageerror',e=>errors.push('m-pageerror: '+e.message));
await m.goto(base+'/',{waitUntil:'networkidle'});
await m.screenshot({path:'.tmp-media/qa/home-hero-mobile.jpg',type:'jpeg',quality:80});
const mstate=await m.evaluate(()=>({laptop:getComputedStyle(document.querySelector('.hero-device--laptop')).display, phone:getComputedStyle(document.querySelector('.hero-device--phone')).display, photo:getComputedStyle(document.querySelector('.hero-stage-photo')).display, lanes:getComputedStyle(document.querySelector('.desk--lanes')).display}));
console.log('mobile hero display', JSON.stringify(mstate));
await m.locator('#see-the-desk').scrollIntoViewIfNeeded(); await m.waitForTimeout(900);
const mv=await m.evaluate(()=>{const v=document.querySelector('[data-demo-video]'); return {paused:v.paused, sources:v.querySelectorAll('source[src]').length, btnHidden:document.querySelector('[data-video-play]').hidden, manual:document.querySelector('[data-video-root]').className};});
console.log('video mobile reduced-motion', JSON.stringify(mv));
await m.screenshot({path:'.tmp-media/qa/home-video-mobile.jpg',type:'jpeg',quality:80});
await m.goto(base+'/trust/',{waitUntil:'networkidle'});
await m.screenshot({path:'.tmp-media/qa/trust-top-mobile.jpg',type:'jpeg',quality:80});
await mctx.close();
await b.close();
console.log('errors:', errors.length ? errors.join(' || ') : 'none');
