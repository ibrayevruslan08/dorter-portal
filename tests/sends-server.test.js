// Register of sent offers (Code.gs action "logSend"). Run: node tests/sends-server.test.js
const {spawn} = require('child_process'), path = require('path');
const PORT = process.env.PORT || 8797, URL = 'http://localhost:' + PORT, root = path.join(__dirname, '..');
const srv = spawn('node', [path.join(__dirname, 'mock/server.js'), path.join(root, 'backend/Code.gs'), PORT]);
const post = b => fetch(URL, {method:'POST', body:JSON.stringify(b)}).then(r => r.json());
let bad = 0; const ok = (c, n) => {console.log((c ? 'OK   ' : 'FAIL ') + n); if (!c) bad++};
srv.stdout.once('data', async () => {
  try {
    const src = require('fs').readFileSync(path.join(root, 'backend/Code.gs'), 'utf8'), admin = /function adminPass_/.test(src) ? 'mock-admin-pass' : src.match(/ADMIN_PASSWORD = '([^']*)'/)[1], adminLogin = src.match(/ADMIN_LOGIN = '([^']*)'/)[1];
    const r = await post({action:'register', hash:'h', agent:{fn:'Тест', ln:'Агент', agency:'Тест', phone:'+77001112233'}}), me = {phone:'+77001112233', token:r.token};
    const send = {id:'S1', offerId:'KP1', name:'Студия', units:'ph:101', total:170000, currency:'KZT', channel:'telegram', lang:'ru', brand:'agent', device:'phone'};
    ok((await post({action:'logSend', ...me, send})).ok, 'a send is accepted');
    ok((await post({action:'logSend', ...me, send})).ok, 'a repeated request is accepted');
    ok((await post({action:'logSend', ...me, send:{...send, id:'S2', channel:'whatsapp', name:'=1+1'}})).ok, 'second send');
    ok(!(await post({action:'logSend', ...me, send:{...send, id:'S3', channel:'fax'}})).ok, 'unknown channel is refused');
    ok((await post({action:'logSend', phone:me.phone, token:'x', send})).error === 'auth', 'a stranger cannot write');
    await post({action:'deleteOffer', ...me, id:'KP1'});
    const a = await post({action:'admin', admin, adminLogin});
    ok(a.sends.length === 2, 'one row per send, no duplicates, kept after the offer is deleted: ' + a.sends.length);
    ok(a.sends[0].channel === 'telegram' && a.sends[0].total === 170000 && a.sends[0].currency === 'KZT' && a.sends[0].device === 'телефон' && a.sends[0].phone === '+77001112233', 'all fields are stored');
    ok(a.sends[1].name === '1+1', 'no formulas from the browser');
    ok((await post({action:'admin', admin:'wrong', adminLogin})).error === 'admin', 'the register is only for the admin');
    for (const [n, q] of [['no login', {}], ['empty login', {adminLogin:''}], ['another login', {adminLogin:'nobody'}], ['password in place of the login', {adminLogin:admin}]]) ok((await post({action:'admin', admin, ...q})).error === 'admin', 'the right password alone does not open the admin panel: ' + n);
    for (const act of ['setStatus', 'block', 'resetPassword', 'deleteAgent']) ok((await post({action:act, admin, id:'x', key:'x', status:'s', hash:'h'})).error === 'admin', act + ' without the login is refused');
    ok((await post({action:'admin', admin, adminLogin:'  ' + adminLogin.toUpperCase() + ' '})).ok, 'spaces and capital letters in the login do not matter');
  } catch (e) {ok(false, String(e))} finally {srv.kill(); process.exit(bad ? 1 : 0)}
});
