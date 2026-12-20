// Walks every screen in one language and reports the Russian texts that have no translation yet
// (page, dialogs, toasts, admin, PDF pages, WhatsApp text). Needs the static server (BASE) and the mock API (API).
// Usage: LANG=en node tests/i18n-collect.js  → prints the count and writes OUT/missing-<lang>.json
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://localhost:8766/', API = process.env.API || 'http://localhost:8790/', OUT = process.env.OUT || '/tmp/shots', LANG = process.env.LANG_UI || process.env.LANG || 'en';
const L = /^[a-z]{2}$/.test(LANG) ? LANG : 'en';
const ADMIN = (fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8').match(/ADMIN_PASSWORD = '([^']*)'/) || [])[1];
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: '" + API + "'");
fs.mkdirSync(OUT, {recursive:true});
let dump = () => {};
(async () => {
  const b = await chromium.launch(); const errs = [], miss = new Set(), wa = [];
  dump = () => fs.writeFileSync(OUT + '/missing-' + L + '.json', JSON.stringify([...miss].sort(), null, 1));
  const c = await b.newContext({viewport:{width:1440, height:900}, acceptDownloads:true});
  await c.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'}));
  await c.addInitScript(l => {localStorage.setItem('dt-lang', l); navigator.canShare = d => !!(d && d.files); navigator.share = async d => {window.__shared = d.text}}, L);
  const p = await c.newPage(); p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => {if (m.type() === 'error') errs.push('CE ' + m.text())});
  const grab = async () => {try {(await p.evaluate(() => CCI18N.missing())).forEach(x => miss.add(x))} catch (e) {}};
  const go = async (h, w = 350) => {await grab(); await p.goto(B + h); await p.waitForTimeout(w)};
  await go('#/'); await p.click('[data-act=login]'); await p.waitForTimeout(200); await p.click('#authf button.gold'); await p.waitForTimeout(300);
  await p.fill('[name=phone]', '123'); await p.fill('[name=pass]', '1'); await p.click('#authf button.gold'); await p.waitForTimeout(500);
  await go('#/register'); await p.click('#authf button.gold'); await p.waitForTimeout(200);
  const ph = '+90 533 ' + String(Date.now()).slice(-7);
  await p.fill('[name=fn]', 'Test'); await p.fill('[name=ln]', 'Lang'); await p.fill('[name=agency]', 'Agency'); await p.fill('[name=email]', 't@example.com'); await p.fill('[name=phone]', ph); await p.fill('[name=pass]', 'pass12'); await p.click('#authf button.gold'); await p.waitForTimeout(1200);
  await go('#/units');
  for (const v of ['table', 'cards']) {await p.click(`[data-f=view] [data-v=${v}]`); await p.waitForTimeout(150)}
  const projects = await p.evaluate(() => [...new Set(Object.values(CCAPP.UK).map(u => u.pid))]);
  for (const pid of projects) {await p.click(`[data-act=flt][data-p=${pid}]`).catch(() => {}); await p.waitForTimeout(200); await p.click('[data-f=view] [data-v=table]'); await p.waitForTimeout(150); await p.click('[data-f=view] [data-v=cards]'); await p.waitForTimeout(150);
    for (const sel of await p.$$eval('[data-f] button[data-v]', x => x.map(b => `[data-f=${b.closest('[data-f]').dataset.f}] button[data-v="${b.dataset.v}"]`))) {if (/view/.test(sel)) continue; await p.click(sel).catch(() => {}); await p.waitForTimeout(60)}
    await p.click('[data-act=freset]').catch(() => {});
  }
  for (const s of await p.$$eval('select[data-f]', x => x.map(e => [e.dataset.f, [...e.options].map(o => o.value)]))) for (const v of s[1]) {await p.selectOption(`select[data-f=${s[0]}]`, v).catch(() => {}); await p.waitForTimeout(60)}
  await p.fill('[data-f=q]', 'zzzz'); await p.waitForTimeout(200); await p.fill('[data-f=q]', ''); await p.click('[data-act=freset]').catch(() => {});
  // one unit of every project / type / status / phase
  const keys = await p.evaluate(() => {const seen = {}, out = []; Object.values(CCAPP.UK).forEach(u => {const k = [u.pid, u.t, u.st, u.ph].join('|'); if (!seen[k]) {seen[k] = 1; out.push(u.pid + '/' + encodeURIComponent(u.id))}}); return out});
  console.log('units to visit', keys.length);
  for (const k of keys) {
    await go('#/u/' + k, 250);
    for (const id of await p.$$eval('[data-act=preset]', x => x.map(b => b.dataset.id))) {await p.click(`[data-act=preset][data-id="${id}"]`); await p.waitForTimeout(60)}
    await p.click('[data-ex=first] button[data-v="0"]').catch(() => {}); await p.waitForTimeout(80); await p.click('[data-ex=first] button[data-v="1"]').catch(() => {});
    const det = await p.$('details.sched'); if (det) await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  }
  await go('#/projects'); for (const pid of projects) await go('#/p/' + pid, 250);
  await go('#/docs'); await go('#/me'); await go('#/offers'); await go('#/offer');
  // KP with one unit, then several
  const add = await p.evaluate(() => {const by = {}; Object.values(CCAPP.UK).forEach(u => {if (u.st === 'a' && u.price && !by[u.pid]) by[u.pid] = u.pid + '/' + encodeURIComponent(u.id)}); return Object.values(by)});
  for (const [i, k] of add.entries()) {
    await go('#/u/' + k, 300); const pr = await p.$$eval('[data-act=preset]', x => x.map(b => b.dataset.id)); if (pr[i % pr.length]) await p.click(`[data-act=preset][data-id="${pr[i % pr.length]}"]`);
    await p.click('[data-act=addcalc]'); await p.waitForTimeout(150);
    if (i === 0) {await go('#/offer', 400); await p.click('[data-act=kplang][data-l="' + L + '"]').catch(() => {}); await p.waitForTimeout(200); await p.click('[data-act=preview]'); await p.waitForSelector('#pvp img', {timeout:60000}); await p.waitForTimeout(300);
      await p.evaluate(() => window.__shared = null); await p.click('[data-act=dclose]'); await p.click('[data-act=wa]'); await p.waitForFunction(() => window.__shared, null, {timeout:60000}); wa.push(await p.evaluate(() => window.__shared))}
  }
  await go('#/offer', 400);
  for (const br of ['agent', 'cc']) {await p.click(`label.bp:has(input[value=${br}])`); await p.waitForTimeout(250); await p.click('[data-act=preview]'); await p.waitForSelector('#pvp img', {timeout:90000}); await p.waitForTimeout(300); await p.click('[data-act=dclose]')}
  await p.fill('[data-o=note]', 'note'); await p.evaluate(() => window.__shared = null); await p.click('[data-act=wa]'); await p.waitForFunction(() => window.__shared, null, {timeout:90000}); wa.push(await p.evaluate(() => window.__shared));
  await p.click('[data-act=savekp]'); await p.waitForTimeout(300);
  await go('#/offers'); const del = await p.$('[data-act=del]'); if (del) {await del.click(); await p.waitForTimeout(200)}
  await p.click('[data-act=dup]').catch(() => {}); await p.waitForTimeout(300);
  await go('#/me'); await p.click('#proff button.gold'); await p.waitForTimeout(300);
  // admin
  await go('#/admin'); await p.fill('[name=key]', 'bad'); await p.click('#admf button.gold'); await p.waitForTimeout(700);
  await p.fill('[name=key]', ADMIN); await p.click('#admf button.gold'); await p.waitForTimeout(900);
  for (const k of ['offers', 'stats', 'units', 'agents']) {await p.click(`[data-act=atab][data-k=${k}]`); await p.waitForTimeout(250); if (k === 'units') for (const pid of projects) {await p.click(`[data-act=aproj][data-p=${pid}]`).catch(() => {}); await p.waitForTimeout(120)}}
  await p.click('[data-act=areset]').catch(() => {}); await p.waitForTimeout(200); await p.fill('[name=np]', '1').catch(() => {}); await p.click('#resetf button').catch(() => {}); await p.waitForTimeout(200);
  await grab();
  // static texts: titles, toasts and errors that the walk may not hit
  const list = [...miss].sort();
  fs.writeFileSync(OUT + '/missing-' + L + '.json', JSON.stringify(list, null, 1));
  fs.writeFileSync(OUT + '/wa-' + L + '.txt', wa.join('\n\n=====\n\n'));
  console.log('missing', list.length, '→', OUT + '/missing-' + L + '.json');
  console.log(errs.join('\n') || 'no console errors'); await b.close();
})().catch(e => {console.error(e.message.split('\n')[0]); dump(); process.exit(1)});
