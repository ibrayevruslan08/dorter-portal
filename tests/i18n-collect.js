// Walks every screen in one language and reports the Russian texts that have no translation yet
// (page, dialogs, toasts, admin, PDF pages, WhatsApp text). Needs the static server (BASE) and the mock API (API).
// Usage: LANG=en node tests/i18n-collect.js  → prints the count and writes OUT/missing-<lang>.json
// PART=units|offer|admin walks one part only, so the three can run side by side (each with its own OUT); SHARD=1/2, 2/2 splits the unit pages
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://localhost:8766/', API = process.env.API || 'http://localhost:8790/', OUT = process.env.OUT || '/tmp/shots', LANG = process.env.LANG_UI || process.env.LANG || 'en';
const L = /^[a-z]{2}$/.test(LANG) ? LANG : 'en';
const GS = fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8'), ADMIN = /function adminPass_/.test(GS) ? 'mock-admin-pass' : GS.match(/ADMIN_PASSWORD = '([^']*)'/)[1];
const LOGIN = GS.match(/ADMIN_LOGIN = '([^']*)'/)[1];
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: '" + API + "'");
fs.mkdirSync(OUT, {recursive:true});
const part = k => !process.env.PART || process.env.PART.split(',').includes(k);
let dump = () => {};
(async () => {
  const b = await chromium.launch(); const errs = [], miss = new Set(), wa = [];
  dump = () => fs.writeFileSync(OUT + '/missing-' + L + '.json', JSON.stringify([...miss].sort(), null, 1));
  const c = await b.newContext({viewport:{width:1440, height:900}, acceptDownloads:true});
  await c.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'}));
  await c.addInitScript(l => {localStorage.setItem('dt-lang', l); const mm = window.matchMedia.bind(window); window.matchMedia = q => q === '(pointer:coarse)' ? {matches:!window.__pc} : mm(q); navigator.canShare = d => !!(d && d.files); navigator.share = async d => {window.__shared = d.text}}, L);
  const p = await c.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => {if (m.type() === 'error') errs.push('CE ' + m.text())});
  const grab = async () => {try {(await p.evaluate(() => CCI18N.missing())).forEach(x => miss.add(x))} catch (e) {}};
  // the offer panel: open, wait for the live PDF, send, close
  const panel = async () => {if (!await p.$('#drw.on .drw')) await p.click('[data-act=kp-open]'); await p.waitForSelector('#drw.on .drw', {timeout:8000}); await p.waitForTimeout(150);
    await p.waitForFunction(() => {const e = document.querySelector('.pvb'); return !e || !e.classList.contains('busy') && e.querySelectorAll('.pvs img').length}, null, {timeout:30000})};
  const shut = async () => {if (await p.$('.drw header [data-act=kp-close]')) {await p.click('.drw header [data-act=kp-close]'); await p.waitForTimeout(400)}};
  const send = async () => {await p.evaluate(() => window.__shared = null); await p.click('.drw [data-ch=whatsapp]'); await p.waitForFunction(() => window.__shared, null, {timeout:30000}); wa.push(await p.evaluate(() => window.__shared)); await p.waitForSelector('.snd-ok'); await grab(); await p.click('[data-act=dclose]')};
  const go = async (h, w = 350) => {await grab(); await p.goto(B + h); await p.waitForTimeout(w)};
  await go('#/'); await p.click('[data-act=login]'); await p.waitForTimeout(200); await p.click('#authf button.gold'); await p.waitForTimeout(300);
  await p.fill('[name=phone]', '123'); await p.fill('[name=pass]', '1'); await p.click('#authf button.gold'); await p.waitForTimeout(500);
  await go('#/register'); await p.click('#authf button.gold'); await p.waitForTimeout(200);
  const ph = '+90 533 ' + String(Date.now()).slice(-7);
  await p.fill('[name=fn]', 'Test'); await p.fill('[name=ln]', 'Lang'); await p.fill('[name=agency]', 'Agency'); await p.fill('[name=email]', 't@example.com'); await p.fill('[name=phone]', ph); await p.fill('[name=pass]', 'pass12'); await p.click('#authf button.gold'); await p.waitForTimeout(1200);
  const projects = await p.evaluate(() => [...new Set(Object.values(CCAPP.UK).map(u => u.pid))]);
  if (part('units')) {
  await go('#/units');
  for (const v of ['table', 'cards']) {await p.click(`[data-f=view] [data-v=${v}]`); await p.waitForTimeout(150)}
  for (const pid of projects) {await p.click(`[data-act=flt][data-p=${pid}]`).catch(() => {}); await p.waitForTimeout(200); await p.click('[data-f=view] [data-v=table]'); await p.waitForTimeout(150); await p.click('[data-f=view] [data-v=cards]'); await p.waitForTimeout(150);
    for (const sel of await p.$$eval('[data-f] button[data-v]', x => x.map(b => `[data-f=${b.closest('[data-f]').dataset.f}] button[data-v="${b.dataset.v}"]`))) {if (/view/.test(sel)) continue; await p.click(sel).catch(() => {}); await p.waitForTimeout(60)}
    await p.click('[data-act=freset]').catch(() => {});
  }
  for (const s of await p.$$eval('select[data-f]', x => x.map(e => [e.dataset.f, [...e.options].map(o => o.value)]))) for (const v of s[1]) {await p.selectOption(`select[data-f=${s[0]}]`, v).catch(() => {}); await p.waitForTimeout(60)}
  await p.fill('[data-f=q]', 'zzzz'); await p.waitForTimeout(200); await p.fill('[data-f=q]', ''); await p.click('[data-act=freset]').catch(() => {});
  // one unit of every project / type / status / phase
  const keys = await p.evaluate(() => {const seen = {}, out = []; Object.values(CCAPP.UK).forEach(u => {const k = [u.pid, u.t, u.st, u.ph].join('|'); if (!seen[k]) {seen[k] = 1; out.push(u.pid + '/' + encodeURIComponent(u.id))}}); return out});
  const [si, sn] = (process.env.SHARD || '1/1').split('/').map(Number), mineKeys = keys.filter((k, i) => i % sn === si - 1);
  console.log('units to visit', mineKeys.length, 'of', keys.length);
  for (const k of mineKeys) {
    await go('#/u/' + k, 250);
    for (const id of await p.$$eval('[data-act=preset]', x => x.map(b => b.dataset.id))) {await p.click(`[data-act=preset][data-id="${id}"]`); await p.waitForTimeout(60)}
    await p.click('[data-ex=first] button[data-v="0"]').catch(() => {}); await p.waitForTimeout(80); await p.click('[data-ex=first] button[data-v="1"]').catch(() => {});
    const det = await p.$('details.sched'); if (det) await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  }
  await go('#/projects'); for (const pid of projects) await go('#/p/' + pid, 250);
  await go('#/docs'); await go('#/me');
  }
  if (part('offer')) {
  await go('#/offers'); await go('#/offer');
  // KP with one unit, then several
  const add = await p.evaluate(() => {const by = {}; Object.values(CCAPP.UK).forEach(u => {if (u.st === 'a' && u.price && !by[u.pid]) by[u.pid] = u.pid + '/' + encodeURIComponent(u.id)}); return Object.values(by)});
  for (const [i, k] of add.entries()) {
    await go('#/u/' + k, 300); const pr = await p.$$eval('[data-act=preset]', x => x.map(b => b.dataset.id)); if (pr[i % pr.length]) await p.click(`[data-act=preset][data-id="${pr[i % pr.length]}"]`);
    await p.click('[data-act=addcalc]'); await p.waitForTimeout(300);
    if (i === 0) {await panel(); await p.click('.drw [data-act=kplang][data-l="' + L + '"]').catch(() => {}); await panel(); await p.click('[data-act=kp-view]'); await p.waitForSelector('.pv-p img'); await grab(); await p.click('[data-act=dclose]'); await send()}
    await shut();
  }
  await panel();
  for (const br of ['agent', 'cc']) {await p.click(`.drw [data-act=kp-brand][data-v=${br}]`); await p.waitForTimeout(250); await panel()}
  await p.click('[data-act=kp-edit]'); await p.waitForTimeout(100); await grab(); await p.click('[data-act=kp-edit]');
  await p.fill('[data-o=note]', 'note'); await p.waitForTimeout(300); await panel(); await send();
  // on a computer: the steps for every app
  await p.evaluate(() => {window.__pc = true; navigator.canShare = () => false}); for (const ch of ['telegram', 'viber', 'email', 'other']) {await p.click(`.drw [data-ch=${ch}]`); await p.waitForSelector('.snd-l'); await grab(); await p.click('[data-act=dclose]')}
  await shut();
  await go('#/offers'); const del = await p.$('[data-act=del]'); if (del) {await del.click(); await p.waitForTimeout(200)}
  await p.click('[data-act=dup]').catch(() => {}); await p.waitForTimeout(300);
  await go('#/me'); await p.click('#proff button.gold'); await p.waitForTimeout(300);
  }
  if (part('admin')) {
  // admin
  await go('#/admin'); await p.fill('[name=login]', LOGIN); await p.fill('[name=key]', 'bad'); await p.click('#admf button.gold'); await p.waitForTimeout(700);
  await p.fill('[name=key]', ADMIN); await p.click('#admf button.gold'); await p.waitForTimeout(900);
  for (const k of ['offers', 'sends', 'stats', 'units', 'agents']) {await p.click(`[data-act=atab][data-k=${k}]`); await p.waitForTimeout(250); if (k === 'units') for (const pid of projects) {await p.click(`[data-act=aproj][data-p=${pid}]`).catch(() => {}); await p.waitForTimeout(120)}}
  await p.click('[data-act=areset]').catch(() => {}); await p.waitForTimeout(200); await p.fill('[name=np]', '1').catch(() => {}); await p.click('#resetf button').catch(() => {}); await p.waitForTimeout(200);
  }
  await grab();
  // static texts: titles, toasts and errors that the walk may not hit
  const list = [...miss].sort();
  fs.writeFileSync(OUT + '/missing-' + L + '.json', JSON.stringify(list, null, 1));
  fs.writeFileSync(OUT + '/wa-' + L + '.txt', wa.join('\n\n=====\n\n'));
  console.log('missing', list.length, '→', OUT + '/missing-' + L + '.json');
  console.log(errs.join('\n') || 'no console errors'); await b.close();
})().catch(e => {console.error(e.message.split('\n')[0]); dump(); process.exit(1)});
