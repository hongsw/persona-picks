/* 배경 3D 크리터 — 오리지널 캐릭터(동글동글 토이 느낌) 4~5마리가 화면 뒤를 돌아다닌다.
   index.html이 첫 화면을 다 그린 뒤(load + idle) 동적 import로 불러온다.
   - devicePixelRatio 상한 1.5, 느리면 1까지 자동 하향
   - 탭 숨김 / 캔버스가 화면 밖이면 정지
   - WebGL 실패 시 아무것도 하지 않음(정적 SVG가 그대로 남음) */
import * as THREE from 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js';

export function start(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: (devicePixelRatio || 1) < 2, powerPreference: 'low-power' });
  } catch (e) { return false; }
  if (!renderer.getContext()) return false;
  let dprCap = Math.min(devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dprCap);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 9.5, 14);
  camera.lookAt(0, 0, -1.5);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffd9e6, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(3, 8, 6);
  scene.add(sun);

  // 4단 툰 그라데이션 — 장난감 같은 면 느낌
  const g = new Uint8Array([90, 160, 220, 255]);
  const grad = new THREE.DataTexture(g, g.length, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  const M = {};
  const mat = c => M[c] || (M[c] = new THREE.MeshToonMaterial({ color: c, gradientMap: grad }));
  const ink = new THREE.MeshBasicMaterial({ color: 0x3a2e3f });
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x5a3a55, transparent: true, opacity: 0.16, depthWrite: false });

  const SPH = new THREE.IcosahedronGeometry(1, 2);   // 로우폴리 몸통
  const BALL = new THREE.SphereGeometry(1, 10, 8);
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const RING = new THREE.TorusGeometry(0.5, 0.07, 6, 14, Math.PI);
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 10);
  const DISC = new THREE.CircleGeometry(1, 20);

  function part(geo, m, s, p, parent) {
    const o = new THREE.Mesh(geo, m);
    if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s);
    o.position.set(...p); parent.add(o); return o;
  }

  // 캐릭터 1마리 = 둥근 몸 + 눈·볼 + 발 2 + 팔 2 + 머리 장식 + 쇼핑 소품
  function critter(o) {
    const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
    root.add(body);
    const sh = part(DISC, shadowMat, [0.85, 0.85, 1], [0, 0.01, 0], root); sh.rotation.x = -Math.PI / 2;
    part(SPH, mat(o.color), [0.95, 0.85, 0.9], [0, 0.95, 0], body);
    body.add(head); head.position.set(0, 0.95, 0);
    // 얼굴(+z 방향이 앞)
    part(BALL, ink, 0.11, [-0.3, 0.12, 0.8], head); part(BALL, ink, 0.11, [0.3, 0.12, 0.8], head);
    part(BALL, shine, 0.035, [-0.27, 0.16, 0.9], head); part(BALL, shine, 0.035, [0.33, 0.16, 0.9], head);
    part(BALL, mat(0xff9fb8), [0.13, 0.08, 0.05], [-0.52, -0.08, 0.68], head);
    part(BALL, mat(0xff9fb8), [0.13, 0.08, 0.05], [0.52, -0.08, 0.68], head);
    part(BALL, ink, [0.07, 0.035, 0.03], [0, -0.04, 0.86], head);
    // 머리 장식
    if (o.top === 'ears') { part(BALL, mat(o.color), [0.2, 0.32, 0.16], [-0.45, 0.78, 0], head).rotation.z = 0.3; part(BALL, mat(o.color), [0.2, 0.32, 0.16], [0.45, 0.78, 0], head).rotation.z = -0.3; }
    if (o.top === 'sprout') { part(CYL, mat(0x5fb36b), [0.04, 0.3, 0.04], [0, 0.88, 0], head); part(BALL, mat(0x7fd08a), [0.22, 0.07, 0.12], [0.16, 1.04, 0], head).rotation.z = 0.4; part(BALL, mat(0x7fd08a), [0.2, 0.06, 0.11], [-0.14, 0.98, 0], head).rotation.z = -0.4; }
    if (o.top === 'tuft') { for (let i = -1; i <= 1; i++) part(BALL, mat(o.color), [0.12, 0.26, 0.12], [i * 0.14, 0.86, 0], head).rotation.z = -i * 0.4; }
    if (o.top === 'cap') { part(BALL, mat(o.accent), [0.7, 0.32, 0.7], [0, 0.62, 0], head); part(BALL, mat(o.accent), [0.42, 0.06, 0.42], [0, 0.5, 0.55], head); part(BALL, mat(0xffffff), 0.11, [0, 0.95, 0], head); }
    if (o.top === 'antenna') { part(CYL, ink, [0.025, 0.4, 0.025], [0, 0.98, 0], head); part(BALL, mat(o.accent), 0.13, [0, 1.22, 0], head); }
    // 발·팔
    const fl = part(BALL, mat(o.dark), [0.26, 0.16, 0.32], [-0.38, 0.12, 0.06], root);
    const fr = part(BALL, mat(o.dark), [0.26, 0.16, 0.32], [0.38, 0.12, 0.06], root);
    const al = part(BALL, mat(o.color), [0.17, 0.26, 0.17], [-0.92, 0.95, 0.15], body);
    const ar = part(BALL, mat(o.color), [0.17, 0.26, 0.17], [0.92, 0.95, 0.15], body);
    // 소품
    const prop = new THREE.Group(); body.add(prop);
    if (o.prop === 'bag') { prop.position.set(1.05, 0.55, 0.25); part(BOX, mat(o.accent), [0.52, 0.6, 0.26], [0, 0, 0], prop); const h = part(RING, ink, 0.4, [0, 0.3, 0], prop); h.scale.set(0.4, 0.5, 0.4); part(BOX, mat(0xffffff), [0.2, 0.2, 0.27], [0, -0.02, 0], prop); ar.position.set(0.9, 0.85, 0.25); }
    if (o.prop === 'parcel') { prop.position.set(0, 1.0, 0.95); part(BOX, mat(0xe8b77e), [0.95, 0.62, 0.62], [0, 0, 0], prop); part(BOX, mat(0xc98f55), [0.17, 0.63, 0.63], [0, 0, 0], prop); al.position.set(-0.62, 1.0, 0.85); ar.position.set(0.62, 1.0, 0.85); }
    if (o.prop === 'cart') { prop.position.set(0, 0.6, 1.2); part(BOX, mat(o.accent), [1.1, 0.55, 0.7], [0, 0.1, 0], prop); part(BOX, mat(0xffffff), [0.95, 0.06, 0.55], [0, 0.39, 0], prop); part(BOX, mat(0xffe08a), [0.3, 0.3, 0.3], [-0.2, 0.45, 0], prop); part(BALL, mat(0x9fe3c4), 0.18, [0.25, 0.48, 0.05], prop);
      for (const x of [-0.42, 0.42]) for (const z of [-0.25, 0.25]) { const w = part(CYL, ink, [0.09, 0.06, 0.09], [x, -0.5, z], prop); w.rotation.z = Math.PI / 2; }
      part(CYL, ink, [0.03, 0.55, 0.03], [-0.5, -0.25, -0.33], prop).rotation.x = 0.3; part(CYL, ink, [0.03, 0.55, 0.03], [0.5, -0.25, -0.33], prop).rotation.x = 0.3;
      al.position.set(-0.55, 0.75, 0.75); ar.position.set(0.55, 0.75, 0.75); }
    if (o.prop === 'gift') { prop.position.set(-1.05, 0.6, 0.2); part(BOX, mat(o.accent), [0.5, 0.5, 0.5], [0, 0, 0], prop); part(BOX, mat(0xffffff), [0.12, 0.52, 0.52], [0, 0, 0], prop); part(BOX, mat(0xffffff), [0.52, 0.12, 0.52], [0, 0, 0], prop); part(BALL, mat(0xffffff), [0.14, 0.1, 0.1], [-0.09, 0.3, 0], prop); part(BALL, mat(0xffffff), [0.14, 0.1, 0.1], [0.09, 0.3, 0], prop); al.position.set(-0.85, 0.8, 0.2); }
    if (o.prop === 'tag') { prop.position.set(0.95, 1.55, 0.1); part(CYL, ink, [0.02, 0.9, 0.02], [0, -0.35, 0], prop); const t = part(BOX, mat(o.accent), [0.55, 0.38, 0.06], [0, 0.22, 0], prop); t.rotation.z = 0.2; part(BALL, mat(0xffffff), 0.06, [-0.17, 0.3, 0.04], prop); ar.position.set(0.88, 1.05, 0.15); }
    root.scale.setScalar(o.size);
    return { root, body, head, fl, fr, al, ar, prop, o };
  }

  const KIT = [
    { color: 0xffb3c7, dark: 0xf08aa8, accent: 0x8fd3ff, top: 'ears', prop: 'bag' },
    { color: 0xa8e6cf, dark: 0x7cc9ab, accent: 0xffd0e0, top: 'sprout', prop: 'cart' },
    { color: 0xffe28a, dark: 0xf2c55c, accent: 0xff9fb8, top: 'tuft', prop: 'parcel' },
    { color: 0xc9b6ff, dark: 0xa48eef, accent: 0xff8fab, top: 'cap', prop: 'gift' },
    { color: 0x9fd8ff, dark: 0x74bbea, accent: 0xffcf6e, top: 'antenna', prop: 'tag' },
  ];
  const crew = [];
  const bounds = { x: 6, zn: -7, zf: 3.4 };

  function layout() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 좁은 화면은 시야를 넓혀 캐릭터를 작게
    camera.fov = w < 600 ? 44 : 32;
    camera.updateProjectionMatrix();
    // 화면에 보이는 바닥 폭을 대략 계산해 걸어 다닐 범위로
    const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * 14;
    bounds.x = Math.max(2.2, Math.min(halfW * 0.82, 9));
    const n = w < 600 ? 4 : 5;
    while (crew.length < n) addCritter(crew.length);
    crew.forEach((c, i) => { c.root.visible = i < n; });
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pickTarget(c) { c.tx = rnd(-bounds.x, bounds.x); c.tz = rnd(bounds.zn, bounds.zf); }
  function addCritter(i) {
    const k = KIT[i % KIT.length];
    const c = critter({ ...k, size: 0.62 });
    c.root.position.set(rnd(-bounds.x, bounds.x), 0, rnd(bounds.zn, bounds.zf));
    c.root.rotation.y = rnd(0, Math.PI * 2);
    c.speed = rnd(0.9, 1.3); c.phase = rnd(0, 6); c.wait = rnd(0, 2); c.mode = 'walk'; c.look = 0;
    pickTarget(c);
    scene.add(c.root); crew.push(c);
  }

  const tmp = new THREE.Vector2();
  function step(c, dt, t) {
    const p = c.root.position;
    if (c.mode === 'walk') {
      tmp.set(c.tx - p.x, c.tz - p.z);
      const d = tmp.length();
      if (d < 0.25) { c.mode = 'look'; c.wait = rnd(1.2, 3.2); c.look = 0; }
      else {
        tmp.normalize();
        const want = Math.atan2(tmp.x, tmp.y);
        let dr = want - c.root.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
        c.root.rotation.y += dr * Math.min(1, dt * 5);
        const sp = c.speed * dt * (Math.abs(dr) > 1.2 ? 0.3 : 1);
        p.x += tmp.x * sp; p.z += tmp.y * sp;
      }
    } else {
      c.wait -= dt; c.look += dt;
      if (c.wait <= 0) { c.mode = 'walk'; pickTarget(c); }
    }
    // 피하기: 서로 너무 가까우면 살짝 밀어냄
    for (const o of crew) if (o !== c && o.root.visible) {
      const dx = p.x - o.root.position.x, dz = p.z - o.root.position.z, d2 = dx * dx + dz * dz;
      if (d2 < 1.4 && d2 > 1e-4) { const f = (1.4 - d2) * dt; p.x += dx * f; p.z += dz * f; }
    }
    const walking = c.mode === 'walk', ph = t * 9 * c.speed + c.phase;
    const hop = walking ? Math.abs(Math.sin(ph)) * 0.32 : Math.abs(Math.sin(t * 3 + c.phase)) * 0.04;
    c.body.position.y = hop;
    const squish = walking ? 1 + Math.cos(ph * 2) * 0.05 : 1 + Math.sin(t * 2.2 + c.phase) * 0.025;
    c.body.scale.set(1 / Math.sqrt(squish), squish, 1 / Math.sqrt(squish));
    c.body.rotation.z = walking ? Math.sin(ph) * 0.09 : 0;
    c.fl.position.z = 0.06 + (walking ? Math.sin(ph) * 0.22 : 0);
    c.fr.position.z = 0.06 - (walking ? Math.sin(ph) * 0.22 : 0);
    c.al.rotation.x = walking ? Math.sin(ph) * 0.5 : 0;
    c.ar.rotation.x = walking ? -Math.sin(ph) * 0.5 : Math.sin(t * 6) * 0.1;
    // 두리번
    c.head.rotation.y = walking ? Math.sin(t * 1.3 + c.phase) * 0.12 : Math.sin(c.look * 2.4) * 0.65;
    c.head.rotation.z = walking ? 0 : Math.sin(c.look * 1.2) * 0.08;
    // 바깥으로 나가지 않게
    p.x = Math.max(-bounds.x, Math.min(bounds.x, p.x)); p.z = Math.max(bounds.zn, Math.min(bounds.zf, p.z));
  }

  let running = false, visible = true, raf = 0, last = 0, t = 0, slow = 0, frames = 0, acc = 0;
  const stats = { fps: 0, dpr: dprCap, frames: 0 };
  window.__bg3d = stats;
  function frame(now) {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
    for (const c of crew) if (c.root.visible) step(c, dt, t);
    // 얕은 거리 순으로 그려지게(투명 그림자 겹침 방지는 depthWrite false로 충분)
    renderer.render(scene, camera);
    frames++; acc += dt; stats.frames++;
    if (acc >= 1) {
      stats.fps = Math.round(frames / acc);
      // 2초 연속 45fps 미만이면 해상도 낮춤
      if (stats.fps < 45 && dprCap > 1) { if (++slow >= 2) { dprCap = Math.max(1, dprCap - 0.25); renderer.setPixelRatio(dprCap); layout(); stats.dpr = dprCap; slow = 0; } } else slow = 0;
      frames = 0; acc = 0;
    }
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    const on = visible && document.visibilityState === 'visible';
    if (on && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    if (!on && running) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    stats.running = running;
  }
  document.addEventListener('visibilitychange', sync);
  // 도중에 '동작 줄이기'를 켜면 멈추고 정적 그림으로
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const onRm = () => { if (rm.matches) { visible = false; sync(); document.documentElement.classList.remove('has3d'); } };
  rm.addEventListener ? rm.addEventListener('change', onRm) : rm.addListener(onRm);
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; sync(); }).observe(canvas);
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 120); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; document.documentElement.classList.remove('has3d'); });

  layout();
  renderer.render(scene, camera);
  sync();
  return true;
}
