# 그림 목록을 Codex CLI 로 만든다: python3 run.py jobs.json [동시 수]. 이미 있는 그림은 건너뛴다.
import json, sys, os, subprocess, time
from concurrent.futures import ThreadPoolExecutor
A = '/home/claude/art'; J = json.load(open(sys.argv[1])); N = int(sys.argv[2]) if len(sys.argv) > 2 else 5
def go(j):
    f = f"{A}/raw/{j['id']}.png"
    if os.path.exists(f): return
    p = f"Use your built-in image generation tool to make exactly ONE image, then stop. Do not draw it with code, do not inspect other files.\n{j['p']}\nAfter generating, copy the resulting PNG file to ./{j['id']}.png."
    cmd = ['codex', 'exec', '--skip-git-repo-check', '-s', 'workspace-write', '-c', 'model_reasoning_effort="low"', '-C', f'{A}/raw']
    for r in j.get('ref', []): cmd += ['-i', r]
    t = time.time()
    for k in range(2):
        try: r = subprocess.run(cmd + ['-'], input=p, capture_output=True, text=True, timeout=400); o = r.stdout + r.stderr
        except subprocess.TimeoutExpired: o = 'timeout'
        open(f"{A}/log/{j['id']}.txt", 'w').write(o)
        if os.path.exists(f): print(j['id'], 'ok', round(time.time() - t), flush=True); return
    print(j['id'], 'FAIL', o[-300:].replace('\n', ' '), flush=True)
with ThreadPoolExecutor(N) as ex: list(ex.map(go, J))
print('done', flush=True)
