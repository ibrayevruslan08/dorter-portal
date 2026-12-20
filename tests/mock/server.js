// Runs backend/Code.gs in Node with in-memory stand-ins for the Google services.
const fs = require('fs'), http = require('http'), crypto = require('crypto');
const sheets = {};
class Range {constructor(sh, r, c, h, w){Object.assign(this, {sh, r, c, h, w})} setValues(v){v.forEach((row, i) => {this.sh.rows[this.r - 1 + i] = this.sh.rows[this.r - 1 + i] || []; row.forEach((x, j) => this.sh.rows[this.r - 1 + i][this.c - 1 + j] = x)}); return this} setFontWeight(){return this} setBackground(){return this} setFontColor(){return this}}
class Sheet {constructor(){this.rows = []} appendRow(r){this.rows.push([...r])} setFrozenRows(){} getRange(r, c, h, w){return new Range(this, r, c, h, w)} getDataRange(){return {getValues: () => this.rows.map(r => [...r])}} deleteRow(n){this.rows.splice(n - 1, 1)}}
const ctx = {
  SpreadsheetApp:{getActiveSpreadsheet:() => ({getSheetByName:n => sheets[n] || null, insertSheet:n => (sheets[n] = new Sheet())})},
  ContentService:{createTextOutput:t => ({t, setMimeType(){return this}}), MimeType:{JSON:'json'}},
  LockService:{getScriptLock:() => ({waitLock(){}, releaseLock(){}})},
  Utilities:{getUuid:() => crypto.randomUUID()}, PropertiesService:{getScriptProperties:() => ({getProperty:() => null})}
};
const src = fs.readFileSync(process.argv[2], 'utf8');
const fn = new Function(...Object.keys(ctx), src + '\nreturn {doPost, doGet};');
const {doPost, doGet} = fn(...Object.values(ctx));
http.createServer((req, res) => {
  const h = {'Access-Control-Allow-Origin':'*', 'Content-Type':'application/json'};
  if (req.method === 'OPTIONS') {res.writeHead(204, {...h, 'Access-Control-Allow-Headers':'*'}); return res.end()}
  if (req.url.startsWith('/dump')) {res.writeHead(200, h); return res.end(JSON.stringify(sheets))}
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    const out = req.method === 'POST' ? doPost({postData:{contents:b}}) : doGet({parameter:{}});
    res.writeHead(200, h); res.end(out.t);
  });
}).listen(+process.argv[3] || 8790, () => console.log('mock up'));
