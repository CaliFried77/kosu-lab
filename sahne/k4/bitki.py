# Bitkiler: yaprak, gül, yasemin, çit bitkisi, ot, ağaç. Hepsi numpy ağ döndürür (V, F, renk çeşitliliği).
import numpy as np
from yard import *
def nrm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def leaves(P,A,s,r,w=.55,fold=.3,spread=.9,up=None):
    """P: diplerin yeri, A: ana yön, s: boy; iki yüzlü katlanmış yaprak (6 köşe, 2 dörtgen)"""
    n=len(P);a=nrm(A+r.normal(0,spread,(n,3)));t=r.normal(0,1,(n,3)) if up is None else np.tile(up,(n,1))+r.normal(0,.45,(n,3));b=nrm(np.cross(t,a));c=np.cross(a,b);s=np.broadcast_to(np.asarray(s,float),(n,))[:,None]
    q=lambda x,y,z:P+s*(a*x+b*y*w+c*z*w)
    V=np.stack([q(0,0,0),q(.32,.5,fold*.5),q(.72,.36,fold*.36-.05),q(1,0,-.12),q(.72,-.36,fold*.36-.05),q(.32,-.5,fold*.5)],1).reshape(-1,3);o=np.arange(n)[:,None]*6
    return V,np.concatenate([o+[0,1,2,3],o+[0,3,4,5]])
def cat(L):
    """[(V,F,c)…] → tek ağ"""
    V=[];F=[];K=[];o=0
    for v,f,c in L:V.append(v);F.append(np.asarray(f)+o);K.append(np.broadcast_to(np.asarray(c,'f4'),(len(v),)));o+=len(v)
    return np.concatenate(V),np.concatenate(F),np.concatenate(K)
def rosehead(r):
    """tek gül: üç kat çukur taç yaprak; yarıçap ~1, +z yukarı"""
    cv,cf=elg((0,0,.20),(.36,.36,.40),8,6);cv=np.array(cv);a=np.arctan2(cv[:,1],cv[:,0]);cv[:,:2]*=(1+.16*np.sin(3*a+cv[:,2]*9))[:,None];L=[(cv,cf,.25)] # kapalı göbek
    for k,(n,R,h,op) in enumerate(((4,.46,.66,.35),(5,.72,.50,.75),(6,1.,.32,1.25))):
        for i in range(n):
            a=2*np.pi*(i+.5*(k%2)+r.uniform(-.12,.12))/n;wd=np.pi/n*1.25;g=[]
            for u in(0,.5,1):
                for v in(-1,-.33,.33,1):
                    rr=R*(.18+.82*u**.75)*(1-.10*abs(v)*u);th=a+v*wd*(1 if u else .8);z=-.25+h*(u*(1.7-op*.62))+(.05*np.cos(v*3)-.10*op*u*u)+.03*r.normal();g.append((rr*np.cos(th),rr*np.sin(th),z))
            f=[(j*4+i_,j*4+i_+1,(j+1)*4+i_+1,(j+1)*4+i_) for j in range(2) for i_ in range(3)];L.append((np.array(g),f,k/2))
    return cat(L)
def place(H,P,N,s,r):
    """H'yi (V,F,c) her P'ye, +z → N yönünde, s boyuyla koy"""
    V,F,c=H;n=len(P);z=nrm(N);x=nrm(np.cross(r.normal(0,1,(n,3)),z));y=np.cross(z,x);s=np.broadcast_to(np.asarray(s,float),(n,))[:,None,None]
    W=P[:,None]+s*(V[None,:,:1]*x[:,None]+V[None,:,1:2]*y[:,None]+V[None,:,2:]*z[:,None]);o=np.arange(n)[:,None,None]*len(V)
    return W.reshape(-1,3),(F[None]+o).reshape(-1,F.shape[1]),np.tile(c,n)
def star():
    """yasemin çiçeği: fırıldak gibi beş taç yaprak"""
    V=[];F=[]
    for i in range(5):
        a=2*np.pi*i/5;d=np.array([np.cos(a),np.sin(a),0]);e=np.array([-d[1],d[0],0]);o=len(V);V+=[d*.08+[0,0,.05],d*.55+e*.24+[0,0,.10],d*1.+e*.30+[0,0,0.],d*.62-e*.16+[0,0,.02]];F.append((o,o+1,o+2,o+3))
    return np.array(V),np.array(F),np.zeros(len(V))
def rosebush(x,y,z0,r,rad=.40,h=.62,nf=34,nl=1300,sz=.043):
    """yaprak ağı, çiçek ağı"""
    def shell(n,lo,hi):
        d=nrm(r.normal(0,1,(n,3))*[1,1,1]);d[:,2]=np.abs(d[:,2]);k=r.uniform(lo,hi,(n,1))**.5;bump=1+.18*np.sin(d[:,:1]*5+x)*np.cos(d[:,1:2]*4+y);return d,d*k*bump*[rad,rad*.72,h]+[x,y,z0]
    d,P=shell(nl,.25,1.);V,F=leaves(P,d*.9+[0,0,.25],r.uniform(.035,.058,nl),r,w=.62);L=(V,F,np.repeat(r.random(nl),6))
    d,P=shell(nf*3,.92,1.12);k=(d@np.array([.15,-.75,.55]))+r.uniform(-.35,.35,len(d));i=np.argsort(-k)[:nf];H=[rosehead(r) for _ in range(3)];Q=[place(H[j],P[i][j::3],d[i][j::3]+[0,-.15,.25],r.uniform(sz*.75,sz*1.15,len(P[i][j::3])),r) for j in range(3)]
    # sürgünler
    st=[]
    for q in P[i][:14]:st.append(tube(np.array([[x+r.uniform(-.06,.06),y+r.uniform(-.05,.05),z0],[(x+q[0])/2+r.uniform(-.05,.05),(y+q[1])/2,(z0+q[2])/2+.05],q]),(.006,.0045,.003),5))
    return L,cat(Q),join(st)
def grass(P,h,r,w=.004,lean=.5):
    n=len(P);a=r.uniform(0,2*np.pi,n);d=np.stack([np.cos(a),np.sin(a),0*a],1);e=np.stack([-np.sin(a),np.cos(a),0*a],1);h=np.broadcast_to(h,(n,))[:,None];b=r.uniform(.1,1,(n,1))*lean;V=[]
    for t in(0,.5,.85,1):
        c=P+d*h*b*t*t+[0,0,1.]*h*(t-.25*b*t*t);ww=w*(1.05-t);V+=[c-e*ww,c+e*ww]
    V=np.stack(V,1).reshape(-1,3);o=np.arange(n)[:,None]*8;return V,np.concatenate([o+[2*j,2*j+1,2*j+3,2*j+2] for j in range(3)])
def tree(sd,H=14.,W=7.,trunk=.24,base=.18,n=70,nl=330,leaf=.20,tip=1.,shape='cinar'):
    """gövde/dal ağı + yaprak ağı. Taç: gövde boyunca dizilen yaprak kümeleri"""
    r=np.random.default_rng(sd);zz=np.linspace(0,H*.84,9);tr=np.stack([np.cumsum(r.normal(0,.10,9))*np.linspace(0,1,9),np.cumsum(r.normal(0,.10,9))*np.linspace(0,1,9),zz],1);tw=trunk*(1-.86*zz/zz[-1])+.02;B=[tube(tr,tw,8)];Lv=[];Lf=[];Lc=[];o=0
    at=lambda z:np.array([np.interp(z,zz,tr[:,k]) for k in range(3)])
    for i in range(n):
        u=(i+r.uniform(.1,.9))/n;t=base+(1-base)*u;prof=np.sin(np.pi*min(1,(t-base)/(1-base)*.86+.12))**.62 if shape=='cinar' else (1-((t-base)/(1-base))**1.6)**.8*.9+.08
        rr=W/2*prof*np.sqrt(r.uniform(.12,1.));a=i*2.39996+r.uniform(-.5,.5);z=t*H;c=at(min(z,zz[-1]))+[rr*np.cos(a),rr*np.sin(a),0];c[2]=z+r.uniform(-.3,.3);cr=r.uniform(.55,1.05)*W/7*(1.15-.35*u)
        z0=max(H*base*.7,z-rr*r.uniform(.7,1.25)-.4);p0=at(z0);mid=(p0+c)/2+[0,0,-.08*rr]+r.normal(0,.12,3);k=trunk*.32*(1-.6*z0/H);B.append(tube(np.array([p0,mid,c]),(k,k*.6,.012),5,False))
        m=int(nl*(cr/.8)**2);d=nrm(r.normal(0,1,(m,3)));P=c+d*(r.uniform(.15,1,(m,1))**.4)*cr*[1.,1.,.78];P+=r.normal(0,.10,(m,3));V,F=leaves(P,d*.6+[0,0,-.25],r.uniform(.7,1.3,m)*leaf,r,w=.72,spread=.7);Lv.append(V);Lf.append(F+o);o+=len(V)
        Lc.append(np.repeat(np.clip(r.normal(.5,.16)+r.normal(0,.13,m)+.10*d[:,2],0,1),6))
    return join(B),(np.concatenate(Lv),np.concatenate(Lf),np.concatenate(Lc))
def hedge(x0,x1,y0,y1,z0,h,r,dens=700,leaf=.05,rough=.10,nz=1.7):
    """kırpılmış ya da serbest çit bitkisi: üst ve yol yüzü yapraklı"""
    A=(x1-x0)*(y1-y0+1.3*h);n=int(A*dens);x=r.uniform(x0,x1,n);s=r.uniform(0,y1-y0+1.3*h,n);top=s>1.3*h;hh=h*(1+rough*(np.sin(x*nz)+.6*np.sin(x*nz*2.7+1)));y=np.where(top,y0+s-1.3*h,y0+.05*np.sin(x*4));z=np.where(top,hh,r.uniform(.0,1,n)*hh);nor=np.where(top[:,None],[0,-.2,1.],[0,-1.,.35]);P=np.stack([x,y,z0+z],1)+r.normal(0,leaf*.9,(n,3));V,F=leaves(P,nor,r.uniform(.7,1.3,n)*leaf,r,w=.6);return V,F,np.repeat(np.clip(.5+.2*np.sin(x*3)+r.normal(0,.2,n),0,1),6)
if __name__=='__main__':
    (bv,bf),(v,f,c)=tree(3);assert len(v)==len(c) and f.max()<len(v) and v[:,2].max()<16;print(len(v),len(f),v.min(0).round(1),v.max(0).round(1))
    H=rosehead(np.random.default_rng(1));assert H[1].max()<len(H[0]);print('tamam')
