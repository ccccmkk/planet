from rbx import *
import colorsys
def suit(im,part): # 노란 방호복 -> 흰 우주복에 주황 띠
    a=np.asarray(im).astype(float)/255;mx,mn=a.max(2),a.min(2);s=(mx-mn)/(mx+1e-6);h=np.zeros_like(mx);r,g,b=a[...,0],a[...,1],a[...,2];d=mx-mn+1e-6;h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60
    ye=np.clip((s-.42)/.2,0,1)*np.clip((h-28)/8,0,1)*np.clip((75-h)/10,0,1)*np.clip((mx-.2)/.2,0,1);w=np.stack([mx*1.02,mx*1.0,mx*.96],2)**.8;red=np.clip((s-.5)/.2,0,1)*((h<20)|(h>345))*np.clip((mx-.25)/.2,0,1);o=np.stack([mx*1.15,mx*.5,mx*.16],2);a=a*(1-ye[...,None])+np.clip(w,0,1)*ye[...,None];a=a*(1-red[...,None])+np.clip(o,0,1)*red[...,None];return Image.fromarray((a*255).astype('uint8'))
A='Assets/Avatars/';L=[]
for i in (1,2,3,4,5,6,7,8,11,12,13,14,15,17):L.append((f'{A}Adults/Female_Adult_{i:02d}',f'f{i:02d}'))
for i in (1,2,3,4,5,6,7,9,10,11,13,14,15,16,17,18,19,20,21):L.append((f'{A}Adults/Male_Adult_{i:02d}',f'm{i:02d}'))
for n in ('Female_Child_01','Female_Child_02','Male_Child_01','Male_Child_02'):L.append((f'{A}Children/{n}','c'+n[0].lower()+n[-1]))
for n,k in (('Business_Female_01','bf1'),('Business_Female_02','bf2'),('Business_Female_03','bf3'),('Business_Female_04','bf4'),('Business_Male_02','bm2'),('Business_Male_04','bm4'),('Business_Male_05','bm5'),('Business_Male_06','bm6'),('Chef_Female_01','chef'),('Construction_Female_01','kf1'),('Construction_Male_01','km1'),('Construction_Male_02','km2'),('Construction_Male_04','km4'),('Delivery_Male_01','del'),('Gardener_Male_01','gar'),('Medical_Male_01','med1'),('Medical_Male_03','med3'),('Medical_Female_01','medf'),('Pilot_Female_01','pf1'),('Pilot_Male_02','pm2'),('Security_Male_01','sec'),('Security_Female_01','secf'),('Fire_Male_01','fire'),('Wood_Male_01','wood')):L.append((f'{A}Professions/{n}',k))
import sys
k=int(sys.argv[1]);
if k==0:
    try:person(f'{A}Professions/Fire_Female_02','hero',5200,640,suit)
    except Exception as e:print('ERR',e)
    for n,o in (('Bird_Chicken_Brown_01','hen'),('Bird_Chicken_White_01','hen2'),('Bird_Rooster_Brown_01','cock'),('Bird_Duck_Male_01','duck'),('Bird_Duck_Female_01','duck2'),('Bird_Goose_White_01','goose'),('Bird_Goose_Grey_01','goose2'),('Bird_Sparrow_01','sparrow'),('Bull_Brown_01','bull'),('Camel_OneHump_01','camel'),('Cow_Black_01','cow'),('Cow_Brown_01','cow2'),('Deer_Roe_Tabby_01','deer'),('Dog_GermanShepard_01','shepherd'),('Donkey_Grey_01','donkey'),('Goat_Brown_01','goat'),('Goat_White_01','goat2'),('Horse_Brown_01','horse'),('Horse_LightBrown_Saddle_01','horse2'),('Pig_Pink_01','pig')):
        try:animal(n,o,1500 if 'Bird' in n else 2400,512 if 'Bird' not in n else 384)
        except Exception as e:print('ERR',n,e,flush=True)
else:
    for p,n in L[k-1::3]:
        if os.path.exists(OUT+'p/'+n+'.webp'):continue
        try:person(p,n,3000)
        except Exception as e:print('ERR',p,repr(e),flush=True)
