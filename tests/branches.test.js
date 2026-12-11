// Branches and stock transfers (HAL-77, ratified 11 Dec 2026).
// Verified to fail (11 Dec 2026): with bnrecv letting the sender count their own transfer in, 'the sender cannot
// count it in' fails; with the shortfall not posted, 'shortfall recorded as a loss' fails.
const {open}=require('./lib');
(async()=>{ const h=await open('branches'), {ok,A,set,fill,T,go,E}=h, S=id=>E(id=>__s.prod(id).stock,id), B=k=>E(k=>__s.BAL(k),k);
  await go('#branches');
  ok('Branches under Settings', await E(()=>!!document.querySelector('#side a[href="#branches"]')));
  ok('two branches, working in the main shop', /Working in\s*Surulere \(main shop\)/.test(await T('#bnstats')) && /Yaba branch/.test(await T('#bnlist')));
  const n0=await S('noodle'), m0=await S('milk'), bal0=JSON.stringify(await E(()=>__s.ensureBK().bal));
  await set('#bn-to','b2'); await set('#bn-p1','noodle'); await fill('#bn-q1',String(n0+1)); await A('bnsend');
  ok('cannot send more than the branch holds', await S('noodle')===n0);
  await fill('#bn-q1','10'); await set('#bn-p2','milk'); await fill('#bn-q2','5'); await A('bnsend');
  ok('goods leave the sending branch at once', await S('noodle')===n0-10 && await S('milk')===m0-5);
  ok('a transfer is not in the books', JSON.stringify(await E(()=>__s.ensureBK().bal))===bal0);
  ok('shows in transit', /In transit\s*1/.test(await T('#bnstats')));
  const yN=await E(()=>__s.BR.prov.store.b2.noodle.stock);
  await A('bnswitch','b2');
  ok('working in Yaba shows Yaba\'s stock', await S('noodle')===yN && /Working in\s*Yaba branch/.test(await T('#bnstats')));
  await A('bnrecv','TR-1'); ok('the sender cannot count it in', await E(()=>__s.BR.prov.transfers[0].state)==='sent');
  await h.as('assistant'); await go('#home'); await go('#branches');
  await E(()=>__s.H.bnswitch('main')); ok('staff cannot switch branch', await E(()=>__s.BR.prov.cur)==='b2');
  const l0=await B('loss'), nc=await E(()=>__s.prod('noodle').cost);
  await fill('#bn-rc-TR-1-noodle','9'); await A('bnrecv','TR-1');
  ok('counted in at the receiving branch', await S('noodle')===yN+9 && await E(()=>__s.BR.prov.transfers[0].rby)!==await E(()=>__s.BR.prov.transfers[0].by));
  ok('shortfall recorded as a loss', await B('loss')===l0+Math.round(nc) && await h.balanced());
  ok('shortfall shown on the transfer', /short/.test(await T('#bnin')));
  await go('#sell'); await A('add','noodle'); await A('pay','cash'); await A('newsale');
  ok('the till sells from the branch you are in', await S('noodle')===yN+8);
  await h.as('owner'); await go('#home'); await go('#branches'); await A('bnswitch','main');
  ok('back in the main shop, its stock is as it was left', await S('noodle')===n0-10 && await E(()=>__s.BR.prov.store.b2.noodle.stock)===yN+8);
  await fill('#bn-name','Ikeja branch'); await A('bnadd'); ok('owner adds a branch', /Ikeja branch/.test(await T('#bnlist')));
  await fill('#bn-name','ikeja branch'); await A('bnadd'); ok('no duplicate branch names', await E(()=>__s.BR.prov.list.length)===3);
  process.exitCode=await h.done(); })();
