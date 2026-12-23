# 그림 생성: python3 gen.py jobs/x.json 조각번호 조각수 출력폴더
# 모델은 FLUX.2 klein 4B (Apache-2.0). 같은 group 은 한 조각에서 차례로 만들어 ref 로 이어 그린다.
import json, sys, os, subprocess, time
jobs = json.load(open(sys.argv[1])); k, n, out = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; os.makedirs(out, exist_ok=True)
groups = []; [groups.append(j.get('group', j['id'])) for j in jobs if j.get('group', j['id']) not in groups]
mine = [j for j in jobs if groups.index(j.get('group', j['id'])) % n == k]; M = os.environ.get('MODELS', 'models'); SD = os.environ.get('SD', 'sd-cli')
for j in mine:
    f = f"{out}/{j['id']}.png"; t = time.time()
    cmd = [SD, '--diffusion-model', f'{M}/flux-2-klein-4b-Q8_0.gguf', '--llm', f'{M}/Qwen3-4B-Q4_0.gguf', '--vae', f'{M}/flux2-vae.safetensors', '-p', j['prompt'], '--cfg-scale', '1.0', '--steps', str(j.get('steps', 4)), '-W', str(j.get('w', 768)), '-H', str(j.get('h', 768)), '--seed', str(j.get('seed', 7)), '-o', f, '-t', str(os.cpu_count())]
    for r in ([j['ref']] if isinstance(j.get('ref'), str) else j.get('ref') or []): cmd += ['-r', r if os.path.exists(r) else f'{out}/{r}.png']
    p = subprocess.run(cmd, capture_output=True, text=True); ok = os.path.exists(f); print(j['id'], 'ok' if ok else 'FAIL', round(time.time() - t), 's', flush=True)
    if not ok: print((p.stdout + p.stderr)[-1500:], flush=True)
