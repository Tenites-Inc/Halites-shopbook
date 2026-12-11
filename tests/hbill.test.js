// Halites' own billing (HAL-77, ratified 11 Dec 2026).
// Verified to fail (11 Dec 2026): with the active rule counting every signed-up shop, 'invoice counts only active shops'
// fails; with hbfix not recounting in Lagos time, 'shops below the rule in Lagos time come off' fails.
const {open}=require('./lib');
(async()=>{ const h=await open('hbill'), {ok,A,T,go,E}=h;
  const R=()=>E(()=>{ const R=__s.hbInit(); return {n:R.shops.length, act:R.shops.filter(x=>x.days>=R.act).length, fee:R.fee, inv:R.inv.map(i=>({no:i.no,state:i.state,n:i.n,amt:i.amt,cn:i.cn||0,ids:i.ids.length})), drop:R.shops.filter(x=>x.days===R.act&&x.lagos<R.act).length, flag:R.shops.filter(x=>x.flag).length}; });
  await h.role('halites'); await go('#hbill');
  ok('review desk cannot see billing', !(await E(()=>!!document.querySelector('#side a[href="#hbill"]'))) || await E(()=>document.querySelector('#v-hbill').hidden));
  await h.as('hfinance'); await go('#home'); await go('#hbill');
  ok('Halites finance sees billing', await E(()=>!document.querySelector('#v-hbill').hidden));
  let r=await R(); ok('200 pilot shops, some not active', r.n===200 && r.act>100 && r.act<r.n);
  ok('fee due is active shops × fee', (await T('#hbstats')).includes('₦'+(r.act*r.fee/100).toLocaleString('en-NG')) && (await T('#hbstats')).includes(r.act+' × ₦2,500'));
  ok('fee shown as a sample to be agreed', /to be agreed with Wema/.test(await T('#hbrule')) && /sample figures/.test(await T('#hbrule')));
  ok('no VAT while under ₦100 million', /No VAT/.test(await T('#hbrule')));
  ok('shops pay nothing', /Shops pay Halites nothing/.test(await T('#hbrule')));
  await A('hbissue'); r=await R();
  ok('invoice counts only active shops', r.inv.length===1 && r.inv[0].n===r.act && r.inv[0].amt===r.act*r.fee && r.inv[0].ids===r.act);
  await A('hbissue'); ok('one invoice a month', (await R()).inv.length===1);
  await A('hbquery',r.inv[0].no); ok('bank can query shops on the line', (await R()).inv[0].state==='query' && /Lagos time/.test(await T('#hbinv')));
  ok('cannot be marked paid while queried', (await A('hbpaid',r.inv[0].no), (await R()).inv[0].state==='query'));
  await A('hbfix',r.inv[0].no); const r2=await R();
  ok('shops below the rule in Lagos time come off', r2.drop>0 && r2.inv[0].n===r.act-r2.drop && r2.inv[0].cn===r2.drop*r.fee && r2.inv[0].state==='sent');
  ok('query only once', !(await E(()=>!!document.querySelector('[data-act="hbquery"]'))));
  await A('hbpaid',r.inv[0].no); ok('payment recorded', (await R()).inv[0].state==='paid' && /received/.test(await T('#hbinv')));
  const idle=await E(()=>__s.hbInit().shops.filter(x=>x.days<10).sort((a,b)=>a.days-b.days||b.last-a.last)[0].id);
  await A('hbagent',idle); ok('quiet shop sent to field agents', (await R()).flag===1 && /with the field agents/.test(await T('#hbshops')));
  await h.as('reviewer'); await A('hbagent',await E(()=>__s.hbInit().shops.filter(x=>x.days<10&&!x.flag)[0].id)); ok('review desk cannot act on billing', (await R()).flag===1);
  process.exitCode=await h.done(); })();
