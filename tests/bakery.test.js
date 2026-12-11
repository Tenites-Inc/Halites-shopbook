// Bakery trade pack (HAL-72): bakes counted by a second person, yield and weight checks, freshness and
// stale bread, distributors on credit with settlement, cost per loaf.
// Verified to fail (11 Dec 2026): with bkbake's two-person check removed, 'baker cannot count own loaves'
// fails; with bkGate always returning '', 'staff cannot give bread over the limit' and 'high returns need the
// owner' fail.
const {open}=require('./lib');
(async()=>{ const h=await open('bakery'), {ok,A,set,fill,T,go,E}=h;
  const P=id=>E(id=>{ const p=__s.prod(id); return {stock:p.stock, cost:p.cost, batches:p.batches?p.batches.map(b=>Object.assign({},b)):null}; },id);
  const cust=id=>E(id=>Object.assign({},__s.customers.find(c=>c.id===id)),id);
  const D=()=>E(()=>__s.BAKE.disp.map(d=>({id:d.id, cid:d.cid, state:d.state, due:d.due, cash:d.cash})));
  await h.trade('bake');
  ok('bakery opens on its pack page', await E(()=>location.hash)==='#bakery');
  ok('pack page in the nav', await E(()=>!!document.querySelector('#side a[href="#bakery"]')));
  ok('stats show stale bread', /Stale\s*5/.test(await T('#bkstats')));

  // --- the till sells oldest first and refuses stale ---
  await go('#sell');
  ok('Sell shows the shelf by freshness', /5 stale/.test(await T('#packsell')));
  const big0=await P('b-big');
  await A('add','b-big'); await A('pay','cash');
  const big1=await P('b-big');
  ok('till sells the oldest good bread first', big1.batches.find(b=>b.qty===17) && big1.batches.find(b=>b.qty===60) && big1.batches.find(b=>b.qty===5));
  ok('stale loaves still stale, not sold', big1.batches.filter(b=>b.qty===5).length===1);
  await A('newsale');
  ok('made bread is not on Restock', await (async()=>{ await go('#reorder'); return !/Sliced bread/.test(await T('#v-reorder')); })());

  // --- record a bake ---
  await go('#bakery'); const b0=await h.bal(), fl0=(await P('b-flour')).stock, wr0=(await P('b-wrap')).stock;
  await set('#bk-prod','b-big'); await fill('#bk-bags','2'); await fill('#bk-out','200'); await set('#bk-by','Sola'); await set('#bk-cnt','Sola');
  await A('bkbake'); ok('baker cannot count own loaves', (await P('b-flour')).stock===fl0);
  await set('#bk-cnt','Kemi'); await A('bkbake');
  let bk=await E(()=>Object.assign({},__s.BAKE.bakes[__s.BAKE.bakes.length-1]));
  ok('bake recorded with both names', bk.by==='Sola' && bk.cnt==='Kemi' && bk.out===200 && bk.std===200 && bk.flags.length===0);
  ok('flour taken off for 2 bags', (await P('b-flour')).stock===fl0-100 && (await P('b-wrap')).stock===wr0-200);
  const big2=await P('b-big');
  ok('loaves added with a sell-by date', big2.stock===big1.stock+200 && big2.batches.some(b=>b.qty===200));
  ok('baking moves cost into loaves, no ledger entry', JSON.stringify(await h.bal())===JSON.stringify(b0));
  await set('#bk-prod','b-big'); await fill('#bk-bags','1'); await fill('#bk-out','90'); await A('bkbake');
  bk=await E(()=>__s.BAKE.bakes[__s.BAKE.bakes.length-1].flags);
  ok('short bake flagged', bk.includes('short'));
  await set('#bk-prod','b-big'); await fill('#bk-bags','1'); await fill('#bk-out','110'); await fill('#bk-wt','650'); await A('bkbake');
  bk=await E(()=>__s.BAKE.bakes[__s.BAKE.bakes.length-1].flags);
  ok('too many loaves flagged', bk.includes('over'));
  ok('under label weight flagged', bk.includes('light'));
  ok('flags shown in recent bakes', /Short/.test(await T('#bkhist')) && /Under label weight/.test(await T('#bkhist')));
  const fl1=(await P('b-flour')).stock; await fill('#bk-wt',''); await fill('#bk-bags','20'); await fill('#bk-out','2000'); await A('bkbake');
  ok('cannot bake more than the flour on record', (await P('b-flour')).stock===fl1);

  // --- stale bread ---
  await h.as('assistant'); await go('#bakery');
  const st0=await E(()=>__s.BAL('stock')), ls0=await E(()=>__s.BAL('loss')), bigc=(await P('b-big')).cost;
  await A('bkstale');
  ok('stale cleared from the shelf', (await P('b-big')).batches.every(b=>b.qty!==5));
  ok('stale recorded as waste at cost', await E(()=>__s.BAL('loss'))===ls0+Math.round(5*bigc) && await E(()=>__s.BAL('stock'))===st0-Math.round(5*bigc));
  ok('books balance after waste', await h.balanced());

  // --- distributors ---
  const b1=await h.bal(), ag0=(await P('b-agege')).stock;
  await set('#bd-cust','d-bisi'); await fill('#bd-q-b-big','10'); await fill('#bd-q-b-agege','20'); await A('bkdisp');
  let ds=await D();
  ok('bread given out to a distributor', ds[0].cid==='d-bisi' && ds[0].state==='out');
  ok('loaves leave the shelf', (await P('b-agege')).stock===ag0-20);
  ok('giving out is not a sale', JSON.stringify(await h.bal())===JSON.stringify(b1));
  await set('#bd-cust','d-bisi'); await fill('#bd-q-b-small','500'); await A('bkdisp');
  ok('cannot give out more than the fresh bread', (await D()).length===ds.length);
  await fill('#bd-q-b-small',''); await set('#bd-cust','d-tunde'); await fill('#bd-q-b-big','10'); await A('bkdisp');
  ok('staff cannot give bread over the limit', !(await D()).some(d=>d.cid==='d-tunde'));
  await h.as('owner'); await go('#bakery');
  await set('#bd-cust','d-tunde'); await fill('#bd-q-b-big','10'); await A('bkdisp');
  ok('owner override waits for the PIN', !(await D()).some(d=>d.cid==='d-tunde'));
  await h.pin(); ok('owner can override with the PIN', (await D()).some(d=>d.cid==='d-tunde'));

  // settle DS-7: Musa took 40 big and 30 Agege
  await go('#bakery');
  const m0=await cust('d-musa'), s0=await E(()=>__s.BAL('sales')), c0=await E(()=>__s.BAL('cash')), l0=await E(()=>__s.BAL('loss')), agc=(await P('b-agege')).cost, bigS=(await P('b-big')).stock;
  await fill('#bs-g-DS-7-b-big','41'); await A('bksettle','DS-7');
  ok('more back than went out refused', (await D()).find(d=>d.id==='DS-7').state==='out');
  await fill('#bs-g-DS-7-b-big','5'); await fill('#bs-s-DS-7-b-agege','3'); await fill('#bs-cash-DS-7','90000'); await A('bksettle','DS-7');
  ok('cash over what is due refused', (await D()).find(d=>d.id==='DS-7').state==='out');
  await fill('#bs-cash-DS-7','50000'); await A('bksettle','DS-7');
  const d7=(await D()).find(d=>d.id==='DS-7');
  ok('settled: due is what was sold at trade price', d7.state==='settled' && d7.due===35*155000+27*105000);
  ok('sale posted for what was sold', await E(()=>__s.BAL('sales'))===s0-d7.due && await E(()=>__s.BAL('cash'))===c0+5000000);
  ok('unpaid balance goes to Who Owes Me', (await cust('d-musa')).owed===m0.owed+d7.due-5000000);
  ok('stale returns recorded as waste', await E(()=>__s.BAL('loss'))===l0+Math.round(3*agc));
  ok('good returns back on the shelf', (await P('b-big')).stock===bigS+5);
  ok('books balance after settlement', await h.balanced());
  ok('return rate tracked', /11%/.test(await T('#bkdisp')));
  await set('#bd-cust','d-musa'); await fill('#bd-q-b-big','10'); await A('bkdisp');
  const nid=(await D())[0].id; await fill(`#bs-g-${nid}-b-big`,'5'); await fill(`#bs-cash-${nid}`,'7750'); await A('bksettle',nid);
  await h.as('assistant'); await go('#bakery');
  await set('#bd-cust','d-musa'); await fill('#bd-q-b-big','5'); await A('bkdisp');
  ok('high returns need the owner', !(await D()).some(d=>d.cid==='d-musa' && d.state==='out'));
  await h.as('owner'); await go('#bakery');

  // --- cost per loaf ---
  ok('cost per loaf from the recipe card', /Sliced bread, big \(700 g\)₦1,1\d\d₦1,550/.test(await T('#bkcost')));
  ok('flour price sensitivity shown', /\+₦50 a loaf/.test(await T('#bkcost')));
  ok('bromate-free and label-weight guidance', /bromate/.test(await T('#bkcost')) && /label weight/.test(await T('#bkcost')));
  await go('#costs'); ok('bread priced on Costs & prices', /Sliced bread/.test(await T('#cprices')));
  await go('#comply'); ok('NAFDAC registrations tracked', /NAFDAC product registration/.test(await T('#v-comply')));
  process.exitCode=await h.done(); })();
