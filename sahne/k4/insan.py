# Koşucular: er (tişört, dize kadar bol şort), ka (tişört, uzun tayt, at kuyruğu). Dinlenme pozundaki parçalar + ağırlıklar → <kim>.pkl
import sys,os;K=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K);import mh,rig,numpy as np,pickle;from scipy.spatial import cKDTree
E_='expression/units/caucasian/';IK=lambda n,k:[(n.replace('*',q),k) for q in(('left','right') if 'units' in n else ('l','r'))] # iki yan birden
# yüz ve beden: 20'li yaşların başı; gülümsemeye yakın, gevşek kaş
KIM=dict(er=dict(mus=.40,wt=.30,cins='male',cocuk=.10,ek=[('head/head-age-decr',.55),('head/head-oval',.35),('chin/chin-jaw-drop-decr',.25),('chin/chin-width-decr',.25),('nose/nose-scale-horiz-decr',.45),('nose/nose-hump-decr',.35),('nose/nose-volume-decr',.35),('nose/nose-scale-vert-decr',.25),('mouth/mouth-lowerlip-volume-incr',.35),('mouth/mouth-upperlip-volume-incr',.30),('forehead/forehead-nubian-decr',.2),(E_+'mouth-corner-puller',.42),('torso/torso-vshape-incr',.30),('torso/torso-scale-depth-decr',.20),('neck/neck-scale-horiz-decr',.25)]+IK('eyes/*-eye-scale-incr',.35)+IK('eyes/*-eye-bag-decr',.5)+IK(E_+'eyebrows-*-up',.30)+IK(E_+'eye-*-slit',.12)),
         ka=dict(mus=.42,wt=.28,cins='female',cocuk=.03,ek=[('breast/female-young-averagemuscle-minweight-mincup-maxfirmness',.6),('head/head-age-decr',.35),('head/head-fat-decr',.30),('head/head-oval',.45),('chin/chin-width-decr',.35),('chin/chin-height-decr',.20),('chin/chin-prominent-decr',.15),('forehead/forehead-scale-vert-decr',.45),('nose/nose-scale-horiz-decr',.40),('nose/nose-scale-vert-decr',.35),('nose/nose-point-up',.35),('nose/nose-volume-decr',.40),('nose/nose-hump-decr',.35),('mouth/mouth-lowerlip-volume-incr',.45),('mouth/mouth-upperlip-volume-incr',.45),(E_+'mouth-corner-puller',.50)]+IK('eyes/*-eye-scale-incr',.55)+IK('eyes/*-eye-bag-decr',.5)+IK('cheek/*-cheek-bones-incr',.35)+IK(E_+'eyebrows-*-inner-up',.45)+IK(E_+'eyebrows-*-up',.15)+IK(E_+'eye-*-slit',.10)))
KOL=dict(er=.80,ka=.74);EK=.016 # tişört kolu dirseğe doğru ne kadar iner; ayakkabı tabanına eklenen köpük (m)
def pabuc(R,v,f,W,uv,fu):
    """ayakkabı sert: tabanı ve sayası ayakla, burnu parmakla, çorabı bilekten yukarı baldırla döner (kıyafet aktarımı topuğu baldıra ve parmağa bağlıyordu)"""
    W=np.zeros_like(W);y3=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
    for q,k in(('R',v[:,1]<0),('L',v[:,1]>0)):
        a,b=R.J['ank'+q],R.J['ball'+q];p=y3((v[k,0]-b[0]+.035)/.07);l=y3((v[k,2]-a[2]-.01)/.07)
        for n,w in(('ayak',(1-l)*(1-p)),('parmak',(1-l)*p),('baldir',l)):W[k,rig.BONES.index(n+'.'+q)]=w
    assert np.allclose(W.sum(1),1);return v,f,W,uv,fu
def compact(v,f,W):u,i=np.unique(f,return_inverse=True);return v[u],i.reshape(f.shape),W[u],u
def comp(v,f):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);return cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(v),)*2))
def kes(v,f,t,cut):
    """t(köşe) <= cut olan yüzler kalır; sınırdaki köşeler kesim çizgisine çekilir. Dönen: yüzler, sınırdaki köşeler"""
    k=(t[f]<cut).any(1);return f[k],np.unique(f[k][t[f[k]]>cut])
def nrm(p,f):
    a,b,c,d=(p[f[:,j]] for j in range(4));fn=np.cross(c-a,d-b);vn=np.zeros_like(p)
    for j in range(4):np.add.at(vn,f[:,j],fn)
    return vn/np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9)
def disari(tv,bv,bf,d,tur=6):
    """kumaş köşesi tenin en az d dışında dursun"""
    n=nrm(bv,bf);u=np.unique(bf);T=cKDTree(bv[u]);tv=tv.copy()
    for _ in range(tur):
        dd,i=T.query(tv,k=4);i=u[i];s=((tv[:,None]-bv[i])*n[i]).sum(2);k=np.maximum(0,d-s.min(1))*(dd[:,0]<.06);tv+=n[i[:,0]]*k[:,None]*.8
    return tv
def yanas(tv,bv,bf,d):
    """vatkalı duran omuz gövdeye d kadar yaklaşsın"""
    b_=np.unique(bf);nn=nrm(bv,bf);j=b_[cKDTree(bv[b_]).query(tv)[1]];bos=((tv-bv[j])*nn[j]).sum(1);k=np.clip((tv[:,2]-1.36)/.06,0,1)*np.clip((np.abs(tv[:,1])-.07)/.05,0,1);return tv-nn[j]*(k*np.maximum(0,bos-d))[:,None]
def giysi(R,c0,kim,ten):
    q=mh.cloth('clothes/male_casualsuit02/male_casualsuit02',c0);v,f,W=R.g(q['co']),q['f'],q['W'];n,l=comp(v,f);top=int(np.argmax([v[l==i,2].max() for i in range(n)]));J=R.J;out={}
    # tişört: kol pazının ortasında biter, etek kalçanın üstünde
    F=f[l[f[:,0]]==top];tv=v.copy();boy=KOL[kim]
    for s,sg in(('R',-1),('L',1)):
        a,b=J['sho'+s],J['elb'+s];d=b-a;t=((tv-a)@d)/(d@d);yan=W[:,[rig.BONES.index(b_+'.'+s) for b_ in('ukol','okol','el')]].sum(1)>.45;t=np.where(yan,t,-1);F,e=kes(tv,F,t,boy);tv[e]-=((t[e]-boy)[:,None])*d
        r=tv-a-t[:,None]*d;g=np.clip((t-.12)/.45,0,1);tv=np.where((yan&(t>0))[:,None],tv+r*(g*(.30 if kim=='er' else .24))[:,None],tv)
    hem=.862 if kim=='er' else .985;u=np.clip((1.20-tv[:,2])/(1.20-tv[np.unique(F),2].min()),0,1);tv[:,2]-=u*(tv[np.unique(F),2].min()-hem)
    et=np.clip((1.08-tv[:,2])/.14,0,1);ctr=np.array([J['pel'][0],0]);tv[:,:2]=np.where((np.abs(tv[:,1])<.24)[:,None],ctr+(tv[:,:2]-ctr)*(1+(.15 if kim=='er' else .02)*et)[:,None],tv[:,:2])
    ctr=np.array([J['bel'][0],0]);z=tv[:,2];gov=np.abs(tv[:,1])<.26;g=1+(.075 if kim=='er' else .085)*np.clip((1.40-z)/.14,0,1)+(0 if kim=='er' else .10)*np.exp(-((z-1.08)/.09)**2);tv[:,:2]=np.where(gov[:,None],ctr+(tv[:,:2]-ctr)*g[:,None],tv[:,:2]) # kutu kesim: beli sarmaz, düz iner
    tv=disari(yanas(tv,*ten[:2],.006),*ten[:2],.010)
    out['gomlek']=compact(tv,F,W)[:3]
    if kim=='er': # şort: dizin hemen üstüne kadar, paçaya doğru bollaşır
        F=f[l[f[:,0]]!=top];sv=v.copy();cut=J['kneeR'][2]+.045;F,e=kes(sv,F,-sv[:,2],-cut);sv[e,2]=cut
        for s,sg in(('R',-1),('L',1)):
            h,k=J['hip'+s],J['knee'+s];yan=sg*sv[:,1]>=0;t=np.clip((h[2]-sv[:,2])/(h[2]-k[2]),0,1.2);ax=h+(k-h)*t[:,None];d=sv-ax;d[:,2]=0;nv=sv+d*(.40*np.clip((t-.05)/.6,0,1))[:,None];sv=np.where(yan[:,None],nv,sv)
        out['sort']=compact(sv,F,W)[:3]
    return out
def build(kim):
    o=KIM[kim];c0=mh.shape(**o);ay='clothes/shoes05/shoes05';sh=mh.cloth(ay,c0);R=rig.Rest(c0,sh['co'][:,1].min());R=rig.Rest(c0,sh['co'][:,1].min()-EK/R.k);c=mh.curl(c0,.80 if kim=='er' else .66);W=mh.weights();P={};B=mh.B;f=B['fvert']
    P['ten']=(R.g(c),f[mh.quads(B,['body'])],W);P['goz']=(R.g(c),f[mh.quads(B,['helper-l-eye','helper-r-eye'])],W)
    h=lambda *k:R.g(sum((mh.target(c0,E_+n,w)-c0 for n,w in k),c0*1.))-R.g(c0);P['kirp']=h(('eye-left-closure',1.),('eye-right-closure',1.));P['gul']=h(('mouth-corner-puller',.32),('mouth-upward-retraction',.10),('eye-left-slit',.15),('eye-right-slit',.15)) # göz kırpma ve gülümseme farkları
    tv,tf=R.g(c),f[mh.quads(B,['helper-tights'])]
    if kim=='ka': # tayt: bacak ve kalça, bileğin üstünde biter
        z=tv[:,2];tf=tf[(z[tf]<1.25).all(1)&(np.abs(tv[tf][:,:,1])<.3).all(1)];tf,e=kes(tv,tf,z,1.10);tv[e,2]=1.10;tf,e=kes(tv,tf,-z,-.20);tv[e,2]=.20;P['tayt']=(tv,tf,W)
    for n,p in(('ayakkabi',ay),('sac','hair/short02/short02' if kim=='er' else 'hair/ponytail01/ponytail01'),('kas','eyebrows/eyebrow001/eyebrow001' if kim=='er' else 'eyebrows/eyebrow005/eyebrow005')):
        q=mh.cloth(p,c0);P[n]=(R.g(q['co']),q['f'],q['W'],q['uv'],q['fu'])
    v=P['ayakkabi'][0];z=v[:,2]-EK;v[:,2]=np.where(z<.034,(z)*(1+EK/.034),z+EK);P['ayakkabi']=pabuc(R,*P['ayakkabi']);P.update(giysi(R,c0,kim,P['ten']));return R,P
if __name__=='__main__':
    for kim in sys.argv[1:] or KIM:
        R,P=build(kim);assert abs(P['ten'][0][np.unique(P['ten'][1]),2].max()-1.78)<.04;del R.g;pickle.dump((R,P),open(K+'/%s.pkl'%kim,'wb'));print(kim,{k:(v[0].shape,v[1].shape) for k,v in P.items() if isinstance(v,tuple)},{k:np.round(R.J[k],2).tolist() for k in('hipR','kneeR','shoR','elbR','boy')})
