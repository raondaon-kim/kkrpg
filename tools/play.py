# 브라우저에서 처음부터 끝까지 자동으로 플레이해 오류를 찾는다: python3 tools/play.py [시작 전투] [끝 전투] [폭] [높이] [주소]
import sys, asyncio, json
from playwright.async_api import async_playwright
a, b, W, H = (list(map(int, sys.argv[1:5])) + [1, 28, 1280, 800][len(sys.argv) - 1:])[:4]; url = sys.argv[5] if len(sys.argv) > 5 else 'http://localhost:8765/index.html'
FAST = "(()=>{const s=window.setTimeout,p=performance.now.bind(performance),r=window.requestAnimationFrame,K=14;window.setTimeout=(f,m,...x)=>s(f,(m||0)/K,...x);performance.now=()=>p()*K;window.requestAnimationFrame=f=>r(t=>f(t*K));})()"
STEP = """()=>{const q=s=>document.querySelector(s),vis=e=>e&&!e.hidden;
 if(vis(q('#say'))){const o=q('#say [data-o]');if(o){const l=[...document.querySelectorAll('#say [data-o]')];l[Math.floor(Math.random()*l.length)].click();return 'ask';}q('#say .k')?q('#say .k').click():0;return 'say';}
 if(vis(q('#scr'))){const t=(q('#scr h1')||{}).textContent||'';if(q('.fin'))return 'FIN';if(q('#re')){window.L=(window.L||0)+1;if(window.L>3){window.FW=1;}q('#re').click();return 'lose';}const b=q('#scr [data-k]')||q('#scr [data-p]')||q('#gg')||q('#nx');if(b){b.click();return 'btn';}return 'wait';}
 const s=GAME.state();if(!s.busy&&!s.over&&GAME.S){if(window.FW){window.FW=0;window.L=0;GAME.force('win');return 'force';}GAME.auto();return 'auto';}return '';}"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); pg = await br.new_page(viewport={'width': W, 'height': H}); er = []
        pg.on('pageerror', lambda e: er.append(str(e)[:400])); pg.on('console', lambda m: er.append(m.text[:200]) if m.type == 'error' else None); pg.on('requestfailed', lambda r: er.append('요청 실패 ' + r.url[-60:]))
        pg.on('response', lambda r: er.append(f'{r.status} {r.url[-60:]}') if r.status >= 400 else None)
        await pg.add_init_script(FAST); await pg.goto(url); await pg.wait_for_timeout(500)
        await pg.evaluate(f"()=>{{GAME.setAnim(0);const G=GAME.fresh();G.i={a-1};if(G.i){{G.gold=6000;for(let i=0;i<=G.i;i++){{DATA.muster(G.party,DATA.STAGES[i]);for(const m of G.party){{const p=DATA.PROMO[m.cls];if(p&&p[0]<DATA.STAGES[i].no)m.cls=p[1][i%p[1].length];}}}}}}GAME.G=G;GAME.go();}}")
        cur, log, idle, t = a - 1, {}, 0, 0; ne = 0
        while t < 100000:
            t += 1; r = await pg.evaluate(STEP); g = await pg.evaluate("()=>[GAME.G&&GAME.G.i,GAME.S&&GAME.S.turn,GAME.G&&GAME.G.gold,GAME.G&&GAME.G.party.map(m=>m.lvl).join()]")
            if r: idle = 0
            else: idle += 1
            if r in ('lose', 'force'): log.setdefault(cur + 1, []).append(r)
            if g[0] is not None and g[0] > cur: print(f'{cur+1}화 끝', log.get(cur + 1, []), '군자금', g[2], '레벨', g[3], '오류', er[ne:], flush=True); ne = len(er); cur = g[0]; await pg.evaluate('window.L=0')
            if r == 'FIN': await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/fin.png'); print('결말까지 도달'); break
            if cur >= b: break
            if idle > 900: print('멈춤', cur + 1, await pg.evaluate('JSON.stringify([GAME.state(),GAME.S&&GAME.S.turn,GAME.S&&GAME.S.side])'), er); await pg.screenshot(path='/tmp/stuck.png'); break
            await pg.wait_for_timeout(40)
        print('오류 모음', list(dict.fromkeys(er))); await br.close()
asyncio.run(main())
