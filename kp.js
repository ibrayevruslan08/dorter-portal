/* КП panel: the offer opens over the catalogue, saves itself and is sent from one place.
   The same file is used by every developer portal: change it in one place and copy it to the others.
   The look comes from kp.css and the portal's own CSS variables, translations from i18n/kp.js.

   The portal creates it once with KPPanel({...}) and gives it its own functions (prices, plans, texts, PDF).
   What it does:
   - every change goes at once to the draft, to «Мои КП» and, a few seconds later, to the server;
   - the PDF is drawn while the agent chooses, so a tap on a messenger opens the phone's «Share» menu at once;
   - every send is written to the register on the server ("logSend"). Without a connection it waits in the browser and goes later.

   What a portal may add (all optional): link, links, apps, setLang (sending a link, own messenger addresses, language of the whole portal),
   unitPlan (payment plan inside the unit's card), fields and sig (own fields, and what of them changes the PDF), toServer (the offer without what must stay in the browser). */
window.KPPanel = function(a){
'use strict';
const {D, UK, PJ, I18, FX, cfg, store, api, esc, ic, img, money, plural, today, toast, showDlg, dlgClose, typeOf, ulabel, cover, schedule, offerName, offerTotal, kpLang, fdt} = a;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const O = () => a.offer(), ME = () => a.me();
const W = t => (cfg.words || {})[t] || t; // a portal may have its own word for a unit
const key = k => `${cfg.key}-${k}-${ME() ? ME().phone : ''}`;
const units = n => n + ' ' + plural(n, ...(cfg.unit || ['юнит', 'юнита', 'юнитов']));
const clone = o => JSON.parse(JSON.stringify(o));
/* the page with the catalogue of units */
const CAT = cfg.catalog || '#/units', inCat = () => location.hash.startsWith(CAT);
const toCat = () => {if (!inCat()) location.hash = CAT};
const isTouch = () => matchMedia('(pointer:coarse)').matches;

/* ---------- what the agent chose last time: logo, contacts, what to show, currency ---------- */
const prefs = () => store.get(key('kp-prefs'), {});
function savePrefs(){const o = O(); store.set(key('kp-prefs'), {...prefs(), brand:o.brand, show:o.show, mine:o.mine !== false, cur:o.cur || 'GBP'})}
function fresh(){
  const p = prefs(), o = a.blank();
  if (p.brand) o.brand = p.brand; if (p.show) o.show = {...o.show, ...p.show}; if (p.mine === false) o.mine = false;
  if (p.cur && FX.pick) FX.pick(o, p.cur);
  return o;
}
/* the agent's phone in the offer may differ from the one used to sign in */
const phone = () => prefs().phone || ME().phone;
const meName = () => [ME().fn, ME().ln].filter(Boolean).join(' ');
/* whose contacts go to the client: null means only the developer's. A developer without a phone (cfg.phone empty) is always shown with the agent's contacts */
const onlyDev = () => O().brand !== 'agent' && O().mine === false && !!cfg.phone;
const contact = () => onlyDev() ? null : {...ME(), phone:phone()};
/* a portal with client pages (a.link) can send a link to the offer instead of the file */
const linkOn = () => !!a.link && (prefs().link === undefined ? !!cfg.linkOn : prefs().link);
/* units without a list price: the agent types the price the sales office gave */
const noPrice = () => O().items.filter(i => UK[i.key] && !(+i.price > 0));
function priceless(){
  if (!noPrice().length) return false;
  toast(W('Впишите цену юнита. Её сообщает отдел продаж застройщика.'), 5000);
  const e = BOX && $$('[data-kprice]', BOX).find(x => !(+x.value > 0)); if (e) {e.scrollIntoView({block:'center'}); e.focus()}
  return true;
}

/* ---------- saving ---------- */
/* went to a client: from now on this offer stays as the client saw it. A downloaded PDF or a copied text does not count */
const real = ch => ch !== 'pdf' && ch !== 'copy', isSent = o => o.sent ? o.sent.some(s => real(s.ch)) : o.status === 'sent';
let timer = 0, pushing = false;
const queue = () => store.get(key('kp-queue'), {offers:{}, sends:[]});
function mark(id, v){const q = queue(); q.offers[id] = v; store.set(key('kp-queue'), q)}
function plan(ms){clearTimeout(timer); timer = setTimeout(push, ms)}
function touch(){
  const o = O(), l = a.offers(), i = l.findIndex(x => x.id === o.id);
  o.updated = today(); savePrefs(); a.saveDraft(); a.badge();
  if (!o.items.length) {if (i >= 0) {if (isSent(o)) {a.setOffer(fresh()); a.saveDraft()} else remove(o.id)} return}
  if (i >= 0) l[i] = clone(o); else l.unshift(clone(o));
  a.saveOffers(); mark(o.id, Date.now()); plan(3000);
}
function remove(id){
  a.setOffers(a.offers().filter(x => x.id !== id)); a.saveOffers(); mark(id, 'del'); plan(300);
  if (O().id === id) {a.setOffer(fresh()); a.saveDraft()}
}
/* offers that were deleted here but not yet on the server must not come back with the next sync */
const alive = (phone, list) => {const q = store.get(`${cfg.key}-kp-queue-${phone}`, {offers:{}}); return list.filter(o => o && q.offers[o.id] !== 'del')};
async function push(){
  if (!cfg.server || !ME() || !ME().token) return;
  if (pushing) return plan(1500);
  pushing = true; const k = key('kp-queue'), who = {phone:ME().phone, token:ME().token}, same = () => ME() && ME().token === who.token;
  try {
    for (const [id, v] of Object.entries(queue().offers)) {
      const o = a.offers().find(x => x.id === id);
      const r = v === 'del' ? await api('deleteOffer', {id, ...who})
        : o ? await api('saveOffer', {agentId:ME().id, ...who, offer:a.toServer ? a.toServer(o) : o, summary:{name:offerName(o), total:offerTotal(o), units:o.items.map(x => x.key).join(', ')}}) : {ok:true};
      if (!same()) return;
      if (!r || !r.ok) {if (r && (r.error === 'auth' || r.error === 'blocked')) a.signOut(r); return}
      const q = store.get(k, null); if (q && q.offers[id] === v) {delete q.offers[id]; store.set(k, q)}
    }
    for (const send of queue().sends) {
      const r = await api('logSend', {...who, send}); if (!same()) return;
      if (!r || (!r.ok && r.error !== 'bad')) return;
      const q = store.get(k, null); if (q) {q.sends = q.sends.filter(x => x.id !== send.id); store.set(k, q)}
    }
  } finally {pushing = false}
}
document.addEventListener('visibilitychange', () => {if (document.visibilityState === 'hidden' && Object.keys(queue().offers).length) push()});

/* writes one send: to the offer («Мои КП» shows where and when) and to the register on the server */
function log(ch){
  const o = O(), at = new Date().toISOString();
  o.sent = [...(o.sent || []), {ch, at}]; o.status = 'sent'; delete o.reopen; touch();
  if (cfg.server) {
    const q = queue(); q.sends = [...q.sends, {id:'S' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), offerId:o.id, name:offerName(o), units:o.items.map(i => i.key).join(', '), total:Math.round(offerTotal(o)), currency:o.cur || 'GBP', channel:ch, lang:kpLang(), brand:o.brand, device:isTouch() ? 'phone' : 'computer'}].slice(-200);
    store.set(key('kp-queue'), q); plan(0);
  }
  return at;
}

/* ---------- pieces ---------- */
const CH = {
  whatsapp:['WhatsApp', '<path fill="#fff" d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3zm5.1 12.4c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .2-3.2-.7-2.7-1.1-4.4-3.8-4.5-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.8.9c.3.1.5.2.5.3.1.1.1.6-.2 1.1z"/>'],
  telegram:['Telegram', '<path fill="#fff" d="M20.7 4.3 2.9 11.2c-.9.4-.9 1.1-.1 1.3l4.5 1.4 1.7 5.3c.2.6.4.8.8.8.4 0 .6-.2.9-.4l2.2-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l2.9-14c.3-1.2-.4-1.9-1.2-1.7zM8.5 13.5l9-5.7c.4-.3.8-.1.5.2l-7.4 6.7-.3 3.1-1.8-4.3z"/>'],
  viber:['Viber', '<path fill="#fff" d="M12 2.5c-5 0-8.5 1.8-8.5 8 0 3.3 1 5.3 3 6.5v3.6c0 .5.5.7.9.4l2.9-2.7c.5.1 1.1.1 1.7.1 5 0 8.5-1.8 8.5-7.9s-3.5-8-8.5-8z"/><path fill="none" stroke="#7360F2" stroke-width="1.6" stroke-linecap="round" d="M12.5 6.2c2.3 0 3.9 1.6 3.9 3.9M12.6 8.3c1 0 1.7.7 1.7 1.7"/><path fill="#7360F2" d="M9.2 6.5c.4-.2.8-.1 1 .3l.8 1.4c.2.3.1.7-.2 1l-.6.5c.4 1.1 1.2 1.9 2.3 2.3l.5-.6c.3-.3.7-.4 1-.2l1.4.8c.4.2.5.6.3 1-.4.9-1.2 1.4-2.1 1.1-2.9-.9-4.9-2.9-5.6-5.7-.2-.8.3-1.5 1.2-1.9z"/>'],
  email:['Почта', '<path fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" d="M3.5 6.5h17v11.5h-17zM4 7l8 6.5L20 7"/>'],
  other:['Другое', '<path fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" d="M12 14.5V3.5M8 7l4-3.7L16 7M6 11H5v9.5h14V11h-1"/>']
};
const CHN = {...Object.fromEntries(Object.entries(CH).map(([k, v]) => [k, v[0]])), other:'Другое приложение', pdf:'Скачан PDF', copy:'Скопирован текст'};
const chIcon = k => `<i class="chi ch-${CH[k] ? k : 'other'}">${CH[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${CH[k][1]}</svg>` : ic(k === 'pdf' ? 'pdf' : 'copy')}</i>`;
const SW = [
  ['project', 'Страница о проекте', 'Фото комплекса, описание, инфраструктура'],
  ['plans', 'Планировки', W('План каждого юнита')],
  ['real', 'Реальные фото', 'Фото построенных домов'],
  ['schedule', 'Полный график платежей', 'Все даты и суммы'],
  ['extras', 'Дополнительные расходы', 'НДС, сборы, титул, юрист']
].filter(([k]) => k !== 'real' || (cfg.sw || {}).real).map(([k, t, h]) => [k, ...((cfg.sw || {})[k] || [t, h])]).concat(cfg.more || []);
const swRow = (k, t, h, on, own) => `<label class="sw"><span><b>${t}</b><small${own ? ' data-notr' : ''}>${h}</small></span><input type="checkbox" role="switch" data-kp="${k}"${on ? ' checked' : ''}><i aria-hidden="true"></i></label>`;
function unitsBox(){
  return `<div class="kus">${O().items.map(it => {const u = UK[it.key]; if (!u) return ''; const s = a.unitPlan ? null : schedule(it.price, it.plan);
    return `<div class="ku"><img src="${img(cover(u), 1)}" alt=""><div><b>${esc(typeOf(u).name)} ${esc(ulabel(u))}</b><small>${esc(PJ[u.pid].name)}</small>${u.price ? '' : `<label class="kpr"><span>Цена, £</span><input type="number" min="0" step="1000" inputmode="numeric" data-kprice="${esc(u.key)}" value="${+it.price || ''}" placeholder="впишите цену"></label>`}${a.unitPlan ? a.unitPlan(it, u) : (+it.price > 0 ? `<small><span class="nw">${money(s.total)}</span> · <span class="nw">взнос ${money(s.downTotal)}</span></small>` : '') + `<a class="lnk" href="#/u/${u.pid}/${encodeURIComponent(u.id)}">Изменить рассрочку</a>`}</div><button type="button" class="mini" data-act="kp-rm" data-key="${esc(u.key)}" title="Убрать из КП" aria-label="Убрать из КП">${ic('trash')}</button></div>`}).join('')}
    <button type="button" class="kadd" data-act="kp-more">${ic('plus')} ${W('Добавить ещё юнит')}</button></div>`;
}
let EDIT = false;
function whoBox(){
  const o = O(), m = ME(), ag = o.brand === 'agent', card = (v, on, pic, t, h, who) => `<button type="button" role="radio" aria-checked="${on}" class="wh" data-act="kp-brand" data-v="${v}">${pic}<b>${t}</b><small>${h}<br><span data-notr>${esc(who)}</span></small><em>${ic('check')}</em></button>`;
  const field = (k, l, v, x = '') => `<label class="fl"><span>${l}</span><input data-kpme="${k}" value="${esc(v)}"${x}></label>`;
  const file = (cls, t) => `<label class="btn sm ${cls}"><input type="file" accept="image/*" id="logof" hidden>${ic('img')} ${t}</label>`;
  return `<div class="who" role="radiogroup" aria-label="Чей логотип и номера">
    ${card(cfg.brand, !ag, `<span class="wh-l dk"><img src="${cfg.logo}" alt=""></span>`, 'Застройщик', cfg.phone ? 'Логотип и отдел продаж' : 'Логотип застройщика и ваши контакты', cfg.phone || meName())}
    ${card('agent', ag, `<span class="wh-l">${m.logo ? `<img src="${m.logo}" alt="">` : `<strong data-notr>${esc(m.agency || '')}</strong>`}</span>`, 'Моё агентство', 'Логотип агентства, без застройщика', phone() + ', ' + meName())}
  </div>
  ${ag || !cfg.phone ? '' : `<div class="sws one">${swRow('mine', 'Добавить мои контакты', esc(meName() + ', ' + phone()), o.mine !== false, 1)}</div>`}
  ${onlyDev() ? '' : EDIT ? `<div class="mef"><div class="two">${field('fn', 'Имя', m.fn)}${field('ln', 'Фамилия', m.ln)}</div>
    <div class="two">${field('phone', 'Телефон в КП', phone(), ' inputmode="tel"')}${field('email', 'Почта', m.email || '', ' inputmode="email"')}</div>${field('agency', 'Агентство', m.agency)}
    <div class="mef-a">${file('line', m.logo ? 'Заменить логотип' : 'Загрузить логотип')}<button type="button" class="btn sm go" data-act="kp-edit">Готово</button></div></div>`
  : `<div class="mel"><button type="button" class="lnk" data-act="kp-edit">${ic('edit')} Изменить мои контакты</button>${ag && !m.logo ? file('go', 'Загрузить логотип') : ''}</div>`}`;
}
const langBox = () => (I18.LANGS.length > 1 ? `<div class="kplang"><span>${a.setLang ? 'Язык КП и портала' : 'Язык КП'}</span><div class="seg" data-notr>${I18.LANGS.map(([k, n]) => `<button type="button" data-act="kplang" data-l="${k}" aria-pressed="${kpLang() === k}">${n}</button>`).join('')}</div></div>` : '') + FX.box(O());
const pvBox = () => `<div class="pvb" data-pv><div class="pvb-h"><b>Так увидит клиент</b><span class="pvb-s"></span></div><button type="button" class="pvs" data-act="kp-view" aria-label="Открыть КП крупно"></button></div>`;

/* ---------- the panel ---------- */
let ON = false, BOX = null;
const saved = '<span class="saved">' + ic('check') + ' Сохраняется само</span>';
function draw(){
  if (!BOX) {BOX = document.createElement('div'); BOX.id = 'drw'; document.body.appendChild(BOX)}
  const on = ON && !!ME() && O().items.length > 0, was = BOX.classList.contains('on'), app = $('#app');
  if (on !== was) {const gap = on ? innerWidth - document.documentElement.clientWidth : 0; document.body.classList.toggle('kp-lock', on); document.body.style.paddingRight = gap ? gap + 'px' : ''; if (app) app.inert = on}
  if (!on) {if (was) {BOX.className = ''; setTimeout(() => {if (!BOX.className) BOX.innerHTML = ''}, 260)} return}
  const o = O(), b = $('.drw-b', BOX), y = b ? b.scrollTop : 0, f = document.activeElement, back = f && BOX.contains(f) && f.dataset.act ? [f.dataset.act, f.dataset.v || f.dataset.l] : null;
  BOX.innerHTML = `<div class="drw-bg" data-act="kp-close"></div><aside class="drw" role="dialog" aria-modal="true" aria-label="КП"${FX.attr(o)}><header><div><b>КП готово</b>${saved}</div><button type="button" class="mini" data-act="kp-close" aria-label="Закрыть">${ic('x')}</button></header>
    <div class="drw-b">${unitsBox()}${pvBox()}<h4>Чей логотип и номера</h4>${whoBox()}
    <h4>Что показать клиенту</h4><div class="sws">${SW.map(([k, t, h]) => swRow(k, t, h, o.show[k])).join('')}</div>${o.show.extras && a.extras ? a.extras(o) : ''}
    <h4>Язык, валюта, комментарий</h4>${langBox()}
    <label class="fl note"><span>Комментарий для клиента, если нужен</span><textarea data-o="note" rows="3" placeholder="${esc(cfg.note || '')}">${esc(o.note)}</textarea></label>
    ${a.fields ? a.fields(o) : ''}
    ${a.link ? `<h4>Как отправить</h4><div class="sws one">${swRow('link', 'Ссылка вместо файла', 'Клиент откроет КП в браузере и сам скачает PDF', linkOn())}</div>` : ''}
    <button type="button" class="lnk" data-act="newkp">${ic('plus')} Начать новое КП</button></div>
    <footer><div class="ktot"><span>${units(o.items.length)}</span><b>${money(offerTotal(o))}</b></div>
    <div class="chs">${Object.keys(CH).map(k => `<button type="button" data-act="kp-send" data-ch="${k}">${chIcon(k)}<span>${CH[k][0]}</span></button>`).join('')}</div>
    <div class="more2"><button type="button" class="btn line" data-act="kp-pdf">${ic('pdf')} Скачать PDF</button><button type="button" class="btn line" data-act="kp-copy">${ic('copy')} Скопировать текст</button></div></footer></aside>`;
  if (was) {
    $('.drw-b', BOX).scrollTop = y;
    const e = back && $$('[data-act="' + back[0] + '"]', BOX).find(x => (x.dataset.v || x.dataset.l) === back[1]); if (e) e.focus({preventScroll:true});
  } else {void BOX.offsetWidth; BOX.className = 'on'; $('.drw header .mini', BOX).focus({preventScroll:true})}
  pvKick(was ? 260 : 60);
}
/* «Back» on the phone closes the panel instead of leaving the page */
const mine = () => !!(history.state && history.state.kp);
function open(){
  if (!O().items.length) {toast(W('В КП пока нет юнитов. Нажмите «В КП» на любой карточке'), 4000); toCat(); return}
  const s = $('#side'); if (s) s.classList.remove('open');
  if (!mine()) history.pushState({kp:1}, '');
  ON = true; draw();
}
function close(leave){
  if (!ON) return; ON = false; EDIT = false; draw();
  if (mine()) {if (leave) history.replaceState(null, ''); else history.back()}
}
addEventListener('popstate', () => {const on = mine() && !!ME() && O().items.length > 0; if (on !== ON) {ON = on; draw()}});
const pill = () => O().items.length ? `<button type="button" class="pill" data-act="kp-open"${FX.attr(O())}><em>${O().items.length}</em><span>${noPrice().length ? 'Впишите цену в КП' : `КП на ${money(offerTotal(O()))}`}</span><b>Отправить ${ic('arrow')}</b></button>` : '';
function paintPill(){const p = $('.pill'); if (p) p.outerHTML = pill()}
/* after the portal has drawn a page */
function after(view){
  if (/^(units|u|projects|p)$/.test(view)) {const m = $('.main'); if (m) {m.insertAdjacentHTML('beforeend', pill()); m.classList.toggle('has-pill', !!$('.pill', m))}}
  if (ON || BOX) {ON = ON && mine(); draw()}
}
function refresh(){if (ON) {draw(); paintPill()} else a.redraw()}
/* the end of the unit's calculator */
const calcEnd = u => a.has(u.key) ? `<div class="incalc">${ic('check')}<span><b>${W('Юнит в КП')}</b><small>Всё, что вы меняете в расчёте, сразу попадает в КП</small></span></div><button type="button" class="btn go wide" data-act="kp-open">К отправке КП ${ic('arrow')}</button>`
  : `<button type="button" class="btn go wide" data-act="addcalc" data-key="${esc(u.key)}">${ic('plus')} Добавить в КП</button>`;
/* «Мои КП»: where and when the offer went. A downloaded PDF or a copied text is shown only when there is nothing else */
function sentLine(o){
  const l = (o.sent || []).filter(s => real(s.ch)), x = l.length ? l : o.sent || [];
  if (!x.length) return `<span>${o.status === 'sent' ? 'отправлено' : 'ещё не отправлено'}</span>`;
  return (l.length ? '<span>отправлено</span>: ' : '') + x.slice(-2).map(s => `<span>${CHN[s.ch] || esc(s.ch)}</span> <span data-notr>${fdt(s.at)}</span>`).join(', ');
}
function add(k, calc){
  if (!a.has(k)) {
    if (isSent(O()) && !O().reopen) {a.setOffer(fresh()); toast('Начато новое КП. Прошлое лежит в «Мои КП»', 4000)}
    a.add(k, calc); touch();
  }
  open(); a.redraw();
}

/* ---------- live PDF ---------- */
let PV = {sig:'', thumbs:[], pages:[], blob:null, run:0, id:0, busy:false, np:false, wait:[]};
const pvSig = () => {const o = O(), m = ME(); return JSON.stringify([o.id, o.items, o.brand, o.lang, o.cur, o.fx, o.show, o.mine, o.note, o.tfirst, o.lawyer, a.sig ? a.sig(o) : '', today(), m.fn, m.ln, m.agency, m.role, m.logo, m.email, m.web, m.city, phone()])};
const url = b => URL.createObjectURL(b);
function pvPaint(){
  $$('[data-pv]').forEach(b => {
    const n = PV.thumbs.length, s = $('.pvs', b); b.classList.toggle('busy', PV.busy);
    $('.pvb-s', b).textContent = PV.busy ? 'Обновляю…' : n ? n + ' ' + plural(n, 'страница', 'страницы', 'страниц') : PV.err ? 'Не удалось собрать PDF' : '';
    if (s._run === PV.run) return; const x = s.scrollLeft; s._run = PV.run;
    s.innerHTML = PV.thumbs.map(u => `<img src="${u}" alt="">`).join('') || (PV.np ? '<span class="pv-no">Впишите цену, и здесь появится КП</span>' : PV.err ? '' : '<span class="spin"></span>'); s.scrollLeft = x;
  });
}
function pvKick(ms = 260){
  if (!O().items.length || (!ON && !PV.wait.length)) return;
  if (noPrice().length) {clearTimeout(PV.t); PV.id++; if (!PV.np) Object.assign(PV, {np:true, sig:'', thumbs:[], pages:[], blob:null, err:null, busy:false, run:PV.run + 1}); return pvPaint()}
  if (PV.np) {PV.np = false; PV.run++}
  if (pvSig() === PV.sig) return pvPaint();
  PV.busy = true; PV.id++; pvPaint(); clearTimeout(PV.t); PV.t = setTimeout(pvMake, ms + (O().items.length > 4 ? 500 : 0));
}
async function pvMake(){
  if (!ME()) return;
  /* the last unit was removed, or its price, while the PDF was waiting its turn */
  if (!O().items.length || noPrice().length) {PV.busy = false; PV.wait.splice(0).forEach(f => f()); return pvPaint()}
  const sig = pvSig(), id = ++PV.id;
  try {
    const r = await cfg.pdf.make(clone(O()), contact(), a.pdfCtx()); if (id !== PV.id) return;
    const old = PV.thumbs; Object.assign(PV, {sig, thumbs:r.thumbs.map(url), pages:r.pages, blob:r.blob, busy:false, err:null, run:PV.run + 1});
    pvPaint(); setTimeout(() => old.forEach(u => URL.revokeObjectURL(u)), 4000);
  } catch (e) {if (id !== PV.id) return; console.error(e); Object.assign(PV, {busy:false, err:e, sig:'', run:PV.run + 1, thumbs:[], blob:null}); pvPaint()}
  PV.wait.splice(0).forEach(f => f());
}
/* the finished PDF of the offer as it is now */
async function ready(){
  while (PV.sig !== pvSig()) {await new Promise(f => {PV.wait.push(f); clearTimeout(PV.t); PV.busy = true; PV.id++; pvPaint(); PV.t = setTimeout(pvMake, 0)}); if (PV.err) throw PV.err; if (!ME() || !O().items.length || noPrice().length) throw new Error('nothing to send')}
  return new File([PV.blob], a.fname(), {type:'application/pdf'});
}
const readyNow = () => PV.blob && PV.sig === pvSig() ? new File([PV.blob], a.fname(), {type:'application/pdf'}) : null;
function view(){
  if (PV.busy || !PV.pages.length) return;
  const l = PV.pages.map(url); setTimeout(() => l.forEach(u => URL.revokeObjectURL(u)), 6e5);
  showDlg(`<div class="pv"><div class="pv-h"><b>Так увидит клиент</b><span>${l.length} ${plural(l.length, 'страница', 'страницы', 'страниц')}</span></div><div class="pv-p">${l.map(u => `<img src="${u}" alt="">`).join('')}</div></div>`, 'wide');
}

/* ---------- sending ---------- */
let SEND = null;
const canShare = f => {try {return !!(navigator.share && navigator.canShare && navigator.canShare({files:[f]}))} catch (e) {return false}};
const plain = t => t.replace(/\*/g, '');
const subject = () => I18.tr('Коммерческое предложение', kpLang()) + ': ' + offerName(O());
const wapp = () => 'https://wa.me/' + (contact() ? phone() : cfg.phone).replace(/\D/g, '');
/* where a site can only open the app with the text: the file is attached by hand. A portal may have its own addresses (a.links) and a link to the installed app (a.apps) */
const LINK = {
  whatsapp:t => 'https://wa.me/?text=' + encodeURIComponent(t),
  telegram:t => 'https://t.me/share/url?url=' + encodeURIComponent(wapp()) + '&text=' + encodeURIComponent(plain(t)),
  viber:t => 'viber://forward?text=' + encodeURIComponent(plain(t)),
  email:t => 'https://mail.google.com/mail/?view=cm&fs=1&su=' + encodeURIComponent(subject()) + '&body=' + encodeURIComponent(plain(t)),
  ...a.links
};
const appLink = (ch, t) => !isTouch() && a.apps && a.apps[ch] ? `<a class="lnk" href="${esc(a.apps[ch](t, SEND.url))}" data-act="kp-link">Открыть приложение ${CH[ch][0]}</a>` : '';
/* the message of the open «send» window */
const msg = () => {const t = SEND && SEND.url ? a.waText({link:SEND.url}) : a.waText(); return SEND && SEND.ch === 'email' ? plain(t) : t};
const copy = async t => {try {await navigator.clipboard.writeText(t); return true} catch (e) {return false}};
/* the phone's own «Share» menu, or steps with a link */
const menu = () => SEND && !SEND.links && (SEND.file ? canShare(SEND.file) : !!navigator.canShare) && (isTouch() || SEND.ch === 'other');
async function send(ch){
  if (!O().items.length || priceless()) return;
  if (linkOn()) return sendLink(ch);
  const S = SEND = {ch, file:readyNow()};
  if (S.file && isTouch() && canShare(S.file)) return share();
  dialog();
  if (!S.file) try {S.file = await ready()} catch (e) {if (SEND === S) {dlgClose(); toast('Не удалось собрать PDF. Попробуйте ещё раз', 5000)} return}
  if (SEND !== S) return;
  if (!menu()) {S.got = true; a.download(S.file)}
  dialog();
}
async function sendLink(ch){
  const S = SEND = {ch, web:1}; dialog();
  try {S.url = await a.link(clone(O()))} catch (e) {console.error(e)}
  if (SEND !== S) return;
  if (S.url) return dialog();
  dlgClose(); toast('Не удалось сделать ссылку. Проверьте интернет или отправьте PDF файлом', 5000);
}
async function share(){
  const S = SEND; if (!S || !(S.file || S.url) || S.busy) return; S.busy = true;
  try {await navigator.share({...(S.url ? {} : {files:[S.file]}), text:msg(), ...(S.ch === 'email' ? {title:subject()} : {})})}
  catch (e) {
    S.busy = false;
    if (S.url) {if (!e || e.name !== 'AbortError') S.links = true; return dialog()}
    if (e && e.name === 'AbortError') {if ($('.sndd[open]')) {S.msg = 'Отправка отменена'; dialog()} else {SEND = null; toast('Отправка отменена')} return}
    /* the tap was too long ago: ask for one more; otherwise the menu does not work here and the links remain */
    if (e && e.name === 'NotAllowedError' && !S.again) S.again = true; else {S.links = true; S.got = true; a.download(S.file)}
    return dialog();
  }
  S.busy = false; S.at = log(S.ch); dialog();
}
function opened(){const S = SEND; if (S && !S.at) setTimeout(() => {if (SEND === S) {S.at = log(S.ch); dialog()}}, 500)}
function dialog(){
  const S = SEND, ch = S.ch, n = CH[ch][0], t = msg(), app = ch === 'email' ? 'Gmail' : n;
  const file = `<div class="snd-f">${ic('pdf')}<span><b data-notr>${esc(a.fname())}</b><small>${S.file ? (S.file.size / 1048576).toFixed(1).replace('.', ',') + ' МБ' : 'Собираю PDF…'}</small></span>${S.file ? '' : '<i class="spin s"></i>'}</div>`;
  const text = `<details class="snd-t"><summary>Текст сообщения</summary><pre data-notr>${esc(t)}</pre></details><button type="button" class="lnk" data-act="kp-text">${ic('copy')} <span>Скопировать текст</span></button>`;
  const dis = S.file ? '' : ' disabled', put = h => showDlg(`<div class="snd">${h}</div>`, 'sndd');
  const mail = ch === 'email' ? `<a class="lnk" href="mailto:?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(t)}" data-act="kp-link">Открыть другую почту</a>` : '';
  if (S.at) return put(`<div class="snd-ok">${ic('check')}</div><h3>${!S.web && (S.links || S.got) ? 'Осталось прикрепить PDF' : 'Готово'}</h3>
    ${S.web ? '<p>Клиент откроет КП по ссылке и сам скачает PDF.</p>' : S.links || S.got ? `${file}<p>${isTouch() ? 'PDF лежит в «Загрузках». Прикрепите его к сообщению клиенту.' : 'PDF лежит в «Загрузках». Перетащите его в чат или письмо клиенту.'}</p>` : `<p>Если в чат ушёл только PDF, скопируйте текст и вставьте его следом.</p>`}
    ${text}<p class="snd-n"><span>Отправка записана</span>: <span>${CHN[ch]}</span>, <span data-notr>${fdt(S.at)}</span></p>
    <div class="snd-a"><button type="button" class="btn go" data-act="newkp">${ic('plus')} Новое КП</button><button type="button" class="btn line" data-act="dclose">Остаться в этом КП</button></div>`);
  if (S.web) return put(`<h3>${ch === 'other' ? 'Отправить КП' : 'Отправить: ' + n}</h3>${!S.url ? '<div class="snd-f"><i class="spin s"></i><span><b>Готовлю ссылку…</b></span></div>' : `<p>Клиент откроет КП в браузере и сам скачает PDF. Приложение и регистрация ему не нужны.</p>
    ${ch !== 'other' ? `<a class="btn go wide big" href="${esc(LINK[ch](t, S.url))}"${ch === 'viber' ? '' : ' target="_blank" rel="noopener"'} data-act="kp-link">${chIcon(ch)} Открыть ${app}</a>${mail}${appLink(ch, t)}`
      : navigator.share && !S.links ? `<button type="button" class="btn go wide big" data-act="kp-share">${chIcon(ch)} Выбрать приложение</button>`
      : `<button type="button" class="btn go wide big" data-act="kp-textgo">${ic('copy')} <span>Скопировать текст со ссылкой</span></button>`}
    <div class="snd-u"><a class="lnk" href="${esc(S.url)}" target="_blank" rel="noopener">${ic('eye')} <span>Как увидит клиент</span></a><button type="button" class="lnk" data-act="kp-url">${ic('copy')} <span>Скопировать ссылку</span></button></div>${text}`}`);
  if (menu()) return put(`<h3>${ch === 'other' ? 'Отправить КП' : 'Отправить: ' + n}</h3>${file}
    <button type="button" class="btn go wide big" data-act="kp-share"${dis}>${chIcon(ch)} ${ch === 'other' ? 'Выбрать приложение' : 'Отправить'}</button>
    <p>${ch === 'other' ? 'Откроется меню «Поделиться». PDF и текст уже прикреплены, выберите приложение и клиента.' : `Откроется меню «Поделиться». PDF и текст уже прикреплены, выберите ${ch === 'email' ? 'почту' : n} и клиента.`}</p>${S.msg ? `<p class="snd-m">${S.msg}</p>` : ''}`);
  const step = (i, h, b) => `<li><i>${i}</i><div><b>${h}</b>${b}</div></li>`;
  put(`<h3>${ch === 'other' ? 'Отправить через другое приложение' : 'Отправить: ' + n}</h3><ol class="snd-l">
    ${step(1, S.file ? 'PDF скачан' : 'PDF скачается сам', file + (S.file ? `<button type="button" class="lnk" data-act="kp-again">Скачать ещё раз</button>` : ''))}
    ${ch === 'other' ? step(2, 'Скопируйте текст и откройте нужное приложение', `<button type="button" class="btn go" data-act="kp-textgo"${dis}>${ic('copy')} Скопировать текст</button>`)
      : step(2, ch === 'viber' ? 'Откройте Viber и выберите клиента' : `Откройте ${app}, текст уже вставлен`, `<a class="btn go" href="${esc(LINK[ch](t))}"${ch === 'viber' ? '' : ' target="_blank" rel="noopener"'} data-act="kp-link">${chIcon(ch)} Открыть ${app}</a>${ch === 'email' ? mail : ch === 'viber' ? '<small>Текст скопируется сам. Если он вставился не весь, вставьте его в чат ещё раз.</small>' : appLink(ch, t)}`)}
    ${step(3, isTouch() ? 'Прикрепите PDF из «Загрузок»' : ch === 'email' ? 'Прикрепите PDF к письму' : 'Перетащите PDF в чат клиента', '')}</ol>${ch === 'other' ? '' : text}`);
}
async function pdfOnly(){
  if (priceless()) return;
  toast('Собираю PDF…', 20000);
  try {const f = readyNow() || await ready(); if (await a.download(f)) {log('pdf'); refresh(); toast('PDF скачан')} else toast('Скачивание отменено')}
  catch (e) {toast('Не удалось собрать PDF. Попробуйте ещё раз', 5000)}
}

/* ---------- the register for the manager ---------- */
let RG = {d:30, p:'all', q:'', n:40, m:12};
const list = s => String(s || '').split(/,\s*/).filter(Boolean);
const pids = r => [...new Set(list(r.units).map(k => UK[k] ? UK[k].pid : k.split(':')[0]))].filter(p => PJ[p]);
const count = (rows, f) => {const m = {}; rows.forEach(r => [].concat(f(r)).forEach(k => m[k] = (m[k] || 0) + 1)); return Object.entries(m).sort((x, y) => y[1] - x[1])};
const ago = at => {const t = Date.parse(at); if (!t) return '—'; const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? 'сегодня' : d === 1 ? 'вчера' : d + ' ' + plural(d, 'день', 'дня', 'дней') + ' назад'};
function regRows(d){
  const from = RG.d ? Date.now() - RG.d * 864e5 : 0;
  return (d.sends || []).filter(r => (Date.parse(r.at) || 0) >= from && (RG.p === 'all' || pids(r).includes(RG.p))).sort((x, y) => String(y.at).localeCompare(String(x.at)));
}
/* everyone who has an account, and those who sent offers and were deleted later */
function regAgents(d, rows){
  const m = {};
  (d.agents || []).forEach(x => m[x.id] = {id:x.id, n:0, m:0, name:(x.fn + ' ' + x.ln).trim(), agency:x.agency, phone:x.phone, logins:+x.logins || 0, last:x.lastLogin || x.created || ''});
  (d.sends || []).forEach(r => {const x = m[r.agentId] = m[r.agentId] || {id:r.agentId, n:0, m:0, name:r.agent, agency:r.agency, phone:r.phone, logins:0, last:''}; if (String(r.at) > String(x.last)) x.last = r.at});
  /* n: went to a client, m: a downloaded PDF or a copied text */
  rows.forEach(r => m[r.agentId][real(r.channel) ? 'n' : 'm']++);
  return Object.values(m).sort((x, y) => y.n - x.n || y.m - x.m || String(y.last).localeCompare(String(x.last)));
}
const period = () => RG.d ? 'за ' + RG.d + ' ' + plural(RG.d, 'день', 'дня', 'дней') : 'за всё время';
function regView(d){
  if (!d.sends) return `<div class="regv"><h3>Реестр отправленных КП</h3><p class="muted">Реестр начнёт заполняться после обновления скрипта в Google Таблице (файл Code.gs).</p></div>`;
  const rows = regRows(d), ag = regAgents(d, rows), act = ag.filter(x => x.n || x.m), sends = rows.filter(r => real(r.channel)), ch = count(sends, r => r.channel), pj = count(rows, pids), q = RG.q.toLowerCase().trim();
  const hit = r => !q || [r.agent, r.name, r.agency, r.phone].join(' ').toLowerCase().includes(q), log = rows.filter(hit), who = ag.filter(hit);
  return `<div class="regv"><div class="adm-bar"><div class="seg sm">${[[7, '7 дней'], [30, '30 дней'], [90, '90 дней'], [0, 'Всё время']].map(([v, n]) => `<button type="button" data-act="kp-reg" data-k="d" data-v="${v}" aria-pressed="${RG.d === v}">${n}</button>`).join('')}</div>
    ${D.projects.length > 1 ? `<label class="sel"><span>Проект</span><select data-kpreg="p"><option value="all">Все проекты</option>${D.projects.map(p => `<option value="${p.id}"${RG.p === p.id ? ' selected' : ''}>${esc(p.short || p.name)}</option>`).join('')}</select></label>` : ''}
    <label class="srch">${ic('eye')}<input type="search" data-kpreg="q" placeholder="${W('Поиск: агент, агентство, юнит')}" value="${esc(RG.q)}"></label></div>
  <div class="adm-k"><div><b>${sends.length}</b><span>КП отправлено</span>${rows.length > sends.length ? `<small>ещё ${rows.length - sends.length} раз скачали PDF или скопировали текст</small>` : ''}</div><div><b>${act.length} из ${Math.max(act.length, (d.agents || []).length)}</b><span>агентов работали с КП</span></div><div><b>${ch[0] ? CHN[ch[0][0]] || esc(ch[0][0]) : '—'}</b><span>чаще всего</span></div><div><b>${pj[0] ? esc(PJ[pj[0][0]].short || PJ[pj[0][0]].name) : '—'}</b><span>самый популярный проект</span></div></div>
  <div class="reg-h"><h3>Кто пользуется</h3><button type="button" class="btn sm line" data-act="kp-report">${ic('copy')} Скопировать отчёт для застройщика</button></div>
  <div class="ract">${who.slice(0, RG.m).map(x => {const old = x.last && Date.now() - Date.parse(x.last) > 14 * 864e5; return `<div><span><b data-notr>${esc(x.name)}</b><small data-notr>${esc(x.agency)}</small></span><strong>${x.n} КП${x.m ? `<small>+ ${x.m} PDF и текст</small>` : ''}</strong><em${old ? ' class="old"' : ''}><span>${old ? 'затих' : 'был на портале'}</span> <span>${ago(x.last)}</span></em></div>`}).join('') || '<p class="muted">Никого не нашлось.</p>'}</div>
  ${who.length > RG.m ? `<div class="more"><button type="button" class="btn sm line" data-act="kp-reg" data-k="m" data-v="${RG.m + 40}">Показать ещё агентов: ${who.length - RG.m}</button></div>` : ''}
  <div class="reg-h"><h3>Все отправки</h3><button type="button" class="btn sm line" data-act="kp-table">${ic('copy')} Скопировать таблицу</button></div>
  <div class="rlog">${log.slice(0, RG.n).map(r => `<div>${chIcon(r.channel)}<span><b>${list(r.units).map(k => UK[k] ? `<span>${esc(typeOf(UK[k]).name)} ${esc(ulabel(UK[k]))}</span>` : `<span data-notr>${esc(k)}</span>`).join(', ')}</b><small><span>${pids(r).map(p => esc(PJ[p].name)).join(', ')}</span> · <span>${r.brand === 'без логотипа' ? 'логотип агентства' : 'логотип застройщика'}</span> · <span>${esc(r.device)}</span></small></span><span><b data-notr>${esc(r.agent)}</b><small>${CHN[r.channel] || esc(r.channel)}</small></span><strong>${money(r.total)}</strong><em data-notr>${fdt(r.at)}</em></div>`).join('') || `<p class="muted">${rows.length ? 'Ничего не нашлось.' : 'За этот срок отправок не было.'}</p>`}</div>
  ${log.length > RG.n ? `<div class="more"><button type="button" class="btn sm line" data-act="kp-reg" data-k="n" data-v="${RG.n + 100}">Показать ещё отправок: ${log.length - RG.n}</button></div>` : ''}
  <p class="muted">Канал записывается, когда агент нажимает кнопку отправки. Данные клиентов в реестр не попадают.</p></div>`;
}
function report(d){
  const rows = regRows(d), ag = regAgents(d, rows).filter(x => x.n || x.m), n = ag.reduce((s, x) => s + x.n, 0), T = I18.tr, line = (n, v) => '• ' + n + ': ' + v;
  return [cfg.name + ': ' + T('активность агентов') + ' ' + T(period()), '', T('Отправлено КП') + ': ' + n, T('Скачали PDF или скопировали текст') + ': ' + (rows.length - n), T('Агентов работали с КП') + ': ' + ag.length + ' ' + T('из') + ' ' + (d.agents || []).length, '',
    T('По агентам') + ':', ...ag.map(x => line(x.name + (x.agency ? ', ' + x.agency : ''), x.n + (x.m ? ' (+ ' + x.m + ' ' + T('PDF и текст') + ')' : ''))), '', T('По каналам') + ':', ...count(rows, r => r.channel).map(([k, n]) => line(T(CHN[k] || k), n)), '', T('По проектам') + ':', ...count(rows, pids).map(([k, n]) => line(PJ[k].name, n))].join('\n');
}
const table = d => [['Дата', 'Агент', 'Агентство', 'Телефон', 'Объекты', 'Сумма', 'Куда', 'Оформление', 'Устройство'].map(x => I18.tr(x)).join('\t'), ...regRows(d).map(r => [fdt(r.at), r.agent, r.agency, r.phone, list(r.units).map(k => UK[k] ? PJ[UK[k].pid].name + ' ' + I18.tr(ulabel(UK[k])) : k).join('; '), Math.round(r.total || 0), I18.tr(CHN[r.channel] || r.channel), I18.tr(r.brand), I18.tr(r.device)].join('\t'))].join('\n');

/* ---------- events: each returns true when the panel has handled it ---------- */
function click(act, t, e){
  if (act === 'add') {add(t.dataset.key); return true}
  if (act === 'addcalc') {add(t.dataset.key, 1); return true}
  if (act === 'newkp') {if (O().items.length) touch(); a.setOffer(fresh()); a.saveDraft(); dlgClose(); close(true); toast(W('Начато новое КП: выберите юнит')); if (inCat()) a.redraw(); else toCat(); return true}
  if (act === 'open') {const o = a.offers().find(x => x.id === t.dataset.id); if (o) {a.setOffer({...clone(o), reopen:1}); a.saveDraft(); a.badge(); open()} return true}
  if (act === 'dup') {const o = a.offers().find(x => x.id === t.dataset.id); if (o) {const c = {...clone(o), id:a.blank().id, title:'', status:'draft', created:today()}; delete c.sent; delete c.reopen; a.setOffer(c); touch(); open(); a.redraw()} return true}
  if (act === 'kplang') {const l = t.dataset.l; if (a.setLang && l === kpLang()) return true; O().lang = l; touch(); if (a.setLang) a.setLang(l); else refresh(); return true}
  if (!/^kp-/.test(act)) return false;
  if (act === 'kp-open') {e.preventDefault(); open()}
  else if (act === 'kp-close') close();
  else if (act === 'kp-more') {close(true); toCat()}
  else if (act === 'kp-rm') {a.setItems(O().items.filter(i => i.key !== t.dataset.key)); const last = !O().items.length; touch(); if (last) close(); a.redraw()}
  else if (act === 'kp-brand') {O().brand = t.dataset.v; touch(); draw()}
  else if (act === 'kp-edit') {EDIT = !EDIT; draw(); if (EDIT) $('[data-kpme]', BOX).focus()}
  else if (act === 'kp-view') view();
  else if (act === 'kp-send') send(t.dataset.ch);
  else if (act === 'kp-share') share();
  else if (act === 'kp-link') {if (SEND && SEND.ch === 'viber') copy(plain(msg())); opened()}
  else if (act === 'kp-again') {if (SEND && SEND.file) a.download(SEND.file)}
  else if (act === 'kp-url') copy(SEND.url).then(ok => $('span', t).textContent = ok ? 'Ссылка скопирована' : 'Не удалось скопировать');
  else if (act === 'kp-text' || act === 'kp-textgo') copy(msg()).then(ok => {if (act === 'kp-textgo' && ok) return opened(); const s = $('span', t) || t; s.textContent = ok ? 'Текст скопирован' : 'Не удалось скопировать'});
  else if (act === 'kp-pdf') pdfOnly();
  else if (act === 'kp-copy') {if (!priceless()) copy(a.waText()).then(ok => {if (ok) {log('copy'); refresh()} toast(ok ? 'Текст скопирован' : 'Не удалось скопировать')})}
  else if (act === 'kp-reg') {RG[t.dataset.k] = +t.dataset.v; if (t.dataset.k === 'd') RG.n = 40; a.redraw()}
  else if (act === 'kp-report') copy(report(a.admin())).then(ok => toast(ok ? 'Отчёт скопирован' : 'Не удалось скопировать'));
  else if (act === 'kp-table') copy(table(a.admin())).then(ok => toast(ok ? 'Таблица скопирована — вставьте в Excel или Google Таблицу' : 'Не удалось скопировать'));
  return true;
}
function change(el){
  const k = el.dataset.kp;
  if (k === 'link') {store.set(key('kp-prefs'), {...prefs(), link:el.checked}); return true}
  if (k === 'mine') {O().mine = el.checked; touch(); setTimeout(draw, 230); return true}
  if (k) {O().show[k] = el.checked; touch(); if (k === 'extras' && a.extras) setTimeout(draw, 230); else pvKick(120); return true}
  if (el.dataset.kprice) {const it = O().items.find(i => i.key === el.dataset.kprice); if (it) {it.price = Math.max(0, Math.round(+el.value || 0)); touch(); refresh(); a.redraw()} return true}
  if (el.dataset.kpme) {
    const f = el.dataset.kpme, v = el.value.trim();
    if (f === 'phone') {store.set(key('kp-prefs'), {...prefs(), phone:v.replace(/\D/g, '').length > 8 && v !== ME().phone ? v : ''}); if (!prefs().phone) el.value = ME().phone}
    else if (!v && (f === 'fn' || f === 'agency')) {el.value = ME()[f]; toast('Заполните имя и агентство.')}
    else a.saveProfile({[f]:v});
    pvKick(); return true;
  }
  if (el.dataset.kpreg === 'p') {RG.p = el.value; a.redraw(); return true}
  return false;
}
function input(el){
  if (el.dataset.o) {O()[el.dataset.o] = el.value; touch(); pvKick(900); return true}
  if (el.dataset.kpreg === 'q') {RG.q = el.value; const p = el.selectionStart; a.redraw(); const i = $('[data-kpreg=q]'); i.focus(); i.setSelectionRange(p, p); return true}
  return false;
}
/* a link inside the panel leads to a page under it */
document.addEventListener('click', e => {const l = e.target.closest('#drw a[href^="#/"]'); if (l && ON) {ON = false; EDIT = false; draw()}}, true);
document.addEventListener('keydown', e => {
  if (!ON || $('dialog[open]')) return;
  if (e.key === 'Escape') return close();
  if (e.key !== 'Tab') return;
  const l = $$('button,a[href],input,textarea,select', $('.drw')).filter(x => !x.disabled && x.offsetParent), i = l.indexOf(document.activeElement);
  if (e.shiftKey ? i <= 0 : i === l.length - 1) {e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus()}
});
function start(){ON = mine() && !!ME() && O().items.length > 0; if (mine() && !ON) history.replaceState(null, ''); if (ME()) plan(1500)}
function reset(){ON = false; EDIT = false; SEND = null; clearTimeout(PV.t); clearTimeout(timer); draw(); PV.thumbs.forEach(u => URL.revokeObjectURL(u)); PV = {...PV, sig:'', thumbs:[], pages:[], blob:null, id:PV.id + 1, busy:false, run:PV.run + 1}}
return {start, reset, fresh, touch, remove, alive, open, close, after, refresh, paintPill, pvKick, click, change, input, contact, calcEnd, sentLine, regView, push};
};
