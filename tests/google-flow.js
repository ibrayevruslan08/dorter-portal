// Sign in with Google in the browser. Google's own script is replaced by a stand-in button; tokens come from tests/mock/server.js.
// Run: GOOGLE_CLIENT_ID=123-abc.apps.googleusercontent.com node tests/mock/server.js backend/Code.gs 8791, the static server on BASE, then node tests/google-flow.js
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://localhost:8766/', API = process.env.API || 'http://localhost:8791/', OUT = process.env.OUT || '/tmp/shots';
fs.mkdirSync(OUT, {recursive:true});
const GS = fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8'), ADMIN = /function adminPass_/.test(GS) ? 'mock-admin-pass' : GS.match(/ADMIN_PASSWORD = '([^']*)'/)[1];
const LOGIN = GS.match(/ADMIN_LOGIN = '([^']*)'/)[1];
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: '" + API + "'");
const GSI = `window.google = {accounts:{id:{initialize(c){window.__gsi = c}, renderButton(el, o){el.innerHTML = ''; const b = document.createElement('button'); b.type = 'button'; b.className = 'fakeg'; b.style.width = o.width + 'px'; b.textContent = 'Google ' + o.locale; b.onclick = async () => window.__gsi.callback({credential:await (await fetch('${API}idtoken?' + new URLSearchParams(window.__who))).text()}); el.append(b)}}}}`;
(async () => {
  const b = await chromium.launch(); const errs = []; let fails = 0; const ok = (c, m) => {if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + m)};
  const mk = async (who, o = {}) => {
    const c = await b.newContext({viewport:{width:o.w || 1440, height:900}, locale:'ru-RU', userAgent:o.ua}); await c.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'}));
    await c.route('https://accounts.google.com/gsi/client', r => o.noGsi ? r.abort() : r.fulfill({body:GSI, contentType:'application/javascript'}));
    await c.addInitScript(([w, l]) => {window.__who = w; if (l && !localStorage.getItem('dt-lang')) localStorage.setItem('dt-lang', l)}, [who, o.lang]);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('PE ' + e.message)); return p;
  };
  const hash = p => p.evaluate(() => location.hash), vis = (p, s) => p.locator(s).isVisible(), wait = (p, h = '#/units') => p.waitForFunction(x => location.hash === x, h, {timeout:5000}).then(() => true, () => false);
  const submit = p => p.click('#authf button.gold'), open = async (p, h = '#/login') => {await p.goto(B + h); await p.waitForSelector('#authf')};
  const aliya = {sub:'501', email:'aliya@gmail.com', given_name:'Алия', family_name:'Алмас'}, petr = {sub:'502', email:'petr@gmail.com', given_name:'Petr', family_name:'P'};

  // new agent
  const A = await mk(aliya); await open(A); await A.waitForSelector('.fakeg'); ok(await vis(A, '[name=phone]') && await vis(A, '[name=pass]'), 'Google button above the usual phone and password form');
  await A.screenshot({path:OUT + '/g-login.png'}); await A.click('.fakeg'); await A.waitForSelector('[data-mode=greg]');
  ok(await A.inputValue('[name=fn]') === 'Алия' && await A.inputValue('[name=ln]') === 'Алмас' && (await A.textContent('.gacc')).includes('aliya@gmail.com') && !(await A.$('[name=pass]')), 'second step: name and email from Google, no password'); await A.screenshot({path:OUT + '/g-new.png'});
  await submit(A); ok((await A.textContent('#autherr')).includes('телефон'), 'phone required');
  await A.fill('[name=phone]', '8 701 555 44 33'); await submit(A); ok((await A.textContent('#autherr')).includes('агентство'), 'agency required');
  await A.fill('[name=agency]', 'Hub'); await submit(A); ok(await wait(A), 'account created through Google');
  ok(await A.evaluate(() => {const m = JSON.parse(localStorage.getItem('dt-me')); return m.phone === '+77015554433' && m.email === 'aliya@gmail.com'}), 'phone and email in the profile');
  await A.goto(B + '#/u/' + await A.evaluate(() => {const l = Object.values(window[Object.keys(window).find(k => /^[A-Z]+APP$/.test(k))].UK).filter(u => u.st === 'a'), u = l.find(u => u.price) || l[0]; return u.pid + '/' + encodeURIComponent(u.id)})); await A.click('[data-act=addcalc]'); await A.waitForSelector('.pill, #drw.on .drw'); await A.waitForTimeout(3000); // saved by itself

  // another device, one press
  const A2 = await mk(aliya); await open(A2); await A2.click('.fakeg'); ok(await wait(A2), 'another device: in with one press'); await A2.goto(B + '#/offers'); await A2.waitForTimeout(400); ok((await A2.$$('.oc')).length === 1, 'the offers came along');
  await A2.reload(); await A2.waitForTimeout(700); ok((await hash(A2)) === '#/offers', 'stays signed in after reload');

  // the link the agent wanted opens after the sign-in
  const A3 = await mk(aliya, {w:390}); await open(A3, '#/docs'); await A3.waitForSelector('.fakeg'); ok((await A3.evaluate(() => document.documentElement.scrollWidth)) <= 392, 'phone width'); await A3.screenshot({path:OUT + '/g-login-m.png'}); await A3.click('.fakeg'); ok(await wait(A3, '#/docs'), 'opens the page that was asked for');

  // existing agent with a password links Google once
  const P = await mk(petr); await open(P, '#/register'); for (const [k, v] of Object.entries({fn:'Пётр', ln:'П', agency:'PP', email:'petr@gmail.com', phone:'+90 533 700 11 22', pass:'secret1'})) await P.fill('[name=' + k + ']', v); await submit(P); ok(await wait(P), 'usual registration works');
  const P2 = await mk(petr); await open(P2); await P2.click('.fakeg'); await P2.waitForSelector('[data-mode=glink]'); ok((await P2.textContent('.gnote')).includes('уже есть'), 'same email: asks for the password once'); await P2.screenshot({path:OUT + '/g-link.png'});
  await P2.fill('[name=phone]', '+905337001122'); await P2.fill('[name=pass]', 'wrong11'); await submit(P2); await P2.waitForFunction(() => document.querySelector('#autherr').textContent); ok((await P2.textContent('#autherr')).includes('Неверный пароль'), 'wrong password refused');
  await P2.fill('[name=pass]', 'secret1'); await submit(P2); ok(await wait(P2), 'linked and signed in');
  const P3 = await mk(petr); await open(P3); await P3.click('.fakeg'); ok(await wait(P3), 'then Google alone');
  const P4 = await mk(petr); await open(P4); await P4.fill('[name=phone]', '+905337001122'); await P4.fill('[name=pass]', 'secret1'); await submit(P4); ok(await wait(P4), 'the password still works');

  // new Google account + taken phone → link form with the phone kept; switching steps; closing forgets
  const Q = await mk({sub:'503', email:'q@gmail.com', given_name:'Q'}); await open(Q); await Q.click('.fakeg'); await Q.waitForSelector('[data-mode=greg]'); await Q.fill('[name=agency]', 'Q'); await Q.fill('[name=phone]', '+905337001122'); await submit(Q); await Q.waitForSelector('[data-mode=glink]');
  ok(await Q.inputValue('[name=phone]') === '+905337001122', 'taken phone: asks for its password, phone kept'); await Q.waitForTimeout(100); ok((await Q.textContent('#autherr')).includes('уже зарегистрирован'), 'and says why');
  await Q.click('[data-act=gstep]'); ok(await vis(Q, '[data-mode=greg]'), 'back to a new account'); await Q.click('#dlg .x'); await Q.waitForTimeout(200); await Q.goto(B + '#/login'); await Q.waitForSelector('[data-mode=login]'); ok(true, 'closing the window starts over');

  // admin: sees Google, blocks, block works for both ways in
  const Ad = await mk({}); await Ad.goto(B + '#/admin'); await Ad.fill('[name=login]', LOGIN); await Ad.fill('[name=key]', ADMIN); await Ad.click('#admf button.gold'); await Ad.waitForSelector('table.adm-t');
  ok((await Ad.textContent('tr:has-text("aliya@gmail.com")')).includes('вход через Google'), 'admin sees who signs in with Google'); await Ad.screenshot({path:OUT + '/g-admin.png'});
  await Ad.click('tr:has-text("aliya@gmail.com") [data-act=ablock]'); await Ad.waitForSelector('tr.blk'); await A2.reload(); await A2.waitForTimeout(900); ok((await hash(A2)) === '#/', 'blocked agent is signed out');
  const A4 = await mk(aliya); await open(A4); await A4.click('.fakeg'); await A4.waitForFunction(() => document.querySelector('#autherr').textContent); ok((await A4.textContent('#autherr')).includes('приостановлен'), 'blocked agent cannot come back through Google');
  await Ad.click('tr.blk [data-act=ablock]'); await Ad.waitForFunction(() => !document.querySelector('tr.blk')); await A4.click('.fakeg'); ok(await wait(A4), 'unblocked: Google works again');

  // a Google-only agent tries a password; a bad token
  const N = await mk({...aliya, bad:1}); await open(N); await N.fill('[name=phone]', '+77015554433'); await N.fill('[name=pass]', 'whatever'); await submit(N); await N.waitForFunction(() => document.querySelector('#autherr').textContent); ok((await N.textContent('#autherr')).includes('Войдите через Google'), 'Google-only account: told to use Google');
  await N.click('.fakeg'); await N.waitForFunction(() => document.querySelector('#autherr').textContent.includes('не подтвердил')); ok(true, 'token not from Google refused');

  // no button when Google's script is blocked or inside another app's browser
  const X = await mk(aliya, {noGsi:true}); await open(X); await X.waitForTimeout(900); ok(!(await vis(X, '#gbox')) && await vis(X, '[name=phone]'), "Google's script blocked: usual form only");
  const I = await mk(aliya, {ua:'Mozilla/5.0 (iPhone) Instagram 300.0'}); await open(I); await I.waitForTimeout(900); ok(!(await vis(I, '#gbox')), 'inside Instagram: usual form only');

  // languages
  for (const L of ['en', 'tr', 'pl', 'de']) {
    const p = await mk({sub:'9' + L, email:L + '@gmail.com', given_name:'Ann', family_name:'B'}, {lang:L, w:390}); await open(p); await p.waitForSelector('.fakeg'); const cyr = () => p.evaluate(() => (document.querySelector('#dlg').innerText.replace(/Русский/g, '').match(/[А-Яа-яЁё]+/g) || []).join(' '));
    const l1 = await cyr(); await p.click('.fakeg'); await p.waitForSelector('[data-mode=greg]'); const l2 = await cyr(); await p.click('[data-act=gstep]'); await p.waitForSelector('[data-mode=glink]'); const l3 = await cyr();
    ok(!l1 && !l2 && !l3 && (await p.evaluate(() => document.documentElement.scrollWidth)) <= 392, L + ': translated, fits the phone ' + l1 + l2 + l3); await p.screenshot({path:OUT + '/g-' + L + '.png'}); await p.context().close();
  }
  console.log(errs.join('\n') || 'no page errors'); console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
