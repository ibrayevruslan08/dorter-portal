// Sign in with Google on the server (Code.gs, actions google / googleRegister / googleLink). Run: node tests/google-server.test.js
const {spawn} = require('child_process'), path = require('path');
const PORT = process.env.PORT || 8798, URL = 'http://localhost:' + PORT, root = path.join(__dirname, '..'), ID = '123-abc.apps.googleusercontent.com';
const srv = spawn('node', [path.join(__dirname, 'mock/server.js'), path.join(root, 'backend/Code.gs'), PORT], {env:{...process.env, GOOGLE_CLIENT_ID:ID}});
srv.stderr.on('data', d => process.stderr.write(d));
const post = b => fetch(URL, {method:'POST', body:JSON.stringify(b)}).then(r => r.json());
const tok = q => fetch(URL + '/idtoken?' + new URLSearchParams(q)).then(r => r.text());
let bad = 0; const ok = (c, n) => {console.log((c ? 'OK   ' : 'FAIL ') + n); if (!c) bad++};
srv.stdout.once('data', async () => {
  try {
    const src = require('fs').readFileSync(path.join(root, 'backend/Code.gs'), 'utf8'), admin = /function adminPass_/.test(src) ? 'mock-admin-pass' : src.match(/ADMIN_PASSWORD = '([^']*)'/)[1], adminLogin = src.match(/ADMIN_LOGIN = '([^']*)'/)[1];
    const g = async (action, q, more) => post({action, credential:await tok(q), ...more});
    ok((await post({action:'status'})).google === ID, 'the site learns the client ID from the server');

    // tokens that must be refused
    for (const [n, q] of [['signed by somebody else', {bad:1}], ['issued for another site', {aud:'999-x.apps.googleusercontent.com'}], ['expired', {exp:-10}], ['other issuer', {iss:'https://evil.example'}], ['email not verified', {email_verified:'false'}], ['alg none', {alg:'none'}]])
      ok((await g('google', q)).error === 'google', 'refused: ' + n);
    const t = await tok({}), p = t.split('.'), forged = p[0] + '.' + Buffer.from(JSON.stringify({...JSON.parse(Buffer.from(p[1], 'base64url')), sub:'42'})).toString('base64url') + '.' + p[2];
    ok((await post({action:'google', credential:forged})).error === 'google', 'refused: changed after signing');
    for (const c of ['', 'abc', 'a.b.c', p[0] + '.' + p[1] + '.', null, {}]) ok((await post({action:'google', credential:c})).error === 'google', 'refused: ' + JSON.stringify(c && c.length > 20 ? 'no signature' : c));
    ok((await post({action:'google', g:{id:'g1', email:'x@gmail.com'}})).error === 'google', 'refused: the browser cannot name the account itself');

    // new agent
    let r = await g('google', {sub:'100000000000000000001'});
    ok(r.error === 'google_new' && r.profile.fn === 'Алия' && r.profile.email === 'agent@gmail.com' && !r.known, 'a new Google account is asked for phone and agency');
    ok((await g('googleRegister', {}, {agent:{fn:'Алия', agency:'Hub', phone:'123'}})).error === 'phone', 'short phone refused');
    ok((await g('googleRegister', {}, {agent:{fn:'Алия', agency:'', phone:'+77001112233'}})).error === 'fields', 'agency required');
    r = await g('googleRegister', {}, {agent:{fn:'Алия', ln:'Г', agency:'Hub', phone:'+77001112233', email:'other@example.com'}});
    ok(r.ok && r.agent.token && r.agent.email === 'agent@gmail.com', 'account created, email taken from Google');
    ok(!('google' in r.agent) && !('hash' in r.agent), 'the Google id and hash stay on the server');
    const again = await g('googleRegister', {}, {agent:{fn:'Алия', agency:'Hub', phone:'+77001112233'}});
    ok(again.ok && again.agent.id === r.agent.id, 'a repeated request signs in, no second account');
    const back = await g('google', {email:'renamed@gmail.com'}); ok(back.ok && back.agent.id === r.agent.id, 'next time: straight in, even if the email changed');
    ok((await post({action:'me', phone:'+77001112233', token:back.agent.token})).ok, 'the session works like a usual one');
    const dump = await fetch(URL + '/dump').then(x => x.json()); ok(dump.Agents.rows[1].includes('g100000000000000000001'), 'the id is stored as text');

    // no password means no password login
    for (const h of ['', undefined, null, 'x']) ok((await post({action:'login', phone:'+77001112233', hash:h})).error === 'google_only', 'password login refused for a Google-only account, hash ' + JSON.stringify(h));

    // existing agent with a password
    await post({action:'register', hash:'H1', agent:{fn:'Пётр', agency:'P', phone:'+90 533 111 22 33', email:'Petr@Gmail.com'}});
    const petr = {sub:'2', email:'petr@gmail.com'};
    r = await g('google', petr); ok(r.error === 'google_new' && r.known, 'same email: asked to link, not let in');
    ok((await g('googleRegister', petr, {agent:{fn:'П', agency:'P', phone:'+905331112233'}})).error === 'exists', 'taken phone is not handed over');
    ok((await g('googleLink', petr, {phone:'+905331112233', hash:'nope'})).error === 'password', 'link needs the right password');
    ok((await g('googleLink', petr, {phone:'+77001112233', hash:''})).error === 'google_only', 'cannot take over a Google-only account with an empty password');
    ok((await g('googleLink', petr, {phone:'+905331112233', hash:'H1'})).ok, 'linked with phone and password');
    ok((await g('google', petr)).agent.fn === 'Пётр', 'then Google alone is enough');
    ok((await post({action:'login', phone:'+905331112233', hash:'H1'})).ok, 'the password still works');

    // admin
    let a = await post({action:'admin', admin, adminLogin}); const P = a.agents.find(x => x.fn === 'Пётр'), G = a.agents.find(x => x.fn === 'Алия');
    ok(P.google === 'да' && !JSON.stringify(a.agents).includes('g1000000'), 'admin sees who uses Google, not the id');
    await post({action:'block', admin, adminLogin, id:P.id, blocked:true});
    ok((await g('google', petr)).error === 'blocked' && (await post({action:'login', phone:'+905331112233', hash:'H1'})).error === 'blocked', 'blocked: neither Google nor password');
    await post({action:'block', admin, adminLogin, id:P.id, blocked:false}); ok((await g('google', petr)).ok, 'unblocked: Google works again');
    await post({action:'resetPassword', admin, adminLogin, id:G.id, hash:'NEW'}); ok((await post({action:'login', phone:'+77001112233', hash:'NEW'})).ok, 'the manager can give a Google agent a password');
    await post({action:'deleteAgent', admin, adminLogin, id:P.id}); ok((await g('google', petr)).error === 'google_new', 'deleted agent is unknown again');
    ok((await fetch(URL + '/setup').then(x => x.json())).certsAsked === 1, "Google's keys are asked for once an hour, not at every sign-in");
  } catch (e) {ok(false, e.stack)} finally {srv.kill(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0)}
});
