// Restaurant menu and table QR codes (HAL-71).
// Verified to fail (11 Dec 2026): with tmsend putting the order straight into the kitchen (no staff accept),
// 'order waits for staff' fails; with tmAvail ignoring "Off today", 'off today hidden from diners' fails.
// The table-5 QR was decoded once with OpenCV to https://halites.africa/m/21177?t=5 (11 Dec 2026).
const {open}=require('./lib');
(async()=>{ const h=await open('menu'), {ok,A,fill,T,go,E}=h;
  const guestRow=id=>E(id=>{ const b=document.querySelector(`#tmguest [data-arg="${id}|1"]`); return b ? b.closest('.tmrow').textContent : [...document.querySelectorAll('#tmguest .tmrow')].map(r=>r.textContent).find(t=>t.includes(id))||''; },id);
  const order=()=>E(()=>__s.TM.orders[0]&&Object.assign({},__s.TM.orders[0]));

  // --- owner: menu page and table cards ---
  await h.trade('food'); await go('#menu');
  ok('menu page in the restaurant nav', await E(()=>!!document.querySelector('#side a[href="#menu"]')));
  ok('one QR card per table', await E(()=>document.querySelectorAll('#tmcards svg').length)===8);
  ok('no repeated ids from the QR codes', await E(()=>document.querySelectorAll('#tmcards [id]').length)===0);
  ok('each code carries its table link', await E(()=>document.querySelectorAll('#tmcards svg')[4].getAttribute('aria-label'))==='QR code for halites.africa/m/21177?t=5');
  ok('view-only link offered for WhatsApp', /halites\.africa\/m\/21177\b/.test(await T('#tmqr')) && /WhatsApp/.test(await T('#tmqr')));
  ok('menu prices are the till prices', /Jollof rice and chicken ₦4,000/.test(await T('#tmitems')));
  ok('ingredients and supplies kept off the menu', !/Rice₦|Chicken₦|Vegetable oil/.test(await T('#tmitems')));
  await h.as('assistant'); ok('staff can open the menu page', await E(()=>!!document.querySelector('#side a[href="#menu"]')));
  await h.as('owner');
  await fill('#tm-n','3'); await A('tmtables'); ok('table count changes the cards', await E(()=>document.querySelectorAll('#tmcards svg').length)===3);
  await fill('#tm-n','0'); await A('tmtables'); ok('zero tables refused', await E(()=>__s.TM.tables)===3);
  await fill('#tm-n','8'); await A('tmtables');

  // --- diner: the page the QR opens ---
  await go('#home'); await h.trade('prov'); await h.role('guest');
  ok('diner lands on the menu, in the restaurant', await E(()=>location.hash)==='#tmenu' && /Mama Ngozi/.test(await T('#tmguest')));
  await h.set('#tm-table','5'); ok('table comes from the QR', await E(()=>__s.TM.table)===5);
  ok('says no app or sign-in needed', /no app or sign-in/.test(await T('#tmguest')));
  ok('diner page asks for no phone number', !(await E(()=>!!document.querySelector('#tmguest input[type="tel"], #tmguest [id*="phone"]'))));
  ok('diner sees the till price', /₦4,000/.test(await guestRow('r-jollof')));
  await E(()=>{ __s.prod('r-jollof').price=450000; }); await go('#home'); await go('#tmenu');
  ok('price change at the till shows at once', /₦4,500/.test(await guestRow('r-jollof')));
  await E(()=>{ __s.prod('r-jollof').price=400000; });

  // sold out comes from the kitchen
  const beef=await E(()=>__s.prod('k-beef').stock);
  await E(()=>{ __s.prod('k-beef').stock=0; }); await go('#home'); await go('#tmenu');
  ok('dish finished when an ingredient runs out', /Egusi[\s\S]*Finished for today/.test(await E(()=>[...document.querySelectorAll('#tmguest .tmrow')].find(r=>/Egusi/.test(r.textContent)).textContent)));
  ok('finished dish cannot be added', !(await h.p.$('#tmguest [data-arg="r-egusi|1"]')));
  await E(b=>{ __s.prod('k-beef').stock=b; },beef);

  // cannot order more plates than are left
  const bn=await E(()=>__s.prod('k-beans').stock);
  await E(()=>{ __s.prod('k-beans').stock=0.2; }); await go('#home'); await go('#tmenu');
  await A('tmc','r-beans|1'); await A('tmc','r-beans|1');
  ok('cannot order more plates than are left', await E(()=>__s.TM.cart['r-beans'])===1);
  await A('tmc','r-beans|-1'); await E(b=>{ __s.prod('k-beans').stock=b; },bn);

  // send an order
  const b0=await h.bal(), ch0=await E(()=>__s.prod('k-chicken').stock);
  await A('tmc','r-jollof|1'); await A('tmc','r-jollof|1'); await A('tmc','k-soda|1');
  ok('order total shown', /₦8,600/.test(await T('#tmcart')));
  await fill('#tm-name','Dayo'); await A('tmsend');
  let o=await order();
  ok('order sent from table 5', o && o.table===5 && o.total===860000 && o.name==='Dayo');
  ok('order waits for staff', o.state==='new');
  ok('nothing paid or posted from the table page', JSON.stringify(await h.bal())===JSON.stringify(b0));
  ok('no stock taken off when ordering', await E(()=>__s.prod('k-chicken').stock)===ch0);
  ok('diner sees it is waiting', /Waiting for a waiter to confirm/.test(await T('#tmguest')));
  await A('tmc','k-water|1'); await A('tmsend');
  ok('second order held while the first waits', await E(()=>__s.TM.orders.length)===1);
  await A('tmc','k-water|-1');
  await E(id=>__s.H.tmok(id),o.id); ok('diner cannot accept their own order', (await order()).state==='new');
  await A('tmwait'); ok('waiter called', await E(()=>__s.TM.calls.filter(c=>!c.done).length)===1);
  ok('cannot call twice', !(await A('tmwait')) || await E(()=>__s.TM.calls.length)===1);

  // --- staff: accept, serve, bill at the till ---
  await h.role('shop'); await h.as('assistant'); await go('#menu');
  ok('staff see the order and the call', /Table 5/.test(await T('#tmorders')) && /asked for a waiter/.test(await T('#tmorders')));
  await A('tmcall',await E(()=>__s.TM.calls[0].id)); ok('call cleared', await E(()=>__s.TM.calls[0].done)===true);
  await A('tmok',o.id); ok('staff accept sends it to the kitchen', (await order()).state==='kitchen');
  await A('tmserved',o.id); ok('marked served', (await order()).state==='served');
  await E(()=>__s.H.add('k-water')); await E(id=>__s.H.tmbill(id),o.id);
  ok('bill refused while another sale is on the till', (await order()).state==='served');
  await E(()=>__s.H.clearcart()); await go('#menu');
  await A('tmbill',o.id);
  ok('bill opens Sell with the order', await E(()=>location.hash)==='#sell' && await E(()=>JSON.stringify(__s.act().lines))==='{"r-jollof":2,"k-soda":1}');
  const tk=await E(()=>__s.takings.count);
  await A('pay','cash');
  ok('bill paid through the till', await E(()=>__s.takings.count)===tk+1);
  ok('plates come off the kitchen when paid', await E(()=>__s.prod('k-chicken').stock)===ch0-2);
  ok('books balance', await h.balanced());
  ok('order marked billed', (await order()).state==='billed');
  await A('newsale');

  // decline
  await h.role('guest'); await A('tmc','k-water|1'); await A('tmsend'); o=await order();
  await h.role('shop'); await h.as('owner'); await go('#menu'); await A('tmno',o.id);
  await h.role('guest'); ok('diner told when an order is declined', /Not taken: please ask the waiter/.test(await T('#tmguest')));

  // off today, and ordering switched off
  await h.role('shop'); await h.as('owner'); await go('#menu'); await A('tmoff','r-fried');
  await h.role('guest');
  ok('off today hidden from diners', /Not available today/.test(await E(()=>[...document.querySelectorAll('#tmguest .tmrow')].find(r=>/Fried rice/.test(r.textContent)).textContent)) && !(await h.p.$('#tmguest [data-arg="r-fried|1"]')));
  await h.role('shop'); await h.as('owner'); await go('#menu'); await A('tmoff','r-fried'); await A('tmorders');
  await h.role('guest');
  ok('ordering off: view-only menu', !(await h.p.$('#tmguest [data-act="tmc"]')) && /ask a waiter/.test(await T('#tmguest')));
  await E(()=>{ __s.TM.cart={'k-water':1}; }); await E(()=>__s.H.tmsend()); ok('ordering off: nothing sent', await E(()=>__s.TM.orders.length)===2);
  await h.role('shop'); await h.as('assistant'); await go('#menu'); await E(()=>__s.H.tmorders());
  ok('only the owner switches ordering', await E(()=>__s.TM.on)===false);
  process.exitCode=await h.done(); })();
