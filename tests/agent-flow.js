// Agent journey without a server (data.js api empty): registration, filters, every free unit page, calculator, KP, PDF in both brands, WhatsApp, mobile.
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
// local mode: the copy of data.js served to the test has no server URL, so accounts stay in the browser
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: ''");
const B = process.env.BASE || 'http://localhost:8766/', OUT = process.env.OUT || '/tmp/shots';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({viewport:{width:1440, height:900}, acceptDownloads:true, locale:"ru-RU"}); await ctx.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'})); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('PE ' + e.message)); pg.on('console', m => {if (m.type() === 'error') errs.push('CE ' + m.text())});
  pg.on('requestfailed', r => {if (!/fonts\.(googleapis|gstatic)/.test(r.url())) errs.push('RF ' + r.url())});
  pg.on('response', r => {if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url())});
  const panel = async () => {await pg.waitForSelector('#drw.on .drw', {timeout:8000}); await pg.waitForTimeout(150); await pg.waitForFunction(() => {const e = document.querySelector('.pvb'); return e && !e.classList.contains('busy') && e.querySelectorAll('.pvs img').length}, null, {timeout:120000})};
  const shut = async () => {await pg.click('.drw header [data-act=kp-close]'); await pg.waitForTimeout(400)};
  let fails = 0; const ok = (c, m) => {if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + m)};
  await pg.goto(B); await pg.waitForTimeout(800);
  ok(!(await pg.content()).includes('Пока сервер'), 'no "server not connected" text');
  // registration validation
  await pg.click('[data-act=reg] >> nth=0'); await pg.waitForTimeout(300);
  await pg.click('#authf button.gold'); ok((await pg.textContent('#autherr')).length > 0, 'empty registration shows error: ' + await pg.textContent('#autherr'));
  await pg.fill('[name=fn]', 'Иван'); await pg.fill('[name=ln]', 'Сидоров'); await pg.fill('[name=agency]', 'Sun Realty'); await pg.fill('[name=phone]', '+90 533 111 22 33'); await pg.fill('[name=pass]', 'secret12');
  await pg.click('#authf button.gold'); await pg.waitForTimeout(300); ok((await pg.textContent('#autherr')).toLowerCase().includes('почт') || (await pg.textContent('#autherr')).toLowerCase().includes('email'), 'email required: ' + await pg.textContent('#autherr'));
  await pg.fill('[name=email]', 'ivan@example.com'); await pg.click('#authf button.gold'); await pg.waitForTimeout(800);
  ok((await pg.evaluate(() => location.hash)) === '#/units', 'after registration -> units');
  // logout / wrong pass / login
  await pg.click('[data-act=logout]'); await pg.waitForTimeout(400); ok(await pg.isVisible('.hero'), 'logout -> landing');
  await pg.click('[data-act=login] >> nth=0'); await pg.fill('[name=phone]', '+905331112233'); await pg.fill('[name=pass]', 'wrongpass'); await pg.click('#authf button.gold'); await pg.waitForTimeout(400);
  ok((await pg.textContent('#autherr')).includes('Неверный'), 'wrong password rejected');
  await pg.fill('[name=pass]', 'secret12'); await pg.click('#authf button.gold'); await pg.waitForTimeout(600); ok((await pg.evaluate(() => location.hash)) === '#/units', 'login works');
  // KPI + filters
  ok(await pg.isVisible('.kpis'), 'KPI tiles visible');
  const nFree = await pg.evaluate(() => CCAPP.UNITS.filter(u => u.st === 'a').length);
  ok((await pg.textContent('.cnt')).startsWith(String(nFree)), 'count = free units ' + nFree);
  for (const p of ['ar', 'de', 'mk', 'o2', 'o1', 'tl', 'sg', 'ne', 'm2', 'g3']) {
    await pg.click('[data-f=p] button[data-v=' + p + ']'); await pg.waitForTimeout(150);
    const exp = await pg.evaluate(p => CCAPP.UNITS.filter(u => u.st === 'a' && u.pid === p).length, p);
    ok((await pg.textContent('.cnt')).startsWith(String(exp)), 'filter ' + p + ': ' + exp);
  }
  await pg.click('[data-f=p] button[data-v=all]'); await pg.click('[data-f=r] button[data-v="2+1"]'); await pg.waitForTimeout(150); ok(true, '2+1 everywhere: ' + await pg.textContent('.cnt'));
  await pg.click('[data-f=r] button[data-v=all]');
  await pg.selectOption('[data-f=max]', '200000'); await pg.waitForTimeout(200);
  const cheap = await pg.evaluate(() => CCAPP.UNITS.filter(u => u.st === 'a' && u.price && u.price <= 200000).length); ok((await pg.textContent('.cnt')).startsWith(String(cheap)), 'budget filter ' + cheap);
  await pg.selectOption('[data-f=max]', '0'); await pg.fill('[data-f=q]', 'лофт'); await pg.waitForTimeout(200); ok(true, 'search "лофт": ' + await pg.textContent('.cnt'));
  await pg.fill('[data-f=q]', ''); await pg.waitForTimeout(100);
  await pg.selectOption('[data-f=st]', 'all'); await pg.waitForTimeout(200); ok((await pg.textContent('.cnt')).startsWith('617'), 'all statuses: ' + await pg.textContent('.cnt'));
  await pg.selectOption('[data-f=st]', 'a');
  await pg.click('[data-f=view] [data-v=table]'); await pg.waitForTimeout(200); ok((await pg.$$eval('.ulist tbody tr', x => x.length)) === 48, 'table view 48 rows');
  await pg.click('[data-act=more]'); await pg.waitForTimeout(200); ok((await pg.$$eval('.ulist tbody tr', x => x.length)) === 96, 'show more -> 96');
  await pg.screenshot({path:OUT + '/a-table.png'});
  await pg.click('[data-f=view] [data-v=cards]'); await pg.waitForTimeout(200); ok((await pg.$$eval('.uc', x => x.length)) === 48, 'cards view');
  await pg.click('.side a.pj[data-p=sg]'); await pg.waitForTimeout(300); ok((await pg.textContent('.cnt')).startsWith('12'), 'sidebar project link -> Sakarya 12');
  // every free unit page
  const keys = await pg.evaluate(() => CCAPP.UNITS.filter(u => u.st === 'a').map(u => u.key));
  const bad = [];
  for (const k of keys) {
    const [pid, id] = k.split(':'); await pg.goto(B + '#/u/' + pid + '/' + encodeURIComponent(id)); await pg.waitForTimeout(60);
    const t = await pg.evaluate(() => ({calc:!!document.querySelector('#calc .sumbox'), imgs:document.querySelectorAll('.gal .g').length, bad:/NaN|undefined|Infinity|null/.test(document.querySelector('main, .main').innerText)}));
    if (!t.calc || !t.imgs || t.bad) bad.push(k + JSON.stringify(t));
  }
  ok(!bad.length, 'all ' + keys.length + ' free unit pages render ' + bad.slice(0, 5).join(';'));
  // sold unit page
  const sk = await pg.evaluate(() => CCAPP.UNITS.find(u => u.st === 's').key); const [sp, si] = sk.split(':');
  await pg.goto(B + '#/u/' + sp + '/' + encodeURIComponent(si)); await pg.waitForTimeout(200); ok(!(await pg.$('[data-act=addcalc]')), 'sold unit cannot be added');
  // calculator presets on Arcadia
  await pg.goto(B + '#/u/ar/C-9'); await pg.waitForTimeout(300);
  for (const id of ['ar', 'cash', 'own']) {
    const btn = await pg.$('[data-act=preset][data-id=' + id + ']'); if (!btn) continue;
    await btn.click(); await pg.waitForTimeout(100); const nan = (await pg.textContent('#calc')).match(/NaN|undefined|Infinity/); ok(!nan, 'preset ' + id + ' total ' + await pg.textContent('.sumbox .big b'));
  }
  await pg.click('[data-act=preset][data-id=ar]'); await pg.waitForTimeout(100);
  ok((await pg.textContent('#calc')).includes('после ключей'), 'Arcadia plan has payments after keys');
  await pg.fill('[data-c=disc]', '5000'); await pg.waitForTimeout(100); ok((await pg.textContent('.sumbox')).includes('скидка'), 'discount applied');
  await pg.fill('[data-c=price]', ''); await pg.waitForTimeout(100); ok(!(await pg.textContent('#calc')).match(/NaN|Infinity/), 'empty price no NaN');
  await pg.fill('[data-c=price]', '172000'); await pg.waitForTimeout(100);
  await pg.click('[data-act=addcalc]'); await panel(); ok(true, 'adding from the calculator opens the panel'); await shut();
  await pg.goto(B + '#/u/ne/D-9'); await pg.waitForTimeout(300); await pg.click('[data-act=preset][data-id=neo]').catch(() => {}); await pg.waitForTimeout(100); await pg.click('[data-act=addcalc]'); await pg.waitForTimeout(300); await shut();
  await pg.goto(B + '#/u/de/V-13'); await pg.waitForTimeout(300); await pg.click('[data-act=addcalc]'); await pg.waitForTimeout(300); await shut();
  // offer
  await pg.goto(B + '#/offer'); await panel(); ok((await pg.$$eval('.ku', x => x.length)) === 3, 'offer has 3 units');
  await pg.fill('[data-o=note]', 'Хороший вариант под аренду.'); await panel(); await pg.screenshot({path:OUT + '/a-offer.png'});
  for (const brand of ['cc', 'agent']) {
    await pg.click('[data-act=kp-brand][data-v=' + brand + ']'); await pg.waitForTimeout(300);
    const dl = pg.waitForEvent('download', {timeout:120000}); await pg.click('[data-act=kp-pdf]'); const d = await dl; await d.saveAs(OUT + '/kp-' + brand + '.pdf');
    ok(/^[\x20-\x7e]+\.pdf$/.test(d.suggestedFilename()), 'pdf ' + brand + ' ' + d.suggestedFilename());
  }
  await panel(); await pg.click('[data-act=kp-view]'); await pg.waitForSelector('.pv-p img'); ok(true, 'full-size pages ' + await pg.$$eval('.pv-p img', x => x.length)); await pg.click('[data-act=dclose]');
  // whatsapp on a computer (no «Share» menu): download + wa.me link
  const dl2 = pg.waitForEvent('download', {timeout:120000}); await pg.click('.drw [data-ch=whatsapp]'); await dl2;
  ok(await pg.isVisible('.snd a[href^="https://wa.me/?text="]'), 'whatsapp dialog with wa.me link'); await pg.click('[data-act=dclose]'); await shut();
  // offers list
  await pg.goto(B + '#/offers'); await pg.waitForTimeout(300); const n0 = await pg.$$eval('.oc', x => x.length); ok(n0 === 1, 'saved offers ' + n0);
  await pg.click('[data-act=dup]'); await panel(); await shut(); ok((await pg.$$eval('.oc', x => x.length)) === 2, 'duplicate saved');
  await pg.click('.oc:nth-child(1) [data-act=del]'); await pg.click('.oc:nth-child(1) [data-act=del]'); await pg.waitForTimeout(300); ok((await pg.$$eval('.oc', x => x.length)) === 1, 'delete needs two clicks');
  await pg.click('[data-act=open]'); await panel(); ok((await pg.$$eval('.ku', x => x.length)) === 3, 'open offer');
  await pg.click('[data-act=newkp]'); await pg.waitForTimeout(300); ok((await pg.evaluate(() => location.hash)) === '#/units' && !(await pg.$('.pill')), 'new empty KP');
  // profile + agency logo
  await pg.goto(B + '#/me'); await pg.waitForTimeout(300); await pg.fill('[name=role]', 'Эксперт'); await pg.click('#proff button.gold'); await pg.waitForTimeout(300);
  await pg.setInputFiles('#logof', __dirname + '/../img/dt-icon.png'); await pg.waitForTimeout(800); ok(await pg.isVisible('.lp img'), 'agency logo uploaded');
  // projects + docs + lightbox
  await pg.goto(B + '#/projects'); await pg.waitForTimeout(300); ok((await pg.$$eval('.pcard', x => x.length)) === 10, 'projects list 10');
  for (const p of ['ar', 'de', 'mk', 'o2', 'o1', 'tl', 'sg', 'ne', 'm2', 'g3']) {await pg.goto(B + '#/p/' + p); await pg.waitForTimeout(250); const r = await pg.$$eval('table.ut tbody tr', x => x.length); const txt = await pg.textContent('.main'); ok(r > 0 && !/NaN|undefined/.test(txt), 'project ' + p + ' rows ' + r)}
  await pg.goto(B + '#/p/ar'); await pg.waitForTimeout(300); await pg.click('.mp >> nth=0'); await pg.waitForTimeout(300); ok(await pg.isVisible('#lbimg'), 'lightbox opens'); await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('Escape');
  await pg.goto(B + '#/docs'); await pg.waitForTimeout(300); ok((await pg.textContent('.main')).includes('Google'), 'docs page with Drive link');
  // single unit agent PDF with logo
  await pg.goto(B + '#/u/sg/8'); await pg.waitForTimeout(300); await pg.click('[data-act=addcalc]'); await panel(); await pg.click('[data-act=kp-brand][data-v=agent]'); await pg.waitForTimeout(200);
  const dl3 = pg.waitForEvent('download', {timeout:120000}); await pg.click('[data-act=kp-pdf]'); await (await dl3).saveAs(OUT + '/kp-single-agent.pdf'); ok(true, 'single-unit agent PDF');
  await pg.reload(); await pg.waitForTimeout(600); ok((await pg.$$eval('.ku', x => x.length)) === 1, 'draft and the open panel persist after reload');
  // mobile
  const m = await ctx.newPage(); await m.setViewportSize({width:390, height:844}); await m.goto(B + '#/units'); await m.waitForTimeout(600);
  await m.click('[data-act=menu]'); await m.waitForTimeout(400); ok(await m.evaluate(() => document.querySelector('#side').classList.contains('open')), 'mobile menu opens');
  await m.click('#side nav a[href="#/projects"]'); await m.waitForTimeout(400); ok(!(await m.evaluate(() => document.querySelector('#side').classList.contains('open'))), 'mobile menu closes after navigation');
  for (const r of ['#/units', '#/u/ar/C-9', '#/offer', '#/offers', '#/docs', '#/me', '#/p/ne', '#/projects']) {await m.goto(B + r); await m.waitForTimeout(350); const w = await m.evaluate(() => document.documentElement.scrollWidth); ok(w <= 392, 'mobile width ' + r + ' ' + w)}
  await m.goto(B + '#/units'); await m.waitForTimeout(300); await m.screenshot({path:OUT + '/m-units.png'});
  await m.goto(B + '#/offer'); await m.waitForTimeout(300); await m.screenshot({path:OUT + '/m-offer.png', fullPage:true}); await m.click('.drw header [data-act=kp-close]'); await m.waitForTimeout(400);
  const lp = await ctx.newPage(); await lp.setViewportSize({width:390, height:844}); await lp.evaluate(() => 0); await m.click('[data-act=logout]').catch(() => {});
  await m.goto(B); await m.waitForTimeout(500); const lw = await m.evaluate(() => document.documentElement.scrollWidth); ok(lw <= 392, 'mobile landing width ' + lw); await m.screenshot({path:OUT + '/m-land.png', fullPage:true});
  console.log(errs.join('\n') || 'no console errors'); console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close();
})();
