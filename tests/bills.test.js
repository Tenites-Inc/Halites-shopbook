// Supplier bills with photos, and withholding tax (HAL-77, ratified 11 Dec 2026).
// Verified to fail (11 Dec 2026): with blsave not requiring a photo, 'every bill needs a photo' fails; with blWht not
// doubling the rate for a supplier without a TIN, 'double rate when the supplier has no TIN' fails.
const {open}=require('./lib');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
(async()=>{ const h=await open('bills'), {ok,A,set,fill,T,go,E}=h, B=k=>E(k=>__s.BAL(k),k);
  const photo=async()=>{ await h.p.setInputFiles('#bl-photo',{name:'bill.png', mimeType:'image/png', buffer:PNG}); await h.p.waitForSelector('#bl-prev img'); };
  const bill=async o=>{ await go('#home'); await go('#bills'); await set('#bl-sup',o.sup||''); await fill('#bl-new',o.newName||''); await fill('#bl-tin',o.tin||''); await fill('#bl-no',o.no||'B-1'); await set('#bl-cat',o.cat); if(o.gr) await set('#bl-gr',o.gr); await fill('#bl-amt',String(o.amt)); await fill('#bl-vat',String(o.vat||0)); if(o.photo!==false) await photo(); await A('blsave'); };
  const L=()=>E(()=>{ const t=Object.keys(__s.BILL)[0]; return __s.BILL[t].list.map(b=>({id:b.id,state:b.state,amt:b.amt,diff:b.diff,wht:b.wht,photo:!!b.photo})); });
  // small company (provisions): exemption, double rate, query
  await go('#bills');
  ok('Supplier bills under Money', await E(()=>!!document.querySelector('#side a[href="#bills"]')));
  const gr=await E(()=>{ const R=__s.BILL.prov; const g=R.grn[0]; return {id:g.id, sup:g.sup, tot:g.tot}; });
  await bill({sup:gr.sup, cat:'goods', gr:gr.id, amt:gr.tot/100+5000, photo:false});
  ok('every bill needs a photo', (await L()).length===0);
  await photo(); await A('blsave'); let l=await L();
  ok('bill saved with its photo', l.length===1 && l[0].photo);
  ok('bill above the goods received is queried', l[0].state==='query' && l[0].diff===500000);
  const st0=await B('stock'), ow0=await E(s=>__s.suppliers[s].owed,gr.sup);
  await A('blaccept',l[0].id); ok('accepting a query waits for the PIN', (await L())[0].state==='query');
  await h.pin(); ok('accepted difference goes to stock and what is owed', await B('stock')===st0+500000 && await E(s=>__s.suppliers[s].owed,gr.sup)===ow0+500000 && await h.balanced());
  await bill({sup:gr.sup, cat:'goods', gr:gr.id, amt:1000}); ok('goods received match only one bill', (await L()).length===1);
  ok('small company, supplier with TIN, under ₦2 million: no withholding', /no withholding tax/.test(await T('#bllist')));
  const bk0=await B('bank'); await A('blpay',(await L())[0].id); await h.pin();
  ok('paid in full, nothing withheld', await B('bank')===bk0-(gr.tot+500000) && await B('wht')===0);
  await bill({newName:'Mr Okafor (landlord)', cat:'rent', amt:150000});
  const rent=(await L())[0]; ok('rent bill is the rent expense', await B('rent')>0 && rent.state==='unpaid');
  ok('double rate when the supplier has no TIN', /20% on ₦150,000: double/.test(await T('#bllist')));
  const bk1=await B('bank'); await A('blpay',rent.id); await h.pin();
  ok('pays the landlord net and keeps the tax', await B('bank')===bk1-12000000 && await B('wht')===-3000000 && await h.balanced());
  ok('withholding tax due by the 21st', /by 21 January 2027/.test(await T('#blstats')) && /Mr Okafor/.test(await T('#blwht')));
  await A('blremit'); await h.pin(); ok('filed and paid to the tax office', await B('wht')===0 && /Nothing withheld/.test(await T('#blwht')));

  // VAT-registered company (building materials): no small exemption; WHT suffered on an invoice
  await h.trade('build');
  await go('#home'); await go('#bills'); const gr2=await E(()=>{ const g=__s.BILL.build.grn[0]; return {id:g.id, sup:g.sup, tot:g.tot}; });
  await bill({sup:gr2.sup, cat:'goods', gr:gr2.id, amt:gr2.tot/100});
  const gb=(await E(()=>__s.BILL.build.list[0])); ok('a bill that matches is ready to pay', gb.state==='unpaid');
  await A('blpay',gb.id); await h.pin(); ok('2% withheld on goods for a larger company', await B('wht')===-Math.round(gr2.tot*0.02));
  await go('#invoices'); await set('#iv-p1','b-cem'); await fill('#iv-q1','5'); await fill('#iv-bname','Lekki Works Ltd'); await A('ivprev'); await A('ivissue');
  const inv=await E(()=>__s.INV.list[0]); await go('#home'); await go('#invoices');
  const keep=Math.round(inv.total*0.02/100); await fill('#ivpay-'+inv.no,String(inv.total/100-keep)); await fill('#ivwht-'+inv.no,String(keep)); await A('ivpaid',inv.no);
  ok('buyer\'s withholding tax becomes our tax credit', await B('whtc')===keep*100 && await E(()=>__s.INV.list[0].paid)===inv.total && await h.balanced());
  process.exitCode=await h.done(); })();
