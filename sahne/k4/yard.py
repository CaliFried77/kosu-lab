# Blender yardımcıları: ağ, ışıyan malzeme, tüp, numpy ağ
import bpy,sys,math,os,numpy as np
K3=os.path.dirname(os.path.abspath(__file__))+'/../k3';sys.path.insert(0,K3)
from kosucu import mat,G
C=None
def emis(n,c,e):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');x=t.nodes.new('ShaderNodeEmission');x.inputs[0].default_value=(*c,1);x.inputs[1].default_value=e;t.links.new(x.outputs[0],o.inputs[0]);return m
def mesh_(n,v,f,m=None,smooth=False):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(p) for p in v],[],f);o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o)
    if m:me.materials.append(m)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def boxg(x0,x1,y0,y1,z0,z1):return [(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def join(parts):
    v=[];f=[]
    for a,b in parts:o=len(v);v+=list(a);f+=[tuple(i+o for i in q) for q in b]
    return v,f
def cylg(p,q,r,n=16,r2=None,cap=True):
    p=np.array(p,float);q=np.array(q,float);d=q-p;d/=np.linalg.norm(d);u=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0]);u/=np.linalg.norm(u);w=np.cross(d,u);r2=r if r2 is None else r2;v=[];f=[]
    for c,rr in((p,r),(q,r2)):
        for i in range(n):a=2*math.pi*i/n;v.append(tuple(c+rr*(math.cos(a)*u+math.sin(a)*w)))
    for i in range(n):f.append((i,(i+1)%n,n+(i+1)%n,n+i))
    if cap:f+=[tuple(range(n))[::-1],tuple(range(n,2*n))]
    return v,f
def elg(c,r,seg=20,ring=12,rot=0.):
    v=[];f=[];cs,sn=math.cos(rot),math.sin(rot)
    for i in range(ring+1):
        t=math.pi*i/ring
        for j in range(seg):
            a=2*math.pi*j/seg;x,y,z=r[0]*math.sin(t)*math.cos(a),r[1]*math.sin(t)*math.sin(a),r[2]*math.cos(t);v.append((c[0]+x*cs+z*sn,c[1]+y,c[2]-x*sn+z*cs))
    for i in range(ring):
        for j in range(seg):a=i*seg+j;b=i*seg+(j+1)%seg;f.append((a,a+seg,b+seg,b))
    return v,f
def bev(o,w,s=2):b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=s;b.limit_method='ANGLE';return o
def smo(o,a=40):
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));m=o.modifiers.new('en','EDGE_SPLIT');m.split_angle=math.radians(a);return o
def npm(n,V,F,m=None,smooth=False,**at):
    """büyük ağ: V (k,3), F (m,4) ya da (m,3); at: nokta başına sayı öznitelikleri"""
    V=np.asarray(V,'f4');F=np.asarray(F,'i4');me=bpy.data.meshes.new(n);me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());k=F.shape[1];me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(len(F),dtype='i4')*k)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(F))
    for a,v in at.items():me.attributes.new(a,'FLOAT','POINT').data.foreach_set('value',np.asarray(v,'f4'))
    me.update();me.validate();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o)
    if m:me.materials.append(m)
    return o
def tube(P,r,n=10,cap=True):
    """nokta dizisi boyunca tüp; r sayı ya da dizi"""
    P=np.asarray(P,float);r=np.broadcast_to(np.asarray(r,float),(len(P),));T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);u=np.cross(T[0],[0,0,1.] if abs(T[0][2])<.9 else [1.,0,0]);u/=np.linalg.norm(u);v=[];f=[]
    for p,t,q in zip(P,T,r):
        u=u-t*(u@t);u/=np.linalg.norm(u);w=np.cross(t,u)
        for i in range(n):a=2*math.pi*i/n;v.append(tuple(p+q*(math.cos(a)*u+math.sin(a)*w)))
    for k in range(len(P)-1):
        for i in range(n):f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    if cap:f+=[tuple(range(n))[::-1],tuple(range((len(P)-1)*n,len(P)*n))]
    return v,f
