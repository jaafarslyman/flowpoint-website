import { chromium } from 'playwright';
const base='https://flowpoint-ai-34xv5f.freebuff.site';
const b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-crash-reporter']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p=await ctx.newPage();
const reqs=[]; p.on('request',r=>reqs.push(r.url()));
await p.goto(base+'/',{waitUntil:'networkidle'}); await p.waitForTimeout(1200);
const data=await p.evaluate(()=>{
  const res=performance.getEntriesByType('resource');
  const rows=res.map(r=>({name:r.name.replace(location.origin,''), type:r.initiatorType, transfer:r.transferSize, encoded:r.encodedBodySize}));
  const nav=performance.getEntriesByType('navigation')[0];
  return {rows, html: nav ? nav.transferSize : 0, htmlEncoded: nav ? nav.encodedBodySize : 0};
});
const videoReq=reqs.filter(u=>/desk-walkthrough|stamp3d/i.test(u));
const live=reqs.filter(u=>!/^https:\/\/flowpoint-ai-34xv5f/.test(u));
const local=reqs.filter(u=>/^https:\/\/flowpoint-ai-34xv5f/.test(u));
console.log('requests total', reqs.length, 'local', local.length, 'third-party', JSON.stringify(live));
console.log('video/3d requested before scroll:', JSON.stringify(videoReq));
const localEntries=data.rows.filter(r=>!r.name.startsWith('http'));
let sum=0; for(const r of localEntries){ sum += r.encoded || 0; }
console.log('navigation html encoded', data.htmlEncoded);
console.log('local subresources encoded total', sum, 'bytes; with html', sum+data.htmlEncoded, '=', ((sum+data.htmlEncoded)/1024).toFixed(0), 'KiB');
console.log(localEntries.map(r=>`${(r.encoded/1024).toFixed(1)}K ${r.name}`).join('\n'));
await ctx.close(); await b.close();
