// 자체 점검: 기대 답이 정해진 응답 세트를 core.js로 판정해 기대값과 비교한다.
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const M=JSON.parse(fs.readFileSync(path.join(ROOT,'mbti.json'),'utf8'));
const {compute}=require(path.join(ROOT,'core.js'));
const Q=M.questions;let pass=0,fail=0;const lines=[];
function check(name,ans,exp){const r=compute(M,ans);const ok=Object.entries(exp).every(([k,v])=>k==='code'?r.code===v:k==='age'?r.age.best===v:k==='g'?r.gender.g===v:true);
  ok?pass++:fail++;lines.push(`${ok?'PASS':'FAIL'} ${name.padEnd(22)} ${ans} → ${r.code} ${r.age.best}대(${['약','중','강'][r.age.conf]}) ${r.gender.g||'-'}(${['약','중','강'][r.gender.conf]})  기대 ${JSON.stringify(exp)}`)}
const codes=[];for(const a of 'UE')for(const b of 'HO')for(const c of 'VP')for(const d of 'BM')codes.push(a+b+c+d);
// 1) 16유형: 축마다 3문항 전부 그 유형 쪽
for(const c of codes){const ans=Q.map(q=>c[q.axis]===M.axes[q.axis].a?'a':'b').join('');check('유형 3/3 '+c,ans,{code:c})}
// 2) 16유형 × 2:1 변형 3가지(각 축에서 i번째 문항만 반대) — 여전히 같은 유형이어야
for(const c of codes)for(let v=0;v<3;v++){const seen=[0,0,0,0];
  const ans=Q.map(q=>{const k=seen[q.axis]++;let s=c[q.axis]===M.axes[q.axis].a?'a':'b';if(k===v)s=s==='a'?'b':'a';return s}).join('');check(`유형 2/3 ${c} v${v}`,ans,{code:c})}
// 3) 나이대 몰린 세트: 문항마다 그 나이대 가중치가 큰 쪽(같으면 a)
for(const age of M.ages){const ans=Q.map(q=>{const wa=(q.a.ages[age]||0)/Object.values(q.a.ages).reduce((x,y)=>x+y),wb=(q.b.ages[age]||0)/Object.values(q.b.ages).reduce((x,y)=>x+y);return wb>wa?'b':'a'}).join('');check('나이대 '+age,ans,{age})}
// 4) 성별 몰린 세트
for(const g of ['F','M']){const ans=Q.map(q=>q.b.g===g&&q.a.g!==g?'b':q.a.g===g?'a':'a').join('');check('성별 '+g,ans,{g})}
console.log(lines.join('\n'));console.log(`\n합계 ${pass+fail}건: 통과 ${pass}, 실패 ${fail}`);process.exit(fail?1:0);
