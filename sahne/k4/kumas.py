# kumaş benzetimi: tişört ve şort, koşan gövdenin üstünde; son döngü dikişsiz hâle getirilir. cloth.py gomlek|sort
import bpy,sys,json,pickle,struct,os,time,numpy as np;os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import rig,insan as mesh
from scipy.spatial import cKDTree
KIM=sys.argv[1];K=sys.argv[2];NC=int(sys.argv[3]) if len(sys.argv)>3 else 3;SUF='_'+KIM
import hareket;R,P=pickle.load(open(KIM+'.pkl','rb'));MS=hareket.kemikler(KIM);N=len(MS);PRE=24;SET=8
def pc2(fn,fr):
    a=np.asarray(fr,'<f4')
    with open(fn,'wb') as h:h.write(struct.pack('<12siiffi',b'POINTCACHE2\0',1,a.shape[1],0.,1.,a.shape[0]));h.write(a.tobytes())
def track(v,W):
    # başta dinlenme pozu, sonra koşuya geçiş, sonra döngüler
    run=[rig.dq(v,W,M) for M in MS];e=lambda t:t*t*(3-2*t);out=[v]*SET
    out+=[v*(1-e((i+1)/PRE))+run[(i-PRE)%N]*e((i+1)/PRE) for i in range(PRE)];return out+run*NC
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
def obj(n,v,f):me=bpy.data.meshes.new(n);me.from_pydata(v.tolist(),[],f.tolist());o=bpy.data.objects.new(n,me);C.objects.link(o);return o
def cache(o,fr,n):
    fn=os.getcwd()+'/'+n+'.pc2';pc2(fn,fr);m=o.modifiers.new('mc','MESH_CACHE');m.cache_format='PC2';m.filepath=fn;m.interpolation='LINEAR';m.frame_start=1;return m
# gövde çarpışması (dirsekten aşağısı ve baş dışarıda; kol gövdeye çok yakınken kumaşı ezmesin)
v,f,W=P['ten'];ex=[rig.BONES.index(b) for b in rig.BONES if b[:3] in('oko','el.','bas','aya','par')];keep=W[:,ex].sum(1)<.5
if K=='sort':keep&=(v[:,2]<1.2)&(v[:,2]>.49)
else:keep&=v[:,2]>.82
if K=='gomlek' and KIM=='er':v=v+mesh.nrm(v,f)*(np.clip((1.20-v[:,2])/.17,0,1)*.016)[:,None] # şortun kalınlığı kadar şişir: etek belin üstünde takılmadan aksın
F=f[keep[f].all(1)];bv,bf,bW,_=mesh.compact(v,F,W);b=obj('govde',bv,bf);cache(b,track(bv,bW),'c_govde_'+K+SUF)
c=b.modifiers.new('col','COLLISION');b.collision.thickness_outer=.006;b.collision.thickness_inner=.02;b.collision.cloth_friction=6
# kumaş: bir kez böl, ağırlıkları aktar
v,f,W=P[K]
def subdiv(v,f,W):
    e={};vs=[*v];ws=[*W];nf=[]
    def mid(a,b_):
        k=(min(a,b_),max(a,b_))
        if k not in e:e[k]=len(vs);vs.append((v[a]+v[b_])/2);ws.append((W[a]+W[b_])/2)
        return e[k]
    for q in f:
        cc=len(vs);vs.append(v[q].mean(0));ws.append(W[q].mean(0));m=[mid(q[i],q[(i+1)%4]) for i in range(4)]
        for i in range(4):nf.append((q[i],m[i],cc,m[(i-1)%4]))
    return np.array(vs),np.array(nf),np.array(ws)
lv=2 if K=='gomlek' else 2
for _ in range(lv):v,f,W=subdiv(v,f,W)
# bölünmüş yüzeyi yumuşat (kenarlar yerinde)
ed=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);ue,ct=np.unique(np.sort(ed,1),axis=0,return_counts=True);bd=np.zeros(len(v),bool);bd[ue[ct==1].ravel()]=1
for _ in range(4):
    s=np.zeros_like(v);n=np.zeros(len(v));np.add.at(s,ue[:,0],v[ue[:,1]]);np.add.at(s,ue[:,1],v[ue[:,0]]);np.add.at(n,ue[:,0],1);np.add.at(n,ue[:,1],1);v=np.where(bd[:,None],v,.5*v+.5*s/n[:,None])
J=R.J
if K=='gomlek':
    pin=np.clip((v[:,2]-1.475)/.035,0,1)*(np.abs(v[:,1])<.12);mass=.20;bend=1.6 if KIM=='er' else 1.0 # kalın pamuklu
else:pin=np.clip((v[:,2]-1.01)/.03,0,1);mass=.12;bend=.25
v=mesh.disari(v,bv,bf,.007) # gövdenin içinde kalan köşeyi dışarı it
o=obj('kumas',v,f);tr=track(v,W);cache(o,tr,'c_kumas_'+K+SUF)
g=o.vertex_groups.new(name='pin')
for i in np.nonzero(pin>0)[0]:g.add([int(i)],float(pin[i]),'REPLACE')
m=o.modifiers.new('cl','CLOTH');s=m.settings;s.quality=12;s.mass=mass;s.air_damping=float(os.environ.get('AIR',1.2));s.tension_stiffness=s.compression_stiffness=12;s.shear_stiffness=4;s.bending_stiffness=bend;s.tension_damping=s.compression_damping=6;s.shear_damping=4;s.bending_damping=.4
s.vertex_group_mass='pin';s.pin_stiffness=1;s.time_scale=1.0
q=m.collision_settings;q.collision_quality=4;q.distance_min=.005;q.use_self_collision=False
S.render.fps=60;S.render.fps_base=1.0112;S.gravity=(0,0,-9.81);T=SET+PRE+N*NC;S.frame_start=1;S.frame_end=T;m.point_cache.frame_end=T
# koşarken karşıdan esen hava
bpy.ops.object.effector_add(type='WIND',location=(3,0,1));w=bpy.context.object;w.rotation_euler=(0,-np.pi/2,0);w.field.strength=float(os.environ.get('WIND',18));w.field.noise=1.0;w.field.flow=.3
t0=time.time();out=[]
for fr in range(1,T+1):
    S.frame_set(fr);dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);me=e.data;a=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',a);out.append(a.reshape(-1,3).copy())
    if fr%20==0:print(fr,round(time.time()-t0,1),flush=True)
out=np.array(out);L=out[-N:];Lp=out[-2*N:-N]
# son iki döngüyü kaynaştır: ortada sonuncu, başta bir öncekinin devamı
drift=np.abs(out[-1]-out[-1-N]).max();x=6;res=L.copy()
prev=out[-N-x:-N]  # döngünün başından hemen önceki kareler
for i in range(x):
    k=(i+1)/(x+1);k=k*k*(3-2*k);res[N-x+i]=L[N-x+i]*(1-k)+prev[i]*k
import kirisik
if K=='gomlek':res=kirisik.yumusat(res,v,f)
np.save(K+'_tum%s.npy'%SUF,out);np.save(K+'_sim%s.npy'%SUF,res.astype('f4'));np.save(K+'_f%s.npy'%SUF,f.astype('u2'));np.save(K+'_w%s.npy'%SUF,W.astype('f4'));np.save(K+'_r%s.npy'%SUF,v.astype('f4'));print('bitti',K,res.shape,'fark',drift,round(time.time()-t0))
