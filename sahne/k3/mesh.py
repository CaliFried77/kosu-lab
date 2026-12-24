# koşucunun dinlenme pozundaki parçaları + ağırlıkları; npz önbelleği
import mh,rig,numpy as np,pickle
def compact(v,f,W):
    u,i=np.unique(f,return_inverse=True);return v[u],i.reshape(f.shape),W[u],u
def build(mus=.55,wt=.35):
    c0=mh.shape(mus,wt);sh=mh.cloth('clothes/shoes05/shoes05',c0);R=rig.Rest(c0,sh['co'][:,1].min())
    c=mh.curl(c0,1.);W=mh.weights();P={}
    B=mh.B;f=B['fvert'];body=mh.quads(B,['body'])
    P['ten']=(R.g(c),f[body],W)
    P['tayt']=(R.g(c),f[mh.quads(B,['helper-tights'])],W)
    P['goz']=(R.g(c),f[mh.quads(B,['helper-l-eye','helper-r-eye'])],W)
    for n,p in(('ayakkabi','clothes/shoes05/shoes05'),('sac','hair/short02/short02'),('sac4','hair/short04/short04'),('tisort','clothes/male_casualsuit04/male_casualsuit04'),('kas','eyebrows/eyebrow001/eyebrow001')):
        q=mh.cloth(p,c0);P[n]=(R.g(q['co']),q['f'],q['W'],q['uv'],q['fu'])
    g,s=garments(R,*P['tisort'][:3]);P['gomlek'],P['sort']=g,s
    return R,P
def comp(v,f):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);return cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(v),)*2))
def garments(R,v,f,W):
    n,l=comp(v,f);top=int(np.argmax([v[l==i,2].max() for i in range(n)]));F=f[(l==top)[f[:,0]]];gv,gf,gW,_=compact(v,F,W)
    # şort: pantolonun uyluk ortasına kadarı, paçaya doğru genişler
    low=np.argmax([v[l==i,2].min()*-1 + (l==i).sum()*1e-3 if i!=top else -9 for i in range(n)]);F=f[(l==low)[f[:,0]]];J=R.J;cut=J['hipR'][2]-.23
    v=v.copy()
    for q,sg in(('R',-1),('L',1)):
        h,k=J['hip'+q],J['knee'+q];s_=sg*v[:,1]>=0;t=np.clip((h[2]-v[:,2])/(h[2]-k[2]),0,1);ax=h+(k-h)*t[:,None];d=v-ax;d[:,2]=0;g=1+.42*np.clip((t-.0)/.5,0,1)**1.0
        nv=ax+d*g[:,None];nv[:,2]=v[:,2];nv[:,1]=np.where(sg*nv[:,1]<.004,sg*.004,nv[:,1]) if False else nv[:,1];v[s_]=nv[s_]
    F=F[(v[F][:,:,2].min(1)>cut-.03)];sv,sf,sW,_=compact(v,F,W);sv[:,2]=np.maximum(sv[:,2],cut)
    return (gv,gf,gW),(sv,sf,sW)
if __name__=='__main__':
    R,P=build();del R.g;pickle.dump((R,P),open('mesh.pkl','wb'));print({k:(v[0].shape,v[1].shape) for k,v in P.items()})
