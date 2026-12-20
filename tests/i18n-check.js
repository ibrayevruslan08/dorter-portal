// Every language: no Russian left on the main screens, no horizontal overflow (desktop and phone),
// PDF preview pages and WhatsApp text saved to OUT for review. Needs the static server (BASE) and the mock API (API).
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://localhost:8766/', API = process.env.API || 'http://localhost:8790/', OUT = process.env.OUT || '/tmp/shots/i18n';
const LANGS = (process.env.LANGS || 'en,tr,pl,de').split(',');
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: '" + API + "'");
fs.mkdirSync(OUT, {recursive:true});
const CYR = /[А-Яа-яЁё]/;
(async () => {
  const b = await chromium.launch(); let fails = 0; const errs = [];
  const ok = (c, m) => {if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + m)};
  for (const L of LANGS) {
    const c = await b.newContext({viewport:{width:1440, height:900}});
    await c.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'}));
    await c.addInitScript(l => {if (!sessionStorage.getItem('init')) {sessionStorage.setItem('init', 1); localStorage.setItem('dt-lang', l)} navigator.canShare = d => !!(d && d.files); navigator.share = async d => {window.__shared = d.text}}, L);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(L + ' PE ' + e.message)); p.on('console', m => {if (m.type() === 'error') errs.push(L + ' CE ' + m.text())});
    const leftover = () => p.evaluate(() => {const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) {const n = w.currentNode, el = n.parentElement; if (/[А-Яа-яЁё]/.test(n.nodeValue) && !el.closest('[data-notr],script,style,textarea') && el.offsetParent !== null) out.push(n.nodeValue.trim())} document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e => ['placeholder', 'title', 'aria-label'].forEach(a => {const v = e.getAttribute(a); if (v && /[А-Яа-яЁё]/.test(v) && !e.closest('[data-notr]')) out.push(a + ': ' + v)})); return out});
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth);
    const shot = async (n, full) => p.screenshot({path:`${OUT}/${L}-${n}.png`, fullPage:!!full});
    const check = async n => {const l = await leftover(); ok(!l.length, `${L} ${n}: no Russian${l.length ? ' — ' + l.slice(0, 5).join(' | ') : ''}`)};
    await p.goto(B + '#/'); await p.waitForTimeout(500); await check('landing'); await shot('landing');
    await p.goto(B + '#/register'); await p.waitForTimeout(400); await check('register'); await shot('register');
    await p.fill('[name=fn]', 'Anna'); await p.fill('[name=ln]', 'Test'); await p.fill('[name=agency]', 'Sun Realty'); await p.fill('[name=email]', 'a@example.com'); await p.fill('[name=phone]', '+48 600 ' + String(Date.now()).slice(-6)); await p.fill('[name=pass]', 'pass12'); await p.click('#authf button.gold'); await p.waitForTimeout(1200);
    for (const [h, n] of [['#/units', 'units'], ['#/u/ar/C-9', 'unit'], ['#/projects', 'projects'], ['#/p/ne', 'project'], ['#/docs', 'docs'], ['#/me', 'me']]) {await p.goto(B + h); await p.waitForTimeout(500); await check(n); ok(await wide() <= 1440, `${L} ${n} width`); await shot(n, n === 'unit')}
    await p.goto(B + '#/u/ar/C-9'); await p.waitForTimeout(400); await p.click('[data-act=addcalc]'); await p.goto(B + '#/u/de/V-13'); await p.waitForTimeout(400); await p.click('[data-act=addcalc]');
    await p.goto(B + '#/offer'); await p.waitForTimeout(500); ok((await p.$eval('[data-act=kplang][aria-pressed=true]', e => e.dataset.l)) === L, `${L} offer language follows the interface`); await check('offer'); await shot('offer', true);
    await p.click('[data-act=preview]'); await p.waitForSelector('#pvp img', {timeout:90000}); await p.waitForTimeout(400);
    const pages = await p.$$eval('#pvp img', x => x.map(i => i.src)); pages.forEach((src, i) => fs.writeFileSync(`${OUT}/${L}-pdf-${i + 1}.jpg`, Buffer.from(src.split(',')[1], 'base64')));
    ok(pages.length >= 6, `${L} PDF pages ${pages.length}`);
    const miss = await p.evaluate(() => CCI18N.missing()); ok(!miss.length, `${L} nothing untranslated in PDF and pages${miss.length ? ' — ' + miss.slice(0, 5).join(' | ') : ''}`);
    await p.click('[data-act=dclose]'); await p.evaluate(() => window.__shared = null); await p.click('[data-act=wa]'); await p.waitForFunction(() => window.__shared, null, {timeout:90000});
    const wa = await p.evaluate(() => window.__shared); fs.writeFileSync(`${OUT}/${L}-wa.txt`, wa); ok(!CYR.test(wa.replace(/Anna|Test|Sun Realty/g, '')), `${L} WhatsApp text has no Russian`);
    await p.setViewportSize({width:390, height:844}); for (const h of ['#/units', '#/u/ar/C-9', '#/offer']) {await p.goto(B + h); await p.waitForTimeout(500); ok(await wide() <= 392, `${L} phone ${h} width ${await wide()}`)} await shot('m-unit', true);
    // switch back to Russian from the sidebar
    await p.setViewportSize({width:1440, height:900}); await p.goto(B + '#/units'); await p.waitForTimeout(400); await p.click('.side-l [data-l=ru]'); await p.waitForTimeout(400);
    ok(CYR.test(await p.textContent('.vh h1')), `${L} → ru switch back works`);
    await c.close();
  }
  console.log(errs.join('\n') || 'no console errors'); console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close();
})();
