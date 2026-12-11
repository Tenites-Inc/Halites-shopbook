// Daily habits: morning card, quick note, statement, money for home, orders with a deposit.
// Verified to fail: with dbsave posting straight from the text box (no "I understood" step), and with
// quick note accepting transfer sales, 'transfer sale refused' and 'nothing saved before confirming' fail (11 Dec 2026).
const {open}=require('./lib');
(async()=>{ const h=await open('daily'), {ok,A,set,fill,T,go,E}=h;
  const P=s=>E(x=>__s.qnParse(x),s);
  await h.trade('prov'); await go('#home');
  ok('owner sees the morning card', /Good (morning|afternoon|evening), Ngozi/.test(await T('#homemorning')));
  ok('morning card lists who to chase', /Mr Bello/.test(await T('#homemorning')));
  ok('morning card lists who to pay', /To pay/.test(await T('#homemorning')));
  // parser
  let n=await P('sold 6 meat pies 21000'); ok('free-text sale understood', n.kind==='sale' && n.qty===6 && n.amt===2100000 && !n.pid);
  n=await P('sold 2 indomie 2.5k'); ok('k amounts understood', n.kind==='sale' && n.amt===250000);
  n=await P('sold 3 bread transfer 3000'); ok('transfer sale refused', !!n.err && /Sell/.test(n.err));
  n=await P('paid diesel 15,000'); ok('expense with category', n.kind==='exp' && n.cat==='power' && n.amt===1500000);
  n=await P('Sarah owes me 5500 by friday'); ok('debt with due day', n.kind==='debt' && n.who==='Sarah' && n.due==='by Friday');
  n=await P('I owe Prime Foods 48000 by monday'); ok('to-pay reminder', n.kind==='topay' && n.amt===4800000);
  n=await P('took 5000 for home'); ok('money for home', n.kind==='draw' && n.amt===500000);
  n=await P('Sarah booked a birthday cake 85000 deposit 30000 saturday'); ok('deposit order', n.kind==='dorder' && n.total===8500000 && n.dep===3000000 && n.due==='by Saturday');
  n=await P('hello there'); ok('unknown text explained', !!n.err);
  // quick note: confirm before saving
  const c0=await E(()=>__s.BAL('cash')), s0=await E(()=>__s.BAL('sales'));
  ok('quick note starts folded', !(await h.p.$('#db-note'))); await A('dbfold','qn');
  await fill('#db-note','sold 6 meat pies 21000'); await A('dbunderstand');
  ok('shows what it understood', /Cash sale: 6 × meat pies/.test(await T('#homeqn')));
  ok('nothing saved before confirming', await E(()=>__s.BAL('cash'))===c0);
  await A('dbsave'); ok('cash sale posted', await E(()=>__s.BAL('cash'))===c0+2100000 && await E(()=>__s.BAL('sales'))===s0-2100000);
  // matched product sale reduces stock
  const nm=await E(()=>__s.products.find(p=>p.id==='noodle').stock);
  await fill('#db-note','sold 2 noodles 1000'); await A('dbunderstand'); await A('dbsave'); ok('known product: stock comes off', await E(()=>__s.products.find(p=>p.id==='noodle').stock)===nm-2);
  // debt
  await fill('#db-note','Sarah owes me 5500 by friday'); await A('dbunderstand'); await A('dbsave'); ok('new debtor added to Who Owes Me', await E(()=>{ const c=__s.customers.find(x=>x.name==='Sarah'); return c && c.owed===550000 && c.due==='by Friday'; }));
  await fill('#db-note','Sarah paid 2000'); await A('dbunderstand'); await A('dbsave'); ok('part payment reduces what is owed', await E(()=>__s.customers.find(x=>x.name==='Sarah').owed)===350000);
  // to pay, then paid
  await fill('#db-note','I owe Lagoon Water 12000 by monday'); await A('dbunderstand'); await A('dbsave'); ok('to-pay shows on the morning card', /Lagoon Water/.test(await T('#homemorning')));
  const tp=await E(()=>__s.DB.topay[0].id); const c1=await E(()=>__s.BAL('cash')); await A('dbpaid',tp); ok('marking paid takes the cash', await E(()=>__s.BAL('cash'))===c1-1200000);
  // assistant cannot take money for home
  await h.as('assistant'); await go('#home'); ok('assistant has no morning card', await E(()=>document.querySelector('#homemorning').hidden)); await go('#sell'); ok('assistant has quick note on Sell', /Quick note/.test(await T('#sellqn'))); if(!(await h.p.$('#db-note'))) await A('dbfold','qn');
  await fill('#db-note','took 5000 for home'); await A('dbunderstand'); await A('dbsave'); ok('assistant cannot record money for home', await E(()=>__s.BAL('draw'))===0);
  await fill('#db-note','paid generator repair 30000'); await A('dbunderstand'); await A('dbsave'); ok('staff expense over ₦20,000 waits for the owner', await E(()=>__s.BAL('repairs'))===0);
  // money for home needs the PIN
  await h.as('owner'); await go('#home'); await A('dbfold','home'); await fill('#db-draw','5000'); await A('dbdraw'); ok('no drawing before the PIN', await E(()=>__s.BAL('draw'))===0);
  await h.pin(); ok('drawing recorded after the PIN', await E(()=>__s.BAL('draw'))===500000);
  // target and streak
  const st=await E(()=>__s.DB.streak.prov); await fill('#db-target','1'); await A('dbtarget'); ok('target set', await E(()=>__s.DB.target.prov)===100);
  await go('#sell'); await A('openclose'); for(let i=0;i<5;i++){ if(await E(()=>!!document.querySelector('#mbody [data-act="cardbatch"][data-arg="match"]'))) await A('cardbatch','match'); else if(await E(()=>!!document.querySelector('#mbody [data-act="closestep"]'))) await A('closestep'); }
  const exp=await E(()=>__s.expectedCash()); await fill('#cl-count',String(exp/100)); await A('closego'); ok('meeting the target grows the streak', await E(()=>__s.DB.streak.prov)===st+1);
  await A('mclose');
  // deposit order
  await go('#owed'); await fill('#do-who','Funmi'); await fill('#do-what','Wedding cake'); await fill('#do-tot','120000'); await fill('#do-dep','50000'); await A('donew');
  const o=await E(()=>__s.DB.dorders[0]); ok('deposit held as owed to the customer', o.dep===5000000 && /Funmi/.test(await T('#dorders')));
  const sb=await E(()=>__s.BAL('sales')); await A('docollect',o.id); ok('sale counted on collection', await E(()=>__s.BAL('sales'))===sb-12000000 && await E(()=>__s.DB.dorders[0].state)==='done');
  // statement
  ok('Statement sits under Money, next to Accounts', await E(()=>{ const s=document.querySelector('#side').innerText.toLowerCase(); const b=s.indexOf('money'); return b>=0 && s.indexOf('accounts')>b && s.indexOf('statement')>s.indexOf('accounts') && (s.match(/statement/g)||[]).length===1; }));
  await go('#stmt'); const st2=await T('#stmtdoc'); ok('statement shows profit and money owed', /Profit for the period/.test(st2) && /Owed to the business by customers/.test(st2) && /Taken for home/.test(st2));
  ok('statement has a reference', /Reference SB-/.test(st2));
  await h.as('acct'); await go('#stmt'); ok('accountant can open the statement', /Business statement/.test(await T('#stmtdoc')));
  ok('books balance', await h.balanced());
  process.exitCode=await h.done(); })();
