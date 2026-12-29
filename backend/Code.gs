/**
 * Dörter Construction agent portal · server (Google Apps Script bound to a Google Sheet).
 * Setup: backend/SETUP.md. Sheets "Agents", "Offers", "Units", "Sends" are created automatically.
 *
 * 1) Change ADMIN_PASSWORD and ADMIN_LOGIN below before deploying.
 * 2) Passwords of agents never reach the server in plain text: the browser sends a SHA-256 hash.
 * 3) Offers contain no client personal data — only units, prices and the payment plan.
 */
const ADMIN_PASSWORD = 'СМЕНИТЕ-ПАРОЛЬ';
const ADMIN_LOGIN = 'СМЕНИТЕ-ЛОГИН'; // asked together with the password; the real one, like the password, lives only in the deployed script
/* Sign in with Google: paste the OAuth Client ID (ends with .apps.googleusercontent.com) between the quotes, see backend/SETUP.md. Empty = no Google button on the site. The ID is public, not a password. */
const GOOGLE_CLIENT_ID = '136690146411-sc5kgpopglsppo8rm7trc8lrqbmbnsv7.apps.googleusercontent.com';

const AGENT_COLS = ['id', 'created', 'fn', 'ln', 'agency', 'role', 'city', 'email', 'phone', 'web', 'hash', 'token', 'lastLogin', 'logins', 'offers', 'blocked', 'logo', 'google'];
const OFFER_COLS = ['id', 'agentId', 'agent', 'phone', 'name', 'units', 'total', 'brand', 'status', 'created', 'updated', 'json'];
const UNIT_COLS = ['key', 'status', 'note', 'by', 'updated'];
/* Register of sent offers: one row per press of "send". Written only by the server, never edited, kept when an agent deletes the offer. */
const SEND_COLS = ['id', 'at', 'agentId', 'agent', 'agency', 'phone', 'offerId', 'name', 'units', 'total', 'currency', 'channel', 'lang', 'brand', 'device'];
const CHANNELS = ['whatsapp', 'telegram', 'viber', 'email', 'other', 'pdf', 'copy'];
const PUBLIC = ['id', 'created', 'fn', 'ln', 'agency', 'role', 'city', 'email', 'phone', 'web', 'token', 'logo'];

/* Works both inside a Google Sheet (Extensions → Apps Script) and as a standalone script: then it creates the sheet "Dörter · агенты" itself. */
function ss_() {
  const act = SpreadsheetApp.getActiveSpreadsheet(); if (act) return act;
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create('Dörter · агенты'); pr.setProperty('SHEET_ID', ss.getId()); return ss;
}
function sheet_(name, cols) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name); sh.appendRow(cols); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, cols.length).setFontWeight('bold').setBackground('#2A2C2E').setFontColor('#A8D66A');
  }
  return sh;
}
function rows_(sh, cols) {
  const v = sh.getDataRange().getValues(); v.shift();
  return v.map((r, i) => { const o = { _row: i + 2 }; cols.forEach((c, j) => o[c] = r[j]); return o; });
}
const norm_ = p => String(p || '').replace(/\D/g, '');
const str_ = v => v instanceof Date ? v.toISOString() : String(v == null ? '' : v).replace(/^'/, '');
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const pub_ = a => { const o = {}; PUBLIC.forEach(c => o[c] = str_(a[c])); return o; };
const clean_ = (s, n) => String(s == null ? '' : s).replace(/^[=+\-@]+/, '').trim().slice(0, n || 120);
function write_(sh, cols, rec, row) { const v = cols.map(c => rec[c] == null ? '' : rec[c]); if (row) sh.getRange(row, 1, 1, v.length).setValues([v]); else sh.appendRow(v); }
function offersOf_(agentId) {
  return rows_(sheet_('Offers', OFFER_COLS), OFFER_COLS).filter(o => o.agentId === agentId)
    .map(o => { try { return JSON.parse(o.json); } catch (e) { return null; } }).filter(Boolean);
}
function statuses_() {
  const m = {}; rows_(sheet_('Units', UNIT_COLS), UNIT_COLS).forEach(u => { if (u.key && u.status) m[String(u.key)] = String(u.status); }); return m;
}
const isAdmin_ = b => String(b.admin || '') === ADMIN_PASSWORD && String(b.adminLogin || '').trim().toLowerCase() === ADMIN_LOGIN.toLowerCase();

/* ---------- Sign in with Google ----------
   The browser sends the ID token it got from Google. google_ checks it the way Google asks: RS256 signature against Google's public keys, then aud, iss and exp.
   Returns the Google account, or null when the token is not valid. */
const gid_ = () => { const s = String(GOOGLE_CLIENT_ID).trim(); return /^[\w\-]+\.apps\.googleusercontent\.com$/.test(s) ? s : ''; };
const b64_ = s => Utilities.base64DecodeWebSafe(s + '='.repeat((4 - s.length % 4) % 4));
const hex_ = bytes => Array.from(bytes).map(x => ('0' + (x & 255).toString(16)).slice(-2)).join('');
const big_ = hex => BigInt('0x' + hex);
function googleKeys_() {
  const c = CacheService.getScriptCache(); let j = c.get('google-keys');
  if (!j) { j = UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v3/certs').getContentText(); c.put('google-keys', j, 3600); }
  return JSON.parse(j).keys;
}
/* RSASSA-PKCS1-v1_5 with SHA-256: signature ^ e mod n must be exactly the padded digest of the text. */
function rsaOk_(text, sig, key) {
  const nHex = hex_(b64_(key.n)), n = big_(nHex); let base = big_(hex_(sig)), e = parseInt(hex_(b64_(key.e)), 16), r = BigInt(1);
  if (base >= n) return false;
  for (; e > 0; e = Math.floor(e / 2)) { if (e % 2) r = r * base % n; base = base * base % n; }
  const tail = '003031300d060960864801650304020105000420' + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
  return r === big_('0001' + 'f'.repeat(nHex.length - 4 - tail.length) + tail);
}
function google_(token) {
  const p = String(token || '').split('.'); if (!gid_() || p.length !== 3) return null;
  let h, c, sig;
  try { const js = x => JSON.parse(Utilities.newBlob(b64_(x)).getDataAsString('UTF-8')); h = js(p[0]); c = js(p[1]); sig = b64_(p[2]); } catch (e) { return null; }
  if (!h || !c || h.alg !== 'RS256' || !sig.length) return null;
  const key = googleKeys_().find(k => k.kid === h.kid);
  if (!key || !rsaOk_(p[0] + '.' + p[1], sig, key)) return null;
  if (c.aud !== gid_() || ['accounts.google.com', 'https://accounts.google.com'].indexOf(c.iss) < 0 || !(c.exp * 1000 > Date.now()) || !c.sub || !c.email || c.email_verified !== true) return null;
  /* 'g' keeps the 21-digit id a text in the sheet: as a number it would lose its last digits */
  return { id: 'g' + c.sub, email: String(c.email).toLowerCase(), fn: c.given_name || c.name || '', ln: c.family_name || '' };
}

function handle_(b, g) {
  const now = new Date().toISOString();
  if (b.action === 'ping') return { ok: true };
  if (b.action === 'status') return { ok: true, units: statuses_(), google: gid_() };

  const ag = sheet_('Agents', AGENT_COLS), list = rows_(ag, AGENT_COLS);
  const byPhone = p => list.find(x => norm_(x.phone) === norm_(p));

  /* new agent: g is set when the agent came through Google, then there is no password */
  const create = (a, hash) => {
    if (norm_(a.phone).length < 8 || (!hash && !g)) return { ok: false, error: 'phone' };
    if (!clean_(a.fn) || !clean_(a.agency)) return { ok: false, error: 'fields' };
    if (byPhone(a.phone)) return { ok: false, error: 'exists' };
    const rec = { id: 'AG' + Date.now().toString(36).toUpperCase(), created: now, fn: clean_(a.fn, 60), ln: clean_(a.ln, 60), agency: clean_(a.agency), role: clean_(a.role), city: clean_(a.city),
      email: clean_(g ? g.email : a.email), phone: "'+" + norm_(a.phone), web: clean_(a.web), hash: hash, token: Utilities.getUuid(), lastLogin: now, logins: 1, offers: 0, blocked: '', google: g ? g.id : '' };
    write_(ag, AGENT_COLS, rec);
    return { ok: true, agent: pub_(rec), id: rec.id, token: rec.token, units: statuses_() };
  };
  const enter = a => {
    if (!a.token) a.token = Utilities.getUuid(); a.lastLogin = now; a.logins = (Number(a.logins) || 0) + 1; write_(ag, AGENT_COLS, a, a._row);
    return { ok: true, agent: pub_(a), offers: offersOf_(a.id), units: statuses_() };
  };
  /* an account made through Google has no password: an empty hash must never match */
  const passErr = a => !a ? 'not_found' : a.blocked ? 'blocked' : !a.hash ? 'google_only' : a.hash !== b.hash ? 'password' : '';

  if (b.action === 'register') { g = null; return create(b.agent || {}, b.hash); }
  if (b.action === 'login') {
    const a = byPhone(b.phone), e = passErr(a);
    return e ? { ok: false, error: e } : enter(a);
  }
  /* google: sign in, or tell the site this Google account is new. googleRegister: create the agent. googleLink: attach Google to an existing agent, once, with phone and password.
     The email alone never opens an existing account: agents typed it themselves and nobody checked it. */
  if (b.action === 'google' || b.action === 'googleRegister' || b.action === 'googleLink') {
    if (!gid_()) return { ok: false, error: 'google_off' };
    if (!g) return { ok: false, error: 'google' };
    const mine = list.find(x => str_(x.google) === g.id);
    if (mine) return mine.blocked ? { ok: false, error: 'blocked' } : enter(mine);
    if (b.action === 'googleRegister') return create(b.agent || {}, '');
    if (b.action === 'googleLink') {
      const a = byPhone(b.phone), e = passErr(a);
      if (e) return { ok: false, error: e };
      a.google = g.id; return enter(a);
    }
    return { ok: false, error: 'google_new', profile: { fn: g.fn, ln: g.ln, email: g.email }, known: list.some(x => !x.google && str_(x.email).toLowerCase() === g.email) };
  }

  /* ---------- admin ---------- */
  if (b.action === 'admin') {
    if (!isAdmin_(b)) return { ok: false, error: 'admin' };
    const offers = rows_(sheet_('Offers', OFFER_COLS), OFFER_COLS).map(o => ({ id: str_(o.id), agentId: str_(o.agentId), agent: str_(o.agent), phone: str_(o.phone), name: str_(o.name), units: str_(o.units), total: Number(o.total) || 0, brand: str_(o.brand), status: str_(o.status), created: str_(o.created), updated: str_(o.updated) }));
    const agents = list.map(a => { const o = {}; AGENT_COLS.filter(c => c !== 'hash' && c !== 'token' && c !== 'logo' && c !== 'google').forEach(c => o[c] = str_(a[c])); o.google = a.google ? 'да' : ''; return o; });
    const sends = rows_(sheet_('Sends', SEND_COLS), SEND_COLS).slice(-3000).map(x => { const o = {}; SEND_COLS.forEach(c => o[c] = c === 'total' ? Number(x[c]) || 0 : str_(x[c])); return o; });
    return { ok: true, agents: agents, offers: offers, sends: sends, units: statuses_() };
  }
  if (b.action === 'setStatus') {
    if (!isAdmin_(b)) return { ok: false, error: 'admin' };
    const sh = sheet_('Units', UNIT_COLS), ex = rows_(sh, UNIT_COLS).find(u => String(u.key) === String(b.key));
    if (!/^[a-z]{2}:[\w\- ]+$/i.test(String(b.key || '')) || !/^[arsn]$/.test(String(b.status || ''))) return { ok: false, error: 'bad' };
    write_(sh, UNIT_COLS, { key: b.key, status: b.status, note: clean_(b.note), by: 'admin', updated: now }, ex && ex._row);
    return { ok: true, units: statuses_() };
  }
  if (b.action === 'resetPassword' || b.action === 'block' || b.action === 'deleteAgent') {
    if (!isAdmin_(b)) return { ok: false, error: 'admin' };
    const a = list.find(x => x.id === b.id); if (!a) return { ok: false, error: 'not_found' };
    if (b.action === 'deleteAgent') { ag.deleteRow(a._row); return { ok: true }; }
    if (b.action === 'block') a.blocked = b.blocked ? 'да' : '';
    if (b.action === 'resetPassword') { if (!b.hash) return { ok: false, error: 'bad' }; a.hash = b.hash; a.token = ''; }
    write_(ag, AGENT_COLS, a, a._row); return { ok: true };
  }

  /* ---------- signed-in agent ---------- */
  const me = list.find(x => norm_(x.phone) === norm_(b.phone) && b.token && x.token === b.token);
  if (!me) return { ok: false, error: 'auth' };
  if (me.blocked) return { ok: false, error: 'blocked' };

  if (b.action === 'me') return { ok: true, agent: pub_(me), offers: offersOf_(me.id), units: statuses_(), google: gid_() };
  if (b.action === 'profile') {
    const p = b.agent || {};
    ['fn', 'ln', 'agency', 'role', 'city', 'email', 'web'].forEach(k => { if (p[k] != null) me[k] = clean_(p[k]); });
    if (p.logo != null) me.logo = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(p.logo) && p.logo.length < 48000 ? p.logo : '';
    write_(ag, AGENT_COLS, me, me._row);
    return { ok: true };
  }
  if (b.action === 'saveOffer') {
    const o = b.offer || {}, s = b.summary || {}, sh = sheet_('Offers', OFFER_COLS);
    const all = rows_(sh, OFFER_COLS), ex = all.find(x => x.id === o.id && x.agentId === me.id);
    write_(sh, OFFER_COLS, { id: o.id, agentId: me.id, agent: me.fn + ' ' + me.ln + ' (' + me.agency + ')', phone: "'" + str_(me.phone), name: clean_(s.name, 200), units: clean_(s.units, 300), total: Number(s.total) || 0,
      brand: o.brand === 'agent' ? 'без логотипа' : 'с логотипом', status: o.status === 'sent' ? 'отправлено' : 'черновик', created: o.created || now, updated: now, json: JSON.stringify(o).slice(0, 45000) }, ex && ex._row);
    me.offers = all.filter(x => x.agentId === me.id).length + (ex ? 0 : 1); write_(ag, AGENT_COLS, me, me._row);
    return { ok: true };
  }
  if (b.action === 'logSend') {
    const x = b.send || {}, sh = sheet_('Sends', SEND_COLS), id = clean_(x.id, 40);
    if (!id || CHANNELS.indexOf(x.channel) < 0) return { ok: false, error: 'bad' };
    /* the browser repeats a request after a lost connection: the same id is written once */
    const n = sh.getLastRow(), from = Math.max(2, n - 199);
    if (n > 1 && sh.getRange(from, 1, n - from + 1, 1).getValues().some(r => String(r[0]) === id)) return { ok: true };
    write_(sh, SEND_COLS, { id: id, at: now, agentId: me.id, agent: (me.fn + ' ' + me.ln).trim(), agency: me.agency, phone: "'" + str_(me.phone), offerId: clean_(x.offerId, 40), name: clean_(x.name, 200), units: clean_(x.units, 300),
      total: Number(x.total) || 0, currency: clean_(x.currency, 3), channel: x.channel, lang: clean_(x.lang, 2), brand: x.brand === 'agent' ? 'без логотипа' : 'с логотипом', device: x.device === 'phone' ? 'телефон' : 'компьютер' });
    return { ok: true };
  }
  if (b.action === 'deleteOffer') {
    const sh = sheet_('Offers', OFFER_COLS), ex = rows_(sh, OFFER_COLS).find(x => x.id === b.id && x.agentId === me.id);
    if (ex) sh.deleteRow(ex._row);
    return { ok: true };
  }
  return { ok: false, error: 'action' };
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const g = b.credential ? google_(b.credential) : null;
    lock.waitLock(20000);
    return out_(handle_(b, g));
  } catch (err) {
    return out_({ ok: false, error: 'server', detail: String(err) });
  } finally { try { lock.releaseLock(); } catch (x) {} }
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'status') return out_(handle_({ action: 'status' }));
  return out_({ ok: true, service: 'Dörter Construction agent portal' });
}
/* Run once after pasting the code: creates the sheets, asks for the permissions and writes the state of the Google sign-in to the log. */
function setup() {
  sheet_('Agents', AGENT_COLS).getRange(1, 1, 1, AGENT_COLS.length).setValues([AGENT_COLS]); sheet_('Offers', OFFER_COLS); sheet_('Units', UNIT_COLS); sheet_('Sends', SEND_COLS);
  Logger.log('Таблица: ' + ss_().getUrl());
  Logger.log(gid_() ? 'Вход через Google: ключ принят, ключей проверки Google получено: ' + googleKeys_().length : String(GOOGLE_CLIENT_ID).trim() ? 'Вход через Google: ОШИБКА, это не Client ID. Он заканчивается на .apps.googleusercontent.com' : 'Вход через Google: выключен, ключ не вписан.');
}
