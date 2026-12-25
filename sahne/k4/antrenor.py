# Antrenör: 45 yaşlarında, eşofmanlı, şapkalı; klasör ve kronometre. Ayakta canlı durur (16 sn'lik döngü, 960 kare).
import sys,os;K=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K);import mh,rig,numpy as np,pickle;from insan import compact,comp,kes,yanas
from rig import N,fr,rx,ry,rz,X,Y,Z
D2=np.pi/180;NT=960
def beden():
    c=mh.B['coord'].astype(float);t=mh.target
    for yas,a in(('young',.55),('old',.45)):
        c=t(c,'macrodetails/caucasian-male-'+yas,a)
        for w,b in(('averageweight',.72),('maxweight',.28)):c=t(c,'macrodetails/universal-male-%s-averagemuscle-%s'%(yas,w),a*b)
    e='expression/units/caucasian/';c=t(c,e+'mouth-corner-puller',.30);return c
def build():
    c0=beden();ay='clothes/shoes05/shoes05';sh=mh.cloth(ay,c0);R=rig.Rest(c0,sh['co'][:,1].min());c=mh.curl(c0,dict(L=.62,R=.80));W=mh.weights();P={};B=mh.B;f=B['fvert'];g=R.g;J=R.J
    kap=(g(mh.target(mh.target(c0,'expression/units/caucasian/eye-left-closure',1.),'expression/units/caucasian/eye-right-closure',1.))-g(c0)) # göz kırpma
    P['ten']=(g(c),f[mh.quads(B,['body'])],W);P['kirp']=kap;P['goz']=(g(c),f[mh.quads(B,['helper-l-eye','helper-r-eye'])],W)
    for n,p in(('ayakkabi',ay),('sac','hair/short01/short01'),('kas','eyebrows/eyebrow001/eyebrow001')):q=mh.cloth(p,c0);P[n]=(g(q['co']),q['f'],q['W'],q['uv'],q['fu'])
    q=mh.cloth('clothes/male_casualsuit02/male_casualsuit02',c0);v,fq,Wq=g(q['co']),q['f'],q['W'];n,l=comp(v,fq);top=int(np.argmax([v[l==i,2].max() for i in range(n)]));F=fq[l[fq[:,0]]==top];tv=v.copy()
    ctr=np.array([J['pel'][0],0]);et=np.clip((1.20-tv[:,2])/.25,0,1);gov=np.abs(tv[:,1])<.26;tv[:,:2]=np.where(gov[:,None],ctr+(tv[:,:2]-ctr)*(1.03+.07*et)[:,None],tv[:,:2]);tv[:,2]-=np.clip((1.15-tv[:,2])/.2,0,1)*.035
    tv=yanas(tv,*P['ten'][:2],.007);P['ceket']=compact(tv,F,Wq)[:3];F=fq[l[fq[:,0]]!=top];pv=v.copy();F,e=kes(pv,F,-pv[:,2],-.055);pv[e,2]=.055;P['esofman']=compact(pv,F,Wq)[:3]
    # şapka: kafa derisinin üstü + siperlik; saç yalnız altında görünür
    b=g(c0);bf=f[mh.quads(B,['body'])];hz=b[:,2];top_=hz[np.unique(bf)].max();yuz=b[np.unique(bf)];yuz=yuz[(yuz[:,2]>top_-.13)&(yuz[:,2]<top_-.09)];xf,xb=yuz[:,0].max(),yuz[:,0].min();hat=lambda p:p[:,2]-(top_-.074+.028*(p[:,0]-xf)/(xf-xb)*-1*-1);cc=np.array([(xf+xb)/2,0,top_-.09])
    F,e=kes(b,bf,-hat(b),0.);sv=b.copy();sv[e,2]=(top_-.074+.028*(sv[e,0]-xf)/(xf-xb));d=sv-cc;dn=d/np.linalg.norm(d,axis=1,keepdims=True);sv=sv+dn*np.where(d[:,2]>.02,.020,.016)[:,None];P['sapka']=compact(sv,F,W)[:3]
    sp=[];sf=[];n1,n2=15,6
    for j in range(n2):
        for i in range(n1):a=(-1+2*i/(n1-1))*1.05;r=(xf-xb)/2+.016+.066*j/(n2-1)*np.maximum(np.cos(a*1.25),0)**.5;ry_=(yuz[:,1].max())+.016+.012*j/(n2-1);x=(xf+xb)/2+r*np.cos(a)*1.0;y=ry_*np.sin(a);sp.append((x,y,top_-.076-.012*(j/(n2-1))-.012*(abs(y)/.08)**2*(j/(n2-1))))
    sf=[(j*n1+i,j*n1+i+1,(j+1)*n1+i+1,(j+1)*n1+i) for j in range(n2-1) for i in range(n1-1)];Wb=np.zeros((len(sp),W.shape[1]));Wb[:,rig.BONES.index('bas')]=1;P['siper']=(np.array(sp),np.array(sf),Wb)
    s=P['sac'];h=hat(s[0]);F=s[1];kp=(h[F]<.012).all(1);P['sac']=(s[0],F[kp],s[2],s[3],s[4][kp])
    return R,P
def ik(a,t,l1,l2,pole):
    d=t-a;D=np.clip(np.linalg.norm(d),.05,(l1+l2)*.998);u=N(d);q=(l1*l1+D*D-l2*l2)/(2*D);h=np.sqrt(max(0,l1*l1-q*q));s=N(pole-u*(pole@u));return a+u*q+s*h,a+u*D,s
def dur(R,p):
    """p: pel (kayma), pyaw,proll,ppit; byaw,bpit,brol (göğüs); hyaw,hpit,hrol (baş); ayak {R,L}:(x,y,açı,topuk); el {R,L}:(konum,yön,avuç,dirsek)"""
    J=R.J;F=R.F;M={}
    def put(b,h,A3,h0):A=np.eye(4);A[:3,:3]=A3;A[:3,3]=h-A3@h0;M[b]=A
    f=lambda b,q:(M[b]@np.r_[q,1])[:3];E=lambda y,pi,r:rz(y*D2)@ry(pi*D2)@rx(r*D2)
    put('pelvis',J['pel']+p['pel'],E(p['pyaw'],p['ppit'],p['proll']),J['pel']);mix=lambda k:E(p['pyaw']*(1-k)+p['byaw']*k,p['ppit']*(1-k)+p['bpit']*k,p['proll']*(1-k)+p['brol']*k)
    put('bel',f('pelvis',J['bel']),mix(.5),J['bel']);put('gogus',f('bel',J['gog']),mix(1.),J['gog']);hm=lambda k:E(p['byaw']*(1-k)+p['hyaw']*k,p['bpit']*(1-k)+p['hpit']*k,p['brol']*(1-k)+p['hrol']*k)
    put('boyun',f('gogus',J['boy']),hm(.45),J['boy']);put('bas',f('boyun',J['bas']),hm(1.),J['bas'])
    for q,sg in(('R',-1),('L',1)):
        S='.'+q;x,y,a,hl=p['ayak'][q];Rf=rz(a*D2)@ry(hl*D2);an=np.array([x,y,J['ank'+q][2]+.12*np.sin(hl*D2)]);hip=f('pelvis',J['hip'+q]);l1=np.linalg.norm(J['knee'+q]-J['hip'+q]);l2=np.linalg.norm(J['ank'+q]-J['knee'+q]);kn,an2,s=ik(hip,an,l1,l2,rz(a*D2)@np.array([1,sg*.20,.05]))
        put('but'+S,hip,fr(kn-hip,s)@F['but'+S].T,J['hip'+q]);put('baldir'+S,kn,fr(an2-kn,s)@F['baldir'+S].T,J['knee'+q]);put('ayak'+S,an2,Rf,J['ank'+q]);put('parmak'+S,f('ayak'+S,J['ball'+q]),rz(a*D2),J['ball'+q])
        t,hd,hn,pole=p['el'][q];put('omuz'+S,f('gogus',J['cla'+q]),mix(1.)@rx(sg*-p.get('omz',.10)),J['cla'+q]);sh=f('omuz'+S,J['sho'+q]);lu=np.linalg.norm(J['elb'+q]-J['sho'+q]);lf=np.linalg.norm(J['wri'+q]-J['elb'+q]);el,wr,_=ik(sh,np.asarray(t,float),lu,lf,np.asarray(pole,float));ud,fd=N(el-sh),N(wr-el)
        fq=N(J['mid'+q]-J['wri'+q]);ac=J['ind'+q]-J['lit'+q];H0=fr(fq,np.cross(ac,fq)*-sg);Ht=fr(np.asarray(hd,float),np.asarray(hn,float));Rh=Ht@H0.T
        put('ukol'+S,sh,fr(ud,fd)@F['ukol'+S].T,J['sho'+q]);Fo=fr(fd,fd*(ud@fd)-ud)@F['okol'+S].T;dq=Rh@Fo.T # el ile önkol arasındaki burulmanın yarısı önkola
        tw=2*np.arctan2(np.array([dq[2,1]-dq[1,2],dq[0,2]-dq[2,0],dq[1,0]-dq[0,1]])@fd,1+np.trace(dq));put('okol'+S,el,rig.axis(fd,np.clip(tw,-1.7,1.7)*.5)@Fo,J['elb'+q]);put('el'+S,wr,Rh,J['wri'+q])
    return M
# ---- zaman çizelgesi (saniye): her sütun bir kanal; aralar yumuşak eğri (döngülü)
def egri(ts,vs,t,T=16.):
    ts=np.asarray(ts,float);vs=np.asarray(vs,float);from scipy.interpolate import PchipInterpolator as PI;return PI(np.r_[ts-T,ts,ts+T],np.r_[vs,vs,vs])(t%T)
KU=N(np.array([-.52,.02,.86])) # klasör yüzünün normali (anb.setf ile aynı)
def poz(R,t,T=16.):
    """t saniyedeki duruş. +y antrenörün solu, x baktığı yön. Kanallar ayrı ayrı yumuşatılır; baş önce, göğüs sonra, el en son döner"""
    w=2*np.pi/T;W_=np.exp(-.5*(np.arange(-4,5)/2.)**2);W_/=W_.sum()
    def e(*kv,yum=.09,gec=0.):
        ts,vs=zip(*kv);return float(sum(k*egri(ts,vs,(t-gec+i*yum)%T) for k,i in zip(W_,np.arange(-4,5)/2.)))
    nef=np.sin(2*np.pi*t/4.);G=lambda a,s:np.exp(-((t-a)/s)**2);sal=lambda *k:sum(np.sin(w*h*t+f)/h**.5 for h,f in k)/2 # nefes; yavaş salınım
    # 0–3 klasörü parmağıyla izleyerek okur · 3–6,3 gelenleri izler, kronometreyi hazır tutar · 6,9'da basar, başıyla arkalarından döner · 8,3–9,7 klasöre üç kez vurup "hadi" der · 10–11,6 süreye bakar · 12–14,2 sana bakıp başını sallar
    kos=lambda u:np.degrees(np.arctan2(2.8*(u-6.95)-.1,1.75)) # koşucuların antrenöre göre açısı
    izl=np.clip((t-2.9)/.8,0,1)*np.clip((9.5-t)/.7,0,1);izl=izl*izl*(3-2*izl);yk=np.clip(kos(t+.06),-54,57) # baş koşucuya kilitli
    byk=np.clip(kos(t-.22),-54,57)
    ag=e((0,1),(2.4,.9),(3.9,-.85),(6.6,-.75),(8.1,.85),(9.9,.8),(11.6,-.2),(12.6,-.85),(14.2,-.7),(15.3,.9),yum=.14)+.10*sal((3,.4),(5,2.),(7,.9)) # ağırlık: +1 sol bacak
    hy0=e((0,-3),(1.4,3),(2.6,-2),(10.0,-9),(11.4,-5),(12.0,30),(13.9,32),(14.8,4),(15.6,-3));hp0=e((0,27),(1.4,30),(2.6,26),(3.4,4),(9.4,4),(10.1,25),(11.4,24),(12.1,3),(14.0,3),(14.8,20),(15.5,27))
    hy=hy0*(1-izl)+yk*izl+1.2*sal((4,1.),(7,.3),(11,2.));hp=hp0*(1-izl)+(4+1.5*np.sin(np.pi*np.clip((t-6.4)/1.6,0,1)))*izl+5.5*(G(12.75,.17)+.75*G(13.2,.16))+3.*(G(8.75,.13)+G(9.12,.13)+G(9.49,.13))+.7*sal((5,.2),(9,1.3))
    by=(e((0,-3),(1.4,0),(2.6,-2),(10.2,-5),(11.4,-3),(12.3,14),(14.1,14),(15.,1),(15.7,-3),yum=.13))*(1-izl)+.32*byk*izl
    kr=e((0,0),(3.1,0),(4.3,1),(7.5,1),(8.2,0),(9.7,0),(10.4,.85),(11.4,.85),(12.4,0),(15.9,0),gec=.05);ky=e((0,1),(2.4,1),(3.3,0),(7.6,0),(8.4,1),(9.6,1),(10.3,0),(14.6,0),(15.6,1),gec=.08);kr=min(kr,1-ky) # kr: kronometre göğüs önünde, ky: el klasörde
    tik=G(6.95,.08);iz=e((0,0),(3.1,0),(4.2,1),(6.2,1),(7.4,.2),(8.,0),(15.9,0),yum=.14);vur=sum(G(a,.085) for a in(8.75,9.12,9.49));oku=1-np.clip((t-2.8)/.4,0,1)+np.clip((t-14.9)/.5,0,1)
    p=dict(pel=np.array([.006*sal((2,0),(5,1.))+.014*iz,.044*ag,-.003+.003*nef-.005*vur-.005*abs(ag)]),pyaw=3*ag+.14*by*1.,proll=-3.6*ag,ppit=1.+2.4*iz,byaw=by,bpit=hp*.12+1.1*nef-1.8+5.5*iz+2.2*vur,brol=2.6*ag+1.6*iz+.5*sal((3,1.),(5,0)),hyaw=hy,hpit=hp,hrol=-1.6*ag+e((0,2),(3.6,-3),(6.5,-2),(8.6,3),(12.6,-5),(14.,-3),(15.2,1.5)),omz=.10+.018*nef+.05*vur)
    p['ayak']=dict(R=(-.03,-.128,-16,15*max(0,ag)),L=(.055,.115,13,15*max(0,-ag)));c=np.array([0,0,.007*nef]);th=by*D2*.55;don=lambda v:np.array([v[0]*np.cos(th)-v[1]*np.sin(th),v[0]*np.sin(th)+v[1]*np.cos(th),v[2]])
    L=np.array([.240,.155,1.085])+c+[0,0,.010*np.sin(w*t)]+np.array([-.02,.02,-.055])*iz+np.array([0,0,-.012])*vur;L=don(L);p['kl']=L # sol el klasörü alttan kavrar, gövdeyle döner
    lo=don(np.array([.030,-.285,.955])+[.014*sal((3,0.),(5,1.)),0,0]);hi=don(np.array([.262,-.120,1.150])+c+[0,0,-.010*tik]+.03*np.array([-1,1,2.])*G(10.9,.7));hp_=np.array([.40,.86,-.05]);hp_=N(hp_-KU*(hp_@KU));iz_y=.05-.10*((t%16+.6)%1.55)/1.55 # satırları izleyen parmak
    kc=L+KU*.030+np.array([.05,-.01,0])+don(np.array([.045,-.075,0]))*(1-oku);pat=kc-hp_*.135+KU*(.055*(1-vur)*(1-oku)+.062)+oku*np.array([.55,0,.33])*iz_y
    kl=1-kr-ky;q=lo*kl+hi*kr+pat*ky+np.array([.07,-.03,0])*np.sin(np.pi*np.clip(kr+ky,0,1))
    dn=lambda a,b,u:N(np.asarray(a,float)*kl+np.asarray(b,float)*kr+np.asarray(u,float)*ky)
    p['el']=dict(L=(L,(.80,-.58,.16),(.10,.25,1.),(-.35,.55,-.85)),R=(q,dn((.16,.02,-1),(.70,.60,.38),hp_),dn((.05,1,0),(-.40,.62,-.50),-KU),(-.55,-.45,-.7)))
    return p
def kirp(t):return max(np.exp(-((t-a)/.075)**2) for a in(1.1,3.2,5.6,8.15,10.0,11.7,13.4,15.1))
if __name__=='__main__':
    R,P=build();del R.g;pickle.dump((R,P),open(K+'/an.pkl','wb'));import collections
    for t in np.arange(0,16,.5):
        M=dur(R,poz(R,t));h={q:M['el.'+q][:3]@np.r_[R.J['wri'+q],1] for q in 'RL'};pz=poz(R,t);assert np.linalg.norm(h['L']-pz['el']['L'][0])<.01 and np.linalg.norm(h['R']-pz['el']['R'][0])<.02,(t,h)
        for b in M:assert abs(np.linalg.det(M[b][:3,:3])-1)<1e-6,b
    print('tamam',{k:(v[0].shape if isinstance(v,tuple) else v.shape) for k,v in P.items()})
