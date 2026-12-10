// Core money and control logic. Each check was first seen failing on the pre-fix demo (25 Nov simulation) or written against a stated rule.
const {open}=require('./lib');
(async()=>{ const h=await open('core'), {ok,A,set,fill,T,go,E,as,pin}=h;
  const closeDay=async amt=>{ await A('openclose'); for(let i=0;i<5;i++){ if(await E(()=>!!document.querySelector('#mbody [data-act="cardbatch"][data-arg="match"]'))) await A('cardbatch','match'); else if(await E(()=>!!document.querySelector('#mbody [data-act="closestep"]'))) await A('closestep'); } await fill('#cl-count',amt); await A('closego'); };
  const quick=async amt=>{ await A('quick'); await fill('#qamt',amt); await fill('#qname','Test item'); await A('quickadd'); };
  await go('#sell');
  // cash sale posts to cash and the books balance
  let b0=await h.bal(); await quick(2500); await A('pay','cash');
  ok('cash sale completes', /Sale complete/.test(await T('#mbody'))); let b1=await h.bal(); ok('cash sale posts Dr cash', b1.cash-b0.cash===250000); await A('newsale');
  // a transfer pays one sale only
  await quick(2500); await A('pay','transfer'); ok('old transfer offered', !!(await h.p.$('[data-act="match"][data-arg="TRF-40917"]'))); await A('match','TRF-40917');
  ok('used transfer recorded', await E(()=>!!__s.usedRefs['TRF-40917'])); await A('newsale');
  await quick(2500); await A('pay','transfer'); ok('used transfer not offered again', !(await h.p.$('[data-act="match"][data-arg="TRF-40917"]'))); await A('mclose'); await A('clearcart');
  // part payment posts and can be undone
  await go('#owed'); const owed0=await E(()=>__s.customers.find(c=>c.id==='bello').owed); b0=await h.bal();
  await A('debtcash','bello'); await fill('#rp-amt','99999'); await A('repaygo'); ok('repay over debt refused', /only owes/.test(await T('#rp-err')));
  await fill('#rp-amt','2000'); await A('repaygo'); b1=await h.bal();
  ok('part payment reduces debt', await E(()=>__s.customers.find(c=>c.id==='bello').owed)===owed0-200000); ok('part payment posts Dr cash Cr recv', b1.cash-b0.cash===200000 && b1.recv-b0.recv===-200000);
  await A('repayundo'); ok('undo restores', await E(()=>__s.customers.find(c=>c.id==='bello').owed)===owed0);
  // cash expense from the till is not a shortage; second Z covers only new sales
  await go('#books'); ok('expense form empty', await E(()=>document.querySelector('#ex-amt').value==='' && !document.querySelector('#ex-rec').checked));
  await set('#ex-cat','transport'); await fill('#ex-amt','2500'); await fill('#ex-what','Okada'); await set('#ex-from','cash'); await A('bkexp');
  const exp=await E(()=>__s.expectedCash()); await go('#sell'); await closeDay(String(exp/100-200));
  const z1=await E(()=>__s.zLog[0]); ok('only the real ₦200 short', z1.exp===exp && z1.counted===exp-20000 && z1.short===20000); ok('Z lists the paid-out', /Okada/.test(z1.html)); await A('mclose');
  await quick(150); await A('pay','cash'); await A('newsale'); await closeDay(String((z1.counted+15000)/100)); const z2=await E(()=>__s.zLog[0]);
  ok('second Z only new sale', z2.sold===15000 && z2.parts.start===z1.counted && z2.short===0); await A('mclose');
  await go('#home'); ok('shortage on Today', /Cash short by ₦200/.test(await T('#homeneeds')));
  // closed month is frozen
  await go('#books'); await A('bkclose'); await pin(); const pl0=await T('#bkpl'); const plHead=pl0.split('After the close')[0];
  await set('#ex-cat','other'); await fill('#ex-amt','1500'); await fill('#ex-what','Late'); await set('#ex-from','cash'); await A('bkexp');
  ok('closed month unchanged', (await T('#bkpl')).split('After the close')[0]===plHead); ok('late entry goes to next month', /go to next month/.test(await T('#bkpl')));
  // goods arrived: no money moves by default; staff cannot pay; owner pays with PIN
  await go('#stock'); b0=await h.bal(); await as('assistant'); await go('#stock'); await A('openrcv');
  ok('staff: no pay-now options', await E(()=>!document.querySelector('#rcv-pay option[value="momo"]') && !document.querySelector('#rcv-pay option[value="cash"]')));
  ok('staff: no cost prices', await E(()=>[...document.querySelectorAll('#mbody input[id^="rc-"]')].every(i=>i.value===''&&i.disabled)));
  await E(()=>{document.querySelector('#mbody input[id^="rq-"]').value='3'}); await A('receive'); b1=await h.bal(); ok('staff delivery moves no money', b1.bank===b0.bank && b1.cash===b0.cash); await A('mclose');
  await as('owner'); await go('#stock'); await A('openrcv'); ok('owner default is pay later', await E(()=>document.querySelector('#rcv-pay').value==='credit'));
  await E(()=>{document.querySelector('#mbody input[id^="rq-"]').value='2'}); await set('#rcv-pay','momo'); await A('receive'); ok('wallet payment waits for PIN', !!(await h.p.$('#pin')) && (await h.bal()).bank===b0.bank); await pin(); ok('paid after PIN', (await h.bal()).bank<b0.bank);
  // staff count needs the owner
  await as('assistant'); await go('#stock'); await A('opencount'); const pid=await E(()=>document.querySelector('#count-item').value), st0=await E(id=>__s.prod(id).stock,pid);
  await fill('#count-qty',String(Math.max(0,st0-2))); await A('count'); await A('countok'); ok('staff count waits for owner', await E(id=>__s.prod(id).stock,pid)===st0);
  await as('owner'); await go('#sell'); const rq=await E(()=>__s.shopReqs[0].id); await A('reqok',rq+'|yes'); ok('owner OK applies count', await E(id=>__s.prod(id).stock,pid)===Math.max(0,st0-2));
  // no second card charge while one is open
  await go('#sell'); await quick(1000); await E(()=>{__s.H.pay('card')}); await E(()=>{__s.act().card={st:'checking'}; __s.H.mclose()}); await E(()=>{__s.H.pay('cash')});
  ok('cash blocked while card unresolved', await E(()=>__s.act().state==='open')); await E(()=>{__s.act().card=null; __s.H.mclose()}); await go('#sell'); await A('clearcart');
  // cost card: price change only with PIN
  await go('#stock'); await A('costcard','noodle'); await fill('#cc-target','60'); await A('cccalc'); const pr0=await E(()=>__s.prod('noodle').price); await A('ccprice'); ok('price change asks PIN', !!(await h.p.$('#pin')) && await E(()=>__s.prod('noodle').price)===pr0); await pin(); ok('price changed after PIN', await E(()=>__s.prod('noodle').price)!==pr0);
  // staff clock
  await go('#staff'); await A('openclock'); const hid=await E(()=>__s.ensureBK().staff[1].id); await set('#ck-who',hid); await fill('#ck-pin','9999'); await A('clockgo','in'); ok('wrong PIN records nothing', await E(id=>!__s.ensureBK().staff.find(s=>s.id===id).shift,hid));
  await set('#ck-who',hid); await fill('#ck-pin','1111'); await A('clockgo','in'); await set('#ck-who',hid); await fill('#ck-pin','1111'); await A('clockgo','in'); ok('second clock-in refused', /already clocked in/.test(await T('#mbody'))); await A('mclose');
  // lock is inert
  await A('lock'); ok('app inert when locked', await E(()=>document.querySelector('.app').hasAttribute('inert'))); await h.unlock(); ok('unlock restores', await E(()=>!document.querySelector('.app').hasAttribute('inert')));
  // offline
  await h.p.context().setOffline(true); await h.p.waitForTimeout(300); ok('offline banner', /No network/.test(await T('#netbar'))); await go('#sell'); await quick(500); await E(()=>{__s.H.pay('transfer')}); ok('transfer refused offline', await E(()=>__s.act().mode!=='transfer')); await h.p.context().setOffline(false); await h.p.waitForTimeout(200); await A('clearcart');
  ok('books balance', await h.balanced());
  process.exitCode = await h.done(); })();
