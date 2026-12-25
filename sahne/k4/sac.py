# Tel tel saç ve kaş. Teller dinlenme pozundaki başın üstünde bir kez kurulur; çizerken baş kemiğiyle döner, uçları adımla oynar.
import numpy as np,bpy,math,rig
from mathutils import Vector
from mathutils.bvhtree import BVHTree
nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
yum=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
class Bas:
    """baş yüzeyi: en yakın nokta, dışa bakan normal, ölçüler"""
    def __init__(s,P):
        v,f=P['ten'][:2];kz=v[np.unique(f),2].max();f=f[(v[f][:,:,2]>kz-.34).all(1)];s.v,s.f=v,f;s.T=BVHTree.FromPolygons(v.tolist(),f.tolist());g=P['goz'][0][np.unique(P['goz'][1])];s.ze=g[:,2].mean();s.top=kz
        b=v[np.unique(f)];o=b[(b[:,2]>s.ze+.02)&(b[:,2]<s.ze+.05)];s.xf,s.xb=o[:,0].max(),o[:,0].min();s.w=o[:,1].max();s.c=np.array([(s.xf+s.xb)/2,0,s.ze+.028])
        k=b[np.abs(b[:,2]-s.ze)<.05];s.kul=k[k[:,1].argmax()] # kulak
    def yak(s,p):
        q=np.empty_like(p);n=np.empty_like(p)
        for i,x in enumerate(p):a,b,_,_=s.T.find_nearest(Vector(x));q[i],n[i]=a,b
        return q,n
    def dis(s,d,c=None):
        """başın içinden d yönünde çıkınca yüzey noktası"""
        o=np.empty_like(d);c=s.c if c is None else c
        for i,x in enumerate(d):h=s.T.ray_cast(Vector(c+x*.30),Vector(-x))[0];o[i]=h if h else c+x*.09
        return o
    def ornek(s,n,sec,R):
        """yüzeyde sec(p) olan yerlerden eşit yoğunlukta n nokta + normal"""
        a,b,c,d=(s.v[s.f[:,j]] for j in range(4));A=np.linalg.norm(np.cross(c-a,d-b),axis=1);A=A*(s.v[s.f][:,:,2].mean(1)>s.ze-.10);P=[]
        N=0
        while N<n:i=R.choice(len(A),n*3,p=A/A.sum());u,w=R.random((2,n*3,1));p=(a[i]*(1-u)+b[i]*u)*(1-w)+(d[i]*(1-u)+c[i]*u)*w;p=p[sec(p)];P.append(p);N+=len(p)
        p=np.concatenate(P)[:n];return s.yak(p)
    def aci(s,p):return np.degrees(np.arctan2(np.abs(p[:,1]),p[:,0]-s.c[0]))
def cizgi(b,tab):
    """saç çizgisi: açı (0 alın, 180 ense) → göz hizasından yükseklik"""
    a,z=np.array(tab,float).T;return lambda p:p[:,2]-b.ze-np.interp(b.aci(p),a,z)
def buyut(b,p,n,L,yon,kalk,k,R,egri=.0,yer=.25,obek=.5,no=22,dal=.0):
    """kökten uca adım adım: başta deri normaline, sonra tarama yönüne; deriye girmez; öbekler uçta birleşir"""
    from scipy.spatial import cKDTree
    m=len(p);X=np.empty((m,k,3));X[:,0]=p-n*.001;ds=(L/(k-1))[:,None];g=R.choice(m,max(1,m//no),replace=False);ob=cKDTree(p[g]).query(p)[1];nr=R.normal(0,1,(len(g),3))[ob];faz=R.uniform(0,6.28,len(g))[ob][:,None]
    yan=nz(np.cross(n,yon))
    for i in range(1,k):
        t=(i-.5)/(k-1);d=n*(kalk*(1-t)**1.2)[:,None]+yon*(.35+t)+nr*egri+yan*dal*np.sin(faz+t*5)+np.array([0,0,-yer*t]);X[:,i]=X[:,i-1]+nz(d)*ds;q,nn=b.yak(X[:,i]);h=((X[:,i]-q)*nn).sum(1);e=np.maximum(0,np.minimum(.0015+.0035*t,L*.3)-h);X[:,i]+=nn*e[:,None]
    t=np.linspace(0,1,k)[None,:,None];G=X[g][ob]-p[g][ob][:,None]+p[:,None];return X*(1-obek*t**1.5)+(X[g][ob]*.75+G*.25)*obek*t**1.5
def erkek(b,R,n=15000):
    """yanları kısa, üstü dağınık ve yana taranmış genç kesimi"""
    hc=cizgi(b,((0,.060),(18,.061),(34,.058),(46,.044),(56,.034),(63,.012),(70,-.012),(76,-.014),(80,.012),(88,.030),(104,.030),(114,.008),(122,-.030),(135,-.062),(180,-.066)))
    p,q=b.ornek(n,lambda x:hc(x)+R.normal(0,.0022,len(x))>0,R);kv=np.array([b.xb+.045,.012,b.top]);z=p[:,2]-b.ze;ust=yum((z-.040)/.034)*yum((p[:,0]-b.xb-.004)/.03);on=yum((p[:,0]-b.c[0]-.02)/.06)
    L=(.0065+.006*yum((z+.03)/.06))*(1-ust)+ust*(.036+.020*on);L*=R.uniform(.72,1.12,n);y=p-kv;y-=q*(y*q).sum(1)[:,None];y=nz(y);y=nz(y+ust[:,None]*np.array([.0,.75,.0])*(.4+.6*on)[:,None]+(1-ust)[:,None]*np.array([-.25,0,-.6]))
    return buyut(b,p,q,L,y,.25+ust*(.95+.35*on),9,R,egri=.24,yer=.30,obek=.62,no=26,dal=.22),np.full(n,.00030),hc
def dugum(b):return b.dis(nz(np.array([[-.92,0,.52]])))[0]+np.array([-.006,0,.003])
def kadin(b,R,n=9000,nk=5200):
    """yüksek at kuyruğu, yüzü çerçeveleyen iki ince tutam, birkaç uçuşan tel"""
    hc=cizgi(b,((0,.0600),(10,.0635),(22,.0645),(34,.0585),(48,.041),(58,.024),(66,.004),(73,-.018),(78,-.010),(84,.018),(92,.026),(106,.024),(116,.0),(126,-.035),(140,-.058),(180,-.060)))
    p,q=b.ornek(n,lambda x:hc(x)-np.abs(R.normal(0,.0035,len(x)))+.0015>0,R);K=dugum(b);k=11;c=b.c;d0=nz(p-c);d1=nz(K-c);w=np.arccos(np.clip((d0*d1).sum(1),-1,1));T=np.linspace(0,1,k);X=np.empty((n,k,3));tut=R.normal(0,1,(260,2));from scipy.spatial import cKDTree;ob=cKDTree(p[R.choice(n,260,replace=False)]).query(p)[1]
    for i,t in enumerate(T):
        d=nz(d0*np.sin((1-t)*w)[:,None]+d1*np.sin(t*w)[:,None]+np.array([0,0,.10])*math.sin(math.pi*t));s=b.dis(d,c);h=.0008+(.0050+.0016*tut[ob,0]+.0010*R.normal(0,1,n))*math.sin(math.pi*min(t*1.05,1))**.6;X[:,i]=s+d*h[:,None]
    X[:,-1]=K+R.normal(0,.0045,(n,3));o=[X];r=[np.full(n,.00036)]
    # kuyruk
    m=26;t=np.linspace(0,1,m);L=.30;orta=K+np.stack([-.052*np.sin(np.pi*np.clip(t*1.15,0,1))**.8-.018*t,0*t,.020*np.sin(np.pi*np.clip(t*2.6,0,1))-L*t**1.25],1);tg=nz(np.gradient(orta,axis=0));y=np.array([0,1.,0]);u=np.cross(tg,y)
    N=nk;a=R.uniform(0,6.28,N);rr=np.sqrt(R.random(N));ku=R.integers(0,90,N);ka=R.uniform(0,6.28,90);kr=np.sqrt(R.random(90));gen=np.interp(t,[0,.06,.35,.75,1],[.0085,.013,.027,.022,.006]);uz=R.uniform(.72,1.,N)
    tt=t[None]*uz[:,None];O=np.stack([np.interp(tt,t,orta[:,i]) for i in range(3)],-1);Y=np.stack([np.interp(tt,t,u[:,i]) for i in range(3)],-1);gg=np.interp(tt,t,gen);b_=np.clip(tt*1.8,0,.80);cy=(np.cos(a)*rr)[:,None]*(1-b_)+(np.cos(ka)*kr)[ku][:,None]*b_;cu=(np.sin(a)*rr)[:,None]*(1-b_)+(np.sin(ka)*kr)[ku][:,None]*b_;dl=.005*tt*np.sin(tt*11+ka[ku][:,None]);o.append(O+y*((cy*gg*1.15+dl)[...,None])+Y*((cu*gg*.85+dl*.5)[...,None]));r.append(np.full(N,.00042))
    for sg in(-1,1): # yüzü çerçeveleyen tutamlar: şakaktan yanak boyunca, yüzden 4–14 mm uzakta
        n2=170;k2=12;e=np.linspace(0,1,k2);az=np.radians(24+46*e**.62);zz=b.ze+.074-.150*e;ax=np.stack([np.cos(az),sg*np.sin(az),0*az],1);or_=np.array([b.dis(ax[i:i+1],np.array([b.c[0]-.01,0,zz[i]]))[0] for i in range(k2)]);or_+=ax*(.0025+.012*np.sin(np.pi*np.clip(e*.78,0,1)))[:,None]
        u=R.normal(0,1,(n2,3));yy=np.cross(ax,[0,0,1.]);boy=R.uniform(.62,1.05,n2)[:,None]*e[None];q=np.stack([np.interp(boy,e,or_[:,i]) for i in range(3)],-1);g_=np.interp(boy,e,[.0125-.0085*min(x/.35,1) if x<.7 else .0040-.002*(x-.7) for x in e]);o.append(q+yy[None]*(u[:,0:1]*g_)[...,None]*.8+ax[None]*(u[:,1:2]*g_)[...,None]*.32);r.append(np.full(n2,.00032))
    n3=220;p3,q3=b.ornek(n3,lambda x:hc(x)>-.001,R);y=K-p3;y-=q3*(y*q3).sum(1)[:,None];o.append(buyut(b,p3,q3,R.uniform(.02,.05,n3),nz(nz(y)+R.normal(0,.35,(n3,3))),np.full(n3,.55),7,R,.25,0.,0.,30));r.append(np.full(n3,.00020))
    return o,r,hc
def kaslar(b,P,R,n=300,kal=1.):
    """kaş telleri: hazır kaş kalıbının kapladığı yerden, dışa ve yukarı"""
    v,f=P['kas'][:2];p=[]
    a=v[f].mean(1);A=np.linalg.norm(np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]]),axis=1);i=R.choice(len(f),n*2,p=A/A.sum());w=R.dirichlet(np.ones(4),n*2)[:,:,None];x=(v[f[i]]*w).sum(1);q,nn=b.yak(x);sg=np.sign(q[:,1]);s=np.abs(q[:,1]);s=(s-s.min())/np.ptp(s);y=np.stack([0*s,sg*(.35+.9*s),.95-1.25*s],1)+R.normal(0,.15,(len(q),3));y-=nn*(y*nn).sum(1)[:,None]
    return buyut(b,q,nn,R.uniform(.0040,.0065,len(q))*(1-.3*s),nz(y),np.full(len(q),.22),4,R,0,0,.15,12),np.full(len(q),.00015*kal)
def nesne(ad,X,r,m,parent=None):
    """X: (n,k,3) dizileri listesi; tek saç nesnesi"""
    X=X if isinstance(X,list) else [X];r=r if isinstance(r,list) else [r];cu=bpy.data.hair_curves.new(ad);cu.add_curves([x.shape[1] for x in X for _ in range(len(x))]);P=np.concatenate([x.reshape(-1,3) for x in X]).astype('f4');cu.position_data.foreach_set('vector',P.ravel())
    t=np.concatenate([np.tile(np.linspace(0,1,x.shape[1]),len(x)) for x in X]);rr=np.concatenate([np.repeat(q,x.shape[1]) for q,x in zip(r,X)])*(1-.65*t**3);a=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',rr.astype('f4'));R=np.random.default_rng(5);a=cu.attributes.new('ton','FLOAT','POINT');a.data.foreach_set('value',np.concatenate([np.repeat(R.random(len(x)),x.shape[1]) for x in X]).astype('f4'));a=cu.attributes.new('uc','FLOAT','POINT');a.data.foreach_set('value',t.astype('f4'))
    o=bpy.data.objects.new(ad,cu);bpy.context.collection.objects.link(o);cu.materials.append(m);o.parent=parent;return o,P
