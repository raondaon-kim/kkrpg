# 전장 그림: 붓 그림 소품과 땅 질감을 data 의 지도 글자에 맞춰 놓는다. python3 studio/paint.py [전투번호 …]
import json, subprocess, sys, os, numpy as np, cv2
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=os.environ.get('ART','/home/claude/art/raw'); sys.path.insert(0,R+'/studio')
from key import key,cells
W,H,TOP=80,64,72   # 한 칸의 가로·세로, 위쪽 여백(산꼭대기 자리)
js="require('%s/tools/load.js')();console.log(JSON.stringify(DATA.STAGES.map(s=>({no:s.no,id:s.id,theme:s.theme,light:s.light||'day',map:s.map}))))"%R
ST=json.loads(subprocess.check_output(['node','-e',js]))
def vn(h,w,s,seed,o=4):
    r=np.random.default_rng(seed); out=np.zeros((h,w),np.float32); a=1;t=0
    for i in range(o):
        g=r.random((int(h/s)+3,int(w/s)+3)).astype(np.float32); out+=a*cv2.resize(g,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)[:h,:w]; t+=a; a*=.5; s=max(2,s/2)
    return out/t
_t={}
def tex(n,scale=.42,sq=.8):
    k=(n,scale)
    if k not in _t:
        t=cv2.imread(f'{A}/{n}.png').astype(np.float32); s=t.shape[0]; b=s//8  # 이음매 지우기
        for ax in (0,1):
            t=np.swapaxes(t,0,ax); m=np.linspace(0,1,b,dtype=np.float32)[:,None,None]; e=t[:b]*m+t[-b:]*(1-m); t=np.concatenate([e,t[b:-b]]); t=np.swapaxes(t,0,ax)
        lo=cv2.GaussianBlur(t,(0,0),90); t=np.clip(t-(lo-lo.mean((0,1)))*.8,0,255); _t[k]=cv2.resize(t,None,fx=scale,fy=scale*sq,interpolation=cv2.INTER_AREA)
    return _t[k]
def fill(n,h,w,scale=.42,off=0):
    t=tex(n,scale); y=(np.arange(h)+off)%t.shape[0]; x=(np.arange(w)+off*2)%t.shape[1]; return t[y][:,x]
P={}
def props(n,c,r): 
    if n not in P: P[n]=[x[0] if x else None for x in cells(key(f'{A}/{n}.png'),c,r)]
    return P[n]
def paste(img,s,x,y,w,flip=False,bright=1.0):  # 아래쪽 가운데 기준
    k=w/s.shape[1]; h=max(1,int(s.shape[0]*k)); w=int(w); o=cv2.resize(s,(w,h),interpolation=cv2.INTER_AREA); o=o[:,::-1] if flip else o
    X,Y=int(x-w/2),int(y-h); a0,b0=max(0,-X),max(0,-Y); a1,b1=min(w,img.shape[1]-X),min(h,img.shape[0]-Y)
    if a1<=a0 or b1<=b0: return h
    o=o[b0:b1,a0:a1]; al=o[...,3:].astype(np.float32)/255; d=img[Y+b0:Y+b1,X+a0:X+a1]; d[:]=d*(1-al)+o[...,:3]*bright*al; return h
def shadow(sh,s,x,y,w,flip=False,ln=.42):
    k=w/s.shape[1]; h=s.shape[0]*k; o=cv2.resize(s[...,3],(int(w),max(1,int(h*ln)))); o=o[:,::-1] if flip else o
    M=np.float32([[1,-.55,x-w/2+.55*o.shape[0]],[0,1,y-o.shape[0]+4]]); q=cv2.warpAffine(o,M,(sh.shape[1],sh.shape[0])); np.maximum(sh,q,out=sh)
def paint(st):
    m=st['map']; h,w=len(m),len(m[0]); th=st['theme']; PH,PW=h*H+TOP,w*W; rng=np.random.default_rng(st['no']*7+1)
    at=lambda x,y: m[min(h-1,max(0,y))][min(w-1,max(0,x))]
    base={'jiangnan':'t_grass','autumn':'t_autumn','loess':'t_loess','snow':'t_snow'}[th]
    G=fill(base,PH,PW,.34); n1=vn(PH,PW,150,st['no']); n2=vn(PH,PW,26,st['no']+50); n3=vn(PH,PW,9,st['no']+80,2)
    if th=='jiangnan': d=fill('t_autumn',PH,PW,.34,77); a=np.clip((n1-.48)*2.6,0,.5)[...,None]; G=G*(1-a)+d*a; G=G*.98+np.array([8,10,10])
    if th=='autumn': d=fill('t_grass',PH,PW,.34,31); a=np.clip((n1-.5)*4,0,.5)[...,None]; G=G*(1-a)+d*a
    if th=='loess': d=fill('t_autumn',PH,PW,.34,31); a=np.clip((n1-.5)*3,0,.5)[...,None]; G=G*(1-a)+d*a; g_=G.mean(2,keepdims=True); G=(G*.74+g_*.26)*np.array([1.0,.94,.90])
    if th=='snow': d=fill('t_rock',PH,PW,.34,31); a=np.clip((n2-.62)*4,0,.35)[...,None]; G=G*(1-a)+d*a; G*=.93
    G*=(.88+.24*n1)[...,None]
    def mask(cs,blur=13,amp=.55):  # 부드럽게 뭉갠 뒤 잡음으로 가장자리를 흩뜨린다
        g=np.array([[1.0 if c in cs else 0 for c in r] for r in m],np.float32); g=np.vstack([g[:1],g,g[-1:]]) ; g=np.repeat(np.repeat(g,H,0),W,1)[H-TOP if H>=TOP else 0:]
        if H<TOP: g=np.vstack([np.repeat(g[:1],TOP-H,0),g])
        g=g[:PH]; g=cv2.copyMakeBorder(g,60,60,60,60,cv2.BORDER_REPLICATE); g=cv2.GaussianBlur(g,(0,0),blur)[60:-60,60:-60]; return g+(n2-.5)*amp+(n3-.5)*.18
    S=lambda v,a,b: np.clip((v-a)/(b-a),0,1)[...,None]
    # 성안 마당: 성벽에 둘러싸인 칸
    out=np.zeros((h,w),bool); q=[(x,y) for x in range(w) for y in range(h) if (x in(0,w-1) or y in(0,h-1)) and m[y][x] not in '#G']
    for x,y in q: out[y][x]=1
    while q:
        x,y=q.pop()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            if 0<=x+a<w and 0<=y+b<h and not out[y+b][x+a] and m[y+b][x+a] not in '#G': out[y+b][x+a]=1; q.append((x+a,y+b))
    yard=(~out)&np.array([[c not in '#G' for c in r] for r in m])
    # 바위 바닥, 숲 바닥
    rk=fill('t_rock',PH,PW,.36,13)*({'jiangnan':np.array([.9,1.08,1.02]),'autumn':np.array([.85,1.02,1.12]),'loess':np.array([1.25,1.38,1.42]),'snow':np.array([1.5,1.42,1.38])}[th]); a=S(mask('h',16),.42,.66)*.85; G=G*(1-a)+rk*a
    a=S(mask('f',16),.35,.7)*(.42 if th!='snow' else .2); G=G*(1-a*np.array([.75,.55,.7]))
    f=fill('t_field',PH,PW,.30)*(1.08 if th!='snow' else 1.0); fm=mask('p',5,.16); e=S(fm,.18,.34)*(1-S(fm,.46,.56)); a=S(fm,.46,.56); G=G*(1-e*.35); G=G*(1-a)+(f if th!='snow' else f*.35+G*.65)*a
    # 길: 칸 중심을 잇는다
    rd=np.zeros((PH,PW),np.float32); C=lambda x,y:(int(x*W+W/2),int(TOP+y*H+H/2)); R_='rbGCs'
    for y in range(h):
        for x in range(w):
            if m[y][x] in 'rGC' or (m[y][x]=='b'):
                any_=0
                for a_,b_ in((1,0),(0,1),(-1,0),(0,-1)):
                    X,Y=x+a_,y+b_
                    if (0<=X<w and 0<=Y<h and m[Y][X] in R_): cv2.line(rd,C(x,y),C(X,Y),1,int(H*.70)); any_=1
                    elif not(0<=X<w and 0<=Y<h) and m[y][x]=='r': cv2.line(rd,C(x,y),C(X,Y),1,int(H*.62))
                if not any_: cv2.circle(rd,C(x,y),int(H*.4),1,-1)
    rd=cv2.GaussianBlur(rd,(0,0),17)+(n2-.5)*.42+(n3-.5)*.22; a=S(rd,.36,.58)*.92; t=fill('t_loess',PH,PW,.36,7)*(np.array([.72,.80,.88]) if th!='loess' else np.array([1.18,1.0,.94])) if th!='snow' else fill('t_road',PH,PW,.36)*.55+fill('t_snow',PH,PW,.36)*.38
    ed=S(rd,.26,.4)*(1-S(rd,.42,.6)); G=G*(1-ed*.22); G=G*(1-a)+t*a
    ym=np.zeros((PH,PW),np.float32)
    for y in range(h):
        for x in range(w):
            if yard[y][x] or m[y][x]=='G': ym[TOP+y*H:TOP+y*H+H,x*W:x*W+W]=1
    if ym.any(): a=S(cv2.GaussianBlur(ym,(0,0),7)+(n2-.5)*.5,.3,.6)*.9; G=G*(1-a)+(fill('t_pave',PH,PW,.26)*np.array([.80,.92,1.0])*(.86+.3*n2)[...,None]*(1.0 if th!='loess' else 1.05))*a
    # 물
    wm=mask('wbs',25,.42); 
    if (np.array([[c in 'wbs' for c in r] for r in m])).any():
        sh_=S(wm,.36,.5)*(1-S(wm,.52,.62)); mud=fill('t_loess',PH,PW,.36,3)*(np.array([.62,.72,.78]) if th!='snow' else np.array([1.0,.95,.92])); G=G*(1-S(wm,.33,.47)*.9)+mud*S(wm,.33,.47)*.9
        wt=fill('t_water',PH,PW,.40); wt=wt*({'jiangnan':np.array([1.12,1.16,1.5]),'autumn':np.array([1.1,1.18,1.25]),'loess':np.array([.95,1.05,1.7]),'snow':np.array([1.35,1.3,1.35])}[th])+np.array([10,12,6])
        dp=S(wm,.55,.95); wt=wt*(1.28-.42*dp)+np.array([26,34,24])*(1-dp)*.8
        fm=mask('s',15,.7); q_=S(fm,.28,.75)*.78; wt=wt*(1-q_)+(fill('t_loess',PH,PW,.36,5)*np.array([.62,.66,.62])+np.array([26,22,0])+(n3[...,None]-.5)*46)*q_
        a=S(wm,.50,.545); bank=np.roll(a,9,0)*0+np.clip(a-np.roll(a,11,0),0,1); G=G*(1-a)+wt*a; bank[:14]=0; G=G*(1-bank*.6)
        foam=S(wm,.535,.555)*(1-S(wm,.57,.60)); G=G+foam*np.array([80,86,84])*(.35+.65*(n3>.5)[...,None])
    img=np.clip(G,0,255).astype(np.float32); sh=np.zeros((PH,PW),np.uint8); obj=[]
    # 다리
    def br(x,y):
        v=(at(x,y-1) in 'brG')+(at(x,y+1) in 'brG')+.5*(at(x,y-1)=='b' or at(x,y+1)=='b')>=(at(x-1,y) in 'brG')+(at(x+1,y) in 'brG')+.5*(at(x-1,y)=='b' or at(x+1,y)=='b'); X,Y=x*W,TOP+y*H; pl=np.array([62,92,132],np.float32)*(1 if th!='snow' else 1.1)
        if v:
            x0,x1=X+12,X+W-12; img[Y:Y+H,x1:x1+10]*=.55
            for k in range(0,H,8): s_=.82+rng.random()*.3; img[Y+k:Y+k+8,x0:x1]=pl*s_*(.94+.12*n3[Y+k:Y+k+8,x0:x1,None]); img[Y+k+7:Y+k+8,x0:x1]*=.45
            for xx in(x0,x1-7): img[Y:Y+H,xx:xx+7]=pl*np.array([.62,.6,.6]); img[Y:Y+H,xx:xx+2]=pl*1.25
            for k in(4,H//2+4): 
                for xx in(x0-2,x1-7): img[Y+k-12:Y+k+4,xx:xx+9]=pl*.75; img[Y+k-12:Y+k-9,xx:xx+9]=pl*1.45
        else:
            y0,y1=Y+10,Y+H-10; img[y1:y1+12,X:X+W]*=.5
            for k in range(0,W,9): s_=.82+rng.random()*.3; img[y0:y1,X+k:X+k+9]=pl*s_*(.94+.12*n3[y0:y1,X+k:X+k+9,None]); img[y0:y1,X+k+8:X+k+9]*=.45
            for yy in(y0,y1-7): img[yy:yy+7,X:X+W]=pl*.62; img[yy:yy+2,X:X+W]=pl*1.3
            img[y1:y1+7,X:X+W]=pl*.42
            for k in(6,W//2+6):
                for yy in(y0,y1-7): img[yy-11:yy+5,X+k:X+k+8]=pl*.75; img[yy-11:yy-8,X+k:X+k+8]=pl*1.45
    for y in range(h):
        for x in range(w):
            if m[y][x]=='b': br(x,y)
            if m[y][x]=='C': # 본영 단
                X,Y=x*W,TOP+y*H; pv=fill('t_pave',H,W,.2)*np.array([1.0,1.1,1.18]); img[Y+H-10:Y+H-2,X+3:X+W-3]=pv[:8,3:-3]*.5; img[Y-4:Y+H-10,X+3:X+W-3]=pv[:H-6,3:-3]*1.12; img[Y-4:Y-1,X+3:X+W-3]=pv[:3,3:-3]*1.5; cv2.rectangle(img,(X+9,Y+2),(X+W-10,Y+H-17),(52,66,150),3)
    TR=props({'jiangnan':'p_tree_jiangnan','autumn':'p_tree_autumn','loess':'p_tree_loess','snow':'p_tree_snow'}[th],3,2); RK=props('p_rock_'+th,3,2); RK=[np.dstack([np.clip((q[...,:3].astype(np.float32)*.62+q[...,:3].mean(2,keepdims=True)*.38)*np.array([1.0,.93,.86]),0,255).astype(np.uint8),q[...,3]]) for q in RK] if th=='loess' else RK; TR=[np.dstack([np.clip((q[...,:3].astype(np.float32)*.74+q[...,:3].mean(2,keepdims=True)*.26)*np.array([.86,.88,.82]),0,255).astype(np.uint8),q[...,3]]) for q in TR] if th=='autumn' else TR; B=props('p_build',4,2); MI=props('p_misc',4,2)
    add=lambda y,s,x,w_,fl=False,br_=1.0,ln=.42: obj.append((y,s,x,w_,fl,br_,ln))
    hs=set()
    for y in range(h):
        for x in range(w):
            c=m[y][x]; X,Y=x*W+W/2,TOP+y*H
            if c=='f':
                for k in range(2):
                    i=int(rng.choice([0,0,1,2,3,4,5] if th!='jiangnan' else [0,0,1,3,2,4,4])); wd={0:86,1:54,2:88,3:80,4:72,5:70}[i]*(.88+rng.random()*.28)
                    if TR[i] is not None: add(Y+(H*.46 if k==0 else H*.98)+rng.random()*6-3,TR[i],X+(-20 if k==(x+y)%2 else 20)+rng.random()*14-7,wd,rng.random()<.5,.9+rng.random()*.18)
            if c=='h':
                nb=sum(at(x+a,y+b)=='h' for a,b in((1,0),(-1,0),(0,1),(0,-1)))
                big=nb==4 and all(at(x+a,y+b)=='h' for a,b in((1,1),(-1,1),(1,-1),(-1,-1)))
                if nb==4 and (x+y)%2: continue
                i=int(rng.choice([0,1,1,2] if big else [1,3,3] if nb>=3 else [3,4,5])); wd=({0:158,1:200,2:160,3:150,4:92,5:120} if nb==4 else {0:112,1:150,2:120,3:122,4:92,5:116})[i]*(.92+rng.random()*.2)
                add(Y+H*(.92+rng.random()*.1),RK[i],X+rng.random()*14-7,wd,rng.random()<.5,.88+rng.random()*.18,.34)
                if nb<4 and rng.random()<.5: add(Y+H*.6,TR[2] if TR[2] is not None else TR[0],X+rng.random()*50-25,44,rng.random()<.5)
            if c=='.' and not yard[y][x] and rng.random()<.05: add(Y+H*.8,TR[5],X+rng.random()*30-15,46,rng.random()<.5)
            if c=='H' and (x,y) not in hs:
                for a,b in((0,0),(1,0),(0,1),(1,1)): hs.add((x+a,y+b))
                i=int(rng.choice([1,2,2])) if yard[y][x] else int(rng.choice([0,0,1,3])); add(Y+2*H-6,B[i],X+W/2,W*(1.78 if i!=3 else 1.35),rng.random()<.5 and i==0)
            if c=='#':
                lone=not any(at(x+a,y+b) in '#G' and (0<=x+a<w and 0<=y+b<h) for a,b in((1,0),(-1,0),(0,1),(0,-1)))
                if lone: add(Y+H*.95,MI[7],X,W*1.02,rng.random()<.5)
                else: obj.append((Y+H-1,'wall',x,y,0,0,0))
            if c=='G':
                hor=at(x-1,y) in '#G' or at(x+1,y) in '#G'
                if hor: add(Y+H,B[5],X,W*1.72)
                else: obj.append((Y+H-1,'side',x,y,0,0,0))
    HW=50; brick=fill('t_brick',HW+20,PW,.16); top=fill('t_pave',PH,PW,.17)*np.array([.70,.80,.88])*(.85+.3*n2)[...,None]
    if th=='loess': brick=brick*np.array([.82,1.0,1.12]); top=top*np.array([.82,.98,1.1])
    if th=='snow': top=top*.35+fill('t_snow',PH,PW,.3)*.68
    for o in sorted(obj,key=lambda o:o[0]):
        if isinstance(o[1],np.ndarray): shadow(sh,o[1],o[2],o[0],o[3],o[4],o[6])
        elif o[1]=='wall': X,Y=o[2]*W,TOP+o[3]*H; cv2.fillPoly(sh,[np.array([[X+W,Y+H],[X+W+30,Y+H-6],[X+W+30,Y-10],[X+W,Y]],np.int32)],210)
    s=cv2.GaussianBlur(sh.astype(np.float32)/255,(0,0),3.5)[...,None]; img*=(1-s*np.array([.42,.5,.54]))
    isw=lambda x,y: 0<=x<w and 0<=y<h and m[y][x] in '#G'
    def box(x0,y0,x1,y1,hh,shade=1.0): # 성가퀴
        img[y1-hh:y1,x0:x1]=brick[:hh,x0:x1]*.82*shade; img[y0-hh:y1-hh,x0:x1]=top[y0:y1,x0:x1]*1.22*shade; img[y0-hh:y0-hh+2,x0:x1]=top[y0:y0+2,x0:x1]*1.5; img[y1-2:y1,x0:x1]*=.6
    for y0,s_,x,wd,fl,b_,ln in sorted(obj,key=lambda o:o[0]):
        if isinstance(s_,np.ndarray): paste(img,s_,x,y0,wd,fl,b_); continue
        tx,ty=x,wd; X,Y=tx*W,TOP+ty*H
        if s_=='wall':
            l,r,u,d=isw(tx-1,ty),isw(tx+1,ty),isw(tx,ty-1),isw(tx,ty+1); xa,xb=X+(0 if l else 8),X+W-(0 if r else 8)
            img[Y-HW:Y+H-HW,xa:xb]=top[Y:Y+H,xa:xb]*(1.0 if th!='snow' else 1)
            if not d or m[ty+1][tx]=='G': img[Y+H-HW:Y+H,xa:xb]=brick[:HW,xa:xb]*np.linspace(1.12,.74,HW)[:,None,None]; img[Y+H-HW:Y+H-HW+3,xa:xb]*=.6
            if not u:
                for k in range(xa+3,xb-10,20): box(k,Y+2,k+12,Y+9,10,.92)
            if not l: img[Y-HW:Y+H-HW,xa:xa+2]*=.45
            if not r: img[Y-HW:Y+H-HW,xb-2:xb]*=.45
            if not l:
                for k in range(Y+4,Y+H-6,18): box(xa,k,xa+8,k+10,10)
            if not r:
                for k in range(Y+4,Y+H-6,18): box(xb-8,k,xb,k+10,10,.88)
            if not d:
                for k in range(xa+3,xb-10,20): box(k,Y+H-9,k+12,Y+H-1,11) if False else box(k,Y+H-9-0,k+12,Y+H-2,11) if False else None
                for k in range(xa+3,xb-10,20):
                    y_=Y+H-HW; img[y_-13:y_+1,k:k+12]=brick[:14,k:k+12]*.98; img[y_-19:y_-13,k:k+12]=top[Y:Y+6,k:k+12]*1.3; img[y_-13:y_+1,k+10:k+12]*=.7
        else:
            for q in(8,W-20): img[Y+4:Y+H-4,X+q:X+q+12]*=.86
            paste(img,B[5],X+W/2,Y+6,W*1.5)
    img=np.clip(img,0,255); img=np.clip((img-128)*1.04+128,0,255).astype(np.uint8)
    return img
if __name__=='__main__':
    want=[int(a) for a in sys.argv[1:]]; os.makedirs(R+'/assets/map',exist_ok=True)
    for s in ST:
        if want and s['no'] not in want: continue
        im=paint(s); cv2.imwrite(f"{R}/assets/map/{s['id']}.webp",im,[cv2.IMWRITE_WEBP_QUALITY,80]); print(s['no'],s['id'],im.shape,os.path.getsize(f"{R}/assets/map/{s['id']}.webp")//1024,'KB',flush=True)
