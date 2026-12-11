// Board review of 11 Dec 2026: menu groups, Today layout, Sell on a POS, readable text, clear labels,
// sales split for lenders, and one list of orders and bookings.
// Verified to fail: with noteSplit removed from post(), 'quick-note cash shows in the statement split' fails (11 Dec 2026).
const {open}=require('./lib');
(async()=>{ const h=await open('ux',{width:400,height:760}), {ok,A,set,fill,T,go,E}=h;
  await h.trade('prov');
  // menu
  const side=await E(()=>document.querySelector('#side').innerText.toLowerCase());
  ok('owner menu in four groups', ['run the shop','customers','money','settings'].every(g=>side.includes(g)) && !side.includes('back office'));
  await h.as('acct'); ok('accountant keeps Back office', (await E(()=>document.querySelector('#side').innerText.toLowerCase())).includes('back office'));
  await h.as('owner');
  // Today
  await go('#home'); ok('three questions come first', await E(()=>document.querySelector('#home3').getBoundingClientRect().top < document.querySelector('#homemorning').getBoundingClientRect().top));
  ok('one list: attention items merged into the morning card', await E(()=>document.querySelector('#homeneeds').hidden) && /Needs your attention/.test(await T('#homemorning')));
  ok('no duplicate chase line', !/customers owing over a week/.test(await T('#homemorning')));
  ok('quick note and home money folded', !(await h.p.$('#db-note')) && !(await h.p.$('#db-draw')));
  // Sell on a POS
  await h.as('assistant'); await go('#sell');
  ok('goods before quick note on Sell', await E(()=>document.querySelector('#pgrid').getBoundingClientRect().top < document.querySelector('#sellqn').getBoundingClientRect().top));
  const au=await E(()=>{ const els=[...document.querySelectorAll('#v-sell button, #v-sell a, #v-sell input, #v-sell select')].filter(e=>e.offsetParent); const fonts=[...document.querySelectorAll('#v-sell *')].filter(e=>e.offsetParent && [...e.childNodes].some(n=>n.nodeType===3 && n.textContent.trim())).map(e=>parseFloat(getComputedStyle(e).fontSize)); return {small:els.filter(e=>e.getBoundingClientRect().height<44).length, minFont:Math.min(...fonts)}; });
  ok('every Sell control at least 44px tall', au.small===0); ok('no Sell text under 13px', au.minFont>=13);
  await A('add','noodle'); await A('pay','momo'); ok('wallet choice has no jargon', !/launch rail/i.test(await E(()=>document.querySelector('#mbody') ? document.querySelector('#mbody').innerText : '')));
  await A('mclose'); await E(()=>{ const e=document.querySelector('[data-act="clearcart"]'); e&&e.click(); });
  // customer labels
  await h.role('customer'); await go('#cshop'); const tabs=await E(()=>[...document.querySelectorAll('#bnav a span:first-of-type')].map(s=>s.innerText.trim()));
  ok('customer tab labels are all different', new Set(tabs).size===tabs.length && !tabs.includes('My'));
  // tour banner remembered
  ok('tour banner remembered after first showing', await E(()=>{ try{ return !!localStorage.getItem('sb-tour'); }catch(e){ return true; } }));
  // sales split
  await h.role('shop'); await h.as('owner'); await go('#home'); await A('dbfold','qn'); const n0=await E(()=>__s.ensureBK().split.note);
  await fill('#db-note','sold 4 meat pies 8000'); await A('dbunderstand'); await A('dbsave');
  ok('quick-note cash shows in the statement split', await E(()=>__s.ensureBK().split.note)===n0+800000);
  await go('#stmt'); const st=await T('#stmtdoc'); ok('statement separates confirmed and cash sales', /Confirmed by the bank, wallet or card/.test(st) && /typed as quick notes/.test(st));
  await h.role('lender'); await go('#lapps'); ok('lender sees the quick-note share', /Cash sales typed as quick notes/.test(await T('#v-lapps')));
  // orders and bookings
  await h.role('shop'); await go('#owed'); await fill('#do-who','Funmi'); await fill('#do-what','Wedding cake'); await fill('#do-tot','120000'); await fill('#do-dep','50000'); await A('donew');
  await go('#obook'); ok('orders and bookings lists the deposit order', /Funmi/.test(await T('#oblist')) && /Order with deposit/.test(await T('#oblist')));
  await h.trade('salon'); await go('#obook'); ok('salon bookings appear in the same list', /Booking/.test(await T('#oblist')));
  ok('books balance', await h.balanced());
  process.exitCode=await h.done(); })();
