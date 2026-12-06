# 네이버 데이터랩 쇼핑인사이트: 분류×나이대×성별 인기 키워드(2026-11) 수집. webclaw@chrome-k70n 필요.
import json,subprocess,os,time,atexit,itertools,shutil
def diskok(): return shutil.disk_usage('/System/Volumes/Data').free>3*2**30
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'tools','datalab.json')
res=json.load(open(OUT)) if os.path.exists(OUT) else {}
CIDS={'50000000':'패션의류','50000001':'패션잡화','50000002':'화장품/미용','50000003':'디지털/가전','50000004':'가구/인테리어','50000006':'식품','50000007':'스포츠/레저','50000008':'생활/건강','50000009':'여가/생활편의'}
jobs=[(c,a,g,p) for c in CIDS for a in ('20','30','40','50','60') for g in 'fm' for p in (1,2)]
jobs=[j for j in jobs if '-'.join(map(str,j)) not in res]
print(len(jobs),'todo',flush=True)
W=os.path.expanduser('~/dev/webclaw/bin/webclaw.cjs');N='webclaw@chrome-k70n';SP='dlab'
def close(): subprocess.run(['node',W,'do',f'[SPACE] close {SP}','--node',N],capture_output=True)
atexit.register(close)
JS=r"""
await space('%(sp)s');await open('https://datalab.naver.com/shoppingInsight/sCategory.naver');await sleep(4000);
const J=%(jobs)s;const out={};
for(const [c,a,g,p] of J){
  const body=`cid=${c}&timeUnit=date&startDate=2026-11-01&endDate=2026-11-30&age=${a}&gender=${g}&device=&page=${p}&count=20`;
  await js(`window.__r=null;fetch('/shoppingInsight/getCategoryKeywordRank.naver',{method:'POST',credentials:'include',headers:{'content-type':'application/x-www-form-urlencoded; charset=UTF-8'},body:${JSON.stringify(body)}}).then(r=>r.text()).then(t=>{window.__r=t}).catch(e=>{window.__r='ERR '+e});'ok'`);
  let v='';for(let t=0;t<10;t++){await sleep(1500);v=await js(`window.__r||''`);if(v&&v!=='(no result)')break;v=''}
  let d=v;if(typeof v==='string'){try{d=JSON.parse(v)}catch(e){d=null}}
  out[[c,a,g,p].join('-')]=d&&d.ranks?d.ranks.map(r=>r.keyword):{err:String(v).slice(0,80)};
  await sleep(2000);
}
return out;"""
errs=0;B=int(os.environ.get('BATCH','8'))
for k in range(0,len(jobs),B):
  if not diskok(): print('STOP disk<3GB',flush=True); break
  b=jobs[k:k+B]
  fn=os.path.join(os.environ.get('TMPDIR','/tmp'),'dlab.js');open(fn,'w').write(JS%{'sp':SP,'jobs':json.dumps(b)})
  o=subprocess.run(['node',W,'run',fn,'--node',N,'--timeout','300'],capture_output=True,text=True);o=o.stdout or ('STDERR '+o.stderr)
  close()
  try: d=json.loads(o,strict=False)['result']
  except Exception: print('RUN ERR',o[:300],flush=True); errs+=1; d={}
  for kk,v in d.items():
    if isinstance(v,list) and v: res[kk]=v
    else: errs+=1; print('fail',kk,v,flush=True)
  json.dump(res,open(OUT,'w'),ensure_ascii=False)
  print(k+len(b),'/',len(jobs),'errs',errs,flush=True)
  if errs>5: print('STOP'); break
  time.sleep(10)
print('DONE',len(res))
