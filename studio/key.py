# 자홍색 배경을 지우고 칸별로 잘라 낸다
import numpy as np, cv2
def key(path):
    im=cv2.imread(path).astype(np.float32); b,g,r=im[...,0],im[...,1],im[...,2]
    m=np.minimum(r,b)-g; a=1-np.clip((m-28)/(200-28),0,1); a[a<.06]=0
    k=np.maximum(a,.02)[...,None]; bg=np.array([255,0,255],np.float32); c=np.clip((im-(1-k)*bg)/k,0,255)
    sp=np.clip(np.minimum(c[...,2],c[...,0])-c[...,1]-10,0,None)*(m>14); c[...,0]-=sp*.9; c[...,2]-=sp*.5*(c[...,0]>c[...,2]*.5)
    e=(m>10)|(a<.985); lim=(c[...,0]+c[...,2])/2+6; c[...,1]=np.where(e&(a<.985),np.minimum(c[...,1],lim),c[...,1])
    return np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8)
def cells(im,cols,rows,big=True):
    # 덩어리를 칸 중심에 배정해 옆 칸으로 삐져나온 부분도 살린다
    h,w=im.shape[:2]; a=(im[...,3]>40).astype(np.uint8); n,lab,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(a,np.ones((5,5),np.uint8)),connectivity=8)
    own={}; cw,ch=w/cols,h/rows; out=[]
    for i in range(1,n):
        if st[i,4]<60: continue
        x=(st[i,0]+st[i,2]/2) if st[i,2]<cw*1.15 else ce[i][0]; y=(st[i,1]+st[i,3]/2) if st[i,3]<ch*1.15 else ce[i][1]
        own.setdefault((min(rows-1,int(y//ch)),min(cols-1,int(x//cw))),[]).append(i)
    for r in range(rows):
        for c in range(cols):
            l=own.get((r,c),[])
            if not l: out.append(None); continue
            big_=max(st[i,4] for i in l); l=[i for i in l if st[i,4]>big_*.004]
            mk=np.isin(lab,l); ys,xs=np.where(mk&(a>0)); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
            o=im[y0:y1,x0:x1].copy(); o[...,3]=np.where(mk[y0:y1,x0:x1],o[...,3],0); out.append((o,(x0-c*cw,y0-r*ch,x1-c*cw,y1-r*ch)))
    return out
