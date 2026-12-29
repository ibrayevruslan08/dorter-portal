// The offer panel (kp.js) on a computer and on a phone, with the server (backend/Code.gs via tests/mock/server.js):
// adding opens the panel, everything saves itself, switches and logo change the PDF, sending to every app, the register.
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://localhost:8766/', API = process.env.API || 'http://localhost:8790/', OUT = process.env.OUT || '/tmp/shots';
const GS = fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8'), ADMIN = /function adminPass_/.test(GS) ? 'mock-admin-pass' : GS.match(/ADMIN_PASSWORD = '([^']*)'/)[1];
const LOGIN = GS.match(/ADMIN_LOGIN = '([^']*)'/)[1];
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: '" + API + "'");
const DEVTEL = /phones: *\[ *\[/.test(data); // the developer's own phone in data.js
fs.mkdirSync(OUT, {recursive:true});
const PILL = '.pill:visible, .kpbox [data-act=kp-open]:visible >> nth=0'; // a portal may show the offer in its own box beside the catalogue
let fails = 0;
async function run(b, T){
  const phone = T === 'phone', errs = [], ok = (c, m) => {if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + T + ': ' + m)};
  const c = await b.newContext({viewport:phone ? {width:390, height:844} : {width:1440, height:900}, isMobile:phone, hasTouch:phone, acceptDownloads:true, locale:'ru-RU'}); await c.grantPermissions(['clipboard-read', 'clipboard-write']);
  await c.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'})); await c.route(/accounts\.google/, r => r.abort()); await c.route(/currency-api/, r => r.fulfill({json:{date:'2026-12-23', gbp:{eur:1.19, usd:1.27, try:65, kzt:590}}}));
  await c.route(/wa\.me|t\.me|whatsapp\.com|web\.telegram|mail\.google/, r => r.fulfill({body:'app', contentType:'text/html'}));
  /* a phone with the «Share» menu: window.__menu says what the person does in it */
  if (phone) await c.addInitScript(() => {navigator.canShare = d => !!(d && d.files); navigator.share = d => {if (window.__menu === 'cancel') return Promise.reject(new DOMException('x', 'AbortError')); if (window.__menu === 'late') {window.__menu = ''; return Promise.reject(new DOMException('x', 'NotAllowedError'))} if (window.__menu === 'broken') return Promise.reject(new DOMException('x', 'DataError')); window.__shared = {name:d.files[0].name, size:d.files[0].size, text:d.text, title:d.title}; return Promise.resolve()}});
  const p = await c.newPage(); p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => {if (m.type() === 'error') errs.push('CE ' + m.text())});
  const calls = []; p.on('request', r => {if (r.url().startsWith(API) && r.method() === 'POST') try {calls.push(JSON.parse(r.postData()))} catch (e) {}});
  const wait = ms => p.waitForTimeout(ms), hash = () => p.evaluate(() => location.hash), shot = n => p.screenshot({path:`${OUT}/kp-${T}-${n}.png`});
  const me = '+90533' + (phone ? '1' : '2') + String(Date.now()).slice(-6), ls = k => p.evaluate(k => JSON.parse(localStorage.getItem(k)), 'dt-' + k + '-' + me);
  const idle = () => p.waitForFunction(() => {const e = document.querySelector('.pvb'); return e && !e.classList.contains('busy') && e.querySelectorAll('.pvs img').length}, null, {timeout:40000}), pages = async () => {await wait(150); await idle(); return p.$$eval('.pvs img', x => x.length)};
  const open = () => p.evaluate(() => document.querySelector('#drw').classList.contains('on')), narrow = async n => ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll: ' + n);
  const close = async () => {await p.click('.drw header [data-act=kp-close]'); await wait(450)}, sent = ch => calls.filter(x => x.action === 'logSend' && x.send.channel === ch);

  await p.goto(B + '#/register'); await wait(500);
  for (const [k, v] of Object.entries({fn:'Анна', ln:'Ким', agency:'Sun Realty', email:'anna@example.com', phone:me, pass:'secret12'})) await p.fill(`[name=${k}]`, v);
  await p.click('#authf button.gold'); await p.waitForSelector('.uc, [data-f=view]'); await wait(700); if (await p.$('[data-f=view]')) await p.click('[data-f=view] [data-v=cards]'); await p.waitForSelector('.uc');
  await p.goto(B + '#/offer'); await wait(400); ok(await hash() === '#/units' && !(await p.$('.drw')), 'empty offer leads to the catalogue');
  // a unit without a list price: the agent types the price in the panel
  const price = async () => {for (const e of await p.$$('.drw [data-kprice]')) if (!(await e.inputValue())) {await e.fill('155000'); await e.press('Tab'); await wait(200); return}};
  const add = async n => {await p.click(`.uc [data-act=add] >> nth=${n}`); await wait(400); await price()};
  // adding opens the panel, the offer saves itself
  await p.click('.uc [data-act=add] >> nth=0'); await wait(400); ok(await open(), 'adding opens the panel');
  if (await p.$('.drw [data-kprice]')) {
    ok(await p.isVisible('.pv-no'), 'no price yet: no PDF'); await shot('price'); await narrow('price'); await p.click('.drw [data-ch=whatsapp]'); await wait(200); await p.click('[data-act=kp-pdf]'); await p.click('[data-act=kp-copy]'); await wait(300);
    ok(!(await p.$('.sndd[open]')) && !calls.some(x => x.action === 'logSend') && await p.evaluate(() => document.activeElement.dataset.kprice), 'nothing is sent without a price'); await price(); ok((await ls('draft')).items[0].price === 155000, 'the price is saved');
  }
  ok((await ls('offers')).length === 1, 'the offer is in «Мои КП» without a button'); const all = await pages(); ok(all >= 5, 'live PDF pages ' + all); await shot('panel'); await narrow('panel');
  await wait(3600); ok(calls.some(x => x.action === 'saveOffer'), 'and on the server');
  // switches
  await p.click('.sw:has([data-kp=project])'); ok((await pages()) < all, 'switch off: fewer pages'); ok((await ls('offers'))[0].show.project === false, 'the switch is saved');
  await p.click('.sw:has([data-kp=extras])'); await wait(400); ok(!(await p.$('.drw .kx')), 'extra costs off');
  await p.click('.sw:has([data-kp=extras])'); await wait(400); if (await p.$('.kx [data-ex=lawyer]')) {await p.fill('.kx [data-ex=lawyer]', '2500'); await p.press('.kx [data-ex=lawyer]', 'Tab'); await wait(200); ok((await ls('draft')).lawyer === 2500 && await open(), 'lawyer fee from the panel');} else ok(/£/.test(await p.textContent('.drw .kx-t')), 'extra costs on');
  // logo and contacts
  if (DEVTEL) {await p.click('.sw:has([data-kp=mine])'); await wait(400); ok((await ls('draft')).mine === false && !(await p.$('[data-act=kp-edit]')), 'only the developer’s contacts'); await pages()}
  else ok(!(await p.$('[data-kp=mine]')) && await p.isVisible('[data-act=kp-edit]'), 'the developer has no phone: the agent’s contacts are always in the offer');
  await p.click('[data-act=kp-brand][data-v=agent]'); await wait(200); ok(await p.getAttribute('[data-act=kp-brand][data-v=agent]', 'aria-checked') === 'true' && !(await p.$('[data-kp=mine]')), 'agency logo');
  await p.click('[data-act=kp-edit]'); await p.fill('[data-kpme=phone]', '+7 701 111 22 33'); await p.press('[data-kpme=phone]', 'Tab'); await p.setInputFiles('.drw #logof', path.join(__dirname, '..', 'img', 'dt-icon.png')); await wait(900);
  ok(await p.isVisible('.wh-l img[src^="data:"]'), 'agency logo uploaded in the panel'); await p.click('[data-act=kp-edit]'); ok((await p.textContent('.who')).includes('701 111 22 33'), 'own phone for the offer');
  // currency and comment
  await p.click('[data-fxc=KZT]'); await wait(300); ok(/₸/.test(await p.textContent('.ktot')), 'tenge: ' + (await p.textContent('.ktot b'))); await p.fill('[data-o=note]', 'Цена держится неделю'); await pages(); await shot('panel-2');
  // copy
  await p.click('[data-act=kp-copy]'); await wait(300); const t0 = await p.evaluate(() => navigator.clipboard.readText()); ok(t0.includes('701 111') && !/Dörter Construction/.test(t0) && t0.includes('₸') && t0.includes('держится'), 'text: own phone, tenge, comment, no developer');
  // «Back» closes the panel, the pill opens it, a link inside leads to the unit
  await p.goBack(); await wait(500); ok(!(await open()) && await hash() === '#/units' && await p.isVisible(PILL), '«Back» closes the panel and stays in the catalogue'); await narrow('catalogue'); await shot('pill');
  await p.click(PILL); await wait(400); ok(await open(), 'the pill opens it'); await p.click('.ku .lnk'); await p.waitForSelector('.incalc'); ok(!(await open()), 'link to the unit closes the panel');
  await p.fill('[data-c=disc]', '4000'); await wait(200); ok((await ls('offers'))[0].items[0].plan.disc === 4000, 'a change in the calculator is in the offer at once'); ok(!(await p.textContent('#calc')).includes('Обновить'), 'no «Обновить в КП»'); await narrow('unit');
  await p.click('.calc-a [data-act=kp-open]'); await wait(400); await pages(); await shot('unit');
  await p.reload(); await wait(900); ok(await open(), 'the panel survives a reload'); await pages();
  // sending
  if (phone) {
    await p.evaluate(() => window.__menu = 'cancel'); await p.click('.drw [data-ch=whatsapp]'); await wait(300); ok(!sent('whatsapp').length && !(await ls('draft')).sent?.some(s => s.ch === 'whatsapp'), 'cancelled in the menu: nothing is recorded');
    await p.evaluate(() => window.__menu = ''); await p.click('.drw [data-ch=whatsapp]'); await p.waitForSelector('.snd-ok'); const s = await p.evaluate(() => window.__shared); ok(s.name.endsWith('.pdf') && s.size > 1e5 && s.text.includes('701 111'), 'one tap: PDF and text go to the «Share» menu'); await shot('done');
    await p.click('[data-act=dclose]'); await p.fill('[data-o=note]', 'Новый текст'); await p.evaluate(() => window.__menu = 'late'); await p.click('.drw [data-ch=email]'); await p.waitForSelector('[data-act=kp-share]:not([disabled])', {timeout:40000}); await wait(100); await shot('share'); await narrow('send dialog');
    await p.click('[data-act=kp-share]'); await wait(300); if (!(await p.$('.snd-ok'))) await p.click('[data-act=kp-share]'); await p.waitForSelector('.snd-ok'); const m = await p.evaluate(() => window.__shared); ok(!m.text.includes('*') && /Коммерческое/.test(m.title), 'email: subject and text without asterisks');
    await p.click('[data-act=dclose]'); await p.evaluate(() => window.__menu = 'broken'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('.drw [data-ch=telegram]')]); await p.waitForSelector('[data-act=kp-link]'); ok(/\.pdf$/.test(d.suggestedFilename()), 'no «Share» menu: PDF is downloaded and the link is shown'); await shot('links');
    await Promise.all([c.waitForEvent('page'), p.click('[data-act=kp-link]')]); await p.waitForSelector('.snd-ok'); await p.click('[data-act=dclose]');
  } else {
    for (const [ch, re] of [['whatsapp', /^https:\/\/(wa\.me\/\?|web\.whatsapp\.com\/send\?)text=/], ['telegram', /^https:\/\/(t\.me\/share\/url\?url=https%3A%2F%2Fwa\.me%2F77011112233&text=|web\.telegram\.org\/k\/#\?tgaddr=)/], ['email', /^https:\/\/mail\.google\.com\/mail\/\?view=cm.*su=.*body=/]]) {
      const [d] = await Promise.all([p.waitForEvent('download', {timeout:40000}), p.click(`.drw [data-ch=${ch}]`)]); await p.waitForSelector('.snd .btn.go[data-act=kp-link]'); const h = await p.getAttribute('.snd .btn.go[data-act=kp-link]', 'href'); ok(re.test(h) && /\.pdf$/.test(d.suggestedFilename()), ch + ': PDF downloads, link with the text'); if (ch !== 'email') await shot('send-' + ch); else ok((await p.getAttribute('.snd a.lnk', 'href')).startsWith('mailto:?subject='), 'any other mail program');
      await Promise.all([c.waitForEvent('page'), p.click('.snd .btn.go[data-act=kp-link]')]); await p.waitForSelector('.snd-ok'); if (ch === 'whatsapp') await shot('done'); await p.click('[data-act=dclose]'); await wait(200);
    }
    await p.click('.drw [data-ch=viber]'); await p.waitForSelector('[data-act=kp-link]'); ok((await p.getAttribute('[data-act=kp-link]', 'href')).startsWith('viber://forward?text='), 'viber link'); await p.click('[data-act=dclose]');
    await p.click('.drw [data-ch=other]'); await p.waitForSelector('[data-act=kp-textgo]:not([disabled])'); await p.click('[data-act=kp-textgo]'); await p.waitForSelector('.snd-ok'); await p.click('[data-act=dclose]');
  }
  const [d1] = await Promise.all([p.waitForEvent('download', {timeout:40000}), p.click('[data-act=kp-pdf]')]); await d1.saveAs(`${OUT}/kp-${T}.pdf`); ok(fs.readFileSync(`${OUT}/kp-${T}.pdf`).subarray(0, 5).toString() === '%PDF-', 'PDF: ' + d1.suggestedFilename());
  await wait(3500); const q = await ls('kp-queue'); ok(!q.sends.length && !Object.keys(q.offers).length, 'everything reached the server'); ok(sent('whatsapp').length === 1 && sent('copy').length === 1 && sent('pdf').length === 1 && sent('telegram').length === 1, 'each send once: ' + calls.filter(x => x.action === 'logSend').map(x => x.send.channel).join(', '));
  // a sent offer stays as the client saw it
  await close(); await p.goto(B + '#/units'); await wait(400); await add(3); const dr = await ls('draft'), of = await ls('offers'); ok(dr.items.length === 1 && of.length === 2 && of[1].status === 'sent', 'after a send the next unit starts a new offer'); ok(dr.brand === 'agent' && dr.cur === 'KZT' && dr.show.project === false && !dr.note, 'the last choices are remembered, the comment is not');
  await p.click('.drw [data-act=kp-rm]'); await wait(400); ok(!(await open()) && (await ls('offers')).length === 1, 'removing the last unit removes the unsent offer');
  await p.goto(B + '#/offers'); await wait(400); const tx = await p.textContent('.olist'); ok(/отправлено: .*\d\d:\d\d/.test(tx), '«Мои КП» shows where and when: ' + (await p.textContent('.oc small'))); await narrow('my offers'); await shot('offers');
  await p.click('[data-act=open]'); await wait(400); ok(await open(), '«Открыть» opens the panel'); await p.click('[data-act=kp-more]'); await wait(500); ok(await hash() === '#/units' && !(await open()), '«Добавить ещё юнит» leads to the catalogue'); await add(4); ok((await ls('offers')).length === 1 && (await ls('draft')).items.length === 2, 'an offer opened from the list takes a second unit'); ok((await pages()) > 5, 'PDF of two units'); await shot('two');
  await p.click('.drw [data-act=newkp]'); await wait(500); ok(!(await ls('draft')).items.length && !(await p.$('.pill')), 'new offer');
  await p.goto(B + '#/offers'); await wait(300); await p.click('[data-act=dup]'); await wait(400); ok((await ls('offers')).length === 2 && !(await ls('draft')).sent, 'a copy is a new unsent offer'); await close();
  await p.click('.oc:nth-child(1) [data-act=del]'); await p.click('.oc:nth-child(1) [data-act=del]'); await wait(1200); ok((await ls('offers')).length === 1 && calls.some(x => x.action === 'deleteOffer'), 'delete needs two clicks and reaches the server'); await p.reload(); await wait(1500); ok((await p.$$eval('.oc', x => x.length)) === 1, 'a deleted offer does not come back');
  // without a connection
  await c.route(API + '**', r => r.abort()); await p.goto(B + '#/units'); await wait(300); await add(1); await p.click('[data-act=kp-copy]'); await wait(1500); ok((await ls('kp-queue')).sends.length === 1, 'offline: the send waits in the browser'); const n0 = sent('copy').length;
  await c.unroute(API + '**'); await p.reload(); await wait(4500); ok(!(await ls('kp-queue')).sends.length && sent('copy').length > n0, 'and goes to the register later');
  const bad = errs.filter(e => !/ERR_FAILED|ERR_TUNNEL|net::/.test(e)); ok(!bad.length, 'no console errors ' + bad.slice(0, 3).join(' | ')); await c.close();
}
(async () => {
  const b = await chromium.launch(); await Promise.all((process.env.ONLY || 'computer,phone').split(',').map(t => run(b, t)));
  const ok = (c, m) => {if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' register: ' + m)};
  if (process.env.ONLY) {await b.close(); process.exit(fails ? 1 : 0)}
  const c = await b.newContext({viewport:{width:1440, height:900}, locale:'ru-RU'}); await c.grantPermissions(['clipboard-read', 'clipboard-write']); await c.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'}));
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); const wait = ms => p.waitForTimeout(ms);
  await p.goto(B + '#/admin'); await p.fill('[name=login]', LOGIN); await p.fill('[name=key]', ADMIN); await p.click('#admf button.gold'); await p.waitForSelector('.adm-t'); await p.click('[data-act=atab][data-k=sends]'); await p.waitForSelector('.regv');
  const n = await p.$$eval('.rlog>div', x => x.length), t = await p.textContent('.regv'); ok(n >= 10 && t.includes('Анна Ким') && t.includes('Telegram') && t.includes('логотип агентства') && t.includes('телефон') && t.includes('компьютер'), 'sends of both agents: ' + n); await p.screenshot({path:OUT + '/kp-register.png', fullPage:true});
  await p.fill('[data-kpreg=q]', 'nobody'); await wait(150); ok((await p.textContent('.rlog')).includes('Ничего') && await p.evaluate(() => document.activeElement.dataset.kpreg === 'q'), 'search'); await p.fill('[data-kpreg=q]', '');
  if (await p.$('[data-kpreg=p]')) {const per = []; for (const v of await p.$$eval('[data-kpreg=p] option', x => x.map(o => o.value).filter(v => v !== 'all'))) {await p.selectOption('[data-kpreg=p]', v); await wait(120); per.push(await p.$$eval('.rlog>div', x => x.length))} ok(per.some(x => x) && per.every(x => x <= n) && (per.length === 1 || per.some(x => x < n)), 'project filter: ' + per); await p.selectOption('[data-kpreg=p]', 'all')} else ok(await p.evaluate(() => new Set(Object.values(window[Object.keys(window).find(k => /^[A-Z]+APP$/.test(k))].UK).map(u => u.pid)).size === 1), 'one project: no project filter');
  await p.click('[data-act=kp-reg][data-v="7"]'); await wait(150); ok(await p.getAttribute('[data-act=kp-reg][data-v="7"]', 'aria-pressed') === 'true', 'period');
  await p.click('[data-act=kp-report]'); await wait(200); const r = await p.evaluate(() => navigator.clipboard.readText()); fs.writeFileSync(OUT + '/kp-report.txt', r); ok(/за 7 дней/.test(r) && /По каналам/.test(r) && r.includes('Анна Ким'), 'report for the developer'); await p.click('[data-act=kp-table]'); await wait(200); ok((await p.evaluate(() => navigator.clipboard.readText())).split('\n').length === n + 1, 'table');
  await p.setViewportSize({width:390, height:844}); await wait(200); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone width'); await p.screenshot({path:OUT + '/kp-register-phone.png', fullPage:true}); ok(!errs.length, 'no errors ' + errs.join('|'));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => {console.log('CRASH ' + e.message.slice(0, 700)); process.exit(1)});
