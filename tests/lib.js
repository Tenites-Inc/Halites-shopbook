// Shared harness: builds a test copy of the demo with a hook, opens it, gives helpers.
const fs=require('fs'), path=require('path'), {chromium}=require('playwright');
const SRC=process.env.SHOPBOOK_SRC || path.join(__dirname,'..','index.html'), OUT=path.join(__dirname,'app-test.html');
function build(){ const t=fs.readFileSync(SRC,'utf8'), o="route(); render(); resetIdle();\n})();"; if(!t.includes(o)) throw new Error('hook anchor missing');
  const hook="window.__s={SAL,ensureBK,customers,takings,products,prod,zLog,usedRefs,orders,H,ui,act:()=>active,drawerParts,expectedCash,shopReqs,suppliers,W,cust,MOVES,SOS,CID,RC,rcCalc,priceLog,MK,me:()=>me(),DB,BAL,qnParse,TM,BAKE,CAKE,dIso,FARM,PROD,hiddenStock,INV,BREC,ASSETS,BR,BILL,hbInit,hbMonth,TL,tlSet,tlFresh,tlHem};\n";
  const body=t.replace(o,hook+o); fs.writeFileSync(OUT, /^<!doctype/i.test(body) ? body : '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>\n'+body+'\n</body></html>'); }
async function open(name, vp){ build(); const b=await chromium.launch(), p=await b.newPage({viewport:vp||{width:1280,height:900}, deviceScaleFactor:(vp&&vp.dsf)||1}), errs=[]; let pass=0, fail=0;
  p.on('pageerror',e=>errs.push(e.stack.split('\n').slice(0,2).join(' | ')));
  await p.goto('file://'+OUT+'#home'); await p.waitForTimeout(400);
  const E=(f,a)=>p.evaluate(f,a), wait=ms=>p.waitForTimeout(ms);
  const h={p,E,errs,
    ok:(n,c)=>{ if(c){pass++;} else {fail++; console.log('FAIL',name,'·',n);} },
    A:async(a,g)=>{ const r=await E(([a,g])=>{ const e=[...document.querySelectorAll(`[data-act="${a}"]`+(g!=null?`[data-arg="${g}"]`:''))].find(x=>x.offsetParent!==null); if(!e) return false; e.click(); return true; },[a,g]); if(!r) console.log('  missing',a,g); await wait(110); return r; },
    set:async(s,v)=>{ await E(([s,v])=>{ const e=document.querySelector(s); if(!e) throw new Error('no '+s); if(e.type==='checkbox') e.checked=v; else e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); },[s,v]); await wait(150); },
    fill:async(s,v)=>{ await p.fill(s,String(v)); },
    T:s=>E(s=>{ const e=document.querySelector(s); return e?e.textContent.replace(/\s+/g,' '):''; },s),
    go:async hsh=>{ await E(x=>{location.hash=x},hsh); await wait(200); },
    unlock:async()=>{ await wait(120); if(await E(()=>!document.getElementById('lock').hidden)){ await p.fill('#lock-pin','1111'); await E(()=>document.querySelector('[data-act="unlock"]').click()); await wait(150);} },
    pin:async()=>{ await wait(120); if(await p.$('#pin')){ await p.fill('#pin','1111'); await E(()=>{ const b=[...document.querySelectorAll('#mbody [data-act]')].find(x=>/pin/i.test(x.dataset.act)&&x.offsetParent); b&&b.click(); }); await wait(180);} },
    as:async who=>{ await h.set('#who-view',who); await h.unlock(); },
    role:async r=>{ await h.set('#role-view',r); await h.unlock(); },
    trade:async t=>{ await h.set('#trade',t); },
    bal:()=>E(()=>Object.assign({},__s.ensureBK().bal)),
    balanced:()=>E(()=>Object.values(__s.ensureBK().bal).reduce((a,c)=>a+c,0)===0),
    done:async()=>{ h.ok('no page errors', errs.length===0); if(errs.length) console.log('  errors',errs.slice(0,3)); console.log(`${name}: ${pass} passed, ${fail} failed`); await b.close(); return fail; }};
  return h; }
module.exports={open};
