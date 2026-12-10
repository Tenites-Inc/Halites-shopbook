// Hold-then-handover orders, the fee rule, customer-link plans per trade, safety on the move, partner exceptions, price log.
const {open}=require('./lib');
(async()=>{ const h=await open('network'), {ok,A,set,fill,T,go,E,pin}=h;
  const lastOrder=()=>E(()=>{ const o=__s.orders[0]; return {id:o.id, state:o.state, fee:o.fee, code:o.code, ch:o.ch, total:o.total, when:o.when}; });
  // customer orders from the shop's own link
  await h.role('customer'); await go('#cshop'); await A('cdemolive'); const pid=await E(()=>document.querySelector('#cgrid [data-act="cadd"]').dataset.arg);
  await A('cadd',pid); await A('cadd',pid); await A('corder'); let o=await lastOrder(); ok('order sent', o.state==='new' && o.ch==='Shop link');
  await h.role('shop'); await go('#orders'); await A('oaccept',o.id); let b0=await h.bal(); const pend0=await E(()=>__s.cust.pend);
  await h.role('customer'); await go('#corders'); await A('cpay',o.id); o=await lastOrder();
  ok('paid order is held, not in the shop wallet', o.state==='held' && (await h.bal()).bank===b0.bank); ok('points wait for delivery', await E(()=>__s.cust.pend)===pend0);
  await A('cbcode',o.id); ok('customer sees handover code', (await T('#corderlist')).includes(o.code));
  await h.role('shop'); await go('#orders'); await A('oself',o.id); await fill('#oc-'+o.id,'0000'); await A('ocode',o.id); ok('wrong code refused', /does not match/.test(await T('#orderlist')) && (await lastOrder()).state==='booked');
  await fill('#oc-'+o.id,o.code); await A('ocode',o.id); let b1=await h.bal(); o=await lastOrder();
  ok('delivered releases full amount, no fee on own link', o.state==='delivered' && o.fee===0 && b1.bank-b0.bank===o.total); ok('sale posted to books', b1.sales<b0.sales); ok('points count on delivery', await E(()=>__s.cust.pend)>pend0);
  // a directory customer carries the booking fee
  let guard=0; do { await A('neworder'); o=await lastOrder(); } while(o.ch!=='ShopBook directory' && guard++<5);
  ok('directory order exists', o.ch==='ShopBook directory'); await A('oaccept',o.id); await A('opaid',o.id); o=await lastOrder(); ok('directory order carries fee', o.fee>0 && o.fee<=200000);
  b0=await h.bal(); await A('obook',o.id); await fill('#oc-'+o.id,o.code); await A('ocode',o.id); b1=await h.bal();
  ok('fee goes to fees, net to wallet', b1.bank-b0.bank===o.total-o.fee && b1.fees-b0.fees===o.fee);
  // cancel while held refunds and restocks
  await A('neworder'); o=await lastOrder(); await A('oaccept',o.id); await A('opaid',o.id); const stk=await E(id=>{const ln=__s.orders.find(x=>x.id===id).lines; const k=Object.keys(ln)[0]; return [k,__s.prod(k).stock]},o.id); b0=await h.bal();
  await A('ocancel',o.id); ok('cancel refunds, nothing booked', (await lastOrder()).state==='refunded' && (await h.bal()).bank===b0.bank); ok('goods back on shelf', await E(k=>__s.prod(k).stock,stk[0])>stk[1]);
  // plans by trade
  await h.role('customer'); await go('#cshop'); await A('cadd',pid); await A('cplan','basket'); await A('cplan','monthly'); o=await lastOrder(); ok('monthly basket becomes an order to accept', o.state==='new' && o.when==='1st of the month');
  await h.role('shop'); await h.trade('food'); await h.role('customer'); await go('#cshop'); await A('cdemolive'); ok('food pre-order card', /Party trays/.test(await T('#cplans'))); await A('cplan','pre'); o=await lastOrder(); ok('pre-order sent with day', o.state==='new' && o.when==='Saturday');
  await h.role('shop'); await h.trade('gas'); await h.role('customer'); await go('#cshop'); await A('cdemolive'); await A('cplan','slot'); o=await lastOrder(); ok('gas refill slot booked', /Today 4–6pm/.test(o.when));
  await h.role('shop'); await h.trade('pharm'); await h.role('customer'); await go('#cshop'); await A('cdemolive'); await A('cplan','remind'); ok('reminder needs consent', await E(()=>!__s.cust.remind));
  await set('#cp-ok',true); await A('cplan','remind'); ok('reminder set with consent', await E(()=>!!__s.cust.remind)); await A('cplan','remindstop'); ok('reminder stopped and deleted', await E(()=>!__s.cust.remind));
  // van driver safety, partner exceptions
  await h.role('shop'); await h.trade('whole'); await go('#route'); if(await h.p.$('[data-act="rplan"]')) await A('rplan'); 
  ok('driver safety card', /Driver safety/.test(await T('#rsafety'))); const al0=await E(()=>__s.SAL.alerts.length); await E(()=>document.querySelector('#rsafety [data-act="tripalert"]').click()); await h.p.waitForTimeout(150); ok('driver alert raised', await E(()=>__s.SAL.alerts.length)===al0+1);
  await h.role('partner'); await go('#console'); ok('partner exceptions show alerts', /Exceptions/.test(await T('#psafety')) && /Musa/.test(await T('#psafety')));
  // price log
  await h.role('shop'); await h.trade('prov'); await go('#stock'); await A('costcard','noodle'); await fill('#cc-target','55'); await A('cccalc'); await A('ccprice'); await pin(); await go('#stock'); ok('price change logged', /Indomie|noodle|Noodle/i.test(await T('#pricelog')) && /cost card/.test(await T('#pricelog')));
  ok('books balance', await h.balanced());
  process.exitCode = await h.done(); })();
