# Poly Haven(CC0) 스캔 재질을 게임용 두 장으로 묶는다: a = 색 배수(평균 0.5), b = 기울기 xy + 높이
import json,urllib.request,io,concurrent.futures as cf
import numpy as np
from PIL import Image
L=[None,('rock_face_03',1),('large_sandstone_blocks_01',.9),('white_rough_plaster',.5),('clay_roof_tiles_02',1),('old_planks_02',1),('leafy_grass',1.05),('aerial_beach_01',1),('snow_02',.8),('cobblestone_floor_08',1),('forest_leaves_04',1),('burned_ground_01',1),('pine_bark',1),('church_bricks_03',.9),('mud_cracked_dry_03',.9),('rock_tile_floor',.9)]
UA={'User-Agent':'planet-game'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
def one(x):
    if not x: return None
    n,k=x; f=json.loads(get('https://api.polyhaven.com/files/'+n)); pick=lambda *c:next((f[q]['1k']['jpg']['url'] for q in c if q in f and 'jpg' in f[q]['1k']),None)
    o=[Image.open(io.BytesIO(get(u))) if u else None for u in (pick('Diffuse','diffuse','diff'),pick('nor_gl'),pick('Displacement','disp'))]; return n,k,o
S=512; A=Image.new('RGB',(S*4,S*4),(128,128,128));B=Image.new('RGB',(S*4,S*4),(128,128,128))
with cf.ThreadPoolExecutor(6) as ex: R=list(ex.map(one,L))
for i,r in enumerate(R):
    if not r: continue
    n,k,(d,nm,h)=r; d=np.asarray(d.convert('RGB').resize((S,S),Image.LANCZOS)).astype(float)/255; lin=d**2.2; m=lin.mean((0,1)); q=(lin/m-1)*k+1; out=np.clip(q*.5,0,1)**(1/2.2); A.paste(Image.fromarray((out*255).round().astype('uint8')),(i%4*S,i//4*S))
    v=np.asarray(nm.convert('RGB').resize((S,S),Image.LANCZOS)).astype(float)/127.5-1; z=np.maximum(v[...,2],.25); gx,gy=-v[...,0]/z,-v[...,1]/z
    H=np.asarray(h.convert('L').resize((S,S),Image.LANCZOS)).astype(float) if h else lin.mean(2)*255; lo,hi=np.percentile(H,1),np.percentile(H,99); H=np.clip((H-lo)/(hi-lo+1e-6),0,1)
    g=np.stack([np.clip(.5+gx*.4,0,1),np.clip(.5+gy*.4,0,1),H],2); B.paste(Image.fromarray((g*255).round().astype('uint8')),(i%4*S,i//4*S)); print(i,n,m.round(3),abs(gx).mean().round(3))
import os; O='/home/claude/planet/assets';os.makedirs(O,exist_ok=True); A.save(O+'/mat-a.webp',quality=80,method=6);B.save(O+'/mat-b.webp',quality=82,method=6);print([os.path.getsize(f'{O}/mat-{c}.webp')//1024 for c in 'ab'])
