# Yol boyunun değişen parçaları (120 m'lik tur): çiçeklikler, çitteki sarmaşıklar, karşı kıyının evleri, seraları, parkı, camisi, ağaçları; park yanındaki gölge ağaçları.
import math,random,numpy as np,bpy,bitki as B_;from yard import *;from types import SimpleNamespace as NS
nrm=B_.nrm
def papatya(r,n=11):
    """beyaz taç yapraklı, sarı göbekli çiçek; c: 0 yaprak 1 göbek"""
    V=[];F=[];K=[]
    for i in range(n):
        a=2*np.pi*i/n+r.uniform(-.1,.1);d=np.array([np.cos(a),np.sin(a),0]);e=np.array([-d[1],d[0],0]);o=len(V);V+=[d*.22+[0,0,.02]-e*.07,d*.22+[0,0,.02]+e*.07,d*1.+e*.17+[0,0,-.10],d*1.-e*.17+[0,0,-.10]];F.append((o,o+1,o+2,o+3));K+=[0]*4
    v,f=elg((0,0,.03),(.27,.27,.13),8,4);o=len(V);return np.array(V+[np.array(q) for q in v]),np.array(F+[tuple(i+o for i in q) for q in f]),np.array(K+[1.]*len(v))
def ponpon(r,n=46,kat=1.):
    """kadife çiçeği / ortanca topu: yarım küreye dizilen küçük taç yapraklar"""
    d=nrm(r.normal(0,1,(n,3)));d[:,2]=np.abs(d[:,2])*kat;v,f=B_.leaves(d*.55,d+[0,0,.1],.55,r,w=.8,spread=.25);return v,f,np.repeat(r.random(n),6)
def cali(x,y,z0,r,rad,h,nl,yap,w,H,nf,sz,der=.72):
    """yaprak topu + yola bakan çiçekler"""
    def kab(n,lo,hi):
        d=nrm(r.normal(0,1,(n,3)));d[:,2]=np.abs(d[:,2]);k=r.uniform(lo,hi,(n,1))**.5;b=1+.18*np.sin(d[:,:1]*5+x)*np.cos(d[:,1:2]*4+y);return d,d*k*b*[rad,rad*der,h]+[x,y,z0]
    d,P=kab(nl,.2,1.);V,F=B_.leaves(P,d*.9+[0,0,.25],r.uniform(.75,1.25,nl)*yap,r,w=w);d,P=kab(nf*3,.92,1.12);k=(d@np.array([.15,-.7,.6]))+r.uniform(-.35,.35,len(d));i=np.argsort(-k)[:nf];m=len(H)
    return (V,F,np.repeat(r.random(nl),6)),B_.cat([B_.place(H[j],P[i][j::m],d[i][j::m]+[0,-.2,.3],r.uniform(.75,1.15,len(P[i][j::m]))*sz,r) for j in range(m)])
def lavanta(x,y,z0,r,n=70,h=.52):
    """gri yeşil öbek, mor başaklar"""
    a=r.uniform(0,2*np.pi,n);e=r.uniform(.05,.55,n);d=np.stack([np.cos(a)*e,np.sin(a)*e,np.ones(n)],1);d=nrm(d);L=r.uniform(.75,1.1,n)*h;p0=np.stack([x+.07*np.cos(a),y+.07*np.sin(a),np.full(n,z0)],1);T=[];C=[]
    m=16;t=np.linspace(.0,.72,m)[None,:,None];P=(p0[:,None]+d[:,None]*L[:,None,None]*t).reshape(-1,3);v,f=B_.leaves(P,np.repeat(d,m,0),r.uniform(.05,.09,len(P)),r,w=.16,spread=.35);T=(v,f,np.repeat(r.random(len(P)),6))
    m=22;t=(.74+.26*r.random((n,m)))[...,None];P=(p0[:,None]+d[:,None]*L[:,None,None]*t).reshape(-1,3);v,f=B_.leaves(P,np.repeat(d,m,0)*.6,r.uniform(.014,.024,len(P)),r,w=.8,spread=.9);return T,(v,f,np.repeat(r.random(len(P)),6))
# çiçeklik sırası (x aralığı, tür); sınırlarda karışır
YER=[(0,17,'gulkarisik'),(17,31,'lavpap'),(31,45,'ortanca'),(45,60,'gulpembe'),(60,74,'kadife'),(74,89,'zakkum'),(89,105,'gulbeyaz'),(105,120,'sardunya')]
CIT=[(0,20,'yasemin'),(20,33,'bos'),(33,47,'begonvil'),(47,58,'bos'),(58,75,'yasemin'),(75,88,'sarmasik'),(88,97,'bos'),(97,112,'begonvil2'),(112,120,'yasemin')]
def bol(T,x,L,r,kar=1.2):
    x=(x+r.normal(0,kar))%L*120/L
    return next(t for a,b,t in T if a<=x<b)
def kenar(g):
    s=NS(**g);R=np.random.default_rng(5);L,L0,yap,YF,road,Z0=s.L,s.L0,s.yap,s.YF,s.road,.08
    M=dict(gul_y=s.M_gul,kir=s.M_kir,bey=s.M_bey,pem=yap('gul_pembe',(.70,.10,.20),(.86,.28,.36),.55,.25),som=yap('gul_somon',(.80,.24,.12),(.90,.42,.24),.55,.25),pap=yap('gul_papatya',(.86,.85,.80),(.80,.44,.01),.6,.2),papy=yap('ot_papatya',(.045,.09,.018),(.13,.22,.05),.6,.35),lav=yap('gul_lavanta',(.17,.09,.42),(.34,.22,.66),.6,.25),lavy=yap('ot_lavanta',(.10,.14,.085),(.24,.29,.19),.7,.3),
        ormav=yap('gul_ortmavi',(.12,.22,.68),(.36,.48,.84),.6,.3),orpem=yap('gul_ortpembe',(.70,.20,.42),(.84,.46,.62),.6,.3),ory=yap('gul_ortyaprak',(.030,.080,.016),(.085,.19,.040),.4,.35),kad=yap('gul_kadife',(.82,.22,.004),(.92,.46,.01),.6,.2),kad2=yap('gul_kadife2',(.88,.58,.01),(.93,.72,.04),.6,.2),kady=yap('gul_kadyaprak',(.025,.075,.014),(.07,.16,.03),.5,.3),
        zak=yap('gul_zakkum',(.80,.20,.34),(.90,.46,.54),.55,.3),zakb=yap('gul_zakbeyaz',(.86,.84,.80),(.92,.90,.86),.55,.3),zaky=yap('gul_zakyaprak',(.030,.070,.024),(.090,.155,.055),.4,.3),sar=yap('gul_sardunya',(.78,.02,.02),(.90,.07,.05),.55,.2),sarp=yap('gul_sardpembe',(.80,.12,.40),(.90,.34,.58),.55,.2),sary=yap('gul_sardyaprak',(.040,.100,.018),(.11,.22,.045),.5,.3))
    K={k:[] for k in M};sap=[];gh=[B_.rosehead(R) for _ in range(3)];ph=[papatya(R) for _ in range(3)];kh=[ponpon(R) for _ in range(3)];oh=[ponpon(R,90,.8) for _ in range(3)];st=B_.star()
    lamba=lambda x:min(abs((x-a+L0/2)%L0-L0/2) for a in s.LX)
    x=.3
    while x<L-.2:
        t=bol(YER,x,L,R);y=2.07+R.uniform(-.06,.06);adim=R.uniform(.50,.78)
        if lamba(x)>.24:
            if t.startswith('gul'):
                a,fl,sp=B_.rosebush(x,y,Z0,R,rad=R.uniform(.34,.46),h=R.uniform(.48,.72),nf=int(R.uniform(26,44)) if R.random()<.8 else 14);K['gul_y'].append(a);sap.append(sp);c=dict(gulkarisik='kir' if math.sin(x*.9)>-.1 else 'bey',gulpembe='pem' if R.random()<.7 else 'som',gulbeyaz='bey' if R.random()<.75 else 'pem')[t];K[c].append(fl)
            elif t=='lavpap':
                if math.sin(x*1.1+1)>-.2:
                    for _ in range(3):a,fl=lavanta(x+R.uniform(-.2,.2),y+R.uniform(-.22,.18),Z0,R,h=R.uniform(.45,.62));K['lavy'].append(a);K['lav'].append(fl)
                else:a,fl=cali(x,y,Z0,R,R.uniform(.34,.44),R.uniform(.34,.46),1100,.045,.32,ph,int(R.uniform(46,70)),.034);K['papy'].append(a);K['pap'].append(fl)
            elif t=='ortanca':a,fl=cali(x,y,Z0,R,R.uniform(.40,.50),R.uniform(.55,.78),620,.10,.75,oh,int(R.uniform(13,20)),.095);K['ory'].append(a);K['ormav' if math.sin(x*.8)>-.25 else 'orpem'].append(fl);adim+=.12
            elif t=='kadife':
                for dy in(-.20,.12):a,fl=cali(x+R.uniform(-.1,.1),y+dy,Z0,R,R.uniform(.24,.30),R.uniform(.26,.36),620,.05,.35,kh,int(R.uniform(16,26)),.040);K['kady'].append(a);K['kad' if dy<0 else 'kad2'].append(fl)
                adim=R.uniform(.40,.52)
            elif t=='zakkum':a,fl=cali(x,y+.06,Z0,R,R.uniform(.42,.54),R.uniform(1.0,1.45),1500,.115,.17,[st],int(R.uniform(80,130)),.030);K['zaky'].append(a);K['zak' if math.sin(x*.7+2)>-.3 else 'zakb'].append(fl);adim+=.25
            else:a,fl=cali(x,y,Z0,R,R.uniform(.30,.40),R.uniform(.32,.44),760,.062,.9,kh,int(R.uniform(18,28)),.046);K['sary'].append(a);K['sar' if math.sin(x*1.3)>-.2 else 'sarp'].append(fl)
        x+=adim
    for k,q in K.items():
        if q:s.bput('gul_'+k,B_.cat(q),M[k])
    v,f=join(sap);road(mesh_('gul_sap',v,f,s.M_sap));n=20800;P=np.stack([R.uniform(0,L,n),1.72+np.abs(R.normal(0,.28,n)).clip(0,.8),np.full(n,.08)],1);v,f=B_.grass(P,R.uniform(.08,.30,n),R);s.bput('ot',(v,f,np.repeat(R.random(n),8)),s.M_ot)
    # çitten sarkanlar
    BG=dict(begonvil=yap('gul_begonvil',(.62,.02,.30),(.80,.08,.46),.6,.45),begonvil2=yap('gul_begonvil2',(.80,.16,.05),(.88,.34,.12),.6,.45));MS_=yap('yasemin_sarm',(.020,.060,.012),(.075,.17,.030),.35,.35);W=dict(y=[],yc=[],s=[],begonvil=[],begonvil2=[],by=[]);St=[];gov=[]
    dal=lambda x:max(0,.55+.42*math.sin(2*math.pi*(11*x/L+.12))+.34*math.sin(2*math.pi*(27*x/L+.4))+.2*math.sin(2*math.pi*(53*x/L)))
    for x in np.arange(0,L,.05):
        t=bol(CIT,x,L,R,.7);d=min(1.25,dal(x))
        if t=='bos' or d<.12:continue
        yg=1.25 if t.startswith('beg') else 1.;nl=int(d*105);low=1.12-d*R.uniform(.45,.95);z=np.where(R.random(nl)<.5,1.12+R.normal(.05*(yg>1),.055*yg,nl)*(1+.6*d),R.uniform(low,1.16,nl));y=YF+R.normal(-.03,(.085+.07*d)*yg,nl);P=np.stack([x+R.uniform(-.05,.05,nl),y,z],1);nr=np.stack([R.normal(0,.3,nl),np.sign(y-YF)*.8,np.full(nl,.35)],1)
        v,f=B_.leaves(P,nr,R.uniform(.035,.062,nl)*(1.35 if t=='sarmasik' else 1),R,w=.8 if t=='sarmasik' else .55);c=np.repeat(np.clip(.5+.35*(z-.9)+R.normal(0,.22,nl),0,1),6)
        if t=='yasemin':
            W['y'].append((v,f,c));m=int(nl*.42);i=R.integers(0,nl,m);nn=nrm(np.stack([R.normal(0,.5,m),-1+R.normal(0,.5,m),R.uniform(0,1,m)],1));W['yc'].append(B_.place(st,P[i]+nn*.055,nn,R.uniform(.014,.021,m),R))
        elif t=='sarmasik':W['s'].append((v,f,c))
        else:
            W['by'].append((v,f,c));m=int(nl*1.1);i=R.integers(0,nl,m);nn=nrm(np.stack([R.normal(0,.5,m),-1+R.normal(0,.5,m),R.uniform(-.1,1,m)],1));v,f=B_.leaves(P[i]+nn*R.uniform(.02,.09,(m,1)),nn,R.uniform(.030,.048,m),R,w=.85,spread=.8);W[t].append((v,f,np.repeat(R.random(m),6)))
        if R.random()<.14*d:
            p=np.array([x,YF+R.uniform(-.1,.1),1.1]);a=R.uniform(-1,1);T=np.linspace(0,1,7)[:,None];q=p+T*[a*.22,-.05,.30]+T**2*[a*.12,-.04,-.16];St.append(tube(q,.0025,4));n=12;i=R.integers(1,7,n);vv,ff=B_.leaves(q[i],np.tile([a,0,.6],(n,1)),R.uniform(.03,.05,n),R);W['s' if t=='sarmasik' else 'y' if t=='yasemin' else 'by'].append((vv,ff,np.full(len(vv),.85)))
        if abs(x/.05%28)<.5:o=R.uniform(-.12,.12);gov.append(tube(np.array([[x+o,YF-.1,.08],[x+o*.3+.05,YF-.07,.45],[x-o,YF+.02,.8],[x+o*2,YF-.03,1.15]]),(.012,.009,.007,.004),5))
    for k,m in(('y',s.M_yas),('yc',s.M_yc),('s',MS_),('by',s.M_gul),('begonvil',BG['begonvil']),('begonvil2',BG['begonvil2'])):s.bput('yasemin_'+k,B_.cat(W[k]),m)
    v,f=join(St);road(mesh_('filiz',v,f,s.M_sap));v,f=join(gov);road(mesh_('yas_govde',v,f,s.M_sap))
    # yol yüzü: bisiklet işareti, mazgal, dökülen yapraklar
    wh=mat('boya',dim_((.56,.54,.50),1. if s.DAY else .5),.7);P=[]
    def ser(a,b,w=.022):a=np.array(a,float);b=np.array(b,float);d=b-a;n=np.array([-d[1],d[0]])/np.linalg.norm(d)*w;return [(*q,.0035) for q in(a-n,b-n,b+n,a+n)],[(0,1,2,3)]
    def hal(c,rr,w=.022,n=22):v=[(c[0]+(rr+e)*math.cos(2*math.pi*i/n),c[1]+(rr+e)*math.sin(2*math.pi*i/n),.0035) for i in range(n) for e in(-w,w)];return v,[(2*i,2*i+1,(2*i+3)%(2*n),(2*i+2)%(2*n)) for i in range(n)]
    for x,y,yn in((11.,.93,-1),(41.,.93,-1),(71.,.93,-1),(101.,.93,-1)) if g['UZAK'] else((11.,.93,-1),(41.,-.33,1),(71.,.93,-1),(101.,-.33,1)): # sağdan gidilir: -x yönü sağ şerit +y. Yol sahnesinde yalnız koşucularla aynı yön görünür. İşaret sürüş yönünde uzatılmış, giden okur
        T=lambda u,v_:(x+yn*v_*1.7,y-yn*u);q=[hal((0,0),.17),hal((0,0),.17)];w0,w1=(-.27,0.),(.27,0.);c0,c1,c2,c3=(-.10,.30),(.17,.30),(-.02,0.),(.19,.40)
        L_=[ser(w0,c0),ser(c0,c1),ser(c1,c2),ser(c0,c2),ser(w0,c2),ser(c3,w1),ser((.12,.42),(.24,.42)),ser((-.17,.34),(-.05,.34)),hal(w0,.17),hal(w1,.17)]
        for i_,(v,f) in enumerate(L_):P.append(([(*T(a,b),.0035+i_*.0003) for a,b,_ in v],f)) # aynı yükseklikte üst üste binen parçalar HIP'te siyah leke yapıyordu
        P.append(([(*T(a,b),.0035) for a,b in((-.03,.75),(.03,.75),(.03,1.15),(-.03,1.15))],[(0,1,2,3)]));P.append(([(*T(a,b),.0038) for a,b in((-.12,1.12),(.12,1.12),(0,1.42))],[(0,1,2)]))
    v,f=join(P);road(mesh_('bisiklet',v,f,wh))
    dm=mat('mazgal',(.022,.022,.024),.55,Metallic=.5);v,f=join([boxg(x+i*.045,x+i*.045+.022,1.27,1.53,0,.006) for x in(5.,20.,35.,50.) for i in range(11)]+[boxg(x-.03,x+.53,y0,y0+.02,0,.007) for x in(5.,20.,35.,50.) for y0 in(1.25,1.53)]);s.road0(mesh_('mazgal',v,f,dm))
    n=2600;x=R.uniform(0,L,n);y=np.where(R.random(n)<.6,1.5-np.abs(R.normal(0,.35,n)),R.uniform(-4.5,1.5,n));P=np.stack([x,y,R.uniform(.004,.012,n)],1);A=np.stack([R.normal(0,1,n),R.normal(0,1,n),R.normal(0,.12,n)],1);v,f=B_.leaves(P,A,R.uniform(.022,.055,n),R,w=.6,spread=.05,up=[0,0,1.]);s.bput('dokulen',(v,f,np.repeat(R.random(n),6)),yap('kuru_yaprak',(.12,.055,.015),(.34,.22,.045),.7,.1))
def dim_(c,k):return tuple(k*x for x in c)
def sogut(sd,H=8.,W=7.5):
    """salkım söğüt: kemerli dallar, aşağı sarkan ince yapraklı ipler"""
    r=np.random.default_rng(sd);B=[tube(np.array([[0,0,0],[.1,.05,H*.3],[-.05,.1,H*.52]]),(.34,.26,.18),9)];P=[];A=[];K=[]
    for i in range(34):
        a=i*2.39996+r.uniform(-.3,.3);rr=W/2*math.sqrt(r.uniform(.15,1));h=H*r.uniform(.82,1.)*(1-.18*(rr/(W/2))**2);T=np.linspace(0,1,7)[:,None];c=np.array([0,.05,H*.48])*(1-T)+np.array([rr*math.cos(a),rr*math.sin(a),h])*T+np.array([0,0,1.6])*T*(1-T)*2;B.append(tube(c,np.linspace(.09,.012,7),5,False))
        for _ in range(26):
            t=r.uniform(.45,1);p=np.array([np.interp(t,T[:,0],c[:,k]) for k in range(3)])+r.normal(0,.35,3)*[1,1,.3];n=int(r.uniform(30,62));L=min(p[2]-r.uniform(.5,1.8),r.uniform(2.,5.));z=np.linspace(0,L,n);sw=r.normal(0,.10,2);P.append(p+np.stack([sw[0]*z/2+.03*np.sin(z*3),sw[1]*z/2,-z],1));A.append(np.stack([r.normal(0,.5,n),r.normal(0,.5,n),np.full(n,-1.1)],1));K.append(np.full(n,np.clip(r.normal(.5,.2),0,1)))
    P=np.concatenate(P);v,f=B_.leaves(P,np.concatenate(A),r.uniform(.10,.17,len(P)),r,w=.20,spread=.25);return join(B),(v,f,np.repeat(np.concatenate(K),6))
def palmiye(sd,H=6.5):
    r=np.random.default_rng(sd);z=np.linspace(0,H,14);B=[tube(np.stack([.12*np.sin(z*.4),0*z,z],1),.20+.03*np.cos(z*9),10)];V=[]
    for i in range(40):
        a=i*2.39996;e=r.uniform(-.35,1.25);T=np.linspace(0,1,24);d=np.array([math.cos(a),math.sin(a)]);R_=2.3*T;zz=H+.1+R_*math.sin(e)*.8-1.5*T**2*(1.2-.5*e);c=np.stack([.12*math.sin(H*.4)+d[0]*R_*math.cos(e*.7),d[1]*R_*math.cos(e*.7),zz],1);B.append(tube(c[::4],.018,4,False));t=np.gradient(c,axis=0);t=nrm(t);sd_=nrm(np.cross(t,[0,0,1.]))
        for sg in(-1,1):v,f=B_.leaves(c[2:],sg*sd_[2:]+t[2:]*.6+[0,0,-.25],.55*np.sin(np.pi*np.clip(T[2:]*.9+.08,0,1))+.08,r,w=.09,spread=.06);V.append((v,f,np.full(len(v),np.clip(r.normal(.5,.2),0,1))))
    return join(B),B_.cat(V)
def ev(s,x,y,w,d,kat,duvar,cati,rr,balkon=True,ad='ev'):
    """2-3 katlı ev: kiremit kırma çatı, pencere kasaları, balkon korkulukları; ön yüz yola (−y) bakar"""
    FZ,road=s.FZ,s.road;H=kat*2.9;v,f=join([boxg(x-w/2,x+w/2,y,y+d,FZ,FZ+H),boxg(x-w/2-.05,x+w/2+.05,y-.05,y+d+.05,FZ,FZ+.5)]+[boxg(x-w/2-.03,x+w/2+.03,y-.03,y+d+.03,FZ+k*2.9-.12,FZ+k*2.9) for k in range(1,kat)]);road(mesh_(ad,v,f,duvar))
    z=FZ+H;o=.7;h=.36*min(w,d)*.62;m=min(w,d)/2;A=[(x-w/2-o,y-o,z),(x+w/2+o,y-o,z),(x+w/2+o,y+d+o,z),(x-w/2-o,y+d+o,z)];rg=[(x-w/2+m,y+d/2,z+h),(x+w/2-m,y+d/2,z+h)] if w>=d else [(x,y+m,z+h),(x,y+d-m,z+h)];fa=[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)] if w>=d else [(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)]
    road(mesh_(ad+'_dam',A+rg,fa,cati));v,f=join([boxg(x-w/2-o,x+w/2+o,y-o,y+d+o,z-.14,z),boxg(x+w*.2,x+w*.2+.6,y+d*.55,y+d*.55+.6,z,z+h+.7)]);road(mesh_(ad+'_sacak',v,f,s.cer))
    ks=[];cm=[];bl=[];dm=[];n=max(2,int(w/2.4));g=w/n
    for k in range(kat):
        for i in range(n):
            cx=x-w/2+g*(i+.5);z0=FZ+k*2.9;bal=balkon and k>0 and i in(n//2,n//2-1) and n>2
            if bal:ks.append(boxg(cx-.62,cx+.62,y-.05,y+.02,z0+.02,z0+2.25));cm.append((cx-.54,cx+.54,y-.065,z0+.10,z0+2.17,k,i))
            elif k==0 and i==0:ks.append(boxg(cx-.55,cx+.55,y-.05,y+.02,z0,z0+2.2));dm.append(boxg(cx-.47,cx+.47,y-.07,y,z0+.05,z0+2.12))
            else:ks.append(boxg(cx-.62,cx+.62,y-.05,y+.02,z0+.88,z0+2.22));cm.append((cx-.54,cx-.03,y-.065,z0+.96,z0+2.14,k,i));cm.append((cx+.03,cx+.54,y-.065,z0+.96,z0+2.14,k,i));ks.append(boxg(cx-.70,cx+.70,y-.12,y,z0+.80,z0+.87))
        if balkon and k>0 and n>2:
            a,b=x-w/2+g*(n//2-1)+.15,x-w/2+g*(n//2+1)-.15;z0=FZ+k*2.9;bl+=[boxg(a,b,y-1.25,y,z0-.14,z0+.02)];dm+=[boxg(a,b,y-1.25,y-1.21,z0+.98,z0+1.03)]+[boxg(a+j*(b-a)/22-.012,a+j*(b-a)/22+.012,y-1.24,y-1.22,z0+.02,z0+1.) for j in range(23)]+[boxg(q-.02,q+.02,y-1.25,y,z0+.98,z0+1.03) for q in(a,b)]
    yan=[(yy,k) for k in range(kat) for yy in(y+d*.3,y+d*.7)] # kuzey ve güney yan pencereler
    for yy,k in yan:
        z0=FZ+k*2.9
        for sx in(-1,1):xx=x+sx*w/2;ks.append(boxg(xx-.03,xx+.03,yy-.55,yy+.55,z0+.9,z0+2.2));cm.append((xx+sx*.035-.004,xx+sx*.035+.004,(yy-.47,yy+.47),z0+.98,z0+2.12,k,9))
    for nm,Q,m in((ad+'_kasa',ks,s.cer),(ad+'_balkon',bl,duvar),(ad+'_demir',dm,s.blk)):
        if Q:v,f=join(Q);road(mesh_(nm,v,f,m))
    ac=[q for q in cm if not s.NIGHT or (q[5]*7+q[6]*3+int(x))%5<3];kp=[q for q in cm if q not in ac];kut=lambda q:boxg(q[0],q[1],q[2],q[2]+.02,q[3],q[4]) if not isinstance(q[2],tuple) else boxg(q[0],q[1],q[2][0],q[2][1],q[3],q[4])
    for Q,m in((ac,s.cm2),(kp,s.kcam_)):
        if Q:v,f=join([kut(q) for q in Q]);road(mesh_(ad+'_cam',v,f,m))
def karsi(g):
    s=NS(**g);R=np.random.default_rng(9);L,L0,yap,road,FZ,YK=s.L,s.L0,s.yap,s.road,s.FZ,s.YK;kk=1. if s.DAY else .6;dim=s.dim;NIGHT=s.NIGHT
    s.cm2=emis('cam2',(1,.70,.36),float(s.A.get('cam2',1.6))) if NIGHT else mat('cam2',(.05,.06,.07),.1);s.kcam_=mat('camk',(.02,.025,.03),.08);s.gal=mat('galvaniz2',(.42,.44,.45),.45,Metallic=.6);sv=lambda n,c:mat(n,dim(c,kk),.9)
    def sivali(n,c):
        m=sv(n,c);q=s.G(m);tc=q.n('TexCoord').outputs[3];q.set('Base Color',q.mix(s.nz(q,tc,.8,6.),dim(c,kk*.80),dim(c,kk*1.06)));return m
    krm=mat('kiremit2',dim((.36,.13,.07),kk),.85);q=s.G(krm);tc=q.n('TexCoord').outputs[3];X=q.n('SeparateXYZ',{0:tc}).outputs;q.set('Base Color',q.mix(s.nz(q,tc,2.5,6.),dim((.24,.075,.040),kk),dim((.47,.19,.10),kk)));q.bump(q.m('SINE',q.m('MULTIPLY',X[0],2*math.pi/.24)),.7,.05)
    # evler: yolun karşısında, ağaçların arasında, her biri farklı
    ev(s,21.,61.,11.,9.,2,sivali('ev_sari',(.70,.55,.30)),krm,R,ad='evA');ev(s,56.5,63.,10.,10.,3,sivali('ev_beyaz',(.74,.72,.68)),krm,R,ad='evB');ev(s,72.,60.,12.,9.,2,sivali('ev_pembe',(.66,.38,.30)),krm,R,ad='evC');ev(s,86.,66.,9.,10.,3,sivali('ev_mavi',(.42,.54,.62)),krm,R,ad='evD');ev(s,112.,62.,13.,9.,2,sivali('ev_krem',(.74,.66,.52)),krm,R,ad='evE');ev(s,99.,84.,10.,9.,3,sivali('ev_yesil',(.50,.58,.44)),krm,R,ad='evF');ev(s,3.5,72.,10.,9.,3,sivali('ev_tas',(.62,.58,.50)),krm,R,ad='evG')
    # cami: kubbe ve minare, tepenin önünde
    tas=sivali('ev_cami',(.66,.63,.57));kur=mat('kursun',dim((.24,.27,.29),kk),.45,Metallic=.3);x,y=70.,118.;P=[boxg(x-7,x+7,y,y+14,FZ,FZ+7.5),boxg(x-5.4,x+5.4,y+1.6,y+12.4,FZ+7.5,FZ+9.3),cylg((x-8.6,y+1,FZ),(x-8.6,y+1,FZ+19.),1.0,14,.85),cylg((x-8.6,y+1,FZ+19.),(x-8.6,y+1,FZ+20.),1.55,16),cylg((x-8.6,y+1,FZ+20.),(x-8.6,y+1,FZ+24.),.78,14,.70)];v,f=join(P);road(smo(mesh_('cami',v,f,tas)));v,f=join([elg((x,y+7,FZ+9.2),(5.2,5.2,4.6),24,14),cylg((x-8.6,y+1,FZ+24.),(x-8.6,y+1,FZ+30.),.85,14,.02)]+[elg((x+a*5.6,y+7+b*5.6,FZ+7.4),(1.6,1.6,1.5),14,8) for a in(-1,1) for b in(-1,1)]);road(smo(mesh_('cami_kubbe',v,f,kur)));v,f=join([boxg(x-5+i*2.5-.5,x-5+i*2.5+.5,y-.05,y+.02,FZ+2.,FZ+5.) for i in range(5)]);road(mesh_('cami_cam',v,f,s.cm2))
    # seralar (Kadıköy'ün çiçekçileri): naylon tüneller
    nay=mat('naylon',dim((.72,.76,.76),kk),.35);p=nay.node_tree.nodes['Principled BSDF'];p.inputs['Transmission Weight'].default_value=.45;p.inputs['Roughness'].default_value=.55
    if NIGHT:p.inputs['Emission Color'].default_value=(1,.62,.34,1);p.inputs['Emission Strength'].default_value=.10
    ks=[];iv=[]
    for x0 in(63.,70.4,77.8):
        n=16;w=6.6;y0,y1=25.,39.;V=[(x0+w/2-w/2*math.cos(math.pi*i/n),y,FZ+3.1*math.sin(math.pi*i/n)**.8) for y in(y0,y1) for i in range(n+1)];F=[(i,i+1,n+2+i,n+1+i) for i in range(n)]+[tuple(range(n+1))[::-1],tuple(range(n+1,2*n+2))];ks.append((V,F))
        for yy in np.arange(y0,y1+.1,1.75):iv.append(tube([(x0+w/2-(w/2+.02)*math.cos(math.pi*i/n),yy,FZ+3.13*math.sin(math.pi*i/n)**.8) for i in range(n+1)],.028,6))
        iv+=[boxg(x0+w/2-.95,x0+w/2-.90,y0-.03,y0,FZ,FZ+2.1),boxg(x0+w/2+.90,x0+w/2+.95,y0-.03,y0,FZ,FZ+2.1),boxg(x0+w/2-.95,x0+w/2+.95,y0-.03,y0,FZ+2.05,FZ+2.1)]
    v,f=join(ks);road(smo(mesh_('sera',v,f,nay),50));v,f=join(iv);road(mesh_('sera_demir',v,f,s.gal))
    fide=[]
    for i,(a,b,h) in enumerate(((62.,85.,.30),(62.,85.,.26),(62.,85.,.34))):y=20.3+i*1.3;s.bput('sera_sira%d'%i,B_.hedge(a,b,y,y+.65,FZ,h,R,520,.05,.18),yap('yesil_cit_s%d'%i,*[((.03,.09,.014),(.10,.22,.03)),((.50,.03,.05),(.74,.10,.10)),((.62,.50,.03),(.80,.70,.08))][i],.5,.3))
    # belediye parkı: kamelya, salıncak, kaydırak, banklar
    ah=mat('ahsap',dim((.30,.15,.065),kk),.6);cx,cy=95.,25.;k6=[(cx+2.3*math.cos(math.pi*i/3),cy+2.3*math.sin(math.pi*i/3)) for i in range(6)];P=[cylg((a,b,FZ),(a,b,FZ+2.4),.075,8) for a,b in k6]+[boxg(cx-.8,cx+.8,cy-.4,cy+.4,FZ+.70,FZ+.76),cylg((cx,cy,FZ),(cx,cy,FZ+.7),.07,8)]
    for i in range(6):
        (a,b),(c,d)=k6[i],k6[(i+1)%6];P.append(tube([(a,b,FZ+2.38),(c,d,FZ+2.38)],.05,6))
        if i not in(4,):P+=[tube([(a,b,FZ+.86),(c,d,FZ+.86)],.03,6),tube([(a,b,FZ+.45),(c,d,FZ+.45)],.06,4)]
    v,f=join(P);road(mesh_('kamelya',v,f,ah));V=[(cx+3.*math.cos(math.pi*i/3),cy+3.*math.sin(math.pi*i/3),FZ+2.35) for i in range(6)]+[(cx,cy,FZ+3.9)];road(mesh_('kamelya_cati',V,[(i,(i+1)%6,6) for i in range(6)]+[tuple(range(6))[::-1]],krm))
    ren=lambda n,c:mat(n,dim(c,kk),.4);x,y=103.,26.;v,f=join([tube([(x,y+a,FZ),(x+.7,y,FZ+2.2),(x+1.4,y+a*0-a*0,FZ+2.2)][:2],.045,8) for a in(-.7,.7)]+[tube([(x+4.4,y+a,FZ),(x+3.7,y,FZ+2.2)],.045,8) for a in(-.7,.7)]+[tube([(x+.7,y,FZ+2.2),(x+3.7,y,FZ+2.2)],.045,8)]);road(smo(mesh_('salincak',v,f,ren('oyun_kirmizi',(.62,.05,.03)))));v,f=join([tube([(x+a+b,y,FZ+2.2),(x+a+b,y,FZ+.55)],.010,4) for a in(1.5,2.9) for b in(-.2,.2)]);road(mesh_('zincir',v,f,s.gal));v,f=join([boxg(x+a-.24,x+a+.24,y-.12,y+.12,FZ+.52,FZ+.56) for a in(1.5,2.9)]);road(mesh_('oturak',v,f,s.blk))
    x=109.;v,f=join([boxg(x-.6,x+.6,y-.6,y+.6,FZ+1.5,FZ+1.58)]+[cylg((x+a,y+b,FZ),(x+a,y+b,FZ+2.9),.05,8) for a in(-.6,.6) for b in(-.6,.6)]);road(mesh_('oyun_direk',v,f,ren('oyun_mavi',(.03,.16,.50))));road(mesh_('oyun_cati',[(x-.8,y-.8,FZ+2.85),(x+.8,y-.8,FZ+2.85),(x+.8,y+.8,FZ+2.85),(x-.8,y+.8,FZ+2.85),(x,y,FZ+3.7)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],ren('oyun_kirmizi2',(.62,.05,.03))));T=np.linspace(0,1,12);V=[];F=[]
    for i,t in enumerate(T):V+=[(x-.6-2.6*t,y+a,FZ+1.55*(1-t)**1.15+.12+h) for a,h in((-.32,.18),(-.28,0),(.28,0),(.32,.18))]
    for i in range(11):F+=[(4*i+j,4*i+j+1,4*i+j+5,4*i+j+4) for j in range(3)]
    road(mesh_('kaydirak',V,F,ren('oyun_sari',(.80,.52,.02)),True));P=[]
    for x in(90.,99.8,113.5):P+=[boxg(x-.8,x+.8,21.0+i*.13,21.1+i*.13,FZ+.43,FZ+.47) for i in range(3)]+[boxg(x-.8,x+.8,21.42,21.46,FZ+.58+i*.14,FZ+.68+i*.14) for i in range(2)]
    v,f=join(P);road(mesh_('bank',v,f,ah));v,f=join([boxg(x+a-.03,x+a+.03,21.,21.44,FZ,FZ+.43) for x in(90.,99.8,113.5) for a in(-.65,.65)]);road(mesh_('bank_ayak',v,f,s.blk))
    kum=mat('kauc',dim((.30,.10,.07),kk),.95);road(npm('oyun_zemin',[(101.5,23.4,FZ+.014),(111.5,23.4,FZ+.014),(111.5,29.,FZ+.014),(101.5,29.,FZ+.014)],[(0,1,2,3)],kum))
    # çit bitkileri, renkli yer örtüsü
    for nm,x0,x1,y0,y1,h,m,d,lf,rf in(('mor3',61.,86.,19.4,19.9,.42,s.M_mor,420,.05,.18),('yesil4',88.,118.,19.5,20.,.46,s.M_yes,420,.05,.16),('sari3',87.,100.,30.5,32.,.8,s.M_sar,260,.07,.2),('yesil5',100.,118.,33.,34.6,.9,s.M_yes,220,.08,.14),('kizil3',114.6,118.6,22.,26.,1.2,s.M_kz,330,.07,.25)):s.bput(nm,B_.hedge(x0,x1,y0,y1,FZ,h,R,d,lf,rf),m)
    # ağaç türleri
    koyu=yap('cinar_servi',(.014,.034,.012),(.045,.085,.026),.6,.2);zey=yap('cinar_zeytin',(.09,.12,.065),(.26,.30,.19),.5,.3);erg=yap('cinar_erguvan',(.52,.10,.32),(.74,.26,.50),.6,.4);sog=yap('cinar_sogut',(.09,.16,.030),(.24,.36,.075),.5,.45);pal=yap('cinar_palmiye',(.030,.075,.018),(.11,.20,.050),.4,.3);cam=yap('cinar_cam',(.018,.050,.018),(.060,.12,.040),.6,.2)
    T=dict(servi=(B_.tree(31,H=11.,W=1.9,trunk=.16,base=.04,n=80,nl=300,leaf=.13,shape='kavak'),koyu),zeytin=(B_.tree(32,H=4.6,W=4.4,trunk=.20,base=.24,n=46,nl=330,leaf=.11,shape='cinar'),zey),erguvan=(B_.tree(33,H=5.4,W=5.2,trunk=.15,base=.26,n=52,nl=330,leaf=.10,shape='cinar'),erg),sogut=(sogut(34),sog),palmiye=(palmiye(35),pal),cam=(B_.tree(36,H=13.,W=8.4,trunk=.30,base=.56,n=60,nl=330,leaf=.17,shape='cinar'),cam));D={}
    for k,((b,l),m) in T.items():
        a=mesh_('govde_'+k,b[0],b[1],s.bark,True);c=npm('tac_'+k,l[0],l[1],m,False,c=l[2]);a.hide_render=c.hide_render=True;D[k]=(a.data,c.data)
    def ag(k,x,y,sc,z=FZ-.1):
        for me in D[k]:o=bpy.data.objects.new('agac',me);bpy.context.collection.objects.link(o);o.location=(x,y,z);o.scale=(sc,sc,sc*R.uniform(.94,1.08));o.rotation_euler[2]=R.uniform(0,6.28);road(o)
    s2=lambda i,x,y,sc:s.agac(i,x,y,sc,R.uniform(0,6.28))
    for k,x,y,sc in(('sogut',89.5,22.6,.92),('sogut',116.6,30.,.8),('erguvan',60.6,22.8,.95),('erguvan',100.6,31.6,1.),('erguvan',44.,37.,.9),('palmiye',86.8,33.,.95),('palmiye',61.4,37.5,1.05),('servi',76.6,56.5,.9),('servi',78.4,57.2,1.05),('servi',80.4,56.6,.85),('servi',61.8,110.,1.2),('servi',79.6,112.,1.3),('servi',82.4,111.,1.1),('cam',105.6,57.5,.95),('cam',28.6,66.,.9),('cam',64.6,72.,1.),('zeytin',92.,40.2,1.),('zeytin',97.8,40.6,.92),('zeytin',104.,40.,1.05),('zeytin',110.,40.6,.95),('zeytin',14.4,58.,1.),('zeytin',46.,58.,1.1),('zeytin',93.,57.,1.)):ag(k,x,y,sc)
    for i,x,y,sc in((0,66.,40.8,.92),(2,74.2,40.9,1.),(1,81.6,40.6,.9),(3,115.,40.8,.92),(3,118.4,41.2,.86),(0,63.6,55.6,.9),(2,120.-1.4,56.,.95),(4,69.4,42.2,.9)):s2(i,x,y,sc)
    for i in range(24):ag('zeytin',94.+(i%6)*4.4+R.uniform(-.4,.4),98.+(i//6)*5.,.9) # zeytinlik
    # park yanındaki ağaçlar: kamera görmez, gölgeleri yola düşer; aralıklı, güneş bir açılıp bir kapanır
    if s.DAY or NIGHT is False:
        for i,x,y,sc in((0,8.,-6.4,.92),(2,15.5,-7.2,1.),(4,22.,-5.6,1.5),(2,50.,-6.6,1.),(0,57.,-7.2,.95),(4,63.5,-5.7,1.45),(2,91.,-6.4,1.02),(1,97.,-6.8,.85),(4,103.,-5.6,1.5)):s2(i,x,y,sc)
        for o in bpy.data.objects: # yalnız gölgeleri: dallar kameranın önünden geçip ekranı kapatıyordu
            if o.name.startswith('agac') and o.location.y<0:o.visible_camera=False
