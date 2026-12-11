// Bank-statement matching and the equipment register (HAL-77, ratified 11 Dec 2026).
// Verified to fail (11 Dec 2026): with brMatch letting one book entry match two statement lines, 'a book entry
// matches only one statement line' fails; with asdepn able to post twice in a month, 'wear posted once a month' fails.
const {open}=require('./lib');
(async()=>{ const h=await open('bankrec'), {ok,A,set,fill,T,go,E}=h, B=k=>E(k=>__s.BAL(k),k);
  await h.trade('build'); await go('#bankrec');
  ok('Bank matching under Money', await E(()=>!!document.querySelector('#side a[href="#bankrec"]')));
  ok('statement lines matched by amount and direction', /Matched\s*\d+/.test(await T('#brstats')) && /Not yet matched/.test(await T('#brstats')));
  ok('the bank\'s stamp duty shows as not in the books', /STAMP DUTY ON TRANSFER/.test(await T('#brlines')));
  ok('a book entry matches only one statement line', /SAME AMOUNT AS AN EARLIER ONE/.test(await T('#brlines')));
  ok('today\'s transfer shows as not on the statement yet', !/None\./.test((await T('#brbooks')).split('Usually')[1]));
  const f0=await B('fees'), b0=await B('bank'), ids=await E(()=>[...document.querySelectorAll('[data-act="brcharge"]')].map(b=>b.dataset.arg)), amts=await E(ids=>{ const r=__s.BREC?null:null; return ids; },ids);
  for(const id of ids) await A('brcharge',id);
  ok('charges recorded as bank fees', await B('fees')>f0 && await B('bank')<b0 && await h.balanced());
  const dup=await E(()=>[...document.querySelectorAll('#brlines .check')].find(r=>/SAME AMOUNT/.test(r.textContent)).querySelector('[data-act="brquery"]').dataset.arg); await A('brquery',dup);
  const unk=await E(()=>[...document.querySelectorAll('#brlines .check')].find(r=>/ADEBAYO/.test(r.textContent)).querySelector('[data-act="brcust"]').dataset.arg), owed0=await E(()=>__s.customers.filter(c=>c.owed>=1850000).sort((a,b)=>b.owed-a.owed)[0]);
  await set('#brc-'+unk, owed0.id); await A('brcust',unk);
  const owed1=await E(id=>__s.customers.find(c=>c.id===id).owed,owed0.id);
  ok('unknown transfer recorded as a customer paying', owed1<owed0.owed && await h.balanced());
  ok('statement fully matched', /Status\s*Matched/.test(await T('#brstats')));

  // equipment
  await go('#assets');
  ok('register starts from the shop\'s equipment', /Equipment at cost/.test(await T('#asstats')) && /EQ-1/.test(await T('#aslist')));
  const d0=await B('depn'), a0=await B('accdep');
  await A('asdepn'); const d1=await B('depn');
  ok('month\'s wear posted to the books', d1>d0 && await B('accdep')===a0-(d1-d0) && await h.balanced());
  await E(()=>__s.H.asdepn()); ok('wear posted once a month', await B('depn')===d1);
  const e0=await B('equip'), bk0=await B('bank');
  await fill('#asn-name','Chest freezer 300 L'); await fill('#asn-cost','450000'); await set('#asn-pay','bank'); await A('asnew');
  ok('buying equipment waits for the PIN', await B('equip')===e0);
  await h.pin(); ok('equipment bought is added at cost', await B('equip')===e0+45000000 && await B('bank')===bk0-45000000);
  ok('its life comes from what it is', /Chest freezer 300 L[\s\S]*Machine and cold storage[\s\S]*5 yrs/.test(await T('#aslist')));
  const id=await E(()=>document.querySelector('[data-act="asdispose"]').dataset.arg), it=await E(id=>{ return null; },id);
  await A('asdispose',id); ok('selling needs a price, or 0 to scrap', await E(()=>document.querySelector('#modal').hidden) && await E(id=>__s.ASSETS.build.list.find(a=>a.id===id).state,id)==='in use');
  await fill('#asp-'+id,'100000'); const dp0=await B('disp'); await A('asdispose',id); await h.pin();
  ok('sale takes the item out with its loss or gain', await B('disp')!==dp0 && await h.balanced() && /sold for/.test(await T('#aslist')));
  await h.as('assistant'); await go('#home'); await go('#assets'); ok('staff cannot open equipment', await E(()=>location.hash)!=='#assets');
  process.exitCode=await h.done(); })();
