# Rocketbox(MIT) FBX -> 게임용 bin(뼈 22개, 위치/법선/UV/뼈 무게)과 그림 한 장
import bpy,sys,os,json,zlib,struct,subprocess,glob,numpy as np,mathutils as mu
from PIL import Image
RB='/home/claude/src/rb/';OUT='/home/claude/planet/assets/'
KEEP=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0']
C=mu.Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
def co(p):
    if os.path.isdir(RB+p+'/Textures'): return
    subprocess.run(['git','checkout','-q','HEAD','--',p],cwd=RB,check=True,stderr=subprocess.DEVNULL)
def imp(f): bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f);return next(o for o in bpy.data.objects if o.type=='ARMATURE')
def rt(M): l,q,s=M.decompose();return l,q
def pack(f,h,arrs):
    b=b'';h['a']={}
    for k,a in arrs.items():
        while len(b)%4:b+=b'\0'
        h['a'][k]=[a.dtype.str[1:],len(b),int(a.size)];b+=a.tobytes()
    j=json.dumps(h,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4);os.makedirs(os.path.dirname(f),exist_ok=True);open(f,'wb').write(zlib.compress(struct.pack('<I',len(j))+j+b,9))
def mesh(arm,keepfn,names,tris):
    me=[o for o in bpy.data.objects if o.type=='MESH'];me.sort(key=lambda o:-len(o.data.polygons));o=me[0];bpy.context.view_layer.objects.active=o
    n=len(o.data.polygons)
    if n>tris: m=o.modifiers.new('d','DECIMATE');m.ratio=tris/n;m.use_collapse_triangulate=True;bpy.ops.object.modifier_move_to_index(modifier='d',index=0);bpy.ops.object.modifier_apply(modifier='d')
    d=o.data;d.calc_loop_triangles();W=C@o.matrix_world;N=W.to_3x3().inverted().transposed();uv=d.uv_layers[0].data;cn=d.corner_normals;gn={g.index:keepfn(g.name) for g in o.vertex_groups}
    P=[];NN=[];UV=[];J=[];WW=[];IX=[];M={};mats=[m.name for m in d.materials]
    for t in d.loop_triangles:
        for l in t.loops:
            v=d.loops[l].vertex_index;u=uv[l].uv;nr=cn[l].vector;k=(v,round(u.x,4),round(u.y,4),t.material_index,round(nr.x,1),round(nr.y,1),round(nr.z,1))
            if k not in M:
                M[k]=len(P);P.append((W@d.vertices[v].co)[:]);NN.append((N@nr).normalized()[:]);UV.append((u.x,u.y,t.material_index));w={}
                for g in d.vertices[v].groups:
                    b=gn.get(g.group)
                    if b is not None:w[b]=w.get(b,0)+g.weight
                w=sorted(w.items(),key=lambda x:-x[1])[:4] or [(0,1)];s=sum(x[1] for x in w) or 1;w=[(a,b/s) for a,b in w]+[(0,0)]*(4-len(w));J.append([x[0] for x in w]);WW.append([x[1] for x in w])
            IX.append(M[k])
    return np.array(P),np.array(NN),np.array(UV),np.array(J,'u1'),np.array(WW),np.array(IX,'u2'),mats
def finish(f,h,P,NN,UV,J,WW,IX):
    lo,hi=P.min(0),P.max(0);h['lo']=lo.tolist();h['sz']=(hi-lo).tolist();pack(f,h,{'p':np.round((P-lo)/(hi-lo)*65535).astype('<u2').ravel(),'n':np.round(NN*127).astype('i1').ravel(),'u':np.round(np.clip(UV,0,1)*65535).astype('<u2').ravel(),'j':J.ravel(),'w':np.round(WW*255).astype('u1').ravel(),'i':IX})
def rest(arm,bones):
    o=[];
    for b,p in bones:
        W=C@arm.matrix_world@arm.data.bones[b].matrix_local;l,q=rt(W)
        if p is not None: lp,qp=rt(C@arm.matrix_world@arm.data.bones[bones[p][0]].matrix_local);qi=qp.inverted();l=qi@(l-lp);q=qi@q
        o.append([*[round(x,5) for x in l],*[round(x,5) for x in (q.x,q.y,q.z,q.w)]])
    return o
def tga(p): return Image.open(p)
def person(path,name,tris=3200,size=512,recolor=None):
    co(path);arm=imp(f'{RB}{path}/Export/{os.path.basename(path)}.fbx');have=[b.name for b in arm.data.bones];pf=next(n for n in have if n.endswith(' Pelvis'))[:-6];bones=[]
    idx={}
    for k in KEEP:
        n=pf+k
        if n not in have: print('없는 뼈',n);continue
        q=arm.data.bones[n].parent
        while q and q.name not in idx:q=q.parent
        idx[n]=len(bones);bones.append((n,idx[q.name] if q else None))
    def kf(n):
        b=arm.data.bones.get(n)
        while b and b.name not in idx:b=b.parent
        return idx[b.name] if b else 0
    P,NN,UV,J,WW,IX,mats=mesh(arm,kf,None,tris);T=glob.glob(f'{RB}{path}/Textures/*_color.tga');S=size;A=Image.new('RGBA',(S*2,S),(128,110,100,255));box=[]
    for m in mats:
        part='body' if 'body' in m else 'head' if 'head' in m else 'opacity';f=next((t for t in T if part+'_color' in t),None);q={'body':(0,0,S,S),'head':(S,0,S,S*3//4),'opacity':(S,S*3//4,S,S//4)}[part];box.append(q)
        if f:
            im=tga(f);al=im.getchannel('A') if im.mode=='RGBA' and part=='opacity' else None;im=im.convert('RGB')
            if recolor and part!='opacity':im=recolor(im,part)
            im=im.resize(q[2:],Image.LANCZOS).convert('RGBA')
            if al: im.putalpha(al.resize(q[2:],Image.LANCZOS))
            A.paste(im,q[:2])
    b=np.array(box,float)[UV[:,2].astype(int)];U=UV[:,:2]-np.floor(UV[:,:2]-1e-6*(UV[:,:2]>0));u=(b[:,0]+np.clip(U[:,0],.002,.998)*b[:,2])/(2*S);v=1-(b[:,1]+(1-np.clip(U[:,1],.002,.998))*b[:,3])/S
    finish(f'{OUT}p/{name}.bin',{'b':[[n[len(pf):],p if p is not None else -1] for n,p in bones],'r':rest(arm,bones)},P,NN,np.stack([u,v],1),J,WW,IX);A.save(f'{OUT}p/{name}.webp',quality=78,method=6);print(name,len(IX)//3,len(P),os.path.getsize(f'{OUT}p/{name}.bin')//1024,os.path.getsize(f'{OUT}p/{name}.webp')//1024,flush=True)
def animal(name,out,tris=2200,size=512):
    path='Assets/Animals/'+name;co(path);arm=imp(f'{RB}{path}/Export/{name}.fbx');bones=[];idx={}
    for b in arm.data.bones:
        if 'Footsteps' in b.name:continue
        q=b.parent
        while q and q.name not in idx:q=q.parent
        idx[b.name]=len(bones);bones.append((b.name,idx[q.name] if q else None))
    P,NN,UV,J,WW,IX,mats=mesh(arm,lambda n:idx.get(n,0),None,tris);f=glob.glob(f'{RB}{path}/Textures/*_color.tga')[0];im=Image.open(f);a=im.mode=='RGBA';im=im.resize((size,size),Image.LANCZOS);U=UV[:,:2]-np.floor(UV[:,:2]-1e-6*(UV[:,:2]>0))
    finish(f'{OUT}a/{out}.bin',{'b':[[n.split(' ',1)[1],p if p is not None else -1] for n,p in bones],'r':rest(arm,bones)},P,NN,U,J,WW,IX);im.convert('RGBA' if a else 'RGB').save(f'{OUT}a/{out}.webp',quality=78,method=6);print(out,len(IX)//3,a,os.path.getsize(f'{OUT}a/{out}.bin')//1024,os.path.getsize(f'{OUT}a/{out}.webp')//1024,mats,P.max(0)-P.min(0),flush=True)
def clip(n,a=None,b=None,fps=15):
    f=next(l.strip() for l in open('/tmp/ed/rb.txt') if l.strip().endswith('/'+n+'.max.fbx'));co(f);arm=imp(RB+f);S=bpy.context.scene;ac=arm.animation_data.action;lo,hi=(int(x) for x in ac.frame_range);a=lo if a is None else a;b=hi if b is None else min(b,hi);N=max(2,round((b-a)/30*fps));R=[];pf='Bip01 '
    pn={}
    for k in KEEP:
        q=arm.data.bones[pf+k].parent
        while q and q.name[6:] not in pn:q=q.parent
        pn[k]=q.name[6:] if q else None
    Q=np.zeros((N+1,len(KEEP),4));L=np.zeros((N+1,3))
    for i in range(N+1):
        t=a+(b-a)*i/N;S.frame_set(int(t),subframe=t%1);G={}
        for k in KEEP:
            l,q=rt(C@arm.matrix_world@arm.pose.bones[pf+k].matrix);G[k]=(l,q)
            if pn[k]:q=G[pn[k]][1].inverted()@q
            else:L[i]=l
            Q[i,KEEP.index(k)]=(q.x,q.y,q.z,q.w)
    for i in range(1,N+1): s=(Q[i]*Q[i-1]).sum(1)<0;Q[i][s]*=-1
    dr=(L[-1]-L[0])[[0,2]];k=np.linspace(0,1,N+1)[:,None];L[:,[0,2]]-=L[0,[0,2]]+dr*k;return Q,L,N,(b-a)/30,float(np.linalg.norm(dr))
