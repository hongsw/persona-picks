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
# 확장 키워드(tools/expand.txt): (그룹, 유형, 검색어)
import re
EXP=[];grp=None
for line in open(os.path.join(ROOT,'tools','expand.txt')):
  line=line.strip()
  if line.startswith('## '): grp=line[3:];continue
  m=re.match(r'([UE][HO][VP][BM]) (.+)',line)
  if m:
    for part in m.group(2).split(';'):
      q,n=[x.strip() for x in part.split('/')]
      EXP.append((grp,m.group(1),q));M['need'].setdefault(q,n)
      tags.setdefault(q,set()).update([m.group(1),grp])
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
    items[q]={'q':q,'need':need,'src':'쿠팡','title':o['name'],'price':o.get('price'),'rating':None,'rev':o.get('rev'),'img':o['img'],'go':o['go'],'tags':sorted(tags.get(q,[]))};continue
  r=R.get(q)
  if not r or r.get('status')!='ok': miss.append(q);continue
  f=img(r)
  if not f: miss.append(q+' (img)');continue
  items[q]={'q':q,'need':need,'src':'쿠팡','title':r['title'],'price':r['price'],'rating':r.get('rating'),'rev':r.get('rev'),'img':f,'go':r['go'],'tags':sorted(tags.get(q,[]))}
ST=os.path.join(ROOT,'tools','st11.json')
if os.path.exists(ST):
  for q,v in json.load(open(ST)).items():
    if q in items and 'url' in v: items[q]['links']={'11번가':v['url']}
out={k:M[k] for k in ('axes','types','questions','ages')}
# 검수에서 뺀 것: 엉뚱한 상품이 잡힌 검색어, 의료기기·건강 측정기, 아동용
BAD={'LED 스탠드 확대경','4K 모니터 32인치','차량용 블루투스 핸즈프리','가죽 텀블러 백','혈당 측정기','손가락 산소포화도 측정기',
 '음성 체중계','효도 여행 캐리어','얼음낚시 텐트','소나무 분재','남성 방한 덧신','미니 트램펄린 가정용','발가락 교정기','경추 견인기',
 '기모 등산 레깅스','테니스화 남성'}
for q in BAD: items.pop(q,None)
# 같은 상품(같은 사진=같은 itemId)이 여러 검색어에 잡히면 처음 것만 남긴다
seen={}
for q in list(items):
  k=items[q]['img']
  if k in seen and q not in {x[s] ['q'] for x in M['questions'] for s in 'ab'}: items.pop(q)
  else: seen.setdefault(k,q)
# 칸 배정: 칸(유형-그룹)마다 같은 유형·같은 그룹 후보 중 지금까지 덜 쓰인 것 3개(칸 안 중복 없음).
# 후보가 모자라면 같은 그룹의 3축 일치 유형 → 이웃 나이대 같은 유형 순으로 빌린다.
cand={}
for g,its in M['groups'].items():
  for it in its: cand.setdefault((g,it['code']),[]).append(it['q'])
for g,c,q in EXP: cand.setdefault((g,c),[]).append(q)
use={}
ncand={}
for (g,c),qs in cand.items():
  for q in set(qs): ncand[q]=ncand.get(q,0)+1
def near(code,g):
  a,s=int(g[:2]),g[2]
  yield from (cand.get((g,c2),[]) for c2 in M['types'] if sum(x==y for x,y in zip(code,c2))==3)
  for d in (10,-10,20,-20):
    yield cand.get((f"{a+d}{s}",code),[])
cells={}
order=sorted(M['cells'],key=lambda k:len([q for q in cand.get((k.split('-')[1],k.split('-')[0]),[]) if q in items]))
for key in order:
  code,g=key.split('-');pick=[]
  pools=[cand.get((g,code),[])]+list(near(code,g))
  for pool in pools:
    ok=[q for q in dict.fromkeys(pool) if q in items and q not in pick]
    ok.sort(key=lambda q:(use.get(q,0),ncand.get(q,0)))
    for q in ok:
      if len(pick)==3: break
      pick.append(q)
    if len(pick)==3: break
  for q in pick: use[q]=use.get(q,0)+1
  cells[key]=pick
out['cells']={k:cells[k] for k in M['cells']}
# 칸에 안 쓰인 수집 상품도 남겨 미니게임·무한 스크롤 풀로 쓴다
out['items']=items
json.dump(out,open(os.path.join(ROOT,'mbti-data.json'),'w'),ensure_ascii=False,separators=(',',':'))
short=[k for k,v in out['cells'].items() if len(v)<3]
import collections
cnt=collections.Counter(q for v in out['cells'].values() for q in v)
print('unique-in-cells',len(cnt),'slots',sum(cnt.values()),'reused items',sum(1 for v in cnt.values() if v>1),'max reuse',max(cnt.values()),'cells with all-unique',sum(1 for v in out['cells'].values() if all(cnt[q]==1 for q in v)))
print('items',len(items),'missing',len(miss),miss[:30],'short cells',len(short),short[:10])
