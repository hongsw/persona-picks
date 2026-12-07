# 모든 상품 링크(data.json 270개 + mbti-data.json 전체)가 쿠팡 파트너스 단축링크인지 검사
import json,os,re,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=json.load(open(os.path.join(ROOT,'data.json')));M=json.load(open(os.path.join(ROOT,'mbti-data.json')))
links=[('data.json',i['q'],i.get('go','')) for a in D.values() for p in a for i in p['items']]
links+=[('mbti-data.json',q,x.get('go','')) for q,x in M['items'].items()]
# 대표 링크(go)는 쿠팡 파트너스 단축링크여야 한다(수익). 쇼핑몰별 추가 링크(links)는 https 이기만 하면 된다.
bad=[l for l in links if not l[2].startswith('https://link.coupang.com/')]
extra=[(q,n,u) for q,x in M['items'].items() for n,u in (x.get('links') or {}).items() if not str(u).startswith('https://')]
html=open(os.path.join(ROOT,'index.html')).read()
static=[h for h in re.findall(r'href="([^"]+)"',html) if 'coupang' in h and not h.startswith('https://link.coupang.com/')]
games=open(os.path.join(ROOT,'games.js')).read()
# 링크는 relOf(): 쿠팡 파트너스 링크만 rel="sponsored noopener", 그 밖은 "noopener" — 모든 상품 링크가 relOf/buyA 를 거치는지
rel_ok=("isSp(u)?'sponsored noopener':'noopener'" in html and 'rel="sponsored noopener"' not in html.split('<script')[0]
        and html.count('rel="${relOf(')>=5 and 'rel="sponsored noopener"' not in games and games.count('PP.relOf(')>=2
        and 'target="_blank" rel="${relOf(u)}"' in html)
noimg=[q for q,x in M['items'].items() if not os.path.exists(os.path.join(ROOT,x['img']))]
print(f"links {len(links)} (data.json {len(D['직군'])*0+sum(len(p['items']) for a in D.values() for p in a)}, mbti {len(M['items'])}) bad {len(bad)} static-bad {len(static)} rel_ok {rel_ok} missing-img {len(noimg)}")
for b in bad[:20]: print('BAD',b)
for e in extra[:20]: print('BAD-links',e)
sys.exit(1 if bad or extra or static or not rel_ok or noimg else 0)
