# app/medya/kosucu.bin: telefondaki 3B koşucu. Başlık (JSON) + köşeler + yüzler + kumaşın 8 evresi.
import sys,json,struct,numpy as np;sys.path.insert(0,'.');import mh,rig,mesh,kosucu
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image
BN=rig.BONES;NP=8
def short(R,P):
    """bacakları motorun boyuna (,874 m) kısalt: gölgelendiricide yalnız dönme kalsın"""
    J=R.J;M={b:np.eye(4) for b in BN};F=R.F
    for q in 'RL':
        l=np.linalg.norm(J['knee'+q]-J['hip'+q])+np.linalg.norm(J['ank'+q]-J['knee'+q]);k=.874/l;S='.'+q
        def st(b,h,h2):A=np.eye(4);A[:3,:3]=F[b]@np.diag([1,1,k])@F[b].T;A[:3,3]=h2-A[:3,:3]@h;return A
        M['but'+S]=st('but'+S,J['hip'+q],J['hip'+q]);kn=(M['but'+S]@np.r_[J['knee'+q],1])[:3];M['baldir'+S]=st('baldir'+S,J['knee'+q],kn);an=(M['baldir'+S]@np.r_[J['ank'+q],1])[:3]
        for b in('ayak','parmak'):A=np.eye(4);A[:3,3]=an-J['ank'+q];M[b+S]=A
    dz=np.array([0,0,(M['ayak.R']@np.r_[J['ankR'],1])[2]-J['ankR'][2]]);own={'knee':'but','ank':'baldir','ball':'ayak'}
    nJ={k:((M[own[k[:-1]]+'.'+k[-1]]@np.r_[v,1])[:3] if k[:-1] in own else v)-dz for k,v in J.items()}
    f=lambda v,W:rig.skin(v,W,M)-dz
    return nJ,f
class RR:pass
def load(mus,wt):
    R,P=mesh.build(mus,wt);J,f=short(R,P);r=RR();r.J=J;Q={k:(f(v[0],v[2]),)+tuple(v[1:]) for k,v in P.items()};c=RR();c.J=J;rest(c);return c,Q
def rest(c):
    J=c.J;F={};X,Z,fr,N=rig.X,rig.Z,rig.fr,rig.N
    F['pelvis']=F['bel']=F['gogus']=F['boyun']=F['bas']=fr(Z,X)
    for q in 'RL':
        S='.'+q;F['but'+S]=fr(J['knee'+q]-J['hip'+q],X);F['baldir'+S]=fr(J['ank'+q]-J['knee'+q],X);F['ayak'+S]=F['parmak'+S]=F['omuz'+S]=fr(Z,X);ua=N(J['elb'+q]-J['sho'+q]);fa=N(J['wri'+q]-J['elb'+q]);F['ukol'+S]=fr(ua,fa);F['okol'+S]=F['el'+S]=fr(fa,fa*(ua@fa)-ua)
    c.F=F
def vn(v,f):
    a,b,c,d=(v[f[:,j]] for j in range(4));fn=np.cross(c-a,d-b);n=np.zeros_like(v)
    for j in range(4):np.add.at(n,f[:,j],fn)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def sub(v,f,W):
    e={};vs=[*v];ws=[*W];nf=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in e:e[k]=len(vs);vs.append((v[a]+v[b])/2);ws.append((W[a]+W[b])/2)
        return e[k]
    for q in f:
        cc=len(vs);vs.append(v[q].mean(0));ws.append(W[q].mean(0));m=[mid(q[i],q[(i+1)%4]) for i in range(4)]
        for i in range(4):nf.append((q[i],m[i],cc,m[(i-1)%4]))
    return np.array(vs),np.array(nf),np.array(ws)
def rotq(W,M):
    from scipy.spatial.transform import Rotation as Ro
    q=Ro.from_matrix(np.stack([M[b][:3,:3] for b in BN])).as_quat();s=np.sign(np.einsum('vi,bi->vb',q[W.argmax(1)],q));s[s==0]=1;Q=(W*s)@q;return Ro.from_quat(Q)
if __name__=='__main__':
    PO=json.load(open('p40.json'))['poses']
    R0,P0=load(.15,.30);R1,P1=load(1.,.42)   # lif eğilimi: dayanıklılık → güç
    R,P=load(.55,.35);t=.47
    MS=[rig.pose(R,p,lift=.02) for p in PO];V=[];Nn=[];Wt=[];Mo=[];Ma=[];Co=[];T=[];off=0;cl=[]
    v,f,W=P['ten'];sel=np.zeros(0)
    ft=W[:,[BN.index(b) for b in('ayak.R','ayak.L','parmak.R','parmak.L')]].sum(1);hid=(ft>.35)|(v[:,2]<.17)&(ft+W[:,[BN.index('baldir.R'),BN.index('baldir.L')]].sum(1)>.9);arm=W[:,[BN.index(b) for b in('okol.R','okol.L','el.R','el.L','ukol.R','ukol.L')]].sum(1);tor=(v[:,2]>.80)&(v[:,2]<1.42)&(arm<.3)
    F=f[~(hid|tor)[f].any(1)]
    # ağız içi, göz çukuru, saçın altı: dışarıdan görünmeyen yüzler gitmesin
    hv,hf=P['sac'][:2];gv,gf_=P['goz'][:2];AV=np.concatenate([v,hv,gv]);AF=np.concatenate([F,hf+len(v),gf_+len(v)+len(hv)]);bv=BVHTree.FromPolygons(AV.tolist(),AF.tolist());rs=np.random.default_rng(2);dd=rs.normal(size=(60,3));dd/=np.linalg.norm(dd,axis=1,keepdims=True);n0=vn(v,F);head=v[:,2]>1.5;gor=np.ones(len(v),bool)
    for i in np.unique(F):
        if head[i]:o=Vector(v[i]+n0[i]*.0015);gor[i]=any(bv.ray_cast(o,Vector(d),.6)[0] is None for d in dd if d@n0[i]>.05)
    F=F[gor[F].any(1)]
    im=np.asarray(Image.open(kosucu.MHD+'skins/textures/young_lightskinned_male_diffuse2.png').convert('RGB')).astype(float)/255;z=np.load(kosucu.MHD+'3dobjs/base.npz');fb=mh.quads(mh.B,['body']);uvv=np.zeros((len(v),2));uvv[z['fvert'][fb].ravel()]=z['texco'][z['fuvs'][fb].ravel()];hh,ww=im.shape[:2]
    import cv2;ib=cv2.GaussianBlur(im,(0,0),4);sk=ib[np.clip(((1-uvv[:,1])*hh).astype(int),0,hh-1),np.clip((uvv[:,0]*ww).astype(int),0,ww-1)]
    # içe bakan ağız/göz çukuru yüzleri dışarıda kalsın diye: başın içindekiler
    def add(n,mi,v,f,W,mo=None,col=None,simk=None):
        global off
        u,ix=np.unique(f,return_inverse=True);f2=ix.reshape(f.shape);v,W=v[u],W[u]
        if simk is None:cl.append(None)
        else:cl.append((simk[:,u],))
        V.append(v);Nn.append(vn(v,f2));Wt.append(W);Mo.append(np.zeros_like(v) if mo is None else mo[u]);Ma.append(np.full(len(v),mi));Co.append(np.full((len(v),3),1.) if col is None else col[u]);T.append(np.concatenate([f2[:,[0,1,2]],f2[:,[0,2,3]]])+off);PF.append((off,len(v),f2));off+=len(v);print(n,len(v),len(f2))
    PF=[]
    add('ten',0,v,F,W,P1['ten'][0]-P0['ten'][0],sk)
    for n,mi in(('sac',1),('kas',1),('goz',2)):
        gv=P[n][0];cg=None
        if n=='goz':
            cg=np.full((len(gv),3),.62)
            for sg in(-1,1):
                k=np.unique(P[n][1]);k=k[gv[k,1]*sg>0];c=(gv[k].min(0)+gv[k].max(0))/2;d=gv-c;d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-9);cg[(gv[:,1]*sg>0)&(d[:,0]>.80)]=(.07,.045,.03)
        add(n,mi,*P[n][:3],P1[n][0]-P0[n][0],cg)
    v,f,W=P['ayakkabi'][:3];_,l=mesh.comp(v,f);cor=np.array([(l==i).sum()<400 for i in l]);v=v.copy()
    for sg in(-1,1):s_=(sg*v[:,1]>0)&(v[:,2]<.06);c=np.array([.085,sg*.197]);d=v[:,:2]-c;k=np.clip((.034-v[:,2])/.006,0,1)*.0055;d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6);v[s_,:2]+=(d*k[:,None])[s_]
    fc=cor[f[:,0]];add('ayak',3,v,f[~fc],W);add('corap',4,v,f[fc],W)
    for n,mi in(('gomlek',5),('sort',6)):
        # benzetim iki kez bölünmüş ağda; telefona bir kez bölünmüşü gider (ilk köşeler aynı sırada)
        v,f,W=P[n];mo=P1[n][0]-P0[n][0] if len(P1[n][0])==len(v) and len(P0[n][0])==len(v) else None
        v1,f1,W1=sub(v,f,W);sim=kosucu.tuck(n,np.load(n+'_r.npy'),np.load(n+'_f.npy'),np.load(n+'_sim.npy'))
        full=np.load(n+'_f.npy');nrm=np.stack([vn(s,full)[:len(v1)] for s in sim[::40//NP]]);S_=sim[::40//NP][:,:len(v1)]
        v2=np.load(n+'_r.npy')[:len(v1)]
        if mo is not None:_v,_f,mo=sub(mo,f,np.zeros((len(mo),1)))[0],0,0;mo=_v
        if n=='sort':f1=f1[(v2[f1][:,:,2]<.985).all(1)];S_=S_+nrm*(np.clip((v2[:,2]-.93)/.03,0,1)*-.012)[None,:,None]
        add(n,mi,v2,f1,W1,mo,None,np.concatenate([S_,nrm],2))
    V,Nn,Wt,Mo,Ma,Co,T=(np.concatenate(x) for x in(V,Nn,Wt,Mo,Ma,Co,T))
    # ağırlık: en büyük 4
    ix=np.argsort(-Wt,1)[:,:4];w=np.take_along_axis(Wt,ix,1);w/=w.sum(1,keepdims=True);wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1);W4=np.zeros_like(Wt);np.put_along_axis(W4,ix,wq/255.,1)
    # kumaş farkı: dinlenme uzayında yer değiştirme + normal
    ci=[i for i,c in enumerate(cl) if c is not None];c0=PF[ci[0]][0];nc=off-c0;D=np.zeros((NP,nc,3));DN=np.zeros((NP,nc,3))
    for k in range(NP):
        M=MS[k*40//NP];sk_=rig.dq(V[c0:],W4[c0:],M);q=rotq(W4[c0:],M);S_=np.concatenate([cl[i][0][k] for i in ci]);D[k]=q.inv().apply(S_[:,:3]-sk_);DN[k]=q.inv().apply(S_[:,3:])
    rng=float(np.abs(D).max());print('kumaş farkı en çok',rng,'ort',np.abs(D).mean());rng=min(rng,.125);Dq=np.clip(np.round(D/rng*127),-127,127).astype('i1');DNq=np.round(DN*127).astype('i1')
    # ortam gölgesi: dört evrede ışın say, ortalamasını al
    ao=np.zeros(len(V));rs=np.random.default_rng(1);dirs=rs.normal(size=(40,3));dirs/=np.linalg.norm(dirs,axis=1,keepdims=True);allf=np.concatenate([p[2]+p[0] for p in PF])
    for k in(0,2,4,6):
        M=MS[k*5];rest_=V.copy();rest_[c0:]+=D[k];pv=rig.dq(rest_,W4,M);nn=rotq(W4,M).apply(np.concatenate([Nn[:c0],DN[k]]));bv=BVHTree.FromPolygons(pv.tolist(),allf.tolist())
        for i in range(len(V)):
            n_=nn[i];o=Vector(pv[i]+n_*.004);h=t_=0
            for d in dirs:
                c=d@n_;d=d if c>0 else -d;c=abs(c);t_+=c;r=bv.ray_cast(o,Vector(d),.45)
                if r[0] is not None:h+=c*(1-r[3]/.45)
            ao[i]+=(1-h/t_)/4
    lo,hi=V.min(0)-.01,V.max(0)+.01;Pq=np.round((V-lo)/(hi-lo)*65535).astype('<u2');mr=float(np.abs(Mo).max());print('kas farkı',mr)
    col=np.clip(Co,0,1)
    parts=[('p',Pq),('m',np.round(Mo/mr*127).astype('i1')),('bi',ix.astype('u1')),('bw',wq.astype('u1')),('a',np.c_[Ma*20,np.round(np.clip(ao,0,1)*255)].astype('u1')),('c',np.round(col*255).astype('u1')),('t',T.astype('<u2')),('d',Dq)]
    H=dict(nv=len(V),nt=len(T),c0=int(c0),nc=int(nc),np=NP,lo=lo.round(5).tolist(),sz=(hi-lo).round(5).tolist(),mr=round(mr,5),mm=t,dr=round(rng,5),J={k:np.round(x,4).tolist() for k,x in R.J.items()},B=BN,o={});b=b''
    for n,a in parts:
        b+=b'\0'*(-len(b)%4);H['o'][n]=len(b);b+=a.tobytes()
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open('kosucu.bin','wb').write(struct.pack('<I',len(h))+h+b);import zlib;d=open('kosucu.bin','rb').read();print(len(V),len(T),len(d),len(zlib.compress(d,9)))
