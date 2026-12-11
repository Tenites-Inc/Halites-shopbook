// Fresh produce pack (HAL-74): price board with one owner PIN, morning sort (spoiled thrown, soft moved),
// harvest at growing cost, spending on plots, and spoiled produce blocked at the till.
// Verified to fail (11 Dec 2026): with pdprices applying prices without the PIN, 'prices wait for the PIN'
// fails; with pdsort letting spoiled produce stay, 'spoiled produce must be thrown away' fails.
const {open}=require('./lib');
(async()=>{ const h=await open('produce'), {ok,A,set,fill,T,go,E}=h;
  const P=id=>E(id=>{ const p=__s.prod(id); return {stock:p.stock, price:p.price, cost:p.cost, batches:p.batches?p.batches.map(b=>Object.assign({},b)):null}; },id);
  const B=k=>E(k=>__s.BAL(k),k);
  await h.trade('produce');
  ok('produce opens on its pack page', await E(()=>location.hash)==='#produce');
  ok('prices not set yet this morning', /Not set/.test(await T('#pdstats')));

  // price board
  await h.as('assistant'); await go('#home'); await go('#produce'); ok('staff cannot change prices', !(await h.p.$('#pp-v-tomato')));
  await h.as('owner'); await go('#home'); await go('#produce');
  await fill('#pp-v-tomato','3000'); await A('pdprices'); ok('price under half of cost refused', (await P('v-tomato')).price===900000 && !(await h.p.$('#pin')));
  await fill('#pp-v-tomato','9500'); await fill('#pp-v-pepper','7500'); await A('pdprices');
  ok('prices wait for the PIN', (await P('v-tomato')).price===900000);
  await h.pin();
  ok('one PIN sets the board', (await P('v-tomato')).price===950000 && (await P('v-pepper')).price===750000);
  ok('changes are in the price log', await E(()=>__s.priceLog.slice(0,2).every(x=>x.where==="today's price board")));
  ok('board marked as set today', /Set/.test(await T('#pdstats')) && /up from ₦9,000/.test(await T('#pdprices')));

  // till and quick note sell the oldest good produce, never spoiled
  await go('#sell'); await A('add','v-tomato'); await A('pay','cash'); await A('newsale');
  let tm=await P('v-tomato');
  ok('till sells the oldest good tomatoes first', tm.batches.some(b=>b.qty===5) && tm.batches.some(b=>b.qty===2) && tm.batches.some(b=>b.qty===14));
  let n=await E(()=>__s.qnParse('sold 22 tomatoes 200000'));
  ok('quick note will not sell spoiled tomatoes', !!n.err && /Only 19/.test(n.err));
  await go('#home'); if(!(await h.p.$('#db-note'))) await A('dbfold','qn');
  await fill('#db-note','sold 2 yam 9000'); await A('dbunderstand'); await A('dbsave');
  const ym=await P('v-yam');
  ok('quick note takes from the dated stock too', ym.stock===78 && ym.batches[0].qty===78);

  // morning sort
  await go('#home'); await go('#produce'); await fill('#ps-t-v-tomato','0'); await fill('#ps-t-v-onion','1'); await A('pdsort');
  ok('spoiled produce must be thrown away', (await P('v-tomato')).batches.some(b=>b.qty===2) && (await P('v-onion')).stock===24);
  await fill('#ps-t-v-onion','0');
  await fill('#ps-t-v-pepper','50'); await A('pdsort'); ok('cannot throw away more than is there', (await P('v-pepper')).stock===12);
  await go('#home'); await go('#produce');
  const ls0=await B('loss'), tc=(await P('v-tomato')).cost, uc=(await P('v-ugwu')).cost;
  await fill('#ps-t-v-tomato','2'); await fill('#ps-s-v-tomato','3'); await fill('#ps-t-v-ugwu','4'); await A('pdsort');
  tm=await P('v-tomato');
  ok('spoiled tomatoes gone', tm.stock===16 && await E(()=>__s.prod('v-tomato').batches.every(b=>b.exp>=__s.dIso(0))));
  ok('soft tomatoes on sale today only', (await P('v-tomsoft')).stock===3);
  ok('thrown produce is a loss at cost', await B('loss')===ls0+Math.round(2*tc)+Math.round(4*uc));
  ok('books balance after the sort', await h.balanced());

  // harvest and plot spending
  const st0=await B('stock'), tq=(await P('v-tomato')).stock, pl=await E(()=>Object.assign({},__s.PROD.plots[0]));
  await set('#ph-plot','P1'); await fill('#ph-qty','2'); await A('pdharvest');
  ok('harvest goes on the stall in buckets', (await P('v-tomato')).stock===tq+16);
  ok('harvest carries its growing cost', await E(()=>__s.PROD.plots[0].val)===pl.val-Math.round(pl.val*2/(pl.exp-pl.harv)));
  ok('harvest is not a ledger entry', await B('stock')===st0);
  ok('plot cost per basket shown', /a basket/.test(await T('#pdplots')));
  await h.as('assistant'); await go('#home'); await go('#produce'); const c0=await B('cash');
  await set('#pi-plot','P3'); await fill('#pi-amt','25000'); await A('pdspend'); ok('staff spending over ₦20,000 waits for the owner', await B('cash')===c0);
  await h.as('owner'); await go('#home'); await go('#produce'); const v3=await E(()=>__s.PROD.plots[2].val);
  await set('#pi-plot','P3'); await set('#pi-what','Fertiliser'); await fill('#pi-amt','15000'); await A('pdspend');
  ok('spending on a plot adds to the growing crop', await B('cash')===c0-1500000 && await E(()=>__s.PROD.plots[2].val)===v3+1500000);
  ok('books balance at the end', await h.balanced());
  process.exitCode=await h.done(); })();
