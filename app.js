/* Dörter Construction · agent portal */
(() => {
'use strict';
const D = window.CC;
const I18 = window.CCI18N || {LANGS:[['ru', 'Русский', 'RU']], tr:s => s, lang:'ru', watch(){}, set(){}};
const PC = v => I18.pct ? I18.pct(v) : String(v).replace('.', ',') + '%';
/* currency of the offer: fx.js */
const FX = window.KPFX || {init(){}, box:() => '', attr:() => '', wa:s => s};
const kpLang = () => (OFFER && OFFER.lang) || I18.lang;
const langSel = (cls = '') => I18.LANGS.length > 1 ? `<label class="lsel ${cls}" data-notr><span class="sr">Language</span><select data-lang aria-label="Language">${I18.LANGS.map(([k, n, c]) => `<option value="${k}"${I18.lang === k ? ' selected' : ''}>${c}</option>`).join('')}</select></label>` : '';
const langHtml = (cls = '') => I18.LANGS.length > 1 ? `<div class="lng ${cls}" data-notr role="group" aria-label="Language">${I18.LANGS.map(([k, n, c]) => `<button type="button" data-act="lang" data-l="${k}" title="${n}" aria-pressed="${I18.lang === k}">${c}</button>`).join('')}</div>` : '';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const num = v => {const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0};
const money = n => '£\u202f' + Math.round(n || 0).toLocaleString('ru-RU');
const m2 = n => n ? String(n).replace('.', ',') + '\u202fм²' : '';
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const fdate = s => {if (!s) return ''; const [y, m, d] = s.slice(0, 10).split('-'); return (d ? d + '.' : '') + m + '.' + y};
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const img = (n, s) => n ? (n.includes('/') ? n : 'img/' + n + (s ? '-s' : '') + '.jpg') : '';
const plural = (n, a, b, c) => {n = Math.abs(n) % 100; const d = n % 10; return n > 10 && n < 20 ? c : d > 1 && d < 5 ? b : d === 1 ? a : c};
const store = {
  get(k, d) {try {const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v)} catch (e) {return d}},
  set(k, v) {try {localStorage.setItem(k, JSON.stringify(v)); return true} catch (e) {return false}},
  del(k) {try {localStorage.removeItem(k)} catch (e) {}}
};
const toast = (s, ms = 2600) => {const e = $('#toast'); e.textContent = s; e.hidden = false; clearTimeout(e._t); e._t = setTimeout(() => e.hidden = true, ms)};
const IC = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  doc:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M16 15v3"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  out:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', check:'<path d="M5 12l5 5 9-10"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  pdf:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14l3 3 3-3"/>',
  wa:'<path d="M4 20l1.3-4A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pin:'<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>', back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  play:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>', tour:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>', sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'
};
const ic = n => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>';

/* ---------- data ---------- */
const PJ = Object.fromEntries(D.projects.map(p => [p.id, p]));
const TY = {}; D.projects.forEach(p => p.types.forEach(t => TY[p.id + ':' + t.id] = t));
D.projects.forEach(p => p.units.forEach(u => u.st0 = u.st));
const UNITS = D.projects.flatMap(p => p.units.map(u => ({...u, pid:p.id, key:p.id + ':' + u.id})));
const UK = Object.fromEntries(UNITS.map(u => [u.key, u]));
const typeOf = u => TY[u.pid + ':' + u.t] || {name:'', cat:'', ext:[], int:[], plans:[], feat:[]};
const sid = u => /^\d+$/.test(u.id) ? '№ ' + u.id : u.id.replace(/^\d-/, '');
const ulabel = u => (u.label || ('№ ' + u.id));
const phName = u => u.ph && PJ[u.pid].phases ? PJ[u.pid].phases[u.ph] : '';
const area = u => u.gross || u.net;
const usable = u => u.total && u.total > (area(u) || 0) + 1 ? u.total : 0;
const uname = u => {const t = typeOf(u); return t.name + ' · ' + ulabel(u)};
const kindOf = u => u.kind || typeOf(u).cat;
const cover = u => {const t = typeOf(u); const n = parseInt(String(u.id).replace(/\D+/g, '').slice(-3)) || 0; return t.ext.length ? t.ext[n % t.ext.length] : PJ[u.pid].hero};
const realFor = u => !!(typeOf(u).real && typeOf(u).real.length);
const ST = {a:'Свободен', r:'Резерв', s:'Продан', n:'Скоро в продаже'};
const CAT = [['all', 'Все'], ['Студия', 'Студии'], ['1+1', '1+1'], ['2+1', '2+1'], ['3+1', '3+1'], ['big', '4+ спальни']];
const catOk = (u, r) => r === 'all' || (r === 'big' ? parseInt(u.rooms) >= 4 : u.rooms === r);
const avail = p => p.units.filter(u => u.st === 'a');
const fromPrice = us => us.length ? (minPrice(us) ? 'от ' + money(minPrice(us)) : 'цена по запросу') : 'Распродан';
const plansOf = pid => ((PJ[pid] && PJ[pid].plans) || D.plans.map(x => x.id)).map(id => PLANS[id]).filter(Boolean);
const minPrice = us => {const p = us.map(u => u.price).filter(Boolean); return p.length ? Math.min(...p) : 0};

/* ---------- payment calculator ---------- */
const PLANS = Object.fromEntries(D.plans.map(p => [p.id, p]));
const addM = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), 28));
const MON = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONF = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const dmy = d => pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear();
const monthsBetween = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
function defPlan(id, pid){const P = PLANS[id] || D.plans[0]; const p = {...P.p, id:P.id, disc:0, start:today()}; if (p.keys && !p.keysDate) {const pk = pid && PJ[pid] && PJ[pid].keys; if (pk && pk > today().slice(0, 7)) p.keysDate = pk; else {const k = addM(new Date(), 12); p.keysDate = k.getFullYear() + '-' + pad(k.getMonth() + 1)}} return p}
const planFor = u => defPlan((plansOf(u.pid)[0] || D.plans[0]).id, u.pid);
function schedule(price, p){
  p = p || defPlan(); price = Math.max(0, num(price));
  const disc = Math.min(price, Math.max(0, num(p.disc))), net = price - disc;
  const start = p.start ? new Date(p.start + 'T12:00:00') : new Date();
  const rows = [];
  const dep = Math.min(net, Math.max(0, num(p.dep)));
  const downPct = Math.min(100, Math.max(0, num(p.down)));
  const downTotal = Math.max(dep, net * downPct / 100);
  if (dep > 0) rows.push({d:start, l:'Депозит (бронирование)', a:dep, k:'dep'});
  const downD = addM(start, Math.max(0, num(p.downIn)));
  const downN = downPct >= 100 ? 1 : Math.max(1, Math.round(num(p.downN) || 1));
  if (downTotal - dep > 0.5) {
    if (downN > 1) for (let i = 0; i < downN; i++) rows.push({d:addM(downD, i), l:'Первый взнос, часть ' + (i + 1) + ' из ' + downN, a:(downTotal - dep) / downN, k:'down'});
    else rows.push({d:downD, l:downPct >= 100 ? 'Оплата остатка' : 'Первый взнос до ' + downPct + '%', a:downTotal - dep, k:'down'});
  }
  const base = addM(downD, downN - 1);
  let rest = net - downTotal; const every = Math.max(1, num(p.every) || 1);
  const mk = Math.max(0, num(p.mk)); const markup = rest * mk / 100; rest += markup;
  let keysD = null, n1 = 0, n2 = 0;
  if (rest > 0.5) {
    if (p.keys && p.keysDate) {
      keysD = new Date(p.keysDate + '-15T12:00:00');
      const pre = Math.min(rest, (net + markup) * Math.max(0, num(p.keysShare)) / 100); const post = rest - pre;
      n1 = Math.max(1, Math.floor(monthsBetween(base, keysD) / every));
      for (let i = 1; i <= n1; i++) rows.push({d:addM(base, i * every), l:'Взнос ' + i + ' из ' + n1 + ' до ключей', a:pre / n1, k:'pre'});
      n2 = Math.max(post > 0.5 ? 1 : 0, Math.round(num(p.after)));
      for (let i = 1; i <= n2; i++) rows.push({d:addM(keysD, i * every), l:'Взнос ' + i + ' из ' + n2 + ' после ключей', a:post / n2, k:'post'});
    } else {
      n1 = Math.max(1, Math.round(num(p.n)));
      for (let i = 1; i <= n1; i++) rows.push({d:addM(base, i * every), l:'Взнос ' + i + ' из ' + n1, a:rest / n1, k:'inst'});
    }
  }
  rows.sort((a, b) => a.d - b.d);
  let cum = 0; const total = net + markup;
  rows.forEach(r => {cum += r.a; r.cum = cum; r.left = Math.max(0, total - cum); r.pct = total ? cum / total * 100 : 0});
  const inst = rows.filter(r => ['inst', 'pre', 'post'].includes(r.k));
  const last = rows.length ? rows[rows.length - 1].d : start;
  return {price, disc, net, markup, total, dep, downTotal, downPct, downN, rows, inst, perInst:inst.length ? inst[0].a : 0, n:inst.length, every, keysD, n1, n2, start, end:last, months:monthsBetween(start, last), p};
}
const everyName = e => ({1:'ежемесячно', 2:'раз в 2 месяца', 3:'раз в квартал', 6:'раз в полгода', 12:'раз в год'})[e] || 'раз в ' + e + ' мес.';
const instText = s => {if (!s.n) return ''; if (s.n1 && s.n2) {const a = s.inst[0].a, b = s.inst[s.inst.length - 1].a; if (Math.abs(a - b) > 1) return s.n1 + ' × ' + money(a) + ' + ' + s.n2 + ' × ' + money(b)} return s.n + ' × ' + money(s.perInst)};
function planSummary(s){
  if (!s.inst.length) return 'Полная оплата: ' + money(s.total);
  return 'Первый взнос ' + money(s.downTotal) + ' (' + Math.round(s.downTotal / s.total * 100) + '%' + (s.downN > 1 ? ', ' + s.downN + ' частями помесячно' : '') + '), затем ' + s.inst.length + ' ' + plural(s.inst.length, 'платёж', 'платежа', 'платежей') + ' ' + everyName(s.every) + '';
}
/* buyer's extra costs: computed from the unit price; title deed 4% for a foreign buyer's first property, 5.5% for a second (Land Registry rate until 05.01.2027); lawyer from £2 000 */
const EXO = () => ({first:OFFER && OFFER.tfirst !== false, lawyer:OFFER && OFFER.lawyer != null && OFFER.lawyer !== '' ? num(OFFER.lawyer) : 2000});
function extrasFor(pid, price, tid, opt){
  const o = opt || EXO();
  return D.extras.filter(e => (!e.only || e.only.includes(pid)) && (!e.types || !tid || e.types.includes(tid))).map(e => {
    const pct = e.id === 'title' && !o.first ? e.pct2 : e.pct, gbp = e.id === 'lawyer' ? o.lawyer : e.gbp;
    return {...e, pct, gbp, amt:pct ? Math.round(price * pct / 100) : gbp || 0};
  });
}
const extrasTotal = ex => ex.reduce((a, e) => a + e.amt, 0);
function extrasHtml(price, pid, tid, opts){
  const ex = extrasFor(pid, price, tid), tot = extrasTotal(ex), o = EXO();
  return `<section class="exbox${opts && opts.compact ? ' compact' : ''}"><div class="ex-h"><div><span class="eyebrow dk">Расходы покупателя сверх цены</span><h3>≈ ${money(tot)}</h3><small>${price ? 'Это ' + (tot / price * 100).toFixed(1).replace('.', ',') + '% от цены ' + money(price) : ''}</small></div>
    <div class="ex-o"><div class="seg sm" data-ex="first"><button aria-pressed="${o.first}" data-v="1">Первая недвижимость в ТРСК · 4%</button><button aria-pressed="${!o.first}" data-v="0">Не первая · 5,5%</button></div>
    <label class="fl sm"><span>Юрист, £</span><input type="number" min="0" step="100" data-ex="lawyer" value="${o.lawyer}"></label></div></div>
  <div class="ex-rows">${ex.map(e => `<div class="ex-r"><div><b>${esc(e.n)}</b><small>${esc(e.when)}</small></div><em>${e.pct ? PC(e.pct) : 'от ' + money(2000)}</em><strong>${money(e.amt)}</strong></div>`).join('')}</div>
  <div class="ex-t"><span>Цена юнита + расходы</span><b>${money(price + tot)}</b></div>
  <p class="muted">Ориентировочный расчёт от цены по договору. Титул: ставка Тапу для иностранного покупателя 4% за первую недвижимость и 5,5% за вторую (сниженная ставка до 05.01.2027). Платится при переоформлении, по ставке на эту дату.</p></section>`;
}

/* ---------- auth & storage ---------- */
let ME = store.get('dt-me', null);
let OFFERS = [];
const blankOffer = () => ({id:uid('KP'), title:'', items:[], brand:'cc', lang:I18.lang, show:{project:true, real:true, plans:true, extras:true, schedule:true}, note:'', status:'draft', created:today(), updated:today()});
let OFFER = null;
const okey = () => 'dt-offers-' + (ME ? ME.phone : '');
function loadMine(){OFFERS = store.get(okey(), []); OFFER = store.get('dt-draft-' + (ME ? ME.phone : ''), null) || blankOffer()}
const saveDraft = () => {if (ME) store.set('dt-draft-' + ME.phone, OFFER)};
const saveOffers = () => store.set(okey(), OFFERS);
const normPhone = s => String(s || '').replace(/[^\d+]/g, '').replace(/^00/, '+');
async function sha(s){
  try {const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cc:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')}
  catch (e) {let h = 0; for (const c of 'cc:' + s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h}
}
const API_ERR = {
  net:'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.', server:'Сервер временно недоступен. Попробуйте через минуту.',
  exists:'Этот номер уже зарегистрирован. Нажмите «Войти» и введите пароль.', not_found:'Агент с таким номером не найден. Проверьте номер или зарегистрируйтесь.',
  password:'Неверный пароль. Если забыли его, напишите администратору — он сбросит пароль.', blocked:'Доступ к порталу приостановлен. Свяжитесь с администратором.',
  phone:'Укажите телефон полностью, с кодом страны.', fields:'Заполните имя и агентство.', auth:'Сессия устарела. Войдите ещё раз.'
};
async function api(action, body = {}, tries = 2){
  if (!D.api) return null;
  for (let t = 0; t < tries; t++) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch(D.api, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({action, ...body}), signal:ctl.signal, redirect:'follow'});
      clearTimeout(timer);
      const j = await r.json(); if (j && j.error === 'server' && t < tries - 1) {await new Promise(r => setTimeout(r, 1200)); continue} return j;
    } catch (e) {clearTimeout(timer); if (t < tries - 1) {await new Promise(r => setTimeout(r, 1200)); continue} return {ok:false, error:'net'}}
  }
}
const phoneKey = p => {let d = String(p || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); return d};
const errText = r => API_ERR[r && r.error] || API_ERR.server;
function mergeOffers(phone, list){if (!Array.isArray(list)) return; const k = 'dt-offers-' + phone, loc = store.get(k, []), ids = new Set(loc.map(o => o.id)); store.set(k, [...loc, ...list.filter(o => o && !ids.has(o.id))])}
async function register(f){
  const phone = '+' + phoneKey(f.phone), hash = await sha(phoneKey(f.phone) + ':' + f.pass);
  const prof = {fn:f.fn.trim(), ln:(f.ln || '').trim(), agency:f.agency.trim(), city:(f.city || '').trim(), email:(f.email || '').trim(), phone, created:today()};
  if (D.api) {
    const r = await api('register', {agent:prof, hash});
    if (!r || !r.ok) return errText(r);
    ME = {...prof, ...r.agent, phone}; store.set('dt-me', ME); if (r.units) applyStatus(r.units); return '';
  }
  const users = store.get('dt-users', {});
  if (users[phone]) return API_ERR.exists;
  users[phone] = {hash, prof}; store.set('dt-users', users);
  ME = prof; store.set('dt-me', ME); return '';
}
async function login(phoneIn, pass){
  const phone = '+' + phoneKey(phoneIn), hash = await sha(phoneKey(phoneIn) + ':' + pass);
  if (D.api) {
    const r = await api('login', {phone, hash});
    if (!r || !r.ok) return errText(r);
    ME = {...r.agent, phone}; store.set('dt-me', ME); mergeOffers(phone, r.offers); if (r.units) applyStatus(r.units);
    return '';
  }
  const u = store.get('dt-users', {})[phone];
  if (!u) return API_ERR.not_found;
  if (u.hash !== hash) return 'Неверный пароль.';
  ME = u.prof; store.set('dt-me', ME); return '';
}
/* unit statuses set by the admin override the price list */
let STATUS = store.get('dt-status', {});
function applyStatus(map){
  if (!map || typeof map !== 'object') return false; let ch = false;
  STATUS = map; store.set('dt-status', map);
  UNITS.forEach(u => {const st = map[u.key] || u.st0; if (u.st !== st) {u.st = st; ch = true}});
  D.projects.forEach(p => p.units.forEach(u => {const st = map[p.id + ':' + u.id] || u.st0; if (st) u.st = st}));
  return ch;
}
async function syncServer(){
  if (!D.api) return;
  if (ME && ME.token) {
    const r = await api('me', {phone:ME.phone, token:ME.token}, 1);
    if (r && r.ok) {ME = {...ME, ...r.agent, logo:r.agent.logo || ME.logo}; store.set('dt-me', ME); mergeOffers(ME.phone, r.offers); OFFERS = store.get(okey(), []); if (applyStatus(r.units) || true) rerender()}
    else if (r && (r.error === 'auth' || r.error === 'blocked')) {toast(errText(r), 5000); logout()}
  } else {
    const r = await api('status', {}, 1); if (r && r.ok && applyStatus(r.units)) rerender();
  }
}
function rerender(){if (route().v === 'admin') return; const y = scrollY; render(); scrollTo(0, y)}
function logout(){ME = null; store.del('dt-me'); location.hash = '#/'; render()}
function saveProfile(p){
  ME = {...ME, ...p}; store.set('dt-me', ME);
  const users = store.get('dt-users', {}); if (users[ME.phone]) {users[ME.phone].prof = ME; store.set('dt-users', users)}
  api('profile', {agent:ME, phone:ME.phone, token:ME.token});
}

/* ---------- offer ---------- */
const inOffer = key => OFFER.items.some(i => i.key === key);
function addToOffer(key, plan){
  if (inOffer(key)) return;
  const u = UK[key]; if (!u) return;
  OFFER.items.push({key, price:u.price || 0, plan:plan ? {...plan} : planFor(u)}); OFFER.updated = today(); saveDraft(); navBadge();
  toast('Добавлено в КП: ' + uname(u));
}
function removeFromOffer(key){OFFER.items = OFFER.items.filter(i => i.key !== key); saveDraft(); navBadge()}
const offerTotal = o => (o.items || []).reduce((s, i) => s + schedule(i.price, i.plan).total, 0);
const offerName = o => o.title || (o.items || []).map(i => UK[i.key] ? typeOf(UK[i.key]).name + ' ' + ulabel(UK[i.key]) : '').filter(Boolean).join(', ') || 'Без названия';
function storeOffer(status){
  if (!OFFER.items.length) {toast('Добавьте в КП хотя бы один юнит'); return false}
  OFFER.updated = today(); if (status) OFFER.status = status;
  const i = OFFERS.findIndex(o => o.id === OFFER.id); const copy = JSON.parse(JSON.stringify(OFFER));
  if (i >= 0) OFFERS[i] = copy; else OFFERS.unshift(copy);
  saveOffers(); saveDraft();
  api('saveOffer', {agentId:ME && ME.id, phone:ME && ME.phone, token:ME && ME.token, offer:copy, summary:{name:offerName(copy), total:offerTotal(copy), units:copy.items.map(x => x.key).join(', ')}}).then(r => {if (r && (r.error === 'auth' || r.error === 'blocked')) {toast(errText(r), 5000); logout()}});
  return true;
}

/* ---------- render: landing ---------- */
const brandHtml = light => '<a class="brand' + (light ? ' light' : '') + '" href="#/"><img src="img/' + (light ? 'logo-dt-w' : 'logo-dt') + '.png" alt="Dörter Construction"><span data-notr>' + esc(I18.tr('Портал агента')).replace(' ', ' <br>') + '</span></a>';
function landing(){
  const all = UNITS.filter(u => u.st === 'a'), ph = PJ.ar, newP = D.projects.filter(p => !p.resale), ready = D.projects.filter(p => p.resale);
  return `<div class="pub">
  <header class="nav" id="nav"><div class="wrap">${brandHtml(true)}
    <nav class="links"><a href="#projects">Проекты</a><a href="#ready">Готовое жильё</a><a href="#how">Как это работает</a><a href="#contacts">Контакты</a></nav>
    <div class="nav-r">${langSel('dk')}${ME ? `<a class="btn sm gold" href="#/units">Мой кабинет</a>` : `<button class="btn sm ghost-w" data-act="login">Войти</button><button class="btn sm gold" data-act="reg">Регистрация</button>`}</div>
  </div></header>
  <section class="hero">
    <div class="hero-bg" style="background-image:url(${img('ar-hero')})"></div>
    <div class="wrap hero-in">
      <div class="eyebrow">Портал партнёров · Северный Кипр</div>
      <h1>Продавайте <i>проекты</i><br>Dörter Construction</h1>
      <p>Свободные юниты всех проектов по свежим прайс-листам, рендеры, планировки и калькулятор рассрочки. КП в PDF и WhatsApp за минуту — с логотипом застройщика или под брендом вашего агентства.</p>
      <div class="cta">${ME ? `<a class="btn gold" href="#/units">Открыть подбор ${ic('arrow')}</a>` : `<button class="btn gold" data-act="reg">Стать агентом ${ic('arrow')}</button><button class="btn ghost-w" data-act="login">У меня есть аккаунт</button>`}</div>
    </div>
    <img class="hero-logo" src="img/logo-dt-w.png" alt="">
    <div class="hero-band"><div class="wrap">
      <div><b>${all.length}</b><span>свободных юнитов</span></div>
      <div><b>${D.projects.length}</b><span>проектов: курорты, виллы, готовое жильё</span></div>
      <div><b>${money(minPrice(all))}</b><span>минимальная цена</span></div>
      <div><b>£5 000</b><span>депозит для брони юнита</span></div>
    </div></div>
  </section>
  <section id="projects" class="sec"><div class="wrap">
    <div class="sh"><div><div class="eyebrow dk">Проекты в продаже</div><h2>Новые проекты <i>у моря</i></h2></div><p>Искеле, Богаз, Лонг-Бич, Ени-Богазичи и Фамагуста. Наличие и цены — по прайс-листам Dörter, статусы обновляет менеджер застройщика.</p></div>
    <div class="pcards">${newP.map(pcard).join('')}</div>
  </div></section>
  <section id="feat" class="sec feat-ev"><div class="wrap fe">
    <div class="fe-ph" style="background-image:url(${img('ar-g1')})"></div>
    <div class="fe-t"><div class="eyebrow dk">Самый большой выбор</div><h2>${esc(ph.name)}</h2>
      <p>${esc(ph.about[0])}</p>
      <ul class="fe-l">${ph.facts.map(([b, s]) => `<li><b>${esc(b)}</b><span>${esc(s)}</span></li>`).join('')}</ul>
      ${ME ? `<a class="btn gold" href="#/p/ar">Открыть проект ${ic('arrow')}</a>` : `<button class="btn gold" data-act="reg">Получить доступ к ценам ${ic('arrow')}</button>`}
    </div>
  </div></section>
  <section id="ready" class="sec"><div class="wrap">
    <div class="sh"><div><div class="eyebrow dk">Готовое жильё</div><h2>Можно <i>смотреть вживую</i></h2></div><p>Построенные комплексы Dörter с реальными фото — для клиентов, которым нужно жильё или аренда сразу.</p></div>
    <div class="pcards three">${ready.map(pcard).join('')}</div>
  </div></section>
  <section id="how" class="sec how"><div class="wrap">
    <div class="sh"><div><div class="eyebrow dk">Как это работает</div><h2>КП в два клика</h2></div></div>
    <ol class="steps">
      <li><b>Регистрация</b><span>Имя, агентство, WhatsApp и email. Вход по номеру и паролю с любого устройства.</span></li>
      <li><b>Подбор юнита</b><span>Фильтры по проекту, типу, спальням и бюджету. У каждого юнита площади, террасы, рендеры и планировки.</span></li>
      <li><b>Рассрочка</b><span>Планы застройщика: 70% + 12 месяцев, рассрочка до и после ключей, 100% или свой график.</span></li>
      <li><b>КП в PDF и WhatsApp</b><span>С логотипом Dörter или под брендом вашего агентства. Без персональных данных клиента.</span></li>
    </ol>
  </div></section>
  <footer class="foot" id="contacts"><div class="wrap">
    ${brandHtml(true)}
    <div class="fc"><b>Отдел продаж Dörter</b>${D.company.phones.map(([p, l]) => `<a href="tel:${p.replace(/\s/g, '')}">${p} <small>${l}</small></a>`).join('')}</div>
    <div class="fc"><b>Почта и офис</b>${D.company.emails.map(e => `<a href="mailto:${e}">${e}</a>`).join('')}<span>${esc(D.company.address)}</span></div>
    <div class="fc"><b>Данные</b><a href="#/admin">Вход для менеджера</a><span>Цены и статусы — прайс-листы застройщика, обновлено ${fdate(D.updated)}.</span></div>
  </div></footer></div>`;
}

/* ---------- auth modal ---------- */
function authHtml(mode){
  const reg = mode === 'reg';
  return `<div class="auth"><div class="auth-ph" style="background-image:url(${img(reg ? 'tl-hero' : 'ar-hero', 1)})"><div><img src="img/logo-dt-w.png" alt=""><ul><li>Актуальные цены и наличие</li><li>Калькулятор рассрочки</li><li>КП с логотипом и без</li></ul></div></div>
  <form class="auth-f" id="authf" novalidate data-mode="${mode}">
    <div class="eyebrow dk">${reg ? 'Регистрация агента' : 'Вход для агентов'}</div>
    <h3>${reg ? 'Создайте кабинет' : 'С возвращением'}</h3>
    ${reg ? `<div class="two"><label class="fl"><span>Имя</span><input name="fn" autocomplete="given-name" required></label><label class="fl"><span>Фамилия</span><input name="ln" autocomplete="family-name" required></label></div>
    <label class="fl"><span>Агентство</span><input name="agency" autocomplete="organization" placeholder="Если работаете самостоятельно — «частный агент»" required></label>
    <div class="two"><label class="fl"><span>Город / страна</span><input name="city"></label><label class="fl"><span>Email</span><input name="email" type="email" autocomplete="email" required></label></div>` : ''}
    <label class="fl"><span>Телефон / WhatsApp</span><input name="phone" type="tel" autocomplete="tel" placeholder="+7 900 000 00 00" required></label>
    <label class="fl"><span>Пароль${reg ? ' (минимум 6 символов)' : ''}</span><span class="pw"><input name="pass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="6" required><button type="button" class="eyeb" data-act="eyepass" aria-label="Показать пароль">${ic('eye')}</button></span></label>
    ${reg ? '<label class="cons"><input type="checkbox" name="ok" checked> Согласен на передачу моих контактов застройщику Dörter Construction</label>' : ''}
    <div class="err" id="autherr"></div>
    <button class="btn gold wide">${reg ? 'Создать кабинет' : 'Войти'}</button>
    ${reg ? '' : '<p class="forgot">Забыли пароль? Напишите менеджеру Dörter — он сбросит пароль, и вы войдёте с новым.</p>'}
    <p class="switch">${reg ? 'Уже есть аккаунт? <a href="#/login">Войти</a>' : 'Нет аккаунта? <a href="#/register">Зарегистрироваться</a>'}</p>
  </form></div>`;
}
async function submitAuth(f){
  const fd = Object.fromEntries(new FormData(f)); const err = $('#autherr'); err.textContent = '';
  const reg = f.dataset.mode === 'reg';
  if (phoneKey(fd.phone).length < 9) return err.textContent = 'Укажите телефон полностью, с кодом страны, например +90 533 123 45 67.';
  if ((fd.pass || '').length < 6) return err.textContent = 'Пароль — минимум 6 символов.';
  if (reg && fd.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fd.email.trim())) return err.textContent = 'Проверьте email.';
  if (reg && (!fd.fn.trim() || !fd.agency.trim())) return err.textContent = 'Заполните имя и агентство.';
  if (reg && !(fd.email || '').trim()) return err.textContent = 'Укажите email — по нему менеджер сможет связаться с вами.';
  if (reg && !fd.ok) return err.textContent = 'Нужно согласие на передачу контактов.';
  const b = $('button', f); b.disabled = true; b.textContent = 'Подождите…';
  const e = reg ? await register(fd) : await login(fd.phone, fd.pass);
  b.disabled = false; b.textContent = reg ? 'Создать кабинет' : 'Войти';
  if (e) return err.textContent = e;
  dlgClose(); loadMine(); location.hash = PENDING || '#/units'; PENDING = null; render();
  toast(reg ? 'Кабинет создан. Добро пожаловать!' : 'Здравствуйте, ' + ME.fn + '!');
}

/* ---------- shell ---------- */
const VIEWS = [['units', 'Подбор', 'grid'], ['projects', 'Проекты', 'home'], ['offer', 'Конструктор КП', 'calc'], ['offers', 'Мои КП', 'doc'], ['docs', 'Материалы', 'folder'], ['me', 'Профиль', 'user']];
function shell(view, body){
  return `<div class="app">
  <aside class="side" id="side">${brandHtml(true)}
    <nav>${VIEWS.map(([v, n, i]) => `<a href="#/${v}" class="${view === v ? 'on' : ''}">${ic(i)}<span>${n}</span>${v === 'offer' ? `<em id="kpn"${OFFER.items.length ? '' : ' hidden'}>${OFFER.items.length}</em>` : ''}</a>`).join('')}
    <div class="side-sec">Проекты</div>${D.projects.map(p => {const n = UNITS.filter(u => u.pid === p.id && u.st === 'a').length; return `<a class="pj" href="#/units" data-act="flt" data-p="${p.id}"><i></i><span>${esc(p.short)}</span><small>${n}</small></a>`}).join('')}</nav>
    ${langHtml('side-l')}
    <div class="side-me"><div class="av">${esc(((ME.fn || '')[0] || '') + ((ME.ln || '')[0] || ''))}</div><div><b>${esc(ME.fn + ' ' + (ME.ln || ''))}</b><span>${esc(ME.agency || '')}</span></div><button data-act="logout" title="Выйти" aria-label="Выйти">${ic('out')}</button></div>
  </aside>
  <div class="main"><div class="topm"><button class="burger" data-act="menu" aria-label="Меню">${ic('menu')}</button>${brandHtml(true)}${langSel('top-l')}<a href="#/offer" class="kpbtn">${ic('calc')}<em>${OFFER.items.length}</em></a></div>${body}</div></div>`;
}
function navBadge(){const e = $('#kpn'); if (e) {e.textContent = OFFER.items.length; e.hidden = !OFFER.items.length} const m = $('.kpbtn em'); if (m) m.textContent = OFFER.items.length}
const head = (title, sub, right = '') => `<header class="vh"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right}</header>`;

/* ---------- units view ---------- */
let F = {p:'all', ph:'all', r:'all', t:'all', st:'a', max:0, q:'', sort:'price', view:'cards', ...store.get('dt-filter', {})};
let SHOWN = 48;
function unitCard(u){
  const t = typeOf(u), p = PJ[u.pid], on = inOffer(u.key);
  return `<article class="uc st-${u.st}">
    <a class="uc-ph" href="#/u/${u.pid}/${encodeURIComponent(u.id)}" style="background-image:url(${img(cover(u), 1)})"><span class="tag">${esc(p.short)}${u.ph ? ' · ' + u.ph : ''}</span>${u.st !== 'a' ? `<span class="tag st st-${u.st}">${ST[u.st]}</span>` : ''}${p.resale && u.st === 'a' ? '<span class="tag real">Готово · реальные фото</span>' : ''}</a>
    <div class="uc-b">
      <div class="uc-t"><a href="#/u/${u.pid}/${encodeURIComponent(u.id)}"><b>${esc(t.name)}</b> <span>${esc(sid(u))}</span></a><em>${esc(u.rooms)}</em></div>
      <div class="uc-k">${esc(u.floor || kindOf(u))}</div>
      <div class="uc-s">${[m2(area(u)), u.ter ? 'терраса ' + m2(u.ter) : '', u.roof ? 'крыша ' + m2(u.roof) : '', u.pool ? 'бассейн ' + m2(u.pool) : ''].filter(Boolean).map(esc).join(' · ')}</div>
      <div class="uc-f"><div class="pr">${u.price ? money(u.price) : 'Цена по запросу'}${u.unf ? `<small>без мебели ${money(u.unf)}</small>` : ''}</div>
      ${u.st === 'a' && u.price ? `<button class="btn sm ${on ? 'on' : 'line'}" data-act="add" data-key="${u.key}">${on ? ic('check') + 'В КП' : ic('plus') + 'В КП'}</button>` : ''}</div>
    </div></article>`;
}
function filtered(){
  const q = (F.q || '').toLowerCase().trim();
  let us = UNITS.filter(u => (F.p === 'all' || u.pid === F.p) && (F.ph === 'all' || F.p === 'all' || String(u.ph) === F.ph) && (F.t === 'all' || F.p === 'all' || u.t === F.t) && catOk(u, F.r) && (F.st === 'all' || u.st === F.st) && (!F.max || (u.price && u.price <= F.max)));
  if (q) us = us.filter(u => (uname(u) + ' ' + u.id + ' ' + PJ[u.pid].name + ' ' + kindOf(u) + ' ' + (u.floor || '') + ' ' + (u.note || '') + ' ' + (u.blk || '') + ' ' + (u.pool ? 'бассейн' : '') + ' ' + (u.roof ? 'крыша' : '')).toLowerCase().includes(q));
  const k = F.sort; us.sort((a, b) => k === 'price' ? (a.price || 9e9) - (b.price || 9e9) : k === 'pricedesc' ? (b.price || 0) - (a.price || 0) : k === 'area' ? (area(b) || 0) - (area(a) || 0) : k === 'm2' ? (a.price && area(a) ? a.price / area(a) : 9e9) - (b.price && area(b) ? b.price / area(b) : 9e9) : 0);
  return us;
}
function unitsView(){
  const us = filtered(), p = F.p !== 'all' && PJ[F.p];
  const maxes = [0, 200000, 300000, 500000, 750000, 1000000, 1500000, 2000000];
  const free = UNITS.filter(u => u.st === 'a');
  const minP = Math.min(...free.filter(u => u.price).map(u => u.price));
  const kpi = `<div class="kpis"><div class="k"><span>Свободно сейчас</span><b>${free.length}</b><em>из ${UNITS.length} юнитов</em></div><div class="k"><span>Проектов</span><b>${D.projects.length}</b><em>${D.projects.filter(p => !p.resale).length} в продаже + готовое жильё</em></div><div class="k"><span>Вход от</span><b>${money(minP)}</b><em>депозит £5 000</em></div><a class="k" href="#/offers"><span>Мои КП</span><b>${OFFERS.length}</b><em>${OFFER.items.length ? 'в конструкторе: ' + OFFER.items.length : 'соберите первое КП'}</em></a></div>`;
  return head('Подбор юнитов', `Цены по прайс-листам застройщика, обновлено ${esc(dmy(new Date(D.updated)))}`, `<div class="seg vtog" data-f="view"><button aria-pressed="${F.view !== 'table'}" data-v="cards">Карточки</button><button aria-pressed="${F.view === 'table'}" data-v="table">Таблица</button></div>`) + kpi + `
  <div class="flt" id="flt">
    <div class="seg" data-f="p">${[['all', 'Все проекты'], ...D.projects.map(p => [p.id, p.short])].map(([v, n]) => `<button aria-pressed="${F.p === v}" data-v="${v}">${esc(n)}</button>`).join('')}</div>
    <div class="seg" data-f="r">${CAT.map(([v, n]) => `<button aria-pressed="${F.r === v}" data-v="${v}">${n}</button>`).join('')}</div>
    <div class="flt-r">
      ${p && p.phases ? `<label class="sel"><span>Фаза</span><select data-f="ph"><option value="all">все фазы</option>${Object.entries(p.phases).map(([k, n]) => `<option value="${k}"${F.ph === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
      ${p && p.types.length > 1 ? `<label class="sel"><span>Тип</span><select data-f="t"><option value="all">все типы</option>${p.types.map(t => `<option value="${t.id}"${F.t === t.id ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>` : ''}
      <label class="sel"><span>Бюджет до</span><select data-f="max">${maxes.map(m => `<option value="${m}"${F.max == m ? ' selected' : ''}>${m ? money(m) : 'любой'}</option>`).join('')}</select></label>
      <label class="sel"><span>Статус</span><select data-f="st">${[['a', 'Свободные'], ['all', 'Все'], ['r', 'Резерв'], ['s', 'Проданные']].map(([v, n]) => `<option value="${v}"${F.st === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="sel"><span>Сортировка</span><select data-f="sort">${[['price', 'Сначала дешевле'], ['pricedesc', 'Сначала дороже'], ['area', 'По площади'], ['m2', 'Цена за м²']].map(([v, n]) => `<option value="${v}"${F.sort === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="srch">${ic('eye')}<input type="search" placeholder="Поиск: A1-6, вилла, бассейн, крыша…" value="${esc(F.q)}" data-f="q"></label>
    </div>
  </div>
  <div class="cnt">${us.length} ${plural(us.length, 'юнит', 'юнита', 'юнитов')}${F.p !== 'all' || F.r !== 'all' || F.max || F.q || F.st !== 'a' ? ' · <button class="lnk" data-act="freset">Сбросить фильтры</button>' : ''}</div>
  <div class="${F.view === 'table' ? 'utab' : 'ugrid'}" id="ugrid">${gridHtml(us)}</div>`;
}
function unitRow(u){
  const t = typeOf(u), p = PJ[u.pid], on = inOffer(u.key), h = '#/u/' + u.pid + '/' + encodeURIComponent(u.id);
  return `<tr class="st-${u.st}"><td><a href="${h}"><b>${esc(sid(u))}</b></a><small>${esc(p.short)}${u.ph ? ' · фаза ' + u.ph : ''}</small></td><td>${esc(t.name)}<small>${esc(u.floor || kindOf(u))}</small></td><td>${esc(u.rooms)}</td><td class="nw">${esc(m2(area(u)))}<small>${[u.ter ? 'терр. ' + m2(u.ter) : '', u.roof ? 'крыша ' + m2(u.roof) : '', u.pool ? 'бассейн ' + m2(u.pool) : ''].filter(Boolean).map(esc).join(' · ')}</small></td><td class="r nw">${u.price ? money(u.price) : 'Цена по запросу'}${u.unf ? `<small>без мебели ${money(u.unf)}</small>` : ''}</td><td class="nw">${u.st === 'a' && u.price ? `<button class="addb ${on ? 'on' : ''}" data-act="add" data-key="${u.key}">${on ? '✓ В КП' : '+ КП'}</button>` : `<span class="stb st-${u.st}">${ST[u.st]}</span>`}</td></tr>`;
}
function gridHtml(us){
  if (F.view === 'table') return (us.length ? `<div class="scroll"><table class="ulist"><thead><tr><th>Юнит</th><th>Тип</th><th>Комнаты</th><th>Площадь</th><th class="r">Цена</th><th></th></tr></thead><tbody>${us.slice(0, SHOWN).map(unitRow).join('')}</tbody></table></div>` : '<div class="empty">Ничего не найдено. Измените фильтры.</div>') + (us.length > SHOWN ? `<div class="more"><button class="btn line" data-act="more">Показать ещё ${Math.min(48, us.length - SHOWN)} из ${us.length - SHOWN}</button></div>` : '');
  return (us.slice(0, SHOWN).map(unitCard).join('') || '<div class="empty">Ничего не найдено. Измените фильтры.</div>') + (us.length > SHOWN ? `<div class="more"><button class="btn line" data-act="more">Показать ещё ${Math.min(48, us.length - SHOWN)} из ${us.length - SHOWN}</button></div>` : '');
}

/* ---------- unit page ---------- */
function specRows(u){
  const t = typeOf(u), p = PJ[u.pid];
  return [
    ['Проект', p.name + ' · ' + p.place], ['Фаза', phName(u)], ['Тип', t.name + ' — ' + t.cat], ['Номер', u.id.replace(/^\d-/, '')], ['Блок', u.blk],
    ['Комнат', u.rooms], ['Расположение', u.floor], ['Площадь (gross)', m2(area(u))], ['Площадь (net)', u.gross && u.net ? m2(u.net) : ''], ['Терраса', m2(u.ter)], ['Терраса на крыше', m2(u.roof)],
    ['Сад', m2(u.garden)], ['Участок', m2(u.plot)], ['Свой бассейн', m2(u.pool)], ['Общий бассейн рядом', m2(u.cpool)], ['Общая полезная площадь', m2(usable(u))],
    ['Комплектация', u.note || (u.unf ? 'С мебелью и техникой (есть цена без мебели)' : '')], ['Цена без мебели', u.unf ? money(u.unf) : ''],
    ['Статус', ST[u.st]], ['Сдача', p.status], ['Прайс-лист', fdate(u.upd)]
  ].filter(r => r[1]);
}
function gallery(list, cls = ''){
  return `<div class="gal ${cls}">${list.map((g, i) => `<button class="g${i === 0 ? ' big' : ''}" data-act="lb" data-list="${esc(list.join(','))}" data-i="${i}" style="background-image:url(${img(g, i ? 1 : 0)})" aria-label="Фото ${i + 1}"></button>`).join('')}</div>`;
}
let CALC = null;
function unitView(pid, id){
  const u = UK[pid + ':' + id]; if (!u) return head('Юнит не найден', '<a href="#/units">Вернуться к подбору</a>');
  const t = typeOf(u), p = PJ[u.pid];
  const ext = [...t.ext, ...p.gallery.filter(g => !t.ext.includes(g))].slice(0, 5);
  if (!CALC || CALC.key !== u.key) {const it = OFFER.items.find(i => i.key === u.key); CALC = {key:u.key, price:it ? it.price : u.price, unf:it ? !!it.unf : false, plan:it ? {...it.plan} : planFor(u)}}
  return `<div class="crumbs"><a href="#/units">${ic('back')} Подбор</a> / <a href="#/p/${p.id}">${esc(p.name)}</a> / ${esc(ulabel(u))}</div>
  <div class="uhead"><div><div class="eyebrow dk">${esc(p.name)} · ${esc(p.place)}</div><h1>${esc(t.name)} <span>${esc(ulabel(u))}</span></h1><p>${esc([u.rooms, m2(area(u)), u.floor, u.pool ? 'свой бассейн ' + m2(u.pool) : '', u.roof ? 'крыша ' + m2(u.roof) : ''].filter(Boolean).join(' · '))}</p></div>
  <div class="uh-r"><div class="pr">${u.price ? money(u.price) : 'Цена по запросу'}</div>${u.unf ? `<small class="unf">без мебели ${money(u.unf)}</small>` : ''}<span class="stb st-${u.st}">${ST[u.st]}</span></div></div>
  ${gallery(ext, 'g5')}
  <div class="ucols">
    <div class="ucol-l">
      <section class="card"><h3>Характеристики</h3><dl class="spec">${specRows(u).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      </section>
      <section class="card"><h3>О доме</h3><p>${esc(t.desc)}</p>${t.feat.length ? `<ul class="feat">${t.feat.map(f => `<li>${ic('check')}${esc(f)}</li>`).join('')}</ul>` : ''}</section>
      ${t.plans.length ? `<section class="card"><h3>Планировки</h3><div class="plans">${t.plans.map(([s, c], i) => `<figure><button data-act="lb" data-list="${esc(t.plans.map(x => x[0]).join(','))}" data-i="${i}" style="background-image:url(${img(s, 1)})" aria-label="${esc(c)}"></button><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div></section>` : ''}
      ${t.real && t.real.length ? `<section class="card"><h3>Реальные фото</h3>${gallery(t.real, 'g3')}<p class="muted">${esc(t.realNote || 'Готовый дом сегодня')}.</p></section>` : ''}
      ${t.int.length ? `<section class="card"><h3>Интерьеры</h3>${gallery(t.int, 'g3')}<p class="muted">3D-визуализация застройщика: пример отделки и меблировки, итоговый вид может отличаться.</p></section>` : ''}
      ${PJ[u.pid].amen && PJ[u.pid].amen.length ? `<section class="card"><h3>В комплексе</h3><ul class="amen">${PJ[u.pid].amen.slice(0, 10).map(x => `<li>${ic('check')}${esc(x)}</li>`).join('')}</ul></section>` : ''}
    </div>
    <div class="ucol-r"><section class="card calc" id="calc">${calcHtml(u)}</section></div>
  </div>`;
}
function calcHtml(u){
  const c = CALC, p = c.plan, s = schedule(c.price, p), on = inOffer(u.key);
  const fld = (k, l, v, o = {}) => `<label class="fl sm"><span>${l}</span><input data-c="${k}" type="${o.type || 'number'}" value="${esc(v)}"${o.step ? ' step="' + o.step + '"' : ''}${o.min != null ? ' min="' + o.min + '"' : ''}${o.max != null ? ' max="' + o.max + '"' : ''}></label>`;
  return `<div class="calc-h"><h3>Калькулятор рассрочки</h3><span>${esc(PLANS[p.id] ? PLANS[p.id].t : '')}</span></div>
  <div class="presets">${plansOf(u.pid).map(P => `<button aria-pressed="${p.id === P.id}" data-act="preset" data-id="${P.id}">${esc(P.n)}</button>`).join('')}</div>
  <div class="cgrid">
    ${u.unf ? `<label class="fl sm"><span>Комплектация</span><select data-c="unf"><option value="0"${c.unf ? '' : ' selected'}>С мебелью — ${money(u.price)}</option><option value="1"${c.unf ? ' selected' : ''}>Без мебели — ${money(u.unf)}</option></select></label>` : ''}
    ${fld('price', 'Цена по прайсу, £', c.price, {step:1000, min:0})}
    ${fld('disc', 'Скидка, £', p.disc || 0, {step:1000, min:0})}
    ${fld('dep', 'Депозит, £', p.dep, {step:500, min:0})}
    <label class="fl sm"><span>Первый взнос: <b id="downv">${p.down}%</b></span><input data-c="down" type="range" min="10" max="100" step="5" value="${p.down}"></label>
    ${p.down < 100 ? fld('downN', 'Первый взнос частями, мес.', p.downN || 1, {min:1, max:12}) : ''}
    ${p.down < 100 ? (p.keys ? `${fld('keysDate', 'Дата ключей', p.keysDate || '', {type:'month'})}${fld('keysShare', 'До ключей, % цены', p.keysShare, {min:0, max:90})}${fld('after', 'Платежей после ключей', p.after, {min:0, max:60})}` : fld('n', 'Количество платежей', p.n, {min:1, max:120})) : ''}
    ${p.down < 100 ? `<label class="fl sm"><span>Периодичность</span><select data-c="every">${[1, 2, 3, 6].map(e => `<option value="${e}"${p.every == e ? ' selected' : ''}>${everyName(e)}</option>`).join('')}</select></label>${fld('mk', 'Наценка за рассрочку, %', p.mk || 0, {min:0, max:50, step:0.5})}` : ''}
    ${fld('start', 'Дата бронирования', p.start || today(), {type:'date'})}
  </div>
  <div class="sumbox">
    <div class="big"><span>Итого к оплате</span><b>${money(s.total)}</b>${s.disc ? `<small>скидка ${money(s.disc)}</small>` : ''}${s.markup ? `<small>с наценкой ${money(s.markup)}</small>` : ''}</div>
    <div class="kv"><span>Первый взнос ${s.downPct}%${s.downN > 1 ? ' · ' + s.downN + ' × ' + money((s.downTotal - s.dep) / s.downN) : ''}</span><b>${money(s.downTotal)}</b></div>
    ${s.n ? `<div class="kv"><span>${s.n} ${plural(s.n, 'платёж', 'платежа', 'платежей')} ${everyName(s.every)}</span><b>${s.n1 && s.n2 ? money(s.inst[0].a) + ' / ' + money(s.inst[s.inst.length - 1].a) : money(s.perInst)}</b></div>
    <div class="kv"><span>Последний платёж</span><b>${dmy(s.end)}</b></div>` : ''}
    ${bar(s)}
  </div>
  <details class="sched" open><summary>График платежей · ${s.rows.length} ${plural(s.rows.length, 'строка', 'строки', 'строк')}</summary>${schedTable(s)}</details>
  <div id="exu">${extrasHtml(s.net, u.pid, u.t)}</div>
  <div class="calc-a">${u.st === 'a' && u.price ? `<button class="btn gold wide" data-act="addcalc" data-key="${u.key}">${on ? ic('check') + 'Обновить в КП' : ic('plus') + 'Добавить в КП с этим планом'}</button>` : (u.st === 'a' ? '<div class="muted">Актуальную цену уточните у менеджера застройщика: прайс-лист проекта обновляется.</div>' : '<div class="muted">Юнит не в продаже</div>')}
  ${on ? `<a class="btn line wide" href="#/offer">Открыть конструктор КП ${ic('arrow')}</a>` : ''}</div>`;
}
function bar(s){
  const segs = [['dep', 'Депозит', s.dep], ['down', 'Первый взнос', s.downTotal - s.dep], ['pre', 'До ключей', s.rows.filter(r => r.k === 'pre').reduce((a, r) => a + r.a, 0)], ['inst', 'Рассрочка', s.rows.filter(r => r.k === 'inst').reduce((a, r) => a + r.a, 0)], ['post', 'После ключей', s.rows.filter(r => r.k === 'post').reduce((a, r) => a + r.a, 0)]].filter(x => x[2] > 0.5);
  return `<div class="bar">${segs.map(([k, , a]) => `<i class="b-${k}" style="flex:${a}"></i>`).join('')}</div><div class="legend">${segs.map(([k, n, a]) => `<span><i class="b-${k}"></i>${n} ${Math.round(a / s.total * 100)}%</span>`).join('')}</div>`;
}
function schedTable(s){
  return `<table class="st"><thead><tr><th>Дата</th><th>Платёж</th><th>Сумма</th><th>Остаток</th></tr></thead><tbody>${s.rows.map(r => `<tr class="k-${r.k}"><td>${dmy(r.d)}</td><td>${esc(r.l)}</td><td>${money(r.a)}</td><td>${money(r.left)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">Итого</td><td>${money(s.total)}</td><td></td></tr></tfoot></table>`;
}
/* A new periodicity keeps the term in months, so the last payment stays put:
   36 monthly payments become 12 quarterly ones (not 36 quarters), 5 quarterly after keys become 15 monthly. */
function setEvery(P, e){
  const o = Math.max(1, num(P.every) || 1); e = Math.max(1, e || 1);
  if (num(P.after) > 0) {P.afterM = P.afterM || num(P.after) * o; P.after = Math.max(1, Math.round(P.afterM / e))}
  if (num(P.n) > 0) {P.nM = P.nM || num(P.n) * o; P.n = Math.max(1, Math.round(P.nM / e))}
  P.every = e;
}
function calcInput(e){
  const k = e.target.dataset.c; if (!k || !CALC) return;
  const v = e.target.value;
  if (k === 'unf') {const u = UK[CALC.key]; CALC.unf = v === '1'; CALC.price = CALC.unf ? u.unf : u.price}
  else if (k === 'price') CALC.price = num(v);
  else if (['keysDate', 'start'].includes(k)) CALC.plan[k] = v;
  else if (k === 'every') setEvery(CALC.plan, num(v));
  else {CALC.plan[k] = num(v); if (k === 'after') delete CALC.plan.afterM; if (k === 'n') delete CALC.plan.nM}
  if (k === 'down') {const b = $('#downv'); if (b) b.textContent = v + '%'}
  if (e.type === 'change' || k !== 'down') refreshCalc(e.target);
}
function refreshCalc(focusEl){
  const box = $('#calc'), u = CALC && UK[CALC.key]; if (!box || !u) return;
  const k = focusEl && focusEl.dataset.c, open = $('.sched', box) && $('.sched', box).open;
  box.innerHTML = calcHtml(u); if (open === false && $('.sched', box)) $('.sched', box).open = false;
  if (k) {const el = $('[data-c="' + k + '"]', box); if (el && el.type !== 'range' && el.tagName !== 'SELECT') {el.focus(); try {const l = el.value.length; el.setSelectionRange && el.type === 'text' && el.setSelectionRange(l, l)} catch (x) {}}}
  if (inOffer(CALC.key)) {const it = OFFER.items.find(i => i.key === CALC.key); it.price = CALC.price; it.unf = CALC.unf; it.plan = {...CALC.plan}; saveDraft()}
}

/* ---------- projects ---------- */
function projectsView(){
  return head('Проекты', 'Описание, генплан, инфраструктура и материалы застройщика') + `<div class="pcards in">${D.projects.map(pcard).join('')}</div>`;
}
function pcard(p){
  const a = avail(p);
  return `<a class="pcard" href="${ME ? '#/p/' + p.id : '#/login'}" data-pid="${p.id}"><div class="ph" style="background-image:url(${img(p.hero, 1)})"><span class="chip">${esc(p.status)}</span>${p.logo ? `<img class="plogo" src="img/logo-${p.logo}-w.png" alt="">` : ''}</div><div class="pc-b"><div class="eyebrow dk">${esc(p.place)}${p.resale ? ' · готовое жильё' : ''}</div><h3>${esc(p.name)}</h3><p>${esc(p.lead)}</p><div class="pc-f"><div><b>${a.length}</b><span>${plural(a.length, 'свободный юнит', 'свободных юнита', 'свободных юнитов')}</span></div><div><b>${fromPrice(a)}</b><span>${[...new Set(a.map(u => u.rooms))].sort().join(' · ') || 'всё продано'}</span></div></div></div></a>`;
}
function projectView(pid){
  const p = PJ[pid]; if (!p) return head('Проект не найден', '');
  const a = avail(p);
  const byType = p.types.map(t => ({t, us:UNITS.filter(u => u.pid === p.id && u.t === t.id)})).filter(x => x.us.some(u => u.st !== 's'));
  const phs = p.phases ? Object.entries(p.phases).map(([k, n]) => {const us = p.units.filter(u => String(u.ph) === k); return [n, us.filter(u => u.st === 'a').length, us.length]}) : [];
  return `<div class="crumbs"><a href="#/projects">${ic('back')} Проекты</a> / ${esc(p.name)}</div>
  <section class="phero" style="background-image:linear-gradient(180deg,rgba(20,22,24,.05),rgba(20,22,24,.78)),url(${img(p.hero)})">${p.logo ? `<img class="plogo" src="img/logo-${p.logo}-w.png" alt="${esc(p.name)}">` : ''}<div><div class="eyebrow">${esc(p.place)} · ${esc(p.status)}</div><h1>${esc(p.name)} <i>${esc(p.sub)}</i></h1><p>${esc(p.lead)}</p>
  <div class="pacts"><a class="btn sm gold" href="#/units" data-act="flt" data-p="${p.id}">${ic('grid')} Свободные юниты · ${a.length}</a><a class="btn sm ghost-w" href="${p.folder}" target="_blank" rel="noopener">${ic('folder')} Папка на Drive</a></div></div></section>
  <div class="pfacts">${p.facts.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>
  <div class="pcols"><section class="card"><h3>О проекте</h3>${p.about.map(x => `<p>${esc(x)}</p>`).join('')}${phs.length ? `<div class="phs">${phs.map(([n, f, t]) => `<div><b>${esc(n)}</b><span>${f} свободно из ${t}</span></div>`).join('')}</div>` : ''}</section>
  <section class="card"><h3>Почему клиенту стоит купить</h3><ul class="inv">${p.inv.map(([t, x]) => `<li><b>${esc(t)}</b><span>${esc(x)}</span></li>`).join('')}</ul></section></div>
  <section class="card"><div class="ch"><h3>Свободные юниты · ${a.length}</h3><a href="#/units" data-act="flt" data-p="${p.id}">Открыть в подборе ${ic('arrow')}</a></div>
  ${byType.map(({t, us}) => {const live = us.filter(u => u.st !== 's'); return `<div class="tblock"><div class="tb-h"><img src="${img(t.ext[0], 1)}" alt=""><div><b>${esc(t.name)}</b><span>${esc(t.cat)} · ${esc(t.blocks)} · свободно ${us.filter(u => u.st === 'a').length} из ${us.length}</span><p>${esc(t.desc)}</p></div></div>
  <div class="scroll"><table class="ut"><thead><tr><th>№</th>${p.phases ? '<th>Фаза</th>' : ''}<th>Комнат</th><th>Расположение</th><th>Площадь</th><th>Терраса / крыша / бассейн</th><th>Цена</th><th></th></tr></thead><tbody>${live.slice(0, 40).map(u => `<tr class="st-${u.st}"><td><a href="#/u/${p.id}/${encodeURIComponent(u.id)}">${esc(sid(u))}</a></td>${p.phases ? `<td>${esc(phName(u))}</td>` : ''}<td>${esc(u.rooms)}</td><td>${esc(u.floor)}</td><td class="nw">${esc(m2(area(u)))}</td><td>${esc([u.ter ? 'тер. ' + m2(u.ter) : '', u.roof ? 'крыша ' + m2(u.roof) : '', u.pool ? 'бассейн ' + m2(u.pool) : ''].filter(Boolean).join(' · ') || '—')}</td><td class="pr nw">${u.st === 'a' ? (u.price ? money(u.price) : 'по запросу') : ST[u.st]}</td><td>${u.st === 'a' && u.price ? `<button class="mini ${inOffer(u.key) ? 'on' : ''}" data-act="add" data-key="${u.key}" title="В КП" aria-label="В КП">${ic(inOffer(u.key) ? 'check' : 'plus')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>${live.length > 40 ? `<p class="muted">Показаны 40 из ${live.length}. <a href="#/units" data-act="flt" data-p="${p.id}" data-t="${t.id}">Все в подборе</a></p>` : ''}</div>`}).join('')}
  ${a.length ? '' : '<p>Свободных юнитов сейчас нет.</p>'}<p class="muted">Прайс-лист застройщика: ${esc(p.priceDate)}. Продано: ${p.units.filter(u => u.st === 's').length} из ${p.units.length}.</p></section>
  ${p.amen && p.amen.length ? `<section class="card"><h3>Инфраструктура комплекса</h3><ul class="amen">${p.amen.map(x => `<li>${ic('check')}${esc(x)}</li>`).join('')}</ul></section>` : ''}
  ${p.masterplan ? `<section class="card"><h3>Генплан и карта наличия</h3><button class="mp" data-act="lb" data-list="${esc([p.masterplan, p.masterplan2].filter(Boolean).join(','))}" data-i="0"><img src="${img(p.masterplan)}" alt="Генплан ${esc(p.name)}"></button><p class="muted">${esc(p.mapNote || '')}</p></section>` : ''}
  <section class="card"><h3>Галерея</h3>${gallery(p.gallery, 'g7')}</section>`;
}

/* ---------- offer builder ---------- */
function offerView(){
  const o = OFFER;
  if (!o.items.length) return head('Конструктор КП', 'Соберите коммерческое предложение для клиента') + `<div class="emptybig">${ic('calc')}<h3>В КП пока нет юнитов</h3><p>Откройте подбор, выберите юнит и настройте рассрочку — он появится здесь.</p><a class="btn gold" href="#/units">Перейти к подбору ${ic('arrow')}</a></div>`;
  const tot = offerTotal(o);
  return head('Конструктор КП', 'Без персональных данных клиента: в КП только объекты, цены и график оплаты', `<div class="vh-a"><button class="btn line" data-act="newkp">Новое КП</button></div>`) + `
  <div class="kp"${FX.attr(o)}>
    <div class="kp-l">
      <section class="card"><h3>Оформление</h3>
        <div class="brandpick">
          <label class="bp ${o.brand !== 'agent' ? 'on' : ''}"><input type="radio" name="brand" value="cc" ${o.brand !== 'agent' ? 'checked' : ''}><div class="bp-ph ig"><img src="img/logo-dt-w.png" alt=""></div><b>С логотипом Dörter</b><span>Логотип застройщика и проекта, контакты отдела продаж + ваши контакты</span></label>
          <label class="bp ${o.brand === 'agent' ? 'on' : ''}"><input type="radio" name="brand" value="agent" ${o.brand === 'agent' ? 'checked' : ''}><div class="bp-ph ag">${ME.logo ? `<img src="${ME.logo}" alt="">` : `<b>${esc(ME.agency || 'Ваше агентство')}</b>`}</div><b>Без логотипа застройщика</b><span>Под брендом вашего агентства: без названия и контактов Cyprus Constructions</span></label>
        </div>
        ${o.brand === 'agent' && !ME.logo ? `<p class="hint">Загрузите логотип агентства в <a href="#/me">профиле</a> — он появится на обложке. Без него на обложке будет название агентства.</p>` : ''}
        <div class="kplang"><span>Язык КП, PDF и текста для WhatsApp</span><div class="seg" data-notr>${I18.LANGS.map(([k, n]) => `<button type="button" data-act="kplang" data-l="${k}" aria-pressed="${kpLang() === k}">${n}</button>`).join('')}</div></div>
        ${FX.box(o)}
        <label class="fl"><span>Название КП (видите только вы)</span><input data-o="title" value="${esc(o.title)}" placeholder="Например: студии Terra Life до £120 000"></label>
        <label class="fl"><span>Комментарий для клиента (необязательно)</span><textarea data-o="note" rows="3" placeholder="Например: комплекс у моря с бассейном — удобно сдавать в аренду.">${esc(o.note)}</textarea></label>
        <div class="checks">${[['project', 'Страница о проекте'], ['plans', 'Планировки'], ['schedule', 'Полный график платежей'], ['extras', 'Дополнительные расходы (НДС, сборы)']].map(([k, n]) => `<label><input type="checkbox" data-show="${k}" ${o.show[k] ? 'checked' : ''}> ${n}</label>`).join('')}</div>
      </section>
      ${o.items.map((it, i) => kpItem(it, i)).join('')}
      ${o.items.length ? kpExtras(o) : ''}
    </div>
    <aside class="kp-r"><section class="card sticky">
      <h3>Итого по КП</h3>
      <ul class="kpsum">${o.items.map(it => {const u = UK[it.key], s = schedule(it.price, it.plan); return `<li><span>${esc(uname(u))}</span><b>${money(s.total)}</b></li>`}).join('')}</ul>
      <div class="kptot"><span>${o.items.length} ${plural(o.items.length, 'объект', 'объекта', 'объектов')}</span><b>${money(tot)}</b></div>
      ${o.items.length ? (() => {const ex = o.items.reduce((a, it) => {const u = UK[it.key]; return a + (u ? extrasTotal(extrasFor(u.pid, schedule(it.price, it.plan).net, u.t)) : 0)}, 0); return `<div class="kpex"><span>Расходы покупателя ≈</span><b>${money(ex)}</b></div><div class="kptot all"><span>Всего с расходами</span><b>${money(tot + ex)}</b></div>`})() : ''}
      <button class="btn gold wide" data-act="pdf">${ic('pdf')} Скачать PDF</button>
      <button class="btn line wide" data-act="preview">${ic('eye')} Предпросмотр</button>
      <button class="btn wa wide" data-act="wa">${ic('wa')} Отправить в WhatsApp</button>
      <button class="btn ghost wide" data-act="savekp">Сохранить в «Мои КП»</button>
      <p class="muted">${o.brand !== 'agent' ? 'PDF собирается прямо в браузере: с логотипом Dörter.' : `PDF собирается прямо в браузере, под брендом агентства: <b data-notr>${esc(ME.agency || '')}</b>`}</p>
    </section></aside>
  </div>`;
}
function kpExtras(o){
  if (o.items.length === 1) {const it = o.items[0], u = UK[it.key]; return `<section class="card">${extrasHtml(schedule(it.price, it.plan).net, u.pid, u.t)}</section>`}
  const rows = o.items.map(it => {const u = UK[it.key], net = schedule(it.price, it.plan).net, ex = extrasFor(u.pid, net, u.t); return {u, net, ex, tot:extrasTotal(ex)}});
  const all = rows.reduce((a, r) => a + r.tot, 0), first = rows[0].ex;
  return `<section class="card"><section class="exbox"><div class="ex-h"><div><span class="eyebrow dk">Расходы покупателя сверх цены</span><h3>≈ ${money(all)}</h3><small>по всем объектам КП</small></div>
    <div class="ex-o"><div class="seg sm" data-ex="first"><button aria-pressed="${EXO().first}" data-v="1">Первая недвижимость в ТРСК · 4%</button><button aria-pressed="${!EXO().first}" data-v="0">Не первая · 5,5%</button></div>
    <label class="fl sm"><span>Юрист за объект, £</span><input type="number" min="0" step="100" data-ex="lawyer" value="${EXO().lawyer}"></label></div></div>
    <div class="scroll"><table class="ut ex-tab"><thead><tr><th>Объект</th>${first.map(e => `<th class="r">${esc(e.n.replace(/\s*\(.*\)/, ''))}${e.pct ? ' ' + PC(e.pct) : ''}</th>`).join('')}<th class="r">Итого</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(uname(r.u))}</b><small>${money(r.net)}</small></td>${r.ex.map(e => `<td class="r nw">${money(e.amt)}</td>`).join('')}<td class="r nw"><b>${money(r.tot)}</b></td></tr>`).join('')}</tbody></table></div>
    <p class="muted">Ориентировочный расчёт от цены по договору. Титул: ставка Тапу для иностранного покупателя 4% за первую недвижимость и 5,5% за вторую (сниженная ставка до 05.01.2027). Платится при переоформлении, по ставке на эту дату.</p></section></section>`;
}
function kpItem(it, i){
  const u = UK[it.key]; if (!u) return '';
  const s = schedule(it.price, it.plan), t = typeOf(u);
  return `<section class="card kpi"><div class="kpi-h"><img src="${img(cover(u), 1)}" alt=""><div><div class="eyebrow dk">${esc(PJ[u.pid].name)}</div><h3>${esc(t.name)} ${esc(ulabel(u))}</h3><p>${esc([phName(u), u.rooms, m2(area(u)), u.floor].filter(Boolean).join(' · '))}</p></div>
  <div class="kpi-a"><a class="btn sm line" href="#/u/${u.pid}/${encodeURIComponent(u.id)}">${ic('edit')} Рассрочка</a><button class="mini" data-act="rm" data-key="${u.key}" title="Убрать из КП">${ic('trash')}</button></div></div>
  <div class="kpi-b"><div><span>Цена${u.unf ? (it.unf ? ' без мебели' : ' с мебелью') : ''}</span><b>${money(s.price)}</b></div>${s.disc ? `<div><span>Скидка</span><b>− ${money(s.disc)}</b></div>` : ''}<div><span>План</span><b>${esc((PLANS[it.plan.id] || {}).n || 'Свой')}</b></div><div><span>Первый взнос</span><b>${money(s.downTotal)}</b></div>${s.n ? `<div><span>Платежи</span><b>${instText(s)}</b></div>` : ''}</div>
  <p class="muted">${esc(planSummary(s))}${s.n ? ', до ' + dmy(s.end) : ''}.</p></section>`;
}

/* ---------- my offers ---------- */
function offersView(){
  return head('Мои КП', OFFERS.length ? OFFERS.length + ' ' + plural(OFFERS.length, 'предложение', 'предложения', 'предложений') : 'Сохранённые предложения появятся здесь') +
  (OFFERS.length ? `<div class="olist">${OFFERS.map(o => `<article class="oc"><div class="oc-ph" style="background-image:url(${img(UK[o.items[0] && o.items[0].key] ? cover(UK[o.items[0].key]) : 'ar-hero', 1)})"></div><div class="oc-b"><b>${esc(offerName(o))}</b><span${FX.attr(o)}>${o.items.length} ${plural(o.items.length, 'объект', 'объекта', 'объектов')} · ${money(offerTotal(o))} · ${o.brand !== 'agent' ? 'с логотипом' : 'без логотипа'}</span><small>${fdate(o.updated)} · ${o.status === 'sent' ? 'отправлено' : 'черновик'}</small></div>
  <div class="oc-a"><button class="btn sm line" data-act="open" data-id="${o.id}">${ic('edit')} Открыть</button><button class="btn sm line" data-act="dup" data-id="${o.id}">${ic('copy')} Копия</button><button class="mini" data-act="del" data-id="${o.id}" title="Удалить">${ic('trash')}</button></div></article>`).join('')}</div>`
  : `<div class="emptybig">${ic('doc')}<h3>Пока нет сохранённых КП</h3><p>Соберите первое предложение в конструкторе.</p><a class="btn gold" href="#/units">Начать подбор</a></div>`);
}

/* ---------- materials & profile ---------- */
function docsView(){
  return head('Материалы застройщика', 'Прайс-листы, рендеры, планировки, видео и документы на Google Drive Dörter') + `<div class="docs">${D.projects.map(p => `<article class="card dc"><div class="dc-ph" style="background-image:url(${img(p.gallery[1] || p.hero, 1)})"></div><h3>${esc(p.name)}</h3><p>${esc(p.place)} · прайс ${esc(p.priceDate.split(' ')[0])}</p>
  <div class="dc-l"><a href="${p.folder}" target="_blank" rel="noopener">${ic('folder')} Папка проекта на Drive</a><a href="#/p/${p.id}">${ic('home')} Страница проекта</a><a href="#/units" data-act="flt" data-p="${p.id}">${ic('grid')} Свободные юниты</a></div></article>`).join('')}
  <article class="card dc"><div class="dc-ph" style="background-image:url(${img('ar-g4', 1)})"></div><h3>Весь диск Dörter</h3><p>Видео, ход строительства, брошюры, технические спецификации</p><div class="dc-l"><a href="${D.company.drive}" target="_blank" rel="noopener">${ic('folder')} Открыть Google Drive</a><a href="${D.company.site}" target="_blank" rel="noopener">${ic('tour')} Сайт застройщика</a></div></article></div>
  <section class="card"><h3>Условия оплаты</h3><table class="ut"><thead><tr><th>План</th><th>Условия</th></tr></thead><tbody>${D.plans.map(p => `<tr><td><b>${esc(p.n)}</b></td><td>${esc(p.t)}</td></tr>`).join('')}</tbody></table><p class="muted">Планы взяты из файлов «Payment Plan» и брошюр на Google Drive Dörter. Для D'Estelle и Sakarya Green 2 план не опубликован — условия уточняйте в офисе продаж перед сделкой.</p></section>
  <section class="card"><h3>Дополнительные расходы покупателя</h3><table class="ut"><thead><tr><th>Платёж</th><th>Размер</th><th>Когда</th></tr></thead><tbody>${D.extras.map(e => `<tr><td>${esc(e.n)}${e.only ? ' <small>(' + e.only.map(x => PJ[x] ? PJ[x].name : x).join(', ') + ')</small>' : ''}</td><td>${e.id === 'title' ? '4% за первую недвижимость, 5,5% за вторую' : e.pct ? String(e.pct).replace('.', ',') + '% от цены' : e.gbp ? 'от ' + money(e.gbp) : esc(e.text)}</td><td>${esc(e.when)}</td></tr>`).join('')}</tbody></table><p class="muted">Ориентировочный расчёт от цены по договору. Титул: ставка Тапу для иностранного покупателя 4% за первую недвижимость и 5,5% за вторую (сниженная ставка до 05.01.2027). Платится при переоформлении, по ставке на эту дату.</p></section>
  <section class="card"><h3>Отдел продаж Dörter</h3><div class="contacts">${D.company.phones.map(([p, l]) => `<a href="https://wa.me/${p.replace(/\D/g, '')}" target="_blank" rel="noopener">${ic('wa')} ${p} <small>${l}</small></a>`).join('')}${D.company.emails.map(e => `<a href="mailto:${e}">${ic('doc')} ${e}</a>`).join('')}</div></section>`;
}
function meView(){
  return head('Профиль', 'Эти данные попадают в КП как ваши контакты') + `<section class="card prof"><form id="proff">
  <div class="two"><label class="fl"><span>Имя</span><input name="fn" value="${esc(ME.fn)}"></label><label class="fl"><span>Фамилия</span><input name="ln" value="${esc(ME.ln)}"></label></div>
  <div class="two"><label class="fl"><span>Агентство</span><input name="agency" value="${esc(ME.agency)}"></label><label class="fl"><span>Должность</span><input name="role" value="${esc(ME.role || '')}" placeholder="Эксперт по недвижимости"></label></div>
  <div class="two"><label class="fl"><span>Телефон / WhatsApp (логин)</span><input value="${esc(ME.phone)}" disabled></label><label class="fl"><span>Email</span><input name="email" value="${esc(ME.email || '')}"></label></div>
  <div class="two"><label class="fl"><span>Город / страна</span><input name="city" value="${esc(ME.city || '')}"></label><label class="fl"><span>Сайт или Instagram</span><input name="web" value="${esc(ME.web || '')}"></label></div>
  <div class="logo-up"><div class="lp">${ME.logo ? `<img src="${ME.logo}" alt="Логотип">` : ic('img')}</div><div><b>Логотип агентства</b><span>Для КП без логотипа застройщика. PNG или JPG, лучше на прозрачном фоне.</span><label class="btn sm line"><input type="file" accept="image/*" id="logof" hidden> Загрузить</label>${ME.logo ? '<button type="button" class="btn sm ghost" data-act="rmlogo">Убрать</button>' : ''}</div></div>
  <button class="btn gold">Сохранить</button></form></section>`;
}

/* ---------- PDF / share ---------- */
let DL = null; try {if (window.claude && window.claude.use) window.claude.use('downloads').then(x => DL = x).catch(() => {})} catch (e) {}
const TR = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const latin = s => String(s).replace(/[а-яё]/gi, c => {const l = TR[c.toLowerCase()] || ''; return c === c.toLowerCase() ? l : l.charAt(0).toUpperCase() + l.slice(1)}).replace(/№\s*/g, 'No ').replace(/[^\w.\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
const fname = () => ('KP ' + latin(offerName(OFFER)).slice(0, 60) + ' ' + fdate(today())).trim().replace(/ /g, '_') + '.pdf';
async function buildPdf(){
  const ctx = {D, PJ, UK, typeOf, kindOf, ulabel, phName, realFor, schedule, money, m2, dmy, extrasFor, specRows, planSummary, everyName, plural, PLANS, img, tr:s => I18.tr(s, kpLang()), pct:v => I18.pct ? I18.pct(v, kpLang()) : String(v).replace('.', ',') + '%'};
  toast('Собираю PDF…', 20000);
  try {const blob = await window.CCPDF.build(OFFER, ME, ctx); $('#toast').hidden = true; return blob}
  catch (e) {console.error(e); toast('Не удалось собрать PDF: ' + e.message, 5000); return null}
}
async function download(blob){
  const name = fname();
  if (DL) {try {await DL.save({filename:name, data:blob}); return true} catch (e) {if (e && /declin|cancel|abort/i.test(e.code || e.name || e.message || '')) return false}}
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
function waText(){
  const KL = kpLang(), T = x => I18.tr(x, KL), P = v => I18.pct ? I18.pct(v, KL) : v + '%';
  const cc = OFFER.brand !== 'agent', many = OFFER.items.length > 1, L = [];
  L.push('*' + T('Коммерческое предложение') + '*' + (cc ? '\nDörter Construction · ' + T('Северный Кипр') : ' · ' + T('Северный Кипр')));
  OFFER.items.forEach((it, i) => {
    const u = UK[it.key]; if (!u) return; const s = schedule(it.price, it.plan), p = PJ[u.pid], t = typeOf(u);
    L.push('');
    L.push((many ? (i + 1) + '. ' : '🏠 ') + '*' + T(t.name) + ' ' + (/^\d+$/.test(u.id) ? T('№ ' + u.id) : u.id.replace(/^\d-/, '')) + '*');
    L.push(p.name + (phName(u) ? ', ' + (KL === 'de' ? T(phName(u)) : T(phName(u)).toLowerCase()) : '') + ' · ' + T(p.place));
    L.push([T(u.rooms), T(m2(area(u))), u.ter ? T('терраса') + ' ' + T(m2(u.ter)) : '', u.roof ? T('крыша') + ' ' + T(m2(u.roof)) : '', u.pool ? T('свой бассейн') + ' ' + T(m2(u.pool)) : ''].filter(Boolean).join(' · '));
    if (u.unf) L.push(T(it.unf ? 'Без мебели' : 'С мебелью и техникой'));
    L.push('');
    L.push('💷 ' + T('Цена') + ': *' + money(s.total) + '*' + (s.disc ? ' (' + T('скидка') + ' ' + money(s.disc) + ')' : ''));
    if (!s.inst.length) {L.push('💳 ' + T('Оплата') + ' ' + P(100) + ': ' + T('бронь') + ' ' + money(s.dep) + ', ' + T('остаток') + ' ' + money(s.total - s.dep) + ' ' + T('до') + ' ' + dmy(s.rows[s.rows.length - 1].d))}
    else {
      L.push('💳 ' + T('Рассрочка') + ':');
      if (s.dep > 0.5) L.push('• ' + T('бронь') + ': ' + money(s.dep) + ' — ' + T('сразу'));
      const dn = s.rows.filter(r => r.k === 'down');
      if (dn.length > 1) L.push('• ' + T('первый взнос') + ' ' + P(s.downPct) + ': ' + dn.length + ' × ' + money(dn[0].a) + ' ' + T('помесячно'));
      else if (dn.length) L.push('• ' + T('первый взнос') + ': ' + money(s.downTotal - s.dep) + ' — ' + T('до') + ' ' + dmy(dn[0].d) + (s.dep > 0.5 ? ' (' + T('вместе с бронью') + ' ' + P(s.downPct) + ')' : ' (' + P(s.downPct) + ')'));
      const pre = s.rows.filter(r => r.k === 'pre' || r.k === 'inst'), post = s.rows.filter(r => r.k === 'post');
      const pays = n => T(n + ' ' + plural(n, 'платёж', 'платежа', 'платежей'));
      if (pre.length) L.push('• ' + pays(pre.length) + ' ' + T('по') + ' ' + money(pre[0].a) + ' ' + T(everyName(s.every)) + (post.length || s.keysD ? ' ' + T('до ключей') : '') + ', ' + T('с') + ' ' + dmy(pre[0].d).slice(3));
      if (post.length) L.push('• ' + pays(post.length) + ' ' + T('по') + ' ' + money(post[0].a) + ' ' + T(everyName(s.every)) + ' ' + T('после ключей'));
      L.push('• ' + T('последний платёж') + ': ' + dmy(s.end));
    }
    if (OFFER.show.extras) {
      const ex = extrasFor(u.pid, s.net, u.t), et = extrasTotal(ex);
      L.push(''); L.push('🧾 ' + T('Расходы покупателя') + ' ≈ *' + money(et) + '*:');
      ex.forEach(e => L.push('• ' + T(e.n.replace(/\s*\(.*\)/, '')) + (e.pct ? ' ' + P(e.pct) : '') + ': ' + money(e.amt)));
      L.push(T('Цена + расходы') + ': *' + money(s.net + et) + '*');
    }
  });
  if (many) {L.push(''); L.push(T('Итого по предложению') + ': *' + money(offerTotal(OFFER)) + '*')}
  if (OFFER.note) {L.push(''); L.push('💬 ' + OFFER.note)}
  L.push(''); L.push('📎 ' + T('Фото, планировки и полный график платежей — в PDF.'));
  L.push(''); L.push(T('Ваш агент') + ': *' + [ME.fn, ME.ln].filter(Boolean).join(' ') + '*' + (ME.agency ? ', ' + ME.agency : ''));
  L.push('📞 ' + ME.phone + (ME.email ? '\n✉️ ' + ME.email : ''));
  return FX.wa(L.join('\n'), OFFER, {main:x => /^💷/.test(x) || x.startsWith(T('Итого по предложению'))});
}
async function doPdf(){if (!storeOffer()) return; const b = await buildPdf(); if (b && await download(b)) {storeOffer('sent'); toast('PDF скачан и сохранён в «Мои КП»')}}
let WAFILE = null;
const canShareFile = f => {try {return !!(navigator.canShare && navigator.share && navigator.canShare({files:[f]}))} catch (e) {return false}};
async function shareWa(){
  if (!WAFILE) return false;
  try {await navigator.share({files:[WAFILE], text:waText()}); dlgClose(); toast('КП отправлено'); return true}
  catch (e) {if (e && e.name === 'AbortError') {toast('Отправка отменена'); return true} return false}
}
async function doWa(){
  if (!storeOffer('sent')) return;
  const b = await buildPdf(); if (!b) return;
  WAFILE = new File([b], fname(), {type:'application/pdf'});
  const url = 'https://wa.me/?text=' + encodeURIComponent(waText());
  if (canShareFile(WAFILE)) {
    if (await shareWa()) return;
    showDlg(`<div class="wad"><h3>КП готово</h3><p>Нажмите кнопку — откроется меню «Поделиться». Выберите WhatsApp и чат клиента: PDF и краткое описание прикрепятся сами.</p><div class="wad-a"><button class="btn wa big" data-act="sharewa">${ic('wa')} Отправить PDF в WhatsApp</button></div></div>`);
    return;
  }
  await download(b);
  showDlg(`<div class="wad"><h3>Отправка в WhatsApp</h3><p>PDF скачан. Откройте WhatsApp, выберите клиента и прикрепите файл из «Загрузок». Текст с кратким описанием уже подставлен.</p><pre>${esc(waText())}</pre><div class="wad-a"><a class="btn wa" href="${url}" target="_blank" rel="noopener">${ic('wa')} Открыть WhatsApp</a><button class="btn line" data-act="copywa">${ic('copy')} Скопировать текст</button></div><p class="muted">На телефоне PDF прикрепляется к сообщению автоматически.</p></div>`);
}
async function preview(){
  if (!OFFER.items.length) return;
  const ctx = {D, PJ, UK, typeOf, kindOf, ulabel, phName, realFor, schedule, money, m2, dmy, extrasFor, specRows, planSummary, everyName, plural, PLANS, img, tr:s => I18.tr(s, kpLang()), pct:v => I18.pct ? I18.pct(v, kpLang()) : String(v).replace('.', ',') + '%'};
  showDlg('<div class="pv"><div class="pv-h"><b>Предпросмотр КП</b><span>Страницы A4 так, как их увидит клиент</span></div><div class="pv-p" id="pvp"><div class="spin"></div></div></div>', 'wide');
  try {const cs = await window.CCPDF.pages(OFFER, ME, ctx); const box = $('#pvp'); box.innerHTML = ''; cs.forEach(c => {const i = new Image(); i.src = c.toDataURL('image/jpeg', .8); box.appendChild(i)})}
  catch (e) {console.error(e); $('#pvp').textContent = 'Ошибка: ' + e.message}
}

/* ---------- dialogs & lightbox ---------- */
const dlg = $('#dlg');
let PENDING = null;
function showDlg(html, cls = ''){$('.dbody', dlg).innerHTML = html; dlg.className = 'dlg ' + cls; if (!dlg.open) dlg.showModal()}
function dlgClose(){if (dlg.open) dlg.close()}
function lightbox(list, i){
  const go = n => {i = (n + list.length) % list.length; $('#lbimg').src = img(list[i]); $('#lbn').textContent = (i + 1) + ' / ' + list.length};
  showDlg(`<div class="lb"><img id="lbimg" alt=""><button class="lbp" data-act="lbp" aria-label="Назад">${ic('back')}</button><button class="lbn" data-act="lbn" aria-label="Вперёд">${ic('arrow')}</button><span id="lbn"></span></div>`, 'lbd');
  go(i); dlg._lb = go; dlg._i = () => i;
}


/* ---------- admin ---------- */
let ADM = {key:sessionStorage.getItem('dt-admin') || '', tab:'agents', data:null, q:'', p:'ar', ph:'all', st:'all', uq:'', busy:false, err:''};
const fdt = v => {if (!v) return '—'; const d = new Date(v); return isNaN(d) ? esc(v) : pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())};
async function adminLoad(){
  ADM.busy = true; ADM.err = ''; if (route().v === 'admin') render();
  const r = await api('admin', {admin:ADM.key});
  ADM.busy = false;
  if (r && r.ok) {ADM.data = r; applyStatus(r.units); sessionStorage.setItem('dt-admin', ADM.key)}
  else {ADM.err = r && r.error === 'admin' ? 'Неверный пароль администратора.' : errText(r); if (r && r.error === 'admin') {ADM.key = ''; sessionStorage.removeItem('dt-admin')}}
  if (route().v === 'admin') render();
}
function adminView(){
  const top = `<header class="adm-top"><div class="wrap">${brandHtml(true)}<b class="adm-title">Админка</b>${ADM.data ? `<nav>${[['agents', 'Агенты'], ['offers', 'КП'], ['units', 'Объекты'], ['stats', 'Статистика']].map(([k, n]) => `<button aria-pressed="${ADM.tab === k}" data-act="atab" data-k="${k}">${n}</button>`).join('')}</nav><div class="adm-r">${langHtml('dk')}<button class="btn sm ghost-w" data-act="aload">Обновить</button><button class="btn sm ghost-w" data-act="aout">Выйти</button></div>` : `<div class="adm-r">${langHtml('dk')}<a class="btn sm ghost-w" href="#/">На сайт</a></div>`}</div></header>`;
  if (!D.api) return top + `<main class="wrap adm"><section class="card adm-login"><h3>Админка готовится</h3><p>Админка откроется, как только будет подключена база агентов.</p></section></main>`;
  if (!ADM.data) return top + `<main class="wrap adm"><form class="card adm-login" id="admf"><div class="eyebrow dk">Dörter Construction · портал агента</div><h3>Вход администратора</h3><label class="fl"><span>Пароль менеджера</span><span class="pw"><input name="key" type="password" autocomplete="current-password" value="${esc(ADM.key)}" required><button type="button" class="eyeb" data-act="eyepass" aria-label="Показать пароль">${ic('eye')}</button></span></label><div class="err">${esc(ADM.err)}</div><button class="btn gold wide"${ADM.busy ? ' disabled' : ''}>${ADM.busy ? 'Проверяю…' : 'Войти'}</button></form></main>`;
  const d = ADM.data, ag = d.agents || [], of = d.offers || [], wk = Date.now() - 7 * 864e5;
  const sold = UNITS.filter(u => u.st === 's').length, av = UNITS.filter(u => u.st === 'a').length;
  const kpi = `<div class="adm-k"><div><b>${ag.length}</b><span>агентов</span></div><div><b>${ag.filter(a => new Date(a.created) > wk).length}</b><span>новых за 7 дней</span></div><div><b>${of.length}</b><span>КП собрано</span></div><div><b>${av}</b><span>свободно · продано ${sold}</span></div></div>`;
  let body = '';
  const q = ADM.q.toLowerCase();
  if (ADM.tab === 'agents') {
    const list = ag.filter(a => !q || Object.values(a).join(' ').toLowerCase().includes(q)).sort((a, b) => String(b.created).localeCompare(String(a.created)));
    body = `<div class="adm-bar"><label class="srch">${ic('eye')}<input type="search" data-adm="q" placeholder="Поиск: имя, агентство, телефон, email" value="${esc(ADM.q)}"></label><button class="btn sm line" data-act="acsv">${ic('copy')} Скопировать таблицу</button></div>
    <div class="scroll"><table class="ut adm-t"><thead><tr><th>Агент</th><th>Агентство</th><th>Телефон</th><th>Email</th><th>Регистрация</th><th>Последний вход</th><th>КП</th><th></th></tr></thead><tbody>${list.map(a => {const ph = String(a.phone || '').replace(/\D/g, ''); return `<tr class="${a.blocked ? 'blk' : ''}"><td><b>${esc(a.fn + ' ' + a.ln)}</b>${a.role ? `<small>${esc(a.role)}</small>` : ''}${a.city ? `<small>${esc(a.city)}</small>` : ''}</td><td>${esc(a.agency)}</td><td class="nw"><a href="https://wa.me/${ph}" target="_blank" rel="noopener">${ic('wa')} ${esc(a.phone)}</a></td><td>${a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : '—'}</td><td class="nw">${fdt(a.created)}</td><td class="nw">${fdt(a.lastLogin)}${a.logins ? `<small>${esc(a.logins)} ${plural(+a.logins, 'вход', 'входа', 'входов')}</small>` : ''}</td><td>${esc(a.offers || 0)}</td><td class="nw"><button class="mini" title="Сбросить пароль" data-act="areset" data-id="${esc(a.id)}">${ic('lock')}</button> <button class="mini${a.blocked ? ' on' : ''}" title="${a.blocked ? 'Разблокировать' : 'Заблокировать'}" data-act="ablock" data-id="${esc(a.id)}" data-b="${a.blocked ? 0 : 1}">${ic('x')}</button> <button class="mini" title="Удалить агента" data-act="adel" data-id="${esc(a.id)}">${ic('trash')}</button></td></tr>`}).join('') || '<tr><td colspan="8" class="muted">Пока никто не зарегистрировался.</td></tr>'}</tbody></table></div>`;
  } else if (ADM.tab === 'offers') {
    const list = of.filter(o => !q || Object.values(o).join(' ').toLowerCase().includes(q)).sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
    body = `<div class="adm-bar"><label class="srch">${ic('eye')}<input type="search" data-adm="q" placeholder="Поиск: агент, объект" value="${esc(ADM.q)}"></label><button class="btn sm line" data-act="ocsv">${ic('copy')} Скопировать таблицу</button></div>
    <div class="scroll"><table class="ut adm-t"><thead><tr><th>Обновлено</th><th>Агент</th><th>Объекты</th><th>Сумма</th><th>Оформление</th><th>Статус</th></tr></thead><tbody>${list.map(o => `<tr><td class="nw">${fdt(o.updated)}</td><td><b>${esc(o.agent)}</b><small>${esc(o.phone)}</small></td><td>${esc(o.units.split(', ').map(k => UK[k] ? uname(UK[k]) + ' (' + PJ[UK[k].pid].name + ')' : k).join('; '))}</td><td class="nw">${money(o.total)}</td><td>${o.brand === 'agent' ? 'без логотипа' : 'с логотипом CC'}</td><td>${esc(o.status)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">КП пока нет.</td></tr>'}</tbody></table></div>`;
  } else if (ADM.tab === 'stats') {
    const byP = D.projects.map(p => {const us = UNITS.filter(u => u.pid === p.id); return {p, a:us.filter(u => u.st === 'a').length, r:us.filter(u => u.st === 'r').length, s:us.filter(u => u.st === 's').length, n:us.length, kp:of.filter(o => String(o.units || '').split(', ').some(k => k.startsWith(p.id + ':'))).length}});
    const hot = {}; of.forEach(o => String(o.units || '').split(', ').filter(Boolean).forEach(k => hot[k] = (hot[k] || 0) + 1));
    const top = Object.entries(hot).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const agTop = [...ag].sort((a, b) => (+b.offers || 0) - (+a.offers || 0)).slice(0, 10);
    body = `<h3>Проекты</h3><div class="scroll"><table class="ut adm-t"><thead><tr><th>Проект</th><th>Свободно</th><th>Резерв</th><th>Продано</th><th>Всего</th><th>КП с проектом</th></tr></thead><tbody>${byP.map(x => `<tr><td><b>${esc(x.p.name)}</b><small>прайс ${esc(x.p.priceDate)}</small></td><td>${x.a}</td><td>${x.r}</td><td>${x.s}</td><td>${x.n}</td><td>${x.kp}</td></tr>`).join('')}</tbody></table></div>
    <div class="pcols"><div><h3>Чаще всего в КП</h3><table class="ut adm-t sm"><tbody>${top.map(([k, n]) => `<tr><td>${UK[k] ? esc(PJ[UK[k].pid].name + ' · ' + uname(UK[k])) : esc(k)}</td><td>${UK[k] ? ST[UK[k].st] : ''}</td><td><b>${n}</b></td></tr>`).join('') || '<tr><td class="muted">КП пока нет.</td></tr>'}</tbody></table></div>
    <div><h3>Самые активные агенты</h3><table class="ut adm-t sm"><tbody>${agTop.map(a => `<tr><td><b>${esc(a.fn + ' ' + a.ln)}</b><small>${esc(a.agency)}</small></td><td>${esc(a.phone)}</td><td><b>${esc(a.offers || 0)}</b> КП</td></tr>`).join('') || '<tr><td class="muted">Агентов пока нет.</td></tr>'}</tbody></table></div></div>`;
  } else {
    const p = PJ[ADM.p], uq = (ADM.uq || '').toLowerCase();
    const list = UNITS.filter(u => u.pid === p.id && (ADM.ph === 'all' || !p.phases || String(u.ph) === ADM.ph) && (ADM.st === 'all' || u.st === ADM.st) && (!uq || (u.id + ' ' + typeOf(u).name + ' ' + u.rooms).toLowerCase().includes(uq)));
    const changed = UNITS.filter(u => STATUS[u.key] && STATUS[u.key] !== u.st0).length;
    body = `<div class="adm-bar"><div class="seg">${D.projects.map(x => `<button aria-pressed="${ADM.p === x.id}" data-act="aproj" data-p="${x.id}">${esc(x.short)}</button>`).join('')}</div></div>
    <div class="adm-bar">${p.phases ? `<label class="sel"><span>Фаза</span><select data-adm="ph"><option value="all">все</option>${Object.entries(p.phases).map(([k, n]) => `<option value="${k}"${ADM.ph === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}<label class="sel"><span>Статус</span><select data-adm="st">${[['all', 'Все'], ['a', 'Свободен'], ['r', 'Резерв'], ['s', 'Продан']].map(([v, n]) => `<option value="${v}"${ADM.st === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="srch">${ic('eye')}<input type="search" data-adm="uq" placeholder="Номер юнита: A1-6, V-17…" value="${esc(ADM.uq || '')}"></label><span class="muted">Статус сразу меняется у всех агентов. Изменено вручную: ${changed}. Прайс-лист: ${esc(p.priceDate)}.</span></div>
    <div class="scroll"><table class="ut adm-t"><thead><tr><th>Юнит</th><th>Тип</th><th>Площадь</th><th>Цена</th><th>По прайсу</th><th>Статус на сайте</th></tr></thead><tbody>${list.slice(0, 300).map(u => `<tr class="st-${u.st}"><td><b>${esc(ulabel(u))}</b></td><td>${esc(typeOf(u).name)}<small>${esc(u.rooms)} · ${esc(u.floor || '')}</small></td><td class="nw">${esc(m2(area(u)))}</td><td class="nw">${u.price ? money(u.price) : 'Цена по запросу'}</td><td>${ST[u.st0]}</td><td><div class="stbtns">${['a', 'r', 's'].map(k => `<button class="stb2 st-${k}" aria-pressed="${u.st === k}" data-act="ast" data-key="${u.key}" data-v="${k}">${ST[k]}</button>`).join('')}</div>${STATUS[u.key] && STATUS[u.key] !== u.st0 ? '<small>изменено вручную</small>' : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Нет юнитов по фильтру.</td></tr>'}</tbody></table></div>${list.length > 300 ? `<p class="muted">Показаны 300 из ${list.length} — уточните фильтр.</p>` : ''}`;
  }
  return top + `<main class="wrap adm">${kpi}<section class="card">${body}</section></main>`;
}
function offersCsv(){
  const of = (ADM.data && ADM.data.offers) || [];
  return [['Дата', 'Агент', 'Телефон', 'Объекты', 'Сумма', 'Оформление', 'Статус'].join('\t'), ...of.map(o => [fdt(o.updated), o.agent, o.phone, String(o.units || '').split(', ').map(k => UK[k] ? PJ[UK[k].pid].name + ' ' + ulabel(UK[k]) : k).join('; '), Math.round(o.total || 0), o.brand === 'agent' ? 'без логотипа' : 'с логотипом', o.status].join('\t'))].join('\n');
}
function agentsCsv(){
  const ag = (ADM.data && ADM.data.agents) || [];
  return [['Имя', 'Фамилия', 'Агентство', 'Город', 'Телефон', 'Email', 'Регистрация', 'Последний вход', 'КП'].join('\t'), ...ag.map(a => [a.fn, a.ln, a.agency, a.city, a.phone, a.email, fdt(a.created), fdt(a.lastLogin), a.offers || 0].join('\t'))].join('\n');
}
async function adminAct(a, t){
  if (a === 'atab') {ADM.tab = t.dataset.k; ADM.q = ''; render(); return}
  if (a === 'aproj') {ADM.p = t.dataset.p; ADM.ph = 'all'; ADM.uq = ''; render(); return}
  if (a === 'ast') {const k = t.dataset.key, v = t.dataset.v; if (UK[k].st === v) return; $$('[data-key="' + k + '"]').forEach(b => b.disabled = true); const r = await api('setStatus', {admin:ADM.key, key:k, status:v}); if (r && r.ok) {applyStatus(r.units); toast(uname(UK[k]) + ': ' + ST[v])} else toast(errText(r)); render(); return}
  if (a === 'ocsv') {try {await navigator.clipboard.writeText(offersCsv()); toast('Таблица КП скопирована')} catch (e) {toast('Не удалось скопировать')} return}
  if (a === 'aload') {adminLoad(); return}
  if (a === 'aout') {ADM = {...ADM, key:'', data:null}; sessionStorage.removeItem('dt-admin'); render(); return}
  if (a === 'acsv') {try {await navigator.clipboard.writeText(agentsCsv()); toast('Таблица скопирована — вставьте в Excel или Google Таблицу')} catch (e) {toast('Не удалось скопировать')} return}
  const ag = ((ADM.data && ADM.data.agents) || []).find(x => x.id === t.dataset.id);
  if (a === 'areset' && ag) {showDlg(`<form class="wad" id="resetf" data-id="${esc(ag.id)}"><h3>Новый пароль</h3><p><b data-notr>${esc(ag.fn + ' ' + ag.ln)}, ${esc(ag.phone)}</b><br>Сообщите агенту новый пароль — он сможет поменять данные в профиле.</p><label class="fl"><span>Новый пароль (минимум 6 символов)</span><input name="np" minlength="6" required value="${Math.random().toString(36).slice(2, 10)}"></label><div class="err" id="reseterr"></div><div class="wad-a"><button class="btn gold">Сохранить пароль</button></div></form>`); return}
  if (a === 'ablock' && ag) {const r = await api('block', {admin:ADM.key, id:ag.id, blocked:t.dataset.b === '1'}); toast(r && r.ok ? (t.dataset.b === '1' ? 'Агент заблокирован' : 'Агент разблокирован') : errText(r)); adminLoad(); return}
  if (a === 'adel' && ag) {if (!t.classList.contains('sure')) {t.classList.add('sure'); toast('Нажмите ещё раз, чтобы удалить агента ' + ag.fn); setTimeout(() => t.classList.remove('sure'), 3000); return} const r = await api('deleteAgent', {admin:ADM.key, id:ag.id}); toast(r && r.ok ? 'Агент удалён' : errText(r)); adminLoad(); return}
}

/* ---------- router ---------- */
function route(){
  const h = location.hash.replace(/^#\/?/, '');
  const [v, a, b] = h.split('/').map(decodeURIComponent);
  return {v:v || '', a, b};
}
function render(){
  const r = route(), app = $('#app');
  if (r.v === 'admin') {dlgClose(); document.title = 'Админка · Dörter Construction'; if (D.api && ADM.key && !ADM.data && !ADM.busy && !ADM.err) {adminLoad(); return} app.innerHTML = adminView(); return}
  document.title = 'Dörter Construction · портал агента';
  if (r.v === 'login' || r.v === 'register') {
    if (ME) {location.hash = '#/units'; return}
    app.innerHTML = landing(); showDlg(authHtml(r.v === 'register' ? 'reg' : 'login'), 'authd'); bindNav(); return;
  }
  if (!ME || !r.v) {dlgClose(); app.innerHTML = landing(); bindNav(); if (r.v && !ME) {PENDING = location.hash; showDlg(authHtml('login'), 'authd')} return}
  dlgClose();
  let body = '';
  const view = r.v === 'u' ? 'units' : r.v === 'p' ? 'projects' : r.v;
  if (r.v === 'units') body = unitsView();
  else if (r.v === 'u') body = unitView(r.a, r.b);
  else if (r.v === 'projects') body = projectsView();
  else if (r.v === 'p') body = projectView(r.a);
  else if (r.v === 'offer') body = offerView();
  else if (r.v === 'offers') body = offersView();
  else if (r.v === 'docs') body = docsView();
  else if (r.v === 'me') body = meView();
  else {location.hash = '#/units'; return}
  app.innerHTML = shell(view, `<div class="view v-${r.v}">${body}</div>`);
  if (r.v !== 'u') CALC = null;
  window.scrollTo(0, 0);
}
function bindNav(){const n = $('#nav'); if (!n) return; const f = () => n.classList.toggle('solid', scrollY > 40); f(); window.onscroll = f}
window.addEventListener('hashchange', render);

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-act],[data-f] button,[data-ex] button'); if (!t) return;
  if (t.closest('[data-ex="first"]') && t.dataset.v) {OFFER.tfirst = t.dataset.v === '1'; saveDraft(); const y = window.scrollY; render(); window.scrollTo(0, y); return}
  if (t.closest('[data-f]') && !t.dataset.act) {const f = t.closest('[data-f]').dataset.f; F[f] = t.dataset.v; if (f === 'p') {F.ph = 'all'; F.t = 'all'} SHOWN = 48; store.set('dt-filter', F); rerenderUnits(); return}
  const a = t.dataset.act;
  if (/^a(tab|proj|load|out|csv|reset|block|del|st)$/.test(a) || a === 'ocsv') return adminAct(a, t);
  if (a === 'lang') return setLang(t.dataset.l);
  if (a === 'kplang') {OFFER.lang = t.dataset.l; saveDraft(); const y = window.scrollY; render(); window.scrollTo(0, y); return}
  if (a === 'login') {location.hash = '#/login'; return}
  if (a === 'reg') {location.hash = '#/register'; return}
  if (a === 'dclose') {dlgClose(); if (/^#\/(login|register)/.test(location.hash)) location.hash = '#/'; return}
  if (a === 'logout') return logout();
  if (a === 'menu') {$('#side').classList.toggle('open'); return}
  if (a === 'add') {const k = t.dataset.key; if (inOffer(k)) removeFromOffer(k); else addToOffer(k); const was = window.scrollY; render(); window.scrollTo(0, was); return}
  if (a === 'addcalc') {const k = t.dataset.key; if (inOffer(k)) {const it = OFFER.items.find(i => i.key === k); it.price = CALC.price; it.unf = CALC.unf; it.plan = {...CALC.plan}; saveDraft(); toast('План обновлён в КП')} else {addToOffer(k, CALC.plan); const it = OFFER.items.find(i => i.key === k); it.price = CALC.price; it.unf = CALC.unf; saveDraft()} refreshCalc(); return}
  if (a === 'preset') {const id = t.dataset.id, keep = {disc:CALC.plan.disc, start:CALC.plan.start}; CALC.plan = {...defPlan(id, UK[CALC.key].pid), ...keep}; refreshCalc(); return}
  if (a === 'more') {SHOWN += 48; const g = $('#ugrid'); if (g) g.innerHTML = gridHtml(filtered()); return}
  if (a === 'freset') {F = {p:'all', ph:'all', r:'all', t:'all', st:'a', max:0, q:'', sort:F.sort, view:F.view}; store.set('dt-filter', F); SHOWN = 48; rerenderUnits(); return}
  if (a === 'rm') {removeFromOffer(t.dataset.key); render(); return}
  if (a === 'lb') {lightbox(t.dataset.list.split(','), +t.dataset.i); return}
  if (a === 'lbp') {dlg._lb(dlg._i() - 1); return}
  if (a === 'lbn') {dlg._lb(dlg._i() + 1); return}
  if (a === 'pdf') return doPdf();
  if (a === 'wa') return doWa();
  if (a === 'preview') return preview();
  if (a === 'savekp') {if (storeOffer()) toast('Сохранено в «Мои КП»'); return}
  if (a === 'newkp') {if (OFFER.items.length) storeOffer(); OFFER = blankOffer(); saveDraft(); render(); toast('Начато новое КП'); return}
  if (a === 'open' || a === 'dup') {const o = OFFERS.find(x => x.id === t.dataset.id); if (!o) return; OFFER = JSON.parse(JSON.stringify(o)); if (a === 'dup') {OFFER.id = uid('KP'); OFFER.title = (o.title || offerName(o)) + ' (копия)'; OFFER.status = 'draft'; OFFER.created = today()} saveDraft(); location.hash = '#/offer'; return}
  if (a === 'sharewa') {if (!(await shareWa())) {await download(WAFILE); toast('Не удалось открыть «Поделиться» — PDF скачан, прикрепите его в WhatsApp')} return}
  if (a === 'eyepass') {const i = t.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; return}
  if (a === 'copywa') {try {await navigator.clipboard.writeText(waText()); toast('Текст скопирован')} catch (x) {toast('Не удалось скопировать — выделите текст вручную')} return}
  if (a === 'del') {if (t.classList.contains('sure')) api('deleteOffer', {id:t.dataset.id, phone:ME.phone, token:ME.token}); if (!t.classList.contains('sure')) {t.classList.add('sure'); t.title = 'Нажмите ещё раз, чтобы удалить'; toast('Нажмите ещё раз, чтобы удалить КП'); setTimeout(() => t.classList.remove('sure'), 3000); return} OFFERS = OFFERS.filter(x => x.id !== t.dataset.id); saveOffers(); render(); return}
  if (a === 'flt') {F = {...F, p:t.dataset.p, ph:t.dataset.ph || 'all', t:t.dataset.t || 'all', r:'all', st:'a', max:0, q:''}; SHOWN = 48; store.set('dt-filter', F); if (location.hash === '#/units') {render(); window.scrollTo(0, 0)} return}
  if (a === 'rmlogo') {saveProfile({logo:''}); render(); return}
});
function setLang(L){if (L === I18.lang) return; const y = window.scrollY, reopen = dlg.open && /^#\/(login|register)/.test(location.hash); I18.set(L); if (!OFFER.items.length) {OFFER.lang = L; saveDraft()} if (dlg.open && !reopen) dlgClose(); render(); I18.watch(); window.scrollTo(0, y)}
function rerenderUnits(){const v = $('.v-units'); if (!v) return; v.innerHTML = unitsView(); const s = $('[data-f="q"]'); if (s && document.activeElement !== s && F.q) {}}
document.addEventListener('input', e => {
  if (e.target.dataset.c) return calcInput(e);
  if (e.target.dataset.adm === 'uq') {ADM.uq = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-adm=uq]'); i.focus(); i.setSelectionRange(pos, pos); return}
  if (e.target.dataset.adm === 'q') {ADM.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-adm=q]'); i.focus(); i.setSelectionRange(pos, pos); return}
  if (e.target.dataset.f === 'q') {F.q = e.target.value; SHOWN = 48; store.set('dt-filter', F); const g = $('#ugrid'); const us = filtered(); g.innerHTML = gridHtml(us); $('.cnt').textContent = us.length + ' ' + plural(us.length, 'юнит', 'юнита', 'юнитов'); return}
  if (e.target.dataset.o) {OFFER[e.target.dataset.o] = e.target.value; saveDraft()}
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.c) return calcInput(e);
  if (el.hasAttribute('data-lang')) return setLang(el.value);
  if (el.tagName === 'SELECT' && el.dataset.f) {F[el.dataset.f] = el.dataset.f === 'max' ? +el.value : el.value; SHOWN = 48; store.set('dt-filter', F); rerenderUnits(); return}
  if (el.dataset.adm === 'ph' || el.dataset.adm === 'st') {ADM[el.dataset.adm] = el.value; render(); return}
  if (el.dataset.akey) {const k = el.dataset.akey, v = el.value; el.disabled = true; api('setStatus', {admin:ADM.key, key:k, status:v}).then(r => {if (r && r.ok) {applyStatus(r.units); toast(uname(UK[k]) + ': ' + ST[v])} else toast(errText(r)); render()}); return}
  if (el.name === 'brand') {OFFER.brand = el.value; saveDraft(); render(); return}
  if (el.dataset.ex === 'lawyer') {OFFER.lawyer = el.value === '' ? '' : Math.max(0, num(el.value)); saveDraft(); const y = window.scrollY; render(); window.scrollTo(0, y); return}
  if (el.dataset.show) {OFFER.show[el.dataset.show] = el.checked; saveDraft(); return}
  if (el.id === 'logof' && el.files[0]) {
    const f = el.files[0]; const r = new FileReader();
    r.onload = () => {const i = new Image(); i.onload = () => {let px = 420, d = ''; for (; px >= 120; px -= 60) {const c = document.createElement('canvas'), s = Math.min(1, px / Math.max(i.width, i.height)); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); d = c.toDataURL('image/png'); if (d.length > 46000) d = c.toDataURL('image/webp', .9); if (d.length < 46000) break} saveProfile({logo:d}); render(); toast('Логотип сохранён')}; i.src = r.result};
    r.readAsDataURL(f);
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'authf') return submitAuth(e.target);
  if (e.target.id === 'admf') {ADM.key = new FormData(e.target).get('key'); adminLoad(); return}
  if (e.target.id === 'resetf') {const f = e.target, np = new FormData(f).get('np'), ag = ADM.data.agents.find(x => x.id === f.dataset.id); if (String(np).length < 6) {$('#reseterr').textContent = 'Минимум 6 символов.'; return} (async () => {const r = await api('resetPassword', {admin:ADM.key, id:ag.id, hash:await sha(phoneKey(ag.phone) + ':' + np)}); if (r && r.ok) {dlgClose(); toast('Пароль изменён: ' + np, 8000)} else $('#reseterr').textContent = errText(r)})(); return}
  if (e.target.id === 'proff') {const fd = Object.fromEntries(new FormData(e.target)); saveProfile(fd); toast('Профиль сохранён'); render()}
});
dlg.addEventListener('click', e => {if (e.target === dlg) {dlgClose(); if (/^#\/(login|register)/.test(location.hash)) location.hash = '#/'}});
dlg.addEventListener('close', () => {if (/^#\/(login|register)/.test(location.hash) && !ME) history.replaceState(null, '', '#/')});
document.addEventListener('keydown', e => {if (dlg.open && dlg._lb && dlg.classList.contains('lbd')) {if (e.key === 'ArrowLeft') dlg._lb(dlg._i() - 1); if (e.key === 'ArrowRight') dlg._lb(dlg._i() + 1)}});

applyStatus(STATUS);
if (ME) loadMine(); else OFFER = blankOffer();
FX.init({offer:() => OFFER, save:saveDraft, render(){const y = window.scrollY; render(); window.scrollTo(0, y)}, tr:x => I18.tr(x), lang:() => I18.lang, kpLang, toast});
render();
I18.watch();
syncServer();
window.CCAPP = {schedule, defPlan, UNITS, UK};
})();
