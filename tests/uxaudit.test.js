// Persona board UI audit fixes (11 Dec 2026).
// Verified to fail (11 Dec 2026): with .ezpay back on '1fr 1fr', 'payment buttons stay inside the card' fails;
// with the customer bar showing every page, 'customer phone bar has at most five tabs' fails.
const {open}=require('./lib');
(async()=>{ const h=await open('uxaudit',{width:390,height:844}), {ok,A,go,E,T}=h;
  await h.as('assistant'); await go('#sell'); await E(()=>document.querySelector('#pgrid [data-act="add"]').click()); await h.p.waitForTimeout(200);
  ok('payment buttons stay inside the card', await E(()=>{ const c=document.querySelector('#cart').getBoundingClientRect(); return [...document.querySelectorAll('#cart [data-act="pay"]')].every(b=>b.getBoundingClientRect().right<=c.right+1); }));
  ok('demo button never covers the cart bar', await E(()=>{ const a=document.querySelector('#cartbar').getBoundingClientRect(), b=document.querySelector('#fab').getBoundingClientRect(); return a.height>0 && (b.bottom<=a.top || b.top>=a.bottom || b.right<=a.left || b.left>=a.right); }));
  ok('demo button still has a name', await E(()=>document.querySelector('#fab').getAttribute('aria-label')==='Demo controls'));
  await h.as('owner'); await h.trade('tailor'); await go('#home');
  ok('the trade’s own pages are one tap from Today', await E(()=>!!document.querySelector('#homeacts a[href="#tailor"]') && !!document.querySelector('#homeacts a[href="#tstyles"]')));
  await h.role('customer'); await go('#cshop');
  ok('customer phone bar has at most five tabs', await E(()=>document.querySelectorAll('#bnav > a, #bnav > button').length)<=5);
  ok('the trade’s pages come first for the customer', await E(()=>[...document.querySelectorAll('#bnav > a')].slice(1,3).map(a=>a.getAttribute('href')).join())==='#cstyles,#csize');
  await A('navmore'); ok('More opens the rest', await E(()=>document.querySelectorAll('.bsheet a').length)>=3);
  await E(()=>document.querySelector('.bsheet a[href="#cid"]').click()); await h.p.waitForTimeout(250);
  ok('choosing from More goes there and closes it', await E(()=>!document.querySelector('#v-cid').hidden && !document.querySelector('.bsheet')));
  ok('More shows it holds the current page', await E(()=>document.querySelector('#bnav .bmore').getAttribute('aria-current')==='page'));
  await h.role('partner'); await go('#console'); ok('no page is wider than the phone', await E(()=>document.documentElement.scrollWidth<=innerWidth));
  ok('long page intros fold to two lines on a phone', await E(()=>{ const p=document.querySelector('#v-console .phead p')||document.querySelector('.page:not([hidden]) .phead p'); return !p || getComputedStyle(p).webkitLineClamp==='2'; }));
  await h.p.setViewportSize({width:1280,height:800}); await h.role('shop'); await go('#home');
  ok('shop name readable in the desktop bar', await E(()=>document.querySelector('#whoami').getBoundingClientRect().width>=140));
  process.exitCode=await h.done(); })();
