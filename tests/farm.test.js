// Livestock farm pack (HAL-74): daily round checked by a second person, feed and death and laying flags,
// medicine withdrawal holding animals and eggs back from sale, flocks valued at cost.
// Verified to fail (11 Dec 2026): with farmHeld always returning null, 'turkeys under withdrawal cannot be
// sold' and the withdrawal checks fail; with fmround's two-person check removed, 'recorder cannot check their
// own round' fails.
const {open}=require('./lib');
(async()=>{ const h=await open('farm'), {ok,A,set,fill,T,go,E}=h;
  const F=id=>E(id=>{ const f=__s.FARM.flocks.find(x=>x.id===id); return f&&Object.assign({},f); },id);
  const S=id=>E(id=>__s.prod(id).stock,id), B=k=>E(k=>__s.BAL(k),k);
  const round=async o=>{ await go('#home'); await go('#farm'); for(const [k,v] of Object.entries(o.f||{})) await fill('#'+k,String(v)); for(const [k,v] of Object.entries(o.s||{})) await set('#'+k,v); await set('#fr-by',o.by||'Musa'); await set('#fr-cnt',o.cnt||'Chidi'); await A('fmround'); };
  await h.trade('farm');
  ok('farm opens on Flocks & herds', await E(()=>location.hash)==='#farm');
  ok('books carry growing flocks at cost from the start', await E(()=>__s.BAL('stock')===__s.products.filter(p=>!p.service).reduce((t,p)=>t+Math.max(0,p.stock)*p.cost,0)+__s.hiddenStock()));
  ok('only grown, cleared animals are for sale', await S('f-broiler')===780 && await S('f-turkey')===0 && await S('f-goat')===24 && await S('f-cow')===6);
  ok('Christmas count shown', /turkeys/.test(await T('#fmstats')) && /Christmas in/.test(await T('#fmstats')));

  // withdrawal blocks sale
  await go('#sell'); await A('add','f-turkey');
  ok('turkeys under withdrawal cannot be sold', !(await E(()=>__s.act().lines['f-turkey'])));
  ok('the till says why', /medicine withdrawal/.test(await T('#packsell')));
  let n=await E(()=>__s.qnParse('sold 1 turkey 75000'));
  ok('quick note refuses them too', !!n.err && /withdrawal/.test(n.err));
  // a broiler sale comes out of the oldest ready flock
  const b0=await F('B7'), c0=await B('cogs');
  await A('add','f-broiler'); await A('pay','cash'); await A('newsale');
  ok('broiler sold from the ready flock', (await F('B7')).count===b0.count-1 && await S('f-broiler')===779);
  ok('sold at what it cost to raise', await B('cogs')===c0+680000);
  ok('books balance after the sale', await h.balanced());

  // daily round
  await round({f:{'fr-egg-LA':34}, by:'Chidi', cnt:'Chidi'}); ok('recorder cannot check their own round', await E(()=>__s.FARM.rounds.length)===0);
  await round({}); ok('layers need their egg count', await E(()=>__s.FARM.rounds.length)===0);
  const lf=await S('f-layfeed'), eg=await S('f-eggs'), st0=await B('stock'), ls0=await B('loss'), g1=await F('G1'), b7=await F('B7');
  await round({f:{'fr-egg-LA':34,'fr-crk-LA':1,'fr-dead-B7':3,'fr-dead-G1':1,'fr-feed-B8':70}, s:{'fr-cause-B7':'Heat','fr-cause-G1':'Disease (sick)'}});
  const r=await E(()=>__s.FARM.rounds[__s.FARM.rounds.length-1]);
  ok('round recorded with both names', r && r.by==='Musa' && r.cnt==='Chidi');
  ok('feed taken from the store', await S('f-layfeed')===lf-144);
  ok('eggs into stock with a date', await S('f-eggs')===eg+34 && await S('f-eggcr')===7);
  ok('deaths come off the flock', (await F('B7')).count===b7.count-3 && (await F('G1')).count===23);
  const lost=Math.round(b7.val/b7.count)*3+Math.round(g1.val/g1.count);
  ok('deaths recorded as a loss at cost', await B('loss')===ls0+lost && await B('stock')===st0-lost);
  ok('a goat death asks for the vet', r.notes.some(x=>/Goats \(grown\): 1 died .*Call the vet/.test(x)));
  ok('feed over the standard flagged', r.notes.some(x=>/Broilers batch 8: 70 kg .*over the standard/.test(x)));
  ok('normal broiler deaths not flagged', !r.notes.some(x=>/Broilers batch 7/.test(x)));
  ok('books balance after the round', await h.balanced());
  ok('round form closes once recorded', !(await h.p.$('#fr-egg-LA'))); await E(()=>__s.H.fmround()); ok('one round a day', await E(()=>__s.FARM.rounds.length)===1);

  // laying drop (next day's round)
  await E(()=>{ __s.FARM.rounds.length=0; });
  await round({f:{'fr-egg-LA':20}});
  ok('laying drop flagged', (await E(()=>__s.FARM.rounds[0].notes)).some(x=>/laying rate 50%/.test(x)));

  // medicine: broilers held, eggs thrown away
  await go('#home'); await go('#farm'); await set('#fm-mflock','B7'); await fill('#fm-mwhat','Antibiotic (from the vet)'); await A('fmmed');
  ok('withdrawal days required', await E(()=>__s.FARM.meds.length)===1);
  await fill('#fm-mwd','5'); await A('fmmed');
  ok('treated flock taken off sale', await S('f-broiler')===0);
  await go('#sell'); await A('add','f-broiler'); ok('treated broilers cannot be sold', !(await E(()=>__s.act().lines['f-broiler'])));
  await go('#home'); await go('#farm'); await set('#fm-mflock','LA'); await fill('#fm-mwhat','Coccidiosis treatment'); await fill('#fm-mwd','3'); await A('fmmed');
  await E(()=>{ __s.FARM.rounds.length=0; }); const eg2=await S('f-eggs'), ls2=await B('loss');
  await round({f:{'fr-egg-LA':30}});
  ok('eggs from treated layers thrown away, not sold', await S('f-eggs')===eg2 && await B('loss')>ls2);
  ok('books balance after the withdrawal', await h.balanced());

  // vaccines, new flock
  await A('fmvax','VX-4'); ok('vaccine marked done', await E(()=>!!__s.FARM.vax.find(v=>v.id==='VX-4').done));
  await h.as('assistant'); await go('#home'); await go('#farm'); ok('only the owner adds flocks', !(await h.p.$('[data-act="fmnew"]')));
  await h.as('owner'); await go('#home'); await go('#farm');
  const ow=await E(()=>__s.suppliers.hatch.owed);
  await set('#fn-kind','broilers'); await fill('#fn-name','Broilers batch 9'); await fill('#fn-count','500'); await fill('#fn-cost','150000'); await A('fmnew');
  ok('new flock owed to the hatchery', await E(()=>__s.suppliers.hatch.owed)===ow+15000000 && await E(()=>__s.FARM.flocks.some(f=>f.name==='Broilers batch 9')));
  ok('young flock not on the till', await S('f-broiler')===0);
  ok('books balance with the new flock', await h.balanced());
  process.exitCode=await h.done(); })();
