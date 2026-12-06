# 12문항 A/B 두 물건의 가격 비율 검사: 2배 넘으면 실패, 1.5배 넘으면 경고. 가격이 아니라 축(성격)으로 고르게 하기 위함.
import json,os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M=json.load(open(os.path.join(ROOT,'mbti-data.json')))
MAX,SOFT=2.0,1.5
rows=[];fail=warn=0
print('| # | 축 | A | A 가격 | B | B 가격 | 비율 |\n|---|---|---|---:|---|---:|---:|')
for i,q in enumerate(M['questions'],1):
  ax=M['axes'][q['axis']];a=M['items'][q['a']['q']];b=M['items'][q['b']['q']]
  pa,pb=a['price'],b['price'];r=max(pa,pb)/min(pa,pb)
  mark='' if r<=SOFT else (' ⚠' if r<=MAX else ' ✗')
  fail+=r>MAX;warn+=SOFT<r<=MAX
  print(f"| {i} | {ax['an']}/{ax['bn']} | {a['q']} | {pa:,}원 | {b['q']} | {pb:,}원 | {r:.2f}배{mark} |")
print(f"\n12쌍: {MAX}배 초과 {fail}, {SOFT}~{MAX}배 {warn}")
sys.exit(1 if fail else 0)
