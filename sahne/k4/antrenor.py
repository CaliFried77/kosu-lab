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
def poz(R,t,T=16.):
    """t saniyedeki duruş. +y antrenörün solu, x baktığı yön"""
    w=2*np.pi/T;e=lambda *kv:egri(*zip(*kv),t);nef=np.sin(2*np.pi*t/4.);G=lambda a,s:np.exp(-((t-a)/s)**2) # nefes: 4 sn
    # 0–3 klasöre bakar · 3–6,9 gelenleri izler, kronometreyi kaldırır, geçerken basar · 7,2–8 süreye bakar · 8–9,6 arkalarından yumruğunu sallar · 10–11,4 klasör · 11,8–13,8 sana bakıp başını sallar
    ag=e((0,1),(2.6,1),(3.8,-.9),(7.3,-.9),(8.5,.9),(9.8,.9),(11.4,.1),(12.3,-.8),(14.0,-.8),(15.3,1)) # ağırlık: +1 sol bacak
    hy=e((0,-4),(1.4,3),(2.4,-2),(3.5,-46),(5.0,-50),(6.2,-42),(6.9,-6),(7.35,2),(7.9,4),(8.35,46),(9.5,50),(10.1,-2),(11.3,-5),(11.9,34),(13.6,31),(14.5,5),(15.4,-3));hp=e((0,30),(1.4,33),(2.4,29),(3.5,3),(6.2,3),(6.9,8),(7.35,27),(7.9,26),(8.35,0),(9.5,0),(10.1,28),(11.3,29),(11.9,2),(12.4,9),(12.8,0),(13.2,6),(13.6,2),(14.5,24),(15.4,30))
    kr=e((0,0),(3.0,0),(4.1,1),(7.8,1),(8.25,0),(9.6,0),(10.3,.6),(11.2,.55),(12.1,0),(15.9,0));ky=e((0,0),(7.8,0),(8.3,1),(9.5,1),(10.3,0),(15.9,0));tik=G(6.9,.10);vur=G(8.72,.13)+G(9.18,.13);iz=e((0,0),(3.0,0),(3.9,1),(6.0,1),(7.1,0),(15.9,0)) # iz: gelenlere doğru hafif eğilme
    p=dict(pel=np.array([.004*np.sin(w*2*t)+.012*iz,.040*ag,-.002+.003*nef-.012*vur-.004*abs(ag)]),pyaw=3*ag-6*iz+7*ky,proll=-3.4*ag,ppit=1.+2*iz,byaw=hy*.28,bpit=hp*.10+1.0*nef-1.5+5*iz+4*vur-3*ky,brol=2.4*ag+2.*iz,hyaw=hy,hpit=hp,hrol=-1.5*ag+e((0,2),(3.4,-2),(9.,3),(12.4,-4),(15,2)),omz=.10+.10*ky)
    p['ayak']=dict(R=(-.02,-.125,-14,13*max(0,ag)),L=(.05,.115,12,13*max(0,-ag)));c=np.array([0,0,.006*nef])
    L=np.array([.245,.150,1.085])+c+[0,0,.012*np.sin(w*t)]+ky*np.array([-.03,.03,-.03]);p['kl']=L # sol el klasörü alttan kavrar
    lo=np.array([.035,-.285,.965])+[.014*np.sin(w*3*t),0,0];hi=np.array([.275,-.135,1.215])+c+[0,0,-.012*tik]+(.02*G(7.6,.4))*np.array([-1,1,1]);up=np.array([.315,-.345,1.44])+vur*np.array([.05,.03,-.17]);kl=1-kr-ky;q=lo*kl+hi*kr+up*ky+np.array([.06,-.02,0])*np.sin(np.pi*np.clip(kr+ky,0,1))
    dn=lambda a,b,u:N(np.asarray(a,float)*kl+np.asarray(b,float)*kr+np.asarray(u,float)*ky)
    p['el']=dict(L=(L,(.80,-.58,.16),(.10,.25,1.),(-.35,.55,-.85)),R=(q,dn((.16,.02,-1),(.62,.62,.46),(.42,.10,.90)),dn((.05,1,0),(-.42,.62,-.55),(-.30,.95,.05)),(-.55,-.45,-.7)))
    return p
def kirp(t):return max(np.exp(-((t-a)/.075)**2) for a in(1.1,3.2,5.6,8.15,10.0,11.7,13.4,15.1))
if __name__=='__main__':
    R,P=build();del R.g;pickle.dump((R,P),open(K+'/an.pkl','wb'));import collections
    for t in np.arange(0,16,.5):
        M=dur(R,poz(R,t));h={q:M['el.'+q][:3]@np.r_[R.J['wri'+q],1] for q in 'RL'};pz=poz(R,t);assert np.linalg.norm(h['L']-pz['el']['L'][0])<.01 and np.linalg.norm(h['R']-pz['el']['R'][0])<.02,(t,h)
        for b in M:assert abs(np.linalg.det(M[b][:3,:3])-1)<1e-6,b
    print('tamam',{k:(v[0].shape if isinstance(v,tuple) else v.shape) for k,v in P.items()})
