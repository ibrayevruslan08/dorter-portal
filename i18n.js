/* Dörter Construction portal · languages.
   The interface is written in Russian; other languages are applied on the fly:
   every Russian text (page, PDF, WhatsApp) is turned into a template where numbers become {0}, {1}…,
   looked up in i18n/<lang>.js (window.CCL[lang]) and filled back with the same numbers.
   Untranslated pieces fall back to translating each " · " part on its own, then to Russian. */
(function(){
  const LANGS = [['ru', 'Русский', 'RU'], ['en', 'English', 'EN'], ['tr', 'Türkçe', 'TR'], ['pl', 'Polski', 'PL'], ['de', 'Deutsch', 'DE']];
  const CYR = /[А-Яа-яЁё]/, CYRN = /[А-Яа-яЁё№]/;
  const NUM = /\d+(?:[.,]\d+| \d{3}(?!\d))*/g;
  const LOC = {ru:'ru', en:'en', tr:'tr', pl:'pl', de:'de'};
  const NO = {en:'No. ', tr:'No. ', pl:'nr ', de:'Nr. '};
  const norm = s => String(s).replace(/[\u00a0\u202f\u2009]/g, ' ');
  const DICT = {}, LOW = {};
  /* window.CCD = [[ru, en, tr, pl, de], …] from i18n/dict.js */
  function dict(L){
    if (DICT[L]) return DICT[L];
    const i = LANGS.findIndex(x => x[0] === L), D = {}, lo = {};
    (window.CCD || []).forEach(r => {if (r[i] == null || r[i] === '') return; const k = norm(r[0]).replace(/№\s*/g, NO[L] || 'No. ').replace(/м²/g, 'm²').replace(/No\. /g, NO[L] || 'No. '); D[k] = r[i]; lo[k.toLowerCase()] = r[i]});
    LOW[L] = lo; return DICT[L] = D;
  }
  const MISS = new Set();
  let lang = 'ru';
  try {lang = localStorage.getItem('dt-lang') || (navigator.language || 'ru').slice(0, 2)} catch (e) {}
  if (!LANGS.some(l => l[0] === lang)) lang = 'ru';

  function tpl(s){const nums = []; const k = s.replace(NUM, m => '{' + (nums.push(m) - 1) + '}'); return [k, nums]}
  function fill(t, nums){return t.replace(/\{(\d+)\}/g, (m, i) => nums[+i] != null ? nums[+i] : m)}
  function look(s, L){
    const D = dict(L);
    if (D[s] != null) return D[s];
    const [k, nums] = tpl(s);
    if (D[k] != null) return fill(D[k], nums);
    if (s === s.toUpperCase()) {
      const lo = LOW[L], a = lo[s.toLowerCase()] != null ? lo[s.toLowerCase()] : lo[k.toLowerCase()] != null ? fill(lo[k.toLowerCase()], nums) : null;
      if (a != null) return a.toLocaleUpperCase(LOC[L]);
    }
    return null;
  }
  const SEPS = ['. ', ' · ', ' — ', ': ', ', ', '; ', ' / '];
  function find(core, L, depth){
    let r = look(core, L);
    if (r != null) return r;
    // a known piece followed by ':' or a sentence end
    const p = core.match(/^([\s\S]*?)([:.…!?]+)$/);
    if (p && p[1]) {const q = find(p[1], L, depth); if (q != null) return q + p[2]}
    if (depth > 5) return null;
    // "… (продолжение)", "Апартаменты 1+1 A1-6": a translatable head with a bracket or a code after it
    let q = core.match(/^([\s\S]*?[А-Яа-яЁё][\s\S]*?) (\([^()]+\))$/);
    if (q) {const h = find(q[1], L, depth + 1), t = CYR.test(q[2]) ? find(q[2], L, depth + 1) : q[2]; if (h != null && t != null) return h + ' ' + t}
    q = core.match(/^([\s\S]*?[А-Яа-яЁё][\s\S]*?) ([^\sА-Яа-яЁё]+)$/);
    if (q) {const h = find(q[1], L, depth + 1); if (h != null) return h + ' ' + q[2]}
    // "Студия Фаза 2 · B15-5": a unit type followed by its phase and number
    q = core.match(/^([\s\S]*?\S) (Фаза \d[\s\S]*)$/);
    if (q) {const h = CYR.test(q[1]) ? find(q[1], L, depth + 1) : q[1], t = find(q[2], L, depth + 1); if (h != null && t != null) return h + ' ' + t}
    for (const sep of SEPS) {
      if (!core.includes(sep)) continue;
      const out = core.split(sep).map(x => CYR.test(x) ? find(x.trim(), L, depth + 1) : x);
      if (out.every(x => x != null)) return out.join(sep);
      // "Label: user's own text" (a name, a note) — translate the label, keep the rest
      if ((sep === ': ' || sep === ', ') && depth === 0 && out[0] != null && CYR.test(core.split(sep)[0])) return [out[0], ...core.split(sep).slice(1)].join(sep);
    }
    return null;
  }
  function tr(s, L){
    L = L || lang;
    if (L === 'ru' || s == null) return s;
    s = String(s).replace(/№\s*/g, NO[L] || 'No. ');
    if (!CYR.test(s)) return s;
    s = s.replace(/м²/g, 'm²');
    if (!CYR.test(s)) return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = norm(m[2]);
    const r = find(core, L, 0);
    if (r == null) {MISS.add(tpl(core)[0]); return s}
    return m[1] + r + m[3];
  }

  /* DOM: translate text nodes and a few attributes as they appear */
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'data-tip'];
  const SKIP = {SCRIPT:1, STYLE:1, TEXTAREA:1, CODE:1};
  function dom(root){
    if (lang === 'ru' || !root) return;
    if (root.nodeType === 3) {if (CYRN.test(root.nodeValue) && !(root.parentNode && (SKIP[root.parentNode.nodeName] || root.parentNode.closest && root.parentNode.closest('[data-notr]')))) root.nodeValue = tr(root.nodeValue); return}
    if (root.nodeType !== 1 || SKIP[root.nodeName] || (root.closest && root.closest('[data-notr]'))) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n => SKIP[n.parentNode.nodeName] || !CYRN.test(n.nodeValue) || n.parentNode.closest('[data-notr]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(n => {n.nodeValue = tr(n.nodeValue)});
    [root, ...root.querySelectorAll('[placeholder],[title],[aria-label],[alt],[data-tip]')].forEach(el => {
      if (el.closest && el.closest('[data-notr]')) return;
      ATTRS.forEach(a => {const v = el.getAttribute && el.getAttribute(a); if (v && CYR.test(v)) el.setAttribute(a, tr(v))});
    });
  }
  let obs = null;
  function watch(){
    if (obs) obs.disconnect();
    if (lang === 'ru') return;
    dom(document.body); if (CYR.test(document.title)) document.title = tr(document.title);
    obs = new MutationObserver(ms => {obs.disconnect(); ms.forEach(m => {if (m.type === 'characterData') dom(m.target); else m.addedNodes.forEach(dom)}); if (CYR.test(document.title)) document.title = tr(document.title); obs.observe(document.body, {childList:true, subtree:true, characterData:true})});
    obs.observe(document.body, {childList:true, subtree:true, characterData:true});
  }
  function set(L){lang = L; try {localStorage.setItem('dt-lang', L)} catch (e) {} document.documentElement.lang = L}
  const pct = (v, L) => {L = L || lang; v = String(v).replace('.', L === 'en' ? '.' : ','); return L === 'tr' ? '%' + v : L === 'de' ? v + '\u202f%' : v + '%'};
  window.CCI18N = {LANGS, LOC, pct, tr, dom, watch, set, get lang(){return lang}, missing:() => [...MISS], tpl};
  document.documentElement.lang = lang;
})();
