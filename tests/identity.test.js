// ShopBook ID and TenitesID kept separate (HAL-75, ratified 11 Dec 2026): the statement carries a SHA-256
// fingerprint of the books for Halites to publish on Tenites chain; a customer's identity check is reused by
// other TSC Group services only with their yes, and never their ID numbers.
// Verified to fail (11 Dec 2026): with stmtFingerprint hashing a fixed string, 'fingerprint changes when the
// books change' fails; with the consent flag starting at true, 'sharing is off until the customer says yes' fails.
const {open}=require('./lib');
(async()=>{ const h=await open('identity'), {ok,A,T,go,E}=h;
  const fp=async()=>{ await go('#home'); await go('#stmt'); await h.p.waitForFunction(()=>/SHA-256 [0-9a-f]{64}/.test((document.querySelector('#stmtfp')||{}).textContent||'')); return (await T('#stmtfp')).trim(); };
  const f1=await fp();
  ok('statement carries a SHA-256 fingerprint of the books', /^SHA-256 [0-9a-f]{64}$/.test(f1));
  ok('fingerprint is published under Halites\' own TenitesID', /Halites' own TenitesID/.test(await T('#stmtdoc')) && /no sales, names or amounts/.test(await T('#stmtdoc')));
  ok('same books give the same fingerprint', await fp()===f1);
  await go('#sell'); const t0=await E(()=>__s.takings.count); await A('add',await E(()=>__s.products.find(p=>!p.ingr&&!p.service&&!p.herd&&p.stock>2&&!p.batches).id)); await A('pay','cash'); ok('a sale went through', await E(()=>__s.takings.count)===t0+1); await A('newsale');
  ok('fingerprint changes when the books change', (await fp())!==f1);

  await h.role('customer'); await go('#cid');
  ok('customer sees their identity check', /Your identity check/.test(await T('#cidbody')) && /phone number and BVN/.test(await T('#cidkyc')));
  ok('sharing is off until the customer says yes', /services may use this check instead of checking you again\s*No/.test(await T('#cidkyc')));
  ok('never the ID numbers', /Never your BVN, NIN or documents/.test(await T('#cidkyc')) && !/\b\d{11}\b/.test(await T('#cidkyc')));
  await A('cidkyc'); ok('customer can allow reuse', await E(()=>document.querySelector('#cidkyc').textContent.includes('Stop sharing my check')));
  await A('cidkyc'); ok('and take it back', /again\s*No/.test(await T('#cidkyc')));
  await h.role('shop'); await E(()=>__s.H.cidkyc()); await h.role('customer'); await go('#home'); await go('#cid');
  ok('a shop cannot switch it on', /Let them use my check/.test(await T('#cidkyc')));
  process.exitCode=await h.done(); })();
