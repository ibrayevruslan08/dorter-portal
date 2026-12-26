/* Dörter Construction · commercial offer (КП): A4 pages drawn on canvas and written into a PDF without libraries.
   Two looks: brand 'cc' (Dörter logo and sales contacts) and 'agent' (white label: agency logo/name only, no developer branding). */
{
const W = 1240, HH = 1754, M = 90;
const C = {navy:'#141518', deep:'#0E0F11', gold:'#E0A23A', goldd:'#B07A22', goldl:'#F2C46B', cream:'#F4EFE6', paper:'#F7F5F1', line:'#E6E1D8', ink:'#17181B', mut:'#6E6A63', green:'#B07A22',
  dep:'#F5E2BF', down:'#E0A23A', pre:'#B07A22', post:'#9A948A'};
const SERIF = 'Oswald, "Arial Narrow", Arial, sans-serif', SANS = 'Inter, "Segoe UI", Arial, sans-serif';
const IMG = {};
let LT = s => s; /* KP language: set per document from X.tr */
let FX = null; /* currency of the KP (fx.js); null when the offer is in pounds */
const load = src => !src ? Promise.resolve(null) : IMG[src] || (IMG[src] = new Promise(res => {const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src}));
let fontsReady = null;
const fonts = () => fontsReady || (fontsReady = (async () => {
  if (!document.fonts || !document.fonts.load) return;
  const probe = 'Аа Яя Жж £€$₺₸0 ĞğŞşİı ąęłżńść ÄäÖöÜüß';
  try {await Promise.race([Promise.all(['600 40px Oswald', '500 40px Oswald', '400 40px Oswald', '300 20px Inter', '400 20px Inter', '500 20px Inter', '600 20px Inter', '700 20px Inter'].map(f => document.fonts.load(f, probe))), new Promise(r => setTimeout(r, 4000))])} catch (e) {}
})());
const font = (ctx, w, s, fam, it) => ctx.font = (it ? 'italic ' : '') + w + ' ' + s + 'px ' + fam;
function text(ctx, s, x, y, o = {}){
  const fam = o.f || SANS; font(ctx, o.w || (fam === SERIF ? 600 : 400), o.s || 22, fam, o.i); ctx.fillStyle = o.c || C.ink; ctx.textAlign = o.a || 'left'; ctx.textBaseline = 'alphabetic';
  s = String(s ?? ''); if (!o.raw) s = LT(s); if (o.ls) {try {ctx.letterSpacing = o.ls + 'px'} catch (e) {}}
  if (FX && o.max) FX.fit(ctx, s, o.max, o.s || 22, z => font(ctx, o.w || (fam === SERIF ? 600 : 400), z, fam, o.i));
  if (o.max) while (ctx.measureText(s).width > o.max && s.length > 2) s = s.slice(0, -2).trimEnd() + '…';
  ctx.fillText(s, x, y); const w = ctx.measureText(s).width; try {ctx.letterSpacing = '0px'} catch (e) {} return w;
}
function lines(ctx, s, maxW, o = {}){
  const fam = o.f || SANS; font(ctx, o.w || (fam === SERIF ? 600 : 400), o.s || 22, fam, o.i);
  const out = []; let line = '';
  for (const w of (o.raw ? String(s || '') : LT(String(s || ''))).split(FX ? FX.sp : /\s+/).filter(Boolean)) {const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) {out.push(line); line = w} else line = t}
  if (line) out.push(line); return out;
}
function wrap(ctx, s, x, y, maxW, lh, o = {}){
  let L = lines(ctx, s, maxW, o);
  if (FX && L.length > (o.lines || 99) && !o.raw && lines(ctx, FX.src(s), maxW, {...o, raw:1}).length <= o.lines) while (L.length > o.lines && o.s > 12) {o = {...o, s:o.s - .5}; L = lines(ctx, s, maxW, o)}
  if (o.lines && L.length > o.lines) {L = L.slice(0, o.lines); L[L.length - 1] = L[L.length - 1].replace(/[,.;:]?$/, '…')}
  L.forEach((l, i) => text(ctx, l, x, y + i * lh, {...o, raw:1})); return L.length * lh;
}
function cover(ctx, im, x, y, w, h, fy = .5){
  if (!im) {ctx.fillStyle = C.cream; ctx.fillRect(x, y, w, h); return}
  const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) * fy, sw, sh, x, y, w, h);
}
function contain(ctx, im, x, y, w, h, al = 'c'){
  if (!im) return null; const s = Math.min(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s;
  const dx = al === 'l' ? x : x + (w - dw) / 2; ctx.drawImage(im, dx, y + (h - dh) / 2, dw, dh); return {w:dw, h:dh, x:dx};
}
function rr(ctx, x, y, w, h, r){ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()}
function box(ctx, x, y, w, h, r, fill, stroke){rr(ctx, x, y, w, h, r); if (fill) {ctx.fillStyle = fill; ctx.fill()} if (stroke) {ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke()}}
function clipImg(ctx, im, x, y, w, h, r, fy){ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip(); cover(ctx, im, x, y, w, h, fy); ctx.restore()}
function grad(ctx, y0, y1, a0, a1, rgb = '14,15,17'){const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(' + rgb + ',' + a0 + ')'); g.addColorStop(1, 'rgba(' + rgb + ',' + a1 + ')'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0)}
function check(ctx, x, y, c){ctx.strokeStyle = c || C.gold; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 7, y + 7); ctx.lineTo(x + 19, y - 6); ctx.stroke()}
const instText = (s, X) => {if (!s.n) return ''; if (s.n1 && s.n2) {const a = s.inst[0].a, b = s.inst[s.inst.length - 1].a; if (Math.abs(a - b) > 1) return s.n1 + ' × ' + X.money(a) + ' + ' + s.n2 + ' × ' + X.money(b)} return s.n + ' × ' + X.money(s.perInst)};
const scrub = s => String(s || '').replace(/D[öo]rter Construction|D[öo]rter Group|4ER Group of Companies|D[öo]rter/gi, 'застройщика');

async function pages(O, ME, X){
  await fonts();
  FX = window.KPFX ? window.KPFX.pdf(O, X.tr) : null;
  LT = FX ? FX.lt : X.tr || (s => s);
  const ig = O.brand !== 'agent', S = O.show || {};
  const items = (O.items || []).filter(i => X.UK[i.key]);
  if (!items.length) throw new Error('В КП нет юнитов');
  const T = ig ? (s => s) : scrub;
  const [logoC, logoW, agLogo] = await Promise.all([load('img/logo-dt.png'), load('img/logo-dt-w.png'), load(ME && ME.logo)]);
  const out = [], links = [];
  const page = (bg = '#fff') => {const c = document.createElement('canvas'); c.width = W; c.height = HH; const ctx = c.getContext('2d'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, HH); out.push(c); return ctx};
  const link = (x, y, w, h, url) => links.push({pg:out.length - 1, x, y, w, h, url});
  const today = X.dmy(new Date());
  const agencyName = (ME && ME.agency) || 'Коммерческое предложение';
  const coverOf = u => {const t = X.typeOf(u); return (X.realFor(u) && t.real && t.real.length && u.st === 'a') ? t.real[0] : (t.ext[0] || X.PJ[u.pid].hero)};
  const extOf = u => {const t = X.typeOf(u); return [...(X.realFor(u) && t.real ? t.real : []), ...t.ext, ...t.int].filter((v, i, a) => a.indexOf(v) === i)};
  const preload = names => Promise.all(names.filter(Boolean).map(n => load(X.img(n))));

  /* brand mark: light = for dark backgrounds */
  function mark(ctx, x, y, h, light){
    if (ig) return contain(ctx, light ? logoW : logoC, x, y, h * 6, h, 'l');
    if (agLogo) {
      if (light) {box(ctx, x - 14, y - 12, Math.min(h * 3.4, agLogo.width / agLogo.height * h) + 28, h + 24, 12, 'rgba(255,255,255,.94)')}
      return contain(ctx, agLogo, x, y, h * 3.4, h, 'l');
    }
    text(ctx, agencyName, x, y + h * .72, {f:SERIF, s:Math.round(h * .55), c:light ? '#fff' : C.navy, max:620}); return null;
  }
  function header(ctx){
    mark(ctx, M, 30, 60, false);
    text(ctx, 'КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ', W - M, 60, {a:'right', s:14, w:600, c:C.goldd, ls:3});
    text(ctx, today, W - M, 86, {a:'right', s:16, c:C.mut});
  }
  function title(ctx, eb, h, y){
    text(ctx, eb.toUpperCase(), M, y, {s:15, w:600, c:C.goldd, ls:3});
    return y + 18 + wrap(ctx, h, M, y + 62, W - 2 * M, 62, {f:SERIF, s:52, c:C.navy, lines:2});
  }

  /* ---------- 1. cover ---------- */
  const u0 = X.UK[items[0].key], t0 = X.typeOf(u0), p0 = X.PJ[u0.pid];
  {
    const ctx = page(C.deep);
    const [hero] = await preload([coverOf(u0)]);
    cover(ctx, hero, 0, 0, W, HH, .5);
    grad(ctx, 0, 420, .78, 0); grad(ctx, 760, HH, 0, .94); ctx.fillStyle = 'rgba(14,15,17,.28)'; ctx.fillRect(0, HH - 520, W, 520);
    mark(ctx, M, 70, ig ? 110 : 84, true);
    if (ig) text(ctx, 'Северный Кипр · с 2010 года', W - M, 128, {a:'right', s:17, c:'rgba(255,255,255,.8)', ls:1});
    let y = HH - 700;
    text(ctx, 'КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ', M, y, {s:18, w:600, c:C.goldl, ls:5});
    ctx.fillStyle = C.gold; ctx.fillRect(M, y + 26, 90, 3);
    if (items.length === 1) {
      y += 110; y += wrap(ctx, t0.name, M, y, W - 2 * M, 92, {f:SERIF, s:84, c:'#fff', lines:2});
      text(ctx, LT(X.ulabel(u0)) + ' · ' + p0.name + ', ' + LT(p0.place), M, y + 4, {s:30, c:'rgba(255,255,255,.9)', max:W - 2 * M});
      text(ctx, [X.kindOf(u0), u0.rooms, X.m2(u0.net)].filter(Boolean).join(' · '), M, y + 50, {s:24, c:'rgba(255,255,255,.7)', max:W - 2 * M});
    } else {
      const projs = [...new Set(items.map(i => X.PJ[X.UK[i.key].pid].name))];
      y += 110; text(ctx, 'Подборка из ' + items.length + ' ' + X.plural(items.length, 'объекта', 'объектов', 'объектов'), M, y, {f:SERIF, s:76, c:'#fff', max:W - 2 * M});
      text(ctx, projs.join(' · ') + ' · Северный Кипр', M, y + 64, {s:28, c:'rgba(255,255,255,.88)', max:W - 2 * M});
      text(ctx, items.slice(0, 4).map(i => {const u = X.UK[i.key]; return X.typeOf(u).name.replace(/^(Лофт|Пентхаус|Студия-пентхаус)\s+(?=[A-ZА-Я0-9])/, '') + ' ' + X.ulabel(u)}).join(', ') + (items.length > 4 ? '…' : ''), M, y + 108, {s:22, c:'rgba(255,255,255,.66)', max:W - 2 * M});
    }
    /* key figures */
    const s0 = X.schedule(items[0].price, items[0].plan);
    const figs = items.length === 1
      ? [['Стоимость', X.money(s0.total)], ['Первый взнос', X.money(s0.downTotal)], s0.n ? ['Рассрочка', instText(s0, X)] : ['Оплата', '100%'], ['Площадь', X.m2(u0.net) || '—']]
      : [['Объектов', String(items.length)], ['Цены от', X.money(Math.min(...items.map(i => X.schedule(i.price, i.plan).total)))], ['Первый взнос от', X.money(Math.min(...items.map(i => X.schedule(i.price, i.plan).downTotal)))], ['Рассрочка', 'до ' + Math.max(...items.map(i => X.schedule(i.price, i.plan).months)) + ' мес.']];
    const fy = HH - 330, fw = (W - 2 * M) / 4;
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(M, fy - 30, W - 2 * M, 1);
    figs.forEach(([l, v], i) => {const x = M + i * fw; if (i) {ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x - 18, fy, 1, 96)} text(ctx, l.toUpperCase(), x, fy + 22, {s:14, w:600, c:'rgba(255,255,255,.6)', ls:2}); text(ctx, v, x, fy + 78, {f:SERIF, s:38, c:C.goldl, max:fw - 30})});
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(M, HH - 170, W - 2 * M, 1);
    if (FX) text(ctx, FX.cover(items.length === 1 ? X.money(s0.total) : X.money(items.reduce((a, i) => a + X.schedule(i.price, i.plan).total, 0)), items.length > 1), M, HH - 194, {s:17, c:'rgba(255,255,255,.78)', max:W - 2 * M, raw:1});
    const who = ME ? [ME.fn + ' ' + (ME.ln || ''), ME.role || '', ME.agency || ''].filter(Boolean).join(' · ') : '';
    if (who) text(ctx, 'Подготовил: ' + who, M, HH - 116, {s:20, w:500, c:'#fff', max:W - 2 * M - 220});
    text(ctx, [ME && ME.phone, ME && ME.email].filter(Boolean).join(' · '), M, HH - 84, {s:18, c:'rgba(255,255,255,.7)', max:W - 2 * M - 220});
    text(ctx, today, W - M, HH - 116, {a:'right', s:20, w:500, c:'#fff'});
    if (ME && ME.phone) link(M, HH - 106, 520, 30, 'https://wa.me/' + String(ME.phone).replace(/\D/g, ''));
  }

  /* ---------- 2. overview of several units ---------- */
  if (items.length > 1) {
    const per = 6;
    for (let k = 0; k < items.length; k += per) {
      const ctx = page(); header(ctx);
      let y = title(ctx, 'Подборка', k ? 'Подборка объектов (продолжение)' : 'Объекты в предложении', 190) + 30;
      const chunk = items.slice(k, k + per), ims = await preload(chunk.map(i => coverOf(X.UK[i.key])));
      chunk.forEach((it, j) => {
        const u = X.UK[it.key], t = X.typeOf(u), p = X.PJ[u.pid], s = X.schedule(it.price, it.plan), h = 200;
        box(ctx, M, y, W - 2 * M, h, 18, C.paper, C.line);
        clipImg(ctx, ims[j], M, y, 300, h, 18);
        const x = M + 330;
        text(ctx, (p.name + ' · ' + p.place).toUpperCase(), x, y + 40, {s:13, w:600, c:C.goldd, ls:2, max:440});
        text(ctx, t.name + ' ' + X.ulabel(u), x, y + 84, {f:SERIF, s:32, c:C.navy, max:430});
        text(ctx, [X.kindOf(u), u.rooms, u.gross ? X.m2(u.gross) : '', u.ph ? X.phName(u) : ''].filter(Boolean).join(' · '), x, y + 120, {s:18, c:C.mut, max:440});
        wrap(ctx, X.planSummary(s), x, y + 156, 430, 24, {s:16, c:C.ink, lines:2});
        text(ctx, X.money(s.total), W - M - 30, y + 84, {a:'right', f:SERIF, s:34, c:C.navy});
        text(ctx, 'взнос ' + X.money(s.downTotal), W - M - 30, y + 120, {a:'right', s:17, c:C.mut});
        if (s.n) text(ctx, instText(s, X), W - M - 30, y + 148, {a:'right', s:17, w:600, c:C.green, max:FX ? 262 : 0});
        y += h + 22;
      });
      if (k + per >= items.length) {
        const tot = items.reduce((a, i) => a + X.schedule(i.price, i.plan).total, 0);
        ctx.fillStyle = C.navy; ctx.fillRect(M, y + 4, W - 2 * M, 2);
        text(ctx, 'Итого по предложению', M, y + 54, {s:22, w:600, c:C.navy}); text(ctx, X.money(tot), W - M - 30, y + 56, {a:'right', f:SERIF, s:38, c:C.navy});
      }
    }
  }

  /* ---------- 3. project pages ---------- */
  if (S.project) {
    for (const pid of [...new Set(items.map(i => X.UK[i.key].pid))]) {
      const p = X.PJ[pid], ctx = page(); header(ctx);
      const [h1, g1, g2] = await preload([p.hero, p.gallery[1], p.gallery[2]]);
      cover(ctx, h1, 0, 120, W, 600, .55);
      let y = 800;
      text(ctx, (p.place + ' · ' + p.status).toUpperCase(), M, y, {s:15, w:600, c:C.goldd, ls:3, max:W - 2 * M});
      text(ctx, p.name.toUpperCase(), M, y + 74, {f:SERIF, s:60, w:500, c:C.navy, max:W - 2 * M});
      text(ctx, p.sub, M, y + 118, {s:24, w:500, c:C.gold, max:W - 2 * M}); y += 40;
      y += 126; y += wrap(ctx, T(p.lead), M, y, W - 2 * M, 38, {s:24, w:400, c:C.ink, lines:3}) + 20;
      /* facts */
      const fw = (W - 2 * M) / p.facts.length;
      box(ctx, M, y, W - 2 * M, 120, 16, C.cream);
      p.facts.forEach(([b, s], i) => {const x = M + i * fw + 28; text(ctx, b, x, y + 58, {f:SERIF, s:34, c:C.navy, max:fw - 40}); text(ctx, s, x, y + 92, {s:16, c:C.mut, max:fw - 40})});
      y += 170;
      /* about + distances */
      const lw = 640, rx = M + lw + 50, rw = W - M - rx; let ly = y;
      for (const para of p.about) {if (ly > HH - 260) break; ly += wrap(ctx, T(para), M, ly, lw, 31, {s:19.5, c:C.ink, lines:Math.max(1, Math.floor((HH - 200 - ly) / 31))}) + 14}
      text(ctx, 'ИНФРАСТРУКТУРА', rx, y - 4, {s:14, w:600, c:C.goldd, ls:3});
      let ry = y + 34;
      (p.dist && p.dist.length ? p.dist.map(d => d.join(' — ')) : (p.amen || [])).slice(0, 8).forEach(l => {check(ctx, rx, ry - 8); text(ctx, l, rx + 36, ry, {s:18, c:C.ink, max:rw - 36}); ctx.fillStyle = C.line; ctx.fillRect(rx, ry + 14, rw, 1); ry += 44});
      ry += 10;
      if (ry < HH - 330) {const gh = Math.min(240, HH - 150 - ry); clipImg(ctx, g1, rx, ry, (rw - 14) / 2, gh, 12); clipImg(ctx, g2, rx + (rw + 14) / 2, ry, (rw - 14) / 2, gh, 12)}
    }
  }

  /* ---------- 4. units ---------- */
  const doneType = new Set();
  for (const it of items) {
    const u = X.UK[it.key], t = X.typeOf(u), p = X.PJ[u.pid], s = X.schedule(it.price, it.plan), tk = u.pid + ':' + u.t;
    const ph = extOf(u), ims = await preload([coverOf(u), ...ph.filter(n => n !== coverOf(u)).slice(0, 3)]);
    {
      const ctx = page(); header(ctx);
      cover(ctx, ims[0], 0, 120, W, 640, .55);
      if (X.realFor(u) && t.real && t.real.includes(coverOf(u))) {box(ctx, M, 690, 250, 44, 22, 'rgba(31,87,69,.92)'); text(ctx, 'Реальное фото дома', M + 125, 719, {a:'center', s:17, w:600, c:'#fff'})}
      const tw = (W - 2 * M - 40) / 3;
      [1, 2, 3].forEach((n, i) => clipImg(ctx, ims[n], M + i * (tw + 20), 780, tw, 200, 12));
      let y = 1046;
      text(ctx, (p.name + ' · ' + p.place).toUpperCase(), M, y, {s:15, w:600, c:C.goldd, ls:3, max:640});
      {let fs = 50; font(ctx, 600, fs, SERIF); while (ctx.measureText(t.name).width > 660 && fs > 36) {fs -= 2; font(ctx, 600, fs, SERIF)} text(ctx, t.name, M, y + 64, {f:SERIF, s:fs, c:C.navy, max:660})}
      text(ctx, X.ulabel(u) + ' · ' + [X.kindOf(u), u.rooms].filter(Boolean).join(' · '), M, y + 104, {s:21, c:C.mut, max:660});
      /* price box */
      const bx = W - M - 380; box(ctx, bx, y - 40, 380, 170, 18, C.deep);
      text(ctx, s.disc ? 'ЦЕНА СО СКИДКОЙ' : 'ЦЕНА', bx + 30, y, {s:14, w:600, c:'rgba(255,255,255,.6)', ls:2});
      if (FX) text(ctx, X.money(s.net), bx + 352, y, {a:'right', s:16, w:600, c:'rgba(255,255,255,.8)', raw:1});
      text(ctx, X.money(s.net), bx + 30, y + 58, {f:SERIF, s:46, c:C.goldl, max:320});
      text(ctx, s.disc ? 'по прайсу ' + X.money(s.price) + ', скидка ' + X.money(s.disc) : (s.n ? 'рассрочка: ' + instText(s, X) : 'полная оплата'), bx + 30, y + 98, {s:16, c:'rgba(255,255,255,.75)', max:330});
      /* spec + features */
      y += 160;
      const rows = X.specRows(u).filter(r => !['Проект', 'Тип', 'Статус'].includes(r[0])).map(r => [r[0], T(r[1])]);
      const lw = 540; let ly = y;
      text(ctx, 'ХАРАКТЕРИСТИКИ', M, ly, {s:14, w:600, c:C.goldd, ls:3}); ly += 22;
      for (const [k, v] of rows) {if (ly > HH - 150) break; const L = lines(ctx, v, lw - 230, {s:18}).slice(0, 2); ctx.fillStyle = C.line; ctx.fillRect(M, ly + 10 + L.length * 26 + 4, lw, 1); text(ctx, k, M, ly + 34, {s:17, c:C.mut}); L.forEach((l, i) => text(ctx, l, M + 230, ly + 34 + i * 26, {s:18, w:500, c:C.ink, raw:1})); ly += 18 + L.length * 26}
      const rx = M + lw + 50, rw = W - M - rx; let ry = y;
      text(ctx, 'ОСОБЕННОСТИ', rx, ry, {s:14, w:600, c:C.goldd, ls:3}); ry += 50;
      for (const f of t.feat) {const L = lines(ctx, T(f), rw - 40, {s:18}); if (ry + L.length * 26 > HH - (u.rent || (O.note && it === items[0]) ? 260 : 130)) break; check(ctx, rx, ry - 8); L.forEach((l, i) => text(ctx, l, rx + 36, ry + i * 26, {s:18, c:C.ink, raw:1})); ry += L.length * 26 + 14}
      if (u.rent && u.price) {ry += 6; box(ctx, rx, ry - 4, rw, 74, 12, '#EEF5EF'); wrap(ctx, 'Ожидаемая аренда ≈ ' + u.rent + '% в год — около ' + X.money(u.price * u.rent / 100) + ' (оценка застройщика)', rx + 20, ry + 28, rw - 40, 25, {s:17, w:500, c:C.green, lines:2}); ry += 90}
      if (O.note && it === items[0] && ry < HH - 200) {box(ctx, rx, ry, rw, HH - 130 - ry, 12, C.cream); text(ctx, 'КОММЕНТАРИЙ АГЕНТА', rx + 20, ry + 34, {s:13, w:600, c:C.goldd, ls:2}); wrap(ctx, O.note, rx + 20, ry + 66, rw - 40, 26, {s:18, i:1, c:C.ink, lines:Math.max(1, Math.floor((HH - 170 - ry - 66) / 26))})}
    }
    /* plans */
    if (S.plans && t.plans.length && !doneType.has('pl' + tk)) {
      doneType.add('pl' + tk);
      const pl = t.plans.slice(0, 4), pi = await preload(pl.map(x => x[0]));
      const ctx = page(); header(ctx);
      const y0 = title(ctx, p.name, 'Планировки · ' + t.name, 190) + 30, n = pl.length;
      const cols = n > 2 ? 2 : 1, rws = Math.ceil(n / cols), gw = (W - 2 * M - (cols - 1) * 30) / cols, gh = (HH - 140 - y0 - (rws - 1) * 30) / rws;
      pl.forEach(([, cap], i) => {const x = M + (i % cols) * (gw + 30), y = y0 + Math.floor(i / cols) * (gh + 30); box(ctx, x, y, gw, gh, 14, C.paper, C.line); contain(ctx, pi[i], x + 20, y + 20, gw - 40, gh - 80); text(ctx, cap, x + gw / 2, y + gh - 24, {a:'center', s:17, w:500, c:C.mut, max:gw - 40})});
    }
    /* real photos */
    if (S.real && X.realFor(u) && t.real && t.real.length > 1 && !doneType.has('re' + tk)) {
      doneType.add('re' + tk);
      const rp = t.real.slice(0, 6), ri = await preload(rp);
      const ctx = page(); header(ctx);
      const y0 = title(ctx, 'Реальные фото', T(t.realNote || 'Готовый дом сегодня'), 190) + 30;
      const h1 = 620; clipImg(ctx, ri[0], M, y0, W - 2 * M, h1, 16);
      const rest = ri.slice(1), cw = (W - 2 * M - 30) / 2, ch = (HH - 140 - y0 - h1 - 30 - 30) / 2;
      rest.slice(0, 4).forEach((im, i) => clipImg(ctx, im, M + (i % 2) * (cw + 30), y0 + h1 + 30 + Math.floor(i / 2) * (ch + 30), cw, ch, 14));
    }
    /* payment */
    paymentPages(it, u, t, p, s);
  }

  function paymentPages(it, u, t, p, s){
    let ctx = page(); header(ctx);
    let y = title(ctx, 'Условия оплаты', t.name + ' ' + X.ulabel(u), 190);
    const plan = X.PLANS[it.plan.id];
    text(ctx, (plan ? plan.n : 'Индивидуальный план'), M, y + 18, {s:21, w:600, c:C.green, max:W - 2 * M});
    y += 20 + wrap(ctx, X.planSummary(s) + (s.n ? ', последний платёж ' + X.dmy(s.end) : '') + '.', M, y + 52, W - 2 * M, 30, {s:20, c:C.mut, lines:2}) + 40;
    /* KPIs */
    const k = [['Стоимость', X.money(s.total), s.disc ? 'скидка ' + X.money(s.disc) : s.markup ? 'вкл. наценку ' + X.money(s.markup) : 'цена по прайсу'],
      ['Депозит', X.money(s.dep), 'при бронировании'],
      ['Первый взнос', X.money(s.downTotal), s.downPct + '% вместе с депозитом'],
      s.n ? ['Платежи', instText(s, X), X.everyName(s.every)] : ['Остаток', '—', 'оплачено полностью']];
    const kw = (W - 2 * M - 3 * 20) / 4;
    k.forEach(([l, v, sub], i) => {const x = M + i * (kw + 20); box(ctx, x, y, kw, 150, 16, i === 0 ? C.deep : C.paper, i === 0 ? null : C.line); text(ctx, l.toUpperCase(), x + 24, y + 40, {s:13, w:600, c:i === 0 ? 'rgba(255,255,255,.6)' : C.goldd, ls:2}); if (v.includes(' + ')) v.split(' + ').forEach((part, j) => text(ctx, (j ? '+ ' : '') + part, x + 24, y + 76 + j * 30, {f:SERIF, s:24, c:C.navy, max:kw - 40})); else text(ctx, v, x + 24, y + 92, {f:SERIF, s:v.length > 14 ? 26 : 32, c:i === 0 ? C.goldl : C.navy, max:kw - 40}); text(ctx, sub, x + 24, y + 132, {s:15, c:i === 0 ? 'rgba(255,255,255,.65)' : C.mut, max:kw - 40})});
    y += 190;
    /* bar */
    const seg = [['dep', 'Депозит', s.dep], ['down', 'Первый взнос', s.downTotal - s.dep], ['pre', s.keysD ? 'До ключей' : 'Рассрочка', s.rows.filter(r => r.k === 'pre' || r.k === 'inst').reduce((a, r) => a + r.a, 0)], ['post', 'После ключей', s.rows.filter(r => r.k === 'post').reduce((a, r) => a + r.a, 0)]].filter(x => x[2] > .5);
    let bx = M; const bw = W - 2 * M - (seg.length - 1) * 6;
    seg.forEach(([kk, , a]) => {const w = Math.max(8, bw * a / s.total); box(ctx, bx, y, w, 22, 11, C[kk]); bx += w + 6});
    const lf = FX ? FX.row(ctx, seg.map(([, n, a]) => LT(n + ' ' + Math.round(a / s.total * 100) + '% · ' + X.money(a))), W - 2 * M - 26, 16, 56, z => font(ctx, 400, z, SANS)) : 16;
    let lx = M; seg.forEach(([kk, n, a]) => {ctx.fillStyle = C[kk]; ctx.beginPath(); ctx.arc(lx + 8, y + 58, 8, 0, 7); ctx.fill(); lx += 26 + text(ctx, n + ' ' + Math.round(a / s.total * 100) + '% · ' + X.money(a), lx + 24, y + 64, {s:lf, c:C.ink}) + 30});
    if (s.keysD) {text(ctx, 'Передача ключей (план): ' + X.dmy(s.keysD).slice(3), M, y + 100, {s:16, w:600, c:C.navy}); y += 36}
    y += 120;
    /* schedule */
    const ex = S.extras ? X.extrasFor(u.pid, s.net, u.t) : [];
    const exH = ex.length ? 250 + ex.length * 66 : 0;
    if (S.schedule) {
      const cols = [[M, 'left', '№'], [M + 60, 'left', 'Дата'], [M + 220, 'left', 'Платёж'], [W - M - 340, 'right', 'Сумма'], [W - M - 170, 'right', 'Оплачено'], [W - M, 'right', 'Остаток']];
      const head = yy => {box(ctx, M - 16, yy, W - 2 * M + 32, 48, 10, C.cream); cols.forEach(([x, a, n]) => text(ctx, n.toUpperCase(), x, yy + 31, {a, s:13, w:600, c:C.goldd, ls:2})); return yy + 48};
      text(ctx, 'ГРАФИК ПЛАТЕЖЕЙ', M, y, {s:15, w:600, c:C.goldd, ls:3}); y = head(y + 22);
      const RH = 38;
      s.rows.forEach((r, i) => {
        if (y + RH > HH - 140) {ctx = page(); header(ctx); text(ctx, ('График платежей · ' + t.name + ' ' + X.ulabel(u) + ' (продолжение)').toUpperCase(), M, 190, {s:15, w:600, c:C.goldd, ls:3, max:W - 2 * M}); y = head(220)}
        const bold = r.k === 'dep' || r.k === 'down';
        if (i % 2) {ctx.fillStyle = '#F7F8F4'; ctx.fillRect(M - 16, y, W - 2 * M + 32, RH)}
        const o = {s:17, w:bold ? 600 : 400, c:C.ink};
        text(ctx, String(i + 1), M, y + 26, {...o, c:C.mut}); text(ctx, X.dmy(r.d), M + 60, y + 26, o); text(ctx, r.l, M + 220, y + 26, {...o, max:W - 2 * M - 220 - 360});
        text(ctx, X.money(r.a), W - M - 340, y + 26, {...o, a:'right', w:600, c:C.navy}); text(ctx, Math.round(r.pct) + '%', W - M - 170, y + 26, {...o, a:'right', c:C.mut}); text(ctx, X.money(r.left), W - M, y + 26, {...o, a:'right'});
        y += RH;
      });
      ctx.fillStyle = C.navy; ctx.fillRect(M - 16, y + 4, W - 2 * M + 32, 2);
      text(ctx, 'Итого', M + 60, y + 40, {s:19, w:700, c:C.navy}); text(ctx, X.money(s.total), W - M - 340, y + 40, {a:'right', s:19, w:700, c:C.navy});
      y += 80;
    } else {
      const first = s.rows.slice(0, 3);
      text(ctx, 'КЛЮЧЕВЫЕ ПЛАТЕЖИ', M, y, {s:15, w:600, c:C.goldd, ls:3}); y += 40;
      first.forEach(r => {text(ctx, X.dmy(r.d), M, y, {s:19, c:C.mut}); text(ctx, r.l, M + 170, y, {s:19, c:C.ink}); text(ctx, X.money(r.a), W - M, y, {a:'right', s:19, w:600, c:C.navy}); y += 40});
      if (s.inst.length) {text(ctx, 'Далее ' + s.inst.length + ' ' + X.plural(s.inst.length, 'платёж', 'платежа', 'платежей') + ' ' + X.everyName(s.every) + ' по ' + X.money(s.perInst) + ' до ' + X.dmy(s.end), M, y, {s:19, c:C.ink}); y += 40}
      y += 30;
    }
    if (ex.length) {
      if (y + exH > HH - 150) {ctx = page(); header(ctx); y = 200}
      const exT = ex.reduce((a, e) => a + e.amt, 0);
      box(ctx, M - 16, y, W - 2 * M + 32, exH - 20, 18, '#F4FAEC', C.gold); ctx.lineWidth = 1;
      text(ctx, 'РАСХОДЫ ПОКУПАТЕЛЯ СВЕРХ ЦЕНЫ', M + 14, y + 50, {s:16, w:600, c:C.goldd, ls:3});
      text(ctx, '≈ ' + X.money(exT), W - M - 14, y + 58, {a:'right', f:SERIF, s:44, w:500, c:C.navy});
      text(ctx, (exT / s.net * 100).toFixed(1).replace('.', ',') + '% от цены ' + X.money(s.net), W - M - 14, y + 90, {a:'right', s:16, c:C.mut});
      let ey = y + 140;
      ex.forEach(e => {
        ctx.fillStyle = C.line; ctx.fillRect(M + 14, ey - 34, W - 2 * M - 28, 1);
        text(ctx, e.n, M + 14, ey, {s:21, w:600, c:C.ink, max:560});
        text(ctx, e.when, M + 14, ey + 24, {s:15, c:C.mut, max:600});
        text(ctx, e.pct ? (X.pct ? X.pct(e.pct) : String(e.pct).replace('.', ',') + '%') : 'от ' + X.money(2000), W - M - 260, ey + 8, {a:'right', s:19, w:600, c:C.goldd});
        text(ctx, X.money(e.amt), W - M - 14, ey + 8, {a:'right', s:24, w:700, c:C.navy});
        ey += 66;
      });
      ctx.fillStyle = C.navy; ctx.fillRect(M + 14, ey - 30, W - 2 * M - 28, 2);
      text(ctx, 'Цена + расходы покупателя', M + 14, ey + 6, {s:21, w:700, c:C.navy});
      text(ctx, X.money(s.net + exT), W - M - 14, ey + 10, {a:'right', f:SERIF, s:34, w:500, c:C.navy});
      wrap(ctx, 'Ориентировочно, от цены по договору. Титул: 4% за первую недвижимость, 5,5% за вторую (сниженная ставка до 05.01.2027); платится по ставке на дату переоформления.', M + 14, ey + 52, W - 2 * M - 28, 22, {s:14, c:C.mut, lines:2});
      y += exH;
    }
    if (y < HH - 190) wrap(ctx, 'Расчёт предварительный. Цена, наличие и график оплаты фиксируются в договоре' + (ig ? ' с Dörter Construction' : '') + ' на дату сделки.', M, Math.max(y + 10, HH - 200), W - 2 * M, 24, {s:15, c:C.mut, lines:2});
  }

  /* ---------- 5. contacts ---------- */
  {
    const ctx = page(C.deep);
    const [bg] = await preload([p0.gallery[2] || p0.hero]);
    cover(ctx, bg, 0, 0, W, 760, .5); grad(ctx, 0, 760, .35, 1);
    ctx.fillStyle = C.deep; ctx.fillRect(0, 760, W, HH - 760);
    mark(ctx, M, 80, ig ? 100 : 76, true);
    let y = 640;
    text(ctx, ME ? 'СВЯЖИТЕСЬ СО МНОЙ' : 'СВЯЖИТЕСЬ С НАМИ', M, y, {s:16, w:600, c:C.goldl, ls:5});
    text(ctx, ME ? 'Покажу объекты вживую или по видео' : 'Покажем объекты вживую или по видео', M, y + 76, {f:SERIF, s:52, c:'#fff', max:W - 2 * M});
    y += 150;
    if (ME) {
      box(ctx, M, y, W - 2 * M, 290, 20, 'rgba(255,255,255,.06)', 'rgba(255,255,255,.14)');
      const ini = ((ME.fn || ' ')[0] + (ME.ln || ' ')[0]).trim().toUpperCase();
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(M + 100, y + 110, 62, 0, 7); ctx.fill();
      text(ctx, ini, M + 100, y + 128, {a:'center', f:SERIF, s:46, c:C.deep});
      const ax = M + 200;
      text(ctx, (ME.fn + ' ' + (ME.ln || '')).trim(), ax, y + 90, {f:SERIF, s:40, c:'#fff', max:W - 2 * M - 240});
      text(ctx, [ME.role, ME.agency, ME.city].filter(Boolean).join(' · '), ax, y + 130, {s:20, c:'rgba(255,255,255,.7)', max:W - 2 * M - 240});
      let cy = y + 190;
      const row = (lab, val, url) => {if (!val) return; text(ctx, lab, ax, cy, {s:16, w:600, c:C.goldl, ls:1}); const w = text(ctx, val, ax + 150, cy, {s:21, w:500, c:'#fff', max:W - 2 * M - 400}); if (url) link(ax + 150, cy - 26, w, 34, url); cy += 40};
      row('WhatsApp', ME.phone, ME.phone ? 'https://wa.me/' + String(ME.phone).replace(/\D/g, '') : '');
      row('Email', ME.email, ME.email ? 'mailto:' + ME.email : '');
      if (ME.web && cy < y + 290) row('Сайт', ME.web, /^https?:/.test(ME.web) ? ME.web : '');
      y += 340;
    }
    if (!ig) {
      const th = await preload(items.slice(0, 3).map(i => coverOf(X.UK[i.key]))); const n3 = th.length, tw = (W - 2 * M - (n3 - 1) * 24) / n3;
      th.forEach((im, i) => {const x = M + i * (tw + 24); clipImg(ctx, im, x, y, tw, 300, 16); const u = X.UK[items[i].key]; text(ctx, X.typeOf(u).name + ' ' + X.ulabel(u), x, y + 340, {s:18, w:600, c:'#fff', max:tw}); text(ctx, X.PJ[u.pid].name + ' · ' + X.PJ[u.pid].place, x, y + 368, {s:16, c:'rgba(255,255,255,.6)', max:tw})});
    }
    if (ig) {
      const D = X.D.company;
      text(ctx, 'ЗАСТРОЙЩИК', M, y, {s:14, w:600, c:C.goldl, ls:4});
      text(ctx, D.name, M, y + 50, {f:SERIF, s:34, c:'#fff'});
      text(ctx, D.tag, M, y + 88, {s:18, c:'rgba(255,255,255,.65)', max:W - 2 * M});
      let py = y + 140;
      D.phones.forEach(([ph, l], i) => {const x = M + (i % 2) * 520, yy = py + Math.floor(i / 2) * 40; const w = text(ctx, ph, x, yy, {s:20, w:500, c:'#fff'}); text(ctx, l, x + w + 12, yy, {s:16, c:'rgba(255,255,255,.55)'}); link(x, yy - 26, w, 34, 'https://wa.me/' + ph.replace(/\D/g, ''))});
      py += Math.ceil(D.phones.length / 2) * 40 + 10;
      const w1 = text(ctx, D.emails[0], M, py, {s:19, c:'#fff'}); link(M, py - 24, w1, 32, 'mailto:' + D.emails[0]);
      const w2 = text(ctx, D.site.replace(/^https?:\/\//, ''), M + 520, py, {s:19, c:C.goldl}); link(M + 520, py - 24, w2, 32, D.site);
      text(ctx, D.address, M, py + 40, {s:17, c:'rgba(255,255,255,.6)', max:W - 2 * M});
      const tours = [...new Set(items.map(i => X.PJ[X.UK[i.key].pid]))].filter(p => p.tour);
      if (tours.length) {let tx = M; tours.forEach(p => {const w = text(ctx, '3D-тур ' + p.name + ' →', tx, py + 92, {s:18, w:600, c:C.goldl}); link(tx, py + 66, w, 34, p.tour); tx += w + 40})}
    }
    if (FX) wrap(ctx, FX.note, M, HH - 170, W - 2 * M, 24, {s:15, c:'rgba(255,255,255,.8)', lines:2, raw:1});
    wrap(ctx, LT('Предложение носит информационный характер и не является офертой. Цены и наличие — по прайс-листу ' + (ig ? 'Dörter Construction' : 'застройщика') + ' на %D%, подтверждаются на дату сделки. Изображения — визуализации, кроме отмеченных как реальные фото.').replace('%D%', LT(p0.priceDate)), M, HH - 110, W - 2 * M, 24, {s:15, c:'rgba(255,255,255,.5)', lines:3});
  }

  /* footers */
  const n = out.length, foot = ig ? 'Dörter Construction · коммерческое предложение' : (ME && ME.agency ? ME.agency + ' · коммерческое предложение' : 'Коммерческое предложение');
  out.forEach((cv, i) => {if (i === 0 || i === n - 1) return; const ctx = cv.getContext('2d'); ctx.fillStyle = C.line; ctx.fillRect(M, HH - 74, W - 2 * M, 1); const fw = text(ctx, foot + ' · ' + today, M, HH - 40, {s:15, w:500, c:C.mut, max:900}); if (FX) text(ctx, '· ' + FX.rate, M + fw + 6, HH - 40, {s:15, w:500, c:C.mut, raw:1}); text(ctx, (i + 1) + ' / ' + n, W - M, HH - 40, {a:'right', s:15, w:600, c:C.navy})});
  return {canvases:out, links};
}

/* PDF writer: one JPEG per page + link annotations */
const jpeg = (cv, q) => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('canvas')), 'image/jpeg', q));
function pdf(jpgs, links = []){
  const PW = 595.28, PH = 841.89, enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = x => {const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length};
  const esc = s => s.replace(/[\\()]/g, m => '\\' + m).replace(/[^\x20-\x7e]/g, c => encodeURIComponent(c));
  push('%PDF-1.4\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10]));
  let id = 3; const pageIds = [], objs = [];
  jpgs.forEach((jpg, i) => {const pid = id++, iid = id++, cid = id++; pageIds.push(pid); objs.push({pid, iid, cid, jpg, lk:links.filter(x => x.pg === i).map(x => ({x, aid:id++}))})});
  const obj = (n, body) => {offs[n] = len; push(n + ' 0 obj\n'); body(); push('\nendobj\n')};
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push('<< /Type /Pages /Kids [' + pageIds.map(x => x + ' 0 R').join(' ') + '] /Count ' + jpgs.length + ' >>'));
  const sx = PW / W, sy = PH / HH;
  objs.forEach(({pid, iid, cid, jpg, lk}) => {
    obj(pid, () => push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + iid + ' 0 R >> >> /Contents ' + cid + ' 0 R' + (lk.length ? ' /Annots [' + lk.map(a => a.aid + ' 0 R').join(' ') + ']' : '') + ' >>'));
    obj(iid, () => {push('<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + HH + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n'); push(jpg); push('\nendstream')});
    const cs = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
    obj(cid, () => push('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream'));
    lk.forEach(({x, aid}) => {const r = [x.x * sx, PH - (x.y + x.h) * sy, (x.x + x.w) * sx, PH - x.y * sy].map(v => v.toFixed(2)).join(' '); obj(aid, () => push('<< /Type /Annot /Subtype /Link /Rect [' + r + '] /Border [0 0 0] /A << /S /URI /URI (' + esc(x.url) + ') >> >>'))});
  });
  const xref = len; let xr = 'xref\n0 ' + id + '\n0000000000 65535 f \n';
  for (let i = 1; i < id; i++) xr += String(offs[i] || 0).padStart(10, '0') + ' 00000 n \n';
  push(xr + 'trailer\n<< /Size ' + id + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
  return new Blob(parts, {type:'application/pdf'});
}
/* one pass for the offer panel: the PDF, its pages (JPEG) and small previews. Canvases are freed page by page: phones have little memory for them */
async function make(O, ME, X, tw = 480){
  const r = await pages(O, ME, X), jpgs = [], thumbs = [];
  for (const cv of r.canvases) {
    const t = document.createElement('canvas'); t.width = tw; t.height = Math.round(tw * HH / W); const c = t.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, t.width, t.height);
    thumbs.push(await jpeg(t, .82)); jpgs.push(await jpeg(cv, .86)); cv.width = cv.height = t.width = t.height = 0;
  }
  return {blob:pdf(await Promise.all(jpgs.map(async b => new Uint8Array(await b.arrayBuffer()))), r.links), pages:jpgs, thumbs};
}
window.CCPDF = {make};
}
