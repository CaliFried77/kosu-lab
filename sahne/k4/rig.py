# dinlenme iskeleti + motor pozu → kemik matrisleri. Blender eksenleri: x ileri, y uzak taraf (sol), z yukarı, metre.
import numpy as np, mh
from mh import BONES
N=lambda v:v/np.linalg.norm(v)
def fr(d,f):
    """kemik çerçevesi: sütunlar yan(l), ön(f), boy(d)"""
    d=N(d);f=N(f-d*(f@d));return np.stack([np.cross(f,d),f,d],1)
X=np.array([1.,0,0]);Y=np.array([0,1.,0]);Z=np.array([0,0,1.])
def conv(c):return np.stack([c[:,2],c[:,0],c[:,1]],1)
class Rest:
    def __init__(s,c,soley):
        """c: MakeHuman köşeleri (dm). soley: ayakkabı tabanı y."""
        body=mh.quads(mh.B,['body']);v=np.unique(mh.B['fvert'][body]);h=c[v,1].max()-c[v,1].min();s.k=1.78/h
        g=lambda p:conv(((p-np.array([0,soley,0]))*s.k)[None])[0]
        s.v=conv((c-np.array([0,soley,0]))*s.k);bh=lambda b:g(mh.bh(c,b));s.g=lambda a:conv((a-np.array([0,soley,0]))*s.k)
        J={}
        for q,S in(('R','.R'),('L','.L')):
            J['hip'+q]=bh('upperleg01'+S);J['knee'+q]=bh('lowerleg01'+S);J['ank'+q]=bh('foot'+S);J['ball'+q]=bh('toe1-1'+S)
            J['sho'+q]=bh('upperarm01'+S);J['elb'+q]=bh('lowerarm01'+S);J['wri'+q]=bh('wrist'+S);J['mid'+q]=bh('finger3-1'+S);J['cla'+q]=bh('clavicle'+S);J['ind'+q]=bh('finger2-1'+S);J['lit'+q]=bh('finger5-1'+S)
        J['pel']=(J['hipR']+J['hipL'])/2;J['bel']=bh('spine04');J['gog']=bh('spine02');J['boy']=bh('neck01');J['bas']=bh('head');s.J=J
        F={}
        F['pelvis']=F['bel']=F['gogus']=np.eye(3)[:,[1,0,2]]*np.array([-1,1,1]) # l=-y? aşağıda fr ile aynı yön
        F['pelvis']=F['bel']=F['gogus']=F['boyun']=F['bas']=fr(Z,X)
        for q in 'RL':
            S='.'+q
            F['but'+S]=fr(J['knee'+q]-J['hip'+q],X);F['baldir'+S]=fr(J['ank'+q]-J['knee'+q],X)
            F['ayak'+S]=F['parmak'+S]=fr(Z,X)
            ua=N(J['elb'+q]-J['sho'+q]);fa=N(J['wri'+q]-J['elb'+q])
            F['omuz'+S]=fr(Z,X);F['ukol'+S]=fr(ua,fa);F['okol'+S]=fr(fa,fa*(ua@fa)-ua)
            F['el'+S]=F['okol'+S]
        s.F=F
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])   # +a: tepe öne (x+)
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1.,0,0],[0,c,-s],[0,s,c]])
def axis(a,t):return mh.rot(a,t)
def pose(R,P,lift=0.,opt={}):
    """P: runner.js pozu → {kemik: 4x4}"""
    J=R.J;F=R.F;M={}
    p2=lambda q,y:np.array([q['x'],y,q['y']+lift])
    def put(b,head,Fp,h0,st=1.,w=1.):
        A=np.eye(4);A[:3,:3]=Fp@np.diag([w,w,st])@F[b].T;A[:3,3]=head-A[:3,:3]@h0;M[b]=A
    hw=abs(J['hipR'][1]-J['hipL'][1])/2
    hx=(P['R']['hip']['x']-P['L']['hip']['x'])/2;yaw=np.arcsin(np.clip(hx/hw,-.5,.5))*.9 # yakın (sağ, −y) kalça öndeyse +yaw
    # kalça düşmesi: basmayan taraf hafif aşağı
    dr=opt.get('drop',0.);pel=p2(P['pelvis'],0);ln=P['lean']
    Rp=rz(yaw)@rx(dr)@ry(ln*.35+.10);put('pelvis',pel,Rp@F['pelvis'],J['pel'])
    sw=abs(J['shoR'][1]-J['shoL'][1])/2;sx=(P['aR']['shoulder']['x']-P['aL']['shoulder']['x'])/2;ys=np.arcsin(np.clip(sx/sw,-.6,.6))*1.6
    f=lambda b,q:(M[b]@np.r_[q,1])[:3]
    Rb=rz((yaw+ys)*.5)@rx(dr*.3)@ry(ln*.7+.02);put('bel',f('pelvis',J['bel']),Rb@F['bel'],J['bel'])
    Rg=rz(ys)@rx(-dr*.3)@ry(ln*1.15+.0)
    # omuz yüksekliği motorla aynı kalsın: gövde boyu küçük düzeltme
    put('gogus',f('bel',J['gog']),Rg@F['gogus'],J['gog'])
    put('boyun',f('gogus',J['boy']),rz(ys*.35)@ry(ln*.9+.06)@F['boyun'],J['boy'])
    put('bas',f('boyun',J['bas']),rz(0)@ry(ln*.35-.02)@F['bas'],J['bas'])
    for q,sg in(('R',-1),('L',1)):
        S='.'+q;L=P[q];hip=f('pelvis',J['hip'+q])
        an=p2(L['ankle'],sg*opt.get('ay',.045)) # koşarken ayaklar orta çizgiye yakın basar
        l1=np.linalg.norm(J['knee'+q]-J['hip'+q]);l2=np.linalg.norm(J['ank'+q]-J['knee'+q]);d=an-hip;D=np.linalg.norm(d)
        k=max(.874/(l1+l2),D/((l1+l2)*.998));l1*=k;l2*=k # bacak boyu motorla aynı: diz açısı motorun açısı
        kd=p2(L['knee'],0)-p2(L['hip'],0);kd=N(kd);u=N(d);out=np.array([0,sg*opt.get('knee',.06),0])
        a=(l1*l1+D*D-l2*l2)/(2*D);h=np.sqrt(max(0,l1*l1-a*a));side=kd+out-u*((kd+out)@u);side=N(side) if np.linalg.norm(side)>1e-6 else X
        if side@np.array([1,0,0.])<0 and h<.05:side=-side
        kn=hip+u*a+side*h
        lat=N(np.cross(side,u)) # diz ekseni; ön = diz yönü
        front=side
        put('but'+S,hip,fr(kn-hip,front),J['hip'+q],k)
        put('baldir'+S,kn,fr(an-kn,front-0*u if h>.02 else X),J['knee'+q],k)
        # ayak: motorun taban açısı, hafif dışa
        Ff=rz(sg*.06)@ry(-L['fa'])@F['ayak'+S];put('ayak'+S,an,Ff,J['ank'+q])
        put('parmak'+S,f('ayak'+S,J['ball'+q]),rz(sg*.06)@ry(-L['ta'])@F['ayak'+S],J['ball'+q])
        # kol: omuz göğse bağlı, açılar motordan, dirsek hafif dışarıda, el orta çizgiye doğru
        A=P['a'+q];sh0=f('gogus',J['sho'+q]);fwd=N(p2(A['elbow'],0)-p2(A['shoulder'],0))
        put('omuz'+S,f('gogus',J['cla'+q]),rz(ys*1.15)@rx(sg*-.10)@ry(ln*1.15)@F['omuz'+S],J['cla'+q])
        sh=f('omuz'+S,J['sho'+q]);lu=np.linalg.norm(J['elb'+q]-J['sho'+q]);lf=np.linalg.norm(J['wri'+q]-J['elb'+q])
        ab=opt.get('abd',.20);ud=N(fwd+np.array([0,sg*ab,0]));el=sh+ud*lu
        w2=p2(A['wrist'],0)-p2(A['elbow'],0);w2=N(w2);sfw=np.clip((w2@X+.2)/1.2,0,1)
        inn=opt.get('inn',.36)*(.35+.65*sfw)*(1-1.25*np.clip(-(fwd@X)/.45,0,1));fd=N(w2-np.array([0,sg*inn,0]));wr=el+fd*lf
        put('ukol'+S,sh,fr(ud,fd),J['sho'+q])
        Fo=fr(fd,fd*(ud@fd)-ud);tw=axis(fd,sg*opt.get('tw',.0))
        put('okol'+S,el,tw@Fo,J['elb'+q])
        put('el'+S,wr,axis(fd,sg*opt.get('tw2',.0))@Fo,J['wri'+q])
    return M
def skin(v,W,M):
    A=np.stack([M[b] for b in BONES]);T=np.einsum('vb,bij->vij',W,A);return np.einsum('vij,vj->vi',T[:,:3,:3],v)+T[:,:3,3]
OMUZ=.6
def dq(v,W,M):
    """çift dördey: eklem yerinde hacim korunur; uzama LBS'ten"""
    from scipy.spatial.transform import Rotation as Ro
    A=np.stack([M[b] for b in BONES]);U,s,Vt=np.linalg.svd(A[:,:3,:3]);Rm=U@Vt
    q=Ro.from_matrix(Rm).as_quat()[:,[3,0,1,2]];q[(q@q[0])<0]*=-1;t=A[:,:3,3]
    # uzamayı ayrı uygula: v' = v + W Σ (R^-1 A - I) v etkisi
    Ri=np.transpose(Rm,(0,2,1));E=np.einsum('bij,bjk->bik',Ri,A[:,:3,:3]);# x -> R(Ex)+t
    vv=np.einsum('vb,bij,vj->vi',W,E,v)
    def mul(a,b):return np.stack([a[...,0]*b[...,0]-a[...,1]*b[...,1]-a[...,2]*b[...,2]-a[...,3]*b[...,3],a[...,0]*b[...,1]+a[...,1]*b[...,0]+a[...,2]*b[...,3]-a[...,3]*b[...,2],a[...,0]*b[...,2]-a[...,1]*b[...,3]+a[...,2]*b[...,0]+a[...,3]*b[...,1],a[...,0]*b[...,3]+a[...,1]*b[...,2]-a[...,2]*b[...,1]+a[...,3]*b[...,0]],-1)
    e=.5*mul(np.c_[np.zeros(len(t)),t],q);s_=np.sign(np.einsum('vi,bi->vb',(q[W.argmax(1)]),q));w=W*np.where(s_==0,1,s_)
    Q=w@q;E_=w@e;n=np.linalg.norm(Q,axis=1,keepdims=True);Q/=n;E_/=n
    r=Q[:,1:];a=Q[:,:1];o=vv+2*np.cross(r,np.cross(r,vv)+a*vv);tr=2*(a*E_[:,1:]-E_[:,:1]*r+np.cross(r,E_[:,1:]));o=o+tr
    wk=W[:,[i for i,b in enumerate(BONES) if b.startswith('ukol')]].sum(1);m=np.clip(4*wk*(1-wk),0,1)*OMUZ # omuzda çift dördey şişer: düz karışımla dengele
    return o+(skin(v,W,M)-o)*m[:,None]
