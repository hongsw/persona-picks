# 쿠팡 파트너스 API(검색+링크)로 mbti.json 신규 검색어를 조사한다. webclaw@chrome-k70n 필요.
import json,subprocess,os,sys,time,atexit
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M=json.load(open(os.path.join(ROOT,'mbti.json')));D=json.load(open(os.path.join(ROOT,'data.json')))
CACHE=os.path.join(ROOT,'tools','research.json')
res=json.load(open(CACHE)) if os.path.exists(CACHE) else {}
dq={i['q'] for a in D.values() for p in a for i in p['items'] if i.get('src')!='11번가'}
import re,shutil
def diskok(): return shutil.disk_usage('/System/Volumes/Data').free>3*2**30
if os.environ.get('SRC')=='expand':  # tools/expand.txt 확장 키워드
  M['tier']={}
  for line in open(os.path.join(ROOT,'tools','expand.txt')):
    m=re.match(r'([UE][HO][VP][BM]) (.+)',line.strip())
    if m:
      for part in m.group(2).split(';'): M['tier'].setdefault(part.split('/')[0].strip(),m.group(1)[2])
  src=list(M['tier'])
else: src=list(M['need'])
want=[q for q in src if q not in dq and (q not in res or (res[q].get('status')=='err' and os.environ.get('RETRY')))]
LIMIT=int(os.environ.get('LIMIT','9999'));want=want[:LIMIT]
print(len(want),'todo',flush=True)
W=os.path.expanduser('~/dev/webclaw/bin/webclaw.cjs');N='webclaw@chrome-k70n';SP='mbtiq'
def close(): subprocess.run(['node',W,'do',f'[SPACE] close {SP}','--node',N],capture_output=True)
atexit.register(close)
JS=r"""
await space('%(sp)s');await open('https://partners.coupang.com/#affiliate/ws/link-to-any-page');await sleep(5000);
const QS=%(qs)s;const out={};let calls=0;
async function call(expr){await js(`window.__r=null;(${expr}).then(d=>{window.__r=JSON.stringify(d)}).catch(e=>{window.__r=JSON.stringify({rCode:'JSERR',rMessage:String(e)})});'ok'`);calls++;
  let v='';for(let t=0;t<20;t++){await sleep(2000);v=await js(`window.__r||''`);if(v&&v!=='(no result)')break;v='';}await sleep(4000);if(v&&typeof v==='object')return v;try{return JSON.parse(v)}catch(e){return {rCode:'NORESP',rMessage:String(v).slice(0,100)}}}
for(const [q,tier] of QS){
  if(calls>=13){out[q]={status:'skip'};continue}
  const body=JSON.stringify({page:{pageNumber:0,size:10},filter:q,deliveryTypes:[]});
  const s=await call(`fetch('/api/v1/search',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:${JSON.stringify(body)}}).then(r=>r.json())`);
  if(s.rCode!=='0'||!s.data){out[q]={status:'err',why:'search '+s.rCode+' '+(s.rMessage||'')};continue}
  let c=(s.data.products||[]).slice(0,8).filter(p=>!p.isAdult&&!p.isSoldOut&&p.valid!==false&&p.productId&&p.itemId);
  const band=c.filter(p=>tier==='P'?p.salesPrice>=30000:p.salesPrice<=60000);if(band.length)c=band;
  c.sort((a,b)=>(b.ratingCount||0)-(a.ratingCount||0));
  if(!c.length){out[q]={status:'err',why:'no candidates'};continue}
  let done=false;
  for(const p of c.slice(0,3)){
    if(calls>=15)break;
    const u=`https://www.coupang.com/vp/products/${p.productId}?itemId=${p.itemId}`;
    const l=await call(`fetch('/api/v1/url/any?coupangUrl='+encodeURIComponent(${JSON.stringify(u)}),{credentials:'include'}).then(r=>r.json())`);
    if(l.data&&l.data.shortUrl){out[q]={status:'ok',title:p.title,price:p.salesPrice,rating:p.ratingAverage,rev:p.ratingCount,productId:p.productId,itemId:p.itemId,image:p.image,rocket:(p.badges||[]).includes('ROCKET'),url:u,go:l.data.shortUrl};done=true;break}
    if(String(l.rCode)!=='703'){out[q]={status:'err',why:'link '+l.rCode+' '+(l.rMessage||'')};done=true;break}
  }
  if(!done&&!out[q])out[q]={status:'err',why:'all 703 or call cap'};
}
return out;"""
k=0;errs=0;B=int(os.environ.get('BATCH','6'))
while k<len(want):
  if not diskok(): print('STOP disk<3GB',flush=True); break
  b=want[k:k+B]
  js=JS%{'sp':SP,'qs':json.dumps([[q,M['tier'].get(q,'V')] for q in b],ensure_ascii=False)}
  fn=os.path.join(os.environ.get('TMPDIR','/tmp'),'mbtiq.js');open(fn,'w').write(js)
  o=subprocess.run(['node',W,'run',fn,'--node',N,'--timeout','320'],capture_output=True,text=True);o=o.stdout or ('STDERR '+o.stderr[:300])
  close()
  try: d=json.loads(o,strict=False)['result']
  except Exception: print('RUN ERR',o[:300],flush=True); errs+=1; d={}
  for q,v in d.items():
    if v.get('status')=='skip': continue
    res[q]=v
    if v['status']!='ok':
      if v.get('why')!='no candidates': errs+=1
      print('fail',q,v.get('why'),flush=True)
    else: print('ok',q,'|',v['title'][:40],v['price'],v['rev'],flush=True)
  json.dump(res,open(CACHE,'w'),ensure_ascii=False,indent=0)
  done=[q for q in b if q in d and d[q].get('status')!='skip']
  k+=len(done) if done else len(b)
  if not done: want.extend([])  # 진행 없음
  print(f'{k}/{len(want)} errs {errs}',flush=True)
  if errs>5: print('STOP too many errors',flush=True); break
  time.sleep(20)
print('DONE',flush=True)
