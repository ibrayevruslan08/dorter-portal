// Runs backend/Code.gs in Node with in-memory stand-ins for the Google services.
const fs = require('fs'), http = require('http'), crypto = require('crypto');
const sheets = {};
/* Google's side of the sign-in: a key pair stands in for Google's keys, GET /idtoken?sub=…&email=… returns a signed token (bad=1: signed by somebody else). */
const pair = () => crypto.generateKeyPairSync('rsa', {modulusLength:2048}), KEY = pair(), WRONG = pair(), b64u = x => Buffer.from(x).toString('base64url'), signed = b => [...b].map(x => x > 127 ? x - 256 : x);
let certsAsked = 0;
function idToken(q){
  const now = Math.floor(Date.now() / 1000), c = {iss:'https://accounts.google.com', aud:process.env.GOOGLE_CLIENT_ID, sub:'100000000000000000001', email:'agent@gmail.com', email_verified:true, given_name:'Алия', family_name:'Google', iat:now, exp:now + 3600};
  for (const [k, v] of q) if (k !== 'bad' && k !== 'alg') c[k] = k === 'exp' ? now + +v : k === 'email_verified' ? v === 'true' : v;
  const t = b64u(JSON.stringify({alg:q.get('alg') || 'RS256', kid:'k1', typ:'JWT'})) + '.' + b64u(JSON.stringify(c));
  return t + '.' + crypto.sign('RSA-SHA256', Buffer.from(t), (q.get('bad') ? WRONG : KEY).privateKey).toString('base64url');
}
const cache = {}, PROPS = {ADMIN_PASSWORD:process.env.MOCK_ADMIN || 'mock-admin-pass'};
class Range {constructor(sh, r, c, h, w){Object.assign(this, {sh, r, c, h, w})} setValues(v){v.forEach((row, i) => {this.sh.rows[this.r - 1 + i] = this.sh.rows[this.r - 1 + i] || []; row.forEach((x, j) => this.sh.rows[this.r - 1 + i][this.c - 1 + j] = x)}); return this} getValues(){return Array.from({length:this.h}, (_, i) => Array.from({length:this.w}, (_, j) => (this.sh.rows[this.r - 1 + i] || [])[this.c - 1 + j] ?? ''))} setFontWeight(){return this} setBackground(){return this} setFontColor(){return this}}
class Sheet {constructor(){this.rows = []} appendRow(r){this.rows.push([...r])} setFrozenRows(){} getLastRow(){return this.rows.length} getRange(r, c, h, w){return new Range(this, r, c, h, w)} getDataRange(){return {getValues: () => this.rows.map(r => [...r])}} deleteRow(n){this.rows.splice(n - 1, 1)}}
const ctx = {
  SpreadsheetApp:{getActiveSpreadsheet:() => ({getSheetByName:n => sheets[n] || null, insertSheet:n => (sheets[n] = new Sheet()), getUrl:() => 'sheet'})},
  ContentService:{createTextOutput:t => ({t, setMimeType(){return this}}), MimeType:{JSON:'json'}},
  LockService:{getScriptLock:() => ({waitLock(){}, releaseLock(){}})},
  Utilities:{getUuid:() => crypto.randomUUID(), base64DecodeWebSafe:s => {if (s.length % 4) throw new Error('Could not decode string.'); return signed(Buffer.from(s, 'base64url'))}, DigestAlgorithm:{SHA_256:'sha256'},
    computeDigest:(a, t) => signed(crypto.createHash(a).update(t).digest()), newBlob:b => ({getDataAsString:() => Buffer.from(b).toString('utf8')})},
  CacheService:{getScriptCache:() => ({get:k => cache[k] || null, put:(k, v) => {cache[k] = v}})},
  UrlFetchApp:{fetch:u => {if (u !== 'https://www.googleapis.com/oauth2/v3/certs') throw new Error('unexpected ' + u); certsAsked++; return {getContentText:() => JSON.stringify({keys:[{...WRONG.publicKey.export({format:'jwk'}), kid:'k0', alg:'RS256', use:'sig'}, {...KEY.publicKey.export({format:'jwk'}), kid:'k1', alg:'RS256', use:'sig'}]})}}},
  Logger:{log:t => console.log(t)}, PropertiesService:{getScriptProperties:() => ({getProperty:k => PROPS[k] || null, setProperty:(k, v) => {PROPS[k] = v}})}
};
const src = fs.readFileSync(process.argv[2], 'utf8').replace(/GOOGLE_CLIENT_ID = '[^']*'/, "GOOGLE_CLIENT_ID = '" + (process.env.GOOGLE_CLIENT_ID || '') + "'");
const fn = new Function(...Object.keys(ctx), src + '\nreturn {doPost, doGet, setup};');
const {doPost, doGet, setup} = fn(...Object.values(ctx));
http.createServer((req, res) => {
  const h = {'Access-Control-Allow-Origin':'*', 'Content-Type':'application/json'};
  if (req.method === 'OPTIONS') {res.writeHead(204, {...h, 'Access-Control-Allow-Headers':'*'}); return res.end()}
  if (req.url.startsWith('/dump')) {res.writeHead(200, h); return res.end(JSON.stringify(sheets))}
  if (req.url.startsWith('/idtoken')) {res.writeHead(200, h); return res.end(idToken(new URL(req.url, 'http://x').searchParams))}
  if (req.url.startsWith('/setup')) {setup(); res.writeHead(200, h); return res.end(JSON.stringify({certsAsked}))}
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    const out = req.method === 'POST' ? doPost({postData:{contents:b}}) : doGet({parameter:Object.fromEntries(new URL(req.url, 'http://x').searchParams)});
    res.writeHead(200, h); res.end(out.t);
  });
}).listen(+process.argv[3] || 8790, () => console.log('mock up'));
