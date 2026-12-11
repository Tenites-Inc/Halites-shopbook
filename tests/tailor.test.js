// Tailoring pack (HAL-78): measurements taken by the fashion house's tailor go straight to the customer's app, with a
// suggested length for every style measured; a consented photo lets the customer see styles on themselves.
// Verified to fail (11 Dec 2026): with tlcut not checking that measurements are under 90 days old, 'no cutting on
// stale measurements' fails; with tlCheck not requiring consent for a photo, 'photo needs the customer's consent'
// fails; with tlcut not checking the customer shared with this house, 'cannot cut on unshared measurements' fails.
const {open}=require('./lib');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
(async()=>{ const h=await open('tailor'), {ok,A,set,fill,T,go,E}=h;
  const O=id=>E(id=>{ const o=__s.TL.orders.find(x=>x.id===id); return o?{state:o.state,depPaid:o.depPaid,used:o.used?o.used.date:null,costVal:o.costVal||0}:null; },id);
  const B=()=>h.bal();
  await h.trade('tailor'); await go('#home'); await go('#tailor');
  ok('Tailoring has Measure & orders and the style book', await E(()=>!!document.querySelector('#side a[href="#tailor"]') && !!document.querySelector('#side a[href="#tstyles"]')));
  ok('opening books balance with deposits held', await h.balanced());
  ok('customer fabric is shown as held, not stock', /held for them, not our stock/.test(await T('#tlstats')));
  // quarterly check: no cutting on measurements older than 90 days
  await A('tlcut','TO-206'); ok('no cutting on stale measurements', (await O('TO-206')).state==='confirmed');
  ok('stale customer listed for re-measure', /Mrs Okafor/.test(await T('#tldue')));
  await A('tlremeasure','okafor'); ok('re-measure starts from the last figures', await E(()=>document.querySelector('#tm-b-bust').value)==='40' && await E(()=>document.querySelector('#tm-sex').value)==='women');
  await fill('#tm-b-waist','34'); await fill('#tm-by','Ngozi (head tailor)'); await fill('#tm-b-bust','400'); await A('tlsave');
  ok('implausible measurement refused', await E(()=>__s.TL.meas.okafor.length)===1);
  await fill('#tm-b-bust','40.5'); await fill('#tm-b-height',''); await A('tlsave'); ok('height is required', await E(()=>__s.TL.meas.okafor.length)===1);
  await fill('#tm-b-height','65'); for(const k of ['gown','midi','iro','blouse','skirt','kaftan']) await fill('#tm-l-'+k,''); await A('tlsave'); ok('at least one style length required', await E(()=>__s.TL.meas.okafor.length)===1);
  await fill('#tm-l-gown','58'); await fill('#tm-l-iro','40'); await A('tlsave');
  const ok2=await E(()=>{ const m=__s.TL.meas.okafor[0]; return {n:__s.TL.meas.okafor.length, d:m.date===__s.dIso(0), w:m.body.waist, g:m.lengths.gown, by:m.by}; });
  ok('new measurements saved, dated today, by the named tailor', ok2.n===2 && ok2.d && ok2.w===34 && ok2.g===58 && ok2.by==='Ngozi (head tailor)');
  const st0=(await B()).stock; await A('tlcut','TO-206'); const o6=await O('TO-206');
  ok('cutting allowed once measured again', o6.state==='cutting' && o6.used===await E(()=>__s.dIso(0)));
  ok('customer’s own fabric never touches stock', (await B()).stock===st0 && await h.balanced());
  // photo with consent, straight to the customer's app
  await go('#home'); await go('#tailor'); await set('#tm-cust','bello'); await fill('#tm-by','Chidi (cutter)');
  await h.p.setInputFiles('#tm-photo',{name:'p.png',mimeType:'image/png',buffer:PNG}); await h.p.waitForSelector('#tm-prevsvg');
  await A('tlsave'); ok('photo needs the customer’s consent', await E(()=>__s.TL.meas.bello.length)===2);
  await set('#tm-consent',true); await fill('#tm-l-agbada','60'); await fill('#tm-b-waist','37'); await A('tlsave');
  const mb=await E(()=>{ const m=__s.TL.meas.bello[0]; return {n:__s.TL.meas.bello.length, photo:!!m.photo, consent:m.consent, agb:m.lengths.agbada, kaf:m.lengths.kaftan}; });
  ok('several style lengths captured at once, with consented photo', mb.n===3 && mb.photo && mb.consent && mb.agb===60 && mb.kaf===46);
  ok('measurements arrive in the customer’s messages', await E(()=>(__s.cust.inbox||[]).some(m=>m.type==='size' && /Chidi/.test(m.body))));
  // deposit before cutting; fabric from our stock is costed
  await A('tlcut','TO-207'); ok('no cutting before the deposit', (await O('TO-207')).state==='new');
  await A('tldep','TO-207'); ok('deposit held as owed to the customer', (await O('TO-207')).depPaid && (await B()).dep < 0);
  await A('tlcut','TO-207'); ok('no cutting before the customer is measured', (await O('TO-207')).state==='confirmed');
  await go('#home'); await go('#tailor'); await set('#tm-cust','tunde'); await fill('#tm-by','Ngozi (head tailor)');
  for(const [k,v] of [['height','72'],['shoulder','19.5'],['chest','44'],['waist','38'],['hip','44']]) await fill('#tm-b-'+k,v); await fill('#tm-l-senator','31'); await A('tlsave');
  await A('tlcut','TO-207'); ok('no cutting without every length the style needs', (await O('TO-207')).state==='confirmed');
  await fill('#tm-l-trouser','42'); await set('#tm-cust','tunde'); await fill('#tm-by','Ngozi (head tailor)');
  for(const [k,v] of [['height','72'],['shoulder','19.5'],['chest','44'],['waist','38'],['hip','44']]) await fill('#tm-b-'+k,v); await fill('#tm-l-senator','31'); await fill('#tm-l-trouser','42'); await A('tlsave');
  const ank0=await E(()=>__s.prod('t-ankara').stock); await A('tlcut','TO-207');
  ok('our fabric comes off stock when cutting starts', (await O('TO-207')).state==='cutting' && await E(()=>__s.prod('t-ankara').stock)===ank0-1 && (await O('TO-207')).costVal===850000);
  // collection
  const s0=(await B()).sales; await A('tlready','TO-205'); await A('tldone','TO-205|cash');
  ok('collection turns the deposit into a sale', (await O('TO-205')).state==='done' && (await B()).sales===s0-8500000 && await h.balanced());
  // owner-only price change, with PIN
  await go('#tstyles'); await fill('#ts-p-t-sen','38000'); await A('tsprice','t-sen'); ok('price waits for the PIN', await E(()=>__s.TL.styles.find(s=>s.id==='t-sen').price)===3500000);
  await h.pin(); ok('owner changes the sewing price with the PIN', await E(()=>__s.TL.styles.find(s=>s.id==='t-sen').price)===3800000);
  // the customer's app
  await h.role('customer'); await go('#csize');
  ok('customer sees measurements and who took them', /Chidi \(cutter\)/.test(await T('#csizebody')) && /good until/.test(await T('#csizebody')));
  ok('changes since the last visit are shown', /Waist \(\+1 since/.test(await T('#csizebody')));
  await go('#cstyles'); await A('cstry','t-agb');
  ok('see it on me draws the style on the photo', await E(()=>!!document.querySelector('#cs-try svg image')));
  const hem=await E(()=>{ const m=__s.tlSet('bello'), S=id=>__s.TL.styles.find(s=>s.id===id); return {agb:__s.tlHem(m,S('t-agb')).y, sen:__s.tlHem(m,S('t-sen')).y, kaf:__s.tlHem(m,S('t-kaf')).y}; });
  ok('each style falls at the length the tailor measured', hem.agb>hem.kaf && hem.kaf>hem.sen);
  ok('preview says the length came from the tailor', /as your tailor suggested/.test(await T('#cs-try')));
  await set('#cs-sex','women'); await A('cstry','am-midi');
  ok('style not measured for uses a standard length, and says so', /standard length/.test(await T('#cs-try')) && !(await E(()=>!!document.querySelector('#cs-try svg image'))));
  await set('#cs-sex','men'); await A('cstry','ro-agb'); await A('csorder','ro-agb');
  ok('ordering asks before sharing with a new house', /Share your measurements with Royal Agbada House/.test(await T('#cs-try')) && !(await E(()=>__s.TL.share.bello.includes('royal'))));
  await A('csorderok','ro-agb'); ok('sharing happens only on yes', await E(()=>__s.TL.share.bello.includes('royal')));
  await A('cstry','t-kaf'); await A('csorder','t-kaf'); await A('csorderok','t-kaf');
  ok('order from the app reaches the house', await E(()=>__s.TL.orders.some(o=>o.src==='app' && o.style==='t-kaf' && o.state==='new')));
  await go('#csize'); await A('csunshare','ade'); ok('customer can stop sharing', !(await E(()=>__s.TL.share.bello.includes('ade'))));
  ok('cannot unshare the house that measured you', await E(()=>__s.TL.share.bello.includes('us')));
  await A('csdelphoto'); ok('customer can delete the photo everywhere', await E(()=>__s.TL.meas.bello.every(m=>!m.photo)));
  await go('#cstyles'); await A('cstry','t-agb'); ok('without a photo the preview uses a figure', !(await E(()=>!!document.querySelector('#cs-try svg image'))) && await E(()=>!!document.querySelector('#cs-try svg')));
  // unshared house cannot cut
  await h.role('shop'); await E(()=>{ __s.TL.share.tunde=[]; const o=__s.TL.orders.find(x=>x.id==='TO-207'); o.state='confirmed'; }); await go('#home'); await go('#tailor');
  await A('tlcut','TO-207'); ok('cannot cut on unshared measurements', (await O('TO-207')).state==='confirmed');
  process.exitCode=await h.done(); })();
