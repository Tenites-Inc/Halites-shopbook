// Every trade and every role renders its pages without a page error.
const {open}=require('./lib');
(async()=>{ const h=await open('smoke',{width:390,height:844}), {ok,go,E}=h;
  for(const tr of ['prov','whole','food','fuel','pharm','gas','build','salon','bake','farm','produce','tailor']){ await h.trade(tr); for(const v of ['home','sell','stock','reorder','owed','books','staff','orders']) await go('#'+v); ok('trade '+tr, h.errs.length===0); }
  for(const r of ['supplier','brand','customer','lender','partner','stylist','shop']){ await h.role(r); ok('role '+r, h.errs.length===0); }
  process.exitCode = await h.done(); })();
