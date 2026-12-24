# mocap.py klasör cikti.json : CMU asf/amc koşularından adım döngüleri. Çıktı eksenleri: x ileri, y sol, z yukarı, metre.
import sys,os,re,glob,json,numpy as np
A2=np.array([[0,0,1.],[1,0,0],[0,1,0]])  # asf (x sol, y yukarı, z ileri) → bizim eksenler
def R3(a):
    x,y,z=np.radians(a);cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
def asf(p):
    s=open(p).read();B={'root':dict(d=np.zeros(3),l=0.,C=np.eye(3),dof=['rx','ry','rz'])};par={}
    for b in re.findall(r'begin\s(.*?)\send',s.split(':bonedata')[1].split(':hierarchy')[0],re.S):
        g=lambda k:re.search(r'^\s*%s\s+(.*)$'%k,b,re.M);d=g('dof')
        B[g('name').group(1).strip()]=dict(d=np.array(g('direction').group(1).split(),float),l=float(g('length').group(1)),C=R3([float(x) for x in g('axis').group(1).split()[:3]]),dof=d.group(1).split() if d else [])
    for ln in s.split(':hierarchy')[1].splitlines():
        t=ln.split()
        if len(t)>1:
            for c in t[1:]:par[c]=t[0]
    k=re.search(r'length\s+([\d.]+)',s);return B,par,0.0254/float(k.group(1))
def amc(p):
    F=[];c=None
    for ln in open(p):
        t=ln.split()
        if not t or t[0][0] in '#:':continue
        if len(t)==1 and t[0].isdigit():c={};F.append(c)
        else:c[t[0]]=[float(x) for x in t[1:]]
    return F
def fk(S,f):
    B,par,k=S;G={'root':R3(f['root'][3:])};P={'root':np.array(f['root'][:3])*k}
    def go(b):
        if b in G:return
        q=par[b];go(q);a=[0.,0,0]
        for d,v in zip(B[b]['dof'],f.get(b,[])):a['xyz'.index(d[1])]=v
        G[b]=G[q]@B[b]['C']@R3(a)@B[b]['C'].T;P[b]=P[q]+G[b]@B[b]['d']*B[b]['l']*k
    for b in B:go(b)
    return G,P
KEEP='root lowerback upperback thorax lowerneck upperneck head rclavicle rhumerus rradius rwrist rhand lclavicle lhumerus lradius lwrist lhand rhipjoint rfemur rtibia rfoot rtoes lhipjoint lfemur ltibia lfoot ltoes'.split()
def dongu(S,p,fps=120):
    F=[fk(S,f) for f in amc(p)];P=np.array([[f[1][b] for b in KEEP] for f in F]);G=np.array([[f[0][b] for b in KEEP] for f in F]);i=KEEP.index;out=[]
    if len(P)<60:return out
    v=P[-1,0]-P[0,0];v[1]=0;h=v/np.linalg.norm(v) # genel yön
    x=(P[:,i('ltibia')]-P[:,0])@h;ev=[n for n in range(3,len(x)-3) if x[n]==x[n-3:n+4].max() and x[n]>.5*x.max()];ev=[n for j,n in enumerate(ev) if j==0 or n-ev[j-1]>25]
    for a,b in zip(ev,ev[1:]):
        T=(b-a)/fps
        if not .5<T<1.:continue
        d=P[b,0]-P[a,0];d[1]=0;hz=float(np.linalg.norm(d)/T);h=d/np.linalg.norm(d);yaw=np.arctan2(h[0],h[2]);c,s=np.cos(-yaw),np.sin(-yaw);H=np.array([[c,0,s],[0,1,0],[-s,0,c]])
        t=np.linspace(a,b,41);n0=np.clip(t.astype(int),0,len(P)-2);w=(t-n0)
        p=np.einsum('ij,nkj->nki',A2@H,P[n0]*(1-w[:,None,None])+P[n0+1]*w[:,None,None]);g=np.einsum('ij,nkjl,lm->nkim',A2@H,G[n0]*(1-w[:,None,None,None])+G[n0+1]*w[:,None,None,None],A2.T)
        z0=p[:,[i('lfoot'),i('rfoot'),i('ltoes'),i('rtoes')],2].min();p[:,:,2]-=z0;p[:,:,0]-=p[0,0,0]+hz*T*np.linspace(0,1,41)[:,None];p[:,:,1]-=p[:,0,1].mean()
        hata=float(np.abs(p[-1]-p[0]).max());e=np.linspace(0,1,41)-.5;p=p-(p[-1]-p[0])*e[:,None,None];g=g-(g[-1]-g[0])*e[:,None,None,None] # uçlar birleşsin
        U,_,Vt=np.linalg.svd(g[:-1]);out.append(dict(dosya=os.path.basename(p_),bas=a,son=b,hiz=round(hz,3),kadans=round(120/T,1),adim=round(hz*T,3),uc_hata=round(hata,3),boy=round(float(p[:,i('head'),2].max()),3),P=np.round(p[:-1],4).tolist(),G=np.round(U@Vt,4).tolist()))
    return out
if __name__=='__main__':
    O=[]
    for p_ in sorted(glob.glob(sys.argv[1]+'/*.amc')):
        S=asf(os.path.join(sys.argv[1],os.path.basename(p_).split('_')[0]+'.asf'))
        try:r=dongu(S,p_)
        except Exception as e:print('HATA',p_,repr(e));continue
        O+=r
        for q in r:print({k:v for k,v in q.items() if k not in 'PG'})
    json.dump(dict(eklem=KEEP,dongu=O),open(sys.argv[2],'w'))
