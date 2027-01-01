# 스캔 나무의 가지 한 뭉치를 카드 그림으로 굽는다
import bpy,sys,math,mathutils,random
name,mat,mode,out=sys.argv[1:5]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'/tmp/ph/m/{name}/{name}.gltf')
import numpy as np
obs=[o for o in bpy.data.objects if o.type=='MESH']; o=max(obs,key=lambda o:o.dimensions.z) ; me=o.data; print([ (x.name,len(x.data.polygons),[round(d,2) for d in x.dimensions],[m.name for m in x.data.materials]) for x in obs])
M=o.matrix_world; co=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);co=co.reshape(-1,3);co=co@np.array(M.to_3x3()).T+np.array(M.translation); ps=np.empty(len(me.polygons),'i4');me.polygons.foreach_get('loop_start',ps);lv=np.empty(len(me.loops),'i4');me.loops.foreach_get('vertex_index',lv);c=co[lv[ps]]; lo,hi=co.min(0),co.max(0);print(lo,hi)
s=random.Random(int(sys.argv[5]) if len(sys.argv)>5 else 1); r=float(sys.argv[6]) if len(sys.argv)>6 else .55; H=hi[2]-lo[2]
for x in obs:
    if x is not o: bpy.data.objects.remove(x)
best=None
mi=np.empty(len(me.polygons),'i4');me.polygons.foreach_get('material_index',mi); leaf=[i for i,m in enumerate(me.materials) if mat in m.name]; L=np.isin(mi,leaf); cl=c[L]
for k in range(60):
    p=cl[s.randrange(len(cl))]; n=(np.linalg.norm(cl-p,axis=1)<r).sum(); ax=np.linalg.norm(p[:2]-(lo[:2]+hi[:2])/2)
    q=n*(1+ax)
    if p[2]>lo[2]+H*.35 and (best is None or q>best[0]): best=(q,p,n)
p=best[1];print('뭉치',p,best[2]); keep=np.linalg.norm(c-p,axis=1)<r*(1 if mode=='c' else 1)
import bmesh; me.polygons.foreach_set('select',~keep); bm=bmesh.new();bm.from_mesh(me);bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.select],context='FACES');bm.to_mesh(me);bm.free()
S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=24;S.cycles.use_denoising=False;S.render.film_transparent=True;S.render.resolution_x=S.render.resolution_y=512;S.cycles.transparent_max_bounces=24;S.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=1.3
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=r*2.05;co_=bpy.data.objects.new('c',cam);S.collection.objects.link(co_);S.camera=co_; d=mathutils.Vector((p[0]-(lo[0]+hi[0])/2,p[1]-(lo[1]+hi[1])/2,.35)).normalized(); co_.location=mathutils.Vector(p)+d*6; co_.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
S.render.filepath=out;bpy.ops.render.render(write_still=True)
