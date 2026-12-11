// Invoices with country tax profiles, and cross-border payments prepared for the bank (HAL-76).
// Verified to fail (11 Dec 2026): with ivCheck's NRS TIN rule removed, 'NRS needs the buyer's TIN' fails;
// with ivcredit cancelling without the PIN, 'credit note waits for the PIN' fails.
const {open}=require('./lib');
(async()=>{ const h=await open('invoices'), {ok,A,set,fill,T,go,E}=h;
  const I=no=>E(no=>{ const i=__s.INV.list.find(x=>x.no===no); return i&&JSON.parse(JSON.stringify(i)); },no), B=k=>E(k=>__s.BAL(k),k), S=id=>E(id=>__s.prod(id).stock,id);
  const draft=async o=>{ await go('#home'); await go('#invoices'); await set('#iv-buyer',o.cid||''); await set('#iv-bcountry',o.country||'NG'); await fill('#iv-bname',o.name||''); await fill('#iv-btin',o.tin||''); await set('#iv-p1',o.p); await fill('#iv-q1',String(o.q)); await A('ivprev'); };
  await h.trade('build'); await go('#invoices');
  ok('Invoices under Money', await E(()=>!!document.querySelector('#side a[href="#invoices"]')));
  ok('this shop is not yet in NRS e-invoicing', /Not yet/.test(await T('#ivstats')) && /goes live 1 July 2027/.test(await T('#ivstats')));
  ok('VAT registered shop', /Registered/.test(await T('#ivstats')));

  // issue: VAT included, books, stock, buyer owes
  const st=await S('b-cem'), price=await E(()=>__s.prod('b-cem').price), r0=await B('recv'), v0=await B('vat');
  await draft({name:'Ade Builders Ltd', addr:'4 Allen Avenue, Ikeja', p:'b-cem', q:10});
  ok('preview before issuing', /Total/.test(await T('#iv-preview')) && /number given on issue/.test(await T('#iv-preview')));
  await A('ivissue'); const i1=await I('INV-2026-0001');
  const vat=Math.round(price*10*7.5/107.5);
  ok('numbered in order', !!i1);
  ok('VAT at 7.5% on standard-rated items', i1.vat===vat && i1.total===price*10);
  ok('issuing is a credit sale in the books', await B('recv')===r0+i1.total && await B('vat')===v0-vat && await h.balanced());
  ok('goods leave stock', await S('b-cem')===st-10);
  ok('buyer owes it in Who Owes Me', await E(()=>__s.customers.find(c=>c.name==='Ade Builders Ltd').owed)===i1.total);
  ok('says why there is no IRN yet', /applies to this shop from 1 July 2027/.test(i1.tax.note));

  // export: zero-rated
  await draft({name:'Accra Homes Ltd', country:'GH', p:'b-cem', q:2}); await A('ivissue'); const i2=await I('INV-2026-0002');
  ok('export invoice is zero-rated', i2.vat===0 && i2.total===price*2-Math.round(price*2*7.5/107.5) && i2.abroad===true);

  // NRS clearance practice
  await A('ivsim'); await draft({name:'Lekki Works Ltd', p:'b-cem', q:1}); const n0=await E(()=>__s.INV.list.length); ok('no preview without the TIN', !(await h.p.$('#iv-preview'))); await E(()=>__s.H.ivissue());
  ok('NRS needs the buyer\'s TIN on a business invoice', await E(()=>__s.INV.list.length)===n0);
  await draft({name:'Lekki Works Ltd', tin:'12345678-0001', p:'b-cem', q:1}); await A('ivissue'); const i3=await I('INV-2026-0003');
  ok('cleared invoice carries an IRN', /^SIM-INV-2026-0003-[0-9A-F]{1,8}$/.test(i3.tax.irn) && i3.tax.sim===true);
  ok('IRN shown with a QR code and marked simulated', await E(()=>{ const s=[...document.querySelectorAll('.ivdoc svg')].find(x=>/SIM-INV-2026-0003/.test(x.getAttribute('aria-label')||'')); return !!s; }) && /Simulated:/.test(await T('#ivlist')));
  await A('ivsim');

  // payment, part and full
  await go('#home'); await go('#invoices'); const bk0=await B('bank');
  await fill('#ivpay-INV-2026-0001',String(Math.round(i1.total/100)+1)); await A('ivpaid','INV-2026-0001'); ok('cannot record more than is due', (await I('INV-2026-0001')).paid===0);
  await fill('#ivpay-INV-2026-0001','1000'); await A('ivpaid','INV-2026-0001');
  ok('part payment recorded', (await I('INV-2026-0001')).paid===100000 && await B('bank')===bk0+100000 && /Part paid/.test(await T('#ivlist')));
  ok('no credit note once something is paid', !(await h.p.$('[data-act="ivcredit"][data-arg="INV-2026-0001"]')));
  await go('#home'); await go('#invoices'); await A('ivpaid','INV-2026-0001');
  const pf=await I('INV-2026-0001'), ow=await E(()=>__s.customers.find(c=>c.name==='Ade Builders Ltd').owed);
  ok('paid in full', pf.paid===i1.total && ow===0);

  // credit note
  const st2=await S('b-cem'), r2=await B('recv');
  await A('ivcredit','INV-2026-0002'); ok('credit note waits for the PIN', !(await I('INV-2026-0002')).credited);
  await h.pin(); const c2=await I('INV-2026-0002');
  ok('credit note cancels the invoice', c2.credited===c2.total && c2.cn==='CN-2026-0002');
  ok('goods back in stock and books reversed', await S('b-cem')===st2+2 && await B('recv')===r2-c2.total && await h.balanced());
  ok('cancelled invoice is kept, never deleted', await E(()=>__s.INV.list.some(i=>i.no==='INV-2026-0002')));
  await draft({name:'Ade Builders Ltd', cid:await E(()=>__s.customers.find(c=>c.name==='Ade Builders Ltd').id), p:'b-cem', q:1}); await A('ivissue');
  ok('numbering carries on with no gaps', !!(await I('INV-2026-0004')));

  // cross-border, switched off
  await go('#home'); await go('#invoices');
  ok('cross-border link is off', /Off for now/.test(await T('#ivxb')));
  const b3=JSON.stringify(await E(()=>__s.ensureBK().bal));
  await fill('#xp-name','Accra Cement Distributors'); await set('#xp-country','GH'); await fill('#xp-acct','1234567890123'); await fill('#xp-bic','BAD'); await fill('#xp-amt','25000'); await fill('#xp-inv','ACD-7781'); await A('xbprep');
  ok('bank code is checked', await E(()=>__s.INV.xb.pay.length)===0);
  await fill('#xp-bic','ECOCGHAC'); await A('xbprep');
  ok('payment prepared, not sent', await E(()=>__s.INV.xb.pay.length)===1 && /cannot be sent until the link is switched on/.test(await T('#ivxb')));
  ok('carries the invoice reference and company number for Tenites', /CINV/.test(await T('#ivxb')) && /ACD-7781/.test(await T('#ivxb')) && /CINC/.test(await T('#ivxb')) && /25,000 GHS/.test(await T('#ivxb')));
  ok('nothing moves in the books', JSON.stringify(await E(()=>__s.ensureBK().bal))===b3);
  await h.as('acct'); await go('#home'); await go('#invoices');
  ok('the accountant can read invoices but not issue them', /The owner issues invoices/.test(await T('#ivnew')) && !(await h.p.$('#xp-name')));
  process.exitCode=await h.done(); })();
