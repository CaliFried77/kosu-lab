# Gerçek koşu kaydı (CMU, mocap.cs.cmu.edu; DeepMind'in uydurduğu eklemler) → 21 kemik matrisi, 40 evrelik döngü.
# Ayak: basarken yere kilitli (topuktan parmağa yuvarlanır), uçuşta kayıttan. Kol: gövdeye değmeyecek kadar açılır.
import json,os,numpy as np,rig
from rig import N,fr,rz,ry,rx
K=os.path.dirname(os.path.abspath(__file__));V=2.77;T=120/178;NP=40
yum=lambda t:t*t*(3-2*t)
def don(a,s):
    """dönemsel yumuşatma (s: evre)"""
    n=len(a);k=np.exp(-.5*(np.minimum(np.arange(n),n-np.arange(n))/s)**2);k/=k.sum();return np.real(np.fft.ifft(np.fft.fft(a,axis=0)*np.fft.fft(k).reshape((-1,)+(1,)*(a.ndim-1)),axis=0))
def yuk(ad,asi=.07):
    """kayıtların ağırlıklı ortalaması, sonra sağ–sol eşitlenir: kaydın iskelete uydurulmasından gelen kol yamukluğu (sağ kol hep 20° fazla açık) gider; asi kadarı kalır ki makine gibi durmasın"""
    d=json.load(open(K+'/kosu_kaydi.json'));e=d['eklem'];ad={ad:1.} if isinstance(ad,str) else ad;p=0
    for k,w in ad.items():q=np.array(d[k],float);bo=np.linalg.norm(q[:,e.index('ltibia')]-q[:,e.index('lfemur')],axis=1).mean();p=p+q*(.42/bo)*w/sum(ad.values())
    es=lambda n:('r' if n[0]=='l' else 'l')+n[1:];S_=[e.index(es(n)) if n[0] in'lr' and es(n) in e else i for i,n in enumerate(e)];m=np.roll(p,NP//2,0)[:,S_]*[1,-1,1];p=p*(.5+asi/2)+m*(.5-asi/2)
    return {n:don(p[:,i],.8) for i,n in enumerate(e)}
def coz(R,ad,enb=13):
    J=R.J;P=yuk(ad);hv=lambda a:a-a.mean(0)
    # çerçeveler: kalça ve göğüs, eklem çizgilerinden
    def cer(sol,sag,alt,ust):
        l=sol-sag;u=ust-alt;return np.stack([fr(b,np.cross(a,b)) for a,b in zip(l,u)])
    Pel=cer(P['lfemur'],P['rfemur'],P['root'],P['upperback']);Gog=cer(P['lhumerus'],P['rhumerus'],P['upperback'],P['lowerneck'])
    leg=lambda s:np.linalg.norm(P[s+'tibia']-P[s+'femur'],axis=1).mean()+np.linalg.norm(P[s+'foot']-P[s+'tibia'],axis=1).mean()
    l1={q:np.linalg.norm(J['knee'+q]-J['hip'+q]) for q in 'RL'};l2={q:np.linalg.norm(J['ank'+q]-J['knee'+q]) for q in 'RL'};s=(l1['R']+l2['R'])/leg('r')
    out=dict(Pel=Pel,Gog=Gog,s=s,ayak={})
    root=P['root']-[0,0,0];t=np.arange(NP)/NP*T
    # ayak: eğim (parmak aşağı +), basış aralığı
    for q,c in(('R','r'),('L','l')):
        d=P[c+'toes']-P[c+'foot'];eg=-np.arctan2(d[:,2],np.hypot(d[:,0],d[:,1]));yan=np.arctan2(d[:,1],d[:,0]);bz=P[c+'toes'][:,2];bx=P[c+'toes'][:,0]-P['root'][:,0];vx=(np.roll(bx,-1)-np.roll(bx,1))/2;lo=(bz<bz.min()+.030)&(vx<.55*np.percentile(vx,8));n0=int(np.argmin(np.where(lo,bz,9)))
        a=b=n0
        while lo[(a-1)%NP] and n0-a<20:a-=1
        while lo[(b+1)%NP] and b-n0<20:b+=1
        
        while b-a+1>enb:a,b=(a,b-1) if (b-a)%3 else (a+1,b) # yere uzun basan ayak bacağı uzatıyordu
        st=np.arange(a,b+1);duz=np.median(eg[st[len(st)//4:len(st)//2+1]%NP]);out['ayak'][q]=dict(eg=eg-duz,yan=yan,st=st)
    out['P']=P;out['t']=t;return out
def pozlar(R,ad,yanay=.055,vur=.9,acik=None,bas=.12,dik=0.,dz=None,alc=0.,om=.17,gyaw=13.,proll=1.6,yalpa=1.5,kac=14.,dir_=8.,V=V,enb=13):
    """→ 40 kemik sözlüğü"""
    J=R.J;F=R.F;C=coz(R,ad,enb);P=C['P'];s=C['s'];AN={}
    fl=min(P['lfoot'][C['ayak']['L']['st'][len(C['ayak']['L']['st'])//3]%NP,2],P['rfoot'][C['ayak']['R']['st'][len(C['ayak']['R']['st'])//3]%NP,2]) # basan bileğin kayıttaki yüksekliği
    pz=(P['root'][:,2]-fl)*s;az=J['ankR'][2];pel=np.stack([(P['root'][:,0]-P['root'][:,0].mean())*s,(P['root'][:,1]-P['root'][:,1].mean())*s,pz],1)
    hipo=(P['lfemur']+P['rfemur'])[:,2].mean()/2-P['root'][:,2].mean();pel[:,2]+=az+hipo*s-alc;pel[:,1]*=yalpa
    gy=np.unwrap(np.arctan2(C['Gog'][:,1,1],C['Gog'][:,0,1]));gy-=gy.mean();gk=np.radians(gyaw)*2/np.ptp(gy) # göğüs dönüşünün genliği
    zs=pel[:,2]-pel[:,2].mean();zs/=np.ptp(zs)/2;ys=pel[:,1]-pel[:,1].mean();ys/=np.ptp(ys)/2;lg=lambda a,k:np.roll(a,k) # baş: gövdeyi birkaç evre geriden izler
    KOL={}
    for q,c,sg in(('R','r',-1),('L','l',1)):
        G_=C['Gog'];F_=F['gogus'];u=np.stack([N(P[c+'radius'][i]-P[c+'humerus'][i]) for i in range(NP)]);w=np.stack([N(P[c+'wrist'][i]-P[c+'radius'][i]) for i in range(NP)]);B=np.array([G_[i]@F_.T for i in range(NP)]);u=np.einsum('nji,nj->ni',B,u);w=np.einsum('nji,nj->ni',B,w) # göğüs ekseninde
        ab=np.arctan2(sg*u[:,1],np.hypot(u[:,0],u[:,2]));da=np.radians(kac)+.6*(ab-ab.mean())-ab;ks=np.arctan2(u[:,0],-u[:,2]);dk=np.radians(dir_)
        for i in range(NP):
            Q=rx(sg*da[i]);u[i]=Q@u[i];w[i]=Q@w[i];ek=N(np.cross(u[i],w[i]));w[i]=rig.axis(ek,-dk*(1+.6*np.sin(ks[i]-ks.mean()))/1.)@w[i]
        bl=np.arctan2(w[:,0],-w[:,2]);bh=np.roll(bl,-1)-np.roll(bl,1);KOL[q]=(u,w,ks-ks.mean(),don(np.roll(bh,2),1.5)/max(np.abs(bh).max(),1e-6))
    for q,c,sg in(('R','r',-1),('L','l',1)):
        A=C['ayak'][q];h=J['ank'+q];top=J['ball'+q];Hl=np.array([h[0]-.055,h[1],0.]);Bl=np.array([top[0],top[1],0.]);Uc=Bl+[.085,0,.004];st=A['st'];eg=don(A['eg'],.6);raw=(P[c+'foot']-P['root'])*s+pel;raw=raw-[0,0,hipo*s]
        x=raw[:,0];sl=np.polyfit(st[1:-1],x[st[1:-1]%NP],1)[0]/(T/NP);kx=np.clip(V/-sl,.7,1.35);raw=raw.copy();raw[:,0]=x.mean()+(x-x.mean())*kx
        raw[:,2]=az+(raw[:,2]-az)*np.where(raw[:,2]>az,vur,1);raw[:,1]=sg*yanay+(raw[:,1]-raw[:,1].mean())*.6
        sm=np.zeros(NP);sm[st%NP]=1;sm=don(sm,1.6);bk=np.clip(eg,0,.62)*np.clip(sm*1.6,0,1);ta=eg-bk # parmak: basarken yerde düz kalır, kalkınca ayağa döner
        def ank(th,bx,by,tt=None):
            """tabanı yerde yuvarlanan ayağın bileği; bx: düz duran ayağın bileğinin x'i"""
            pv=Hl if th<0 else top;r=ry(th)@(h-pv);a_=np.array([bx+pv[0]-h[0],by,pv[2]])+[r[0],0,r[2]];return a_-[0,0,min(0,alt(th,th if tt is None else tt,a_))]
        def alt(th,tt,a_):e=a_+ry(th)@(top-h);return min((a_+ry(th)@(Hl-h))[2],(e+ry(tt)@(Bl-top))[2],(e+ry(tt)@(Uc-top))[2])
        mid=st[len(st)//2];tb=(st-mid)*T/NP;L=np.array([ank(eg[i%NP],0,0,ta[i%NP]) for i in st]);bx=np.median(raw[st%NP,0]-L[:,0]+V*tb);lock=np.array([ank(eg[i%NP],bx-V*tt,raw[st%NP,1].mean(),ta[i%NP]) for i,tt in zip(st,tb)])
        an=raw.copy();d0,d1=lock[0]-raw[st[0]%NP],lock[-1]-raw[st[-1]%NP];an[st%NP]=lock;m=NP-len(st);h1=(lock[-1]-lock[-2])-(raw[(st[-1]+1)%NP]-raw[(st[-1]-1)%NP])/2;h0=(lock[1]-lock[0])-(raw[(st[0]+1)%NP]-raw[(st[0]-1)%NP])/2;kk=9;bp=lambda j:j*max(0,1-j/kk)**2 # hız da sürekli kalsın
        for j in range(1,m+1):
            i=(st[-1]+j)%NP;u=yum(j/(m+1));an[i]=raw[i]+d1*(1-u)+d0*u+h1*bp(j)-h0*bp(m+1-j)
            # salınan ayak yere girmesin
            an[i][2]+=max(0,.010*min(1,min(j,m+1-j)/3)-alt(eg[i],ta[i],an[i]))
        if dz is not None:an[:,2]+=dz[q]
        AN[q]=(an,eg,ta,A)
    MS=[]
    for i in range(NP):
        M={}
        def put(b,head,Fp,h0):A=np.eye(4);A[:3,:3]=Fp@F[b].T;A[:3,3]=head-A[:3,:3]@h0;M[b]=A
        f=lambda b,q:(M[b]@np.r_[q,1])[:3]
        Rp=C['Pel'][i]@C['Pel'].mean(0).T;Rp=np.linalg.svd(Rp);Rp=Rp[0]@Rp[2];r_=np.arctan2(Rp[2,1],Rp[2,2]);Rp=Rp@rx(r_*(proll-1))@ry(.13);G=C['Gog'][i]
        g_=G@F['gogus'].T;g_=rz(gy[i]*(gk-1))@g_@ry(dik)@rx(-.6*r_);put('pelvis',pel[i],Rp@F['pelvis'],J['pel']);H=Rp+g_;U,_,Vt=np.linalg.svd(H);Rb=U@Vt
        put('bel',f('pelvis',J['bel']),Rb@F['bel'],J['bel']);put('gogus',f('bel',J['gog']),g_@F['gogus'],J['gog'])
        yaw=np.arctan2(g_[1,0],g_[0,0]);put('boyun',f('gogus',J['boy']),rz(yaw*bas)@rx(-.020*lg(ys,2)[i])@ry(.12+.018*lg(zs,3)[i])@F['boyun'],J['boy']);put('bas',f('boyun',J['bas']),rz(yaw*bas*.5)@rx(-.034*lg(ys,3)[i])@ry(.03+.036*lg(zs,5)[i])@F['bas'],J['bas'])
        for q,c,sg in(('R','r',-1),('L','l',1)):
            S='.'+q;an,eg,ta,A=AN[q];hip=f('pelvis',J['hip'+q]);a=an[i];l1=np.linalg.norm(J['knee'+q]-J['hip'+q]);l2=np.linalg.norm(J['ank'+q]-J['knee'+q]);d=a-hip;D=np.linalg.norm(d)
            LL=l1+l2;k_=.955 # yumuşak sınır: diz hiçbir zaman kilitlenmez, uzanırken titremez
            if D>k_*LL:D2=k_*LL+(.99-k_)*LL*(1-np.exp(-(D-k_*LL)/((.99-k_)*LL)));M.setdefault('uz',[]).append((q,i,round(100*(D-D2),1)));a=hip+d/D*D2;d=a-hip;D=D2
            u=d/D;kd=N(P[c+'tibia'][i]-P[c+'femur'][i]);kd=kd*[1,.55,1]+[.15,sg*.02,0];side=N(kd-u*(kd@u));m=(l1*l1+D*D-l2*l2)/(2*D);h=np.sqrt(max(0,l1*l1-m*m));kn=hip+u*m+side*h
            put('but'+S,hip,fr(kn-hip,side),J['hip'+q]);put('baldir'+S,kn,fr(a-kn,side),J['knee'+q])
            yn=sg*.07;put('ayak'+S,a,rz(yn)@ry(eg[i])@F['ayak'+S],J['ank'+q]);put('parmak'+S,f('ayak'+S,J['ball'+q]),rz(yn)@ry(ta[i])@F['ayak'+S],J['ball'+q])
            ku,kw,ks_,kb=KOL[q];put('omuz'+S,f('gogus',J['cla'+q]),g_@rz(-sg*-.22*ks_[i])@rx(sg*(-om+.05*abs(ks_[i])))@F['omuz'+S],J['cla'+q]);sh=f('omuz'+S,J['sho'+q])
            lu=np.linalg.norm(J['elb'+q]-J['sho'+q]);lf=np.linalg.norm(J['wri'+q]-J['elb'+q]);ud=g_@ku[i];fd=g_@kw[i]
            ac=0 if acik is None else acik[q][i];Q=g_@rx(sg*ac)@g_.T;ud=Q@ud;fd=N(Q@fd*(1-.5*min(ac,.6))+fd*.5*min(ac,.6)) # açılma: göğsün ileri ekseni çevresinde
            el=sh+ud*lu;wr=el+fd*lf;put('ukol'+S,sh,fr(ud,fd),J['sho'+q]);Fo=fr(fd,fd*(ud@fd)-ud);put('okol'+S,el,Fo,J['elb'+q]);ek=N(np.cross(ud,fd));put('el'+S,wr,rig.axis(ek,-.10+.20*kb[i])@Fo,J['wri'+q]) # bilek gevşek: önkolu geriden izler
        MS.append(M)
    return MS
def _n(v,f):return rig_n(v,f)
def aralik(R,G,MS):
    """her evrede, her kolun dirsek/ön kol/el noktalarının gövdeye (gömlek + ten) en kısa işaretli uzaklığı"""
    from scipy.spatial import cKDTree;import insan
    v,f,W=G['ten'];bi=lambda *b:W[:,[rig.BONES.index(x) for x in b]].sum(1);tor=bi('pelvis','bel','gogus')>.6;o={} # bol tişörte el değebilir; ölçü gövdenin kendisi
    kal=bi('but.R','but.L','pelvis')>.6
    for q in 'RL':
        a=np.unique(f[(bi('okol.'+q,'el.'+q)>.6)[f].all(1)]);o[q]=np.zeros(len(MS))
        for i,M in enumerate(MS):
            x=rig.dq(v[a],W[a],M);g=rig.dq(v,W,M);n=insan.nrm(g,f);k=np.where(tor)[0];dd,j=cKDTree(g[k]).query(x);j=k[j];s=((x-g[j])*n[j]).sum(1);d1=np.where((s<0)&(dd<.12),s,dd).min()
            b=np.where(kal)[0];g2=rig.dq(v,W,M);n2=insan.nrm(g2,f);dd,j=cKDTree(g2[b]).query(x);j=b[j];s=((x-g2[j])*n2[j]).sum(1);o[q][i]=min(d1,np.where((s<0)&(dd<.12),s,dd).min()-.012)
    return o
AY=dict(er=dict(ad=dict(k009=.5,k002=.3,k035=.2),yanay=.045,alc=-.004,gyaw=13.,kac=14.),ka=dict(V=2.77/.935,enb=11,ad=dict(k108=.35,k035=.65),yanay=.035,alc=.012,om=.09,gyaw=15.,kac=16.,proll=2.,yalpa=1.7))
def kemikler(kim,R=None,G=None,pay=.045,**kw):
    """hazır dosya varsa oku; yoksa çöz: kollar gövdeden pay kadar uzaklaşana dek açılır"""
    fn=K+'/%s_kemik.npz'%kim
    if G is None:z=np.load(fn);return [{b:z['M'][i,j] for j,b in enumerate(rig.BONES)} for i in range(NP)]
    o={**AY[kim],**kw};ac={q:np.zeros(NP) for q in 'RL'};dz={q:np.zeros(NP) for q in 'RL'};v,f,W=G['ayakkabi'][:3]
    for _ in range(4): # gerçek taban ağıyla son düzeltme: basan taban tam 0'da
        A=np.array([rig.dq(v,W,m) for m in pozlar(R,dz=dz,**o)]);C=coz(R,o['ad'],o.get('enb',13))
        for q,sg in(('R',-1),('L',1)):lo=A[:,(sg*v[:,1]>0)&(v[:,2]<.03),2].min(1);st=C['ayak'][q]['st'];b=np.isin(np.arange(NP),st%NP);x=dz[q]-np.where(b,lo,0);m=NP-len(st);j=(st[-1]+np.arange(1,m+1))%NP;x[j]=np.interp(np.arange(1,m+1)/(m+1),[0,1],[x[st[-1]%NP],x[st[0]%NP]]);dz[q]=x-np.where(b,0,np.minimum(lo,0)*(dz[q]!=0))
    o['dz']=dz
    for _ in range(9):
        MS=pozlar(R,acik=ac,**o);d=aralik(R,G,MS);print(kim,'kol-gövde en az cm',{q:round(100*d[q].min(),1) for q in d},flush=True)
        if min(d[q].min() for q in d)>=pay-.004:break
        for q in d:
            e=np.maximum(0,pay-d[q])/.30;e=np.max([np.roll(e,k) for k in range(-2,3)],0);ac[q]=don(ac[q]+e*1.15,2.)
    print('açılma°',{q:(np.degrees(ac[q]).min().round(),np.degrees(ac[q]).max().round()) for q in ac},'uzayan bacak',[m['uz'] for m in MS if 'uz' in m]);np.savez(fn,M=np.array([[m[b] for b in rig.BONES] for m in MS]));return MS
if __name__=='__main__':
    import sys,pickle
    for kim in sys.argv[1:] or('er','ka'):
        R,G=pickle.load(open(K+'/%s.pkl'%kim,'rb'));MS=kemikler(kim,R,G);v,f,W=G['ayakkabi'][:3]
        # denetim: basan taban yere girmez, yerde kaymaz
        A=np.array([rig.dq(v,W,m) for m in MS])
        for sg,q in((-1,'R'),(1,'L')):
            t=np.where((sg*v[:,1]>0)&(v[:,2]<.012))[0];z=A[:,t,2];lo=z.min(1);bas=lo<.004;kay=[]
            for i in range(NP):
                j=(i+1)%NP;k=t[(z[i]<.004)&(z[j]<.004)]
                if len(k):kay.append(np.abs(A[j,k,0]-A[i,k,0]+AY[kim].get('V',V)*T/NP).max())
            print(kim,q,'taban en alt cm',round(100*lo.min(),2),'basış oranı',bas.mean(),'kayma cm/kare',round(100*max(kay),2));T_=lo.min()>-.012 and max(kay)<.012;print('TAMAM' if T_ else 'BOZUK')
