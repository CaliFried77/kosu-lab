# app/medya/kosucu.bin: telefondaki 3B koşucu (er). Başlık (JSON) + köşeler + yüzler + kumaşın 8 evresi. Eski gl.py'nin yeni beden, dize kadar şort ve bol tişörtle hâli
import os,sys,json,struct,pickle,zlib,numpy as np;K=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K);import mh,rig,insan,insancik
sys.path.append(K+'/../k3');os.chdir(K+'/../k3');import gl;os.chdir(K);sys.path=[p for p in sys.path if p!='.']
from gl import sub,vn,rotq,short,rest,RR;from scipy.spatial import cKDTree;from mathutils.bvhtree import BVHTree;from mathutils import Vector;from PIL import Image;import cv2
assert gl.rig.__file__.startswith(K) and gl.mh.__file__.startswith(K)
BN=rig.BONES;PO=json.load(open('er.json'))['poses'];NP=8;ix_=lambda W,*b:W[:,[BN.index(q) for q in b]].sum(1)
def load(mus=None,wt=None):
    if mus is None:R,P=pickle.load(open('er.pkl','rb'))
    else:insan.KIM['er']={**insan.KIM['er'],'mus':mus,'wt':wt};R,P=insan.build('er')
    J,f=short(R,P);c=RR();c.J=J;Q={k:(f(v[0],v[2]),)+tuple(v[1:]) for k,v in P.items()};rest(c);return c,Q
R0,P0=load(.05,.33);R1,P1=load(.90,.45);R,P=load();t=.47;O=insancik.frames('er')[1] # lif eğilimi: dayanıklılık → güç
MS=[rig.pose(R,p,lift=.02) for p in PO];V,Nn,Wt,Mo,Ma,Co,T,PF,cl=[],[],[],[],[],[],[],[],[];off=0
v,f,W=P['ten'];ft=ix_(W,'ayak.R','ayak.L','parmak.R','parmak.L');hid=(ft>.35)|(v[:,2]<.17)&(ft+ix_(W,'baldir.R','baldir.L')>.9);arm=ix_(W,'okol.R','okol.L','el.R','el.L','ukol.R','ukol.L');hid|=(v[:,2]>.70)&(v[:,2]<1.40)&(arm<.3);F=f[~hid[f].any(1)]
# ağız içi, göz çukuru, saçın altı: dışarıdan görünmeyen yüzler gitmesin
hv,hf=P['sac'][:2];gv,gf=P['goz'][:2];bv=BVHTree.FromPolygons(np.concatenate([v,hv,gv]).tolist(),np.concatenate([F,hf+len(v),gf+len(v)+len(hv)]).tolist());rs=np.random.default_rng(2);dd=rs.normal(size=(60,3));dd/=np.linalg.norm(dd,axis=1,keepdims=True);n0=vn(v,F);gor=np.ones(len(v),bool)
for i in np.unique(F):
    if v[i,2]>1.5:o=Vector(v[i]+n0[i]*.0015);gor[i]=any(bv.ray_cast(o,Vector(d),.6)[0] is None for d in dd if d@n0[i]>.05)
F=F[gor[F].any(1)];D_=mh.D
im=np.asarray(Image.open(D_+'skins/textures/young_lightskinned_male_diffuse2.png').convert('RGB')).astype(float)/255;z=np.load(D_+'3dobjs/base.npz');fb=mh.quads(mh.B,['body']);uv=np.zeros((len(v),2));uv[z['fvert'][fb].ravel()]=z['texco'][z['fuvs'][fb].ravel()];hh,ww=im.shape[:2];ib=cv2.GaussianBlur(im,(0,0),4);sk=ib[np.clip(((1-uv[:,1])*hh).astype(int),0,hh-1),np.clip((uv[:,0]*ww).astype(int),0,ww-1)]
def add(n,mi,v,f,W,mo=None,col=None,simk=None):
    global off
    u,ix=np.unique(f,return_inverse=True);f2=ix.reshape(f.shape);v,W=v[u],W[u];cl.append(None if simk is None else simk[:,u]);V.append(v);Nn.append(vn(v,f2));Wt.append(W);Mo.append(np.zeros_like(v) if mo is None else mo[u]);Ma.append(np.full(len(v),mi));Co.append(np.full((len(v),3),1.) if col is None else col[u]);T.append(np.concatenate([f2[:,[0,1,2]],f2[:,[0,2,3]]])+off);PF.append((off,len(v),f2));off+=len(v);print(n,len(v),len(f2))
tm=P1['ten'][0]-P0['ten'][0];bd=cKDTree(v);kum=lambda q:tm[bd.query(q,k=12)[1]].mean(1) # kumaş altındaki bedenle birlikte büyür
add('ten',0,v,F,W,tm,sk)
for n,mi in(('sac',1),('kas',1),('goz',2)):
    gv=P[n][0];cg=None
    if n=='goz':
        cg=np.full((len(gv),3),.62)
        for sg in(-1,1):k=np.unique(P[n][1]);k=k[gv[k,1]*sg>0];c=(gv[k].min(0)+gv[k].max(0))/2;d=gv-c;d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-9);cg[(gv[:,1]*sg>0)&(d[:,0]>.80)]=(.07,.045,.03)
    add(n,mi,*P[n][:3],P1[n][0]-P0[n][0],cg)
v,f,W=P['ayakkabi'][:3];_,l=insan.comp(v,f);cor=np.array([(l==i).sum()<400 for i in l]);v=v.copy();yo=0
for sg in(-1,1):s_=(sg*v[:,1]>0)&(v[:,2]<.06);c=v[s_,:2].mean(0);yo+=abs(c[1])/2;d=v[:,:2]-c;k=np.clip((.034-v[:,2])/.006,0,1)*.0055;d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6);v[s_,:2]+=(d*k[:,None])[s_]
fc=cor[f[:,0]];add('ayak',3,v,f[~fc],W);add('corap',4,v,f[fc],W)
for n,mi in(('gomlek',5),('sort',6)):
    # benzetim iki kez bölünmüş ağda; telefona bir kez bölünmüşü gider (ilk köşeler aynı sırada)
    v,f,W=P[n];v1,f1,W1=sub(v,f,W);r=np.load(n+'_r_er.npy');full=np.load(n+'_f_er.npy');u=np.arange(len(r)) if n=='gomlek' else np.unique(full[(r[full][:,:,2]<.955).any(1)]);of=O[n][1];fr=insancik.etek(O[n][3][::40//NP],O[n][0],of,16);assert len(u)==fr.shape[1]
    yer=np.full(len(r),-1);yer[u]=np.arange(len(u));f1=f1[(yer[f1]>=0).all(1)];S_=np.zeros((NP,len(v1),3));N_=np.zeros_like(S_);k=yer[:len(v1)];S_[:,k>=0]=fr[:,k[k>=0]];N_[:,k>=0]=np.stack([vn(s,of) for s in fr])[:,k[k>=0]]
    add(n,mi,r[:len(v1)],f1,W1,kum(r[:len(v1)]),None,np.concatenate([S_,N_],2))
V,Nn,Wt,Mo,Ma,Co,T=(np.concatenate(x) for x in(V,Nn,Wt,Mo,Ma,Co,T))
ix=np.argsort(-Wt,1)[:,:4];w=np.take_along_axis(Wt,ix,1);w/=w.sum(1,keepdims=True);wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1);W4=np.zeros_like(Wt);np.put_along_axis(W4,ix,wq/255.,1)
# kumaş farkı: dinlenme uzayında yer değiştirme
ci=[i for i,c in enumerate(cl) if c is not None];c0=PF[ci[0]][0];nc=off-c0;D=np.zeros((NP,nc,3));DN=np.zeros((NP,nc,3))
for k in range(NP):M=MS[k*40//NP];p_=rig.dq(V[c0:],W4[c0:],M);q=rotq(W4[c0:],M);S_=np.concatenate([cl[i][k] for i in ci]);D[k]=q.inv().apply(S_[:,:3]-p_);DN[k]=q.inv().apply(S_[:,3:])
a_=np.abs(D);rng=float(a_.max());print('kumaş farkı en çok %.3f, ort %.3f, >.125: %d'%(rng,a_.mean(),(a_>.125).any((0,2)).sum()));rng=min(rng,.16);Dq=np.clip(np.round(D/rng*127),-127,127).astype('i1')
# ortam gölgesi: dört evrede ışın say, ortalamasını al
ao=np.zeros(len(V));rs=np.random.default_rng(1);dirs=rs.normal(size=(40,3));dirs/=np.linalg.norm(dirs,axis=1,keepdims=True);allf=np.concatenate([p[2]+p[0] for p in PF])
for k in(0,2,4,6):
    M=MS[k*5];r_=V.copy();r_[c0:]+=D[k];pv=rig.dq(r_,W4,M);nn=rotq(W4,M).apply(np.concatenate([Nn[:c0],DN[k]]));bv=BVHTree.FromPolygons(pv.tolist(),allf.tolist())
    for i in range(len(V)):
        n_=nn[i];o=Vector(pv[i]+n_*.004);h=t_=0
        for d in dirs:
            c=d@n_;d=d if c>0 else -d;c=abs(c);t_+=c;r=bv.ray_cast(o,Vector(d),.45)
            if r[0] is not None:h+=c*(1-r[3]/.45)
        ao[i]+=(1-h/t_)/4
lo,hi=V.min(0)-.01,V.max(0)+.01;Pq=np.round((V-lo)/(hi-lo)*65535).astype('<u2');mr=float(np.abs(Mo).max());print('kas farkı',mr,'ayak yanı',yo)
parts=[('p',Pq),('m',np.round(Mo/mr*127).astype('i1')),('bi',ix.astype('u1')),('bw',wq.astype('u1')),('a',np.c_[Ma*20,np.round(np.clip(ao,0,1)*255)].astype('u1')),('c',np.round(np.clip(Co,0,1)*255).astype('u1')),('t',T.astype('<u2')),('d',Dq)]
H=dict(nv=len(V),nt=len(T),c0=int(c0),nc=int(nc),np=NP,lo=lo.round(5).tolist(),sz=(hi-lo).round(5).tolist(),mr=round(mr,5),mm=t,dr=round(rng,5),J={k:np.round(x,4).tolist() for k,x in R.J.items()},B=BN,o={});b=b''
for n,a in parts:b+=b'\0'*(-len(b)%4);H['o'][n]=len(b);b+=a.tobytes()
h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);d=struct.pack('<I',len(h))+h+b;open('kosucu.bin','wb').write(d);print(len(V),len(T),len(d),len(zlib.compress(d,9)));print({k:H['J'][k] for k in('hipR','kneeR','shoR','elbR','boy','ballR')},'şort',np.ptp(V[Ma==6],0),V[Ma==6].min(0),'tişört',V[Ma==5].min(0))
