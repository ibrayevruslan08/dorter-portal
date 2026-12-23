/* KP currency module: lets the agent show an offer in £, €, $, ₺ or ₸.
   The same file is used by every developer portal: change it in one place and copy it to the others.

   The portal keeps counting in pounds. This module converts finished texts ("£ 150 000" → "88 588 500 ₸"):
   the offer screen (elements inside [data-fx]), the PDF (KPFX.pdf) and the WhatsApp text (KPFX.wa).
   The rate is saved inside the offer (cur, fx, fxd, fxm), so an offer that was sent keeps the numbers the client saw. */
(function(){
'use strict';
/* d: decimals of the rate, step: rounding of converted sums (always finer than £1) */
const CUR = {
  __proto__:null,
  GBP:{s:'£'},
  EUR:{s:'€', d:4, step:1, wa:'💶'},
  USD:{s:'$', d:4, step:1, wa:'💵'},
  TRY:{s:'₺', d:2, step:10, wa:'💰'},
  KZT:{s:'₸', d:2, step:100, wa:'💰', after:1}
};
const CODES = Object.keys(CUR), FOREIGN = CODES.slice(1);
/* used until the day's rates are loaded for the first time */
const BASE = {date:'2026-12-23', EUR:1.1949, USD:1.2764, TRY:65.73, KZT:590.59};
/* daily mid-market rates, free, no key: github.com/fawazahmed0/exchange-api */
const SRC = [
  ['https://latest.currency-api.pages.dev/v1/currencies/gbp.min.json', 'no-store'],
  ['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/gbp.min.json', 'reload']
];
const KEY = 'kp-fx-rates', FRESH = 6 * 36e5, RETRY = 10 * 6e4, STALE_DAYS = 5;

const TX = {
  ru:{lab:'Валюта КП, PDF и текста для WhatsApp', n:{GBP:'Фунты', EUR:'Евро', USD:'Доллары', TRY:'Лиры', KZT:'Тенге'}, rate:'Курс', on:'на {d}', own:'ваш курс от {d}', sent:'курс отправленного КП, {d}',
    day:'Вернуть курс дня: {r}', upd:'Обновить на курс дня: {r}', hint:'Цены застройщика в фунтах. В КП они пересчитаны по этому курсу. Курс обновляется каждый день, его можно вписать вручную.', stale:'Свежий курс не загрузился, показан курс на {d}. Проверьте его перед отправкой.', bad:'Проверьте курс: он сильно отличается от рыночного ({r}).',
    c:{EUR:'в евро', USD:'в долларах США', TRY:'в турецких лирах', KZT:'в тенге'}, cover:'Суммы {c} по курсу {r} на {d}', eq:'цена в фунтах: {s}', eqs:'итого в фунтах: {s}',
    note:'Цены застройщика установлены в фунтах стерлингов. Суммы {c} пересчитаны по курсу {r} на {d} и могут измениться вместе с курсом на день оплаты.', wa:'Курс: {r} на {d}. Цена застройщика в фунтах, сумма {c} зависит от курса на день оплаты.'},
  en:{lab:'Currency of the offer, PDF and WhatsApp text', n:{GBP:'Pounds', EUR:'Euros', USD:'Dollars', TRY:'Lira', KZT:'Tenge'}, rate:'Rate', on:'as of {d}', own:'your rate, {d}', sent:'rate of the sent offer, {d}',
    day:'Back to today’s rate: {r}', upd:'Update to today’s rate: {r}', hint:'The developer’s prices are in pounds. The offer converts them at this rate. It updates daily, and you can type your own.', stale:'Today’s rate did not load, showing the rate of {d}. Check it before sending.', bad:'Check the rate: it is far from the market one ({r}).',
    c:{EUR:'in euros', USD:'in US dollars', TRY:'in Turkish lira', KZT:'in Kazakhstani tenge'}, cover:'Amounts {c} at {r} as of {d}', eq:'price in pounds: {s}', eqs:'total in pounds: {s}',
    note:'The developer’s prices are set in pounds sterling. Amounts {c} are converted at {r} as of {d} and may change with the rate on the day of payment.', wa:'Rate: {r} as of {d}. The developer’s price is in pounds, the amount {c} depends on the rate on the day of payment.'},
  tr:{lab:'Teklif, PDF ve WhatsApp metninin para birimi', n:{GBP:'Sterlin', EUR:'Euro', USD:'Dolar', TRY:'Lira', KZT:'Tenge'}, rate:'Kur', on:'{d} tarihli', own:'sizin kurunuz, {d}', sent:'gönderilen teklifin kuru, {d}',
    day:'Günün kuruna dön: {r}', upd:'Günün kuruna güncelle: {r}', hint:'Geliştiricinin fiyatları sterlindir. Teklifte bu kurla çevrilir. Kur her gün güncellenir, elle de yazabilirsiniz.', stale:'Güncel kur yüklenemedi, {d} tarihli kur gösteriliyor. Göndermeden önce kontrol edin.', bad:'Kuru kontrol edin: piyasa kurundan çok farklı ({r}).',
    c:{EUR:'euro cinsinden', USD:'ABD doları cinsinden', TRY:'Türk lirası cinsinden', KZT:'Kazakistan tengesi cinsinden'}, cover:'Tutarlar {c}, kur {r}, {d}', eq:'sterlin fiyatı: {s}', eqs:'sterlin toplamı: {s}',
    note:'Geliştiricinin fiyatları İngiliz sterlini olarak belirlenmiştir. {c} tutarlar {d} tarihli {r} kuruyla çevrilmiştir ve ödeme günündeki kura göre değişebilir.', wa:'Kur: {r}, {d}. Geliştiricinin fiyatı sterlindir, {c} tutar ödeme günündeki kura bağlıdır.'},
  pl:{lab:'Waluta oferty, PDF i tekstu WhatsApp', n:{GBP:'Funty', EUR:'Euro', USD:'Dolary', TRY:'Liry', KZT:'Tenge'}, rate:'Kurs', on:'z dnia {d}', own:'Twój kurs, {d}', sent:'kurs wysłanej oferty, {d}',
    day:'Wróć do kursu dnia: {r}', upd:'Zaktualizuj do kursu dnia: {r}', hint:'Ceny dewelopera są w funtach. W ofercie są przeliczane po tym kursie. Kurs aktualizuje się codziennie, można też wpisać własny.', stale:'Nie udało się pobrać nowego kursu, pokazany jest kurs z {d}. Sprawdź go przed wysłaniem.', bad:'Sprawdź kurs: mocno odbiega od rynkowego ({r}).',
    c:{EUR:'w euro', USD:'w dolarach amerykańskich', TRY:'w lirach tureckich', KZT:'w tenge kazachskich'}, cover:'Kwoty {c} po kursie {r} z dnia {d}', eq:'cena w funtach: {s}', eqs:'razem w funtach: {s}',
    note:'Ceny dewelopera są ustalone w funtach szterlingach. Kwoty {c} przeliczono po kursie {r} z dnia {d}; mogą się zmienić wraz z kursem w dniu płatności.', wa:'Kurs: {r} z dnia {d}. Cena dewelopera jest w funtach, kwota {c} zależy od kursu w dniu płatności.'},
  de:{lab:'Währung für Angebot, PDF und WhatsApp-Text', n:{GBP:'Pfund', EUR:'Euro', USD:'Dollar', TRY:'Lira', KZT:'Tenge'}, rate:'Kurs', on:'vom {d}', own:'Ihr Kurs vom {d}', sent:'Kurs des gesendeten Angebots, {d}',
    day:'Zurück zum Tageskurs: {r}', upd:'Auf Tageskurs aktualisieren: {r}', hint:'Die Preise des Bauträgers sind in Pfund. Im Angebot werden sie zu diesem Kurs umgerechnet. Er wird täglich aktualisiert, Sie können auch einen eigenen eintragen.', stale:'Der aktuelle Kurs wurde nicht geladen, angezeigt wird der Kurs vom {d}. Bitte vor dem Senden prüfen.', bad:'Bitte Kurs prüfen: Er weicht stark vom Marktkurs ab ({r}).',
    c:{EUR:'in Euro', USD:'in US-Dollar', TRY:'in Türkischer Lira', KZT:'in Kasachischen Tenge'}, cover:'Beträge {c} zum Kurs {r} vom {d}', eq:'Preis in Pfund: {s}', eqs:'Gesamt in Pfund: {s}',
    note:'Die Preise des Bauträgers sind in Pfund Sterling festgelegt. Beträge {c} sind zum Kurs {r} vom {d} umgerechnet und können sich mit dem Kurs am Zahlungstag ändern.', wa:'Kurs: {r} vom {d}. Der Preis des Bauträgers ist in Pfund, der Betrag {c} hängt vom Kurs am Zahlungstag ab.'}
};
const put = (s, v) => s.replace(/\{(\w)\}/g, (m, k) => v[k] != null ? v[k] : m);
const tx = L => TX[L] || TX.ru;

/* what the portal passes to KPFX.init */
const S = {offer:() => null, save(){}, render(){}, tr:s => s, lang:() => 'ru', kpLang:null, sep:() => '\u00a0', after:() => false, sent:o => o.status === 'sent', toast(){}};
const kpL = () => (S.kpLang || S.lang)();

/* ---------- rates ---------- */
const ok = r => !!r && /^\d{4}-\d\d-\d\d$/.test(r.date) && FOREIGN.every(c => r[c] > BASE[c] / 4 && r[c] < BASE[c] * 8);
let R = {...BASE, at:0}, busy = null, tried = 0;
try {const s = JSON.parse(localStorage.getItem(KEY)); if (ok(s) && s.date >= BASE.date) R = s} catch (e) {}
const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
async function fetchRates(){
  for (const [url, cache] of SRC) {
    const ctl = window.AbortController ? new AbortController() : null, t = setTimeout(() => ctl && ctl.abort(), 9000);
    try {
      const j = await (await fetch(url, {cache, credentials:'omit', referrerPolicy:'no-referrer', signal:ctl ? ctl.signal : undefined})).json(), g = j.gbp || {}, r = {date:j.date, at:Date.now()};
      FOREIGN.forEach(c => r[c] = round(g[c.toLowerCase()], CUR[c].d));
      if (ok(r)) return r;
    } catch (e) {} finally {clearTimeout(t)}
  }
  return null;
}
/* loads the day's rates (at most every 6 hours) and moves the open draft to them */
function load(){
  if (busy || Date.now() - R.at < FRESH || Date.now() - tried < RETRY) return busy || Promise.resolve(R);
  tried = Date.now();
  return busy = fetchRates().then(r => {
    busy = null;
    if (r && r.date >= R.date) {R = r; try {localStorage.setItem(KEY, JSON.stringify(R))} catch (e) {}}
    settle(); return R;
  });
}
const typing = () => {const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName) && a.closest('[data-fxroot],[data-fx],.fxbox'))};
function settle(){
  if (!document.querySelector('.fxbox')) return;
  if (typing()) {document.addEventListener('focusout', () => setTimeout(settle, 60), {once:true}); return}
  const o = S.offer(); if (o && fresh(o)) {S.save(); S.render()} else redraw();
}
const redraw = () => {const b = document.querySelector('.fxbox'), o = S.offer(); if (b && o) b.outerHTML = box(o)};

/* ---------- offer ---------- */
const act = o => o && CUR[o.cur] && o.cur !== 'GBP' && o.fx > 0 ? CUR[o.cur] : null;
/* a draft follows the day's rate; a sent offer and a rate typed by the agent stay as they are */
function fresh(o){
  if (!o || !CUR[o.cur] || o.cur === 'GBP') return false;
  if (o.fx > 0 && (o.fxm || S.sent(o))) return false;
  if (o.fx === R[o.cur] && o.fxd === R.date) return false;
  day(o); return true;
}
const day = o => {o.fx = R[o.cur]; o.fxd = R.date; o.fxm = 0};
function pick(o, c){
  if (!CUR[c]) return;
  o.cur = c; if (c === 'GBP') {delete o.fx; delete o.fxd; delete o.fxm} else day(o);
}
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const dmy = s => String(s || '').slice(0, 10).split('-').reverse().join('.');
const num = (v, d, L) => {const s = v.toFixed(d).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+$)/g, L === 'en' ? ',' : '\u00a0'); return s.join(L === 'en' ? '.' : ',')};
/* "£ 1 = 590,59 ₸" */
const pair = (c, r, L) => {const k = CUR[c], n = num(r, k.d, L); return '£\u202f1 = ' + (k.after ? n + '\u00a0' + k.s : k.s + '\u202f' + n)};
const vars = (o, L) => ({c:tx(L).c[o.cur], r:pair(o.cur, o.fx, L), d:dmy(o.fxd)});

/* ---------- converting texts ---------- */
const SP = ' \\u00a0\\u202f\\u2009';
const NUM = n => `(?:\\d{1,3}(?<${n}s>[${SP}.,'’])\\d{3}(?:\\k<${n}s>\\d{3})*(?!\\d)|\\d+)(?:[.,]\\d{1,2}(?!\\d))?`;
const BIG = n => `(?<${n}k>k|K|m|M|[${SP}]?(?:тыс\\.?|млн|mln|mio\\.?|bin|milyon|million))(?![A-Za-zА-Яа-яЁё²])`;
const PRE = new RegExp(`£(?<g>[${SP}]?)(?<a>${NUM('a')})(?:${BIG('a')})?(?:(?<dash>[–-])£?(?<b>${NUM('b')})(?:${BIG('b')})?)?`, 'g');
const SUF = new RegExp(`(?<p>^|[^\\d.,])(?<a>${NUM('a')})(?:${BIG('a')})?(?<g>[${SP}]?)£`, 'g');
const mult = k => !k ? 1 : /^\s*(k|K|тыс|bin)/.test(k) ? 1e3 : 1e6;
function val(s, sep){
  s = sep ? s.split(sep).join('') : s;
  return parseFloat(s.replace(',', '.'));
}
/* big: "£170k" is a rounded figure, so its conversion is rounded too */
function out(v, o, sep, big){
  const k = CUR[o.cur], x = v * o.fx, step = big ? 10 ** Math.max(0, Math.floor(Math.log10(x || 1)) - 3) : v < 10 ? (k.d > 2 ? .01 : 1) : k.step, n = Math.round(x / step) * step;
  const s = step < 1 && n % 1 ? n.toFixed(2) : String(Math.round(n));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep || S.sep());
}
function conv(s, o){
  const k = act(o); if (!k || s == null) return s;
  s = String(s); if (s.indexOf('£') < 0) return s;
  const pre = (...m) => {
    const g = m[m.length - 1]; let {a, b} = g, tail = '';
    /* "£165 000–170 000" is a range; "£5 000-12" is not */
    const range = b != null && (g.bs || g.bk || !g.as && b.length >= a.length && +b > +a);
    if (b != null && !range) {tail = m[0].slice(m[0].indexOf(g.dash)); b = null}
    const f = (t, sep, big) => out(val(t, sep) * mult(big), o, big ? '' : sep, big), A = f(a, g.as, g.ak || (range && g.bk)), n = b ? A + g.dash + f(b, g.bs, g.bk) : A;
    return (k.after ? n + '\u00a0' + k.s : k.s + g.g + n) + tail;
  };
  const suf = (...m) => {const g = m[m.length - 1]; return g.p + out(val(g.a, g.as) * mult(g.ak), o, g.ak ? '' : g.as, g.ak) + (k.after ? '\u00a0' : g.g) + k.s};
  return S.after() ? s.replace(SUF, suf).replace(PRE, pre) : s.replace(PRE, pre).replace(SUF, suf);
}

/* ---------- screen ---------- */
const attr = o => {if (o && o === S.offer()) fresh(o); return act(o) ? ` data-fx="${o.cur}:${o.fx}"` : ''};
const SKIP = {SCRIPT:1, STYLE:1, TEXTAREA:1};
function paintText(n){
  const p = n.parentNode; if (!p || SKIP[p.nodeName] || n.nodeValue.indexOf('£') < 0) return;
  const host = p.closest('[data-fx]'); if (!host || p.closest('[data-nofx]')) return;
  const [cur, fx] = host.getAttribute('data-fx').split(':'), was = n.nodeValue;
  /* the portal's dictionary knows the texts with £, so translate first */
  const t = p.closest('[data-notr]') ? was : S.tr(was), c = conv(t, {cur, fx:+fx});
  if (c !== was) {n.nodeValue = c; if (c !== t && !p.title && !p.closest('button,select,a')) p.title = t.trim()}
}
function paint(root){
  if (root.nodeType === 3) return paintText(root);
  if (root.nodeType !== 1) return;
  (root.closest('[data-fx]') ? [root] : [...root.querySelectorAll('[data-fx]')]).forEach(h => {
    const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(paintText);
  });
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
/* the currency choice for the offer screen */
function box(o){
  load(); fresh(o);
  const L = S.lang(), t = tx(L), cur = CUR[o.cur] ? o.cur : 'GBP', k = act(o);
  let h = `<div class="kplang fxbox" data-notr data-nofx><span>${esc(t.lab)}</span><div class="seg fxseg" role="group" aria-label="${esc(t.lab)}">${CODES.map(c => `<button type="button" data-fxc="${c}" aria-pressed="${c === cur}" title="${c}"><b>${CUR[c].s}</b> ${esc(t.n[c])}</button>`).join('')}</div>`;
  if (k) {
    const moved = o.fx !== R[cur], sent = S.sent(o), old = (Date.now() - Date.parse(R.date)) / 864e5 > STALE_DAYS, r = pair(cur, R[cur], L);
    h += `<div class="fxrate"><label>${esc(t.rate)}: £\u202f1 = ${k.after ? '' : k.s} <input data-fxr inputmode="decimal" autocomplete="off" aria-label="${esc(t.rate)} £ / ${k.s}" value="${esc(num(o.fx, k.d, L).replace(/\u00a0/g, ''))}">${k.after ? ' ' + k.s : ''}</label> <em>${esc(put(o.fxm ? t.own : moved && sent ? t.sent : t.on, {d:dmy(o.fxd)}))}</em>${moved ? ` <button type="button" class="fxday" data-fxday>${esc(put(o.fxm ? t.day : t.upd, {r}))}</button>` : ''}</div>`;
    h += old && !o.fxm && !busy ? `<p class="fxhint warn">${esc(put(t.stale, {d:dmy(R.date)}))}</p>` : `<p class="fxhint">${esc(t.hint)}</p>`;
  }
  return h + '</div>';
}
const changed = () => {S.save(); S.render()};
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-fxc],[data-fxday]'), o = b && S.offer(); if (!o) return;
  e.preventDefault();
  if (b.hasAttribute('data-fxday')) day(o); else if (b.dataset.fxc === (o.cur || 'GBP')) return; else pick(o, b.dataset.fxc);
  changed();
});
document.addEventListener('change', e => {
  const i = e.target; if (!i.hasAttribute || !i.hasAttribute('data-fxr')) return;
  const o = S.offer(); if (!act(o)) return;
  const v = round(parseFloat(i.value.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')), CUR[o.cur].d), m = R[o.cur];
  if (!(v > m / 2 && v < m * 2)) {S.toast(put(tx(S.lang()).bad, {r:pair(o.cur, m, S.lang())})); redraw(); return}
  if (v === o.fx) return redraw();
  if (v === m) day(o); else {o.fx = v; o.fxd = iso(new Date()); o.fxm = 1}
  changed();
});
document.addEventListener('keydown', e => {if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-fxr')) {e.preventDefault(); e.target.blur()}});

/* ---------- PDF ---------- */
/* null for an offer in pounds: the PDF is then drawn exactly as without this module */
function pdf(o, tr){
  const k = act(o); if (!k) return null;
  const L = kpL(), t = tx(L), v = vars(o, L); tr = tr || (s => s);
  return {
    lt:s => o.note && s === o.note ? tr(s) : conv(tr(s), o),
    src:tr,
    /* word breaks for the line wrap: never inside a sum ("8 533 200 ₸") */
    sp:/(?:[^\S\u00a0\u202f]|[\u00a0\u202f](?![\d£€$₺₸]))+/,
    rate:v.r,
    cover:(sum, many) => put(t.cover, v) + (sum ? ' · ' + put(many ? t.eqs : t.eq, {s:sum}) : ''),
    note:put(t.note, v).replace(/^./, c => c.toLocaleUpperCase(L)),
    /* long sums get a smaller font instead of being cut with "…" */
    fit(ctx, s, max, size, font){if (s.indexOf(k.s) < 0) return; const min = size * .55; while (ctx.measureText(s).width > max && size > min) font(size -= .5)},
    /* font size at which several labels fit in one line */
    row(ctx, labels, max, size, gap, font){const min = size * .6; for (;;) {font(size); if (labels.reduce((a, s) => a + ctx.measureText(s).width + gap, -gap) <= max || size <= min) return size; size -= .5}}
  };
}

/* ---------- WhatsApp ---------- */
/* main(line): true for the lines where the sum in pounds is repeated in brackets */
function wa(text, o, opt = {}){
  const k = act(o); if (!k) return text;
  const L = kpL(), own = new Set(String(o.note || '').split('\n').map(s => s.trim()).filter(Boolean)), main = opt.main || (s => /^💷/.test(s));
  const src = text.split('\n'); let last = -1;
  const res = src.map((s, i) => {
    if (s.indexOf('£') < 0 || own.has(s.replace(/^💬\s*/, '').trim())) return s;
    last = i; let c = conv(s, o);
    if (main(s)) {const b = s.match(/\*([^*]*£[^*]*)\*/); if (b) {const x = '*' + conv(b[1], o) + '*'; c = c.replace(x, () => x + ' (' + b[1].trim() + ')')} else {const m = [...s.matchAll(S.after() ? SUF : PRE)][0]; if (m) {const at = m.index + m[0].length; c = conv(s.slice(0, at), o) + ' (' + m[0].trim() + ')' + conv(s.slice(at), o)}}}
    return c.replace(/💷/g, k.wa);
  });
  if (last >= 0) res.splice(last + 1, 0, '', (opt.plain ? '' : '💱 ') + put(tx(L).wa, vars(o, L)));
  return res.join('\n');
}

const css = `.fxbox .fxseg{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;overflow:visible}
.fxbox .fxseg button{white-space:nowrap}.fxbox .fxseg b{font:inherit;font-weight:700}
.fxbox .fxrate{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:10px;font-size:14px;line-height:1.4}
.fxbox .fxrate label{display:inline-flex;align-items:center;gap:6px;margin:0;font-size:14px;white-space:nowrap}
.fxbox .fxrate input{width:96px;min-height:0;margin:0;padding:7px 10px;font:inherit;font-weight:600;color:inherit;background:#fff;border:1px solid rgba(0,0,0,.22);border-radius:8px}
.fxbox .fxrate em{font-style:normal;opacity:.72}
.fxbox .fxday{border:0;background:none;padding:4px 0;font:inherit;color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.fxbox .fxhint{margin:6px 0 8px;font-size:13px;line-height:1.45;opacity:.78}.fxbox .fxhint.warn{opacity:1;color:#A3420B}
[data-fx] .kptot{flex-wrap:wrap;gap:2px 12px}[data-fx] .kptot b{margin-left:auto;white-space:nowrap}
@media (max-width:640px){.fxbox .fxrate input{font-size:16px}}`;
function init(opt){
  Object.assign(S, opt);
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  new MutationObserver(ms => ms.forEach(m => m.type === 'characterData' ? paintText(m.target) : m.addedNodes.forEach(paint))).observe(document.body, {childList:true, subtree:true, characterData:true});
  paint(document.body);
}
window.KPFX = {init, box, attr, conv, pdf, wa, pick, fresh, load, on:o => !!act(o), rate:o => act(o) ? pair(o.cur, o.fx, kpL()) : '', note:o => act(o) ? put(tx(kpL()).note, vars(o, kpL())) : '', get rates(){return {...R}}};
})();
