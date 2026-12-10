// Marketing: in-app only, owner composes from templates, automatic checks, Halites approves before any customer sees it.
// Verified to fail: with hrok's reviewer check removed and mknew delivering straight to the inbox,
// 'nothing reaches the customer before Halites approves' fails (10 Dec 2026).
const {open}=require('./lib');
(async()=>{ const h=await open('marketing'), {ok,A,set,fill,T,go,E}=h;
  const camps=()=>E(()=>__s.MK.camps.map(c=>({id:c.id,state:c.state,why:c.why,trade:c.trade})));
  const inbox=()=>E(()=>(__s.cust.inbox||[]).map(m=>({id:m.id,type:m.type,alert:m.alert,pid:m.pid})));
  await h.trade('prov');
  // staff cannot reach marketing
  await h.as('assistant'); await go('#mkt'); ok('assistant is kept out of marketing', !(await E(()=>location.hash)).includes('mkt'));
  ok('assistant has no Marketing in the menu', !/Marketing/.test(await T('#side')));
  await h.as('owner'); await go('#mkt'); ok('owner sees marketing', /New promotion/.test(await T('#mknew')));
  // automatic checks
  await set('#mk-note','BEST PRICE!!! call 08031234567'); const t1=await T('#mknew');
  ok('capitals refused', /capital letters/.test(t1)); ok('exclamation marks refused', /exclamation/.test(t1)); ok('phone numbers refused', /phone numbers/.test(t1)); ok('unprovable claims refused', /not allowed/.test(t1));
  ok('send button disabled while checks fail', await E(()=>document.querySelector('[data-act="mknew"]').disabled)); await A('mknew'); ok('nothing queued while checks fail', (await camps()).length===0);
  await set('#mk-note','Fresh stock arrived this morning.'); await set('#mk-pct','60'); ok('discount above 50% refused', /between 5% and 50%/.test(await T('#mknew'))); await set('#mk-pct','10');
  const pid=await E(()=>__s.MK.draft.prov.pid), p0=await E(id=>__s.prod(id).price,pid);
  await A('mknew'); let c=await camps(); ok('valid promotion waits for Halites', c[0].state==='review');
  ok('nothing reaches the customer before Halites approves', (await inbox()).length===0);
  ok('shop price unchanged before approval', await E(id=>__s.prod(id).promo,pid)==null);
  // only the reviewer can approve
  await A('hrok',c[0].id); ok('the shop owner cannot approve', (await camps())[0].state==='review');
  await h.role('halites'); await go('#hreview'); ok('review desk shows the promotion', (await T('#hrqueue')).includes(c[0].id));
  await A('hrok',c[0].id); c=await camps(); ok('approved promotion is sent', c[0].state==='sent');
  ok('customer gets it in the app', (await inbox())[0].id===c[0].id);
  ok('the offer price applies to everyone', await E(id=>__s.prod(id).promo.pct,pid)===10);
  // second promotion: sent back with a reason
  await h.role('shop'); await go('#mkt'); await set('#mk-kind','new'); await A('mknew'); c=await camps();
  await h.role('halites'); await go('#hreview'); await set('#hr-why-'+c[0].id,'words'); await A('hrno',c[0].id); c=await camps();
  ok('sent back with the reason', c[0].state==='rejected' && /professional/.test(c[0].why)); ok('rejected promotion never delivered', (await inbox()).length===1);
  // third: approved, alert limit and weekly cap
  await h.role('shop'); await go('#mkt'); await set('#mk-kind','back'); await A('mknew'); c=await camps(); await h.role('halites'); await go('#hreview'); await A('hrok',c[0].id);
  const ib=await inbox(); ok('second offer the same day arrives without an alert', ib[0].alert===false && ib.length===2);
  await h.role('shop'); await go('#mkt'); ok('third promotion in a week refused', /already sent 2 promotions/.test(await T('#mknew')));
  // customer: report, opt out
  await h.role('customer'); await go('#cinbox'); const mid=(await inbox())[0].id; await A('cirep',mid);
  await h.role('halites'); await go('#hreview'); const rid=await E(()=>__s.MK.reports[0].id); await A('hrrep',rid+'|remove');
  ok('removed message leaves the inbox', !(await inbox()).some(m=>m.id===mid)); ok('shop gets a strike', await E(()=>__s.MK.strikes.prov)===1);
  await h.role('customer'); await go('#cinbox'); await A('cimute','Mama Ngozi Provisions'); ok('customer can stop offers from a shop', await E(()=>__s.MK.optout['Mama Ngozi Provisions'])===true);
  // automation template approved once
  await h.role('shop'); await go('#mkt'); await A('mkauto','back'); ok('automatic message waits for Halites', await E(()=>__s.MK.autos['prov|back'].state)==='review');
  await h.role('halites'); await go('#hreview'); await A('hrok','A|prov|back'); ok('template approved once', await E(()=>__s.MK.autos['prov|back'].state)==='approved');
  // reviews only from buyers, after delivery
  await E(()=>{ __s.MK.optout={}; }); await h.role('customer'); await go('#cshop'); await A('cdemolive'); const cp=await E(()=>document.querySelector('#cgrid [data-act="cadd"]').dataset.arg); await A('cadd',cp); await A('corder');
  await h.role('shop'); await go('#orders'); const oid=await E(()=>__s.orders[0].id); await A('oaccept',oid); await A('opaid',oid); await A('oself',oid); const code=await E(id=>__s.orders.find(o=>o.id===id).code,oid); await fill('#oc-'+oid,code); await A('ocode',oid);
  const rv=(await inbox()).find(m=>m.type==='review'); ok('review request after a delivered order', !!rv);
  await h.role('customer'); await go('#cinbox'); await A('cirate',rv.id+'|4'); ok('customer review reaches the shop', await E(()=>__s.MK.reviews[0].who==='Mr Bello' && __s.MK.reviews[0].stars===4));
  await h.role('shop'); await go('#mkt'); ok('shop has no delete button for reviews', !(await h.p.$('#mkrevs [data-act*="del"]')));
  // pharmacy: prescription medicine cannot be advertised
  await h.trade('pharm'); await go('#mkt'); const rx=await E(()=>__s.products.find(p=>p.rx).id); await set('#mk-item',rx); ok('prescription medicine cannot be advertised', /Prescription medicines/.test(await T('#mknew')));
  ok('books balance', await h.balanced());
  process.exitCode=await h.done(); })();
