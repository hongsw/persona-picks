/* 쇼핑 MBTI 판정 — 설계표(mbti-data.json)의 태그만 사용한다. 단어 겹침 같은 추측 로직 없음.
   브라우저(window.PPCore)와 node(module.exports, 자체 점검 스크립트) 양쪽에서 쓴다. */
(function (root) {
  const GN = { F: '여성', M: '남성' };
  function conf(margin, strong, mid) { return margin >= strong ? 2 : margin >= mid ? 1 : 0; }
  function compute(M, ans) {
    if (!/^[ab]{12}$/.test(ans) || M.questions.length !== 12) return null;
    const axes = M.axes.map(x => ({ a: x.a, an: x.an, b: x.b, bn: x.bn, pa: [], pb: [] }));
    const age = {}; M.ages.forEach(a => { age[a] = 0; });
    const gen = { F: 0, M: 0, none: 0 };
    const picks = [];
    M.questions.forEach((q, i) => {
      const s = ans[i], it = q[s];
      (s === 'a' ? axes[q.axis].pa : axes[q.axis].pb).push(it);
      picks.push(it);
      // 나이대: 물건마다 가중치 합을 1로 정규화(한 번 고를 때 1표)
      const tot = Object.values(it.ages).reduce((x, y) => x + y, 0);
      for (const k in it.ages) age[k] += it.ages[k] / tot;
      if (it.g) gen[it.g]++; else gen.none++;
    });
    // 축마다 3문항 다수결(홀수라 동률 없음)
    const code = axes.map(x => (x.pa.length > x.pb.length ? x.a : x.b)).join('');
    axes.forEach(x => { x.win = x.pa.length > x.pb.length ? 'a' : 'b'; x.n = Math.max(x.pa.length, x.pb.length); x.of = x.pa.length + x.pb.length; });
    const ranked = M.ages.slice().sort((p, q) => age[q] - age[p] || Math.abs(p - 45) - Math.abs(q - 45));
    const best = ranked[0], second = ranked[1];
    const ageMargin = (age[best] - age[second]) / 12;
    const gDiff = gen.F - gen.M;
    const g = gDiff > 0 ? 'F' : gDiff < 0 ? 'M' : '';
    return {
      code, axes, picks,
      age: { best, scores: age, margin: ageMargin, conf: conf(ageMargin, 0.1, 0.04) },
      gender: { g, F: gen.F, M: gen.M, conf: g ? conf(Math.abs(gDiff), 4, 2) : 0, name: GN[g] || '' }
    };
  }
  function flip(code, idx) { const P = ['UE', 'HO', 'VP', 'BM']; return code.split('').map((c, i) => idx.includes(i) ? P[i].replace(c, '') : c).join(''); }
  // 잘 맞는 유형: 노는 곳(집/밖)·관심(몸/머리)·지갑(가성비/프리미엄)은 같고 실용/감성만 반대 → 서로 채워 줌
  // 안 맞는 유형: 네 축이 모두 반대
  function compat(code) { return { good: flip(code, [0]), bad: flip(code, [0, 1, 2, 3]) }; }
  const api = { compute, compat, GN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PPCore = api;
})(this);
