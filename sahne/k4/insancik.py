# Koşucuların Blender nesneleri (er, ka): kare kare köşe önbelleği (PC2) + malzemeler. Kare n = döngü fazı n/40.
from scipy.spatial import cKDTree
import bpy,pickle,json,os,numpy as np,sys
K=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K);sys.path.append(K+'/../k3');import rig,insan,mh
from kosucu import pc2,mat,G
D=mh.D
def rx(p,c,ax,ay):
    """p'yi c çevresinde x (yana) ve y (öne-arkaya) ekseninde döndür; açı dizileri nokta başına"""
    q=p-c;ca,sa=np.cos(ax),np.sin(ax);q=np.stack([q[:,0],q[:,1]*ca-q[:,2]*sa,q[:,1]*sa+q[:,2]*ca],1);ca,sa=np.cos(ay),np.sin(ay);return c+np.stack([q[:,0]*ca+q[:,2]*sa,q[:,1],-q[:,0]*sa+q[:,2]*ca],1)
def frames(kim,MS=None,sim=True,poz=''):
    """parça → (dinlenme köşeleri, yüzler, uv, kareler)"""
    R,P=pickle.load(open(K+'/%s.pkl'%kim,'rb'));out={};BN=rig.BONES
    if MS is None:import hareket;MS=hareket.kemikler(kim)
    v,f,W=P['ten'];w=lambda *b:W[:,[BN.index(q) for q in b]].sum(1)
    ft=w('ayak.R','ayak.L','parmak.R','parmak.L');hid=(ft>.35)|(v[:,2]<.2)&(ft+w('baldir.R','baldir.L')>.9);arm=w('okol.R','okol.L','el.R','el.L','ukol.R','ukol.L')
    hid|=(v[:,2]>(.86 if kim=='er' else .27))&(v[:,2]<1.40)&(arm<.3)&(np.abs(v[:,1])<.3)
    kp=~hid[f].all(1);F=f[kp];z=np.load(D+'3dobjs/base.npz');uv,fu=z['texco'],z['fuvs'][mh.quads(mh.B,['body'])][kp]
    def put(n,v,f,W,uv=None,fu=None,fn=None):
        u,ix=np.unique(f,return_inverse=True);out[n]=(v[u],ix.reshape(f.shape),None if uv is None else uv[fu].reshape(-1,2),np.array([rig.dq(v[u] if fn is None else fn(v[u],i),W[u],M) for i,M in enumerate(MS)]))
    bs=(w('bas','boyun')>0)[F].any(1);put('ten',v,F[~bs],W,uv,fu[~bs]);put('yuz',v,F[bs],W,uv,fu[bs]);u=np.unique(F[bs]);out['yuz_']=(v[u],W[u],P['kirp'][u],P['gul'][u]);u=np.unique(P['goz'][1]);out['goz_']=(v[u],P['goz'][2][u],0*v[u],0*v[u]);put('goz',*P['goz'][:3])
    v,f,W,uv,fu=P['ayakkabi'];v=v.copy()
    for sg in(-1,1): # taban köpüğü: altta dışa taşan, biraz kalın
        c=v[(sg*v[:,1]>0)&(v[:,2]<.075),:2].mean(0);s_=(sg*v[:,1]>0)&(v[:,2]<.075);d=v[:,:2]-c;k=np.clip((.046-v[:,2])/.010,0,1)*(.0085+.004*np.clip((-.02-v[:,0])/.05,0,1));d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6);v[s_,:2]+=(d*k[:,None])[s_]
    put('ayakkabi',v,f,W,uv,fu);put('kas',*P['kas'])
    if kim=='ka': # at kuyruğu adımla yana ve aşağı yukarı sallanır
        N=len(MS)
        def kuy(v,i):
            c=np.array([-.085,0,1.70]);dd=np.linalg.norm(v-c,axis=1);t=np.clip((c[0]+.01-v[:,0])/.02,0,1)*np.clip((c[2]+.03-v[:,2])/.03,0,1)*np.clip(dd/.22,0,1.2);ph=2*np.pi*i/N;return rx(v,c,t*.30*np.sin(ph-1.1),t*(.16+.20*np.cos(2*ph-1.9)))
        put('sac',*P['sac'],fn=kuy)
        v,f,W=P['tayt'];put('tayt',v,f,W);r,f,_,fr=out['tayt'];out['tayt']=(r,f,None,sis(fr,f,.004))
    else:put('sac',*P['sac'])
    for n in('gomlek','sort'):
        if n not in P:continue
        g=lambda a:np.load(K+'/%s_%s_%s.npy'%(n,a,kim)).astype(int if a=='f' else float) # dosyada küçük tür
        r,f=g('r'),g('f');fr=g('sim') if sim else np.array([rig.dq(r,g('w'),M) for M in MS]);out[n]=(r,f,None,fr)
    if 'sort' in out:
        r,f,_,fr=out['sort'];k=np.clip((r[:,2]-.93)/.03,0,1)*-.012;fr=sis(fr,f,k);q=(r[f][:,:,2]<.955).any(1);u,ix=np.unique(f[q],return_inverse=True);r,f,fr=r[u],ix.reshape(-1,4),fr[:,u];out['sort']=(r,f,None,etek(fr,r,f,20))
    if sim:
        r,f,_,fr=out['gomlek'];a=out['tayt' if kim=='ka' else 'sort'];q,af=a[3],a[1];son=1. if kim=='ka' else np.clip((.965-a[0][:,2])/.035,0,1) # kesilen belin kenarında itme söner
        if kim=='ka':q,af=bol(*bol(q,af))
        out['gomlek']=(r,f,None,etek(ustte(fr,f,q,af,.009,r[:,2]<1.10,son),r,f))
    return R,out
def bol(v,f):
    """her dörtgeni dörde böl (doğrusal); v: (kare,n,3)"""
    e=np.sort(np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]),1);u,ix=np.unique(e,axis=0,return_inverse=True);n,m=v.shape[1],len(f);ix=ix.reshape(4,m)+n;c=np.arange(m)+n+len(u)
    return np.concatenate([v,(v[:,u[:,0]]+v[:,u[:,1]])/2,v[:,f].mean(2)],1),np.concatenate([np.stack([f[:,i],ix[i],c,ix[(i-1)%4]],1) for i in range(4)])
def nrml(p,f):
    a,b,c,d=(p[f[:,j]] for j in range(4));fn=np.cross(c-a,d-b);vn=np.zeros_like(p)
    for j in range(4):np.add.at(vn,f[:,j],fn)
    return vn/np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9)
def ustte(fr,f,alt,af,d,sec,son=1.):
    """üst giysi alt giysinin en az d dışında kalsın; sec: hangi köşeler. İtme komşulara yumuşar"""
    from scipy.spatial import cKDTree;out=fr.copy();e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);cn=np.bincount(e.ravel(),minlength=fr.shape[1])[:,None]
    for i,p in enumerate(fr):
        q=alt[i];n=nrml(q,af);dd,j=cKDTree(q).query(p);s=((p-q[j])*n[j]).sum(1);k=np.where(sec&(dd<.07),np.maximum(0,d-s),0.)[:,None];k=k*(son[j][:,None] if np.ndim(son) else son)*np.clip(((n[j]*nrml(p,f)).sum(1)-.3)/.4,0,1)[:,None];w=k*n[j] # alttaki kumaşın kıvrımı ters bakıyorsa itme: kanca gibi iz bırakıyordu
        for _ in range(3):
            a=np.zeros_like(w);np.add.at(a,e[:,0],w[e[:,1]]);np.add.at(a,e[:,1],w[e[:,0]]);y=.5*w+.5*a/cn;w=np.where(k>0,np.where((np.linalg.norm(y,axis=1)>np.linalg.norm(w,axis=1))[:,None],y,w),y)
        out[i]=p+w
    return out
def etek(fr,r,f,n=6):
    """etek ucundaki sivri çentikleri komşu ortalamasıyla yumuşat (kenar köşeleri yalnız kenar boyunca)"""
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);u,ct=np.unique(np.sort(e,1),axis=0,return_counts=True);bd=np.zeros(len(r),bool);bd[u[ct==1].ravel()]=1;kn=u[~(bd[u[:,0]]^bd[u[:,1]])|bd[u].all(1)];kn=np.concatenate([kn[(ct==1)[np.arange(len(u))[~(bd[u[:,0]]^bd[u[:,1]])|bd[u].all(1)]]|~bd[kn].any(1)],u[(bd[u[:,0]]^bd[u[:,1]])]])
    w=np.clip((r[:,2].min()+.055-r[:,2])/.03,0,1);ko=bd&(np.abs(r[:,1])>.24) # kol ağzı da
    if ko.any():w=np.maximum(w,np.clip((.045-cKDTree(r[ko]).query(r)[0])/.025,0,1))
    w=w[:,None];out=fr.copy()
    for _ in range(n):
        a=np.zeros_like(out);c=np.zeros(len(r))
        for i,j in((0,1),(1,0)):
            q=kn[~(bd[kn[:,i]]&~bd[kn[:,j]])] # kenar köşesi içeriden etkilenmez
            np.add.at(a,(slice(None),q[:,i]),out[:,q[:,j]]);np.add.at(c,q[:,i],1)
        out=out+(a/np.maximum(c,1)[None,:,None]-out)*w*.6
    return out
def sis(fr,f,k):
    """köşeleri normal boyunca k kadar it"""
    out=np.empty_like(fr);k=np.broadcast_to(np.asarray(k,float),(fr.shape[1],))[:,None]
    for i,p in enumerate(fr):
        a,b,c,d=(p[f[:,j]] for j in range(4));fn=np.cross(c-a,d-b);vn=np.zeros_like(p)
        for j in range(4):np.add.at(vn,f[:,j],fn)
        out[i]=p+vn/np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9)*k
    return out
VR=dict(er=dict(tis=(.70,.655,.565),yaka=(.60,.555,.47),murek=(.020,.060,.048),vurgu=(.80,.20,.04),sort=(.034,.037,.040),pabuc=(.80,.785,.74),pabuc2=(.86,.20,.035),taban=(.86,.85,.80),corap=(.80,.79,.76),serit=(.03,.075,.06),sac=(.038,.021,.012),uc=(.105,.056,.028),acik=.4,kas=(.050,.030,.020),deri='young_lightskinned_male_diffuse2.png',tval=.86,tsat=1.02),
        ka=dict(tis=(.33,.47,.58),yaka=(.28,.41,.52),murek=(.82,.80,.74),vurgu=(.82,.80,.74),tayt=(.024,.034,.058),pabuc=(.82,.78,.76),pabuc2=(.62,.30,.33),taban=(.88,.87,.84),corap=(.82,.81,.79),serit=(.33,.47,.58),sac=(.085,.040,.018),uc=(.26,.135,.055),acik=.7,kas=(.085,.045,.026),lastik=(.75,.62,.50),deri='young_lightskinned_female_diffuse2.png',tval=.86,tsat=1.12))
def materials(kim,V,R,O):
    M={};V={**VR[kim],**V};rst=lambda g:g.n('Attribute',attribute_name='rest').outputs[1]
    m=M['ten']=mat('ten',(.5,.28,.19),.45,Subsurface_Weight=.12,Subsurface_Scale=.02);g=G(m);t=g.n('TexImage',{});t.image=bpy.data.images.load(D+'skins/textures/'+V['deri']);h=g.n('HueSaturation',{'Color':t.outputs[0],'Saturation':g.m('MULTIPLY',V['tsat'],g.m('MULTIPLY_ADD',g.step(g.n('SeparateXYZ',{0:rst(g)}).outputs[2],.62,.85),.2,.8)),'Value':V['tval']});sa=g.n('Attribute',attribute_name='sacalti').outputs[2];kp_=g.n('Attribute',attribute_name='kirpik').outputs[2];dr=g.mix(g.m('MULTIPLY',kp_,.55 if kim=='er' else .9),h.outputs[0],(.02,.012,.010));g.set('Base Color',g.mix(g.m('MULTIPLY',sa,.92),dr,tuple(.6*x for x in V['sac'])));g.b.inputs['Subsurface Radius'].default_value=(1,.3,.15);ns=g.n('TexNoise',{'Vector':rst(g),'Scale':90.,'Detail':4.}).outputs[0];g.set('Roughness',g.m('MULTIPLY_ADD',ns,.25,.36));g.bump(ns,.12,.002)
    # göz: iris ve göz bebeği dinlenme konumundan
    v=O['goz'][0];l=v[v[:,1]>0];c=(l.min(0)+l.max(0))/2;m=M['goz']=mat('goz',(.70,.67,.63),.12);g=G(m);s=g.n('SeparateXYZ',{0:rst(g)}).outputs;a=g.m('SUBTRACT',g.m('ABSOLUTE',s[1]),float(c[1]));b=g.m('SUBTRACT',s[2],float(c[2])-.0008);d=g.m('SQRT',g.m('ADD',g.m('MULTIPLY',a,a),g.m('MULTIPLY',b,b)));g.set('Base Color',g.mix(g.step(d,.0030,.0026),g.mix(g.step(d,.0066,.0061),(.70,.67,.63),(.09,.045,.02)),(.004,.004,.004)))
    for n,c in(('sac',V['sac']),('kas',tuple(1.1*x for x in V['sac']))):
        m=M[n]=mat(n,c,.48);g=G(m)
        if n=='sac':w=g.n('Mapping',{0:rst(g)});w.inputs['Scale'].default_value=(60,240,60) if kim=='er' else (45,45,14);ns=g.n('TexNoise',{'Vector':w.outputs[0],'Scale':1.2 if kim=='er' else 5.,'Detail':5.}).outputs[0];g.bump(ns,1. if kim=='er' else .7,.012 if kim=='er' else .006);g.set('Base Color',g.mix(ns,tuple(.4*x for x in c),tuple(1.9*x for x in c)))
    J=R.J;col=V['tis'];m=M['gomlek']=mat('gomlek',col,.88,Sheen_Weight=.25);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;ax=g.m('ABSOLUTE',s[1]);A,B=J['shoL'],J['elbL'];dv=(B-A);L2=float(dv@dv);boy=insan.KOL[kim]
    tk=g.m('ADD',g.m('MULTIPLY',g.m('SUBTRACT',ax,float(A[1])),float(dv[1]/L2)),g.m('MULTIPLY',g.m('SUBTRACT',s[2],float(A[2])),float(dv[2]/L2)));kol=g.step(ax,.21,.22);ln=lambda x,a,w:g.step(g.m('ABSOLUTE',g.m('SUBTRACT',x,a)),w,w*.6)
    hem=float(O['gomlek'][0][:,2].min());dik=g.m('MAXIMUM',g.m('MULTIPLY',kol,ln(tk,boy-.075,.007)),ln(s[2],hem+.024,.0014)) # etek ve kol ağzı dikişi
    yaka=g.step(g.m('SUBTRACT',s[2],g.m('MULTIPLY',ax,-.35)),float(J['boy'][2])+.028,float(J['boy'][2])+.032);c1=g.mix(g.m('MULTIPLY',dik,.45),col,tuple(.35*x for x in col));c1=g.mix(yaka,c1,V['yaka'])
    ton=g.n('TexNoise',{'Vector':r,'Scale':9.,'Detail':5.}).outputs[0];c1=g.mix(g.m('MULTIPLY',g.step(ton,.35,.75),.16),c1,tuple(1.25*x for x in col)) # yıkanmış kumaş
    def baski(dosya,y0,z0,en,boy_,yon):
        """yon -1 sırt, +1 göğüs: dinlenme konumundan düz izdüşüm"""
        u=g.m('ADD',g.m('DIVIDE',g.m('MULTIPLY',g.m('SUBTRACT',s[1],y0),float(yon)),en),.5);w=g.m('ADD',g.m('DIVIDE',g.m('SUBTRACT',s[2],z0),boy_),.5);t=g.n('TexImage',{0:g.n('CombineXYZ',{0:u,1:w}).outputs[0]},extension='CLIP');t.image=bpy.data.images.load(K+'/'+dosya);t.image.colorspace_settings.name='Non-Color';k=g.n('SeparateColor',{0:t.outputs[0]}).outputs;on=g.step(g.m('MULTIPLY',g.m('SUBTRACT',s[0],float(J['gog'][0])),float(yon)),.0,.01);return[g.m('MULTIPLY',g.m('MULTIPLY',k[i],on),.93) for i in(0,1)]
    for dosya,y0,z0,en,by,yon in(('baski_sirt.png',0.,float(J['shoR'][2])-.170,.28,.28,-1),('baski_gogus.png',.075,float(J['shoR'][2])-.085,.075,.0375,1)):
        if kim=='ka' and yon<0:z0+=.030;en=by=.25
        k0,k1=baski(dosya,y0,z0,en,by,yon);c1=g.mix(k0,c1,V['murek']);c1=g.mix(k1,c1,V['vurgu'])
    g.set('Base Color',c1);vz=g.n('TexVoronoi',{'Vector':r,'Scale':420.}).outputs[0];g.bump(g.m('SUBTRACT',vz,g.m('MULTIPLY',dik,1.5)),.22,.0012)
    if 'sort' in O:
        sc=V['sort'];m=M['sort']=mat('sort',sc,.70,Sheen_Weight=.12);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;hp=float(J['hipR'][0]);xx=g.m('ABSOLUTE',g.m('SUBTRACT',s[0],hp+.01));ay=g.m('ABSOLUTE',s[1]);z0=float(O['sort'][0][:,2].min());st=g.m('MULTIPLY',g.step(xx,.0075,.006),g.step(ay,.14,.15));dk=g.step(g.m('ABSOLUTE',g.m('SUBTRACT',s[2],z0+.025)),.0016,.0010)
        g.set('Base Color',g.mix(g.m('MULTIPLY',dk,.5),sc,tuple(3.*x for x in sc)));g.bump(g.n('TexNoise',{'Vector':r,'Scale':300.}).outputs[0],.12,.001)
    if 'tayt' in O:
        tc=V['tayt'];m=M['tayt']=mat('tayt',tc,.78,Sheen_Weight=.18,Specular_IOR_Level=.25);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;bel=g.step(s[2],1.035,1.039);g.set('Base Color',g.mix(bel,tc,tuple(1.5*x for x in tc)));g.bump(g.n('TexNoise',{'Vector':r,'Scale':500.}).outputs[0],.08,.001)
    # ayakkabı: örgü üst, bağcık, kalın köpük taban; bilek üstü çorap
    yo=float(np.abs(O['ayakkabi'][0][O['ayakkabi'][0][:,2]<.05,1]).mean());m=M['ayakkabi']=mat('ayakkabi',(.9,.12,.02),.5);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;cr=g.n('Attribute',attribute_name='corap').outputs[2];zz=g.m('SUBTRACT',s[2],insan.EK)
    up,u2,tb=V['pabuc'],V['pabuc2'],V['taban'];vz=g.n('TexVoronoi',{'Vector':r,'Scale':300.}).outputs[0];base=g.mix(g.step(vz,.1,.6),up,tuple(.72*x for x in up));eg=lambda a,b,c,w:g.step(g.m('ABSOLUTE',g.m('SUBTRACT',g.m('ADD',s[0],g.m('MULTIPLY',zz,b)),a)),w,w*.8)
    yc=g.m('SUBTRACT',g.m('ABSOLUTE',s[1]),yo);lx=g.m('MULTIPLY',g.step(g.m('ABSOLUTE',yc),.022,.019),g.m('MULTIPLY',g.step(s[0],.062,.068),g.step(s[0],.155,.148)));stp=g.m('MULTIPLY',lx,g.step(g.m('SINE',g.m('MULTIPLY',s[0],480.)),.1,.35))
    dal=g.m('ADD',.052,g.m('MULTIPLY',g.m('SINE',g.m('MULTIPLY',g.m('ADD',s[0],.05),24.)),.012));yan=g.m('MULTIPLY',g.step(g.m('ABSOLUTE',g.m('SUBTRACT',zz,dal)),.0060,.0050),g.m('MULTIPLY',g.step(s[0],-.055,-.045),g.step(s[0],.13,.11)));base=g.mix(yan,base,u2);base=g.mix(lx,base,tuple(.45*x for x in up));base=g.mix(stp,base,u2 if kim=='ka' else (.80,.79,.76)) # yanda tek dalga
    heel=g.step(g.m('ADD',s[0],g.m('MULTIPLY',zz,-.35)),-.062,-.068);base=g.mix(heel,base,u2)
    top=g.m('ADD',.030,g.m('MULTIPLY',g.step(s[0],.05,-.04),.012));base=g.mix(g.step(g.m('SUBTRACT',zz,top),.0012,-.0012),base,tb);or_=g.step(g.m('ABSOLUTE',g.m('SUBTRACT',s[2],.024)),.0028,.0020);base=g.mix(g.m('MULTIPLY',or_,g.step(s[0],.06,-.02)),base,u2);base=g.mix(g.step(s[2],.0085,.0065),base,(.05,.05,.055))
    ser=g.m('MULTIPLY',cr,g.m('MAXIMUM',ln(s[2],float(O['ayakkabi'][0][:,2].max())-.030,.004),ln(s[2],float(O['ayakkabi'][0][:,2].max())-.046,.004)));base=g.mix(cr,base,V['corap']);base=g.mix(ser,base,V['serit']);g.set('Base Color',base);g.set('Roughness',g.m('MULTIPLY_ADD',cr,.4,.42));g.bump(vz,.3,.0015)
    return M
SACLAR=[];BASLAR={};SAHNE='' # (nesne, uç oynaması, kim, baş kemiğine göre mi); kim → baş takımı; 'kos' | 'an': kim ne zaman nereye bakar
def yy(n,a,b,g=22):f=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));return float(f((n-a)/g)*f((b-n)/g)) # a–b arası 1, g karede yumuşak geçiş
OLAY=dict(kos=dict(ka=((300,395,-44,2,1.),(1130,1215,-40,3,.7),(1905,2010,-46,2,1.),(760,850,24,-3,.2)),er=((345,440,46,4,1.),(1545,1640,42,5,.8),(1960,2045,44,4,1.),(900,985,-22,-4,.2))), # başlangıç, bitiş, bakış açısı (+ sol), eğim, gülümseme
          an=dict(er=((352,452,40,1,1.),),ka=((388,486,34,2,1.),)))
def bakis(kim,n):
    o=OLAY.get(SAHNE,{}).get(kim,());k=[(yy(n,a,b),y,p,g) for a,b,y,p,g in o];NF_=960 if SAHNE=='an' else 2560;ph=0. if kim=='er' else 1.7;w=2*np.pi/NF_;s=lambda h,f:np.sin(w*h*n+f+ph)
    yaw=sum(q*y for q,y,_,_ in k)+(1.6*s(NF_//320,0)+1.2*s(NF_//192+1,2.))*bool(o);pit=sum(q*p for q,_,p,_ in k)+(.8*s(NF_//240,1.)+.6*s(NF_//137,.3))*bool(o);gul=sum(q*g for q,_,_,g in k)
    kr=0.
    if o:
        r=np.random.default_rng(3 if kim=='er' else 8);t=40.
        while t<NF_-20:kr=max(kr,float(np.exp(-((n-t)/4.2)**2)));t+=r.uniform(105,230)
    return np.radians(yaw),np.radians(pit),min(gul,1.),kr
def bas_don(R,M,yaw,pit):
    """başı boyundan çevir: dönüşün yarısı boyunda"""
    J=R.J;M=dict(M);w=lambda b,q:(M[b]@np.r_[q,1])[:3];T=lambda p,A:np.block([[A,(p-A@p)[:,None]],[np.zeros((1,3)),np.ones((1,1))]]);p=w('boyun',J['boy']);A=T(p,rig.rz(yaw*.45)@rig.ry(pit*.4));M['boyun']=A@M['boyun'];M['bas']=A@M['bas'];p=w('bas',J['bas']);yn=rig.rz(yaw*.45);M['bas']=T(p,rig.rz(yaw*.55)@yn@rig.ry(pit*.6)@yn.T)@M['bas'];return M
def sac_kur(kim,R,P,MS,faz,parent,V,ak):
    import sac;b=sac.Bas(P);r=np.random.default_rng(4);c=V['sac'];hc=None
    def m(n,c,uc):
        q=mat(n,c,.42,Specular_IOR_Level=.35);g=G(q);t=g.n('Attribute',attribute_name='ton').outputs[2];u=g.n('Attribute',attribute_name='uc').outputs[2];a=g.mix(t,tuple(.55*x for x in c),tuple(1.55*x for x in c));g.set('Base Color',g.mix(g.m('MULTIPLY',u,V.get('acik',.35)),a,uc));return q
    M=m('sac_'+kim,c,V['uc'])
    if kim=='er':X,rr,hc=sac.erkek(b,r)
    else:X,rr,hc=sac.kadin(b,r)
    o,Y=sac.nesne('k_%s_sac'%kim,X,rr,M,parent);K_=sac.dugum(b);kv=np.concatenate([np.tile(np.linspace(0,1,x.shape[1]),len(x)) for x in(X if isinstance(X,list) else [X])]);N=len(MS);BASLAR[ak]=dict(R=R,MS=[MS[(i+faz)%N] for i in range(N)],yuz=[])
    if kim=='er':
        zt=np.clip((Y[:,2]-b.ze-.05)/.05,0,1)*kv**2;f=lambda i:Y+np.stack([zt*.0015*np.sin(4*np.pi*i/N+.6),0*zt,zt*.004*np.sin(4*np.pi*i/N-.9)],1) # tepe perçemi adımla hafif zıplar
    else:
        d=Y-K_;t=np.clip((K_[0]+.004-Y[:,0])/.02,0,1)*np.clip((K_[2]+.02-Y[:,2])/.02,0,1)*np.clip(np.linalg.norm(d,axis=1)/.24,0,1.2);yz=np.clip((Y[:,0]-b.c[0])/.03,0,1)*np.clip(kv*1.2-.3,0,1)*(Y[:,2]<b.ze+.03)
        f=lambda i:rx(Y,K_,t*.34*np.sin(2*np.pi*(i+faz)/N-1.1),t*(.14+.22*np.cos(4*np.pi*(i+faz)/N-1.9)))+np.stack([-.010*yz*(1+np.sin(4*np.pi*(i+faz)/N)),0*yz,.004*yz*np.sin(4*np.pi*(i+faz)/N)],1)
    SACLAR.append((o,f,ak));kx,kr=sac.kaslar(b,P,r,kal=1. if kim=='er' else 1.05);k,Y2=sac.nesne('k_%s_kas'%kim,kx,kr,m('kas_'+kim,V['kas'],V['kas']),parent);SACLAR.append((k,None,ak));bob=[o,k]
    if kim=='ka':
        from yard import tube,mesh_;a=np.linspace(0,2*np.pi,25);e=rig.N(np.array([-.75,0,.55]));u=np.cross(e,[0,1.,0]);q=K_+e*.004+.0125*(np.cos(a)[:,None]*np.array([0,1.,0])+np.sin(a)[:,None]*u);v,f_=tube(q,.0042,8);l=mesh_('k_ka_lastik',v,f_,mat('lastik',V['lastik'],.7),True);l.parent=parent;SACLAR.append((l,None,ak));bob.append(l)
    return bob,b,hc
def setframe(obs,n):
    from kosucu import setframe as sf;from mathutils import Matrix;sf([o for o in obs if 'mc' in o.modifiers],n);k=n%40;H={}
    for kim,B in BASLAR.items():
        yaw,pit,gul,kr=bakis(kim[0],n);M=bas_don(B['R'],B['MS'][k],yaw,pit);H[kim]=Matrix([list(map(float,r)) for r in M['bas']])
        for o,v,W,kp,gl in B['yuz']:o.data.vertices.foreach_set('co',rig.dq(v+kp*kr+gl*gul,W,M).astype('f4').ravel());o.data.update()
    for o,f,kim in SACLAR:
        o.matrix_basis=H[kim]
        if f:o.data.position_data.foreach_set('vector',f(k).astype('f4').ravel());o.data.update_tag()
def build(V={},kim='er',faz=0,parent=None,MS=None,sim=True,ad=''):
    """faz: kaç kare önden gider"""
    if MS is None:import hareket;MS=hareket.kemikler(kim)
    R,P=pickle.load(open(K+'/%s.pkl'%kim,'rb'));R,O=frames(kim,MS,sim);VV={**VR[kim],**V};bob,b_,hc=sac_kur(kim,R,P,MS,faz,parent,VV,(kim,ad));M=materials(kim,V,R,O);obs=bob
    ek_={n:O.pop(n+'_') for n in('yuz','goz')};M['yuz']=M['ten']
    for n in('sac','kas'):O.pop(n)
    for n,(v,f,uv,fr) in O.items():
        fr=np.roll(fr,-faz,0);me=bpy.data.meshes.new(n);me.from_pydata(fr[0].tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(f));a=me.attributes.new('rest','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',v.astype('f4').ravel())
        if n=='yuz':q=np.clip((hc(v)+.004)/.010,0,1)*(np.linalg.norm(v-b_.c,axis=1)<.16);me.attributes.new('sacalti','FLOAT','POINT').data.foreach_set('value',q.astype('f4'))
        if n=='yuz':from scipy.spatial import cKDTree;gz=O['goz'][0];q=np.clip((.0020-cKDTree(gz).query(v)[0])/.0010,0,1)*np.clip((v[:,2]-b_.ze+.004)/.006,.25,1);me.attributes.new('kirpik','FLOAT','POINT').data.foreach_set('value',q.astype('f4'))
        if uv is not None:me.uv_layers.new(name='uv').data.foreach_set('uv',uv.astype('f4').ravel())
        if n=='ayakkabi':
            _,l=insan.comp(v,f);c=np.zeros(len(v),'f4')
            for i in np.unique(l):c[l==i]=float((l==i).sum()<400)
            me.attributes.new('corap','FLOAT','POINT').data.foreach_set('value',c)
        o=bpy.data.objects.new('k_%s_%s'%(kim,n),me);bpy.context.collection.objects.link(o);me.materials.append(M[n]);o.parent=parent;obs.append(o)
        if n in ek_:s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=1;BASLAR[(kim,ad)]['yuz'].append((o,*ek_[n]));continue
        fn=K+'/pc/%s_%s%s_%d.pc2'%(n,kim,ad,os.getpid());os.makedirs(K+'/pc',exist_ok=True);pc2(fn,np.concatenate([fr[-2:],fr,fr[:3]]))
        c=o.modifiers.new('mc','MESH_CACHE');c.cache_format='PC2';c.filepath=fn;c.frame_start=-2
        s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=1
    return obs
def bas_yeri(kim,i):import hareket;R=pickle.load(open(K+'/%s.pkl'%kim,'rb'))[0];q=hareket.kemikler(kim)[i%40]['bas']@np.r_[R.J['bas'],1];return q[0]+.05,q[1],q[2]+.055
