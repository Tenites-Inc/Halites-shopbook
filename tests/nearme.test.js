// Near me: location-based discovery only with consent; no history kept; alerts share the daily limit.
// Verified to fail: with cnarrive's consent check removed, 'no alert without a yes' fails (11 Dec 2026).
const {open}=require('./lib');
(async()=>{ const h=await open('nearme'), {ok,A,T,go,E}=h;
  const loc=()=>E(()=>JSON.parse(JSON.stringify(__s.cust.loc||null)));
  const inbox=()=>E(()=>(__s.cust.inbox||[]).map(m=>({id:m.id,type:m.type,alert:m.alert,title:m.title})));
  await h.trade('prov'); await h.role('customer'); await go('#cnear');
  ok('asks before using location', /See ShopBook shops and offers near you/.test(await T('#cnconsent')));
  ok('explains no history is kept', /keep a history/.test(await T('#cnconsent')));
  ok('nothing listed before consent', !(await T('#cnlist')).trim());
  await E(()=>__s.H.cnarrive('vi')); ok('no alert without a yes, even if the app is opened somewhere', (await inbox()).length===0 && !(await loc()||{}).area);
  await A('cnmode','no'); ok('not now is respected', (await loc()).mode==='no' && (await inbox()).length===0);
  // while using the app
  await A('cnmode','using'); await A('cnarrive','vi');
  ok('shops near Victoria Island listed', /Glow & Go Salon/.test(await T('#cnlist')) && /Adunni/.test(await T('#cnlist')));
  ok('distances shown while using the app', /\d+ m/.test(await T('#cnlist')));
  let ib=await inbox(); ok('one arrival alert', ib.length===1 && ib[0].type==='near' && /Victoria Island/.test(ib[0].title));
  await A('cnarrive','vi'); ok('no repeat alert in the same place', (await inbox()).length===1);
  await A('cnarrive','lekki'); ib=await inbox(); ok('second place the same day: in the inbox, no extra alert', ib.length===2 && ib[0].alert===false);
  ok('only the current area is kept, no history', JSON.stringify(Object.keys(await loc()).sort())===JSON.stringify(['area','at','mode','places']) && (await loc()).area==='lekki');
  // places mode: no live location
  await A('cnmode','places'); ok('switching to places drops the live area', (await loc()).area===null);
  await A('cnplace','surulere'); await A('cnplace','yaba'); await A('cnplace','ikeja'); await A('cnplace','vi'); ok('at most three places', (await loc()).places.length===3);
  ok('places mode shows no distances', !/\d+ m\b/.test(await T('#cnlist')));
  ok('the demo shop appears in its area', /Mama Ngozi Provisions/.test(await T('#cnlist')));
  // shop controls its listing and sees only counts
  await h.role('shop'); await go('#mkt'); ok('shop sees a view count, not who', /seen \d+ times/.test(await T('#mkrevs')));
  await A('mknear'); await h.role('customer'); await go('#cnear'); ok('a hidden shop is not listed', !/Mama Ngozi Provisions/.test(await T('#cnlist')));
  await h.role('shop'); await go('#mkt'); await A('mknear');
  // switch off deletes
  await h.role('customer'); await go('#cnear'); await A('cnmode','off'); const l=await loc(); ok('switch off deletes the settings', l.mode===null && l.area===null && l.places.length===0);
  ok('books balance', await h.balanced());
  process.exitCode=await h.done(); })();
