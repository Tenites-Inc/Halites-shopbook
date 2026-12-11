// Simple start (quick notes first, products suggested from what the owner types) and the review desk's
// rota and 4-hour clock (HAL-70).
// Verified to fail (11 Dec 2026): with qnadd adding the product without the PIN step, 'nothing added before
// the PIN' fails; with workMins counting wall-clock time instead of staffed hours, 'overnight wait counts
// staffed hours only' and 'Sunday counts the on-call hours' fail.
const {open}=require('./lib');
(async()=>{ const h=await open('simple'), {ok,A,set,fill,T,go,E}=h;
  const note=async t=>{ if(!(await h.p.$('#db-note'))) await A('dbfold','qn'); await fill('#db-note',t); await A('dbunderstand'); await A('dbsave'); };
  const sug=()=>E(()=>!!document.querySelector('#qn-suggest'));
  await h.trade('prov');

  // --- Simple start is chosen at setup ---
  await go('#setup');
  ok('setup offers a simple start', /Start this shop simple/.test(await T('#susimple')));
  ok('full setup steps shown by default', await E(()=>!document.querySelector('#susteps').hidden));
  await A('susimple');
  ok('simple start is on', await E(()=>__s.DB.simple.prov===true));
  ok('product-list steps hidden on a simple start', await E(()=>document.querySelector('#susteps').hidden && document.querySelector('#suprog').hidden));
  ok('setup says what happens next', /offers to add it as a product/.test(await T('#susimple')));

  // --- Quick note comes first ---
  await go('#home');
  ok('quick note open on Today', !!(await h.p.$('#homeqn #db-note')));
  ok('simple-start guidance shown', /Simple start/.test(await T('#homeqn')) && /3 notes/.test(await T('#homeqn')));
  await go('#sell');
  ok('quick note sits above the till on Sell', await E(()=>{ const q=document.querySelector('#sellqn'); return q.nextElementSibling===document.querySelector('#v-sell .pos') && !q.hidden; }));
  await go('#home');

  // --- Suggestions from what the owner types ---
  const b0=await h.bal();
  await note('sold 4 puff puff 800'); await note('sold 2 puff puffs 400');
  ok('no suggestion after 2 notes', !(await sug()));
  await note('sold 6 puff puff 1200');
  ok('suggestion after 3 notes', await sug());
  ok('suggestion names the item and average price', /Puff Puff/.test(await T('#qn-suggest')) && /₦200 each/.test(await T('#qn-suggest')));
  ok('singular and plural counted as one item', await E(()=>__s.DB.unmatched.prov['puff puff'].notes===3 && __s.DB.unmatched.prov['puff puff'].qty===12));
  ok('unmatched sales still in the books', await h.balanced() && await E(()=>__s.BAL('sales'))===b0.sales-240000);

  // assistant cannot add
  await h.as('assistant'); await go('#home');
  ok('assistant sees no suggestion', !(await sug()));
  await E(()=>__s.H.qnadd('puff puff')); ok('assistant cannot add a product', !(await E(()=>__s.products.some(p=>p.name==='Puff Puff'))));
  await h.as('owner'); await go('#home');

  // not now
  await A('qnlater','puff puff'); ok('Not now hides it', !(await sug()));
  await note('sold 1 puff puff 200'); ok('stays hidden for a while', !(await sug()));
  await note('sold 1 puff puff 200'); await note('sold 1 puff puff 200');
  ok('comes back after 3 more notes', await sug());

  // add with PIN
  await fill('#qs-price','200'); await A('qnadd','puff puff');
  ok('nothing added before the PIN', !(await E(()=>__s.products.some(p=>p.name==='Puff Puff'))));
  await h.pin();
  const pp=await E(()=>{ const p=__s.products.find(x=>x.name==='Puff Puff'); return p && {id:p.id, price:p.price, untracked:p.untracked, stock:p.stock}; });
  ok('added after the PIN', !!pp && pp.price===20000);
  ok('added as not counted yet', pp && pp.untracked===true && pp.stock===0);
  ok('price change logged', await E(()=>__s.priceLog[0].name==='Puff Puff' && __s.priceLog[0].where==='added from quick notes'));
  ok('suggestion cleared once added', !(await sug()));

  // later notes match it; no stock comes off
  await fill('#db-note','sold 5 puff puff 1000'); await A('dbunderstand');
  ok('quick note now matches the product', /not counted yet/.test(await T('#homeqn')));
  await A('dbsave'); ok('no stock taken off a product not counted', await E(id=>__s.prod(id).stock,pp.id)===0);
  ok('books balance after matched note', await h.balanced());

  // sells on the till without a count
  await go('#sell');
  ok('till tile says not counted yet', /Not counted yet/.test(await E(id=>{ const b=document.querySelector(`#pgrid [data-arg="${id}"]`); return b?b.textContent:''; },pp.id)));
  const n0=await E(()=>__s.takings.count);
  await A('add',pp.id); await A('pay','cash');
  ok('till sale completes', await E(()=>__s.takings.count)===n0+1);
  ok('till sale takes no stock off', await E(id=>__s.prod(id).stock,pp.id)===0);
  ok('books balance after till sale', await h.balanced());
  await A('newsale'); await go('#home');

  // never
  await note('sold 2 zobo 600'); await note('sold 2 zobo 600'); await note('sold 1 zobo 300');
  ok('next item suggested', /Zobo/.test(await T('#qn-suggest')));
  await A('qnnever','zobo'); ok('Never hides it for good', !(await sug()) && await E(()=>__s.DB.never.prov.includes('zobo')));

  // a count needs a cost; with both, stock is valued in the books
  await note('sold 2 chin chin 500'); await note('sold 2 chin chin 500'); await note('sold 2 chin chin 500');
  await fill('#qs-price','250'); await fill('#qs-count','10'); await A('qnadd','chin chin');
  ok('a count without a cost is refused', !(await h.p.$('#pin')));
  const st0=await E(()=>__s.BAL('stock'));
  await fill('#qs-cost','150'); await A('qnadd','chin chin'); await h.pin();
  const cc=await E(()=>{ const p=__s.products.find(x=>x.name==='Chin Chin'); return p && {untracked:p.untracked, stock:p.stock, cost:p.cost}; });
  ok('counted item is tracked', cc && cc.untracked===false && cc.stock===10 && cc.cost===15000);
  ok('opening stock valued in the books', await E(()=>__s.BAL('stock'))===st0+150000 && await h.balanced());

  // back to the full setup
  await go('#setup'); await A('susimple');
  ok('full setup restores the steps', await E(()=>__s.DB.simple.prov===false && !document.querySelector('#susteps').hidden));
  await go('#sell'); ok('quick note back below the till', await E(()=>document.querySelector('#v-sell .pos').nextElementSibling===document.querySelector('#sellqn')));

  // --- Review desk: rota and the 4-hour clock ---
  await go('#mkt'); await set('#mk-kind','back'); await A('mknew');
  const cid=await E(()=>__s.MK.camps[0].id);
  ok('promotion stamped when sent', await E(()=>typeof __s.MK.camps[0].at==='number'));
  await h.role('halites');
  // Monday 7 Dec 2026 (local time) as fixed points
  const at=(d,hh,mm)=>new Date(2026,11,d,hh,mm||0).getTime();
  const setClock=async(atMs,nowMs)=>{ await E(([id,a,n])=>{ const c=__s.MK.camps.find(x=>x.id===id); c.at=a; __s.MK.off=n-Date.now(); },[cid,atMs,nowMs]); await go('#home'); await go('#hreview'); };
  const pill=()=>E(id=>{ const e=document.querySelector(`[data-wait="${id}"]`); return e?{cls:e.className, t:e.textContent}:null; },cid);
  await setClock(at(7,9),at(7,10,30)); let p1=await pill();
  ok('under 3 hours is green', p1 && /good/.test(p1.cls) && /\b1 h 30 min of 4 h/.test(p1.t));
  await setClock(at(7,9),at(7,12,10)); p1=await pill();
  ok('3 hours turns amber', /warn/.test(p1.cls) && /due in 50 min/.test(p1.t));
  await setClock(at(7,9),at(7,13,5)); p1=await pill();
  ok('4 hours turns red and says who to tell', /bad/.test(p1.cls) && /Overdue by 5 min: tell the support lead/.test(p1.t));
  ok('overdue counted on the stats', /Past 4 hours now\s*1/.test(await T('#hrstats')));
  ok('both reviewers on duty at 1pm Monday', /Ife/.test(await T('#hrduty')) && /Tobi/.test(await T('#hrduty')));
  await setClock(at(7,19),at(8,9)); p1=await pill();
  ok('overnight wait counts staffed hours only', /\b2 h 00 min/.test(p1.t));
  await setClock(at(7,19),at(7,21)); ok('desk closed at night', /Desk closed/.test(await T('#hrduty')) && /Opens Tuesday at 8am/.test(await T('#hrduty')));
  await setClock(at(12,19,30),at(13,10,30)); p1=await pill();
  ok('Sunday counts the on-call hours', /\b1 h 00 min/.test(p1.t) && /On call/.test(await T('#hrduty')));
  await setClock(at(7,9),at(7,10));
  await A('hrclock','+1'); p1=await pill();
  ok('demo clock moves on one working hour', /\b2 h 00 min/.test(p1.t) && /demo clock/.test(await T('#hrduty')));
  await setClock(at(7,9),at(7,13,5)); await A('hrok',cid);
  ok('decision time recorded', await E(id=>__s.MK.camps.find(x=>x.id===id).dec,cid)===245);
  ok('late decision counts against the target', /Decided within 4 hours\s*0%/.test(await T('#hrstats')));
  ok('approved by the reviewer on duty', /Halites$/.test(await E(id=>__s.MK.camps.find(x=>x.id===id).by,cid)));
  await A('hrclock','now'); ok('back to real time', await E(()=>__s.MK.off)===0);
  process.exitCode=await h.done(); })();
