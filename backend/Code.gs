/**
 * Dörter Construction agent portal · server (Google Apps Script bound to a Google Sheet).
 * Setup: backend/SETUP.md. Sheets "Agents", "Offers", "Units" are created automatically.
 *
 * 1) Change ADMIN_PASSWORD below before deploying.
 * 2) Passwords of agents never reach the server in plain text: the browser sends a SHA-256 hash.
 * 3) Offers contain no client personal data — only units, prices and the payment plan.
 */
const ADMIN_PASSWORD = 'СМЕНИТЕ-ПАРОЛЬ';

const AGENT_COLS = ['id', 'created', 'fn', 'ln', 'agency', 'role', 'city', 'email', 'phone', 'web', 'hash', 'token', 'lastLogin', 'logins', 'offers', 'blocked', 'logo'];
const OFFER_COLS = ['id', 'agentId', 'agent', 'phone', 'name', 'units', 'total', 'brand', 'status', 'created', 'updated', 'json'];
const UNIT_COLS = ['key', 'status', 'note', 'by', 'updated'];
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
const isAdmin_ = b => String(b.admin || '') === ADMIN_PASSWORD;

function handle_(b) {
  const now = new Date().toISOString();
  if (b.action === 'ping') return { ok: true };
  if (b.action === 'status') return { ok: true, units: statuses_() };

  const ag = sheet_('Agents', AGENT_COLS), list = rows_(ag, AGENT_COLS);
  const byPhone = p => list.find(x => norm_(x.phone) === norm_(p));

  if (b.action === 'register') {
    const a = b.agent || {};
    if (norm_(a.phone).length < 8 || !b.hash) return { ok: false, error: 'phone' };
    if (!clean_(a.fn) || !clean_(a.agency)) return { ok: false, error: 'fields' };
    if (byPhone(a.phone)) return { ok: false, error: 'exists' };
    const rec = { id: 'AG' + Date.now().toString(36).toUpperCase(), created: now, fn: clean_(a.fn, 60), ln: clean_(a.ln, 60), agency: clean_(a.agency), role: clean_(a.role), city: clean_(a.city),
      email: clean_(a.email), phone: "'+" + norm_(a.phone), web: clean_(a.web), hash: b.hash, token: Utilities.getUuid(), lastLogin: now, logins: 1, offers: 0, blocked: '' };
    write_(ag, AGENT_COLS, rec);
    return { ok: true, agent: pub_(rec), id: rec.id, token: rec.token, units: statuses_() };
  }
  if (b.action === 'login') {
    const a = byPhone(b.phone);
    if (!a) return { ok: false, error: 'not_found' };
    if (a.blocked) return { ok: false, error: 'blocked' };
    if (a.hash !== b.hash) return { ok: false, error: 'password' };
    if (!a.token) a.token = Utilities.getUuid(); a.lastLogin = now; a.logins = (Number(a.logins) || 0) + 1; write_(ag, AGENT_COLS, a, a._row);
    return { ok: true, agent: pub_(a), offers: offersOf_(a.id), units: statuses_() };
  }

  /* ---------- admin ---------- */
  if (b.action === 'admin') {
    if (!isAdmin_(b)) return { ok: false, error: 'admin' };
    const offers = rows_(sheet_('Offers', OFFER_COLS), OFFER_COLS).map(o => ({ id: str_(o.id), agentId: str_(o.agentId), agent: str_(o.agent), phone: str_(o.phone), name: str_(o.name), units: str_(o.units), total: Number(o.total) || 0, brand: str_(o.brand), status: str_(o.status), created: str_(o.created), updated: str_(o.updated) }));
    const agents = list.map(a => { const o = {}; AGENT_COLS.filter(c => c !== 'hash' && c !== 'token' && c !== 'logo').forEach(c => o[c] = str_(a[c])); return o; });
    return { ok: true, agents: agents, offers: offers, units: statuses_() };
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

  if (b.action === 'me') return { ok: true, agent: pub_(me), offers: offersOf_(me.id), units: statuses_() };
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
    lock.waitLock(20000);
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    return out_(handle_(b));
  } catch (err) {
    return out_({ ok: false, error: 'server', detail: String(err) });
  } finally { try { lock.releaseLock(); } catch (x) {} }
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'status') return out_(handle_({ action: 'status' }));
  return out_({ ok: true, service: 'Dörter Construction agent portal' });
}
function setup() { sheet_('Agents', AGENT_COLS); sheet_('Offers', OFFER_COLS); sheet_('Units', UNIT_COLS); Logger.log('Таблица: ' + ss_().getUrl()); }
