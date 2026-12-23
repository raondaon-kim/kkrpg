# 2x2 초상화 시트를 자른다
import json, sys
from PIL import Image
A='/home/claude/art'; O='/home/claude/kkrpg/assets/face'
im=Image.open(f'{A}/t/sunce.png').convert('RGB'); im.save(f'{A}/ref/sunce.png'); im.resize((448,448),Image.LANCZOS).save(f'{O}/sunce.webp',quality=82,method=6)
for q,(n,l) in enumerate(json.load(open(f'{A}/faces.json'))):
    s=Image.open(f'{A}/raw/f{q:02d}.png').convert('RGB'); w,h=s.width//2,s.height//2
    for i,k in enumerate(l):
        if not k: continue
        c=s.crop((i%2*w+3,i//2*h+3,i%2*w+w-3,i//2*h+h-3)); c.save(f'{A}/ref/{k}.png'); c.resize((448,448),Image.LANCZOS).save(f'{O}/{k}.webp',quality=82,method=6)
