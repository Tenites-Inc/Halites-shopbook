// Bakery: pastries in the bake log, and wedding, birthday and occasion cake orders (HAL-73).
// Verified to fail (11 Dec 2026): with ckbake's wording check removed, 'no baking before the wording is
// checked' fails; with ckOwnerOnly returning no limits, 'staff cannot take a cake at short notice',
// 'wedding needs 21 days' notice' and 'staff cannot overbook a day' fail.
const {open}=require('./lib');
(async()=>{ const h=await open('cakes'), {ok,A,set,fill,T,go,E}=h;
  const O=id=>E(id=>{ const o=__s.CAKE.orders.find(x=>x.id===id); return o&&JSON.parse(JSON.stringify(o)); },id);
  const B=k=>E(k=>__s.BAL(k),k), S=id=>E(id=>__s.prod(id).stock,id);
  const iso=n=>E(n=>__s.dIso(n),n);
  const form=async o=>{ await fill('#ck-who',o.who); await fill('#ck-phone','0803 555 0000'); await set('#ck-occ',o.occ); await fill('#ck-date',o.date); await set('#ck-t1',o.t[0]||'8'); await set('#ck-t2',o.t[1]||''); await set('#ck-t3',o.t[2]||''); await set('#ck-t4',o.t[3]||'');
    await set('#ck-flav',o.flav||'vanilla'); await set('#ck-icing',o.icing||'butter'); await set('#ck-topper',!!o.topper); await set('#ck-stand',!!o.stand); await set('#ck-zone',o.zone||'pickup'); await fill('#ck-addr',o.addr||''); await fill('#ck-words',o.words||''); };
  await h.trade('bake');

  // --- pastries in the bake log ---
  await go('#bakery');
  ok('pastries on the bake log', /Meat pie/.test(await E(()=>document.querySelector('#bk-prod').textContent)));
  await set('#bk-prod','b-pie');
  ok('pastries counted in batches', /Batches made \(60 a batch\)/.test(await T('#bkbake')));
  const mi0=await S('b-mince'), pie0=await S('b-pie');
  await fill('#bk-bags','1'); await fill('#bk-out','60'); await set('#bk-by','Sola'); await set('#bk-cnt','Kemi'); await A('bkbake');
  ok('batch takes its own ingredients', await S('b-mince')===mi0-3 && await S('b-pie')===pie0+60);
  ok('pies keep 2 days', await E(()=>__s.prod('b-pie').batches.some(b=>b.qty===60 && b.exp===__s.prod('b-pie').batches[0].exp)));
  await set('#bk-prod','b-pie'); await fill('#bk-bags','1'); await fill('#bk-out','55'); await A('bkbake');
  ok('short pastry batch flagged', await E(()=>__s.BAKE.bakes[__s.BAKE.bakes.length-1].flags.includes('short')));
  ok('doughnuts are sell-first on the day', /Doughnut[\s\S]*0 fresh · 40 sell first/.test(await T('#bkfresh')));
  ok('pastries can go to distributors', !!(await h.p.$('#bd-q-b-pie')));
  ok('chin chin priced per pack in the cost table', /Chin chin \(250 g pack\)₦\d/.test(await T('#bkcost')));

  // --- cake orders ---
  await go('#cakes');
  ok('cake orders page in the nav', await E(()=>!!document.querySelector('#side a[href="#cakes"]')));
  ok('deposits held are in the books from the start', await B('dep')===-(22600000+4400000+7650000));
  ok('calendar shows the wedding day', /3 of 6/.test(await T('#ckcal')));
  ok('wording shown large for the decorator', /Happy 40th Birthday Adaeze/.test(await T('#cklist')) && /Read this back to the customer/.test(await T('#cklist')));
  await go('#obook'); ok('cakes on Orders & bookings', /Cake order/.test(await T('#oblist')) && /Wedding cake/.test(await T('#oblist')));

  // quote
  await go('#cakes'); const d5=await iso(5);
  await form({who:'Ada Obi', occ:'Birthday', date:d5, t:['8','6'], flav:'choc', icing:'fondant', topper:true, zone:'near', addr:'14 Opebi Road, Ikeja', words:'Happy Birthday Ada'});
  await A('ckquote');
  ok('price worked out from the price list', /₦119,500 · deposit ₦60,000 \(50%\)/.test(await T('#ck-quote')));
  ok('cancellation terms shown with the price', /7 or more days before/.test(await T('#ck-quote')));

  // limits
  await h.as('assistant'); await go('#cakes');
  await form({who:'Rush job', occ:'Birthday', date:await iso(1), t:['8']}); const n0=await E(()=>__s.CAKE.orders.length);
  await A('ckquote'); await A('cksave'); ok('staff cannot take a cake at short notice', await E(()=>__s.CAKE.orders.length)===n0);
  await form({who:'June wedding', occ:'Wedding', date:await iso(10), t:['10','8']}); await A('ckquote'); await A('cksave');
  ok('wedding needs 21 days\' notice', await E(()=>__s.CAKE.orders.length)===n0);
  await form({who:'Big party', occ:'Birthday', date:await iso(9), t:['12','10','8','6']}); await A('ckquote'); await A('cksave');
  ok('staff cannot overbook a day', await E(()=>__s.CAKE.orders.length)===n0);
  await form({who:'Ada Obi', occ:'Birthday', date:d5, t:['8','6'], flav:'choc', icing:'fondant', topper:true, zone:'near', addr:'14 Opebi Road, Ikeja', words:'Happy Birthday Ada'});
  await A('ckquote'); await A('cksave'); let c=(await E(()=>__s.CAKE.orders[0]));
  ok('staff can take an ordinary order', c.who==='Ada Obi' && c.state==='quote' && c.total===11950000 && c.dep===6000000);
  await h.as('owner'); await go('#cakes');
  await form({who:'Rush job', occ:'Birthday', date:await iso(1), t:['6']}); await A('ckquote'); await A('cksave');
  ok('owner can take a short-notice cake, and it is noted', /notice/.test((await E(()=>__s.CAKE.orders[0])).rush));
  await A('ckcancel',(await E(()=>__s.CAKE.orders[0].id)));

  // deposit, wording, baking, handover
  const id=c.id, cash0=await B('cash'), dep0=await B('dep'), sal0=await B('sales');
  await A('ckdepcash',id);
  ok('deposit is held, not a sale', await B('cash')===cash0+6000000 && await B('dep')===dep0-6000000 && await B('sales')===sal0);
  ok('deposit confirms the order', (await O(id)).state==='confirmed');
  await E(id=>__s.H.ckbake(id),id); ok('no baking before the wording is checked', (await O(id)).state==='confirmed');
  const fo0=await S('b-fondant'), b1=await E(()=>JSON.stringify(__s.ensureBK().bal));
  await A('ckword',id); await A('ckbake',id);
  const ob=await O(id);
  ok('baking takes the cake ingredients off', ob.state==='baking' && await S('b-fondant')<fo0 && ob.costVal>0);
  ok('baking is not yet in the books', await E(()=>JSON.stringify(__s.ensureBK().bal))===b1);
  await A('ckready',id); const cogs0=await B('cogs');
  await A('ckdone',id+'|cash');
  ok('handover is the sale, deposit released', await B('sales')===sal0-11950000 && await B('dep')===dep0 && await B('cash')===cash0+11950000);
  ok('cake ingredients become the cost of the sale', await B('cogs')===cogs0+ob.costVal);
  ok('books balance after handover', await h.balanced());

  // wedding with a stand
  await A('ckbake','CK-101'); await A('ckready','CK-101'); const dpS=await B('dep');
  await A('ckdone','CK-101|bank');
  ok('stand deposit held at handover', (await O('CK-101')).standHeld===true && await B('dep')===dpS+22600000-2000000);
  await A('ckstand','CK-101'); ok('stand deposit refunded when it comes back', !(await O('CK-101')).standHeld && await B('dep')===dpS+22600000);
  ok('books balance after the wedding', await h.balanced());

  // cancellations
  await h.as('assistant'); await go('#cakes'); await E(()=>__s.H.ckcancel('CK-102')); ok('staff cannot cancel', (await O('CK-102')).state==='confirmed');
  await h.as('owner'); await go('#cakes'); const c2=await B('cash');
  await A('ckcancel','CK-102'); ok('cancel waits for the PIN', (await O('CK-102')).state==='confirmed');
  await h.pin(); const k2=await O('CK-102');
  ok('under 7 days: half the deposit kept', k2.state==='cancelled' && k2.refund===2200000 && k2.kept===2200000 && await B('cash')===c2-2200000);
  await A('ckdepbank','CK-103'); await A('ckword','CK-103'); await A('ckbake','CK-103'); const l3=await B('loss'), cv3=(await O('CK-103')).costVal;
  await A('ckcancel','CK-103'); await h.pin(); const k3=await O('CK-103');
  ok('after baking: deposit kept, ingredients written off', k3.refund===0 && k3.kept===k3.dep && await B('loss')===l3+cv3);
  ok('books balance after cancellations', await h.balanced());
  process.exitCode=await h.done(); })();
