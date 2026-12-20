# Builds ../data.js from data.tpl.js and units.json (made by make_units.py from the Dörter price lists).
import json,sys,os,re
here=os.path.dirname(os.path.abspath(__file__))
U=json.load(open(sys.argv[1] if len(sys.argv)>1 else os.path.join(here,'units.json')))
t=open(os.path.join(here,'data.tpl.js')).read()
api=os.environ.get('CC_API')
for k,v in U.items():
    t=t.replace('__'+k.upper()+'__','['+',\n    '.join(json.dumps(u,ensure_ascii=False,separators=(',',':')) for u in v)+']')
t=t.replace('__UPDATED__',max(u['upd'] for v in U.values() for u in v))
left=re.findall(r'__[A-Z]+__',t)
assert not left,left
out=os.path.join(here,'..','data.js')
if api is None and os.path.exists(out):  # keep the server URL already in data.js
    m=re.search(r"api: '([^']*)'",open(out).read()); api=m.group(1) if m else ''
t=t.replace("api: ''","api: '"+(api or '')+"'",1)
open(out,'w').write(t)
print('ok',sum(len(v) for v in U.values()),'units')
