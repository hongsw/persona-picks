# mbti.json + tools/research.json + data.json -> mbti-data.json, 썸네일은 pimg/에 저장
import json,os,subprocess
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M=json.load(open(os.path.join(ROOT,'mbti.json')));D=json.load(open(os.path.join(ROOT,'data.json')))
R=json.load(open(os.path.join(ROOT,'tools','research.json')))
old={}
for a in D.values():
  for p in a:
    for i in p['items']:
      if i.get('src')!='11번가': old.setdefault(i['q'],i)
tags={}
for g,items in M['groups'].items():
  for it in items: tags.setdefault(it['q'],set()).update([it['code'],g])
for qi,qq in enumerate(M['questions']):
  for side in 'ab':
    x=qq[side];ax=M['axes'][qq['axis']][side]
    tags.setdefault(x['q'],set()).update([ax]+[f"{a}{x['g']}" if x['g'] else str(a) for a in x['ages']])
items={};miss=[]
def img(it):
  fn=f"pimg/{it['itemId']}.jpg";path=os.path.join(ROOT,fn)
  if not os.path.exists(path):
    u=it['image'].replace('212x212ex','492x492ex')
    r=subprocess.run(['curl','-sfL','-m','30','-e','https://www.coupang.com/','-A','Mozilla/5.0','-o',path,u])
    if r.returncode or os.path.getsize(path)<500:
      if os.path.exists(path): os.remove(path)
      return None
  return fn
for q,need in M['need'].items():
  o=old.get(q)
  if o and o.get('img') and o.get('go','').startswith('https://link.coupang.com/'):
    items[q]={'q':q,'need':need,'title':o['name'],'price':o.get('price'),'rating':None,'rev':o.get('rev'),'img':o['img'],'go':o['go'],'tags':sorted(tags.get(q,[]))};continue
  r=R.get(q)
  if not r or r.get('status')!='ok': miss.append(q);continue
  f=img(r)
  if not f: miss.append(q+' (img)');continue
  items[q]={'q':q,'need':need,'title':r['title'],'price':r['price'],'rating':r.get('rating'),'rev':r.get('rev'),'img':f,'go':r['go'],'tags':sorted(tags.get(q,[]))}
out={k:M[k] for k in ('axes','types','questions','ages')}
out['cells']={k:[q for q in v if q in items] for k,v in M['cells'].items()}
out['items']=items
json.dump(out,open(os.path.join(ROOT,'mbti-data.json'),'w'),ensure_ascii=False,separators=(',',':'))
short=[k for k,v in out['cells'].items() if len(v)<3]
print('items',len(items),'missing',len(miss),miss[:30],'short cells',len(short),short[:10])
