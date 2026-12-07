/* 미니게임 4종 — index.html이 #g... 주소일 때만 불러온다.
   데이터: mbti-data.json·data.json에 있는 쿠팡 조사 상품 중 가격·사진·파트너스 링크가 있는 것만(새 조사 없음).
   결정적 랜덤: 시드(s)가 같으면 같은 문제가 나온다 → 공유 링크(#g=<id>&s=<seed>&sc=<점수>)로 그대로 재현. */
(function () {
  const PP = window.PP, esc = PP.esc, won = PP.won, $ = id => document.getElementById(id);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => RM ? Math.min(ms, 120) : ms;

  /* ---------- 결정적 랜덤 ---------- */
  function h32(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
  function rng(seed) { let a = h32(seed); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t } return a }
  const newSeed = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');
  const okSeed = s => /^[a-z0-9]{1,12}$/.test(s || '');

  /* ---------- 상품 풀 ---------- */
  let POOL = null;
  function pool() {
    if (POOL) return Promise.resolve(POOL);
    return Promise.all([PP.needMB(), PP.needD()]).then(([MB, D]) => {
      const seen = new Set(), out = [];
      const ok = x => x.price > 0 && x.img && x.go && x.go.startsWith('https://link.coupang.com/') && !seen.has(x.go);
      for (const x of Object.values(MB.items)) {
        if (!ok(x)) continue; seen.add(x.go);
        out.push({ name: x.title, need: x.need, price: x.price, img: x.img, go: x.go, rating: x.rating || 0, rev: x.rev || 0, tags: (x.tags || []).filter(t => /^\d0[FM]?$/.test(t)) });
      }
      for (const k of ['직군', '성향', '취미']) for (const p of D[k]) for (const x of p.items) {
        if (x.src === '11번가' || !ok(x)) continue; seen.add(x.go);
        out.push({ name: x.name, need: x.need, price: x.price, img: x.img, go: x.go, rating: 0, rev: x.rev || 0, tags: ['40M'] });
      }
      return (POOL = out);
    });
  }
  /* 같은 용도(need)가 겹치지 않게 n개 */
  function pickN(list, n, r) { const s = new Set(), out = []; for (const x of shuffle(list, r)) { if (s.has(x.need)) continue; s.add(x.need); out.push(x); if (out.length === n) break } return out }

  /* ---------- 공용 조각 ---------- */
  const NOTE = '<p class="gnote">가격은 2026-12-05~06 쿠팡 조사 시점 기준이에요. 지금 가격은 쿠팡에서 확인하세요.</p>';
  const SZ = PP.SZ, buy = x => PP.buyA(x.go);
  function card(x, extra) {
    return `<a class="card" href="${esc(x.go)}" target="_blank" rel="${PP.relOf(x.go)}"><div class="im">${PP.pic(x.img, x.name, SZ.card)}</div><div class="bd"><div class="need">${esc(x.need)}</div><div class="nm">${esc(x.name)}</div><div class="meta">${PP.badge(PP.shopName(x.go))} ${extra || ((x.rating ? '★ ' + x.rating + ' · ' : '') + '리뷰 ' + (x.rev || 0).toLocaleString('ko-KR'))}</div><div class="row"><span class="pr">${won(x.price)}</span><span class="go">바로 구매 ↗</span></div></div></a>`;
  }
  /* 사진: WebP(+JPEG 폴백)·적정 크기는 index.html 의 PP.pic 이 고른다 */
  function pic(x, sizes, o) { return `<span class="im">${PP.pic(x.img, '', sizes || SZ.q, o || { eager: 1 })}</span>` }
  function thumb(x, w) { return `<a href="${esc(x.go)}" target="_blank" rel="${PP.relOf(x.go)}" title="${esc(x.need)} 바로 구매">${PP.pic(x.img, x.need + ' 바로 구매', SZ.th, { w: w || 40, h: w || 40 })}</a>` }
  /* A/B 카드: 선택 버튼 밖에 작은 바로 구매 링크(later=정답 공개 전에는 숨김) */
  function chw(x, k, price, later) { return `<div class="chw"><button type="button" class="ch" data-k="${k}"><span class="im"><span class="ab" aria-hidden="true">${'AB'[k]}</span>${PP.pic(x.img, '', SZ.q, { eager: 1, hi: 1 })}</span><span class="t"><b>${esc(x.need)}</b><small>${esc(x.name)}</small><span class="p${later ? ' hp' : ''}">${price}</span></span></button>${PP.buyA(x.go, later ? 'buy later' : 'buy')}</div>` }
  function preload(xs, sizes) { for (const x of xs) if (x && x.img) PP.warm(x.img, sizes || SZ.q) }
  function best(id, v) { const k = 'pp_best_' + id; let b = 0; try { b = +localStorage.getItem(k) || 0; if (v != null && v > b) { localStorage.setItem(k, v); } } catch (e) { } return b }
  function shareUrl(q) { return location.origin + location.pathname + '#' + q }
  async function share(q, text) {
    const u = shareUrl(q); let ok = false;
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: 'Persona Picks 미니게임', text, url: u }); ok = true } else { await navigator.clipboard.writeText(u); ok = true } } catch (e) { }
    const st = $('gst'); if (st) st.innerHTML = ok ? '링크를 복사했어요. 친구도 <b>같은 문제</b>로 도전해요!' : `복사가 안 되면 이 링크를 공유하세요: <span class="lnk">${esc(u)}</span>`;
  }
  function setHash(q) { try { history.replaceState(null, '', '#' + q) } catch (e) { } }
  function top() { window.scrollTo({ top: 0 }) }

  /* ---------- 게임 목록 ---------- */
  const GAMES = [
    { id: 'price', mas: 'UOVM', title: '가격 맞추기', sub: '사진 보고 가격을 맞혀요 · 5라운드', desc: '상품 사진과 이름을 보고 쿠팡 가격을 맞혀 보세요. 실제 가격과 오차가 작을수록 점수가 커요. 라운드당 100점, 모두 500점.' },
    { id: 'hilo', mas: 'EOPB', title: '더 비싼 건?', sub: '둘 중 비싼 쪽 고르기 · 연속 기록', desc: '두 상품 중 더 비싼 쪽을 고르세요. 맞히면 계속, 틀리면 끝! 연속 몇 번까지 갈 수 있을까요?' },
    { id: 'cup', mas: 'EHVB', title: '물건 월드컵', sub: '16강 토너먼트로 최애템 뽑기', desc: '16개 물건이 둘씩 맞붙어요. 더 갖고 싶은 쪽을 고르다 보면 나의 최애템이 남아요. 나이대·성별을 골라 시작할 수 있어요.' },
    { id: 'budget', mas: 'UHVB', title: '10만원 장바구니', sub: '예산 안에서 만족도 최대로', desc: '예산 100,000원! 진열대에서 물건을 담아 보세요. 평이 좋은 물건일수록 만족도(하트)가 높아요. 최고 조합에 얼마나 가까운지 알려 드려요.' }
  ];
  const G = id => GAMES.find(g => g.id === id);

  function hub() {
    document.title = '미니게임 — 가격 맞추기·더 비싼 건?·물건 월드컵 | Persona Picks';
    $('gm').innerHTML = `<p class="kick">미니게임 4종 · 쿠팡 조사 상품으로</p>
      <h1>쇼핑 감각 테스트, 한 판 할까요?</h1>
      <p class="lede">가격 맞추기부터 물건 월드컵까지. 결과 링크를 보내면 친구도 똑같은 문제로 도전해요.</p>
      <ul class="ghub">${GAMES.map(g => { const b = best(g.id); return `<li><a href="#g=${g.id}" class="gtile">${PP.art(g.mas)}<span><b class="cute">${g.title}</b><small>${g.sub}</small>${b ? `<i>내 최고 ${g.id === 'hilo' ? b + '연속' : b + '점'}</i>` : ''}</span></a></li>` }).join('')}</ul>
      ${NOTE}`;
    top();
  }

  /* 게임 첫 화면(설명 + 시작) — 공유 링크로 들어오면 친구 기록을 보여 준다 */
  function intro(g, P, extraHtml, onStart) {
    const sc = P.get('sc'), seed = P.get('s');
    const friend = okSeed(seed) && sc != null && /^\d{1,4}$/.test(sc) ? `<p class="fbox">공유받은 기록 <b>${g.id === 'hilo' ? sc + '연속' : sc + '점'}</b> — 같은 문제로 도전해 보세요!</p>` : '';
    document.title = `${g.title} — 미니게임 | Persona Picks`;
    $('gm').innerHTML = `<div class="gbar"><a class="btn sec sm" href="#g">← 미니게임</a></div>
      <div class="gintro">${PP.art(g.mas)}<div><p class="kick">미니게임</p><h1>${g.title}</h1><p class="lede">${g.desc}</p></div></div>
      ${friend}${extraHtml || ''}
      <div class="cta"><button class="btn pri big" type="button" id="gstart">${friend ? '같은 문제로 도전!' : '시작하기'}</button>${okSeed(seed) ? '<button class="btn sec" type="button" id="gnew">새 문제로</button>' : ''}</div>${NOTE}`;
    const go = s => { onStart(s) };
    $('gstart').onclick = () => go(okSeed(seed) ? seed : newSeed());
    if ($('gnew')) $('gnew').onclick = () => go(newSeed());
    top();
  }

  /* 끝 화면 공통 */
  function endScreen(g, o) {
    $('gm').innerHTML = `<div class="gbar"><a class="btn sec sm" href="#g">← 미니게임</a></div>
      <div class="rcard gend" style="--tc:${PP.TC[g.mas]}">
        <div class="rhead">${PP.art(g.mas)}<div><p class="rk">${g.title} 결과</p><p class="code">${o.big}</p><h2>${esc(o.title)}</h2></div></div>
        <p class="rdesc">${o.desc}</p>${o.body || ''}
        <div class="rbtns"><button class="btn pri" type="button" id="gshare">결과 링크 복사</button><button class="btn sec" type="button" id="gagain">다시 하기</button><button class="btn sec" type="button" id="gmbti">쇼핑 MBTI 해보기</button></div>
        <p class="status" id="gst" aria-live="polite"></p>
      </div>
      <section class="pg"><h3>${o.cardsTitle}</h3><p>사진을 누르면 쿠팡 상품 페이지가 새 탭으로 열려요.</p><div class="cards">${o.cards.map(x => card(x)).join('')}</div></section>
      <section class="pg gmore"><h3>다른 게임도 해 볼까요?</h3><ul class="ghub sm">${GAMES.filter(x => x.id !== g.id).map(x => `<li><a href="#g=${x.id}" class="gtile">${PP.art(x.mas)}<span><b class="cute">${x.title}</b><small>${x.sub}</small></span></a></li>`).join('')}</ul></section>${NOTE}`;
    $('gshare').onclick = () => share(o.q, o.shareText);
    $('gagain').onclick = o.again;
    $('gmbti').onclick = () => PP.toGame();
    top();
  }
  function grade(p, T) { for (const [min, g, t] of T) if (p >= min) return [g, t]; return T[T.length - 1].slice(1) }

  /* ================= 1. 가격 맞추기 ================= */
  const PMIN = 1000, PMAX = 2000000, SL = 1000;
  const toP = v => { const p = PMIN * Math.pow(PMAX / PMIN, v / SL); const st = p < 10000 ? 100 : p < 100000 ? 500 : p < 1000000 ? 1000 : 10000; return Math.round(p / st) * st };
  const toV = p => Math.round(Math.log(Math.max(PMIN, Math.min(PMAX, p)) / PMIN) / Math.log(PMAX / PMIN) * SL);
  const pts = (g, p) => Math.max(0, 100 - Math.round(Math.abs(g - p) / p * 100));
  function price(P) {
    const g = G('price');
    intro(g, P, '', seed => pool().then(all => {
      setHash('g=price&s=' + seed);
      const items = pickN(all.filter(x => x.price >= 3000 && x.price <= 1500000), 5, rng(seed + ':price'));
      preload(items, SZ.big);
      const res = []; let i = 0;
      function round() {
        const x = items[i]; let guess = 30000;
        $('gm').innerHTML = `<div class="qtop"><a class="btn sec sm" href="#g">← 그만</a><div class="prog" role="progressbar" aria-label="진행" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${i}"><span style="width:${i / 5 * 100}%"></span></div><b class="qn">${i + 1}/5</b></div>
          <div class="pgame"><div class="pimg in">${pic(x, SZ.big, { eager: 1, hi: 1 })}</div>
          <div class="pctl"><p class="pneed">${esc(x.need)}</p><h2 class="pname" id="pq" tabindex="-1">${esc(x.name)}</h2>
          <label class="plab" for="pin">이 물건, 얼마일까요?</label>
          <div class="pinrow"><button type="button" class="btn sec pm" data-d="-1" aria-label="조금 내리기">−</button><span class="pinw"><input id="pin" inputmode="numeric" autocomplete="off" aria-describedby="pnote"><span>원</span></span><button type="button" class="btn sec pm" data-d="1" aria-label="조금 올리기">+</button></div>
          <input type="range" id="psl" min="0" max="${SL}" step="1" aria-label="가격 슬라이더" class="psl">
          <div class="pscale" aria-hidden="true">${[[1000, '1천'], [10000, '1만'], [100000, '10만'], [1000000, '100만']].map(([v, t]) => `<span style="left:${toV(v) / SL * 100}%">${t}</span>`).join('')}</div>
          <button class="btn pri wide" type="button" id="pgo">이 가격이에요!</button>
          <div id="prev" aria-live="polite"></div>
          <p class="hint" id="pnote">슬라이더로 대충, 숫자 칸·±로 정확하게. 오차 % 만큼 100점에서 빠져요.</p></div></div>`;
        const inp = $('pin'), sl = $('psl');
        const set = (p, from) => { guess = Math.max(PMIN, Math.min(PMAX, Math.round(p))); if (from !== 'in') inp.value = guess.toLocaleString('ko-KR'); if (from !== 'sl') sl.value = toV(guess) };
        set(guess);
        sl.oninput = () => set(toP(+sl.value), 'sl');
        inp.oninput = () => { const n = +inp.value.replace(/[^\d]/g, ''); if (n) set(n, 'in') };
        inp.onblur = () => set(guess);
        inp.onkeydown = e => { if (e.key === 'Enter') $('pgo').click() };
        $('gm').querySelectorAll('.pm').forEach(b => b.onclick = () => { const st = guess < 10000 ? 500 : guess < 100000 ? 1000 : guess < 1000000 ? 10000 : 50000; set(Math.round(guess / st) * st + (+b.dataset.d) * st) });
        $('pq').focus({ preventScroll: true }); top();
        $('pgo').onclick = () => {
          set(+inp.value.replace(/[^\d]/g, '') || guess);
          const s = pts(guess, x.price), err = Math.round(Math.abs(guess - x.price) / x.price * 100);
          res.push({ x, guess, s, err });
          [inp, sl, $('pgo')].forEach(e => e.disabled = true); $('gm').querySelectorAll('.pm').forEach(b => b.disabled = true);
          const msg = err <= 5 ? '소름! 거의 정확해요' : err <= 15 ? '와, 감이 좋아요' : err <= 35 ? '꽤 가까워요' : err <= 70 ? '음… 아쉬워요' : '앗, 많이 빗나갔어요';
          $('prev').innerHTML = `<div class="reveal"><p>실제 가격 <b class="real" id="real">${won(x.price)}</b></p><p class="rmeta">내 답 ${won(guess)} · 오차 ${err}% → <b class="plus">+${s}점</b></p><p class="rmsg cute">${msg}</p><p class="rbuy">${buy(x)}</p>
            <button class="btn pri wide" type="button" id="pnext">${i < 4 ? '다음 문제 →' : '결과 보기'}</button></div>`;
          countUp($('real'), x.price);
          $('pnext').onclick = () => { i++; i < 5 ? round() : end() };
          $('pnext').focus({ preventScroll: true });
          $('prev').scrollIntoView({ block: 'nearest' });
        };
      }
      function end() {
        const total = res.reduce((a, r) => a + r.s, 0); best('price', total);
        const [gr, t] = grade(total, [[450, 'S', '가격표 인간 스캐너'], [380, 'A', '쿠팡 고인물'], [280, 'B', '장바구니 베테랑'], [150, 'C', '아직은 새내기 쇼퍼'], [0, 'D', '가격표는 보고 사는 걸로']]);
        endScreen(g, {
          big: total + '점', title: `${gr}등급 · ${t}`, desc: `500점 만점에 ${total}점! 평균 오차 ${Math.round(res.reduce((a, r) => a + r.err, 0) / 5)}%예요.`,
          body: `<ol class="rlist">${res.map(r => `<li>${thumb(r.x)}<span>${esc(r.x.need)}<small>내 답 ${won(r.guess)} · 실제 ${won(r.x.price)} · ${buy(r.x)}</small></span><b>+${r.s}</b></li>`).join('')}</ol>`,
          q: `g=price&s=${seed}&sc=${total}`, shareText: `가격 맞추기 ${total}점(${gr}등급)! 같은 문제로 도전해 봐`,
          cardsTitle: '이번 판에 나온 물건', cards: items, again: () => { location.hash = 'g=price'; }
        });
      }
      round();
    }));
  }
  function countUp(el, to) {
    if (RM) { el.textContent = won(to); return }
    const t0 = performance.now(), d = 650;
    const f = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = won(Math.round(to * e / 10) * 10 || 10); if (k < 1) requestAnimationFrame(f); else { el.textContent = won(to); el.classList.add('pop') } };
    requestAnimationFrame(f);
  }

  /* ================= 2. 더 비싼 건? ================= */
  function hilo(P) {
    const g = G('hilo');
    intro(g, P, '', seed => pool().then(all => {
      setHash('g=hilo&s=' + seed);
      const seq = shuffle(all.filter(x => x.price >= 3000 && x.price <= 1500000), rng(seed + ':hilo'));
      // 가격 차이가 15% 이상인 쌍만, 같은 물건 재등장 없음
      const pairs = []; const used = new Set();
      for (let a = 0; a < seq.length && pairs.length < 40; a++) {
        if (used.has(a)) continue;
        for (let b = a + 1; b < Math.min(seq.length, a + 8); b++) {
          if (used.has(b)) continue; const hi = Math.max(seq[a].price, seq[b].price), lo = Math.min(seq[a].price, seq[b].price);
          if (hi / lo >= 1.15 && seq[a].need !== seq[b].need) { pairs.push([seq[a], seq[b]]); used.add(a); used.add(b); break }
        }
      }
      let i = 0, streak = 0, busy = false; const seen = [];
      function round() {
        const [A, B] = pairs[i]; busy = false; preload(pairs[i + 1] || []);
        $('gm').innerHTML = `<div class="qtop"><a class="btn sec sm" href="#g">← 그만</a><p class="streak">연속 <b id="stk">${streak}</b>번 정답</p><b class="qn">최고 ${Math.max(best('hilo'), streak)}</b></div>
          <h2 class="qq" id="hq" tabindex="-1">둘 중 더 <em>비싼</em> 물건은?</h2>
          <div class="pair in" id="hp">${[A, B].map((x, k) => chw(x, k, '???원', 1)).join('<span class="vs" aria-hidden="true">VS</span>')}</div>
          <div id="hres" aria-live="polite"></div>${NOTE}`;
        $('hq').focus({ preventScroll: true }); top();
        $('hp').onclick = e => {
          const b = e.target.closest('.ch'); if (!b || busy) return; busy = true; $('hp').classList.remove('in');
          const k = +b.dataset.k, win = pairs[i][k].price > pairs[i][1 - k].price;
          seen.push(A, B);
          $('hp').querySelectorAll('.ch').forEach((c, j) => { c.disabled = true; c.querySelector('.hp').textContent = won(pairs[i][j].price); c.classList.add(pairs[i][j].price > pairs[i][1 - j].price ? 'win' : 'lose'); if (j === k && !win) c.classList.add('bad') });
          $('hp').querySelectorAll('.buy.later').forEach(a => a.classList.remove('later'));
          if (win) {
            streak++; $('stk').textContent = streak; best('hilo', streak);
            $('hres').innerHTML = `<p class="hok cute">정답! ${streak}연속 🎉</p>`;
            setTimeout(() => { i++; i < pairs.length ? round() : end(true) }, wait(1100));
          } else {
            $('hres').innerHTML = `<p class="hno cute">땡! 더 비싼 건 ${esc(pairs[i][1 - k].need)}였어요</p><button class="btn pri wide" type="button" id="hend">결과 보기</button>`;
            $('hend').onclick = () => end(false); $('hend').focus({ preventScroll: true });
          }
        };
      }
      function end(perfect) {
        best('hilo', streak);
        const [gr, t] = grade(streak, [[15, 'S', '가격 감별사'], [10, 'A', '최저가 사냥꾼'], [6, 'B', '눈썰미 좋은 쇼퍼'], [3, 'C', '감 잡는 중'], [0, 'D', '다음 판은 다를 거예요']]);
        const uniq = [...new Set(seen)].slice(-6).reverse();
        endScreen(g, {
          big: streak + '연속', title: `${gr}등급 · ${t}`, desc: perfect ? `준비된 ${pairs.length}문제를 모두 맞혔어요. 완벽!` : `${streak}번 연속으로 비싼 쪽을 맞혔어요. 내 최고 기록은 ${best('hilo')}연속.`,
          q: `g=hilo&s=${seed}&sc=${streak}`, shareText: `더 비싼 건? ${streak}연속 정답! 같은 문제로 이겨 봐`,
          cardsTitle: '마지막에 나온 물건', cards: uniq, again: () => { location.hash = 'g=hilo'; }
        });
      }
      round();
    }));
  }

  /* ================= 3. 물건 월드컵 ================= */
  const AGES = [20, 30, 40, 50, 60, 70];
  function cupFilter(all, c) {
    const m = /^(\d0)?([FM])?$/.exec(c || ''); const age = m && m[1] || '', gd = m && m[2] || '';
    return all.filter(x => x.tags.some(t => (!age || t.startsWith(age)) && (!gd || t.length === 2 || t.endsWith(gd))));
  }
  const cupLabel = c => { const m = /^(\d0)?([FM])?$/.exec(c || '') || []; return [m[1] ? m[1] + '대' : '', m[2] ? { F: '여성', M: '남성' }[m[2]] : ''].filter(Boolean).join(' ') || '전체' };
  function cup(P) {
    const g = G('cup');
    let c = /^(\d0)?([FM])?$/.test(P.get('c') || '') ? P.get('c') || '' : '';
    const w = P.get('w');
    pool().then(all => {
      const seed0 = P.get('s');
      let friendWin = '';
      if (okSeed(seed0) && /^\d{1,2}$/.test(w || '')) {
        const list = pickN(cupFilter(all, c), 16, rng(seed0 + ':cup:' + c)); const x = list[+w];
        if (x) friendWin = `<div class="fbox fwin">${thumb(x, 56)}<span>친구의 최애템은 <b>${esc(x.need)}</b>! 같은 16강으로 나는 뭘 고를까요? ${buy(x)}</span></div>`;
      }
      const chips = () => `<div class="chips" id="cage" role="group" aria-label="나이대"><span>나이대</span>${['', ...AGES].map(a => `<button type="button" class="chip" data-a="${a}" aria-pressed="${(c.match(/^\d0/) || [''])[0] === String(a)}">${a ? a + '대' : '전체'}</button>`).join('')}</div>
        <div class="chips" id="cgen" role="group" aria-label="성별"><span>성별</span>${[['', '전체'], ['F', '여성'], ['M', '남성']].map(([k, n]) => `<button type="button" class="chip" data-g="${k}" aria-pressed="${(c.match(/[FM]$/) || [''])[0] === k}">${n}</button>`).join('')}</div>`;
      intro(g, P, (friendWin ? friendWin : '') + `<div id="cchips">${chips()}</div>`, seed => start(seed));
      const wire = () => {
        $('cage').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; c = b.dataset.a + (c.match(/[FM]$/) || [''])[0]; $('cchips').innerHTML = chips(); wire() };
        $('cgen').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; c = (c.match(/^\d0/) || [''])[0] + b.dataset.g; $('cchips').innerHTML = chips(); wire() };
      };
      wire();
      function start(seed) {
        const list = pickN(cupFilter(all, c), 16, rng(seed + ':cup:' + c));
        if (list.length < 16) { alertBox('이 조건에는 물건이 16개가 안 돼요. 다른 조건을 골라 주세요.'); return }
        setHash(`g=cup&s=${seed}${c ? '&c=' + c : ''}`);
        let cur = list.map((x, k) => ({ x, k })), next = [], m = 0, busy = false; const semis = [], log = [];
        const RN = { 16: '16강', 8: '8강', 4: '4강', 2: '결승' };
        function round() {
          const A = cur[m * 2], B = cur[m * 2 + 1], n = cur.length; busy = false;
          if (cur[m * 2 + 2]) preload([cur[m * 2 + 2].x, cur[m * 2 + 3].x]);
          $('gm').innerHTML = `<div class="qtop"><a class="btn sec sm" href="#g">← 그만</a><div class="prog" role="progressbar" aria-label="진행" aria-valuemin="0" aria-valuemax="15" aria-valuenow="${log.length}"><span style="width:${log.length / 15 * 100}%"></span></div><b class="qn">${RN[n]} ${n > 2 ? (m + 1) + '/' + (n / 2) : ''}</b></div>
            <h2 class="qq" id="cq" tabindex="-1">${n === 2 ? '대망의 결승! 최애템은?' : '더 갖고 싶은 쪽은?'}<small class="cl">${cupLabel(c)}</small></h2>
            <div class="pair in" id="cp">${[A, B].map((o, k) => chw(o.x, k, won(o.x.price))).join('<span class="vs" aria-hidden="true">VS</span>')}</div>
            <p class="hint c">더 끌리는 쪽을 누르면 다음 대결로 넘어가요</p>${NOTE}`;
          $('cq').focus({ preventScroll: true }); top();
          $('cp').onclick = e => {
            const b = e.target.closest('.ch'); if (!b || busy) return; busy = true; $('cp').classList.remove('in');
            b.classList.add('win'); $('cp').querySelectorAll('.ch').forEach(o => { if (o !== b) o.classList.add('lose') });
            const k = +b.dataset.k, win = k ? B : A, lose = k ? A : B; next.push(win); log.push([win, lose]);
            if (n === 4) semis.push(lose);
            setTimeout(() => {
              m++;
              if (m * 2 >= cur.length) { if (next.length === 1) return end(next[0], lose); cur = next; next = []; m = 0 }
              round();
            }, wait(380));
          };
        }
        function end(champ, runner) {
          endScreen(g, {
            big: '최애템', title: champ.x.need, desc: `${cupLabel(c)} 16강에서 15번의 대결 끝에 고른 나의 최애템이에요.`,
            body: `<div class="champ">${pic(champ.x, SZ.mid)}<div><p class="rk">우승</p><b>${esc(champ.x.name)}</b><p class="pr">${won(champ.x.price)} <small>(조사 시점)</small> ${buy(champ.x)}</p><p class="rk">준우승 · ${esc(runner.x.need)}</p></div></div>`,
            q: `g=cup&s=${seed}${c ? '&c=' + c : ''}&w=${champ.k}`, shareText: `물건 월드컵 내 최애템은 ${champ.x.need}! 너는 뭐 골라?`,
            cardsTitle: '우승 · 준우승 · 4강', cards: [champ.x, runner.x, ...semis.map(o => o.x)], again: () => { location.hash = 'g=cup' + (c ? '&c=' + c : ''); }
          });
        }
        round();
      }
    });
  }
  function alertBox(t) { const el = document.createElement('p'); el.className = 'fbox'; el.textContent = t; const cta = $('gm').querySelector('.cta'); cta && cta.before(el) }

  /* ================= 4. 10만원 장바구니 ================= */
  const BUDGET = 100000;
  const hearts = x => Math.max(1, Math.min(5, 1 + Math.round(Math.log10((x.rev || 0) + 1) * 0.8) + (x.rating >= 4.7 ? 1 : 0)));
  function budget(P) {
    const g = G('budget');
    intro(g, P, '', seed => pool().then(all => {
      setHash('g=budget&s=' + seed);
      const shelf = pickN(all.filter(x => x.price >= 3000 && x.price <= 60000), 12, rng(seed + ':budget'));
      preload(shelf, SZ.feed);
      const on = new Set();
      // 최고 조합(12개 → 4096가지 전부 따져 봄)
      const score = set => { let h = 0, sp = 0; set.forEach(k => { h += hearts(shelf[k]) * 10; sp += shelf[k].price }); return sp > BUDGET ? -1 : h + Math.round(sp / BUDGET * 30) };
      let bestS = 0, bestSet = [];
      for (let mask = 1; mask < 1 << shelf.length; mask++) { const s = []; for (let k = 0; k < shelf.length; k++) if (mask >> k & 1) s.push(k); const v = score(s); if (v > bestS) { bestS = v; bestSet = s } }
      const spent = () => [...on].reduce((a, k) => a + shelf[k].price, 0);
      function draw() {
        const sp = spent(), left = BUDGET - sp;
        $('gm').innerHTML = `<div class="qtop"><a class="btn sec sm" href="#g">← 그만</a><p class="streak">예산 <b>${won(BUDGET)}</b></p></div>
          <h2 class="qq" id="bq" tabindex="-1">10만원으로 뭘 담을까요?</h2>
          <p class="hint">♥ 하트는 리뷰가 많고 평이 좋을수록 커요. 다시 누르면 빼요.</p>
          <ul class="shelf" id="shelf">${shelf.map((x, k) => { const sel = on.has(k), dis = !sel && x.price > left; return `<li><button type="button" class="sh" data-k="${k}" aria-pressed="${sel}" ${dis ? 'disabled' : ''}>${pic(x, SZ.feed)}<span class="t"><b>${esc(x.need)}</b><small>${esc(x.name)}</small><span class="row2"><span class="p">${won(x.price)}</span><span class="ht" aria-label="하트 ${hearts(x)}개">${'♥'.repeat(hearts(x))}</span></span></span><span class="tick" aria-hidden="true">${sel ? '담음' : dis ? '예산 초과' : '+ 담기'}</span></button>${buy(x)}</li>` }).join('')}</ul>
          ${NOTE}
          <div class="bbar" role="region" aria-label="장바구니"><div class="bin"><span>남은 돈 <b id="left">${won(left) || '0원'}</b></span><span>${on.size}개 · 쓴 돈 ${won(sp) || '0원'}</span></div><div class="prog"><span style="width:${sp / BUDGET * 100}%"></span></div><button class="btn pri wide" type="button" id="bgo" ${on.size ? '' : 'disabled'}>계산하기</button></div>`;
        $('shelf').onclick = e => { const b = e.target.closest('.sh'); if (!b || b.disabled) return; const k = +b.dataset.k; on.has(k) ? on.delete(k) : on.add(k); const y = scrollY; draw(); window.scrollTo({ top: y }); const nb = $('shelf').querySelector(`[data-k="${k}"]`); nb && nb.focus({ preventScroll: true }); nb && !RM && nb.classList.add('pop') };
        $('bgo').onclick = end;
      }
      function end() {
        const mine = [...on], s = score(mine), pct = Math.round(s / bestS * 100), sp = spent(); best('budget', s);
        const [gr, t] = grade(pct, [[100, 'S', '장바구니 천재'], [90, 'A', '알뜰 살림 고수'], [75, 'B', '실속파 쇼퍼'], [55, 'C', '충동구매 조금'], [0, 'D', '다음엔 하트를 봐요']]);
        const same = bestSet.length === mine.length && bestSet.every(k => on.has(k));
        endScreen(g, {
          big: s + '점', title: `${gr}등급 · ${t}`, desc: `${mine.length}개 담고 ${won(sp)} 썼어요(남은 돈 ${won(BUDGET - sp) || '0원'}). 최고 조합 ${bestS}점의 ${pct}%예요.`,
          body: `<p class="rk">점수 = 하트 × 10 + 예산 사용률 보너스(최대 30)</p>${same ? '<p class="fbox">최고 조합과 똑같이 담았어요! 👑</p>' : `<div class="bcmp"><div><p class="rk">내 장바구니</p><div class="mine">${mine.map(k => thumb(shelf[k])).join('')}</div></div><div><p class="rk">최고 조합 ${bestS}점</p><div class="mine">${bestSet.map(k => thumb(shelf[k])).join('')}</div></div></div>`}`,
          q: `g=budget&s=${seed}&sc=${s}`, shareText: `10만원 장바구니 ${s}점(${gr}등급)! 같은 진열대로 도전해 봐`,
          cardsTitle: '내가 담은 물건', cards: mine.map(k => shelf[k]), again: () => { location.hash = 'g=budget'; }
        });
      }
      draw(); $('bq').focus({ preventScroll: true }); top();
    }));
  }

  /* ---------- 라우팅 ---------- */
  const RUN = { price, hilo, cup, budget };
  function route(h) {
    const P = new URLSearchParams(h);
    const id = P.get('g');
    if (!id || !RUN[id]) return hub();
    RUN[id](P);
  }
  window.PPGames = { route, _t: { rng, shuffle, pickN, pool, cupFilter, pts, toP, toV, hearts } };

  /* ---------- 스타일(게임 화면에서만) ---------- */
  const css = `
#gm{max-width:880px;margin:0 auto;padding-top:6px}
#gm h1{margin-top:8px}
.ghub{list-style:none;margin:0 0 6px;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.ghub.sm{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.gtile{display:flex;gap:14px;align-items:center;padding:14px;border-radius:26px;background:var(--card);text-decoration:none;box-shadow:0 6px 0 var(--rule),0 16px 26px -18px rgba(120,60,100,.5);transition:transform .28s var(--squish);min-height:96px}
.gtile:hover{transform:translateY(-4px) rotate(-.8deg)}.gtile:active{transform:scale(.96)}
.gtile svg{width:76px;height:76px;flex:none}
.gtile b{display:block;font-size:22px;line-height:1.2}
.gtile small{display:block;color:var(--mute);font-size:13px;line-height:1.35;margin-top:2px}
.gtile i{display:inline-block;font-style:normal;font-size:12px;font-weight:800;color:var(--c-deep);background:var(--c-soft);border-radius:99px;padding:2px 9px;margin-top:6px}
.ghub.sm .gtile{flex-direction:column;text-align:center;gap:6px;padding:12px 8px}.ghub.sm .gtile svg{width:56px;height:56px}.ghub.sm .gtile b{font-size:17px}
.gnote{font-size:12px;color:var(--mute);margin:14px 0 0}
.gbar{margin-bottom:6px}
.gintro{display:flex;gap:18px;align-items:center}
.gintro svg{width:clamp(88px,16vw,128px);height:auto;flex:none;animation:hop 2.4s ease-in-out infinite}
.gintro .lede{margin-bottom:6px}
.fbox{background:var(--lem);border-radius:18px;padding:10px 14px;font-size:14px;margin:12px 0}
.fwin{display:flex;gap:10px;align-items:center}.fwin a{flex:none}.fwin .buy{display:inline-flex;min-height:28px;padding:2px 8px}.fwin img{background:#fff;border-radius:12px;padding:3px;object-fit:contain;flex:none}
.btn.wide{width:100%;justify-content:center;min-height:54px;font-size:17px;margin-top:12px}
.qtop .streak{flex:1;margin:0;font-size:15px}
.qq em{font-style:normal;color:var(--c)}
.qq .cl{display:inline-block;font-size:13px;vertical-align:middle;margin-left:8px;background:var(--sky);color:#2b5fae;border-radius:99px;padding:2px 10px;font-family:Figtree,sans-serif;font-weight:800}
.pgame{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:22px;margin-top:16px;align-items:start}
.pimg .im{display:block;aspect-ratio:1/1;background:#fff;border-radius:26px;position:relative;box-shadow:0 6px 0 var(--rule),0 16px 26px -18px rgba(120,60,100,.5)}
.pimg .im img{position:absolute;inset:7%;width:86%;height:86%;object-fit:contain}
.pimg.in{animation:rise .42s var(--squish) both}
.pneed{display:inline-block;margin:0;font-size:13px;font-weight:800;color:var(--c-deep);background:var(--c-soft);padding:3px 11px;border-radius:99px}
.pname{font-size:clamp(17px,2.2vw,20px);line-height:1.35;margin:8px 0 14px;font-weight:800;outline:none}
.plab{font-family:Jua,Figtree,sans-serif;font-size:20px;display:block;margin-bottom:8px}
.pinrow{display:flex;gap:8px;align-items:center}
.pm{width:54px;min-width:54px;height:54px;justify-content:center;font-size:24px;padding:0}
.pinw{flex:1;display:flex;align-items:center;background:var(--card);border:3px solid var(--rule);border-radius:18px;padding:0 14px;min-height:58px}
.pinw:focus-within{border-color:var(--c)}
.pinw input{flex:1;width:100%;border:0;background:none;font:800 24px/1 Figtree,sans-serif;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;outline:none}
.pinw span{font-weight:800;margin-left:6px}
.psl{width:100%;margin:18px 0 2px;height:34px;accent-color:var(--c);touch-action:pan-y}
.psl::-webkit-slider-thumb{width:30px;height:30px}
.pscale{position:relative;height:16px;font-size:11px;color:var(--mute);margin:0 15px}.pscale span{position:absolute;transform:translateX(-50%);white-space:nowrap}.pscale span:first-child{transform:none}
.reveal{margin-top:14px;padding:14px 16px;border-radius:22px;background:var(--mint);animation:rise .4s var(--squish) both}
.reveal p{margin:0}.real{font-family:Jua,Figtree,sans-serif;font-weight:400;font-size:30px;display:inline-block;font-variant-numeric:tabular-nums}
.real.pop{animation:pop .4s var(--squish)}
.rmeta{font-size:14px;color:var(--mute);margin-top:2px!important}.plus{color:var(--c-deep);font-size:17px}
.rmsg{font-size:19px;margin-top:4px!important}
.rlist{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:6px;position:relative;z-index:1}
.rlist li{display:flex;align-items:center;gap:10px;background:color-mix(in srgb,var(--card) 72%,transparent);border-radius:16px;padding:6px 12px 6px 6px;font-size:14px}
.rlist img{background:#fff;border-radius:10px;object-fit:contain;padding:2px;flex:none}
.rlist span{flex:1}.rlist small{display:block;color:var(--mute);font-size:12px}
.rlist b{font-family:Jua,Figtree,sans-serif;font-weight:400;font-size:18px;color:color-mix(in srgb,var(--tc) 80%,var(--ink))}
.hok,.hno{font-size:22px;text-align:center;margin:14px 0 0}.hok{color:#178a5e}.hno{color:var(--c-deep)}
.ch:disabled{cursor:default}.ch.lose.bad{opacity:.5;border-color:#e0607e}
.champ{display:flex;gap:14px;align-items:center;margin-top:14px;position:relative;z-index:1;background:color-mix(in srgb,var(--card) 72%,transparent);border-radius:22px;padding:10px}
.champ .im{width:120px;height:120px;flex:none;background:#fff;border-radius:18px;position:relative;display:block}
.champ .im img{position:absolute;inset:8%;width:84%;height:84%;object-fit:contain}
.champ b{display:block;font-size:15px;line-height:1.35}.champ .pr{margin:4px 0;font-size:17px}.champ .pr small{font-size:11px;color:var(--mute);font-weight:400}
.rbuy{margin:2px 0 0!important}.rbuy .buy{padding-left:0}
.rlist small .buy{min-height:24px;padding:0 4px;font-size:11.5px}.rlist a:first-child{flex:none}
.champ .pr .buy{vertical-align:middle;min-height:26px;padding:2px 8px}
.shelf li{display:flex;flex-direction:column}.shelf .sh{flex:1;height:auto}
.shelf{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.sh{width:100%;height:100%;border:3px solid transparent;background:var(--card);border-radius:22px;padding:0;cursor:pointer;text-align:left;display:flex;flex-direction:column;overflow:hidden;position:relative;box-shadow:0 5px 0 var(--rule);transition:transform .25s var(--squish),border-color .15s,opacity .2s;touch-action:manipulation}
.sh:not(:disabled):hover{border-color:var(--c);transform:translateY(-3px)}
.sh:active{transform:scale(.95)}
.sh[aria-pressed=true]{border-color:var(--c);background:color-mix(in srgb,var(--c) 10%,var(--card))}
.sh:disabled{opacity:.45;cursor:not-allowed}
.sh .im{display:block;aspect-ratio:1/1;background:#fff;margin:6px 6px 0;border-radius:16px;position:relative}
.sh .im img{position:absolute;inset:8%;width:84%;height:84%;object-fit:contain}
.sh .t{padding:6px 10px 34px;display:flex;flex-direction:column;gap:1px}
.sh b{font-size:14px;line-height:1.25}
.sh small{font-size:11.5px;color:var(--mute);line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.row2{display:flex;justify-content:space-between;align-items:center;gap:4px;margin-top:3px}
.sh .p{font-weight:800;font-size:14px;font-variant-numeric:tabular-nums}
.ht{color:#ff6f9c;font-size:12px;letter-spacing:-1px;white-space:nowrap}
.tick{position:absolute;left:8px;right:8px;bottom:7px;text-align:center;font-size:12px;font-weight:800;border-radius:99px;padding:3px 0;background:var(--chip);color:var(--mute)}
.sh[aria-pressed=true] .tick{background:var(--c);color:var(--on-c)}
.sh.pop{animation:pop .4s var(--squish)}
.bbar{position:sticky;bottom:0;margin:14px calc(-1*max(4vw,16px)) 0;padding:10px max(4vw,16px) calc(10px + env(safe-area-inset-bottom,0px));background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(8px);border-top:2px solid var(--rule);z-index:5}
.bin{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:13px;color:var(--mute);margin-bottom:6px;flex-wrap:wrap}
.bin b{font-family:Jua,Figtree,sans-serif;font-weight:400;font-size:24px;color:var(--ink);font-variant-numeric:tabular-nums}
.bbar .btn.wide{margin-top:8px}
.bcmp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;position:relative;z-index:1;margin-top:8px}.bcmp .mine{margin-top:4px}
.gend .rk{position:relative;z-index:1}
.lnk{word-break:break-all;user-select:all}
@media(max-width:760px){.pgame{grid-template-columns:minmax(0,1fr);gap:12px;margin-top:10px}.pimg .im{max-width:min(36vw,150px);margin:0 auto}.pname{margin:6px 0 10px}.plab{font-size:18px}.psl{margin-top:12px}.shelf{grid-template-columns:repeat(2,minmax(0,1fr))}.ghub.sm{grid-template-columns:minmax(0,1fr)}.ghub.sm .gtile{flex-direction:row;text-align:left}}
@media(max-width:560px){.ghub{grid-template-columns:minmax(0,1fr)}.gtile svg{width:64px;height:64px}.gintro{gap:12px}.bcmp{grid-template-columns:minmax(0,1fr)}.champ .im{width:92px;height:92px}}
@media(prefers-reduced-motion:reduce){.gintro svg,.real.pop,.sh.pop,.reveal,.pimg.in{animation:none!important}}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
