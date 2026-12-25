# MakeHuman verisinden koşucu: gövde (hedefler), 22 kemiklik sade iskelet, ayakkabı, saç, tişört, şort. Birim metre; x ileri, y yukarı, z sağ (yakın taraf).
import numpy as np, json, os, re
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\','/')+'/mhdata/'
B=np.load(D+'3dobjs/base.npz',allow_pickle=False);T=np.load(D+'targets.npz',allow_pickle=False) if os.path.exists(D+'targets.npz') else {} # beden kurarken gerekir, çizerken gerekmez
def groups(z):
    s=z['fgstr'].tobytes().decode();g=list(z['fgidx']);return [s[a:b] for a,b in zip(g,g[1:]+[len(s)])]
GN=groups(B)
def target(c,name,k=1.):
    c=c.copy();c[T['targets/%s.index'%name]]+=T['targets/%s.vector'%name]*(k*1e-3);return c
def shape(mus=.5,wt=.35,cins='male',ek=(),cocuk=0.):
    """kas 0..1 (ort→çok), kilo 0..1 (ince→ort)"""
    c=B['coord'].astype(float);c=target(c,'macrodetails/caucasian-%s-young'%cins,1-cocuk);c=target(c,'macrodetails/caucasian-%s-child'%cins,cocuk)
    for w,ww in(('minweight',1-wt),('averageweight',wt)):c=target(c,'macrodetails/universal-%s-child-averagemuscle-%s'%(cins,w),cocuk*ww) # yaş: 25'ten biraz aşağı
    for m,wm in(('averagemuscle',1-mus),('maxmuscle',mus)):
        for w,ww in(('minweight',1-wt),('averageweight',wt)):
            c=target(c,'macrodetails/universal-%s-young-%s-%s'%(cins,m,w),wm*ww*(1-cocuk))
            c=target(c,'macrodetails/height/%s-young-%s-%s-maxheight'%(cins,m,w),wm*ww*.18)
            c=target(c,'macrodetails/proportions/%s-young-%s-%s-idealproportions'%(cins,m,w),wm*ww*.7) if 'targets/macrodetails/proportions/%s-young-%s-%s-idealproportions.index'%(cins,m,w) in T.files else c
    for n,k in ek:c=target(c,n,k)
    return c
SK=json.load(open(D+'rigs/default.mhskel'));WT=json.load(open(D+'rigs/default_weights.mhw'))['weights']
def J(c,n):return c[np.array(SK['joints'][n])].mean(0)
def bh(c,b):return J(c,SK['bones'][b]['head'])
def bt(c,b):return J(c,SK['bones'][b]['tail'])
# sade iskelet: ad → (ebeveyn, kapsadığı MakeHuman kemikleri öneki)
BONES=['pelvis','bel','gogus','boyun','bas']+[b+s for s in('.R','.L') for b in('omuz','ukol','okol','el','but','baldir','ayak','parmak')]
def mapb(b):
    s=b[-2:] if b[-2:] in('.L','.R') else '';n=b[:-2] if s else b
    if n in('root','pelvis','spine05'):return 'pelvis'
    if n in('spine04','spine03'):return 'bel'
    if n in('spine02','spine01','breast'):return 'gogus'
    if n.startswith('neck'):return 'boyun'
    if n in('clavicle','shoulder01'):return 'omuz'+s
    if n.startswith('upperarm'):return 'ukol'+s
    if n.startswith('lowerarm'):return 'okol'+s
    if n=='wrist' or n.startswith('finger') or n.startswith('metacarpal'):return 'el'+s
    if n.startswith('upperleg'):return 'but'+s
    if n.startswith('lowerleg'):return 'baldir'+s
    if n=='foot':return 'ayak'+s
    if n.startswith('toe'):return 'parmak'+s
    return 'bas'
def weights():
    W=np.zeros((len(B['coord']),len(BONES)))
    for b,l in WT.items():
        k=BONES.index(mapb(b))
        for i,w in l:W[int(i),k]+=w
    s=W.sum(1,keepdims=True);W=np.where(s>0,W/np.maximum(s,1e-9),0);W[s[:,0]==0,0]=1;return W
def rot(a,t):
    a=np.asarray(a,float);a=a/np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def curl(c,am=1.):
    """parmakları gevşek yumruk yap (tam iskeletle, dinlenme pozunda)"""
    out=c.copy()
    kids={};[kids.setdefault(v['parent'],[]).append(b) for b,v in SK['bones'].items()]
    for s,sg in(('.L',1),('.R',-1)):
        # avuç düzlemi: bilek→orta parmak kökü, işaret→serçe kökü
        w=bh(c,'wrist'+s);mid=bh(c,'finger3-1'+s);ix=bh(c,'finger2-1'+s);li=bh(c,'finger5-1'+s);across=ix-li;across/=np.linalg.norm(across)
        M={};ams=am if np.isscalar(am) else am[s[-1]]
        def walk(b,P):
            h=bh(c,b);n=b[:-2];R=np.eye(3)
            m=re.match(r'finger(\d)-(\d)',n)
            if m:
                f,k=int(m[1]),int(m[2])
                if f==1:ax=across*.35+(mid-w)/np.linalg.norm(mid-w)*(.9);an=[.25,.35,.55][k-1]*ams*sg
                else:ax=across;an=-[.75,1.05,.7][k-1]*ams*(1+.08*(f-3))*sg
                R=rot(ax,an)
            A=np.eye(4);A[:3,:3]=R;A[:3,3]=h-R@h;M[b]=P@A
            for k_ in kids.get(b,[]):walk(k_,M[b])
        walk('wrist'+s,np.eye(4));acc=np.zeros((len(c),3));ws=np.zeros(len(c))
        for b,Mx in M.items():
            l=WT.get(b,[]);i=np.array([int(q[0]) for q in l],int);v=np.array([q[1] for q in l])
            if len(i)==0:continue
            acc[i]+=v[:,None]*(c[i]@Mx[:3,:3].T+Mx[:3,3]);ws[i]+=v
        k=ws>1e-6;out[k]=c[k]*(1-ws[k,None])+acc[k]
    return out
def quads(z,names,gn=None):
    gn=gn or groups(z);ix=[i for i,n in enumerate(gn) if n in names];return np.isin(z['group'],ix)
def cloth(path,c):
    """mhclo: üç köşe + ağırlık + kayma"""
    t=open(D+path+'.mhclo').read().split('\n');sc=[1,1,1];rows=[];on=False
    for l in t:
        p=l.split()
        if not p or l[0]=='#':continue
        if p[0] in('x_scale','y_scale','z_scale'):k='xyz'.index(p[0][0]);sc[k]=abs(c[int(p[1]),k]-c[int(p[2]),k])/float(p[3])
        elif p[0]=='verts':on=True
        elif p[0] in('weights','delete_verts'):on=False
        elif on and p[0][0].isdigit():rows.append([float(q) for q in p])
    z=np.load(D+path+'.npz',allow_pickle=False);n=len(z['coord']);out=np.zeros((n,3));W0=weights();W=np.zeros((n,len(BONES)))
    for i,r in enumerate(rows):
        if len(r)==1:out[i]=c[int(r[0])];W[i]=W0[int(r[0])];continue
        a,b,d=int(r[0]),int(r[1]),int(r[2]);w=r[3:6];out[i]=w[0]*c[a]+w[1]*c[b]+w[2]*c[d]+np.array(r[6:9])*sc
        q=np.clip(w,0,None);q=q/sum(q);W[i]=q[0]*W0[a]+q[1]*W0[b]+q[2]*W0[d]
    return dict(co=out,f=z['fvert'],uv=z['texco'],fu=z['fuvs'],W=W,n=n)
def deleted(path):
    t=open(D+path+'.mhclo').read();m=re.search(r'delete_verts([\s\S]*)',t);o=set()
    if not m:return o
    q=m[1].split();i=0
    while i<len(q):
        if i+2<len(q) and q[i+1]=='-':o|=set(range(int(q[i]),int(q[i+2])+1));i+=3
        else:
            if q[i].isdigit():o.add(int(q[i]))
            i+=1
    return o
