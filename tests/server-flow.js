// With the server (backend/Code.gs running in Node via tests/mock/server.js): accounts across devices, KP sync, WhatsApp share, admin.
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://localhost:8766/', API = process.env.API || 'http://localhost:8790/', OUT = process.env.OUT || '/tmp/shots';
const ADMIN = (fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8').match(/ADMIN_PASSWORD = '([^']*)'/) || [])[1];
const LOGIN = fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8').match(/ADMIN_LOGIN = '([^']*)'/)[1];
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: '" + API + "'");
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (w = 1440) => {const c = await b.newContext({viewport:{width:w, height:900}, acceptDownloads:true, locale:"ru-RU"}); await c.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'}));
    await c.addInitScript(() => {const mm = window.matchMedia.bind(window); window.matchMedia = q => q === '(pointer:coarse)' ? {matches:true} : mm(q); navigator.canShare = d => !!(d && d.files); navigator.share = async d => {window.__shared = {name:d.files[0].name, text:d.text}}});
    const p = await c.newPage(); p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => {if (m.type() === 'error') errs.push('CE ' + m.text())}); return p};
  const panel = async p => {await p.waitForSelector('#drw.on .drw', {timeout:8000}); await p.waitForTimeout(150); await p.waitForFunction(() => {const e = document.querySelector('.pvb'); return e && !e.classList.contains('busy') && e.querySelectorAll('.pvs img').length}, null, {timeout:60000})};
  const send = async p => {await panel(p); await p.evaluate(() => window.__shared = null); await p.click('.drw [data-ch=whatsapp]'); await p.waitForFunction(() => window.__shared, null, {timeout:60000}); await p.waitForSelector('.snd-ok'); await p.click('[data-act=dclose]')};
  let fails = 0; const ok = (c, m) => {if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + m)};
  const A = await mk(), Bp = await mk(), Ad = await mk();
  // register on device A
  await A.goto(B + '#/register'); await A.waitForTimeout(600);
  ok(!(await A.content()).includes('Пока сервер'), 'no "server not connected" text');
  await A.fill('[name=fn]', 'Aliya'); await A.fill('[name=ln]', 'Almas'); await A.fill('[name=agency]', 'Hub Realty'); await A.fill('[name=city]', 'Алматы'); await A.fill('[name=email]', 'aliya@example.com');
  await A.fill('[name=phone]', '8 775 898 76 77'); await A.fill('[name=pass]', 'pass123'); await A.click('#authf button.gold'); await A.waitForTimeout(1300);
  ok((await A.evaluate(() => location.hash)) === '#/units', 'register via server');
  // duplicate on B
  await Bp.goto(B + '#/register'); await Bp.waitForTimeout(400);
  await Bp.fill('[name=fn]', 'X'); await Bp.fill('[name=ln]', 'Y'); await Bp.fill('[name=agency]', 'Y'); await Bp.fill('[name=email]', 'x@example.com'); await Bp.fill('[name=phone]', '+7 775 898 76 77'); await Bp.fill('[name=pass]', 'zzzzzz'); await Bp.click('#authf button.gold'); await Bp.waitForTimeout(900);
  ok((await Bp.textContent('#autherr')).includes('уже зарегистрирован'), 'duplicate phone rejected: ' + await Bp.textContent('#autherr'));
  // login on B (second device)
  await Bp.goto(B + '#/login'); await Bp.waitForTimeout(400);
  await Bp.fill('[name=phone]', '+77758987677'); await Bp.fill('[name=pass]', 'wrong1'); await Bp.click('#authf button.gold'); await Bp.waitForTimeout(900);
  ok((await Bp.textContent('#autherr')).includes('Неверный пароль'), 'wrong password: ' + await Bp.textContent('#autherr'));
  await Bp.fill('[name=pass]', 'pass123'); await Bp.click('[data-act=eyepass]'); ok((await Bp.getAttribute('[name=pass]', 'type')) === 'text', 'show password toggle'); await Bp.click('#authf button.gold'); await Bp.waitForTimeout(1100);
  ok((await Bp.evaluate(() => location.hash)) === '#/units', 'login on second device');
  const C = await mk(); await C.goto(B + '#/login'); await C.waitForTimeout(300); await C.fill('[name=phone]', '+90 533 000 00 00'); await C.fill('[name=pass]', 'abcdef'); await C.click('#authf button.gold'); await C.waitForTimeout(800); ok((await C.textContent('#autherr')).includes('не найден'), 'unknown phone: ' + await C.textContent('#autherr'));
  // KP on A + WhatsApp share (Web Share with PDF)
  await A.goto(B + '#/u/ar/C-9'); await A.waitForTimeout(500); await A.click('[data-act=preset][data-id=ar]'); await A.click('[data-act=addcalc]'); await send(A);
  const sh = await A.evaluate(() => window.__shared); ok(sh && sh.name.endsWith('.pdf'), 'share PDF ' + (sh && sh.name)); fs.writeFileSync(OUT + '/wa1.txt', sh.text);
  ok(/\*.+\*/.test(sh.text) && sh.text.includes('Arcadia') && sh.text.includes('£') && sh.text.includes('+77758987677'), 'WhatsApp text formatted with project, price, agent phone');
  await A.goto(B + '#/u/ne/D-9'); await A.waitForTimeout(400); await A.click('[data-act=addcalc]'); await panel(A);
  await A.fill('[data-o=note]', 'Объект можно посмотреть на этой неделе.'); await A.waitForTimeout(1000); await send(A); await A.waitForTimeout(1500);
  fs.writeFileSync(OUT + '/wa2.txt', (await A.evaluate(() => window.__shared)).text);
  // KP visible on device B
  await Bp.goto(B + '#/offers'); await Bp.reload(); await Bp.waitForTimeout(1500); ok((await Bp.$$eval('.oc', x => x.length)) >= 1, 'KP synced to second device: ' + await Bp.$$eval('.oc', x => x.length));
  // admin
  await Ad.goto(B + '#/admin'); await Ad.waitForTimeout(400); await Ad.fill('[name=login]', LOGIN); await Ad.fill('[name=key]', 'bad'); await Ad.click('#admf button.gold'); await Ad.waitForTimeout(700); ok((await Ad.textContent('.err')).includes('Неверный'), 'admin wrong password');
  ok((await Ad.inputValue('[name=login]')) === LOGIN && !(await Ad.inputValue('[name=key]')), 'the login stays after a mistake, the password is cleared');
  await Ad.fill('[name=login]', 'nobody'); await Ad.fill('[name=key]', ADMIN); await Ad.click('#admf button.gold'); await Ad.waitForTimeout(700); ok((await Ad.textContent('.err')).includes('Неверный логин'), 'the right password with another login is refused');
  await Ad.fill('[name=login]', ' ' + LOGIN + ' '); await Ad.fill('[name=key]', ADMIN); await Ad.click('#admf button.gold'); await Ad.waitForTimeout(900);
  const t = await Ad.textContent('main'); ok(t.includes('Aliya Almas') && t.includes('aliya@example.com') && t.includes('+77758987677'), 'admin sees agent with phone and email');
  ok((await Ad.textContent('.adm-k div:nth-child(3) b')) !== '0', 'admin KP count ' + await Ad.textContent('.adm-k div:nth-child(3) b'));
  await Ad.screenshot({path:OUT + '/adm-agents.png'});
  await Ad.click('[data-act=atab][data-k=offers]'); await Ad.waitForTimeout(300); ok((await Ad.$$eval('table.adm-t tbody tr', x => x.length)) >= 1, 'admin sees all KP ' + await Ad.$$eval('table.adm-t tbody tr', x => x.length)); await Ad.screenshot({path:OUT + '/adm-offers.png'});
  await Ad.click('[data-act=atab][data-k=sends]'); await Ad.waitForTimeout(300); ok((await Ad.$$eval('.rlog>div', x => x.length)) >= 2, 'admin register of sends ' + await Ad.$$eval('.rlog>div', x => x.length));
  await Ad.click('[data-act=atab][data-k=stats]'); await Ad.waitForTimeout(300); ok((await Ad.textContent('main')).includes('Arcadia'), 'stats tab'); await Ad.screenshot({path:OUT + '/adm-stats.png', fullPage:true});
  await Ad.click('[data-act=atab][data-k=units]'); await Ad.click('[data-act=aproj][data-p=ar]'); await Ad.waitForTimeout(300);
  await Ad.click('[data-act=ast][data-key="ar:C-10"][data-v=s]'); await Ad.waitForTimeout(900);
  await Ad.click('[data-act=ast][data-key="ar:D-9"][data-v=r]').catch(() => {}); await Ad.waitForTimeout(900); await Ad.screenshot({path:OUT + '/adm-units.png'});
  await Bp.goto(B + '#/units'); await Bp.reload(); await Bp.waitForTimeout(1600);
  const st = await Bp.evaluate(() => [CCAPP.UK['ar:C-10'].st, (CCAPP.UK['ar:D-9'] || {}).st]); ok(st[0] === 's', 'agent sees "Продан": ' + st.join(','));
  await Bp.goto(B + '#/u/ar/C-10'); await Bp.waitForTimeout(400); ok(!(await Bp.$('[data-act=addcalc]')), 'sold unit cannot be added to KP');
  await Ad.click('[data-act=ast][data-key="ar:C-10"][data-v=a]'); await Ad.waitForTimeout(900); await Ad.click('[data-act=ast][data-key="ar:D-9"][data-v=a]').catch(() => {}); await Ad.waitForTimeout(900);
  await Bp.reload(); await Bp.waitForTimeout(1600); ok((await Bp.evaluate(() => CCAPP.UK['ar:C-10'].st)) === 'a', 'back to "Свободен"');
  // reset password
  await Ad.click('[data-act=atab][data-k=agents]'); await Ad.waitForTimeout(200); await Ad.click('[data-act=areset]'); await Ad.fill('[name=np]', 'newpass9'); await Ad.click('#resetf button'); await Ad.waitForTimeout(900);
  await Bp.click('[data-act=logout]').catch(() => {}); await Bp.goto(B + '#/login'); await Bp.waitForTimeout(300); await Bp.fill('[name=phone]', '+7 775 898 7677'); await Bp.fill('[name=pass]', 'newpass9'); await Bp.click('#authf button.gold'); await Bp.waitForTimeout(1000);
  ok((await Bp.evaluate(() => location.hash)) === '#/units', 'login with password set by manager');
  // block / unblock
  await Ad.click('[data-act=ablock]'); await Ad.waitForTimeout(900); await A.reload(); await A.waitForTimeout(1600); ok((await A.evaluate(() => location.hash)) === '#/', 'blocked agent signed out');
  const E = await mk(); await E.goto(B + '#/login'); await E.waitForTimeout(300); await E.fill('[name=phone]', '+77758987677'); await E.fill('[name=pass]', 'newpass9'); await E.click('#authf button.gold'); await E.waitForTimeout(900); ok((await E.textContent('#autherr')).length > 0, 'blocked agent cannot log in: ' + await E.textContent('#autherr'));
  await Ad.click('[data-act=ablock]'); await Ad.waitForTimeout(900);
  await E.click('#authf button.gold'); await E.waitForTimeout(1000); ok((await E.evaluate(() => location.hash)) === '#/units', 'unblocked agent logs in');
  // agency logo synced across devices
  await Bp.goto(B + '#/me'); await Bp.waitForTimeout(300); await Bp.setInputFiles('#logof', path.join(__dirname, '..', 'img', 'dt-icon.png')); await Bp.waitForTimeout(1300);
  const D2 = await mk(); await D2.goto(B + '#/login'); await D2.waitForTimeout(300); await D2.fill('[name=phone]', '+77758987677'); await D2.fill('[name=pass]', 'newpass9'); await D2.click('#authf button.gold'); await D2.waitForTimeout(1000);
  ok(await D2.evaluate(() => !!(JSON.parse(localStorage.getItem('dt-me')).logo)), 'agency logo available on another device');
  // delete agent (two clicks)
  const R = await mk(); await R.goto(B + '#/register'); await R.waitForTimeout(400); await R.fill('[name=fn]', 'Test'); await R.fill('[name=ln]', 'Delete'); await R.fill('[name=agency]', 'Z'); await R.fill('[name=email]', 'z@example.com'); await R.fill('[name=phone]', '+90 533 999 88 77'); await R.fill('[name=pass]', 'zzzzzz'); await R.click('#authf button.gold'); await R.waitForTimeout(1200);
  await Ad.click('[data-act=aload]'); await Ad.waitForTimeout(900); const n1 = await Ad.$$eval('table.adm-t tbody tr', x => x.length);
  await Ad.click('tr:has-text("Test Delete") [data-act=adel]'); await Ad.click('tr:has-text("Test Delete") [data-act=adel]'); await Ad.waitForTimeout(1000); ok((await Ad.$$eval('table.adm-t tbody tr', x => x.length)) === n1 - 1, 'delete agent');
  await Ad.setViewportSize({width:390, height:844}); await Ad.waitForTimeout(300); const aw = await Ad.evaluate(() => document.documentElement.scrollWidth); ok(aw <= 392, 'admin mobile width ' + aw); await Ad.screenshot({path:OUT + '/adm-m.png', fullPage:true});
  console.log(errs.join('\n') || 'no console errors'); console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close();
})();
