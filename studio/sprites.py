# 병사와 장수 시트를 잘라 나라 색으로 물들이고 한 줄짜리 webp 로 묶는다
import os, sys, numpy as np, cv2
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=os.environ.get('ART','/home/claude/art/raw'); sys.path.insert(0,R+'/studio'); from key import key,cells
O=R+'/assets/unit'; os.makedirs(O,exist_ok=True); FW,FH,AX,AY=400,300,170,290
HUE={'wu':None,'wei':(218,.86,.98),'shu':(136,.66,.76),'etc':(30,.52,.86)}
def dye(s,nat):
    if not HUE[nat]: return s
    hsv=cv2.cvtColor(s[...,:3].astype(np.float32)/255,cv2.COLOR_BGR2HSV); h,sa,v=hsv[...,0],hsv[...,1],hsv[...,2]; d=np.minimum(np.abs(h-357),360-np.abs(h-357))
    m=np.clip((17-d)/7,0,1)*np.clip((sa-.42)/.16,0,1); m=cv2.GaussianBlur(m,(0,0),.7)[...,None]; t,ks,kv=HUE[nat]; n=np.dstack([np.full_like(h,t),np.clip(sa*ks,0,1),np.clip(v*kv,0,1)]); n=cv2.cvtColor(n,cv2.COLOR_HSV2BGR)*255
    return np.dstack([np.clip(s[...,:3]*(1-m)+n*m,0,255).astype(np.uint8),s[...,3]])
def body(a): # 창끝이나 깃털을 뺀 몸 높이
    r=(a>60).sum(1); ys=np.where(r>r.max()*.22)[0]; return a.shape[0]-ys[0]
def foot(a):
    q=a[int(a.shape[0]*.55):]>60; xs=np.where(q.any(0))[0]; return (np.average(np.arange(a.shape[1]),weights=(a>60).sum(0)**1.0)+(xs[0]+xs[-1])/2)/2
def frame(s,k):
    w,h=max(1,round(s.shape[1]*k)),max(1,round(s.shape[0]*k)); o=cv2.resize(s,(w,h),interpolation=cv2.INTER_AREA); x=int(AX-foot(o[...,3])); 
    if x+w>FW-2: x=FW-2-w
    if x<2: x=2
    if w>FW-4: o=cv2.resize(o,(FW-4,int(h*(FW-4)/w)),interpolation=cv2.INTER_AREA); h,w=o.shape[:2]; x=2
    y=AY-h; f=np.zeros((FH,FW,4),np.uint8); c=max(0,-y); f[max(0,y):AY,x:x+w]=o[c:]; return f
def save(n,fr): cv2.imwrite(f'{O}/{n}.webp',np.hstack(fr),[cv2.IMWRITE_WEBP_QUALITY,84])
def main():
    for u,bh in dict(inf=188,pike=192,bow=188,guard=196,navy=180,cav=222,hcav=228).items():
        l=[c[0] for c in cells(key(f'{A}/u_{u}.png'),2,2)]; k=bh/body(l[0][...,3])
        for nat in HUE: save(f'{u}_{nat}',[frame(dye(s,nat),k) for s in l])
    T=[l.split() for l in '''sunjian sunce sunce2
sunce3 chengpu huanggai
zhouyu sunquan sunquan2
taishici zhoutai lvmeng
ganning lingtong lusu
dingfeng xusheng luxun
zhuran zhuhuan zhugeke
g_inf g_cav g_pike
g_bow g_navy g_lord
lubu huaxiong yanbaihu
huangzu guest yanyan
caocao zhangliao caoren
simayi caoxiu manchong
guanyu liubei zhaoyun
weiyan jiangwei shamoke'''.split('\n')]
    RIDE='sunjian sunce sunce2 sunce3 taishici zhuhuan g_cav lubu huaxiong caocao zhangliao simayi caoxiu guanyu zhaoyun jiangwei'.split()
    for i,names in enumerate(T):
        c=[x[0] for x in cells(key(f'{A}/c{i+1:02d}.png'),3,2)]
        for j,n in enumerate(names):
            a,b=c[j],c[j+3]; k=(232 if n in RIDE else 206)/body(a[...,3])
            for nat in (HUE if n.startswith('g_') else ['wu']): save(n+('_'+nat if n.startswith('g_') else ''),[frame(dye(a,nat),k),frame(dye(b,nat),k)])
    b=[x[0] for x in cells(key(f'{A}/boats.png'),2,2)]
    for i,s in enumerate(b):
        k=300/s.shape[1]; s=cv2.resize(s,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
        for nat in HUE: cv2.imwrite(f'{O}/boat{i}_{nat}.webp',dye(s,nat),[cv2.IMWRITE_WEBP_QUALITY,84])
main()
