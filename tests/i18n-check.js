// Every language: no Russian left on the main screens, no horizontal overflow (desktop and phone),
// PDF preview pages and WhatsApp text saved to OUT for review. Needs the static server (BASE) and the mock API (API).
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://localhost:8766/', API = process.env.API || 'http://localhost:8790/', OUT = process.env.OUT || '/tmp/shots/i18n';
const LANGS = (process.env.LANGS || 'en,tr,pl,de').split(',');
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: '" + API + "'");
const GS = fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8'), ADMIN = /function adminPass_/.test(GS) ? 'mock-admin-pass' : GS.match(/ADMIN_PASSWORD = '([^']*)'/)[1];
const LOGIN = GS.match(/ADMIN_LOGIN = '([^']*)'/)[1];
fs.mkdirSync(OUT, {recursive:true});
const CYR = /[А-Яа-яЁё]/;
(async () => {
  const b = await chromium.launch(); let fails = 0; const errs = [];
  const ok = (c, m) => {if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + m)};
  for (const L of LANGS) {
    const c = await b.newContext({viewport:{width:1440, height:900}});
    await c.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'}));
    await c.addInitScript(l => {if (!sessionStorage.getItem('init')) {sessionStorage.setItem('init', 1); localStorage.setItem('dt-lang', l)} const mm = window.matchMedia.bind(window); window.matchMedia = q => q === '(pointer:coarse)' ? {matches:!window.__pc} : mm(q); navigator.canShare = d => !!(d && d.files); navigator.share = async d => {window.__shared = d.text}}, L);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(L + ' PE ' + e.message)); p.on('console', m => {if (m.type() === 'error') errs.push(L + ' CE ' + m.text())});
    const leftover = () => p.evaluate(() => {const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) {const n = w.currentNode, el = n.parentElement; if (/[А-Яа-яЁё]/.test(n.nodeValue) && !el.closest('[data-notr],script,style,textarea') && el.offsetParent !== null) out.push(n.nodeValue.trim())} document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e => ['placeholder', 'title', 'aria-label'].forEach(a => {const v = e.getAttribute(a); if (v && /[А-Яа-яЁё]/.test(v) && !e.closest('[data-notr]')) out.push(a + ': ' + v)})); return out});
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth);
    const shot = async (n, full) => p.screenshot({path:`${OUT}/${L}-${n}.png`, fullPage:!!full});
    const ready = async () => {await p.waitForSelector('#drw.on .drw', {timeout:8000}); await p.waitForTimeout(150); await p.waitForFunction(() => {const e = document.querySelector('.pvb'); return e && !e.classList.contains('busy') && e.querySelectorAll('.pvs img').length}, null, {timeout:90000})};
    const check = async n => {const l = await leftover(); ok(!l.length, `${L} ${n}: no Russian${l.length ? ' — ' + l.slice(0, 5).join(' | ') : ''}`)};
    await p.goto(B + '#/'); await p.waitForTimeout(500); await check('landing'); await shot('landing');
    await p.goto(B + '#/register'); await p.waitForTimeout(400); await check('register'); await shot('register');
    await p.fill('[name=fn]', 'Anna'); await p.fill('[name=ln]', 'Test'); await p.fill('[name=agency]', 'Sun Realty'); await p.fill('[name=email]', 'a@example.com'); await p.fill('[name=phone]', '+48 600 ' + String(Date.now()).slice(-6)); await p.fill('[name=pass]', 'pass12'); await p.click('#authf button.gold'); await p.waitForTimeout(1200);
    for (const [h, n] of [['#/units', 'units'], ['#/u/ar/C-9', 'unit'], ['#/projects', 'projects'], ['#/p/ne', 'project'], ['#/docs', 'docs'], ['#/me', 'me']]) {await p.goto(B + h); await p.waitForTimeout(500); await check(n); ok(await wide() <= 1440, `${L} ${n} width`); await shot(n, n === 'unit')}
    await p.goto(B + '#/u/ar/C-9'); await p.waitForTimeout(400); await p.click('[data-act=addcalc]'); await p.waitForTimeout(300); await p.click('.ku .lnk'); await p.waitForTimeout(400); await check('unit in the offer'); await p.goto(B + '#/u/de/V-13'); await p.waitForTimeout(400); await p.click('[data-act=addcalc]');
    await p.goto(B + '#/offer'); await p.waitForTimeout(500); ok((await p.$eval('[data-act=kplang][aria-pressed=true]', e => e.dataset.l)) === L, `${L} offer language follows the interface`); await check('offer'); await shot('offer', true);
    await p.click('[data-act=kp-edit]'); await p.waitForTimeout(100); await check('contacts'); await p.click('[data-act=kp-edit]');
    await ready(); await p.click('[data-act=kp-view]'); await p.waitForSelector('.pv-p img'); await check('full-size pages');
    const pages = await p.$$eval('.pv-p img', x => Promise.all(x.map(async i => {const b = await (await fetch(i.src)).blob(); return new Promise(r => {const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b)})}))); pages.forEach((src, i) => fs.writeFileSync(`${OUT}/${L}-pdf-${i + 1}.jpg`, Buffer.from(src.split(',')[1], 'base64')));
    ok(pages.length >= 6, `${L} PDF pages ${pages.length}`);
    const miss = await p.evaluate(() => CCI18N.missing()); ok(!miss.length, `${L} nothing untranslated in PDF and pages${miss.length ? ' — ' + miss.slice(0, 5).join(' | ') : ''}`);
    await p.click('[data-act=dclose]'); await p.evaluate(() => window.__shared = null); await p.click('.drw [data-ch=whatsapp]'); await p.waitForFunction(() => window.__shared, null, {timeout:90000}); await p.waitForSelector('.snd-ok'); await check('sent'); await shot('sent'); await p.click('[data-act=dclose]');
    const wa = await p.evaluate(() => window.__shared); fs.writeFileSync(`${OUT}/${L}-wa.txt`, wa); ok(!CYR.test(wa.replace(/Anna|Test|Sun Realty/g, '')), `${L} WhatsApp text has no Russian`);
    // on a computer: steps with a link for every app
    await p.evaluate(() => {window.__pc = true; navigator.canShare = () => false}); for (const ch of ['telegram', 'viber', 'email', 'other']) {await p.click(`.drw [data-ch=${ch}]`); await p.waitForSelector('.snd-l'); await p.waitForTimeout(200); await check('send ' + ch); if (ch === 'telegram') await shot('send'); await p.click('[data-act=dclose]')}
    if (await p.$('[data-kp=mine]')) {await p.click('.sw:has([data-kp=mine])'); await p.waitForTimeout(300); await ready(); await check('developer contacts only')} const m2 = await p.evaluate(() => CCI18N.missing()); ok(!m2.length, `${L} nothing untranslated in the panel${m2.length ? ' — ' + m2.slice(0, 5).join(' | ') : ''}`);
    await p.goto(B + '#/offers'); await p.waitForTimeout(300); if (await p.$('.drw header [data-act=kp-close]')) {await p.click('.drw header [data-act=kp-close]'); await p.waitForTimeout(400)} await check('my offers');
    await p.goto(B + '#/admin'); await p.fill('[name=login]', LOGIN); await p.fill('[name=key]', ADMIN); await p.click('#admf button.gold'); await p.waitForSelector('.adm-t'); await p.click('[data-act=atab][data-k=sends]'); await p.waitForTimeout(200); await check('register'); await shot('register', true);
    await p.setViewportSize({width:390, height:844}); for (const h of ['#/units', '#/u/ar/C-9', '#/offer']) {await p.goto(B + h); await p.waitForTimeout(500); ok(await wide() <= 392, `${L} phone ${h} width ${await wide()}`)} await shot('m-unit', true);
    // switch back to Russian from the sidebar
    await p.setViewportSize({width:1440, height:900}); await p.goto(B + '#/units'); await p.waitForTimeout(400); await p.click('.side-l [data-l=ru]'); await p.waitForTimeout(400);
    ok(CYR.test(await p.textContent('.vh h1')), `${L} → ru switch back works`);
    await c.close();
  }
  console.log(errs.join('\n') || 'no console errors'); console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close();
})();
