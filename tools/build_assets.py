# 배포 전 자산 빌드: (1) pimg/*.jpg → pimg/w1/ 에 WebP 2종(≤240·≤480px) + JPEG 폴백(≤480px)
#                   (2) index.html 의 core.js·games.js·bg3d.js·mbti-data.json·data.json 참조에 ?v=<내용 해시> 찍기
# 사용: python3 tools/build_assets.py          # 새·바뀐 이미지만 변환하고 버전 찍기
#       python3 tools/build_assets.py --check  # 변환 누락·버전 불일치면 종료코드 1 (배포 전 점검)
# 이미지 인코딩 설정을 바꾸면 IMGV(w1→w2)를 올리고 index.html 의 IMGV 도 같이 바꾼다(_headers 가 1년 캐시라서).
# 새 상품 사진(pimg/<id>.jpg)을 추가하고 이 스크립트를 안 돌려도 화면은 원본 JPEG로 자동 대체된다(index.html onerror).
import hashlib, os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMGV = 'w1'
SRC = os.path.join(ROOT, 'pimg'); OUT = os.path.join(SRC, IMGV)
VERSIONED = ['core.js', 'games.js', 'bg3d.js', 'mbti-data.json', 'data.json']
CHECK = '--check' in sys.argv

def width(p):
    o = subprocess.run(['sips', '-g', 'pixelWidth', p], capture_output=True, text=True).stdout
    return int(re.search(r'pixelWidth: (\d+)', o).group(1))

def outputs(name):
    b = name[:-4]
    return [os.path.join(OUT, f'{b}-s.webp'), os.path.join(OUT, f'{b}-l.webp'), os.path.join(OUT, f'{b}.jpg')]

def build(name):
    src = os.path.join(SRC, name); s, l, j = outputs(name); w = width(src)
    for dst, cap, q in ((s, 240, 72), (l, 480, 74)):
        tw = min(cap, w)
        subprocess.run(['cwebp', '-quiet', '-q', str(q), '-m', '6', '-af', '-mt', '-metadata', 'none', '-resize', str(tw), '0', src, '-o', dst], check=True)
    with tempfile.TemporaryDirectory() as td:
        t = os.path.join(td, 'x.jpg')
        args = ['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '72']
        if w > 480: args += ['--resampleWidth', '480']
        subprocess.run(args + [src, '--out', t], check=True, capture_output=True)
        # 원본보다 커지면 원본 그대로
        os.replace(t, j) if os.path.getsize(t) < os.path.getsize(src) else subprocess.run(['cp', src, j], check=True)

def main():
    os.makedirs(OUT, exist_ok=True)
    names = sorted(n for n in os.listdir(SRC) if n.endswith('.jpg') and not n.startswith('st') and os.path.isfile(os.path.join(SRC, n)))
    todo = [n for n in names if any(not os.path.exists(o) or os.path.getmtime(o) < os.path.getmtime(os.path.join(SRC, n)) for o in outputs(n))]
    problems = []
    if CHECK:
        problems += [f'이미지 변환 누락: pimg/{n}' for n in todo]
    else:
        for i, n in enumerate(todo, 1):
            build(n)
            if i % 50 == 0: print(f'  {i}/{len(todo)}')
    html_p = os.path.join(ROOT, 'index.html'); html = open(html_p, encoding='utf-8').read(); new = html
    for f in VERSIONED:
        h = hashlib.sha1(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()[:10]
        pat = re.compile(r'(?<=[\'"/])' + re.escape(f) + r'(?:\?v=[0-9a-f]*)?(?=[\'"])')
        if not pat.search(new): problems.append(f'index.html 에 {f} 참조 없음')
        new = pat.sub(f'{f}?v={h}', new)
    if not re.search(r"IMGV='" + IMGV + "'", new): problems.append(f"index.html IMGV 가 '{IMGV}' 가 아님")
    if new != html:
        if CHECK: problems.append('index.html 버전 해시가 오래됨 → python3 tools/build_assets.py 실행')
        else: open(html_p, 'w', encoding='utf-8').write(new)
    tot = lambda d, ext: sum(os.path.getsize(os.path.join(d, n)) for n in os.listdir(d) if n.endswith(ext))
    print(f'이미지 {len(names)}개 · 이번에 변환 {0 if CHECK else len(todo)}개 · 원본 JPEG {tot(SRC, ".jpg")/1e6:.1f}MB → '
          f'WebP-l {tot(OUT, "-l.webp")/1e6:.1f}MB / WebP-s {tot(OUT, "-s.webp")/1e6:.1f}MB / JPEG 폴백 {tot(OUT, ".jpg")/1e6:.1f}MB')
    for p in problems: print('문제:', p)
    sys.exit(1 if problems else 0)

main()
