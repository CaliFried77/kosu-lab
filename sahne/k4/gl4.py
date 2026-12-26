# app/medya/kosucu-er.bin, kosucu-ka.bin: telefondaki 3B koşucular; videodakiyle aynı beden, yüz ve kıyafet. Başlık (JSON) + köşeler + yüzler + kumaşın 8 evresi. gl4.py er|ka
import os,sys,json,struct,pickle,zlib,numpy as np;K=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K);import mh,rig,insan,insancik,hareket
sys.path.append(K+'/../k3');os.chdir(K+'/../k3');import gl;os.chdir(K);sys.path=[p for p in sys.path if p!='.']
from gl import sub,vn,rotq,short,rest,RR;from scipy.spatial import cKDTree;from mathutils.bvhtree import BVHTree;from mathutils import Vector;from PIL import Image;import cv2
assert gl.rig.__file__.startswith(K) and gl.mh.__file__.startswith(K)
KIM=sys.argv[1];ER=KIM=='er';VR=insancik.VR[KIM];BN=rig.BONES;NP=16;ix_=lambda W,*b:W[:,[BN.index(q) for q in b]].sum(1)
def load(mus=None,wt=None):
    """→ bacağı motorun boyuna indirilmiş iskelet ve parçalar, indirme işlevi, asıl parçalar"""
    if mus is None:R,P=pickle.load(open(KIM+'.pkl','rb'))
    else:insan.KIM[KIM]={**insan.KIM[KIM],'mus':mus,'wt':wt};R,P=insan.build(KIM)
    J,f=short(R,P);c=RR();c.J=J;rest(c);return c,{k:(f(v[0],v[2]),)+tuple(v[1:]) for k,v in P.items() if isinstance(v,tuple)},f,P
P0,P1=(load(*u)[1] for u in (((.05,.33),(.90,.45)) if ER else ((.08,.26),(.80,.36))));R,P,kis,Pu=load();t=.47 # lif eğilimi: dayanıklılık → güç
def ara(a):t=np.arange(NP)*40/NP;i=t.astype(int);w_=(t-i).reshape((-1,)+(1,)*(a.ndim-1));return a[i]*(1-w_)+a[(i+1)%40]*w_ # 40 kareden NP evre
O=insancik.frames(KIM)[1];MU=hareket.kemikler(KIM) # benzetimin pozları: kumaş farkı asıl boydaki iskelette ölçülür, kemiğe göre saklanır
V,Vu,Nn,Wt,Mo,Ma,Co,T,PF,cl=[],[],[],[],[],[],[],[],[],[];off=0
v,f,W=P['ten'];v=v+.30*Pu['gul'];vu=Pu['ten'][0]+.30*Pu['gul'];ft=ix_(W,'ayak.R','ayak.L','parmak.R','parmak.L');hid=(ft>.35)|(v[:,2]<.17)&(ft+ix_(W,'baldir.R','baldir.L')>.9);arm=ix_(W,'okol.R','okol.L','el.R','el.L','ukol.R','ukol.L');hid|=(v[:,2]>(.70 if ER else .24))&(v[:,2]<1.40)&(arm<.3)&(np.abs(v[:,1])<.3);F=f[~hid[f].any(1)]
# ağız içi, göz çukuru, saçın altı: dışarıdan görünmeyen yüzler gitmesin
hv,hf=P['sac'][:2];gv,gf=P['goz'][:2];bv=BVHTree.FromPolygons(np.concatenate([v,hv,gv]).tolist(),np.concatenate([F,hf+len(v),gf+len(v)+len(hv)]).tolist());rs=np.random.default_rng(2);dd=rs.normal(size=(60,3));dd/=np.linalg.norm(dd,axis=1,keepdims=True);n0=vn(v,F);gor=np.ones(len(v),bool)
for i in np.unique(F):
    if v[i,2]>1.5:o=Vector(v[i]+n0[i]*.0015);gor[i]=any(bv.ray_cast(o,Vector(d),.6)[0] is None for d in dd if d@n0[i]>.05)
F=F[gor[F].any(1)];D_=mh.D
im=np.asarray(Image.open(D_+'skins/textures/'+VR['deri']).convert('RGB')).astype(float)/255;z=np.load(D_+'3dobjs/base.npz');fb=mh.quads(mh.B,['body']);uv=np.zeros((len(v),2));uv[z['fvert'][fb].ravel()]=z['texco'][z['fuvs'][fb].ravel()];hh,ww=im.shape[:2];ib=cv2.GaussianBlur(im,(0,0),4);sk=ib[np.clip(((1-uv[:,1])*hh).astype(int),0,hh-1),np.clip((uv[:,0]*ww).astype(int),0,ww-1)]
sc=P['sac'][0];d_,i_=cKDTree(sc).query(v);sk=sk+(np.asarray(VR['sac'])**(1/2.2)*1.05-sk)*(np.clip((.010-d_)/.006,0,1)*(((sc[i_]-v)*n0).sum(1)>-.002)*(v[:,2]>1.55))[:,None] # saçın dibi: ten saç renginde, kenarda delik kalmaz
duz=lambda c,n:np.tile(np.asarray(c)**(1/2.2),(n,1)) # doğrusal renk → dosyadaki renk
def add(n,mi,v,vu,f,W,mo=None,col=None,simk=None):
    global off
    u,ix=np.unique(f,return_inverse=True);f2=ix.reshape(f.shape);v,vu,W=v[u],vu[u],W[u];cl.append(None if simk is None else simk[:,u]);V.append(v);Vu.append(vu);Nn.append(vn(v,f2));Wt.append(W);Mo.append(np.zeros_like(v) if mo is None else mo[u]);Ma.append(np.full(len(v),mi));Co.append(col[u]);T.append(np.concatenate([f2[:,[0,1,2]],f2[:,[0,2,3]]])+off);PF.append((off,len(v),f2));off+=len(v);print(n,len(v),len(f2))
tm=P1['ten'][0]-P0['ten'][0];bd=cKDTree(v);kum=lambda q:tm[bd.query(q,k=12)[1]].mean(1) # kumaş altındaki bedenle birlikte büyür
add('ten',0,v,vu,F,W,tm,sk)
for n,mi in(('sac',1),('kas',1),('goz',2)):
    gv=P[n][0];cg=duz(VR['kas' if n=='kas' else 'sac'],len(gv))
    if n=='goz':
        cg=np.full((len(gv),3),.62)
        for sg in(-1,1):k=np.unique(P[n][1]);k=k[gv[k,1]*sg>0];c=(gv[k].min(0)+gv[k].max(0))/2;d=gv-c;d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-9);cg[(gv[:,1]*sg>0)&(d[:,0]>.80)]=(.07,.045,.03)
    add(n,mi,gv,Pu[n][0],*P[n][1:3],P1[n][0]-P0[n][0],cg)
v,f,W=P['ayakkabi'][:3];_,l=insan.comp(v,f);cor=np.array([(l==i).sum()<400 for i in l]);v=v.copy();vu=Pu['ayakkabi'][0].copy();yo=0
for sg in(-1,1): # taban köpüğü dışa taşar
    s_=(sg*v[:,1]>0)&(v[:,2]<.075);c=v[s_,:2].mean(0);yo+=abs(c[1])/2;d=v[:,:2]-c;k=np.clip((.046-v[:,2])/.010,0,1)*(.0085+.004*np.clip((-.02-v[:,0])/.05,0,1));d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6)
    for q in(v,vu):q[s_,:2]+=(d*k[:,None])[s_]
fc=cor[f[:,0]];ctop=v[np.unique(f[fc]),2].max();add('ayak',3,v,vu,f[~fc],W,None,duz(VR['pabuc'],len(v)));add('corap',4,v,vu,f[fc],W,None,duz(VR['corap'],len(v)))
if not ER:
    v,f,W=P['tayt'];it=lambda q:q+vn(q,f)*.004;add('tayt',7,it(v),it(Pu['tayt'][0]),f,W,P1['tayt'][0]-P0['tayt'][0],duz(VR['tayt'],len(v)))
for n,mi in(('gomlek',5),('sort',6))[:1+ER]:
    # benzetim iki kez bölünmüş ağda; telefona bir kez bölünmüşü gider (ilk köşeler aynı sırada)
    v,f,W=P[n];v1,f1,W1=sub(v,f,W);r=np.load('%s_r_%s.npy'%(n,KIM)).astype(float);full=np.load('%s_f_%s.npy'%(n,KIM)).astype(int);u=np.arange(len(r)) if n=='gomlek' else np.unique(full[(r[full][:,:,2]<.955).any(1)]);of=O[n][1];fr=ara(O[n][3]);assert len(u)==fr.shape[1]
    yer=np.full(len(r),-1);yer[u]=np.arange(len(u));f1=f1[(yer[f1]>=0).all(1)];S_=np.zeros((NP,len(v1),3));N_=np.zeros_like(S_);k=yer[:len(v1)];S_[:,k>=0]=fr[:,k[k>=0]];N_[:,k>=0]=np.stack([vn(s,of) for s in fr])[:,k[k>=0]]
    r1=r[:len(v1)];add(n,mi,kis(r1,W1),r1,f1,W1,kum(kis(r1,W1)),duz(VR['tis' if n=='gomlek' else 'sort'],len(v1)),np.concatenate([S_,N_],2))
V,Vu,Nn,Wt,Mo,Ma,Co,T=(np.concatenate(x) for x in(V,Vu,Nn,Wt,Mo,Ma,Co,T))
ix=np.argsort(-Wt,1)[:,:4];w=np.take_along_axis(Wt,ix,1);w/=w.sum(1,keepdims=True);wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1);W4=np.zeros_like(Wt);np.put_along_axis(W4,ix,wq/255.,1)
# kumaş farkı: dinlenme uzayında yer değiştirme
ci=[i for i,c in enumerate(cl) if c is not None];c0=PF[ci[0]][0];nc=off-c0;D=np.zeros((NP,nc,3));DN=np.zeros((NP,nc,3))
MP=ara(np.array([[m[b] for b in BN] for m in MU]));U_,_,Vh=np.linalg.svd(MP[...,:3,:3]);MP[...,:3,:3]=U_@Vh;MP=[dict(zip(BN,m)) for m in MP]
for k in range(NP):M=MP[k];p_=rig.dq(Vu[c0:],W4[c0:],M);q=rotq(W4[c0:],M);S_=np.concatenate([cl[i][k] for i in ci]);D[k]=q.inv().apply(S_[:,:3]-p_);DN[k]=q.inv().apply(S_[:,3:])
# tek köşelik sıçramayı komşularına uydur (kendine takılan kumaş kara leke yapıyordu)
e_=np.concatenate([p[2][:,[i,(i+1)%4]]+p[0]-c0 for p in PF if p[0]>=c0 for i in range(4)]);e_=np.concatenate([e_,e_[:,::-1]]);cn=np.bincount(e_[:,0],minlength=nc)[None,:,None];top=0
for _ in range(12):
    s=np.zeros_like(D);np.add.at(s,(slice(None),e_[:,0]),D[:,e_[:,1]]);s/=cn;b_=np.linalg.norm(D-s,axis=2)>.010;top+=b_.sum();D=np.where(b_[...,None],s,D)
print('sıçrama',top)
a_=np.abs(D);rng=float(a_.max());print('kumaş farkı en çok %.3f, ort %.3f, >.125: %d'%(rng,a_.mean(),(a_>.125).any((0,2)).sum()));rng=min(rng,.16);Dq=np.clip(np.round(D/rng*127),-127,127).astype('i1')
# ortam gölgesi: dört evrede ışın say, ortalamasını al
ao=np.zeros(len(V));rs=np.random.default_rng(1);dirs=rs.normal(size=(40,3));dirs/=np.linalg.norm(dirs,axis=1,keepdims=True);allf=np.concatenate([p[2]+p[0] for p in PF])
for k in range(0,NP,NP//4):
    M=MP[k];r_=Vu.copy();r_[c0:]+=D[k];pv=rig.dq(r_,W4,M);nn=rotq(W4,M).apply(np.concatenate([Nn[:c0],DN[k]]));bv=BVHTree.FromPolygons(pv.tolist(),allf.tolist())
    for i in range(len(V)):
        n_=nn[i];o=Vector(pv[i]+n_*.004);h=t_=0
        for d in dirs:
            c=d@n_;d=d if c>0 else -d;c=abs(c);t_+=c;r=bv.ray_cast(o,Vector(d),.45)
            if r[0] is not None:h+=c*(1-r[3]/.45)
        ao[i]+=(1-h/t_)/4
lo,hi=V.min(0)-.01,V.max(0)+.01;Pq=np.round((V-lo)/(hi-lo)*65535).astype('<u2');mr=float(np.abs(Mo).max());J=R.J;print('kas farkı',mr)
parts=[('p',Pq),('m',np.round(Mo/mr*127).astype('i1')),('bi',ix.astype('u1')),('bw',wq.astype('u1')),('a',np.c_[Ma*20,np.round(np.clip(ao,0,1)*255)].astype('u1')),('c',np.round(np.clip(Co,0,1)*255).astype('u1')),('t',T.astype('<u2')),('d',Dq)]
# gölgelendiricinin çizdiği ayrıntılar: ikinci renkler (doğrusal) ve dikiş, şerit yerleri (m)
p_=P['gomlek'];k_=np.unique(p_[1]);e_=np.sort(np.concatenate([p_[1][:,[i,(i+1)%4]] for i in range(4)]),1);ue,ct=np.unique(e_,axis=0,return_counts=True);bo=np.unique(ue[ct==1]);bo=p_[0][bo[(p_[0][bo,2]>1.38)&(np.abs(p_[0][bo,1])<.13)]];yn=np.linalg.svd(bo-bo.mean(0))[2][2];yn=yn*np.sign(yn[2]);print('yaka',len(bo),yn) # yaka ağzının düzlemi
A=J['shoL'];dv=J['elbL']-A;dv=dv/(dv@dv);EK=insan.EK;tis=V[Ma==5]
H=dict(nv=len(V),nt=len(T),c0=int(c0),nc=int(nc),np=NP,lo=lo.round(5).tolist(),sz=(hi-lo).round(5).tolist(),mr=round(mr,5),mm=t,dr=round(rng,5),J={k:np.round(x,4).tolist() for k,x in J.items()},B=BN,
    r=[[x*(.62 if k=='pabuc2' else 1) for x in VR[k]] for k in('pabuc2','taban','serit','yaka','murek')],ol=[round(float(x),4) for x in(yo,EK,ctop,tis[:,2].min(), A[1],A[2],dv[1],dv[2], insan.KOL[KIM]-.075,np.abs(bo[:,1]).max()+.028,V[Ma==6,2].min() if ER else 0,0,yn[0],yn[2],yn@bo.mean(0)-.018,.03 if ER else -.085,0 if ER else 1.70-(Pu['sac'][0][:,2]-P['sac'][0][:,2]).mean())],o={});b=b''
for n,a in parts:b+=b'\0'*(-len(b)%4);H['o'][n]=len(b);b+=a.tobytes()
h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);d=struct.pack('<I',len(h))+h+b;open(K+'/../../app/medya/kosucu-%s.bin'%KIM,'wb').write(d);print(len(V),len(T),len(d),len(zlib.compress(d,9)),H['ol'],{k:H['J'][k] for k in('ankR','hipR','shoR')})
