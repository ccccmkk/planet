from rbx import *
def scan(n,mesh,out,tris,size,H,alpha=False):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f'/tmp/ph/m/{n}/{n}.gltf');me=sorted([o for o in bpy.data.objects if o.type=='MESH'],key=lambda o:-len(o.data.polygons));o=me[mesh]
    for x in me:
        if x is not o:bpy.data.objects.remove(x)
    P,NN,UV,J,WW,IX,mats=mesh_(o,tris);lo,hi=P.min(0),P.max(0);c=(lo+hi)/2;c[1]=lo[1];s=H/(hi[1]-lo[1]);P=(P-c)*s
    U=UV[:,:2]-np.floor(UV[:,:2]-1e-6*(UV[:,:2]>0));finish(f'{OUT}n/{out}.bin',{},P,NN,U,J[:0],WW[:0],IX);f=glob.glob(f'/tmp/ph/m/{n}/textures/*diff*');f=f[0];im=Image.open(f);print(n,im.mode,len(IX)//3,(P.max(0)-P.min(0)).round(2))
    a=None
    if alpha:
        img=next((i for i in bpy.data.images if 'diff' in i.name.lower() or 'diff' in i.filepath.lower()),None)
        for g in glob.glob(f'/tmp/ph/m/{n}/textures/*alpha*'):a=Image.open(g).convert('L')
    im=im.convert('RGB').resize((size,size),Image.LANCZOS)
    if a:im.putalpha(a.resize((size,size),Image.LANCZOS))
    im.save(f'{OUT}n/{out}.webp',quality=80,method=6);print(out,os.path.getsize(f'{OUT}n/{out}.bin')//1024,os.path.getsize(f'{OUT}n/{out}.webp')//1024,'alpha',bool(a),flush=True)
def mesh_(o,tris):
    for x in list(bpy.data.objects):
        if x.type=='MESH' and x is not o:bpy.data.objects.remove(x)
    return mesh(None,lambda n:0,None,tris)
import sys
for a in [('fern_02',0,'fern',700,512,.5,True),('flower_gazania',0,'gazania',900,512,.3,True),('dandelion_01',2,'dandelion',900,512,.3,True),('shrub_03',0,'shrub',900,512,.9,True)]:
    try:scan(*a)
    except Exception as e:print('ERR',a,repr(e))
