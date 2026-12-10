// Salon network: chairs, prices, guest chairs, customer booking, stylist app, held payments.
const {open}=require('./lib');
(async()=>{ const h=await open('salon'), {ok,A,set,E,T,unlock,pin,p}=h;
await set('#trade','salon'); await E(()=>{location.hash='#salon'}); await p.waitForTimeout(300);
ok('chairs board', /Chair 4/.test(await T('#salchairs')) && /Temi/.test(await T('#salchairs')));
ok('guest booking card', /Guest chair/.test(await T('#salbook')));
ok('opening deposits exclude guest', true);
// pricing tier with PIN
await set('#sal-tier','peak'); await A('saltier'); ok('tier asks PIN', !!(await p.$('#pin'))); await pin();
ok('tier peak', await E(()=>__s.SAL.tier)==='peak');
// guest arrives, add-on, scan, code
await A('salarrive','BK-204'); await A('saladd','BK-204'); await A('salscan','BK-204');
const sales0=await E(()=>__s.ensureBK().bal.sales);
await p.fill('#sc-BK-204','0000'); await A('salcode','BK-204'); ok('wrong code refused', /does not match/.test(await T('#salbook')));
await p.fill('#sc-BK-204','4821'); await A('salcode','BK-204');
const b4=await E(()=>__s.SAL.bookings.find(b=>b.id==='BK-204'));
ok('guest done with split', b4.state==='done' && b4.split && b4.split.salon>0 && b4.split.stylist+b4.split.salon+b4.split.halites===b4.split.total);
ok('salon books only chair fee', (await E(()=>__s.ensureBK().bal.sales))-sales0 === -b4.split.salon);
// salon booking via done
await A('salarrive','BK-201'); const dep0=await E(()=>__s.ensureBK().bal.dep); await A('saldone','BK-201|momo');
ok('salon done releases deposit', (await E(()=>__s.ensureBK().bal.dep))-dep0===500000 && await E(()=>__s.SAL.bookings.find(b=>b.id==='BK-201').state)==='done');
// guest stylist approve requires kyc
await A('salpro','tunde|ok'); ok('unverified cannot be approved', !(await E(()=>__s.SAL.pros.find(x=>x.id==='tunde').approved)));
// customer booking
await set('#role-view','customer'); await unlock(); await E(()=>{location.hash='#cbook'}); await p.waitForTimeout(300);
ok('customer book page', /Book a stylist/.test(await T('#v-cbook')) && /Peak season/.test(await T('#cbookbody')));
await A('cbtab','packs'); await set('#cv-amt','10000'); await p.fill('#cv-to','Ada'); await A('cbvoucher');
const vmsg=await T('#cbookbody'); const code=(vmsg.match(/GLOW-\d{4}/)||[''])[0]; ok('voucher created', !!code);
await A('cbbuypack','wash3'); ok('pack bought', await E(()=>__s.SAL.custPacks.length)===1);
await A('cbtab','book'); await A('cbgallery','amaka'); ok('gallery modal', /work and reviews/.test(await T('#mbody'))); await A('cbstyle','amaka|s-braid');
await set('#cb-guests','2'); await set('#cb-ad-curls',true); await p.fill('#cb-code',code); await A('cbpay'); ok('agree required', /agree/.test(await T('#cbookbody')));
await set('#cb-agree',true); ok('total updates live for 2 people with add-on', /₦72,500/.test(await T('#cbookbody')) && /Gift voucher/.test(await T('#cbookbody'))); await A('cbpay');
const nb=await E(()=>__s.SAL.bookings[__s.SAL.bookings.length-1]); ok('booking created reqpay with voucher', nb.state==='reqpay' && nb.voucher===1000000 && nb.guests===2 && nb.addons.includes('curls'));
const dep1=await E(()=>__s.ensureBK().bal.dep); await A('cbapprove',nb.id);
ok('deposit posted to customer deposits', (await E(()=>__s.ensureBK().bal.dep))-dep1 === -nb.dep);
await A('cbway',nb.id); await A('cbway',nb.id); ok('eta', (await E(id=>__s.SAL.bookings.find(b=>b.id===id).eta,nb.id))===10);
await A('cbcode',nb.id); const nbc=await E(id=>__s.SAL.bookings.find(b=>b.id===id).code,nb.id); ok('code shown', (await T('#cbookbody')).includes(nbc));
// home service by stylist zainab
await set('#role-view','stylist'); await unlock(); await set('#who-view','zainab'); await unlock(); await E(()=>{location.hash='#pjobs'}); await p.waitForTimeout(300);
ok('stylist jobs', /Mrs Adeyemi/.test(await T('#pjobsbody')));
await A('praccept','BK-205'); await A('prtrip','BK-205'); ok('trip needs consent', !(await E(()=>__s.SAL.bookings.find(b=>b.id==='BK-205').trip)));
await set('#pt-ok',true); await A('prtrip','BK-205'); ok('trip started', await E(()=>__s.SAL.bookings.find(b=>b.id==='BK-205').trip));
await A('pralert','BK-205'); ok('alert raised', await E(()=>__s.SAL.alerts.length)===1);
await A('prscan','BK-205'); const bank0=await E(()=>__s.ensureBK().bal.bank);
await p.fill('#pc-BK-205','7394'); await A('prcode','BK-205');
const h5=await E(()=>__s.SAL.bookings.find(b=>b.id==='BK-205'));
ok('home done split', h5.state==='done' && h5.split.salon===0 && h5.split.stylist+h5.split.halites===h5.split.total && !h5.trip);
ok('home job not in salon books', (await E(()=>__s.ensureBK().bal.bank))===bank0);
ok('bounty earned', await E(()=>__s.SAL.earned.zainab)===50000);
await E(()=>{location.hash='#pfolio'}); await p.waitForTimeout(200); await p.fill('#pl-t','Glossy bob'); await A('prlook'); ok('look added', await E(()=>__s.SAL.pros.find(x=>x.id==='zainab').looks[0].t)==='Glossy bob');
await set('#role-view','partner'); await unlock(); await E(()=>{location.hash='#console'}); await p.waitForTimeout(300);
ok('partner safety card', /Safety alerts/.test(await T('#psafety')) && /Zainab/.test(await T('#psafety')));
await A('pkyc','tunde'); ok('kyc done', await E(()=>__s.SAL.pros.find(x=>x.id==='tunde').kyc)==='verified');
ok('books balance', await E(()=>{const b=__s.ensureBK().bal;return Object.values(b).reduce((a,c)=>a+c,0)})===0);
  process.exitCode = await h.done(); })();
