const path=require('path'),os=require('os'),fs=require('fs');
const { chromium } = require(path.join(os.homedir(),'Documents/_dev/node-playwright/node_modules/playwright'));
const LANG=process.argv[2]||'en';
(async()=>{const b=await chromium.launch();const c=await b.newContext();await c.addInitScript("localStorage.setItem('fts-lang','"+LANG+"')");
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/play/?test&lang='+LANG);await p.waitForTimeout(3000);
const out=await p.evaluate(()=>{
 const S=new Set(),L=FTS.L,t=FTS.t;
 ['great','correct','notQuite','bibleSays','tryAgain','harder','memoryDone'].forEach(k=>S.add(t(k)));
 FTS.QSET.forEach(q=>{const x=L.questions[q.id]; if(x.q) S.add(x.q); if(x.clause) S.add(x.clause); if(x.lead) S.add(x.lead);
   if(x.a && !/^l/.test(q.id) && x.q) x.a.forEach(a=>S.add(a));
   S.add(FTS.verseText(q.verses));});
 FTS.STARS.forEach((st,i)=>{S.add(L.stars[i]);S.add(FTS.verseText([st.vref]));S.add(FTS.refText([st.vref]));});
 Object.values(L.pieces).forEach(x=>S.add(x));
 return [...S].filter(x=>x&&String(x).trim());
});
fs.writeFileSync('/tmp/'+LANG+'-strings.json',JSON.stringify(out,null,0));console.log(out.length,'strings; longest',Math.max(...out.map(s=>s.length)),'chars; total',out.reduce((a,s)=>a+s.length,0));
console.log(out.slice(0,5), out.filter(s=>/Luke|Matthew/.test(s)&&s.length<20).slice(0,3));await b.close()})();
