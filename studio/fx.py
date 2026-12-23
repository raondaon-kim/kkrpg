# 검은 바탕 효과 시트를 투명 띠로 바꾼다
import os, numpy as np, cv2
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=os.environ.get('ART','/home/claude/art/raw'); os.makedirs(R+'/assets/fx',exist_ok=True)
for n,center in dict(fire=0,wave=0,hit=1,dust=0).items():
    im=cv2.imread(f'{A}/fx_{n}.png').astype(np.float32); h,w=im.shape[:2]; ch,cw=h//2,w//4; fr=[]
    base=[max(np.where(im[r*ch:(r+1)*ch].max((1,2))>50)[0]) for r in(0,1)]
    for r in(0,1):
        for c in range(4):
            q=im[r*ch:(r+1)*ch,c*cw:(c+1)*cw]
            if not center: b=base[r]+6; q=np.vstack([np.zeros((max(0,ch-b),cw,3),np.float32),q[:b]])[-ch:]
            a=q.max(2); a=np.clip((a-10)*1.06,0,255); k=np.clip(q/np.maximum(q.max(2,keepdims=True),1)*255,0,255); fr.append(cv2.resize(np.dstack([k,a]).astype(np.uint8),(192,256),interpolation=cv2.INTER_AREA))
    cv2.imwrite(f'{R}/assets/fx/{n}.webp',np.hstack(fr),[cv2.IMWRITE_WEBP_QUALITY,86])
