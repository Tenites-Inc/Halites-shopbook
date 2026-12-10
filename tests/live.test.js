// Live maps (consent, viewers, auto-stop), emergency response through a partner, the customer's own ShopBook ID.
const {open}=require('./lib');
(async()=>{ const h=await open('live'), {ok,A,set,fill,T,go,E}=h;
  // home-service trip: consent first, map seen by stylist and client, stops at the code
  await h.trade('salon'); await h.role('stylist'); await h.as('zainab'); await go('#pjobs');
  await A('praccept','BK-205'); await A('prtrip','BK-205'); ok('no map without consent', await E(()=>!__s.MOVES['BK-205']));
  await set('#pt-ok',true); await A('prtrip','BK-205'); ok('map starts with consent', await E(()=>__s.MOVES['BK-205'].live)); ok('stylist sees live map', !!(await h.p.$('#pjobsbody [data-move="BK-205"]')));
  const p0=await E(()=>__s.MOVES['BK-205'].p); await h.p.waitForTimeout(2300); ok('position moves on its own', await E(()=>__s.MOVES['BK-205'].p)>p0);
  // SOS through the response partner
  await A('sos','Zainab|BK-205|Lekki Phase 1'); ok('SOS raised', await E(()=>__s.SOS.length)===1); ok('SOS panel shows 112 and 767', /112/.test(await T('#pjobsbody')) && /767/.test(await T('#pjobsbody')));
  await A('sos','Zainab|BK-205|Lekki Phase 1'); ok('duplicate SOS refused', await E(()=>__s.SOS.length)===1);
  await h.role('partner'); await go('#console'); const sid=await E(()=>__s.SOS[0].id);
  await A('sosstep',sid+'|ack'); await A('sosstep',sid+'|sent'); await A('sosstep',sid+'|resolved'); ok('partner works the SOS to resolved', await E(()=>__s.SOS[0].state)==='resolved' && await E(()=>__s.SOS[0].log.length)===4);
  ok('console labels the demo partner', /demo partner/.test(await T('#psafety')));
  await h.role('stylist'); await h.as('zainab'); await go('#pjobs'); await fill('#pc-BK-205','7394'); await A('prcode','BK-205');
  ok('map stops at the handover code', await E(()=>!__s.MOVES['BK-205'].live) && !(await h.p.$('[data-move="BK-205"]')));
  // own rider: customer sees the map, it stops on delivery
  await h.trade('prov'); await h.role('customer'); await go('#cshop'); await A('cdemolive'); const pid=await E(()=>document.querySelector('#cgrid [data-act="cadd"]').dataset.arg); await A('cadd',pid); await A('corder');
  await h.role('shop'); await go('#orders'); const oid=await E(()=>__s.orders[0].id); await A('oaccept',oid); await A('opaid',oid); await A('oself',oid);
  ok('rider map starts', await E(id=>__s.MOVES[id].live,oid)); await h.role('customer'); await go('#corders'); ok('customer sees rider map', !!(await h.p.$(`#corderlist [data-move="${oid}"]`)));
  await h.role('shop'); await go('#orders'); const code=await E(id=>__s.orders.find(o=>o.id===id).code,oid); await fill('#oc-'+oid,code); await A('ocode',oid); ok('rider map stops on delivery', await E(id=>!__s.MOVES[id].live,oid));
  // van: driver consent
  await h.trade('whole'); await go('#route'); if(await h.p.$('[data-act="rplan"]')) await A('rplan'); await A('vanlive'); ok('van map needs driver consent', await E(()=>!Object.keys(__s.MOVES).some(k=>k.startsWith('van-'))));
  await set('#vl-ok',true); await A('vanlive'); ok('van map on', await E(()=>Object.values(__s.MOVES).some(m=>m.id.startsWith('van-')&&m.live))); await A('vanlive'); ok('van map off', await E(()=>!Object.values(__s.MOVES).some(m=>m.id.startsWith('van-')&&m.live)));
  // ShopBook ID: shop by shop
  await h.trade('prov'); await go('#orders'); ok('provisions shop sees address, not notes', /Adeniran/.test(await T('#cidshop')) && /Notes\s*not shared/.test(await T('#cidshop')));
  await h.trade('salon'); await go('#orders'); ok('salon sees notes, not address', /Low-tension/.test(await T('#cidshop')) && /Address\s*not shared/.test(await T('#cidshop')));
  await h.role('customer'); await go('#cid'); ok('ID page shows points by shop', /Points at each shop/.test(await T('#cidbody')) && /Never shared/.test(await T('#cidbody')));
  await set('#cid-a-salon',true); await A('cidsave'); ok('customer grants address to salon', await E(()=>__s.CID.shops.salon.addr));
  await A('cidexport'); ok('customer sees all their data', /"address"/.test(await T('#cidbody')));
  await A('ciddel','ask'); await A('ciddel','yes'); ok('profile deleted', await E(()=>__s.CID.deleted));
  await h.role('shop'); await go('#orders'); ok('shop sees nothing after delete', /No customer has shared/.test(await T('#cidshop')));
  ok('books balance', await h.balanced());
  process.exitCode = await h.done(); })();
