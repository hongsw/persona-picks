# 모든 상품 링크(data.json 270개 + mbti-data.json 전체)가 쿠팡 파트너스 단축링크인지 검사
import json,os,re,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=json.load(open(os.path.join(ROOT,'data.json')));M=json.load(open(os.path.join(ROOT,'mbti-data.json')))
links=[('data.json',i['q'],i.get('go','')) for a in D.values() for p in a for i in p['items']]
links+=[('mbti-data.json',q,x.get('go','')) for q,x in M['items'].items()]
bad=[l for l in links if not l[2].startswith('https://link.coupang.com/')]
html=open(os.path.join(ROOT,'index.html')).read()
static=[h for h in re.findall(r'href="([^"]+)"',html) if 'coupang' in h and not h.startswith('https://link.coupang.com/')]
rel_ok='rel="sponsored noopener"' in html and html.count('target="_blank" rel="sponsored noopener"')>=2
games=open(os.path.join(ROOT,'games.js')).read()
rel_ok=rel_ok and games.count('target="_blank" rel="sponsored noopener"')>=1 and 'link.coupang.com/' in games
noimg=[q for q,x in M['items'].items() if not os.path.exists(os.path.join(ROOT,x['img']))]
print(f"links {len(links)} (data.json {len(D['직군'])*0+sum(len(p['items']) for a in D.values() for p in a)}, mbti {len(M['items'])}) bad {len(bad)} static-bad {len(static)} rel_ok {rel_ok} missing-img {len(noimg)}")
for b in bad[:20]: print('BAD',b)
sys.exit(1 if bad or static or not rel_ok or noimg else 0)
